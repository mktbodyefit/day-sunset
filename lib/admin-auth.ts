import { createHash, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const COOKIE = "bf_admin_session";

function tokenFromPassword(password: string) {
  const secret = process.env.ADMIN_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "bodyfit";
  return createHash("sha256").update(`${password}:${secret}`).digest("hex");
}

export function expectedAdminToken() {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return null;
  return tokenFromPassword(password);
}

export function verifyAdminPassword(password: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const a = Buffer.from(password);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function setAdminSession() {
  const token = expectedAdminToken();
  if (!token) throw new Error("ADMIN_PASSWORD não configurada");
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearAdminSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function isAdminAuthenticated() {
  const expected = expectedAdminToken();
  if (!expected) return false;
  const jar = await cookies();
  const value = jar.get(COOKIE)?.value;
  if (!value || value.length !== expected.length) return false;
  try {
    return timingSafeEqual(Buffer.from(value), Buffer.from(expected));
  } catch {
    return false;
  }
}
