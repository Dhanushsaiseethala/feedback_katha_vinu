/**
 * Loads the 10 temples, their feedback questions, and the first admin.
 *
 *   npm run db:seed              -> adds missing temples, and the standard feedback questions to any
 *                                   temple that has none (never overwrites admin edits)
 *   npm run db:seed -- --reset   -> restores the 10 seed temples' content AND their standard questions
 *                                   (removes those temples' existing answers)
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { TEMPLES } from "./data/temples";
import { FEEDBACK_QUESTIONS } from "./data/feedback-questions";

const prisma = new PrismaClient();

function standardQuestions() {
  return FEEDBACK_QUESTIONS.map((q, i) => ({
    type: q.type,
    required: q.required,
    textEn: q.en,
    textTe: q.te,
    optionsEn: q.optionsEn ?? [],
    optionsTe: q.optionsTe ?? [],
    exclusiveOptions: q.exclusiveOptions ?? [],
    videoTime: null,
    sortOrder: i,
  }));
}

async function main() {
  const reset = process.argv.includes("--reset");

  for (const [order, t] of TEMPLES.entries()) {
    const existing = await prisma.temple.findUnique({ where: { slug: t.slug }, include: { _count: { select: { questions: true } } } });
    const data = {
      slug: t.slug,
      nameEn: t.nameEn,
      nameTe: t.nameTe,
      linesEn: t.linesEn,
      linesTe: t.linesTe,
      videoId: t.videoId,
      intervalSeconds: 30,
      status: "VISIBLE" as const,
      reviewStatus: "NEEDS_REVIEW" as const,
      sortOrder: order,
    };

    if (!existing) {
      await prisma.temple.create({ data: { ...data, questions: { create: standardQuestions() } } });
      console.log(`+ added ${t.slug} (${FEEDBACK_QUESTIONS.length} feedback questions)`);
    } else if (reset) {
      await prisma.$transaction(async (tx) => {
        await tx.question.deleteMany({ where: { templeId: existing.id } });
        await tx.temple.update({ where: { id: existing.id }, data: { ...data, questions: { create: standardQuestions() } } });
      });
      console.log(`~ reset ${t.slug}`);
    } else if (existing._count.questions === 0) {
      await prisma.question.createMany({ data: standardQuestions().map((q) => ({ ...q, templeId: existing.id })) });
      console.log(`+ ${t.slug}: added ${FEEDBACK_QUESTIONS.length} feedback questions`);
    } else {
      console.log(`= ${t.slug} unchanged (use --reset to restore the originals)`);
    }
  }

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if ((await prisma.admin.count()) === 0) {
    if (email && password) {
      if (password.length < 10) throw new Error("ADMIN_PASSWORD must be at least 10 characters");
      await prisma.admin.create({ data: { email, passwordHash: await bcrypt.hash(password, 12), role: "ADMIN" } });
      console.log(`+ admin ${email} created`);
    } else {
      console.log("! No admin exists. Set ADMIN_EMAIL and ADMIN_PASSWORD and run the seed again, or run `npm run admin:create`.");
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
