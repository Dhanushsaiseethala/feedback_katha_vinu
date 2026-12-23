/** Checks the content rules from the brief against the seed data for all 10 temples. */
import { describe, expect, it } from "vitest";
import { TEMPLES } from "@/prisma/data/temples";
import { FEEDBACK_QUESTIONS } from "@/prisma/data/feedback-questions";
import { questionInputSchema, templeInputSchema } from "@/lib/validation";

const EXPECTED: Record<string, string> = {
  tirupati: "YBBHTuZddiE",
  srisailam: "13r-P8hDG48",
  "kanaka-durga": "2k84vGTUntI",
  srikalahasti: "cc0NJY8Rt24",
  simhachalam: "lxpI48tt5gU",
  annavaram: "DSwFI_XtslI",
  kanipakam: "3dkSqahPJQc",
  "dwaraka-tirumala": "jVB84v4tJvY",
  vadapalli: "X8MN4W96u_I",
  mahanandi: "OX9U4E-GDRA",
};
const TELUGU = /[\u0C00-\u0C7F]/;

describe("seed content", () => {
  it("has exactly the 10 temples with the right video IDs", () => {
    expect(Object.fromEntries(TEMPLES.map((t) => [t.slug, t.videoId]))).toEqual(EXPECTED);
  });

  describe.each(TEMPLES)("$slug", (t) => {
    it("passes the admin validation", () => {
      const r = templeInputSchema.safeParse({ ...t, youtube: t.videoId });
      expect(r.success, JSON.stringify(r.error?.issues)).toBe(true);
    });

    it("has exactly 10 lines in English and Telugu", () => {
      expect(t.linesEn).toHaveLength(10);
      expect(t.linesTe).toHaveLength(10);
      t.linesTe.forEach((l) => expect(l).toMatch(TELUGU));
      expect(t.nameTe).toMatch(TELUGU);
    });

    it("tells legends with 'According to tradition' in both languages", () => {
      t.linesEn.forEach((l, i) => {
        expect(t.linesTe[i].startsWith("సంప్రదాయం ప్రకారం")).toBe(l.startsWith("According to tradition"));
      });
      // "According to tradition" never appears in the middle of a line.
      t.linesEn.forEach((l) => expect(l.indexOf("According to tradition")).toBeLessThanOrEqual(0));
    });
  });
});

describe("standard feedback questions", () => {
  it("has the 10 questions in the agreed order and types", () => {
    expect(FEEDBACK_QUESTIONS.map((q) => q.type)).toEqual(["SINGLE", "STARS", "SINGLE", "SMILEYS", "SMILEYS", "SMILEYS", "MULTI", "SINGLE", "SINGLE", "TEXT"]);
    expect(FEEDBACK_QUESTIONS.map((q) => q.required)).toEqual([true, true, false, false, false, false, false, false, false, false]);
  });

  it.each(FEEDBACK_QUESTIONS.map((q, i) => [i + 1, q] as const))("question %i passes the admin validation", (_n, q) => {
    const r = questionInputSchema.safeParse({
      type: q.type,
      required: q.required,
      textEn: q.en,
      textTe: q.te,
      optionsEn: q.optionsEn ?? [],
      optionsTe: q.optionsTe ?? [],
      exclusiveOptions: q.exclusiveOptions ?? [],
      videoTime: null,
    });
    expect(r.success, JSON.stringify(r.error?.issues)).toBe(true);
    expect(q.te).toMatch(TELUGU);
    (q.optionsTe ?? []).forEach((o) => expect(o).toMatch(TELUGU));
  });

  it("lets 'No' in the overcharging question stand on its own", () => {
    const q = FEEDBACK_QUESTIONS[6];
    expect(q.optionsEn?.[0]).toBe("No");
    expect(q.exclusiveOptions).toEqual([0]);
  });
});
