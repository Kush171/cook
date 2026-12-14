/**
 * Аутентификация: хеширование паролей (scrypt), проверка и
 * подписанные httpOnly-куки сессий.
 *
 * В проде SESSION_SECRET ОБЯЗАТЕН (без него приложение не уйдёт в прод).
 * Для локального JSON-мока допускается временный dev-секрет.
 */
import crypto from "node:crypto";

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 32;
const SALT_LEN = 16;
const MAX_AGE_SEC = 60 * 60 * 24 * 30; // 30 дней

const getSecret = (): string => {
  const secret = process.env.SESSION_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET не задан. В проде задайте SESSION_SECRET в окружении, иначе сессии будут недостоверны.",
    );
  }
  return "dev-only-insecure-secret-do-not-use-in-prod";
};

export const SESSION_COOKIE = "pp_session";
export const SESSION_MAX_AGE = MAX_AGE_SEC;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(SALT_LEN).toString("hex");
  const derived = crypto.scryptSync(password, salt, KEY_LEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P });
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt}$${derived.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string | null): boolean {
  if (!stored) return false;
  try {
    const [scheme, n, r, p, salt, hashHex] = stored.split("$");
    if (scheme !== "scrypt" || !n || !r || !p || !salt || !hashHex) return false;
    const derived = crypto.scryptSync(password, salt, KEY_LEN, {
      N: Number(n),
      r: Number(r),
      p: Number(p),
    });
    const expected = Buffer.from(hashHex, "hex");
    if (expected.length !== derived.length) return false;
    return crypto.timingSafeEqual(expected, derived);
  } catch {
    return false;
  }
}

const base64url = (input: Buffer | string) =>
  Buffer.from(typeof input === "string" ? input : input.toString()).toString("base64url");

const sign = (payload: string) =>
  crypto.createHmac("sha256", getSecret()).update(payload).digest("base64url");

export function createSessionToken(userId: number): string {
  const exp = Date.now() + MAX_AGE_SEC * 1000;
  const payload = base64url(JSON.stringify({ uid: userId, exp }));
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined | null): { userId: number } | null {
  if (!token || !token.includes(".")) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = sign(payload);
  const actual = Buffer.from(signature, "base64url");
  const expectedBuf = Buffer.from(expected, "base64url");
  if (actual.length !== expectedBuf.length || !crypto.timingSafeEqual(actual, expectedBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { uid?: number; exp?: number };
    if (!parsed || typeof parsed.uid !== "number" || typeof parsed.exp !== "number") return null;
    if (parsed.exp < Date.now()) return null;
    return { userId: parsed.uid };
  } catch {
    return null;
  }
}

export const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim().toLowerCase());

export const normalizeEmail = (value: string) => value.trim().toLowerCase().slice(0, 254);

export const getSessionFromCookies = (cookieHeader: string | null) => {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
  if (!match?.[1]) return null;
  return verifySessionToken(decodeURIComponent(match[1]));
};

export function sessionCookieHeader(token: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; Path=/; Max-Age=${MAX_AGE_SEC}; SameSite=Lax${secure}`;
}

export function clearSessionCookieHeader(): string {
  return `${SESSION_COOKIE}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax`;
}
