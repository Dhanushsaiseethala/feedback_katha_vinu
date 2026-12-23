/**
 * Rules for feedback answers, shared by the browser (to enable Submit) and the
 * server (authoritative check). No dependencies, so it adds almost nothing to the page.
 */

export const QUESTION_TYPES = ["SINGLE", "MULTI", "STARS", "SMILEYS", "TEXT"] as const;
export type QuestionTypeName = (typeof QUESTION_TYPES)[number];
/** How each answer type is described to admins. */
export const TYPE_LABELS: Record<QuestionTypeName, string> = {
  SINGLE: "Choose one option",
  MULTI: "Choose one or more options",
  STARS: "1–5 stars",
  SMILEYS: "5 smileys (very bad … very good)",
  TEXT: "Comment (text or voice note)",
};

export const MAX_TEXT_ANSWER = 1000;
export const MAX_VOICE_SECONDS = 60;
export const MAX_VOICE_BYTES = 1_500_000;

export interface QuestionRule {
  type: QuestionTypeName;
  required: boolean;
  optionsCount: number;
  exclusiveOptions: number[];
}

/**
 * Checks an answer against its question. Returns an error message, or null when valid.
 * Used by the server (authoritative) and the browser (to enable the Submit button).
 */
export function checkAnswer(q: QuestionRule, a: { skipped: boolean; choices: number[]; rating: number | null; text: string | null; voiceNoteId: string | null }): string | null {
  if (a.skipped) return q.required ? "This question needs an answer" : null;
  switch (q.type) {
    case "SINGLE":
      if (a.choices.length !== 1 || a.choices[0] >= q.optionsCount) return "Choose one option";
      return null;
    case "MULTI": {
      if (a.choices.length === 0) return "Choose at least one option";
      if (new Set(a.choices).size !== a.choices.length || a.choices.some((c) => c >= q.optionsCount)) return "Invalid options";
      if (a.choices.length > 1 && a.choices.some((c) => q.exclusiveOptions.includes(c))) return "That option cannot be combined with others";
      return null;
    }
    case "STARS":
    case "SMILEYS":
      return a.rating !== null && a.rating >= 1 && a.rating <= 5 ? null : "Choose a rating";
    case "TEXT":
      return (a.text && a.text.length > 0) || a.voiceNoteId ? null : "Write a comment or record a voice note";
  }
}

