"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, isApiError } from "./api";

export interface TempleFormValues {
  id?: string;
  slug: string;
  nameEn: string;
  nameTe: string;
  linesEn: string[];
  linesTe: string[];
  youtube: string;
  intervalSeconds: number;
  status: "VISIBLE" | "HIDDEN";
  sortOrder: number;
}

const splitLines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-semibold">
        {label}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="mt-1 text-sm text-ink/80">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-sm font-semibold text-kumkum" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const inputCls = "min-h-[44px] w-full rounded-lg border-2 border-ink/30 px-3 py-2";

export function TempleForm({ initial }: { initial: TempleFormValues }) {
  const router = useRouter();
  const [v, setV] = useState({
    ...initial,
    linesEnText: initial.linesEn.join("\n"),
    linesTeText: initial.linesTe.join("\n"),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ kind: "ok" | "warn" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [check, setCheck] = useState<{ ok: boolean; text: string } | null>(null);

  const err = (k: string) => errors[k] ?? Object.entries(errors).find(([key]) => key.startsWith(`${k}.`))?.[1];
  const countEn = splitLines(v.linesEnText).length;
  const countTe = splitLines(v.linesTeText).length;
  const set = <K extends keyof typeof v>(k: K, value: (typeof v)[K]) => setV((s) => ({ ...s, [k]: value }));

  async function testVideo() {
    setCheck(null);
    try {
      const r = await api<{ videoId: string; embeddable: boolean; title?: string; message: string }>("/api/admin/youtube-check", {
        method: "POST",
        body: { url: v.youtube },
      });
      setCheck({ ok: r.embeddable, text: r.embeddable ? `✓ ${r.title ?? r.videoId} — video ID ${r.videoId}. ${r.message}` : `⚠ Video ID ${r.videoId}: ${r.message}` });
    } catch (e) {
      setCheck({ ok: false, text: isApiError(e) ? e.error : "Check failed" });
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setMessage(null);
    const body = {
      slug: v.slug,
      nameEn: v.nameEn,
      nameTe: v.nameTe,
      linesEn: splitLines(v.linesEnText),
      linesTe: splitLines(v.linesTeText),
      youtube: v.youtube,
      intervalSeconds: Number(v.intervalSeconds),
      status: v.status,
      sortOrder: Number(v.sortOrder),
    };
    try {
      if (initial.id) {
        const r = await api<{ warning: string | null }>(`/api/admin/temples/${initial.id}`, { method: "PATCH", body });
        setMessage(r.warning ? { kind: "warn", text: `Saved. ${r.warning}` } : { kind: "ok", text: "Saved." });
        router.refresh();
      } else {
        const r = await api<{ id: string; warning: string | null }>("/api/admin/temples", { method: "POST", body });
        router.push(`/admin/temples/${r.id}${r.warning ? `?warning=${encodeURIComponent(r.warning)}` : ""}`);
      }
    } catch (err) {
      if (isApiError(err)) {
        setErrors(err.fields ?? {});
        setMessage({ kind: "error", text: err.error });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-5 rounded-2xl border-2 border-turmeric bg-white p-5" noValidate>
      <h2 className="text-xl font-bold text-kumkum">Temple details</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <Field id="nameEn" label="Name (English)" error={err("nameEn")}>
          <input id="nameEn" className={inputCls} value={v.nameEn} onChange={(e) => set("nameEn", e.target.value)} required />
        </Field>
        <Field id="nameTe" label="Name (Telugu)" error={err("nameTe")}>
          <input id="nameTe" lang="te" className={inputCls} value={v.nameTe} onChange={(e) => set("nameTe", e.target.value)} required />
        </Field>
        <Field id="slug" label="Link name" error={err("slug")} hint={`The page address will be /t/${v.slug || "…"}. Changing it breaks printed QR codes.`}>
          <input id="slug" className={inputCls} value={v.slug} onChange={(e) => set("slug", e.target.value.toLowerCase())} required pattern="[a-z0-9-]+" />
        </Field>
        <Field id="sortOrder" label="Position in temple list" error={err("sortOrder")}>
          <input id="sortOrder" type="number" min={0} className={inputCls} value={v.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value))} />
        </Field>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Field id="linesEn" label={`About the temple, English (${countEn}/10 lines)`} error={err("linesEn")} hint="Exactly 10 short lines, one fact per line. Begin legends with “According to tradition”.">
          <textarea id="linesEn" rows={12} className={inputCls} value={v.linesEnText} onChange={(e) => set("linesEnText", e.target.value)} />
        </Field>
        <Field id="linesTe" label={`About the temple, Telugu (${countTe}/10 lines)`} error={err("linesTe")} hint="ఒక్కో వాక్యం ఒక్కో లైనులో. Legends begin with “సంప్రదాయం ప్రకారం”.">
          <textarea id="linesTe" lang="te" rows={12} className={inputCls} value={v.linesTeText} onChange={(e) => set("linesTeText", e.target.value)} />
        </Field>
      </div>

      <Field id="youtube" label="YouTube link or video ID" error={err("youtube")} hint="Any YouTube link works (watch, youtu.be, shorts, embed).">
        <div className="flex flex-wrap gap-2">
          <input id="youtube" className={`${inputCls} flex-1`} value={v.youtube} onChange={(e) => set("youtube", e.target.value)} required />
          <button type="button" className="btn-secondary" onClick={testVideo}>
            Test video
          </button>
        </div>
      </Field>
      {check ? (
        <p role="status" className={`rounded-lg p-3 font-semibold ${check.ok ? "bg-green-50 text-green-900" : "bg-kumkum-light text-kumkum"}`}>
          {check.text}
        </p>
      ) : null}

      <div className="grid gap-4 md:grid-cols-3">
        <Field id="intervalSeconds" label="Ask feedback at (seconds of video)" error={err("intervalSeconds")}>
          <input id="intervalSeconds" type="number" min={10} max={600} className={inputCls} value={v.intervalSeconds} onChange={(e) => set("intervalSeconds", Number(e.target.value))} />
        </Field>
        <Field id="status" label="Visibility" error={err("status")}>
          <select id="status" className={inputCls} value={v.status} onChange={(e) => set("status", e.target.value as "VISIBLE" | "HIDDEN")}>
            <option value="VISIBLE">Visible to visitors</option>
            <option value="HIDDEN">Hidden</option>
          </select>
        </Field>
      </div>

      {message ? (
        <p role="status" className={`rounded-lg p-3 font-semibold ${message.kind === "ok" ? "bg-green-50 text-green-900" : message.kind === "warn" ? "bg-turmeric-light text-ink" : "bg-kumkum-light text-kumkum"}`}>
          {message.text}
        </p>
      ) : null}
      <button type="submit" className="btn-primary" disabled={busy}>
        {busy ? "Saving…" : initial.id ? "Save changes" : "Create temple"}
      </button>
    </form>
  );
}
