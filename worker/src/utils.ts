// worker/src/utils.ts
/**
 * 使用密钥对文本进行简单的 XOR 加密。
 * @param text 要加密的文本。
 * @param secret 加密密钥。
 * @returns 加密后的 Base64 编码字符串。
 */
export function encrypt(text: string, secret: string): string {
  let result = '';
  for (let i = 0; i < text.length; i++) {
    // 对每个字符的 ASCII 码与密钥中对应位置的字符 ASCII 码进行异或操作
    result += String.fromCharCode(text.charCodeAt(i) ^ secret.charCodeAt(i % secret.length));
  }
  // 将加密后的结果转换为 Base64 编码，使其更安全地传输
  return btoa(result);
}

/**
 * 使用密钥对 Base64 编码的加密文本进行解密。
 * @param encryptedText 加密后的 Base64 编码字符串。
 * @param secret 解密密钥。
 * @returns 解密后的原始文本。
 */
export function decrypt(encryptedText: string, secret: string): string {
  // 首先对 Base64 编码的字符串进行解码
  const text = atob(encryptedText);
  let result = '';
  for (let i = 0; i < text.length; i++) {
    // 同样进行异或操作来还原原始字符
    result += String.fromCharCode(text.charCodeAt(i) ^ secret.charCodeAt(i % secret.length));
  }
  return result;
}
/**
 * 由对外站点地址派生可信来源列表：主 origin + 其 www 变体，再叠加逗号分隔的额外来源。
 * 根域与 www 子域共用同一套前端与 API，避免 www 访问被 Origin 校验拦截。
 */
/** 解析逗号分隔的访客域名列表：小写、去端口、去空。 */
export function parseGuestHosts(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase().split(':')[0])
    .filter(Boolean);
}

export function trustedOriginList(baseURL: string, extraRaw?: string, guestHosts: string[] = []): string[] {
  const origins = new Set<string>();
  try {
    const baseOrigin = new URL(baseURL).origin;
    origins.add(baseOrigin);
    const u = new URL(baseOrigin);
    const host = u.hostname;
    const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
    if (!host.startsWith('www.') && host !== 'localhost' && !isIp) {
      u.hostname = `www.${host}`;
      origins.add(u.origin);
    }
  } catch {
    // baseURL 非法时仅返回额外来源，不抛错。
  }
  for (const extra of (extraRaw ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)) {
    origins.add(extra);
  }
  // 访客专用域名（只读收件箱入口）同样视为可信来源，避免其前端调用被 Origin 校验拦截。
  for (const guestHost of guestHosts.map((h) => h.trim().toLowerCase()).filter(Boolean)) {
    origins.add(`https://${guestHost}`);
  }
  return [...origins];
}

/** 判断请求 Origin 是否在可信来源内（Origin 为空视为不可信）。 */
export function isTrustedOrigin(
  baseURL: string,
  origin: string | null | undefined,
  extraRaw?: string,
  guestHosts: string[] = [],
): boolean {
  return Boolean(origin) && trustedOriginList(baseURL, extraRaw, guestHosts).includes(origin!);
}