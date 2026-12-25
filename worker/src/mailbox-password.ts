// 临时邮箱自设密码：PBKDF2-SHA256（纯 Web Crypto，Worker/Node 均可运行）。
// 存储格式：pbkdf2$<iterations>$<saltB64Url>$<hashB64Url>

const encoder = new TextEncoder();
// Cloudflare Worker 的 Web Crypto PBKDF2 迭代次数上限为 100000，不可超过。
const ITERATIONS = 100_000;
const KEY_BITS = 256;

const encode = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

const decode = (value: string) =>
  Uint8Array.from(
    atob(value.replaceAll("-", "+").replaceAll("_", "/")),
    (c) => c.charCodeAt(0),
  );

async function derive(
  password: string,
  salt: Uint8Array,
  iterations: number,
): Promise<Uint8Array> {
  const base = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    base,
    KEY_BITS,
  );
  return new Uint8Array(bits);
}

export async function hashMailboxPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(password, salt, ITERATIONS);
  return `pbkdf2$${ITERATIONS}$${encode(salt)}$${encode(hash)}`;
}

export async function verifyMailboxPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const [scheme, iterStr, saltB64, hashB64] = stored.split("$");
  if (scheme !== "pbkdf2" || !saltB64 || !hashB64) return false;
  const iterations = Number.parseInt(iterStr, 10);
  if (!Number.isFinite(iterations) || iterations < 1) return false;
  let salt: Uint8Array;
  let expected: Uint8Array;
  try {
    salt = decode(saltB64);
    expected = decode(hashB64);
  } catch {
    return false;
  }
  const candidate = await derive(password, salt, iterations);
  if (candidate.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= candidate[i] ^ expected[i];
  return diff === 0;
}
