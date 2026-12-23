"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, isApiError } from "./api";
import { TYPE_LABELS, type QuestionTypeName } from "@/lib/answer-rules";

export interface AdminQuestion {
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


const blank: Omit<AdminQuestion, "id"> = {
  type: "SINGLE",
  required: false,
  textEn: "",
  textTe: "",
  optionsEn: ["", ""],
  optionsTe: ["", ""],
  exclusiveOptions: [],
  videoTime: null,
};

const inputCls = "min-h-[44px] w-full rounded-lg border-2 border-ink/30 px-3 py-2";
const withOptions = (t: QuestionTypeName) => t === "SINGLE" || t === "MULTI";

function QuestionForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
  idPrefix,
}: {
  initial: Omit<AdminQuestion, "id">;
  submitLabel: string;
  onSubmit: (q: Omit<AdminQuestion, "id">) => Promise<Record<string, string> | null>;
  onCancel?: () => void;
  idPrefix: string;
}) {
  const [q, setQ] = useState(() => (withOptions(initial.type) ? initial : { ...initial, optionsEn: ["", ""], optionsTe: ["", ""] }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const firstError = Object.values(errors)[0];
  const typeChanged = onCancel !== undefined && q.type !== initial.type;

  const setOpt = (lang: "optionsEn" | "optionsTe", i: number, value: string) =>
    setQ((s) => ({ ...s, [lang]: s[lang].map((o, k) => (k === i ? value : o)) }));
  const addOpt = () => setQ((s) => ({ ...s, optionsEn: [...s.optionsEn, ""], optionsTe: [...s.optionsTe, ""] }));
  const removeOpt = (i: number) =>
    setQ((s) => ({
      ...s,
      optionsEn: s.optionsEn.filter((_, k) => k !== i),
      optionsTe: s.optionsTe.filter((_, k) => k !== i),
      exclusiveOptions: s.exclusiveOptions.filter((k) => k !== i).map((k) => (k > i ? k - 1 : k)),
    }));
  const toggleExclusive = (i: number) =>
    setQ((s) => ({ ...s, exclusiveOptions: s.exclusiveOptions.includes(i) ? s.exclusiveOptions.filter((k) => k !== i) : [...s.exclusiveOptions, i].sort() }));

  return (
    <form
      noValidate
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const body = withOptions(q.type)
          ? { ...q, exclusiveOptions: q.type === "MULTI" ? q.exclusiveOptions : [] }
          : { ...q, optionsEn: [], optionsTe: [], exclusiveOptions: [] };
        const errs = await onSubmit(body);
        setBusy(false);
        setErrors(errs ?? {});
        if (!errs && !onCancel) setQ(blank);
      }}
    >
      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-type`} className="mb-1 block font-semibold">Answer type</label>
          <select id={`${idPrefix}-type`} className={inputCls} value={q.type} onChange={(e) => setQ({ ...q, type: e.target.value as QuestionTypeName })} data-testid="question-type">
            {(Object.keys(TYPE_LABELS) as QuestionTypeName[]).map((t) => (
              <option key={t} value={t}>{TYPE_LABELS[t]}</option>
            ))}
          </select>
          {typeChanged ? <p className="mt-1 text-sm font-semibold text-kumkum">Changing the type makes earlier answers to this question hard to compare in reports.</p> : null}
        </div>
        <div className="flex items-end">
          <label className="flex min-h-[44px] items-center gap-3 font-semibold">
            <input type="checkbox" className="h-6 w-6 accent-kumkum" checked={q.required} onChange={(e) => setQ({ ...q, required: e.target.checked })} />
            Required (no Skip button)
          </label>
        </div>
        <div>
          <label htmlFor={`${idPrefix}-textEn`} className="mb-1 block font-semibold">Question (English)</label>
          <textarea id={`${idPrefix}-textEn`} rows={2} className={inputCls} value={q.textEn} onChange={(e) => setQ({ ...q, textEn: e.target.value })} />
        </div>
        <div>
          <label htmlFor={`${idPrefix}-textTe`} className="mb-1 block font-semibold">Question (Telugu)</label>
          <textarea id={`${idPrefix}-textTe`} lang="te" rows={2} className={inputCls} value={q.textTe} onChange={(e) => setQ({ ...q, textTe: e.target.value })} />
        </div>
      </div>
      {withOptions(q.type) ? (
        <fieldset>
          <legend className="mb-1 font-semibold">Options (English and Telugu)</legend>
          <div className="space-y-2">
            {q.optionsEn.map((_, i) => (
              <div key={i} className="grid items-center gap-2 md:grid-cols-[1fr_1fr_auto_auto]">
                <input aria-label={`Option ${i + 1} (English)`} className={inputCls} value={q.optionsEn[i]} onChange={(e) => setOpt("optionsEn", i, e.target.value)} placeholder={`Option ${i + 1} (English)`} />
                <input aria-label={`Option ${i + 1} (Telugu)`} lang="te" className={inputCls} value={q.optionsTe[i]} onChange={(e) => setOpt("optionsTe", i, e.target.value)} placeholder={`Option ${i + 1} (Telugu)`} />
                {q.type === "MULTI" ? (
                  <label className="flex min-h-[44px] items-center gap-2 text-sm">
                    <input type="checkbox" className="h-5 w-5 accent-kumkum" checked={q.exclusiveOptions.includes(i)} onChange={() => toggleExclusive(i)} />
                    Only on its own
                  </label>
                ) : <span />}
                <button type="button" className="btn-secondary" onClick={() => removeOpt(i)} disabled={q.optionsEn.length <= 2} aria-label={`Remove option ${i + 1}`}>✕</button>
              </div>
            ))}
          </div>
          {q.optionsEn.length < 8 ? <button type="button" className="btn-secondary mt-2" onClick={addOpt}>+ Add option</button> : null}
          {q.type === "MULTI" ? <p className="mt-1 text-sm text-ink/80">“Only on its own” options (for example “No”) cannot be chosen together with other options.</p> : null}
        </fieldset>
      ) : null}
      {firstError ? <p role="alert" className="font-semibold text-kumkum">{firstError}</p> : null}
      <div className="flex gap-2">
        <button type="submit" className="btn-primary" disabled={busy}>{busy ? "Saving…" : submitLabel}</button>
        {onCancel ? <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button> : null}
      </div>
    </form>
  );
}

export function QuestionsManager({ templeId, questions }: { templeId: string; questions: AdminQuestion[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function submit(url: string, method: string, body: unknown): Promise<Record<string, string> | null> {
    try {
      await api(url, { method, body });
      setStatus("Saved.");
      router.refresh();
      return null;
    } catch (e) {
      if (isApiError(e)) return e.fields && Object.keys(e.fields).length ? e.fields : { form: e.error };
      return { form: "Something went wrong" };
    }
  }

  async function move(index: number, delta: number) {
    const ids = questions.map((q) => q.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    try {
      await api(`/api/admin/temples/${templeId}/questions/reorder`, { method: "PUT", body: { ids } });
      setStatus("Order saved.");
      router.refresh();
    } catch (e) {
      setStatus(isApiError(e) ? e.error : "Could not reorder");
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this question? Its past feedback answers will also be removed from the reports.")) return;
    try {
      await api(`/api/admin/questions/${id}`, { method: "DELETE" });
      setStatus("Question deleted.");
      router.refresh();
    } catch (e) {
      setStatus(isApiError(e) ? e.error : "Could not delete");
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border-2 border-turmeric bg-white p-5" aria-labelledby="questions-heading">
      <h2 id="questions-heading" className="text-xl font-bold text-kumkum">
        Questions ({questions.length})
      </h2>
      <p className="text-sm text-ink/80">All questions are shown together in one pop-up, in this order, when the video reaches the “Ask feedback at” time (30 s by default). If the video is shorter, they are shown when it ends.</p>
      <p aria-live="polite" className="min-h-[1.5rem] font-semibold text-green-900">{status}</p>
      <ol className="space-y-3">
        {questions.map((q, i) => (
          <li key={q.id} className="rounded-xl border border-ink/20 p-3">
            {editing === q.id ? (
              <QuestionForm
                idPrefix={`q-${q.id}`}
                initial={q}
                submitLabel="Save question"
                onCancel={() => setEditing(null)}
                onSubmit={async (body) => {
                  const errs = await submit(`/api/admin/questions/${q.id}`, "PATCH", body);
                  if (!errs) setEditing(null);
                  return errs;
                }}
              />
            ) : (
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-[240px] flex-1">
                  <p className="font-semibold">{i + 1}. {q.textEn}</p>
                  <p className="text-sm">
                    <span className="rounded bg-turmeric-light px-2 py-0.5">{TYPE_LABELS[q.type]}</span>{" "}
                    {q.required ? <span className="rounded bg-kumkum-light px-2 py-0.5 font-semibold text-kumkum">Required</span> : <span className="text-ink/70">Optional</span>}
                  </p>
                  <p lang="te" className="text-ink/80">{q.textTe}</p>
                  <ul className="mt-1 text-sm">
                    {q.optionsEn.map((o, k) => (
                      <li key={k}>
                        • {o}
                        {q.exclusiveOptions.includes(k) ? <span className="text-ink/70"> (only on its own)</span> : null} <span lang="te" className="text-ink/70">/ {q.optionsTe[k]}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-secondary" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move question ${i + 1} up`}>↑</button>
                  <button type="button" className="btn-secondary" onClick={() => move(i, 1)} disabled={i === questions.length - 1} aria-label={`Move question ${i + 1} down`}>↓</button>
                  <button type="button" className="btn-secondary" onClick={() => setEditing(q.id)}>Edit</button>
                  <button type="button" className="btn-secondary" onClick={() => remove(q.id)}>Delete</button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ol>
      <div className="rounded-xl border-2 border-dashed border-turmeric p-4">
        <h3 className="mb-2 text-lg font-bold">Add a question</h3>
        <QuestionForm idPrefix="new" initial={blank} submitLabel="Add question" onSubmit={(body) => submit(`/api/admin/temples/${templeId}/questions`, "POST", body)} />
      </div>
    </section>
  );
}
