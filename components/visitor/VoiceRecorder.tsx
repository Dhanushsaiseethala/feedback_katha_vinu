"use client";

import { useEffect, useRef, useState } from "react";
import { t, type Lang } from "@/lib/i18n";
import { MAX_VOICE_SECONDS } from "@/lib/answer-rules";

export interface VoiceClip {
  blob: Blob;
  mime: string;
}

function pickMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  for (const m of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"]) {
    if (MediaRecorder.isTypeSupported?.(m)) return m;
  }
  return "";
}

/** Record a short voice note (up to 60 s, low bitrate so it uploads on slow 4G). */
export function VoiceRecorder({ lang, value, onChange }: { lang: Lang; value: VoiceClip | null; onChange: (clip: VoiceClip | null) => void }) {
  const d = t(lang);
  const [state, setState] = useState<"idle" | "recording" | "unsupported" | "denied">("idle");
  const [seconds, setSeconds] = useState(0);
  const [url, setUrl] = useState<string | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") setState("unsupported");
  }, []);

  useEffect(() => {
    if (!value) {
      setUrl(null);
      return;
    }
    const u = URL.createObjectURL(value.blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [value]);

  // Always release the microphone when this component goes away (e.g. page hidden).
  useEffect(() => () => stopAll(), []);

  function stopAll() {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    if (recRef.current && recRef.current.state !== "inactive") recRef.current.stop();
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
  }

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      streamRef.current = stream;
      const mime = pickMime();
      const rec = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 32000 });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
      rec.onstop = () => {
        const type = (rec.mimeType || mime || "audio/webm").split(";")[0];
        if (chunks.length) onChange({ blob: new Blob(chunks, { type }), mime: type });
        setState("idle");
      };
      recRef.current = rec;
      rec.start(1000);
      setSeconds(0);
      setState("recording");
      const startedAt = Date.now();
      timerRef.current = window.setInterval(() => {
        const s = Math.floor((Date.now() - startedAt) / 1000);
        setSeconds(s);
        if (s >= MAX_VOICE_SECONDS) stopAll();
      }, 250);
    } catch {
      setState("denied");
      stopAll();
    }
  }

  if (state === "unsupported") return <p className="text-sm text-ink/80">{d.micUnavailable}</p>;

  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold">{d.orVoice}</p>
      {state === "denied" ? <p className="text-sm font-semibold text-kumkum">{d.micDenied}</p> : null}
      {value && url ? (
        <div className="flex flex-wrap items-center gap-2">
          <audio controls src={url} className="max-w-full" aria-label={d.voiceSaved} />
          <button type="button" className="btn-secondary" onClick={() => onChange(null)}>
            🗑 {d.deleteRecording}
          </button>
        </div>
      ) : state === "recording" ? (
        <div className="flex flex-wrap items-center gap-3" role="status">
          <span className="inline-block h-3 w-3 animate-pulse rounded-full bg-kumkum" aria-hidden="true" />
          <span className="font-semibold tabular-nums">{d.recording(seconds)}</span>
          <button type="button" className="btn-primary" onClick={stopAll}>
            ■ {d.stopRecording}
          </button>
        </div>
      ) : (
        <button type="button" className="btn-secondary" onClick={start} data-testid="record-voice">
          🎤 {d.record}
        </button>
      )}
      {state === "recording" ? <p className="text-xs text-ink/70">{d.voiceTooLong}</p> : null}
    </div>
  );
}
