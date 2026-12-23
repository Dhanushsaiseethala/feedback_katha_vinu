import type { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { clientKey, jsonError, jsonOk, rateLimit, readJson } from "@/lib/http";
import { sessionEventSchema } from "@/lib/validation";

/** Record "video started", "video finished" or a language change for a visit. */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!rateLimit(`event:${clientKey(req)}`, 120, 60_000)) return jsonError(429, "Too many requests");
  const id = z.string().uuid().safeParse((await params).id);
  if (!id.success) return jsonError(400, "Invalid session");
  const parsed = await readJson(req, sessionEventSchema, 1_000);
  if ("response" in parsed) return parsed.response;

  const session = await prisma.session.findUnique({ where: { id: id.data }, select: { videoStartedAt: true, finishedAt: true } });
  if (!session) return jsonError(410, "Session not found");

  const { event, language } = parsed.data;
  const now = new Date();
  if (event === "video_started" && !session.videoStartedAt) {
    await prisma.session.update({ where: { id: id.data }, data: { videoStartedAt: now } });
  } else if (event === "finished") {
    await prisma.session.update({
      where: { id: id.data },
      data: { finishedAt: now, ...(session.videoStartedAt ? {} : { videoStartedAt: now }) },
    });
  } else if (event === "language" && language) {
    await prisma.session.update({ where: { id: id.data }, data: { language } });
  }
  return jsonOk({ ok: true });
}
