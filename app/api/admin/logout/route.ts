import type { NextRequest } from "next/server";
import { isSameOrigin, jsonError, jsonOk } from "@/lib/http";
import { ADMIN_COOKIE } from "@/lib/session-token";

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return jsonError(403, "Cross-site request blocked");
  const res = jsonOk({ ok: true });
  res.cookies.set(ADMIN_COOKIE, "", { httpOnly: true, sameSite: "strict", path: "/", maxAge: 0 });
  return res;
}
