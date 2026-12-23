import type { TempleReport } from "./reports";

/** CSV cell, with protection against spreadsheet formula injection. */
export function csvCell(value: unknown): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(header: string[], rows: unknown[][]): string {
  // BOM so Excel opens Telugu text correctly.
  return "\uFEFF" + [header.map(csvCell).join(","), ...rows.map((r) => r.map(csvCell).join(","))].join("\r\n") + "\r\n";
}

export function reportsToCsv(rows: TempleReport[]): string {
  return toCsv(
    ["Temple", "Slug", "Scans", "Videos started", "Videos finished", "Feedback responses", "Average stars", "Average smileys", "Comments"],
    rows.map((r) => [r.nameEn, r.slug, r.scans, r.videosStarted, r.videosFinished, r.responses, r.avgStars ?? "", r.avgSmileys ?? "", r.comments]),
  );
}

export interface CsvQuestion {
  id: string;
  type: string;
  textEn: string;
  optionsEn: string[];
}
export interface CsvSession {
  startedAt: Date;
  finishedAt: Date | null;
  language: string;
  answers: { questionId: string; skipped: boolean; choices: number[]; rating: number | null; textValue: string | null; voiceNoteId: string | null }[];
}

/** One row per visit, one column per question. */
export function responsesToCsv(questions: CsvQuestion[], sessions: CsvSession[]): string {
  const header = ["Visit started (UTC)", "Language", "Watched to the end", ...questions.map((q, i) => `Q${i + 1}. ${q.textEn}`)];
  const rows = sessions.map((s) => {
    const byQ = new Map(s.answers.map((a) => [a.questionId, a]));
    return [
      s.startedAt.toISOString().replace("T", " ").slice(0, 19),
      s.language === "te" ? "Telugu" : "English",
      s.finishedAt ? "Yes" : "No",
      ...questions.map((q) => {
        const a = byQ.get(q.id);
        if (!a) return "";
        if (a.skipped) return "(skipped)";
        if (q.type === "SINGLE" || q.type === "MULTI") return a.choices.map((c) => q.optionsEn[c] ?? `#${c + 1}`).join("; ");
        if (q.type === "STARS" || q.type === "SMILEYS") return a.rating ?? "";
        return [a.textValue, a.voiceNoteId ? "[voice note]" : null].filter(Boolean).join(" ");
      }),
    ];
  });
  return toCsv(header, rows);
}
