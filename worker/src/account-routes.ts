import { deploymentSettings } from "./deployment-settings";
import { Hono } from "hono";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { authReady, createAuth } from "./auth";
import { apikey } from "./auth-schema";
import type { Env } from "./index";
import { failure, reserveGlobal } from "./guard";
import { hashToken } from "./key-token";
import {
  getMailboxMessages,
  findMailboxMessage,
  deleteMailboxMessage,
} from "./database/dao";
import { MAX_API_KEYS, positive } from "./limits";
import { z } from "zod";
import { recoverMailbox } from "./mailbox-recovery";
import { adminOverview } from "./admin-overview";
import { paginationQuery, pageInfo } from "./pagination";
import { isTrustedOrigin, parseGuestHosts } from "./utils";
import { isAllowedMailboxAddress } from "./sender";
/** 删除邮箱时同步释放 DO 账本：清邮箱侧活跃/归属标记，并从用户活跃占用中移除。 */
function releaseMailboxLedger(env: Env, address: string, ownerId?: string | null) {
  env.ACCESS.getByName("mailbox:" + address).clearMailbox();
  if (ownerId) env.ACCESS.getByName("user:" + ownerId).releaseMailbox(address);
}

/** 手动删除/释放邮箱前，把地址履历写入历史台账（不清记录，地址可重新注册）。 */
async function recordReleasedMailbox(
  env: Env,
  address: string,
  ownerId?: string | null,
) {
  const now = Date.now();
  const box = await env.DB.prepare(
    "SELECT address, domain, user_id, created_at FROM mailboxes WHERE address=?",
  )
    .bind(address)
    .first<{
      address: string;
      domain: string;
      user_id: string | null;
      created_at: number;
    }>();
  const lastMsg = await env.DB.prepare(
    "SELECT MAX(created_at) AS last FROM emails WHERE message_to=?",
  )
    .bind(address)
    .first<{ last: number | null }>();
  const userId = box?.user_id ?? ownerId ?? null;
  const createdAt = box?.created_at ?? now;
  const domain = box?.domain ?? "";
  await env.DB.prepare(
    `INSERT INTO mailbox_history (address, domain, user_id, status, created_at, released_at, last_message_at)
     VALUES (?, ?, ?, 'released', ?, ?, ?)
     ON CONFLICT(address) DO UPDATE SET
       status = 'released',
       released_at = excluded.released_at,
       last_message_at = COALESCE(excluded.last_message_at, mailbox_history.last_message_at),
       user_id = COALESCE(excluded.user_id, mailbox_history.user_id),
       domain = excluded.domain`,
  )
    .bind(address, domain, userId, createdAt, now, lastMsg?.last ?? null)
    .run();
}

export type MailboxHistoryRecord = {
  address: string;
  domain: string;
  userId: string | null;
  createdAt: number;
  lastMessageAt: number | null;
  expiresAt: number | null;
  status: "active" | "expired" | "released";
  owner?: { id: string; name: string; username: string | null; email: string } | null;
};

/** 转义 SQL LIKE 中的通配符（\、%、_），避免关键词被当作通配符。 */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => "\\" + ch);
}

/** 合并 mailboxes（活跃/过期留存）与 mailbox_history（已释放）履历，可选按归属账号、地址关键词筛选。 */
function historyQuery(
  env: Env,
  opts: { userId?: string | null; q?: string | null; now: number; limit: number; offset: number; dir: "ASC" | "DESC" },
) {
  const { userId, q, now, limit, offset, dir } = opts;
  // mailboxes.expires_at 存秒（与前端 *1000、有效邮箱校验口径一致），这里按秒比较。
  const nowSec = Math.floor(now / 1000);
  const like = q ? `%${escapeLike(q.toLowerCase())}%` : null;
  const conds: string[] = [];
  if (userId) conds.push("user_id = ?");
  if (like) conds.push("address LIKE ?");
  const where = conds.length ? "WHERE " + conds.join(" AND ") : "";
  const condBinds: unknown[] = [];
  if (userId) condBinds.push(userId);
  if (like) condBinds.push(like);
  const binds: unknown[] = [nowSec, ...condBinds, ...condBinds, limit, offset];
  return env.DB.prepare(
    `SELECT address, domain, user_id AS userId, created_at AS createdAt,
        last_message_at AS lastMessageAt, expires_at AS expiresAt, status
     FROM (
       SELECT address, domain, user_id, created_at, NULL AS last_message_at, expires_at,
         CASE WHEN expires_at IS NULL OR expires_at > ? THEN 'active' ELSE 'expired' END AS status
       FROM mailboxes ${where}
       UNION ALL
       SELECT address, domain, user_id, created_at, last_message_at, released_at, status
       FROM mailbox_history ${where}
     ) ORDER BY createdAt ${dir} LIMIT ? OFFSET ?`,
  ).bind(...binds);
}
function adminIdentifiers(env: Env): string[] {
  return (env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);
}
function matchesAdmin(
  row: { username?: string | null; email?: string | null },
  env: Env,
): boolean {
  const idents = adminIdentifiers(env);
  const email = row.email?.toLowerCase() ?? "";
  const username = row.username?.toLowerCase() ?? "";
  return idents.some((v) => v === email || (Boolean(username) && v === username));
}
function effectiveUser<
  T extends {
    email?: string | null;
    username?: string | null;
    role: string;
    email_verified?: number;
  },
>(row: T, env: Env): T {
  if (matchesAdmin(row, env)) return { ...row, role: "admin" };
  return row;
}
const routes = new Hono<{
  Bindings: Env;
  Variables: {
    ownedAddress: string;
    account: { id: string; name: string; username?: string | null; email: string; role: string };
  };
}>();
routes.use("*", async (c, next) => {
  if (!authReady(c.env))
    return failure("AUTH_UNAVAILABLE", "Sign-in is not configured yet", 503);
  const budget = await reserveGlobal(
    c.env,
    c.req.header("CF-Connecting-IP") ?? "account",
  );
  if (budget) return budget;
  if (
    !["GET", "HEAD"].includes(c.req.method) &&
    !isTrustedOrigin(
      c.env.BETTER_AUTH_URL,
      c.req.header("Origin"),
      c.env.BETTER_AUTH_TRUSTED_ORIGINS,
      parseGuestHosts(c.env.GUEST_DOMAINS),
    )
  )
    return failure("FORBIDDEN", "Invalid request origin", 403);
  const session = await createAuth(c.env).api.getSession({
    headers: c.req.raw.headers,
  });
  if (!session) return failure("UNAUTHORIZED", "Sign in to continue", 401);
  if (
    (await c.env.ACCESS.getByName("user:" + session.user.id).accessState())
      .banned
  )
    return failure("ACCOUNT_BANNED", "Account is banned", 403);
  const row = await c.env.DB.prepare(
    "SELECT id, name, username, email, role FROM auth_user WHERE id = ?",
  )
    .bind(session.user.id)
    .first<{
      id: string;
      name: string;
      username?: string | null;
      email: string;
      role: string;
    }>();
  if (!row) return failure("UNAUTHORIZED", "Account not found", 401);
  // 自用私有部署：匹配 ADMIN_EMAILS 名单（用户名或历史邮箱）即视为管理员。
  if (matchesAdmin(row, c.env)) row.role = "admin";
  c.set("account", row);
  c.header("Cache-Control", "no-store");
  await next();
});
routes.get("/me", (c) =>
  c.json({ user: c.get("account"), maxKeys: MAX_API_KEYS }),
);

// 临时诊断：仅管理员查看 mailboxes 表结构与迁移记录（定位写库异常）
routes.get("/debug/columns", async (c) => {
  if (c.get("account").role !== "admin") return failure("FORBIDDEN", "Admin only", 403);
  const cols = await c.env.DB.prepare("PRAGMA table_info(mailboxes)").all();
  let migrations: unknown = [];
  try {
    const m = await c.env.DB.prepare("SELECT name FROM d1_migrations ORDER BY id").all();
    migrations = m.results;
  } catch {
    migrations = "migrations table unavailable";
  }
  return c.json({ columns: cols.results, migrations });
});

// 临时诊断：仅管理员删除指定邮箱及其邮件（清理测试数据）
routes.post("/debug/purge-mailbox", async (c) => {
  if (c.get("account").role !== "admin") return failure("FORBIDDEN", "Admin only", 403);
  const body = await c.req.json<{ address?: string }>();
  if (!body.address) return failure("VALIDATION_ERROR", "address required", 400);
  const existing = await c.env.DB.prepare("SELECT user_id FROM mailboxes WHERE address=?")
    .bind(body.address)
    .first<{ user_id: string | null }>();
  releaseMailboxLedger(c.env, body.address, existing?.user_id);
  await recordReleasedMailbox(c.env, body.address, existing?.user_id);
  await c.env.DB.batch([
    c.env.DB.prepare("DELETE FROM emails WHERE message_to=?").bind(body.address),
    c.env.DB.prepare("DELETE FROM mailboxes WHERE address=?").bind(body.address),
  ]);
  return c.json({ success: true });
});

// 管理员：批量删除指定邮箱及其邮件（后台邮箱管理）
routes.post("/admin/mailboxes/delete", async (c) => {
  if (c.get("account").role !== "admin") return failure("FORBIDDEN", "Admin only", 403);
  const body = await c.req.json<{ addresses?: string[] }>();
  const addresses = [
    ...new Set(
      (body.addresses ?? [])
        .map((a) => String(a).trim().toLowerCase())
        .filter(Boolean),
    ),
  ];
  if (addresses.length === 0) return failure("VALIDATION_ERROR", "addresses required", 400);
  if (addresses.length > 200) return failure("VALIDATION_ERROR", "Too many addresses", 400);
  const placeholders = addresses.map(() => "?").join(",");
  const owned = await c.env.DB.prepare(
    `SELECT address, user_id FROM mailboxes WHERE address IN (${placeholders})`,
  )
    .bind(...addresses)
    .all<{ address: string; user_id: string | null }>();
  const known = new Set(owned.results.map((r) => r.address));
  for (const row of owned.results) releaseMailboxLedger(c.env, row.address, row.user_id);
  for (const row of owned.results) await recordReleasedMailbox(c.env, row.address, row.user_id);
  // D1 中已不存在的地址，仍清一次邮箱侧 DO，防御残留状态挡住重新注册。
  for (const addr of addresses)
    if (!known.has(addr)) releaseMailboxLedger(c.env, addr, null);
  const stmts = addresses.flatMap((addr) => [
    c.env.DB.prepare("DELETE FROM emails WHERE message_to=?").bind(addr),
    c.env.DB.prepare("DELETE FROM mailboxes WHERE address=?").bind(addr),
  ]);
  await c.env.DB.batch(stmts);
  return c.json({ success: true, deleted: addresses.length });
});

// 管理员：从台账重新启用一个已删除邮箱，归属沿用历史归属账号。
routes.post("/admin/mailboxes/reactivate", async (c) => {
  if (c.get("account").role !== "admin") return failure("FORBIDDEN", "Admin only", 403);
  const body = await c.req.json<{ address?: string }>();
  const address = (body.address ?? "").trim().toLowerCase();
  if (!address) return failure("VALIDATION_ERROR", "address required", 400);

  // 已在 mailboxes 中有效存在（在用/过期）：不重复启用。
  const existing = await c.env.DB.prepare(
    "SELECT user_id FROM mailboxes WHERE address=? AND (expires_at IS NULL OR expires_at > ?)",
  )
    .bind(address, Math.floor(Date.now() / 1000))
    .first<{ user_id: string | null }>();
  if (existing) return failure("MAILBOX_TAKEN", "This mailbox is already in use", 409);

  // 取台账里的历史归属。
  const history = await c.env.DB.prepare(
    "SELECT user_id, domain FROM mailbox_history WHERE address=?",
  )
    .bind(address)
    .first<{ user_id: string | null; domain: string }>();
  if (!history) return failure("NOT_FOUND", "No ledger record for this address", 404);
  if (!history.user_id)
    return failure("VALIDATION_ERROR", "This anonymous mailbox has no owner to restore to", 400);

  const result = await recoverMailbox(c.env, {
    userId: history.user_id,
    actorId: c.get("account").id,
    address,
    reason: "Admin reactivates from mailbox ledger",
    allowClaim: true,
    dryRun: false,
  });
  if (result.code === "RECOVERED") return c.json({ success: true, address });
  const messages: Record<string, string> = {
    MAILBOX_LIMIT: "Active mailbox limit reached. Wait for another mailbox to expire.",
    OWNERSHIP_CONFLICT: "Mailbox ownership requires administrator review.",
    INVALID_ADDRESS: "This mailbox domain is no longer available.",
    RECOVERY_BUSY: "Mailbox recovery is in progress. Please retry shortly.",
    ACCOUNT_BANNED: "Account is banned",
    ACCOUNT_NOT_VERIFIED: "A verified account is required",
  };
  return failure(
    result.code,
    messages[result.code] ?? "Reactivation incomplete. Please retry.",
    result.code === "MAILBOX_LIMIT" ? 429 : result.code === "RETRY_REQUIRED" ? 503 : 409,
  );
});

// 管理员：手动创建账号（直接生效，可指定角色与准入状态）。
routes.post("/admin/users", async (c) => {
  if (c.get("account").role !== "admin")
    return failure("FORBIDDEN", "Admin only", 403);
  const body = await c.req.json<{
    username?: string;
    password?: string;
    name?: string;
    role?: string;
    status?: string;
  }>();
  const username = (body.username ?? "").trim().toLowerCase();
  const password = body.password ?? "";
  const name = (body.name ?? "").trim() || username;
  const role = body.role === "admin" ? "admin" : "user";
  const status = body.status === "pending" ? "pending" : "active";
  if (!/^[a-zA-Z0-9_.]{3,30}$/.test(username))
    return failure(
      "VALIDATION_ERROR",
      "Username must be 3-30 letters, digits, dots or underscores",
      400,
    );
  if (password.length < 8)
    return failure(
      "VALIDATION_ERROR",
      "Password must be at least 8 characters",
      400,
    );
  const email = `${username}@local.vmail`;
  const dup = await c.env.DB.prepare(
    "SELECT id FROM auth_user WHERE username=? OR email=?",
  )
    .bind(username, email)
    .first<{ id: string }>();
  if (dup) return failure("CONFLICT", "Username already exists", 409);
  let createdId: string;
  try {
    const result = await createAuth(c.env).api.signUpEmail({
      headers: c.req.raw.headers,
      body: { name, email, password, username },
    });
    createdId = result.user.id;
  } catch (e) {
    const status = (e as { statusCode?: number })?.statusCode;
    if (status === 422) return failure("CONFLICT", "Username already exists", 409);
    return failure("SERVICE_UNAVAILABLE", "Failed to create user", 502);
  }
  await c.env.DB.prepare(
    "UPDATE auth_user SET role=?, status=?, email_verified=1, updated_at=? WHERE id=?",
  )
    .bind(role, status, Date.now(), createdId)
    .run();
  const row = await c.env.DB.prepare(
    "SELECT id, name, username, email, role, banned, status, email_verified, created_at FROM auth_user WHERE id=?",
  )
    .bind(createdId)
    .first<Record<string, unknown>>();
  return c.json({ user: row });
});

// 管理员删除指定用户：级联清理名下邮箱/邮件、会话、凭证、API Key、用量记录与账号本体。
routes.delete("/admin/users/:id", async (c) => {
  if (c.get("account").role !== "admin") return failure("FORBIDDEN", "Admin only", 403);
  const id = c.req.param("id");
  if (id === c.get("account").id)
    return failure("FORBIDDEN", "You cannot delete your own account", 403);
  const target = await c.env.DB.prepare(
    "SELECT id, username, email, role FROM auth_user WHERE id = ?",
  )
    .bind(id)
    .first<{ username?: string | null; email: string; role: string }>();
  if (!target) return failure("NOT_FOUND", "User not found", 404);
  // 不允许删除当前管理员或名单内的引导管理员。
  if (matchesAdmin(target, c.env) || effectiveUser(target, c.env).role === "admin")
    return failure("FORBIDDEN", "Cannot delete an administrator account", 403);
  const boxes = await c.env.DB.prepare("SELECT address FROM mailboxes WHERE user_id=?")
    .bind(id)
    .all();
  const boxRows = boxes.results as { address: string }[];
  for (const b of boxRows) releaseMailboxLedger(c.env, b.address, id);
  for (const b of boxRows) await recordReleasedMailbox(c.env, b.address, id);
  const emailDeletes = boxRows.map((b) =>
    c.env.DB.prepare("DELETE FROM emails WHERE message_to=?").bind(b.address),
  );
  await c.env.DB.batch([
    c.env.DB.prepare("DELETE FROM mailboxes WHERE user_id=?").bind(id),
    ...emailDeletes,
    c.env.DB.prepare("DELETE FROM auth_session WHERE user_id=?").bind(id),
    c.env.DB.prepare("DELETE FROM auth_account WHERE user_id=?").bind(id),
    c.env.DB.prepare("DELETE FROM auth_apikey WHERE reference_id=?").bind(id),
    c.env.DB.prepare("DELETE FROM usage_daily WHERE owner_id=?").bind(id),
    c.env.DB.prepare("DELETE FROM auth_user WHERE id=?").bind(id),
  ]);
  return c.json({ success: true, mailboxes: boxRows.length });
});

routes.get("/sending", async (c) => {
  const quota = await c.env.ACCESS.getByName(
    "user:" + c.get("account").id,
  ).quota({
    key: "send-day",
    max: positive(c.env.SEND_USER_DAILY_LIMIT, 10),
    seconds: 86400,
  });
  return c.json(quota);
});
routes.get("/overview", async (c) => {
  const id = c.get("account").id;
  const day = new Date().toISOString().slice(0, 10);
  const results = await c.env.DB.batch([
    c.env.DB.prepare(
      "SELECT date, SUM(api_calls) AS api_calls, SUM(mailboxes_created) AS mailboxes_created, SUM(emails_received) AS emails_received FROM usage_daily WHERE owner_id=? AND date>=? GROUP BY date ORDER BY date DESC LIMIT 7",
    ).bind(id, new Date(Date.now() - 6 * 86400_000).toISOString().slice(0, 10)),
    c.env.DB.prepare(
      "SELECT provider_id FROM auth_account WHERE user_id=? LIMIT 5",
    ).bind(id),
    c.env.DB.prepare("SELECT created_at FROM auth_user WHERE id=?").bind(id),
    c.env.DB.prepare(
      "SELECT COUNT(*) AS attempts, SUM(status='sent') AS sent FROM outbound_logs WHERE user_id=? AND created_at>=?",
    ).bind(id, Date.parse(day + "T00:00:00Z")),
  ]);
  return c.json({
    days: results[0].results,
    today: day,
    sending: results[3].results[0],
    providers: results[1].results,
    createdAt: (results[2].results[0] as { created_at?: number } | undefined)
      ?.created_at,
  });
});
routes.get("/mailboxes", async (c) => {
  const cursor = c.req.query("cursor") ?? "";
  if (cursor.length > 128)
    return failure("VALIDATION_ERROR", "Invalid cursor", 400);
  const result = await c.env.DB.prepare(
    "SELECT id,address,created_at,expires_at FROM mailboxes WHERE user_id=? AND id>? ORDER BY id LIMIT 51",
  )
    .bind(c.get("account").id, cursor)
    .all<{ id: string }>();
  return c.json({
    mailboxes: result.results.slice(0, 50),
    nextCursor: result.results.length > 50 ? result.results[49].id : null,
  });
});

// 本人名下全部邮箱履历（使用中 / 已过期 / 已删除）。
routes.get("/mailboxes/history", async (c) => {
  const userId = c.get("account").id;
  const result = await historyQuery(c.env, {
    userId,
    now: Date.now(),
    limit: 100,
    offset: 0,
    dir: "DESC",
  }).all<MailboxHistoryRecord>();
  return c.json({ records: result.results });
});
// Recovery authenticates by account ownership, not by the expired mailbox token.
routes.post("/mailboxes/:id/reactivate", async (c) => {
  const userId = c.get("account").id;
  const box = await c.env.DB.prepare(
    "SELECT address FROM mailboxes WHERE id=? AND user_id=?",
  )
    .bind(c.req.param("id"), userId)
    .first<{ address: string }>();
  if (!box) return failure("NOT_FOUND", "Mailbox not found", 404);
  const quota = await c.env.ACCESS.getByName("user:" + userId).consume([
    { key: "reactivate-minute", max: 10, seconds: 60 },
    { key: "reactivate-day", max: 300, seconds: 86400 },
  ]);
  if (!quota.allowed)
    return failure(
      "RATE_LIMITED",
      "Reactivation limit reached",
      429,
      quota.retryAfter,
    );
  const result = await recoverMailbox(c.env, {
    userId,
    actorId: userId,
    address: box.address,
    reason: "Account owner reactivation",
    allowClaim: false,
  });
  if (result.code === "RECOVERED") return c.json(result);
  const messages: Record<string, string> = {
    MAILBOX_LIMIT:
      "Active mailbox limit reached. Wait for another mailbox to expire.",
    OWNERSHIP_CONFLICT: "Mailbox ownership requires administrator review.",
    INVALID_ADDRESS: "This mailbox domain is no longer available.",
    RECOVERY_BUSY: "Mailbox recovery is in progress. Please retry shortly.",
    ACCOUNT_BANNED: "Account is banned",
    ACCOUNT_NOT_VERIFIED: "A verified account is required",
  };
  return failure(
    result.code,
    messages[result.code] ?? "Recovery is incomplete. Please retry.",
    result.code === "MAILBOX_LIMIT"
      ? 429
      : result.code === "RETRY_REQUIRED"
        ? 503
        : 409,
  );
});

// 账号所有者批量删除本人名下邮箱及其全部邮件（仅限本人名下）
routes.post("/mailboxes/batch-delete", async (c) => {
  const userId = c.get("account").id;
  const body = await c.req.json<{ ids?: string[] }>();
  const ids = [
    ...new Set(
      (body.ids ?? []).map((x) => String(x).trim()).filter(Boolean),
    ),
  ];
  if (ids.length === 0) return failure("VALIDATION_ERROR", "ids required", 400);
  if (ids.length > 200) return failure("VALIDATION_ERROR", "Too many mailboxes", 400);
  const placeholders = ids.map(() => "?").join(",");
  const owned = await c.env.DB.prepare(
    `SELECT id, address FROM mailboxes WHERE user_id=? AND id IN (${placeholders})`,
  )
    .bind(userId, ...ids)
    .all<{ id: string; address: string }>();
  const rows = owned.results;
  if (rows.length === 0) return c.json({ success: true, deleted: 0 });
  for (const row of rows) releaseMailboxLedger(c.env, row.address, userId);
  for (const row of rows) await recordReleasedMailbox(c.env, row.address, userId);
  const stmts = rows.flatMap((row) => [
    c.env.DB.prepare("DELETE FROM emails WHERE message_to=?").bind(row.address),
    c.env.DB
      .prepare("DELETE FROM mailboxes WHERE id=? AND user_id=?")
      .bind(row.id, userId),
  ]);
  await c.env.DB.batch(stmts);
  return c.json({ success: true, deleted: rows.length });
});

// 账号所有者删除自己的邮箱及其全部邮件（仅限本人名下）
routes.delete("/mailboxes/:id", async (c) => {
  const userId = c.get("account").id;
  const box = await c.env.DB.prepare(
    "SELECT address FROM mailboxes WHERE id=? AND user_id=?",
  )
    .bind(c.req.param("id"), userId)
    .first<{ address: string }>();
  if (!box) return failure("NOT_FOUND", "Mailbox not found", 404);
  releaseMailboxLedger(c.env, box.address, userId);
  await recordReleasedMailbox(c.env, box.address, userId);
  await c.env.DB.batch([
    c.env.DB.prepare("DELETE FROM emails WHERE message_to=?").bind(box.address),
    c.env.DB.prepare("DELETE FROM mailboxes WHERE id=?").bind(c.req.param("id")),
  ]);
  return c.json({ success: true });
});

routes.use("/mailboxes/:id/*", async (c, next) => {
  const box = await c.env.DB.prepare(
    "SELECT address FROM mailboxes WHERE id=? AND user_id=? AND expires_at>?",
  )
    .bind(c.req.param("id"), c.get("account").id, Math.floor(Date.now() / 1000))
    .first<{ address: string }>();
  if (!box) return failure("NOT_FOUND", "Mailbox not found or expired", 404);
  c.set("ownedAddress", box.address);
  await next();
});
routes.get("/mailboxes/:id/messages", async (c) => {
  try {
    return c.json(
      await getMailboxMessages(drizzle(c.env.DB), c.get("ownedAddress"), {
        limit: 20,
        cursor: c.req.query("cursor"),
      }),
    );
  } catch {
    return failure("VALIDATION_ERROR", "Invalid cursor", 400);
  }
});
routes.get("/mailboxes/:id/messages/:messageId", async (c) => {
  const message = await findMailboxMessage(
    drizzle(c.env.DB),
    c.get("ownedAddress"),
    c.req.param("messageId"),
  );
  return message
    ? c.json({ data: message })
    : failure("NOT_FOUND", "Message not found", 404);
});
routes.delete("/mailboxes/:id/messages/:messageId", async (c) => {
  const deleted = await deleteMailboxMessage(
    drizzle(c.env.DB),
    c.get("ownedAddress"),
    c.req.param("messageId"),
  );
  return c.json({ success: deleted });
});
routes.get("/keys", async (c) => {
  const keys = await drizzle(c.env.DB)
    .select({
      id: apikey.id,
      name: apikey.name,
      start: apikey.start,
      createdAt: apikey.createdAt,
      expiresAt: apikey.expiresAt,
      enabled: apikey.enabled,
    })
    .from(apikey)
    .where(eq(apikey.referenceId, c.get("account").id));
  return c.json({
    keys: keys.filter(
      (k) => k.enabled && (!k.expiresAt || k.expiresAt.getTime() > Date.now()),
    ),
    maxKeys: MAX_API_KEYS,
  });
});
routes.post("/keys", async (c) => {
  if (c.env.ENABLE_OPENAPI !== "true")
    return failure("OPENAPI_DISABLED", "API access is disabled", 403);
  const user = c.get("account");
  const ledger = c.env.ACCESS.getByName("user:" + user.id);
  const issuance = await ledger.accessState();
  if (issuance.keysPaused)
    return failure(
      "MODERATION_PENDING",
      "Key management is temporarily locked",
      409,
    );
  if (issuance.banned)
    return failure("ACCOUNT_BANNED", "Account is banned", 403);
  const limit = await ledger.consume([
    { key: "key-create", seconds: 86400, max: 10 },
  ]);
  if (!limit.allowed)
    return failure(
      "RATE_LIMITED",
      "Daily key creation limit reached",
      429,
      limit.retryAfter,
    );
  const body = await c.req.json<{ name?: string; token?: string }>();
  if (c.env.TURNSTILE_SECRET) {
    const result = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: new URLSearchParams({
          secret: c.env.TURNSTILE_SECRET,
          response: body.token ?? "",
          remoteip: c.req.header("CF-Connecting-IP") ?? "",
        }),
      },
    );
    if (!(await result.json<{ success: boolean }>()).success)
      return failure(
        "CAPTCHA_REQUIRED",
        "Please complete the verification",
        400,
      );
  }
  try {
    const key = await createAuth(c.env, user.id).api.createApiKey({
      body: {
        userId: user.id,
        name: (body.name ?? "API Key").trim().slice(0, 64) || "API Key",
        expiresIn: 90 * 86400,
      },
    });
    // If registration fails, remove the unusable key. Never expose it before registration.
    try {
      if (
        !(await ledger.registerKey(
          {
            id: key.id,
            digest: await hashToken(key.key),
            expiresAt: new Date(key.expiresAt!).getTime(),
          },
          issuance.epoch,
        ))
      )
        throw new Error("API_KEY_LIMIT");
    } catch (error) {
      await drizzle(c.env.DB).delete(apikey).where(eq(apikey.id, key.id));
      throw error;
    }
    return c.json({ key: key.key, id: key.id }, 201);
  } catch (error) {
    if (
      String(error).includes("API_KEY_LIMIT") ||
      String(error).includes("Failed to create API key")
    )
      return failure(
        "API_KEY_LIMIT",
        "You can have at most 3 active API keys",
        409,
      );
    throw error;
  }
});
routes.delete("/keys/:id", async (c) => {
  const user = c.get("account"),
    id = c.req.param("id");
  // Revocation reaches the authoritative request registry before the D1 record is removed.
  await c.env.ACCESS.getByName("user:" + user.id).revokeKey(id);
  await drizzle(c.env.DB)
    .delete(apikey)
    .where(and(eq(apikey.id, id), eq(apikey.referenceId, user.id)));
  return c.json({ success: true });
});
routes.use("/admin/*", async (c, next) => {
  if (c.get("account").role !== "admin")
    return failure("FORBIDDEN", "Administrator access required", 403);
  await next();
});
const recoveryRequest = z.object({
  addresses: z
    .array(z.string().trim().toLowerCase().min(3).max(254))
    .min(1)
    .max(100),
  reason: z.string().trim().min(10).max(500),
  ownershipConfirmed: z.literal(true),
  dryRun: z.boolean().default(true),
});
routes.post("/admin/users/:id/mailboxes/recover", async (c) => {
  const parsed = recoveryRequest.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success)
    return failure(
      "VALIDATION_ERROR",
      "Provide 1-100 addresses, an audit reason and explicit ownership confirmation",
      400,
    );
  const results = [];
  for (const address of new Set(parsed.data.addresses)) {
    results.push(
      await recoverMailbox(c.env, {
        userId: c.req.param("id"),
        actorId: c.get("account").id,
        address,
        reason: parsed.data.reason,
        allowClaim: true,
        dryRun: parsed.data.dryRun,
      }),
    );
  }
  return c.json({ dryRun: parsed.data.dryRun, results });
});
routes.get("/admin/users/:id/mailbox-recoveries", async (c) => {
  const logs = await c.env.DB.prepare(
    "SELECT id,actor_id,address,action,reason,expires_at,status,created_at FROM mailbox_recovery_logs WHERE user_id=? ORDER BY created_at DESC LIMIT 100",
  )
    .bind(c.req.param("id"))
    .all();
  return c.json({ logs: logs.results });
});
routes.get("/admin/sending", async (c) =>
  c.json(
    await c.env.ACCESS.getByName("global:outbound").quota({
      key: "send-day",
      max: positive(c.env.SEND_GLOBAL_DAILY_LIMIT, 100),
      seconds: 86400,
    }),
  ),
);
routes.get("/admin/settings", (c) => {
  c.header("Cache-Control", "no-store");
  return c.json(deploymentSettings(c.env));
});
routes.get("/admin/overview", async (c) => c.json(await adminOverview(c.env)));
routes.patch("/admin/users/:id/role", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<{ role?: string }>();
  if (!["user", "admin"].includes(body.role ?? ""))
    return failure("VALIDATION_ERROR", "Role must be user or admin", 400);
  if (id === c.get("account").id)
    return failure(
      "FORBIDDEN",
      "You cannot change your own administrator role",
      403,
    );
  const target = await c.env.DB.prepare(
    "SELECT username, email FROM auth_user WHERE id = ?",
  )
    .bind(id)
    .first<{ username?: string | null; email: string }>();
  if (!target) return failure("NOT_FOUND", "User not found", 404);
  if (matchesAdmin(target, c.env))
    return failure(
      "FORBIDDEN",
      "This administrator is managed by ADMIN_EMAILS",
      403,
    );
  await c.env.DB.prepare(
    "UPDATE auth_user SET role = ?, updated_at = ? WHERE id = ?",
  )
    .bind(body.role, Date.now(), id)
    .run();
  return c.json({ success: true });
});

routes.post("/admin/users/:id/disable-keys", async (c) => {
  const id = c.req.param("id");
  if (
    !(await c.env.DB.prepare("SELECT id FROM auth_user WHERE id = ?")
      .bind(id)
      .first())
  )
    return failure("NOT_FOUND", "User not found", 404);
  const ledger = c.env.ACCESS.getByName("user:" + id);
  const epoch = await ledger.beginModeration();
  if (epoch === null)
    return failure(
      "MODERATION_PENDING",
      "Another moderation action is in progress",
      409,
    );
  await c.env.DB.prepare(
    "UPDATE auth_apikey SET enabled=0, updated_at=? WHERE reference_id=?",
  )
    .bind(Date.now(), id)
    .run();
  await ledger.finishModeration(epoch);
  return c.json({ success: true });
});
routes.patch("/admin/users/:id/ban", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<{ banned?: boolean }>();
  if (typeof body.banned !== "boolean")
    return failure("VALIDATION_ERROR", "banned must be boolean", 400);
  const target = await c.env.DB.prepare(
    "SELECT username, email, role, email_verified FROM auth_user WHERE id=?",
  )
    .bind(id)
    .first<{
      username?: string | null;
      email: string;
      role: string;
      email_verified: number;
    }>();
  if (!target) return failure("NOT_FOUND", "User not found", 404);
  if (
    id === c.get("account").id ||
    effectiveUser(target, c.env).role === "admin"
  )
    return failure(
      "FORBIDDEN",
      "Remove the administrator role before banning this account; you cannot ban yourself",
      403,
    );
  const ledger = c.env.ACCESS.getByName("user:" + id);
  // Fail closed: block at the authoritative ledger before updating D1.
  const epoch = await ledger.beginModeration(body.banned ? true : undefined);
  if (epoch === null)
    return failure(
      "MODERATION_PENDING",
      "Another moderation action is in progress",
      409,
    );
  await c.env.DB.batch([
    c.env.DB.prepare(
      "UPDATE auth_user SET banned=?, updated_at=? WHERE id=?",
    ).bind(Number(body.banned), Date.now(), id),
    c.env.DB.prepare(
      "UPDATE auth_apikey SET enabled=0, updated_at=? WHERE reference_id=?",
    ).bind(Date.now(), id),
    c.env.DB.prepare("DELETE FROM auth_session WHERE user_id=?").bind(id),
  ]);
  await ledger.finishModeration(epoch, !body.banned);
  return c.json({ success: true });
});

// 审批准入：approved=true 置为 active；false 退回 pending。变更后清掉该用户会话，强制重新登录。
routes.patch("/admin/users/:id/approve", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<{ approved?: boolean }>();
  if (typeof body.approved !== "boolean")
    return failure("VALIDATION_ERROR", "approved must be boolean", 400);
  if (id === c.get("account").id)
    return failure("FORBIDDEN", "You cannot approve your own account", 403);
  const target = await c.env.DB.prepare(
    "SELECT id, role FROM auth_user WHERE id = ?",
  )
    .bind(id)
    .first<{ id: string; role: string }>();
  if (!target) return failure("NOT_FOUND", "User not found", 404);
  const status = body.approved ? "active" : "pending";
  await c.env.DB.batch([
    c.env.DB.prepare(
      "UPDATE auth_user SET status = ?, email_verified = ?, updated_at = ? WHERE id = ?",
    )
      .bind(status, body.approved ? 1 : 0, Date.now(), id),
    c.env.DB.prepare("DELETE FROM auth_session WHERE user_id=?").bind(id),
  ]);
  return c.json({ success: true, status });
});

// 管理员：补置邮箱已验证标记（用于修正早期本地注册账号的历史数据）。
routes.patch("/admin/users/:id/verify", async (c) => {
  if (c.get("account").role !== "admin") return failure("FORBIDDEN", "Admin only", 403);
  const id = c.req.param("id");
  const existing = await c.env.DB.prepare("SELECT id FROM auth_user WHERE id = ?")
    .bind(id)
    .first();
  if (!existing) return failure("NOT_FOUND", "User not found", 404);
  await c.env.DB.prepare(
    "UPDATE auth_user SET email_verified=1, updated_at = ? WHERE id = ?",
  )
    .bind(Date.now(), id)
    .run();
  return c.json({ success: true });
});

async function outboundHistory(env: Env, owner: string, cursor: string) {
  if (owner.length > 128 || cursor.length > 512)
    return failure("VALIDATION_ERROR", "Invalid filter", 400);
  let time = Date.now() + 1,
    id = "";
  if (cursor) {
    try {
      const decoded = JSON.parse(atob(cursor));
      if (
        !Number.isSafeInteger(decoded.time) ||
        typeof decoded.id !== "string" ||
        decoded.id.length > 64
      )
        throw new Error();
      time = decoded.time;
      id = decoded.id;
    } catch {
      return failure("VALIDATION_ERROR", "Invalid cursor", 400);
    }
  }
  const since = Date.now() - 30 * 86400_000;
  const condition = owner ? "user_id=? AND " : "";
  const prefix: (string | number)[] = owner ? [owner] : [];
  const [rows, stats] = await env.DB.batch([
    env.DB.prepare(
      "SELECT id,created_at,user_id,mailbox,recipient,channel,status,subject FROM outbound_logs WHERE " +
        condition +
        "created_at>=? AND (created_at,id)<(?,?) ORDER BY created_at DESC,id DESC LIMIT 51",
    ).bind(...prefix, since, time, id),
    env.DB.prepare(
      "SELECT status,COUNT(*) AS count FROM outbound_logs WHERE " +
        condition +
        "created_at>=? GROUP BY status",
    ).bind(...prefix, since),
  ]);
  const logs = rows.results.slice(0, 50),
    last = logs.at(-1) as { created_at: number; id: string } | undefined;
  return Response.json({
    logs,
    stats: stats.results,
    retentionDays: 30,
    nextCursor:
      rows.results.length > 50 && last
        ? btoa(JSON.stringify({ time: last.created_at, id: last.id }))
        : null,
  });
}
async function outboundDetail(env: Env, id: string, owner?: string) {
  if (id.length > 64)
    return failure("VALIDATION_ERROR", "Invalid message", 400);
  const row = await env.DB.prepare(
    "SELECT * FROM outbound_logs WHERE id=? AND created_at>=?" +
      (owner ? " AND user_id=?" : ""),
  )
    .bind(id, Date.now() - 30 * 86400_000, ...(owner ? [owner] : []))
    .first();
  return row
    ? Response.json({ message: row })
    : failure("NOT_FOUND", "Message not found", 404);
}
routes.get("/outbound/:id", (c) =>
  outboundDetail(c.env, c.req.param("id"), c.get("account").id),
);
routes.get("/admin/outbound/:id", (c) =>
  outboundDetail(c.env, c.req.param("id")),
);
routes.get("/outbound", (c) =>
  outboundHistory(c.env, c.get("account").id, c.req.query("cursor") ?? ""),
);
routes.get("/admin/outbound", async (c) => {
  const parsed = paginationQuery
    .extend({ userId: z.string().trim().max(128).default("") })
    .safeParse(c.req.query());
  if (!parsed.success)
    return failure(
      "VALIDATION_ERROR",
      "Invalid outgoing mail pagination or filter",
      400,
    );
  const { page, pageSize, sort, userId } = parsed.data;
  const now = Date.now();
  const condition =
    "created_at>=? AND created_at<=?" + (userId ? " AND user_id=?" : "");
  const args: (string | number)[] = [
    now - 30 * 86400_000,
    now,
    ...(userId ? [userId] : []),
  ];
  const stats = await c.env.DB.prepare(
    "SELECT status,COUNT(*) AS count FROM outbound_logs WHERE " +
      condition +
      " GROUP BY status",
  )
    .bind(...args)
    .all<{ status: string; count: number }>();
  const pagination = pageInfo(
    stats.results.reduce((total, row) => total + row.count, 0),
    page,
    pageSize,
  );
  const direction = sort === "oldest" ? "ASC" : "DESC";
  const logs = await c.env.DB.prepare(
    `SELECT id,created_at,user_id,mailbox,recipient,channel,status,subject FROM outbound_logs WHERE ${condition} ORDER BY created_at ${direction},id ${direction} LIMIT ? OFFSET ?`,
  )
    .bind(...args, pageSize, (pagination.page - 1) * pageSize)
    .all();
  return c.json({
    logs: logs.results,
    stats: stats.results,
    ...pagination,
    retentionDays: 30,
  });
});
routes.get("/admin/logs", async (c) => {
  const owner = c.req.query("userId") ?? "";
  if (owner.length > 128)
    return failure("VALIDATION_ERROR", "Invalid user", 400);
  let before = Date.now() + 1,
    id = "";
  const cursor = c.req.query("cursor");
  if (cursor) {
    try {
      if (cursor.length > 512) throw new Error();
      const decoded = JSON.parse(atob(cursor));
      if (
        !Number.isSafeInteger(decoded.time) ||
        typeof decoded.id !== "string" ||
        decoded.id.length > 64
      )
        throw new Error();
      before = decoded.time;
      id = decoded.id;
    } catch {
      return failure("VALIDATION_ERROR", "Invalid cursor", 400);
    }
  }
  const conditions = owner ? "user_id = ? AND " : "";
  const args: (string | number)[] = owner ? [owner] : [];
  args.push(Date.now() - 7 * 86400_000, before, id);
  const result = await c.env.DB.prepare(
    "SELECT * FROM api_request_logs WHERE " +
      conditions +
      "created_at >= ? AND (created_at, id) < (?, ?) ORDER BY created_at DESC, id DESC LIMIT 51",
  )
    .bind(...args)
    .all<{ id: string; created_at: number; user_id: string }>();
  const logs = result.results.slice(0, 50);
  const ids = [...new Set(logs.map((row) => row.user_id))];
  const users = ids.length
    ? await c.env.DB.prepare(
        "SELECT id,name,username,email FROM auth_user WHERE id IN (" +
          ids.map(() => "?").join(",") +
          ")",
      )
        .bind(...ids)
        .all<{ id: string; name: string; username?: string | null; email: string }>()
    : { results: [] };
  const last = logs.at(-1);
  return c.json({
    logs: logs.map((row) => ({
      ...row,
      user: users.results.find((user) => user.id === row.user_id) ?? null,
    })),
    nextCursor:
      result.results.length > 50 && last
        ? btoa(JSON.stringify({ time: last.created_at, id: last.id }))
        : null,
    retentionDays: 7,
    delaySeconds: 60,
  });
});

// 管理员：全部邮箱履历（可按归属账号筛选），含已删除记录。
routes.get("/admin/mailboxes/history", async (c) => {
  if (c.get("account").role !== "admin") return failure("FORBIDDEN", "Admin only", 403);
  const query = paginationQuery.safeParse(c.req.query());
  if (!query.success) return failure("VALIDATION_ERROR", "Invalid pagination", 400);
  const { page, pageSize, sort } = query.data;
  const userId = (c.req.query("userId") ?? "").trim() || null;
  const q = (c.req.query("q") ?? "").trim().toLowerCase();
  const dir = sort === "oldest" ? "ASC" : "DESC";
  const like = q ? `%${escapeLike(q)}%` : null;
  const conds: string[] = [];
  const condBinds: unknown[] = [];
  if (userId) {
    conds.push("user_id = ?");
    condBinds.push(userId);
  }
  if (like) {
    conds.push("address LIKE ?");
    condBinds.push(like);
  }
  const where = conds.length ? "WHERE " + conds.join(" AND ") : "";
  const countRow = await c.env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM mailboxes ${where})
      + (SELECT COUNT(*) FROM mailbox_history ${where}) AS total`,
  )
    .bind(...condBinds, ...condBinds)
    .first<{ total: number }>();
  const total = Number(countRow?.total ?? 0);
  const pagination = pageInfo(total, page, pageSize);
  const result = await historyQuery(c.env, {
    userId,
    q,
    now: Date.now(),
    limit: pageSize,
    offset: (pagination.page - 1) * pageSize,
    dir,
  }).all<MailboxHistoryRecord>();
  const records = result.results;
  const ids = [
    ...new Set(records.map((r) => r.userId).filter((x): x is string => !!x)),
  ];
  const owners = ids.length
    ? await c.env.DB.prepare(
        "SELECT id, name, username, email FROM auth_user WHERE id IN (" +
          ids.map(() => "?").join(",") +
          ")",
      )
        .bind(...ids)
        .all<{ id: string; name: string; username?: string | null; email: string }>()
    : { results: [] };
  const recordsWithOwner = records.map((r) => ({
    ...r,
    owner: owners.results.find((u) => u.id === r.userId) ?? null,
  }));
  return c.json({ records: recordsWithOwner, ...pagination });
});

// 管理员：只读查看指定邮箱的收件箱邮件列表（不改动任何邮件）。
routes.get("/admin/mailboxes/:address/emails", async (c) => {
  const address = c.req.param("address").trim().toLowerCase();
  if (!isAllowedMailboxAddress(address, c.env.EMAIL_DOMAIN))
    return failure("VALIDATION_ERROR", "Invalid mailbox address", 400);
  let limit = Number(c.req.query("limit") ?? "50");
  if (!Number.isFinite(limit) || limit <= 0) limit = 50;
  limit = Math.min(limit, 100);
  try {
    return c.json(
      await getMailboxMessages(drizzle(c.env.DB), address, {
        limit,
        cursor: c.req.query("cursor"),
      }),
    );
  } catch {
    return failure("VALIDATION_ERROR", "Invalid cursor", 400);
  }
});

// 管理员：只读查看指定邮箱的单封邮件详情。
routes.get("/admin/mailboxes/:address/emails/:messageId", async (c) => {
  const address = c.req.param("address").trim().toLowerCase();
  if (!isAllowedMailboxAddress(address, c.env.EMAIL_DOMAIN))
    return failure("VALIDATION_ERROR", "Invalid mailbox address", 400);
  const message = await findMailboxMessage(
    drizzle(c.env.DB),
    address,
    c.req.param("messageId"),
  );
  return message
    ? c.json({ data: message })
    : failure("NOT_FOUND", "Message not found", 404);
});

routes.get("/admin/users", async (c) => {
  const query = paginationQuery.safeParse(c.req.query());
  if (!query.success)
    return failure(
      "VALIDATION_ERROR",
      "Invalid user list pagination or sort",
      400,
    );
  const { pageSize } = query.data;
  const total =
    (await c.env.DB.prepare(
      "SELECT COUNT(*) AS total FROM auth_user",
    ).first<number>("total")) ?? 0;
  const pagination = pageInfo(total, query.data.page, pageSize);
  const direction = query.data.sort === "oldest" ? "ASC" : "DESC";
  const result = await c.env.DB.prepare(
    `SELECT id, name, username, email, image, role, banned, status, email_verified, created_at FROM auth_user ORDER BY created_at ${direction}, id ${direction} LIMIT ? OFFSET ?`,
  )
    .bind(pageSize, (pagination.page - 1) * pageSize)
    .all<{
      id: string;
      name: string;
      username?: string | null;
      email: string;
      role: string;
      status: string;
      email_verified: number;
    }>();
  return c.json({
    users: result.results.map((row) => effectiveUser(row, c.env)),
    ...pagination,
  });
});
routes.get("/admin/users/:id", async (c) => {
  const id = c.req.param("id");
  const since = new Date(Date.now() - 30 * 86400_000)
    .toISOString()
    .slice(0, 10);
  const cursor = c.req.query("cursor") ?? "";
  const results = await c.env.DB.batch<Record<string, unknown>>([
    c.env.DB.prepare(
      "SELECT id, name, username, email, role, banned, status, email_verified, created_at FROM auth_user WHERE id = ?",
    ).bind(id),
    c.env.DB.prepare(
      "SELECT id, name, start, enabled, created_at, expires_at FROM auth_apikey WHERE reference_id = ? ORDER BY created_at DESC LIMIT 100",
    ).bind(id),
    c.env.DB.prepare(
      "SELECT * FROM usage_daily WHERE owner_id = ? AND date >= ? ORDER BY date DESC LIMIT 1000",
    ).bind(id, since),
    c.env.DB.prepare(
      "SELECT id, address, created_at, expires_at FROM mailboxes WHERE user_id = ? AND id > ? ORDER BY id LIMIT 51",
    ).bind(id, cursor),
  ]);
  const boxes = results[3].results.slice(0, 50);
  return c.json({
    user: results[0].results[0]
      ? effectiveUser(
          results[0].results[0] as {
            username?: string | null;
            email: string;
            role: string;
            email_verified: number;
          },
          c.env,
        )
      : null,
    keys: results[1].results,
    usage: results[2].results,
    mailboxes: boxes,
    nextCursor: results[3].results.length > 50 ? boxes.at(-1)?.id : null,
    statisticsDelaySeconds: 300,
  });
});
export default routes;
