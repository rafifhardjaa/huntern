import { createHmac, timingSafeEqual } from "node:crypto";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function secret(): string {
  return process.env.CLIPPER_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
}

function sign(userId: string): string {
  return createHmac("sha256", secret()).update(userId).digest("base64url");
}

/** Opaque per-user token the Chrome extension stores instead of the raw UUID. */
export function signClipperToken(userId: string): string {
  return `${userId}.${sign(userId)}`;
}

/** Returns the user id when the token is authentic, otherwise null. */
export function verifyClipperToken(token: string): string | null {
  const cut = token.lastIndexOf(".");
  if (cut <= 0 || !secret()) return null;
  const userId = token.slice(0, cut);
  if (!UUID_RE.test(userId)) return null;

  const provided = Buffer.from(token.slice(cut + 1));
  const expected = Buffer.from(sign(userId));
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return null;
  }
  return userId;
}

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}
