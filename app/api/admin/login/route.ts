import type { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { clientKey, isSameOrigin, jsonError, jsonOk, rateLimit, readJson } from "@/lib/http";
import { loginSchema } from "@/lib/validation";
import { ADMIN_COOKIE, SESSION_HOURS, signAdminToken } from "@/lib/session-token";

// Compared when the email is unknown, so both cases take about the same time.
let dummyHash: string | null = null;
function getDummyHash(): string {
  if (!dummyHash) dummyHash = bcrypt.hashSync(crypto.randomUUID(), 12);
  return dummyHash;
}

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return jsonError(403, "Cross-site request blocked");
  const ip = clientKey(req);
  if (!rateLimit(`login:${ip}`, 10, 15 * 60_000)) return jsonError(429, "Too many attempts. Please wait 15 minutes.");
  const parsed = await readJson(req, loginSchema, 2_000);
  if ("response" in parsed) return parsed.response;
  const { email, password } = parsed.data;
  if (!rateLimit(`login-email:${email}`, 10, 15 * 60_000)) return jsonError(429, "Too many attempts. Please wait 15 minutes.");

  const admin = await prisma.admin.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, admin?.passwordHash ?? getDummyHash());
  if (!admin || !ok) return jsonError(401, "Wrong email or password");

  const token = await signAdminToken({ sub: admin.id, email: admin.email, role: admin.role });
  const res = jsonOk({ ok: true });
  res.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
  return res;
}
