import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { clientKey, jsonError, jsonOk, rateLimit } from "@/lib/http";
import { MAX_VOICE_BYTES } from "@/lib/answer-rules";
import { sniffAudio } from "@/lib/audio";

export const runtime = "nodejs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_NOTES_PER_SESSION = 3;

/** Store a visitor's voice note (for the "What should we improve?" question). */
export async function POST(req: NextRequest) {
  if (!rateLimit(`voice:${clientKey(req)}`, 10, 60_000)) return jsonError(429, "Too many requests");
  const len = Number(req.headers.get("content-length") ?? "0");
  if (len > MAX_VOICE_BYTES + 10_000) return jsonError(413, "Voice note is too long");

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return jsonError(400, "Invalid upload");
  }
  const sessionId = String(form.get("sessionId") ?? "");
  const file = form.get("voice");
  if (!UUID.test(sessionId)) return jsonError(400, "Invalid session");
  if (!(file instanceof Blob) || file.size === 0) return jsonError(400, "No voice note");
  if (file.size > MAX_VOICE_BYTES) return jsonError(413, "Voice note is too long");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffAudio(bytes);
  if (!mime) return jsonError(415, "Unsupported audio format");

  const session = await prisma.session.findUnique({ where: { id: sessionId }, select: { id: true, _count: { select: { voiceNotes: true } } } });
  if (!session) return jsonError(410, "Session not found");
  if (session._count.voiceNotes >= MAX_NOTES_PER_SESSION) return jsonError(400, "Too many voice notes for this visit");

  const note = await prisma.voiceNote.create({ data: { sessionId, mime, data: Buffer.from(bytes) }, select: { id: true } });
  return jsonOk({ voiceNoteId: note.id }, 201);
}
