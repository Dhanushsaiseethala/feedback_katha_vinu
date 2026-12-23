import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { clientKey, jsonError, jsonOk, rateLimit, readJson } from "@/lib/http";
import { answerSchema, checkAnswer } from "@/lib/validation";

/**
 * Store a visitor's feedback answer. The answer is checked here against the question
 * (type, options, required) — the browser is not trusted. Sending the same answer
 * again (a retried upload) updates the one row for that visit and question.
 */
export async function POST(req: NextRequest) {
  if (!rateLimit(`answer:${clientKey(req)}`, 120, 60_000)) return jsonError(429, "Too many requests");
  const parsed = await readJson(req, answerSchema, 8_000);
  if ("response" in parsed) return parsed.response;
  const a = parsed.data;

  const session = await prisma.session.findUnique({ where: { id: a.sessionId }, select: { templeId: true } });
  if (!session) return jsonError(410, "Session not found");
  const question = await prisma.question.findUnique({
    where: { id: a.questionId },
    select: { templeId: true, type: true, required: true, optionsEn: true, exclusiveOptions: true },
  });
  if (!question || question.templeId !== session.templeId) return jsonError(400, "Question does not belong to this temple");

  const problem = checkAnswer(
    { type: question.type, required: question.required, optionsCount: question.optionsEn.length, exclusiveOptions: question.exclusiveOptions },
    a,
  );
  if (problem) return jsonError(400, problem);

  if (a.voiceNoteId) {
    if (a.skipped || question.type !== "TEXT") return jsonError(400, "A voice note is only allowed for a comment question");
    const note = await prisma.voiceNote.findUnique({ where: { id: a.voiceNoteId }, select: { sessionId: true } });
    if (!note || note.sessionId !== a.sessionId) return jsonError(400, "Voice note not found");
  }

  // Only keep the fields that belong to this question type.
  const data = a.skipped
    ? { skipped: true, choices: [], rating: null, textValue: null, voiceNoteId: null }
    : {
        skipped: false,
        choices: question.type === "SINGLE" || question.type === "MULTI" ? [...a.choices].sort((x, y) => x - y) : [],
        rating: question.type === "STARS" || question.type === "SMILEYS" ? a.rating : null,
        textValue: question.type === "TEXT" ? a.text || null : null,
        voiceNoteId: question.type === "TEXT" ? a.voiceNoteId : null,
      };

  await prisma.answer.upsert({
    where: { sessionId_questionId: { sessionId: a.sessionId, questionId: a.questionId } },
    create: { sessionId: a.sessionId, questionId: a.questionId, ...data },
    update: { ...data, answeredAt: new Date() },
  });
  return jsonOk({ ok: true }, 201);
}
