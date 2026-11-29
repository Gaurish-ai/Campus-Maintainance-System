const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;
const encoder = new TextEncoder();

function toHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function sign(expiresAt: number, secret: string) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toHex(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(String(expiresAt)))));
}

export async function createAdminSession() {
  const secret = process.env.ADMIN_PASSWORD;
  if (!secret) return null;
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS;
  return `${expiresAt}.${await sign(expiresAt, secret)}`;
}

export async function isValidAdminToken(token: string | undefined) {
  const secret = process.env.ADMIN_PASSWORD;
  if (!secret || !token) return false;
  const [expiryText, providedSignature] = token.split('.');
  const expiresAt = Number(expiryText);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= Math.floor(Date.now() / 1000) || !providedSignature) return false;
  const expectedSignature = await sign(expiresAt, secret);
  if (providedSignature.length !== expectedSignature.length) return false;
  let diff = 0;
  for (let index = 0; index < expectedSignature.length; index += 1) diff |= expectedSignature.charCodeAt(index) ^ providedSignature.charCodeAt(index);
  return diff === 0;
}
