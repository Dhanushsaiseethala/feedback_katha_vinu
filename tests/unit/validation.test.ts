import { describe, expect, it } from "vitest";
import { answerSchema, checkAnswer, questionInputSchema, slugSchema, templeInputSchema } from "@/lib/validation";
import { csvCell, responsesToCsv } from "@/lib/csv";

describe("validation", () => {
  it("rejects bad slugs", () => {
    expect(slugSchema.safeParse("Tirupati Temple").success).toBe(false);
    expect(slugSchema.safeParse("a--b").success).toBe(false);
    expect(slugSchema.safeParse("dwaraka-tirumala").success).toBe(true);
  });

  it("requires exactly 10 lines", () => {
    const base = { slug: "x-y", nameEn: "A", nameTe: "అ", linesTe: Array(10).fill("అ"), youtube: "YBBHTuZddiE" };
    expect(templeInputSchema.safeParse({ ...base, linesEn: Array(9).fill("a") }).success).toBe(false);
    expect(templeInputSchema.safeParse({ ...base, linesEn: Array(10).fill("a") }).success).toBe(true);
  });

  it("extracts the YouTube ID from a link", () => {
    const r = templeInputSchema.parse({
      slug: "xy",
      nameEn: "A",
      nameTe: "అ",
      linesEn: Array(10).fill("a"),
      linesTe: Array(10).fill("అ"),
      youtube: "https://youtu.be/YBBHTuZddiE?si=1",
    });
    expect(r.youtube).toBe("YBBHTuZddiE");
    expect(r.intervalSeconds).toBe(30);
  });

  it("validates feedback questions by type", () => {
    const q = { type: "SINGLE", required: true, textEn: "Q?", textTe: "ప్ర?", optionsEn: ["Yes", "No"], optionsTe: ["అవును", "కాదు"] };
    expect(questionInputSchema.safeParse(q).success).toBe(true);
    expect(questionInputSchema.safeParse({ ...q, optionsEn: ["Yes"], optionsTe: ["అవును"] }).success).toBe(false);
    expect(questionInputSchema.safeParse({ ...q, optionsEn: ["a", "A"] }).success).toBe(false);
    expect(questionInputSchema.safeParse({ ...q, optionsTe: ["అవును"] }).success).toBe(false);
    expect(questionInputSchema.parse({ ...q, videoTime: "" }).videoTime).toBeNull();
    // Options are dropped for rating and comment questions.
    const stars = questionInputSchema.parse({ ...q, type: "STARS" });
    expect(stars.optionsEn).toEqual([]);
    expect(questionInputSchema.safeParse({ ...q, type: "QUIZ" }).success).toBe(false);
  });

  it("validates visitor answers strictly", () => {
    const ok = { sessionId: "6f1c0d0e-3c2b-4a8e-9a43-1b2c3d4e5f60", questionId: "abc", skipped: false, choices: [1], rating: null, text: null, voiceNoteId: null };
    expect(answerSchema.safeParse(ok).success).toBe(true);
    expect(answerSchema.safeParse({ ...ok, rating: 6 }).success).toBe(false);
    expect(answerSchema.safeParse({ ...ok, sessionId: "1" }).success).toBe(false);
    expect(answerSchema.safeParse({ ...ok, text: "x".repeat(1001) }).success).toBe(false);
  });

  it("checks each answer against its question", () => {
    const none = { skipped: false, choices: [] as number[], rating: null, text: null, voiceNoteId: null };
    const single = { type: "SINGLE" as const, required: true, optionsCount: 2, exclusiveOptions: [] };
    expect(checkAnswer(single, { ...none, choices: [1] })).toBeNull();
    expect(checkAnswer(single, { ...none, choices: [0, 1] })).not.toBeNull();
    expect(checkAnswer(single, { ...none, choices: [2] })).not.toBeNull();
    expect(checkAnswer(single, { ...none, skipped: true })).not.toBeNull(); // required: cannot skip

    const multi = { type: "MULTI" as const, required: false, optionsCount: 5, exclusiveOptions: [0] };
    expect(checkAnswer(multi, { ...none, choices: [1, 3] })).toBeNull();
    expect(checkAnswer(multi, { ...none, choices: [0] })).toBeNull();
    expect(checkAnswer(multi, { ...none, choices: [0, 2] })).not.toBeNull(); // "No" with a "Yes"
    expect(checkAnswer(multi, { ...none, choices: [1, 1] })).not.toBeNull();
    expect(checkAnswer(multi, { ...none, skipped: true })).toBeNull(); // optional: can skip

    const stars = { type: "STARS" as const, required: true, optionsCount: 0, exclusiveOptions: [] };
    expect(checkAnswer(stars, { ...none, rating: 5 })).toBeNull();
    expect(checkAnswer(stars, { ...none, rating: null })).not.toBeNull();

    const text = { type: "TEXT" as const, required: false, optionsCount: 0, exclusiveOptions: [] };
    expect(checkAnswer(text, { ...none, text: "More water taps" })).toBeNull();
    expect(checkAnswer(text, { ...none, voiceNoteId: "abc123def456" })).toBeNull();
    expect(checkAnswer(text, none)).not.toBeNull();
  });

  it("exports one CSV row per visit with readable answers", () => {
    const csv = responsesToCsv(
      [
        { id: "a", type: "SINGLE", textEn: "Darshan?", optionsEn: ["Yes", "Not yet"] },
        { id: "b", type: "MULTI", textEn: "Overcharged?", optionsEn: ["No", "Parking", "Shops"] },
        { id: "c", type: "STARS", textEn: "Overall", optionsEn: [] },
        { id: "d", type: "TEXT", textEn: "Improve?", optionsEn: [] },
      ],
      [
        {
          startedAt: new Date("2026-12-01T10:00:00Z"),
          finishedAt: null,
          language: "te",
          answers: [
            { questionId: "a", skipped: false, choices: [0], rating: null, textValue: null, voiceNoteId: null },
            { questionId: "b", skipped: false, choices: [1, 2], rating: null, textValue: null, voiceNoteId: null },
            { questionId: "c", skipped: false, choices: [], rating: 4, textValue: null, voiceNoteId: null },
            { questionId: "d", skipped: false, choices: [], rating: null, textValue: "=cmd", voiceNoteId: "v1" },
          ],
        },
      ],
    );
    const lines = csv.replace("\uFEFF", "").trim().split("\r\n");
    expect(lines[0]).toBe("Visit started (UTC),Language,Watched to the end,Q1. Darshan?,Q2. Overcharged?,Q3. Overall,Q4. Improve?");
    expect(lines[1]).toBe("2026-12-01 10:00:00,Telugu,No,Yes,Parking; Shops,4,'=cmd [voice note]");
  });

  it("protects CSV export from formula injection", () => {
    expect(csvCell("=HYPERLINK()")).toBe("'=HYPERLINK()");
    expect(csvCell('a "b", c')).toBe('"a ""b"", c"');
    expect(csvCell(12)).toBe("12");
  });
});
