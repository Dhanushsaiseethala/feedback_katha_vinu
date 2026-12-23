import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { clientKey, jsonError, jsonOk, rateLimit, readJson } from "@/lib/http";
import { sessionCreateSchema } from "@/lib/validation";

/** A visitor opened a temple page (counted as a "scan"). No personal data is stored. */
export async function POST(req: NextRequest) {
  if (!rateLimit(`session:${clientKey(req)}`, 30, 60_000)) return jsonError(429, "Too many requests");
  const parsed = await readJson(req, sessionCreateSchema, 2_000);
  if ("response" in parsed) return parsed.response;
  const temple = await prisma.temple.findFirst({ where: { slug: parsed.data.slug, status: "VISIBLE" }, select: { id: true } });
  if (!temple) return jsonError(404, "Unknown temple");
  const session = await prisma.session.create({
    data: { templeId: temple.id, language: parsed.data.language },
    select: { id: true },
  });
  return jsonOk({ sessionId: session.id }, 201);
}
