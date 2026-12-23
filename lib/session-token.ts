/**
 * Admin session tokens (signed JWT in an httpOnly cookie).
 * Edge-safe: used by middleware.ts as well as by route handlers.
 */
import { SignJWT, jwtVerify } from "jose";

export const ADMIN_COOKIE = "ts_admin";
export const SESSION_HOURS = 8;

export interface AdminClaims {
  sub: string; // admin id
  email: string;
  role: "ADMIN" | "EDITOR";
}

function secret(): Uint8Array {
  const s = process.env.ADMIN_JWT_SECRET;
  if (!s || s.length < 32) {
    throw new Error("ADMIN_JWT_SECRET must be set and at least 32 characters long");
  }
  return new TextEncoder().encode(s);
}

export async function signAdminToken(claims: AdminClaims): Promise<string> {
  return new SignJWT({ email: claims.email, role: claims.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setIssuer("temple-stories")
    .setAudience("temple-stories-admin")
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(secret());
}

export async function verifyAdminToken(token: string | undefined | null): Promise<AdminClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), {
      issuer: "temple-stories",
      audience: "temple-stories-admin",
      algorithms: ["HS256"],
    });
    if (typeof payload.sub !== "string" || typeof payload.email !== "string") return null;
    const role = payload.role === "EDITOR" ? "EDITOR" : payload.role === "ADMIN" ? "ADMIN" : null;
    if (!role) return null;
    return { sub: payload.sub, email: payload.email, role };
  } catch {
    return null;
  }
}
