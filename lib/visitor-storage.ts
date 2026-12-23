"use client";
/**
 * The visitor's progress, kept in the browser (localStorage) so a reload or a
 * lost connection does not lose it. Nothing personal is stored.
 */
import type { EngineState } from "./feedback-engine";

const VERSION = "v1";
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

export interface SavedProgress {
  engine: EngineState;
  time: number;
  sessionId: string | null;
  savedAt: number;
}

export type QueueItem =
  | {
      kind: "answer";
      questionId: string;
      skipped: boolean;
      choices: number[];
      rating: number | null;
      text: string | null;
      /** A recorded voice note waiting to be uploaded (base64), or its id once uploaded. */
      voice?: { base64: string; mime: string } | null;
      voiceNoteId?: string | null;
    }
  | { kind: "event"; event: "video_started" | "finished" | "language"; language?: "en" | "te" };

function safeStorage(): Storage | null {
  try {
    const s = window.localStorage;
    const k = "__ts_probe";
    s.setItem(k, "1");
    s.removeItem(k);
    return s;
  } catch {
    return null; // private mode or storage disabled
  }
}

const progressKey = (slug: string, videoId: string) => `ts:${VERSION}:p:${slug}:${videoId}`;
const queueKey = (slug: string) => `ts:${VERSION}:q:${slug}`;

export function loadProgress(slug: string, videoId: string): SavedProgress | null {
  const s = safeStorage();
  if (!s) return null;
  try {
    const raw = s.getItem(progressKey(slug, videoId));
    if (!raw) return null;
    const p = JSON.parse(raw) as SavedProgress;
    if (!p || typeof p.savedAt !== "number" || Date.now() - p.savedAt > MAX_AGE_MS) {
      s.removeItem(progressKey(slug, videoId));
      return null;
    }
    return p;
  } catch {
    return null;
  }
}

export function saveProgress(slug: string, videoId: string, p: Omit<SavedProgress, "savedAt">): void {
  const s = safeStorage();
  if (!s) return;
  try {
    s.setItem(progressKey(slug, videoId), JSON.stringify({ ...p, savedAt: Date.now() }));
  } catch {
    /* quota exceeded: ignore */
  }
}

export function clearProgress(slug: string, videoId: string): void {
  safeStorage()?.removeItem(progressKey(slug, videoId));
}

export function loadQueue(slug: string): QueueItem[] {
  const s = safeStorage();
  if (!s) return [];
  try {
    const q = JSON.parse(s.getItem(queueKey(slug)) || "[]");
    return Array.isArray(q) ? q.slice(0, 50) : [];
  } catch {
    return [];
  }
}

export function saveQueue(slug: string, items: QueueItem[]): void {
  const s = safeStorage();
  if (!s) return;
  try {
    if (items.length === 0) s.removeItem(queueKey(slug));
    else s.setItem(queueKey(slug), JSON.stringify(items.slice(-50)));
  } catch {
    /* ignore */
  }
}

export function randomKey(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
