export const MAX_API_KEYS = 3;
export const DEFAULT_MAX_ACTIVE_MAILBOXES = 1000;
export const MAILBOX_LIFETIME_MS = 24 * 60 * 60 * 1000;
// 公共临时箱（未设密码）：48 小时自动删除。
export const PUBLIC_MAILBOX_TTL_MS = 48 * 60 * 60 * 1000;
// 账号自留箱（已设密码）：30 天未登录删除。
export const ACCOUNT_MAILBOX_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const GLOBAL_SHARDS = 16;
export function positive(value: string | undefined, fallback: number) {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : fallback;
}
export function shardLimit(total: number, shard: number) {
  return (
    Math.floor(total / GLOBAL_SHARDS) + (shard < total % GLOBAL_SHARDS ? 1 : 0)
  );
}
export type Rule = { key: string; max: number; seconds: number };
export type Decision = {
  allowed: boolean;
  remaining: number;
  retryAfter: number;
};
