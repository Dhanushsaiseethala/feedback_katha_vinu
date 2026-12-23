import { z } from "zod";
import { parseYouTubeId } from "./youtube";
import { QUESTION_TYPES, type QuestionTypeName } from "./answer-rules";
export { checkAnswer, type QuestionRule } from "./answer-rules";
export { QUESTION_TYPES, type QuestionTypeName };

export const LINES_PER_TEMPLE = 10;
export { MAX_TEXT_ANSWER } from "./answer-rules";
import { MAX_TEXT_ANSWER } from "./answer-rules";

const text = (max: number) =>
  z
    .string()
    .transform((s) => s.replace(/\s+/g, " ").trim())
    .pipe(z.string().min(1, "Required").max(max, `At most ${max} characters`));

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(60)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens");

export const languageSchema = z.enum(["en", "te"]);

export const templeInputSchema = z.object({
  slug: slugSchema,
  nameEn: text(200),
  nameTe: text(200),
  linesEn: z.array(text(220)).length(LINES_PER_TEMPLE, `Exactly ${LINES_PER_TEMPLE} lines are required`),
  linesTe: z.array(text(300)).length(LINES_PER_TEMPLE, `Exactly ${LINES_PER_TEMPLE} lines are required`),
  youtube: z
    .string()
    .trim()
    .min(1, "Required")
    .max(500)
    .transform((v, ctx) => {
      const id = parseYouTubeId(v);
      if (!id) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Not a valid YouTube link or video ID" });
        return z.NEVER;
      }
      return id;
    }),
  intervalSeconds: z.coerce.number().int().min(5).max(600).default(30),
  status: z.enum(["VISIBLE", "HIDDEN"]).default("VISIBLE"),
  sortOrder: z.coerce.number().int().min(0).max(10000).default(0),
});
export type TempleInput = z.infer<typeof templeInputSchema>;

export const templePatchSchema = templeInputSchema.partial().extend({
  reviewStatus: z.enum(["NEEDS_REVIEW", "APPROVED"]).optional(),
});

/** Which types use a list of options. */
export const hasOptions = (type: QuestionTypeName) => type === "SINGLE" || type === "MULTI";

export const questionInputSchema = z
  .object({
    type: z.enum(QUESTION_TYPES),
    required: z.boolean().default(false),
    textEn: text(300),
    textTe: text(400),
    optionsEn: z.array(text(150)).max(8).default([]),
    optionsTe: z.array(text(200)).max(8).default([]),
    exclusiveOptions: z.array(z.number().int().min(0).max(7)).max(8).default([]),
    videoTime: z.preprocess(
      (v) => (v === "" || v === undefined || v === null ? null : typeof v === "string" ? Number(v) : v),
      z.number().int().min(0).max(36000).nullable(),
    ),
  })
  .superRefine((q, ctx) => {
    if (hasOptions(q.type)) {
      if (q.optionsEn.length < 2) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["optionsEn"], message: "Add at least 2 options" });
      if (q.optionsTe.length !== q.optionsEn.length) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["optionsTe"], message: "Give every option in both English and Telugu" });
      }
      const lower = q.optionsEn.map((o) => o.toLowerCase());
      if (new Set(lower).size !== lower.length) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["optionsEn"], message: "Options must be different" });
    }
    if (q.type === "MULTI") {
      if (q.exclusiveOptions.some((i) => i >= q.optionsEn.length)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["exclusiveOptions"], message: "Unknown option" });
      }
    }
  })
  .transform((q) =>
    hasOptions(q.type)
      ? { ...q, exclusiveOptions: q.type === "MULTI" ? Array.from(new Set(q.exclusiveOptions)).sort() : [] }
      : { ...q, optionsEn: [], optionsTe: [], exclusiveOptions: [] },
  );
export type QuestionInput = z.infer<typeof questionInputSchema>;

export const reorderSchema = z.object({ ids: z.array(z.string().min(1).max(40)).min(1).max(500) });

export const sessionCreateSchema = z.object({ slug: slugSchema, language: languageSchema });

export const sessionEventSchema = z.object({
  event: z.enum(["video_started", "finished", "language"]),
  language: languageSchema.optional(),
});

/** A visitor's answer as sent by the browser. Checked against the question in checkAnswer(). */
export const answerSchema = z.object({
  sessionId: z.string().uuid(),
  questionId: z.string().min(1).max(40),
  skipped: z.boolean().default(false),
  choices: z.array(z.number().int().min(0).max(7)).max(8).default([]),
  rating: z.number().int().min(1).max(5).nullable().default(null),
  text: z
    .string()
    .max(MAX_TEXT_ANSWER)
    .transform((s) => s.trim())
    .nullable()
    .default(null),
  voiceNoteId: z.string().regex(/^[a-z0-9]{10,40}$/i).nullable().default(null),
});
export type AnswerInput = z.infer<typeof answerSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(1).max(200),
});

export const youtubeCheckSchema = z.object({ url: z.string().trim().min(1).max(500) });

export const reportQuerySchema = z.object({
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

/** Turn a ZodError into { field: message } for forms. */
export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
