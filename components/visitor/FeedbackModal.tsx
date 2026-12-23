"use client";

import { useEffect, useRef, useState } from "react";
import type { PublicQuestion } from "@/lib/temples";
import { t, type Lang } from "@/lib/i18n";
import { MAX_TEXT_ANSWER, checkAnswer } from "@/lib/answer-rules";
import { VoiceRecorder, type VoiceClip } from "./VoiceRecorder";

export interface FeedbackAnswer {
  skipped: boolean;
  choices: number[];
  rating: number | null;
  text: string | null;
  voice: VoiceClip | null;
}

const SMILEY_FACES = ["😠", "🙁", "😐", "🙂", "😄"];

interface Draft {
  choices: number[];
  rating: number | null;
  text: string;
  voice: VoiceClip | null;
}
const EMPTY: Draft = { choices: [], rating: null, text: "", voice: null };

export interface SubmittedAnswer {
  questionId: string;
  answer: FeedbackAnswer;
}

/** Has the visitor given any answer to this question? */
function touched(dr: Draft): boolean {
  return dr.choices.length > 0 || dr.rating !== null || dr.text.trim().length > 0 || dr.voice !== null;
}

/** Null when this question is fine to submit, otherwise "missing" (or "invalid"). */
function problem(q: PublicQuestion, dr: Draft): "missing" | "invalid" | null {
  if (!touched(dr)) return q.required ? "missing" : null;
  const err = checkAnswer(
    { type: q.type, required: q.required, optionsCount: q.optionsEn.length, exclusiveOptions: q.exclusiveOptions },
    { skipped: false, choices: dr.choices, rating: dr.rating, text: dr.text.trim() || null, voiceNoteId: dr.voice ? "pending-upload" : null },
  );
  return err ? "invalid" : null;
}

/**
 * The feedback form: ALL the questions together in one pop-up, centred on the screen.
 * While it is open the YouTube player is HIDDEN (not covered), as YouTube requires.
 * No close button; Escape and the Back button do not dismiss it.
 * Required questions (marked *) must be answered; optional ones may be left empty.
 */
export function FeedbackModal({
  questions,
  lang,
  nudge,
  afterVideo = false,
  onSubmit,
}: {
  questions: PublicQuestion[];
  lang: Lang;
  nudge: boolean;
  /** Shown after the video ended: the button just says "Submit feedback". */
  afterVideo?: boolean;
  onSubmit: (answers: SubmittedAnswer[]) => void;
}) {
  const d = t(lang);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [showErrors, setShowErrors] = useState(false);

  const draft = (id: string) => drafts[id] ?? EMPTY;
  const update = (id: string, patch: Partial<Draft>) => setDrafts((cur) => ({ ...cur, [id]: { ...(cur[id] ?? EMPTY), ...patch } }));
  const problems = questions.map((q) => problem(q, draft(q.id)));
  const missingCount = problems.filter(Boolean).length;
  const answeredCount = questions.filter((q) => touched(draft(q.id))).length;

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  // The page behind the pop-up does not scroll while it is open.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Keep keyboard focus inside the pop-up.
  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (e.key !== "Tab" || !dialogRef.current) return;
    const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), textarea, audio, [tabindex='0']"));
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === titleRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function toggleMulti(q: PublicQuestion, i: number) {
    const cur = draft(q.id).choices;
    let next: number[];
    if (cur.includes(i)) next = cur.filter((c) => c !== i);
    else if (q.exclusiveOptions.includes(i)) next = [i]; // e.g. "No" clears every "Yes"
    else next = [...cur.filter((c) => !q.exclusiveOptions.includes(c)), i].sort((a, b) => a - b);
    update(q.id, { choices: next });
  }

  function submit() {
    if (missingCount > 0) {
      setShowErrors(true);
      const firstBad = questions[problems.findIndex(Boolean)];
      const el = dialogRef.current?.querySelector<HTMLElement>(`[data-question-id="${firstBad.id}"]`);
      el?.scrollIntoView({ block: "start", behavior: "smooth" });
      el?.querySelector<HTMLElement>("h3")?.focus({ preventScroll: true });
      return;
    }
    onSubmit(
      questions.map((q) => {
        const dr = draft(q.id);
        return {
          questionId: q.id,
          answer: touched(dr)
            ? { skipped: false, choices: dr.choices, rating: dr.rating, text: dr.text.trim() || null, voice: dr.voice }
            : { skipped: true, choices: [], rating: null, text: null, voice: null },
        };
      }),
    );
  }

  const optionBtn = (selected: boolean) =>
    `flex min-h-[48px] w-full items-center gap-3 rounded-xl border-2 px-4 py-2 text-left text-base font-medium ${
      selected ? "border-kumkum bg-kumkum-light" : "border-ink/25 bg-white hover:bg-turmeric-light"
    }`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-4" data-testid="feedback-backdrop">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="fb-title"
        data-testid="question-panel"
        onKeyDown={onKeyDown}
        className="flex max-h-[94vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border-4 border-turmeric bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2 bg-kumkum px-4 py-2 text-white">
          <h2 id="fb-title" ref={titleRef} tabIndex={-1} className="text-lg font-bold outline-none">
            🙏 {d.feedback}
          </h2>
          <span className="text-sm" data-testid="answered-count">
            {d.answeredOf(answeredCount, questions.length)}
          </span>
        </div>

        <div className="overflow-y-auto overscroll-contain px-4 pb-4 pt-3" lang={lang} data-testid="feedback-scroll">
          {afterVideo ? <p className="mb-1 font-semibold">{d.moreAtEnd}</p> : null}
          <p className="mb-3 text-sm text-ink/80">{d.feedbackIntro}</p>
          {nudge ? <p className="mb-3 rounded-lg bg-turmeric-light p-2 font-semibold" role="status">{d.answerToContinue}</p> : null}
          <p className="mb-3 text-xs text-ink/70">{d.privacy}</p>

          <ol className="space-y-4">
            {questions.map((q, idx) => {
              const dr = draft(q.id);
              const title = lang === "te" ? q.textTe : q.textEn;
              const options = lang === "te" ? q.optionsTe : q.optionsEn;
              const bad = showErrors && problems[idx] !== null;
              const hid = `fbq-${q.id}`;
              return (
                <li
                  key={q.id}
                  data-testid="feedback-question"
                  data-question-id={q.id}
                  data-question-type={q.type}
                  data-required={q.required ? "true" : "false"}
                  data-invalid={bad ? "true" : "false"}
                  className={`scroll-mt-2 rounded-xl border-2 p-3 ${bad ? "border-kumkum bg-kumkum-light/40" : "border-turmeric/60"}`}
                >
                  <h3 id={hid} tabIndex={-1} className="mb-1 text-base font-bold leading-snug outline-none">
                    <span className="text-ink/60">{idx + 1}.</span> {title}
                    {q.required ? (
                      <span className="text-kumkum" aria-label={d.required}>
                        {" "}*
                      </span>
                    ) : null}
                  </h3>
                  {q.type === "SINGLE" || q.type === "MULTI" ? (
                    <p className="mb-2 text-xs text-ink/70">{q.type === "SINGLE" ? d.chooseOne : d.chooseMany}</p>
                  ) : null}

                  {q.type === "SINGLE" ? (
                    <div role="radiogroup" aria-labelledby={hid} className="flex flex-col gap-2">
                      {options.map((o, i) => (
                        <button key={i} type="button" role="radio" aria-checked={dr.choices[0] === i} className={optionBtn(dr.choices[0] === i)} onClick={() => update(q.id, { choices: [i] })} data-testid="answer-option">
                          <span aria-hidden="true" className={`h-5 w-5 shrink-0 rounded-full border-2 ${dr.choices[0] === i ? "border-kumkum bg-kumkum" : "border-ink/40"}`} />
                          {o}
                        </button>
                      ))}
                    </div>
                  ) : null}

                  {q.type === "MULTI" ? (
                    <div role="group" aria-labelledby={hid} className="flex flex-col gap-2">
                      {options.map((o, i) => (
                        <button key={i} type="button" role="checkbox" aria-checked={dr.choices.includes(i)} className={optionBtn(dr.choices.includes(i))} onClick={() => toggleMulti(q, i)} data-testid="answer-option">
                          <span aria-hidden="true" className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 text-xs text-white ${dr.choices.includes(i) ? "border-kumkum bg-kumkum" : "border-ink/40"}`}>
                            {dr.choices.includes(i) ? "✓" : ""}
                          </span>
                          {o}
                        </button>
                      ))}
                    </div>
                  ) : null}

                  {q.type === "STARS" ? (
                    <div role="radiogroup" aria-labelledby={hid} className="flex justify-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          role="radio"
                          aria-checked={dr.rating === n}
                          aria-label={d.stars(n)}
                          onClick={() => update(q.id, { rating: n })}
                          className={`min-h-[52px] min-w-[52px] text-4xl leading-none ${dr.rating !== null && n <= dr.rating ? "text-turmeric-dark" : "text-ink/25"}`}
                          data-testid="answer-rating"
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  ) : null}

                  {q.type === "SMILEYS" ? (
                    <div role="radiogroup" aria-labelledby={hid} className="grid grid-cols-5 gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          role="radio"
                          aria-checked={dr.rating === n}
                          onClick={() => update(q.id, { rating: n })}
                          className={`flex min-h-[68px] flex-col items-center justify-center rounded-xl border-2 p-1 ${dr.rating === n ? "border-kumkum bg-kumkum-light" : "border-transparent"}`}
                          data-testid="answer-rating"
                        >
                          <span className="text-3xl" aria-hidden="true">
                            {SMILEY_FACES[n - 1]}
                          </span>
                          <span className="text-center text-xs leading-tight">{d.smileys[n - 1]}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}

                  {q.type === "TEXT" ? (
                    <div className="space-y-3">
                      <div>
                        <label htmlFor={`${hid}-text`} className="sr-only">
                          {title}
                        </label>
                        <textarea
                          id={`${hid}-text`}
                          rows={3}
                          maxLength={MAX_TEXT_ANSWER}
                          value={dr.text}
                          onChange={(e) => update(q.id, { text: e.target.value })}
                          placeholder={d.typeHere}
                          className="w-full rounded-xl border-2 border-ink/30 p-3 text-base"
                          data-testid="answer-text"
                        />
                        <p className="text-right text-xs text-ink/60">
                          {dr.text.length}/{MAX_TEXT_ANSWER}
                        </p>
                      </div>
                      <VoiceRecorder lang={lang} value={dr.voice} onChange={(v) => update(q.id, { voice: v })} />
                    </div>
                  ) : null}

                  {bad ? (
                    <p className="mt-2 font-semibold text-kumkum" role="alert">
                      {d.thisIsRequired}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </div>

        <div className="border-t border-turmeric/60 p-3">
          {showErrors && missingCount > 0 ? (
            <p className="mb-2 font-semibold text-kumkum" role="alert" data-testid="missing-required">
              {d.missingRequired(missingCount)}
            </p>
          ) : null}
          <button type="button" className="btn-primary w-full" onClick={submit} data-testid="submit-answer">
            {afterVideo ? d.submitLast : d.submit}
          </button>
        </div>
      </div>
    </div>
  );
}
