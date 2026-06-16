/**
 * Session auth for the dashboard — a single shared login behind a signed cookie.
 *
 * The cookie value is `${payload}.${signature}` where `payload` is a base64url
 * JSON blob ({ sub, exp }) and `signature` is its HMAC-SHA256 (base64url) keyed
 * on SESSION_SECRET. No DB, no session store — verification is pure crypto, so
 * this works unchanged in both the proxy (Node runtime) and route handlers.
 *
 * Web Crypto (`crypto.subtle`) only — no `node:crypto` import — to stay portable.
 */

const COOKIE_NAME = "the90th_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days — "stay logged in"

export const SESSION_COOKIE = COOKIE_NAME;
export const SESSION_MAX_AGE = MAX_AGE_SECONDS;

const encoder = new TextEncoder();

function base64urlEncode(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = "";
  for (const byte of arr) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64urlDecodeToString(value: string): string {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  return atob(padded);
}

/** Constant-time string comparison to avoid leaking match length via timing. */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not set");
  return secret;
}

async function sign(payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return base64urlEncode(signature);
}

/** Mint a signed session token for the given user, valid for SESSION_MAX_AGE. */
export async function createSessionToken(sub: string): Promise<string> {
  const claims = { sub, exp: Date.now() + MAX_AGE_SECONDS * 1000 };
  const payload = base64urlEncode(encoder.encode(JSON.stringify(claims)));
  const signature = await sign(payload);
  return `${payload}.${signature}`;
}

/** Verify a session token. Returns true only if the signature and expiry hold. */
export async function verifySessionToken(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;

  const expected = await sign(payload);
  if (!timingSafeEqual(signature, expected)) return false;

  try {
    const claims = JSON.parse(base64urlDecodeToString(payload)) as { exp?: number };
    if (typeof claims.exp !== "number" || claims.exp < Date.now()) return false;
  } catch {
    return false;
  }
  return true;
}

/** Validate submitted credentials against the configured dashboard login. */
export function checkCredentials(username: string, password: string): boolean {
  const expectedUser = process.env.DASHBOARD_USER;
  const expectedPassword = process.env.DASHBOARD_PASSWORD;
  if (!expectedUser || !expectedPassword) {
    throw new Error("DASHBOARD_USER / DASHBOARD_PASSWORD are not set");
  }
  // Compare both fields unconditionally so timing doesn't reveal which was wrong.
  const userOk = timingSafeEqual(username, expectedUser);
  const passOk = timingSafeEqual(password, expectedPassword);
  return userOk && passOk;
}
