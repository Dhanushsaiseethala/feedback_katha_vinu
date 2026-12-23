import "server-only";
import { Prisma, type QuestionType } from "@prisma/client";
import { prisma } from "./db";
export { reportsToCsv, responsesToCsv } from "./csv";

export interface TempleReport {
  templeId: string;
  slug: string;
  nameEn: string;
  scans: number;
  videosStarted: number;
  videosFinished: number;
  /** Visits that answered at least one question (not skipped). */
  responses: number;
  /** Average of all 1–5 star answers, or null when there are none. */
  avgStars: number | null;
  /** Average of all smiley answers (1 = very bad … 5 = very good). */
  avgSmileys: number | null;
  /** Written comments and voice notes. */
  comments: number;
}

export interface DateRange {
  from?: string;
  to?: string;
}

/** Dates are inclusive calendar days (UTC). */
export function rangeBounds(range: DateRange): { from: Date; to: Date } {
  return {
    from: range.from ? new Date(`${range.from}T00:00:00Z`) : new Date("1970-01-01T00:00:00Z"),
    to: range.to ? new Date(new Date(`${range.to}T00:00:00Z`).getTime() + 86_400_000) : new Date("9999-12-31T00:00:00Z"),
  };
}

const round1 = (n: number | null) => (n === null ? null : Math.round(n * 10) / 10);

/** Per-temple summary. */
export async function templeReports(range: DateRange = {}): Promise<TempleReport[]> {
  const { from, to } = rangeBounds(range);
  const rows = await prisma.$queryRaw<
    {
      id: string;
      slug: string;
      name_en: string;
      scans: bigint;
      started: bigint;
      finished: bigint;
      responses: bigint;
      avg_stars: number | null;
      avg_smileys: number | null;
      comments: bigint;
    }[]
  >(Prisma.sql`
    SELECT t.id, t.slug, t.name_en,
      COALESCE(s.scans, 0) AS scans,
      COALESCE(s.started, 0) AS started,
      COALESCE(s.finished, 0) AS finished,
      COALESCE(a.responses, 0) AS responses,
      a.avg_stars::float8 AS avg_stars,
      a.avg_smileys::float8 AS avg_smileys,
      COALESCE(a.comments, 0) AS comments
    FROM temples t
    LEFT JOIN (
      SELECT temple_id,
        COUNT(*) AS scans,
        COUNT(video_started_at) AS started,
        COUNT(finished_at) AS finished
      FROM sessions
      WHERE started_at >= ${from} AND started_at < ${to}
      GROUP BY temple_id
    ) s ON s.temple_id = t.id
    LEFT JOIN (
      SELECT se.temple_id,
        COUNT(DISTINCT an.session_id) FILTER (WHERE NOT an.skipped) AS responses,
        AVG(an.rating) FILTER (WHERE NOT an.skipped AND q.type = 'STARS') AS avg_stars,
        AVG(an.rating) FILTER (WHERE NOT an.skipped AND q.type = 'SMILEYS') AS avg_smileys,
        COUNT(*) FILTER (WHERE NOT an.skipped AND q.type = 'TEXT') AS comments
      FROM answers an
      JOIN sessions se ON se.id = an.session_id
      JOIN questions q ON q.id = an.question_id
      WHERE se.started_at >= ${from} AND se.started_at < ${to}
      GROUP BY se.temple_id
    ) a ON a.temple_id = t.id
    ORDER BY t.sort_order ASC, t.name_en ASC
  `);

  return rows.map((r) => ({
    templeId: r.id,
    slug: r.slug,
    nameEn: r.name_en,
    scans: Number(r.scans),
    videosStarted: Number(r.started),
    videosFinished: Number(r.finished),
    responses: Number(r.responses),
    avgStars: round1(r.avg_stars),
    avgSmileys: round1(r.avg_smileys),
    comments: Number(r.comments),
  }));
}

// ---- one temple in detail -----------------------------------------------------

export interface QuestionStats {
  id: string;
  type: QuestionType;
  required: boolean;
  textEn: string;
  textTe: string;
  optionsEn: string[];
  answered: number;
  skipped: number;
  /** SINGLE / MULTI: how many visitors chose each option. */
  optionCounts: number[];
  /** STARS / SMILEYS: how many chose 1..5 (index 0 = 1). */
  ratingCounts: number[];
  average: number | null;
}

export interface Comment {
  answeredAt: Date;
  language: string;
  text: string | null;
  voiceNoteId: string | null;
}

export interface TempleDetail {
  temple: { id: string; slug: string; nameEn: string; nameTe: string };
  summary: TempleReport | null;
  questions: QuestionStats[];
  comments: Comment[];
  commentsTotal: number;
}

const MAX_COMMENTS_SHOWN = 200;

export async function templeDetail(templeId: string, range: DateRange = {}): Promise<TempleDetail | null> {
  const temple = await prisma.temple.findUnique({ where: { id: templeId }, select: { id: true, slug: true, nameEn: true, nameTe: true } });
  if (!temple) return null;
  const { from, to } = rangeBounds(range);
  const inRange = { session: { templeId, startedAt: { gte: from, lt: to } } };

  const [summaries, questions, answers, comments, commentsTotal] = await Promise.all([
    templeReports(range),
    prisma.question.findMany({ where: { templeId }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
    prisma.answer.findMany({
      where: { ...inRange, question: { type: { not: "TEXT" } } },
      select: { questionId: true, skipped: true, choices: true, rating: true },
    }),
    prisma.answer.findMany({
      where: { ...inRange, skipped: false, question: { type: "TEXT" } },
      orderBy: { answeredAt: "desc" },
      take: MAX_COMMENTS_SHOWN,
      select: { answeredAt: true, textValue: true, voiceNoteId: true, session: { select: { language: true } } },
    }),
    prisma.answer.count({ where: { ...inRange, skipped: false, question: { type: "TEXT" } } }),
  ]);
  const textCounts = await prisma.answer.groupBy({
    by: ["questionId", "skipped"],
    where: { ...inRange, question: { type: "TEXT" } },
    _count: { _all: true },
  });

  const stats = new Map<string, QuestionStats>(
    questions.map((q) => [
      q.id,
      {
        id: q.id,
        type: q.type,
        required: q.required,
        textEn: q.textEn,
        textTe: q.textTe,
        optionsEn: q.optionsEn,
        answered: 0,
        skipped: 0,
        optionCounts: q.optionsEn.map(() => 0),
        ratingCounts: [0, 0, 0, 0, 0],
        average: null,
      },
    ]),
  );
  for (const a of answers) {
    const s = stats.get(a.questionId);
    if (!s) continue;
    if (a.skipped) {
      s.skipped++;
      continue;
    }
    s.answered++;
    for (const c of a.choices) if (c < s.optionCounts.length) s.optionCounts[c]++;
    if (a.rating !== null && a.rating >= 1 && a.rating <= 5) s.ratingCounts[a.rating - 1]++;
  }
  for (const g of textCounts) {
    const s = stats.get(g.questionId);
    if (!s) continue;
    if (g.skipped) s.skipped += g._count._all;
    else s.answered += g._count._all;
  }
  for (const s of stats.values()) {
    const n = s.ratingCounts.reduce((x, y) => x + y, 0);
    s.average = n > 0 ? round1(s.ratingCounts.reduce((sum, c, i) => sum + c * (i + 1), 0) / n) : null;
  }

  return {
    temple,
    summary: summaries.find((r) => r.templeId === templeId) ?? null,
    questions: [...stats.values()],
    comments: comments.map((c) => ({ answeredAt: c.answeredAt, language: c.session.language, text: c.textValue, voiceNoteId: c.voiceNoteId })),
    commentsTotal,
  };
}

/** Every feedback response for one temple (one row per visit that answered something), for CSV export. */
export async function templeResponses(templeId: string, range: DateRange = {}) {
  const { from, to } = rangeBounds(range);
  const [questions, sessions] = await Promise.all([
    prisma.question.findMany({ where: { templeId }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
    prisma.session.findMany({
      where: { templeId, startedAt: { gte: from, lt: to }, answers: { some: {} } },
      orderBy: { startedAt: "asc" },
      take: 50_000,
      select: {
        startedAt: true,
        finishedAt: true,
        language: true,
        answers: { select: { questionId: true, skipped: true, choices: true, rating: true, textValue: true, voiceNoteId: true } },
      },
    }),
  ]);
  return { questions, sessions };
}
