import { SignJWT, jwtVerify } from "jose";

// Primitif JWT murni (tanpa next/headers) supaya bisa dipakai juga di
// middleware.ts yang jalan di Edge Runtime.

export const SESSION_COOKIE_NAME = "stokpintar_session";
export const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 hari

export interface SessionPayload {
  userId: string;
  email: string;
}

function getSecretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET belum di-set di environment (.env)");
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return { userId: payload.userId as string, email: payload.email as string };
  } catch {
    return null;
  }
}
