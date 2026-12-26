import Cookies from "js-cookie";
// refactor: 将导入从 'database' 包更改为本地的类型定义文件
import type { Email } from "../database_types";

const API_BASE_URL = "/api";

// fix: 移除不再需要的 ApiPayload 接口定义

// 获取邮件列表
// fix: 移除 getEmails 函数中的 token 参数，因为后端已不再需要它
export async function getEmails(
  address: string,
  limit: number = 50,
): Promise<Email[]> {
  const response = await fetch(`${API_BASE_URL}/emails`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + (Cookies.get("mailboxToken") ?? "") },
    // fix: 请求体中只发送 address
    body: JSON.stringify({ address, limit }),
  });
  if (!response.ok) {
    throw new Error("Network response was not ok");
  }
  return response.json();
}

export interface MailboxMeta {
  latestEmailId: string | null;
  latestEmailCreatedAt: string | null;
}

export async function getMailboxMeta(address: string): Promise<MailboxMeta> {
  const response = await fetch(`${API_BASE_URL}/emails/meta`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + (Cookies.get("mailboxToken") ?? "") },
    body: JSON.stringify({ address }),
  });
  if (!response.ok) {
    throw new Error("Failed to fetch mailbox meta");
  }
  return response.json();
}

// feat: 新增函数，用于在创建邮箱前验证人机校验token
export interface MailboxAuthorizationResponse {
  success: boolean;
  bypassed?: boolean;
  mailbox: string;
  mailboxToken?: string;
  expiresAt?: number;
}

export async function verifyTurnstile(
  domain: string,
  token?: string,
  localPart?: string,
  password?: string,
): Promise<MailboxAuthorizationResponse> {
  const response = await fetch(`${API_BASE_URL}/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + (Cookies.get("mailboxToken") ?? "") },
    body: JSON.stringify({ token, domain, localPart: localPart || undefined, password: password || undefined }),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const code: string = errorData?.error?.code || errorData?.code || "";
    const message: string = errorData?.message || errorData?.error?.message || "Request failed";
    const err: Error & { code?: string; status?: number } = new Error(message);
    err.code = code;
    err.status = response.status;
    throw err;
  }
  return response.json();
}

// feat: 添加获取单封邮件详情的函数
export async function getEmailById(id: string): Promise<Email> {
  const response = await fetch(`${API_BASE_URL}/emails/${id}`, { headers: { Authorization: "Bearer " + (Cookies.get("mailboxToken") ?? "") } });
  if (!response.ok) {
    throw new Error("Failed to fetch email");
  }
  return response.json();
}

// 删除邮件
// fix: 移除 deleteEmails 函数中的 token 参数
export async function deleteEmails(ids: string[]): Promise<{ count: number }> {
  const response = await fetch(`${API_BASE_URL}/delete-emails`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + (Cookies.get("mailboxToken") ?? "") },
    // fix: 请求体中只发送 ids
    body: JSON.stringify({ ids }),
  });
  if (!response.ok) {
    throw new Error("Failed to delete emails");
  }
  return response.json();
}

// feat: 邮箱地址 + 自设密码登录
export async function loginByPassword(
  address: string,
  password: string,
): Promise<{
  address: string;
  mailboxToken?: string;
  expiresAt?: number;
}> {
  const response = await fetch(`${API_BASE_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + (Cookies.get("mailboxToken") ?? "") },
    body: JSON.stringify({ address, password }),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Login failed");
  }
  return response.json();
}

export async function refreshMailboxToken(
  mailboxToken: string,
): Promise<{ mailboxToken: string; expiresAt?: number }> {
  const response = await fetch(`${API_BASE_URL}/mailbox-token/refresh`, {
    method: "POST",
    headers: { Authorization: `Bearer ${mailboxToken}` },
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      errorData.message || "Failed to refresh mailbox authorization",
    );
  }
  return (await response.json()) as { mailboxToken: string; expiresAt?: number };
}

// ==================== 账号（better-auth 邮箱密码） ====================
export interface SessionUser {
  id: string;
  name: string;
  username?: string | null;
  email: string;
  role: string;
  status?: string;
}

// 用户名体系下注册用的内部占位邮箱后缀（与后端 auth.ts 保持一致）。
const PLACEHOLDER_EMAIL_SUFFIX = "@local.vmail";

// 获取当前账号会话；401/403 视为未登录（未批准或已失效）。
export async function getAccountSession(signal?: AbortSignal): Promise<{ user: SessionUser } | null> {
  const res = await fetch(`${API_BASE_URL}/auth/get-session`, {
    headers: { "Content-Type": "application/json" },
    signal,
  });
  if (res.status === 401 || res.status === 403) return null;
  if (!res.ok) throw new Error("Unable to load session");
  const data = await res.json();
  return data?.user ? data : null;
}

function throwAuthError(data: unknown, fallback: string): never {
  const body = (data ?? {}) as {
    message?: string;
    code?: string;
    error?: { message?: string; code?: string };
  };
  const err = new Error(body.message || body.error?.message || fallback) as Error & {
    code?: string;
  };
  err.code = body.code || body.error?.code || "";
  throw err;
}

export async function signUpUsername(
  username: string,
  password: string,
  name: string,
): Promise<{ user: SessionUser }> {
  // 复用原生邮箱注册端点，用占位邮箱满足其唯一非空 email 列，真实登录名走 username。
  const email = `${username.toLowerCase()}${PLACEHOLDER_EMAIL_SUFFIX}`;
  const res = await fetch(`${API_BASE_URL}/auth/sign-up/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, name }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throwAuthError(data, "Sign up failed");
  return data;
}

export async function signInUsername(
  username: string,
  password: string,
): Promise<{ user: SessionUser }> {
  const res = await fetch(`${API_BASE_URL}/auth/sign-in/username`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throwAuthError(data, "Sign in failed");
  return data;
}

export async function signOut(): Promise<void> {
  await fetch(`${API_BASE_URL}/auth/sign-out`, { method: "POST" });
}

// 站点统计数据类型
export interface StatsSnapshot {
  totalAddressesCreated: number;
  totalEmailsReceived: number;
  totalApiCalls: number;
  totalApiKeysCreated: number;
}

export interface SiteStats {
  totals: StatsSnapshot;
}

// 获取站点统计数据
export async function getSiteStats(): Promise<SiteStats> {
  const response = await fetch(`${API_BASE_URL}/stats`);
  if (!response.ok) {
    throw new Error("Failed to fetch site stats");
  }
  return response.json();
}

export interface UnlockStatusResponse {
  unlocked: boolean;
  sitePasswordEnabled: boolean;
}

export async function getUnlockStatus(): Promise<UnlockStatusResponse> {
  const response = await fetch("/auth/status");
  if (!response.ok) {
    throw new Error("Failed to fetch unlock status");
  }
  return response.json();
}

export async function unlockSite(
  password: string,
): Promise<{ success: boolean }> {
  const response = await fetch("/auth/unlock", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + (Cookies.get("mailboxToken") ?? "") },
    body: JSON.stringify({ password }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Invalid password");
  }

  return response.json();
}
