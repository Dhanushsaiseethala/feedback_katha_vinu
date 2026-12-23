import "server-only";
import { prisma } from "./db";

/** What the visitor page needs. Sent to the browser, so it holds nothing private. */
export type QuestionTypeName = "SINGLE" | "MULTI" | "STARS" | "SMILEYS" | "TEXT";

export interface PublicQuestion {
  id: string;
  type: QuestionTypeName;
  required: boolean;
  textEn: string;
  textTe: string;
  optionsEn: string[];
  optionsTe: string[];
  exclusiveOptions: number[];
  videoTime: number | null;
}

export interface PublicTemple {
  id: string;
  slug: string;
  nameEn: string;
  nameTe: string;
  logoUrl: string | null;
  linesEn: string[];
  linesTe: string[];
  videoId: string;
  intervalSeconds: number;
  needsReview: boolean;
  questions: PublicQuestion[];
}

export interface TempleListItem {
  slug: string;
  nameEn: string;
  nameTe: string;
  logoUrl: string | null;
}

export async function getVisibleTemple(slug: string, opts: { includeHidden?: boolean } = {}): Promise<PublicTemple | null> {
  const temple = await prisma.temple.findUnique({
    where: { slug },
    include: { questions: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] } },
  });
  if (!temple) return null;
  if (temple.status === "HIDDEN" && !opts.includeHidden) return null;
  return toPublic(temple);
}

export async function getTempleById(id: string): Promise<PublicTemple | null> {
  const temple = await prisma.temple.findUnique({
    where: { id },
    include: { questions: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] } },
  });
  return temple ? toPublic(temple) : null;
}

type TempleWithQuestions = NonNullable<Awaited<ReturnType<typeof prisma.temple.findUnique>>> & {
  questions: PublicQuestion[];
};

function toPublic(t: TempleWithQuestions): PublicTemple {
  return {
    id: t.id,
    slug: t.slug,
    nameEn: t.nameEn,
    nameTe: t.nameTe,
    logoUrl: t.logoUrl,
    linesEn: t.linesEn,
    linesTe: t.linesTe,
    videoId: t.videoId,
    intervalSeconds: t.intervalSeconds,
    needsReview: t.reviewStatus !== "APPROVED",
    questions: t.questions.map((q) => ({
      id: q.id,
      type: q.type,
      required: q.required,
      textEn: q.textEn,
      textTe: q.textTe,
      optionsEn: q.optionsEn,
      optionsTe: q.optionsTe,
      exclusiveOptions: q.exclusiveOptions,
      videoTime: q.videoTime,
    })),
  };
}

export async function listVisibleTemples(): Promise<TempleListItem[]> {
  return prisma.temple.findMany({
    where: { status: "VISIBLE" },
    orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
    select: { slug: true, nameEn: true, nameTe: true, logoUrl: true },
  });
}
