"use client";
/** Loads the YouTube IFrame Player API once. Can be retried after a network failure. */

/* Minimal typings for the parts of the YouTube API we use. */
export interface YTPlayer {
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  mute(): void;
  unMute(): void;
  isMuted(): boolean;
  destroy(): void;
  setSize?(width: number, height: number): void;
}

export interface YTNamespace {
  Player: new (
    el: HTMLElement | string,
    opts: {
      events?: {
        onReady?: (e: { target: YTPlayer }) => void;
        onStateChange?: (e: { data: number; target: YTPlayer }) => void;
        onError?: (e: { data: number; target: YTPlayer }) => void;
      };
    },
  ) => YTPlayer;
}

declare global {
  interface Window {
    YT?: YTNamespace & { loaded?: number };
    onYouTubeIframeAPIReady?: () => void;
  }
}

const SRC = "https://www.youtube.com/iframe_api";
let pending: Promise<YTNamespace> | null = null;

export function loadYouTubeApi(timeoutMs = 20000): Promise<YTNamespace> {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if (window.YT && window.YT.Player && window.YT.loaded) return Promise.resolve(window.YT);
  if (pending) return pending;

  pending = new Promise<YTNamespace>((resolve, reject) => {
    const timer = window.setTimeout(() => fail(new Error("YouTube API timed out")), timeoutMs);
    function fail(err: Error) {
      window.clearTimeout(timer);
      pending = null;
      document.querySelectorAll(`script[src="${SRC}"]`).forEach((s) => s.remove());
      reject(err);
    }
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      window.clearTimeout(timer);
      if (window.YT) resolve(window.YT);
      else fail(new Error("YouTube API missing"));
    };
    const script = document.createElement("script");
    script.src = SRC;
    script.async = true;
    script.onerror = () => fail(new Error("YouTube API failed to load"));
    document.head.appendChild(script);
  });
  return pending;
}
