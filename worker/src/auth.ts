import { APIError } from "better-auth/api";
import { betterAuth } from "better-auth";
import { apiKey } from "@better-auth/api-key";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { drizzle } from "drizzle-orm/d1";
import { eq } from "drizzle-orm";
import * as schema from "./auth-schema";
import type { Env } from "./index";
import { generateUserKey, hashToken } from "./key-token";
import { getD1DB } from "./database/db";
import { trustedOriginList } from "./utils";

// 放宽判定：邮箱密码登录只需站点密钥与对外地址；社交 OAuth 与 API Key 密钥均为可选。
export function authReady(env: Env) {
  return Boolean(env.BETTER_AUTH_SECRET && env.BETTER_AUTH_URL);
}

// 解析逗号分隔邮箱列表，小写去空白。
function parseEmailList(raw: string | undefined): Set<string> {
  return new Set(
    (raw ?? "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function createAuth(env: Env, creatingFor?: string) {
  const adminEmails = parseEmailList(env.ADMIN_EMAILS);
  const allowedEmails = parseEmailList(env.ALLOWED_EMAILS);
  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    // 根域与 www 子域同属一套站点，二者 origin 都需列入可信来源，避免 www 登录被 403。
    trustedOrigins: trustedOriginList(
      env.BETTER_AUTH_URL,
      env.BETTER_AUTH_TRUSTED_ORIGINS,
    ),
    basePath: "/api/auth",
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(drizzle(env.DB), { provider: "sqlite", schema }),
    // 邮箱 + 密码注册登录；不强制邮箱验证（自用场景，无需邮件链路）。
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      // 注册后不自动签发会话：待批准账号在登录时再校验状态，避免注册接口被会话钩子拦下。
      autoSignIn: false,
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const email = (user.email ?? "").toLowerCase();
            // 管理员邮箱：直接授予 admin 且已批准；白名单普通邮箱：已批准；其余 pending 待审批。
            if (adminEmails.has(email)) {
              return { data: { status: "active", role: "admin" } };
            }
            const status = allowedEmails.has(email) ? "active" : "pending";
            return { data: { status } };
          },
        },
      },
      session: {
        create: {
          before: async (session) => {
            const access = (
              await env.ACCESS.getByName("user:" + session.userId).accessState()
            ).banned;
            if (access) throw new APIError("FORBIDDEN", { message: "Account is banned" });
            const db = getD1DB(env.DB);
            const row = await db
              .select({ status: schema.user.status })
              .from(schema.user)
              .where(eq(schema.user.id, session.userId))
              .get();
            if (row && row.status !== "active") {
              throw new APIError("FORBIDDEN", {
                message: "Account is pending approval",
              });
            }
          },
        },
      },
    },
    socialProviders: {
      github: {
        clientId: env.GITHUB_CLIENT_ID ?? "",
        clientSecret: env.GITHUB_CLIENT_SECRET ?? "",
      },
      google: {
        clientId: env.GOOGLE_CLIENT_ID ?? "",
        clientSecret: env.GOOGLE_CLIENT_SECRET ?? "",
      },
    },
    user: {
      additionalFields: {
        role: { type: "string", defaultValue: "user", input: false },
        status: { type: "string", defaultValue: "pending", input: false },
      },
    },
    session: { cookieCache: { enabled: true, maxAge: 120 } },
    advanced: { ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] } },
    // Authentication endpoints also use the atomic ledger; no isolate-local counters.
    rateLimit: {
      enabled: true,
      window: 60,
      max: 30,
      customStorage: {
        consume: async (key, rule) => {
          const result = await env.ACCESS.getByName(
            "auth:" + (await hashToken(key)),
          ).consume([{ key: "auth", max: rule.max, seconds: rule.window }]);
          return {
            allowed: result.allowed,
            retryAfter: result.allowed ? null : result.retryAfter,
          };
        },
      },
    },
    plugins: [
      apiKey({
        // Better Auth manages issuance and hashed records. The request path uses
        // the authoritative DO registry + atomic per-user quotas, not verifyApiKey
        // (which would update D1 on every verification).
        rateLimit: { enabled: false },
        keyExpiration: { defaultExpiresIn: 90, maxExpiresIn: 90 },
        customKeyGenerator: async () => {
          if (!creatingFor || !env.API_KEY_SECRET)
            throw new Error("Key issuance requires a verified session");
          return generateUserKey(creatingFor, env.API_KEY_SECRET);
        },
      }),
    ],
  });
}
