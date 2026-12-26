import { beforeAll, describe, expect, inject, it } from "vitest";
import {
  applyD1Migrations,
  createExecutionContext,
  env,
  waitOnExecutionContext,
} from "cloudflare:test";
import worker, { type Env } from "../src/index";
import type { AdminOverview, PageInfo } from "../../shared/admin";

const bindings = env as Env;
const day = 86400_000;
beforeAll(async () => {
  await applyD1Migrations(bindings.DB, inject("migrations"));
});

async function request(
  path: string,
  cookie = "",
  overrides: Partial<Env> = {},
  init?: RequestInit,
) {
  const ctx = createExecutionContext();
  const response = await worker.fetch(
    new Request("http://localhost:8787/api/account" + path, {
      ...init,
      headers: { Cookie: cookie, Origin: "http://localhost:8787", ...init?.headers },
    }),
    { ...bindings, ...overrides },
    ctx,
  );
  await waitOnExecutionContext(ctx);
  return response;
}

async function user(
  role = "user",
  createdAt = Date.now(),
  verified = 1,
  email = crypto.randomUUID() + "@example.test",
) {
  const id = crypto.randomUUID(),
    token = crypto.randomUUID(),
    now = Date.now();
  await bindings.DB.prepare(
    "INSERT INTO auth_user (id,name,email,role,email_verified,created_at,updated_at) VALUES (?,?,?,?,?,?,?)",
  )
    .bind(id, "Admin test " + id, email, role, verified, createdAt, now)
    .run();
  await bindings.DB.prepare(
    "INSERT INTO auth_session (id,token,user_id,expires_at,created_at,updated_at) VALUES (?,?,?,?,?,?)",
  )
    .bind(crypto.randomUUID(), token, id, now + day, now, now)
    .run();
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(bindings.BETTER_AUTH_SECRET!),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = btoa(
    String.fromCharCode(
      ...new Uint8Array(
        await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(token)),
      ),
    ),
  );
  return {
    id,
    email,
    cookie:
      "better-auth.session_token=" +
      encodeURIComponent(token + "." + signature),
  };
}

function outgoing(
  owner: string,
  id: string,
  createdAt: number,
  status = "sent",
  channel = "cloudflare",
) {
  return bindings.DB.prepare(
    "INSERT INTO outbound_logs (id,created_at,user_id,mailbox,recipient,channel,status,sender_name,subject,content,content_type) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
  ).bind(
    id,
    createdAt,
    owner,
    "sender@example.test",
    "recipient@example.test",
    channel,
    status,
    "Sender",
    "private-test-subject",
    "private-test-body",
    "text/plain",
  );
}

describe("administrator reporting", () => {
  it("protects overview and outgoing pagination from anonymous and ordinary users", async () => {
    const ordinary = await user(),
      admin = await user("admin");
    for (const path of [
      "/admin/overview",
      "/admin/outbound?page=2&pageSize=20",
    ]) {
      expect((await request(path)).status).toBe(401);
      expect((await request(path, ordinary.cookie)).status).toBe(403);
      const response = await request(path, admin.cookie);
      expect(response.status).toBe(200);
      expect(response.headers.get("Cache-Control")).toBe("no-store");
    }
    const empty = await (
      await request("/admin/overview", admin.cookie)
    ).json<AdminOverview>();
    expect(empty.days).toHaveLength(30);
    expect(empty.apiLogs.averageDurationMs).toBeNull();
    expect(empty.outgoing).toMatchObject({
      total: 0,
      sent: 0,
      failed: 0,
      pending: 0,
    });
    expect(empty.domains).toEqual([]);
    expect(empty.retainedEmails).toBe(0);
  });

  it("aggregates inventory, UTC usage, log windows, quotas and recovery without exposing content", async () => {
    const admin = await user("admin"),
      now = Date.now(),
      today = new Date(now).toISOString().slice(0, 10);
    const date = (daysAgo: number) =>
      new Date(now - daysAgo * day).toISOString().slice(0, 10);
    const bootstrapEmail = crypto.randomUUID() + "@example.test";
    const unverifiedEmail = crypto.randomUUID() + "@example.test";
    const overrides = {
      ADMIN_EMAILS: ` ${bootstrapEmail.toUpperCase()}, ${unverifiedEmail} `,
    };
    const read = async () => {
      const response = await request(
        "/admin/overview",
        admin.cookie,
        overrides,
      );
      expect(response.status).toBe(200);
      return response.json<AdminOverview>();
    };
    const before = await read();
    const owner = await user("user", now - 31 * day);
    const banned = await user("user", now, 0, unverifiedEmail);
    await user("user", now - day, 1, bootstrapEmail);
    await bindings.DB.prepare("UPDATE auth_user SET banned=1 WHERE id=?")
      .bind(banned.id)
      .run();

    const keyIds = Array.from({ length: 4 }, () => crypto.randomUUID());
    await bindings.DB.batch(
      keyIds.map((id, index) =>
        bindings.DB.prepare(
          "INSERT INTO auth_apikey (id,key,reference_id,enabled,expires_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?)",
        ).bind(
          id,
          "private-test-key-" + id,
          index === 3 ? banned.id : owner.id,
          index === 1 ? 0 : 1,
          index === 1 || index === 2 ? now - 1000 : now + day,
          now,
          now,
        ),
      ),
    );
    await bindings.DB.batch([
      bindings.DB.prepare(
        "INSERT INTO usage_daily VALUES (?,?,?,?,?,?,?)",
      ).bind(today, owner.id, keyIds[0], 9, 2, 5, now),
      bindings.DB.prepare(
        "INSERT INTO usage_daily VALUES (?,?,?,?,?,?,?)",
      ).bind(today, "anonymous:overview-test", "", 0, 3, 4, now),
      bindings.DB.prepare(
        "INSERT INTO usage_daily VALUES (?,?,?,?,?,?,?)",
      ).bind(date(1), owner.id, "", 4, 1, 2, now),
      bindings.DB.prepare(
        "INSERT INTO usage_daily VALUES (?,?,?,?,?,?,?)",
      ).bind(date(31), owner.id, "", 100, 100, 100, now),
    ]);
    const seconds = Math.floor(now / 1000);
    await bindings.DB.batch(
      Array.from({ length: 3 }, (_, index) =>
        bindings.DB.prepare(
          "INSERT INTO mailboxes (id,address,domain,api_key_id,user_id,expires_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)",
        ).bind(
          crypto.randomUUID(),
          crypto.randomUUID() + "@overview.test",
          "overview.test",
          "web",
          index === 1 ? null : owner.id,
          index === 2 ? seconds - 1 : seconds + 86400,
          seconds,
          seconds,
        ),
      ),
    );
    await bindings.DB.batch(
      [seconds, seconds - 90000].map((createdAt) =>
        bindings.DB.prepare(
          'INSERT INTO emails (id,message_from,message_to,headers,"from",message_id,subject,text,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
        ).bind(
          crypto.randomUUID(),
          "from@example.test",
          "to@example.test",
          "[]",
          "{}",
          crypto.randomUUID(),
          "private-test-subject",
          "private-test-body",
          createdAt,
          createdAt,
        ),
      ),
    );
    await bindings.DB.batch([
      outgoing(owner.id, crypto.randomUUID(), now - 100, "sent"),
      outgoing(owner.id, crypto.randomUUID(), now - 100, "failed"),
      outgoing(banned.id, crypto.randomUUID(), now - 100, "pending", "resend"),
      outgoing(owner.id, crypto.randomUUID(), now - day, "sent"),
      outgoing(owner.id, crypto.randomUUID(), now - 31 * day, "failed"),
    ]);
    await bindings.DB.batch(
      [
        [now - 100, 200, 100, owner.id],
        [now - day, 404, 200, owner.id],
        [now - 100, 500, 300, banned.id],
        [now - 8 * day, 200, 900, owner.id],
        [now + day, 200, 900, owner.id],
      ].map(([time, status, duration, id]) =>
        bindings.DB.prepare(
          "INSERT INTO api_request_logs VALUES (?,?,?,?,?,?,?,?)",
        ).bind(
          crypto.randomUUID(),
          time,
          id,
          keyIds[0],
          "GET",
          "/api/v1/mailboxes",
          status,
          duration,
        ),
      ),
    );
    await bindings.DB.batch(
      [
        ["admin_import", "completed", now - 100],
        ["reactivate", "retry_required", now - 100],
        ["admin_import", "completed", now - 31 * day],
      ].map(([action, status, time]) =>
        bindings.DB.prepare(
          "INSERT INTO mailbox_recovery_logs (id,actor_id,user_id,address,action,reason,expires_at,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
        ).bind(
          crypto.randomUUID(),
          admin.id,
          owner.id,
          "box@example.test",
          action,
          "private-audit-reason",
          now + day,
          status,
          time,
          time,
        ),
      ),
    );
    await bindings.ACCESS.getByName("global:inbound:0").consume([
      { key: "day", max: 6250, seconds: 86400 },
    ]);
    await bindings.ACCESS.getByName("global:outbound").consume([
      { key: "send-day", max: 100, seconds: 86400 },
    ]);

    const result = await read();
    expect(result.users).toMatchObject({
      total: before.users.total + 3,
      admins: before.users.admins + 2,
      banned: before.users.banned + 1,
      registeredToday: before.users.registeredToday + 1,
      registered7Days: before.users.registered7Days + 2,
      registered30Days: before.users.registered30Days + 2,
      active30Days: before.users.active30Days + 2,
    });
    expect(result.mailboxes).toEqual({
      total: before.mailboxes.total + 3,
      active: before.mailboxes.active + 2,
      activeOwned: before.mailboxes.activeOwned + 1,
      activeAnonymous: before.mailboxes.activeAnonymous + 1,
      expired: before.mailboxes.expired + 1,
    });
    expect(result.keys).toEqual({
      total: before.keys.total + 4,
      active: before.keys.active + 1,
      disabled: before.keys.disabled + 1,
      expired: before.keys.expired + 2,
    });
    expect(result.retainedEmails).toBe(before.retainedEmails + 1);
    expect(result.totals).toEqual({
      apiCalls: before.totals.apiCalls + 113,
      mailboxesCreated: before.totals.mailboxesCreated + 106,
      emailsReceived: before.totals.emailsReceived + 111,
      keysCreated: before.totals.keysCreated + 4,
    });
    expect(result.days).toHaveLength(30);
    expect(result.days[0].date).toBe(date(29));
    expect(result.days.at(-1)).toMatchObject({
      date: today,
      apiCalls: 9,
      mailboxesCreated: 5,
      emailsReceived: 9,
      keysCreated: 4,
      sent: 1,
      failed: 1,
      pending: 1,
    });
    expect(result.days.find((row) => row.date === date(1))).toMatchObject({
      apiCalls: 4,
      sent: 1,
    });
    expect(result.days.find((row) => row.date === date(2))).toMatchObject({
      apiCalls: 0,
      registrations: 0,
      sent: 0,
    });
    expect(result.outgoing).toMatchObject({
      total: 4,
      sent: 2,
      failed: 1,
      pending: 1,
      senders: 2,
    });
    expect(result.apiLogs).toMatchObject({
      total: 3,
      successful: 1,
      clientErrors: 1,
      serverErrors: 1,
      averageDurationMs: 200,
      users: 2,
    });
    expect(result.apiLogs.routes).toContainEqual({
      method: "GET",
      route: "/api/v1/mailboxes",
      total: 3,
      errors: 2,
    });
    expect(result.domains).toContainEqual({
      domain: "overview.test",
      total: 3,
      active: 2,
    });
    expect(result.topUsers.find((row) => row.id === owner.id)).toMatchObject({
      apiCalls: 13,
      mailboxesCreated: 3,
      emailsReceived: 7,
    });
    expect(result.topUsers.some((row) => row.id.startsWith("anonymous:"))).toBe(
      false,
    );
    expect(result.recoveries).toEqual([
      { action: "admin_import", status: "completed", count: 1 },
      { action: "reactivate", status: "retry_required", count: 1 },
    ]);
    expect(result.quotas.inbound.used).toBe(before.quotas.inbound.used + 1);
    expect(result.quotas.outbound.used).toBe(before.quotas.outbound.used + 1);
    expect(result.quotas.http.limit).toBe(100000);
    expect(result.quotas.http.used + result.quotas.http.remaining).toBe(100000);
    const serialized = JSON.stringify(result);
    for (const secret of [
      "private-test-key-",
      "private-test-body",
      "private-test-subject",
      "private-audit-reason",
      bindings.BETTER_AUTH_SECRET!,
    ])
      expect(serialized).not.toContain(secret);
  });

  it("paginates all outgoing records and filtered records with stable ordering and correct totals", async () => {
    const admin = await user("admin"),
      owner = await user(),
      other = await user();
    const now = Date.now(),
      prefix = crypto.randomUUID();
    const rows = Array.from({ length: 45 }, (_, index) => ({
      id: `${prefix}-${String(44 - index).padStart(2, "0")}`,
      created_at: now - 60000 + Math.floor(index / 3) * 1000,
    }));
    await bindings.DB.batch(
      rows.map((row, index) =>
        outgoing(
          owner.id,
          row.id,
          row.created_at,
          ["sent", "failed", "pending"][index % 3],
        ),
      ),
    );
    await bindings.DB.batch([
      outgoing(other.id, crypto.randomUUID(), now - 1000),
      outgoing(owner.id, crypto.randomUUID(), now - 31 * day),
    ]);
    const expected = [...rows]
      .sort((a, b) => b.created_at - a.created_at || (a.id < b.id ? 1 : -1))
      .map((row) => row.id);
    type History = PageInfo & {
      logs: { id: string; user_id: string; content?: string }[];
      stats: { status: string; count: number }[];
    };
    const list = async (query: string) => {
      const response = await request("/admin/outbound?" + query, admin.cookie);
      expect(response.status).toBe(200);
      return response.json<History>();
    };
    const ids: string[] = [];
    for (let page = 1; page <= 3; page++) {
      const result = await list(`userId=${owner.id}&pageSize=20&page=${page}`);
      expect(result).toMatchObject({
        total: 45,
        page,
        pageSize: 20,
        totalPages: 3,
      });
      expect(result.stats).toEqual([
        { status: "failed", count: 15 },
        { status: "pending", count: 15 },
        { status: "sent", count: 15 },
      ]);
      expect(
        result.logs.every(
          (row) => row.user_id === owner.id && row.content === undefined,
        ),
      ).toBe(true);
      ids.push(...result.logs.map((row) => row.id));
    }
    expect(ids).toEqual(expected);
    expect(new Set(ids).size).toBe(45);
    const repeat = await list(`userId=${owner.id}&pageSize=20&page=2`);
    expect(repeat.logs.map((row) => row.id)).toEqual(expected.slice(20, 40));
    const oldest = await list(`userId=${owner.id}&pageSize=20&sort=oldest`);
    expect(oldest.logs.map((row) => row.id)).toEqual(
      [...expected].reverse().slice(0, 20),
    );
    expect(
      await list(`userId=${owner.id}&pageSize=20&page=99999`),
    ).toMatchObject({ page: 3 });
    expect(await list("userId=missing&page=99999")).toMatchObject({
      total: 0,
      totalPages: 1,
      page: 1,
      logs: [],
    });
    const all = await list("pageSize=100");
    expect(all.total).toBeGreaterThanOrEqual(46);
    expect(all.stats.reduce((total, row) => total + row.count, 0)).toBe(
      all.total,
    );
    expect(all.logs.some((row) => row.user_id === other.id)).toBe(true);
    expect(await list(`userId=${owner.id}`)).toMatchObject({
      page: 1,
      pageSize: 50,
      total: 45,
      totalPages: 1,
    });
    for (const query of [
      "page=0",
      "page=1.5",
      "page=abc",
      "pageSize=21",
      "sort=invalid",
      "userId=" + "x".repeat(129),
    ])
      expect(
        (await request("/admin/outbound?" + query, admin.cookie)).status,
      ).toBe(400);
  });

  it("allows an admin to delete a user and cascade their mailboxes, session, account, keys and usage", async () => {
    const admin = await user("admin");
    const victim = await user("user");
    const now = Date.now();
    const secs = Math.floor(now / 1000);
    const boxAddr = crypto.randomUUID() + "@delete.test";
    await bindings.DB.batch([
      bindings.DB.prepare(
        "INSERT INTO mailboxes (id,address,domain,api_key_id,user_id,expires_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)",
      ).bind(crypto.randomUUID(), boxAddr, "delete.test", "web", victim.id, secs + 86400, secs, secs),
      bindings.DB.prepare(
        'INSERT INTO emails (id,message_from,message_to,headers,"from",message_id,subject,text,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
      ).bind(crypto.randomUUID(), "from@example.test", boxAddr, "[]", "{}", crypto.randomUUID(), "s", "b", now, now),
      bindings.DB.prepare(
        "INSERT INTO auth_account (id,account_id,provider_id,user_id,password,created_at,updated_at) VALUES (?,?,?,?,?,?,?)",
      ).bind(crypto.randomUUID(), victim.id, "credential", victim.id, "hashed", now, now),
      bindings.DB.prepare(
        "INSERT INTO auth_apikey (id,key,reference_id,enabled,expires_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?)",
      ).bind(crypto.randomUUID(), "k-" + crypto.randomUUID(), victim.id, 1, now + day, now, now),
      bindings.DB.prepare(
        "INSERT INTO usage_daily VALUES (?,?,?,?,?,?,?)",
      ).bind(new Date(now).toISOString().slice(0, 10), victim.id, "", 3, 1, 1, now),
    ]);

    const del = await request(
      "/admin/users/" + encodeURIComponent(victim.id),
      admin.cookie,
      {},
      { method: "DELETE" },
    );
    expect(del.status).toBe(200);

    const leftover = await bindings.DB.prepare(
      "SELECT (SELECT COUNT(*) FROM auth_user WHERE id=?) u, (SELECT COUNT(*) FROM mailboxes WHERE user_id=?) m, (SELECT COUNT(*) FROM auth_session WHERE user_id=?) s, (SELECT COUNT(*) FROM auth_account WHERE user_id=?) a, (SELECT COUNT(*) FROM auth_apikey WHERE reference_id=?) k, (SELECT COUNT(*) FROM usage_daily WHERE owner_id=?) g",
    )
      .bind(victim.id, victim.id, victim.id, victim.id, victim.id, victim.id)
      .first<Record<string, number>>();
    expect(leftover).toMatchObject({ u: 0, m: 0, s: 0, a: 0, k: 0, g: 0 });
    const emailLeft = await bindings.DB.prepare(
      "SELECT COUNT(*) n FROM emails WHERE message_to=?",
    ).bind(boxAddr).first<{ n: number }>();
    expect(emailLeft?.n).toBe(0);
  });

  it("refuses to delete yourself, another administrator, unknown users, and rejects ordinary users", async () => {
    const admin = await user("admin");
    const otherAdmin = await user("admin");
    const ordinary = await user();
    const del = (id: string, cookie: string) =>
      request("/admin/users/" + encodeURIComponent(id), cookie, {}, { method: "DELETE" });
    expect((await del(admin.id, admin.cookie)).status).toBe(403);
    expect((await del(otherAdmin.id, admin.cookie)).status).toBe(403);
    expect((await del(crypto.randomUUID(), admin.cookie)).status).toBe(404);
    expect((await del(admin.id, ordinary.cookie)).status).toBe(403);
  });

  it("keeps a long-lived mailbox history ledger across active, expired and deleted addresses", async () => {
    const admin = await user("admin");
    const owner = await user("user");
    const other = await user("user");
    const now = Date.now();
    const secs = Math.floor(now / 1000);
    const active = crypto.randomUUID() + "@hist.test";
    const expired = crypto.randomUUID() + "@hist.test";
    const released = crypto.randomUUID() + "@hist.test";
    await bindings.DB.batch([
      bindings.DB.prepare(
        "INSERT INTO mailboxes (id,address,domain,api_key_id,user_id,expires_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)",
      ).bind(crypto.randomUUID(), active, "hist.test", "web", owner.id, secs + 86400, secs, secs),
      bindings.DB.prepare(
        "INSERT INTO mailboxes (id,address,domain,api_key_id,user_id,expires_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)",
      ).bind(crypto.randomUUID(), expired, "hist.test", "web", owner.id, secs - 1, secs, secs),
      bindings.DB.prepare(
        "INSERT INTO mailbox_history (address,domain,user_id,status,created_at,released_at,last_message_at) VALUES (?,?,?,?,?,?,?)",
      ).bind(released, "hist.test", owner.id, "released", secs - 86400, secs - 100, null),
    ]);

    type HistoryRow = {
      address: string;
      userId: string | null;
      status: "active" | "expired" | "released";
      owner: { id: string } | null;
    };
    expect((await request("/admin/mailboxes/history")).status).toBe(401);
    expect((await request("/admin/mailboxes/history", other.cookie)).status).toBe(403);

    const list = await (await request("/admin/mailboxes/history?pageSize=50", admin.cookie))
      .json<{ records: HistoryRow[]; total: number }>();
    expect(list.total).toBeGreaterThanOrEqual(3);
    const by = Object.fromEntries(list.records.map((r) => [r.address, r]));
    expect(by[active].status).toBe("active");
    expect(by[expired].status).toBe("expired");
    expect(by[released].status).toBe("released");
    expect(by[active].owner?.id).toBe(owner.id);

    const filtered = await (
      await request(`/admin/mailboxes/history?userId=${owner.id}&pageSize=50`, admin.cookie)
    ).json<{ records: HistoryRow[]; total: number }>();
    expect(filtered.records.every((r) => r.userId === owner.id)).toBe(true);
    expect(filtered.records.some((r) => r.address === released)).toBe(true);

    const byDomain = await (
      await request(`/admin/mailboxes/history?q=hist.test&pageSize=50`, admin.cookie)
    ).json<{ records: HistoryRow[]; total: number }>();
    expect(byDomain.records.every((r) => r.address.includes("hist.test"))).toBe(true);
    expect(byDomain.records.some((r) => r.address === active)).toBe(true);

    const prefix = active.slice(0, 8);
    const byPrefix = await (
      await request(`/admin/mailboxes/history?q=${prefix}&pageSize=50`, admin.cookie)
    ).json<{ records: HistoryRow[]; total: number }>();
    expect(byPrefix.records.every((r) => r.address.startsWith(prefix))).toBe(true);
    expect(byPrefix.records.some((r) => r.address === active)).toBe(true);

    const mine = await (await request("/mailboxes/history", owner.cookie))
      .json<{ records: HistoryRow[] }>();
    expect(
      mine.records.every(
        (r) => r.address === active || r.address === expired || r.address === released,
      ),
    ).toBe(true);
    const otherMine = await (await request("/mailboxes/history", other.cookie))
      .json<{ records: HistoryRow[] }>();
    expect(otherMine.records.every((r) => r.userId === other.id)).toBe(true);
  });

  it("protects ledger reactivation and validates the target mailbox", async () => {
    const admin = await user("admin");
    const owner = await user("user");
    const other = await user("user");
    const secs = Math.floor(Date.now() / 1000);
    const activeBox = crypto.randomUUID() + "@react.test";
    const orphan = crypto.randomUUID() + "@react.test";
    const missing = crypto.randomUUID() + "@react.test";
    await bindings.DB.batch([
      bindings.DB.prepare(
        "INSERT INTO mailboxes (id,address,domain,api_key_id,user_id,expires_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)",
      ).bind(crypto.randomUUID(), activeBox, "react.test", "web", owner.id, secs + 86400, secs, secs),
      bindings.DB.prepare(
        "INSERT INTO mailbox_history (address,domain,user_id,status,created_at,released_at,last_message_at) VALUES (?,?,?,?,?,?,?)",
      ).bind(orphan, "react.test", null, "released", secs - 86400, secs - 100, null),
    ]);

    const post = (address: string, cookie: string) =>
      request("/admin/mailboxes/reactivate", cookie, {}, {
        method: "POST",
        body: JSON.stringify({ address }),
      });

    expect((await post(activeBox, "")).status).toBe(401);
    expect((await post(activeBox, other.cookie)).status).toBe(403);
    expect((await post(missing, admin.cookie)).status).toBe(404);
    expect((await post(orphan, admin.cookie)).status).toBe(400);
    expect((await post(activeBox, admin.cookie)).status).toBe(409);
  });

  it("records a released mailbox into the ledger after the mailbox is deleted", async () => {
    const admin = await user("admin");
    const victim = await user("user");
    const secs = Math.floor(Date.now() / 1000);
    const boxAddr = crypto.randomUUID() + "@released.test";
    await bindings.DB.prepare(
      "INSERT INTO mailboxes (id,address,domain,api_key_id,user_id,expires_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)",
    ).bind(crypto.randomUUID(), boxAddr, "released.test", "web", victim.id, secs + 86400, secs, secs)
      .run();
    const del = await request(
      "/admin/users/" + encodeURIComponent(victim.id),
      admin.cookie,
      {},
      { method: "DELETE" },
    );
    expect(del.status).toBe(200);
    const row = await bindings.DB.prepare(
      "SELECT status, user_id FROM mailbox_history WHERE address=?",
    ).bind(boxAddr).first<{ status: string; user_id: string | null }>();
    expect(row?.status).toBe("released");
    expect(row?.user_id).toBe(victim.id);
  });

  it("allows an administrator to create a user account and rejects duplicates", async () => {
    const admin = await user("admin");
    const body = {
      username: "newbie01",
      password: "password123",
      name: "Newbie",
      role: "user",
      status: "active",
    };
    const create = await request("/admin/users", admin.cookie, {}, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    expect(create.status).toBe(200);
    const data = await create.json<{
      user: { username: string; role: string; status: string };
    }>();
    expect(data.user.username).toBe("newbie01");
    expect(data.user.role).toBe("user");
    expect(data.user.status).toBe("active");

    const dup = await request("/admin/users", admin.cookie, {}, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    expect(dup.status).toBe(409);

    const ordinary = await user();
    expect(
      (await request("/admin/users", ordinary.cookie, {}, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "intruder01", password: "password123" }),
      })).status,
    ).toBe(403);
    expect(
      (await request("/admin/users", "", {}, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "intruder01", password: "password123" }),
      })).status,
    ).toBe(401);

    const signInCtx = createExecutionContext();
    const signIn = await worker.fetch(
      new Request("http://localhost:8787/api/auth/sign-in/username", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost:8787",
        },
        body: JSON.stringify({ username: "newbie01", password: "password123" }),
      }),
      { ...bindings },
      signInCtx,
    );
    await waitOnExecutionContext(signInCtx);
    expect(signIn.status).toBe(200);
  });

  it("lets an administrator mark an unverified local account as verified", async () => {
    const admin = await user("admin");
    const ordinary = await user("user", Date.now(), 0);
    const verify = await request(
      "/admin/users/" + encodeURIComponent(ordinary.id) + "/verify",
      admin.cookie,
      {},
      { method: "PATCH", headers: { "Content-Type": "application/json" } },
    );
    expect(verify.status).toBe(200);
    const row = await bindings.DB.prepare(
      "SELECT email_verified FROM auth_user WHERE id=?",
    )
      .bind(ordinary.id)
      .first<{ email_verified: number }>();
    expect(row?.email_verified).toBe(1);

    expect(
      (
        await request(
          "/admin/users/" + encodeURIComponent(ordinary.id) + "/verify",
          ordinary.cookie,
          {},
          { method: "PATCH" },
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await request(
          "/admin/users/" + encodeURIComponent(ordinary.id) + "/verify",
          "",
          {},
          { method: "PATCH" },
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await request(
          "/admin/users/" + encodeURIComponent(crypto.randomUUID()) + "/verify",
          admin.cookie,
          {},
          { method: "PATCH" },
        )
      ).status,
    ).toBe(404);
  });
});
