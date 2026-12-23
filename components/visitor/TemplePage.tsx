"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { TempleIcon } from "@/components/TempleIcon";
import { FeedbackModal, type SubmittedAnswer } from "./FeedbackModal";
import type { PublicTemple } from "@/lib/temples";
import { formatTime, t, type Lang } from "@/lib/i18n";
import { FeedbackSchedule } from "@/lib/feedback-engine";
import { PlayerController, YTState, type Progress } from "@/lib/player-controller";
import { loadYouTubeApi, type YTPlayer } from "@/lib/yt-loader";
import {
  loadProgress,
  loadQueue,
  saveProgress,
  saveQueue,
  type QueueItem,
  type SavedProgress,
} from "@/lib/visitor-storage";
import { watchUrl } from "@/lib/youtube";

const TICK_MS = 200;

type PlayerStatus = "loading" | "ready" | "load-failed" | "unavailable";

interface OpenQuestion {
  /** The pause the feedback form belongs to, or null when shown after the video ended. */
  checkpoint: number | null;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

function base64ToBlob(b64: string, mime: string): Blob {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export function TemplePage({ temple, initialLang, preview = false }: { temple: PublicTemple; initialLang: Lang; preview?: boolean }) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const d = t(lang);
  const lines = lang === "te" ? temple.linesTe : temple.linesEn;
  const name = lang === "te" ? temple.nameTe : temple.nameEn;

  // ---- engine + controller (created once) ----------------------------------
  const controller = useMemo(() => {
    const engine = new FeedbackSchedule({
      askAtSeconds: temple.intervalSeconds,
      hasQuestions: temple.questions.length > 0,
    });
    return new PlayerController(engine);
  }, [temple.intervalSeconds, temple.questions]);

  const [status, setStatus] = useState<PlayerStatus>("loading");
  const [attempt, setAttempt] = useState(0);
  const [progress, setProgress] = useState<Progress>({ time: 0, duration: 0, state: -1, playing: false, nextIn: null });
  const [openQ, setOpenQ] = useState<OpenQuestion | null>(null);
  const [nudge, setNudge] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const [tapHint, setTapHint] = useState(false);
  const [ended, setEnded] = useState(false);
  const [pausedByHide, setPausedByHide] = useState(false);
  const [offline, setOffline] = useState(false);
  const [slow, setSlow] = useState(false);
  const [saveProblem, setSaveProblem] = useState(false);
  const [scrub, setScrub] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);

  const playerBoxRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const savedRef = useRef<SavedProgress | null>(null);
  const langRef = useRef(lang);
  const openRef = useRef<OpenQuestion | null>(null);
  const bufferingSince = useRef<number | null>(null);
  const flushing = useRef(false);
  const flushAgain = useRef(false);
  const flushRef = useRef<(() => Promise<void>) | null>(null);
  const lastSave = useRef(0);
  const ignorePop = useRef(false);
  const historyPushed = useRef(false);

  langRef.current = lang;
  openRef.current = openQ;

  // Restore saved progress (answered questions, position, visit id) after a reload.
  useEffect(() => {
    const saved = loadProgress(temple.slug, temple.videoId);
    savedRef.current = saved;
    if (saved) {
      controller.engine.restore(saved.engine);
      sessionIdRef.current = saved.sessionId;
    }
    setMounted(true);
  }, [controller, temple.slug, temple.videoId]);

  /**
   * Open or close the pop-up. While it is open there is one extra history entry,
   * so the phone's Back button cannot close it.
   */
  const showQuestion = useCallback((oq: OpenQuestion | null) => {
    openRef.current = oq;
    setOpenQ(oq);
    if (oq && !historyPushed.current) {
      try {
        window.history.pushState({ tsQuestion: true }, "");
        historyPushed.current = true;
      } catch {
        /* ignore */
      }
    } else if (!oq && historyPushed.current) {
      historyPushed.current = false;
      if (window.history.state && window.history.state.tsQuestion !== undefined) {
        ignorePop.current = true;
        window.history.back();
      }
    }
  }, []);

  // ---- saving progress and answers (works offline, retries later) ----------
  const persist = useCallback(
    (time?: number) => {
      saveProgress(temple.slug, temple.videoId, {
        engine: controller.engine.serialize(),
        time: time ?? (playerRef.current ? safeTime(playerRef.current) : 0),
        sessionId: sessionIdRef.current,
      });
    },
    [controller, temple.slug, temple.videoId],
  );

  const flush = useCallback(async () => {
    if (preview || !mounted) return;
    if (flushing.current) {
      // Already sending: send again as soon as it finishes, so new items are not left waiting.
      flushAgain.current = true;
      return;
    }
    flushing.current = true;
    flushAgain.current = false;
    try {
      if (!sessionIdRef.current) {
        const res = await fetch("/api/sessions", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ slug: temple.slug, language: langRef.current }),
        });
        if (!res.ok) throw new Error(`session ${res.status}`);
        sessionIdRef.current = ((await res.json()) as { sessionId: string }).sessionId;
        saveProgress(temple.slug, temple.videoId, {
          engine: controller.engine.serialize(),
          time: playerRef.current ? safeTime(playerRef.current) : 0,
          sessionId: sessionIdRef.current,
        });
      }
      let queue = loadQueue(temple.slug);
      while (queue.length > 0) {
        const item = queue[0];
        const sid = sessionIdRef.current;
        if (item.kind === "answer" && item.voice && !item.voiceNoteId) {
          // Upload the voice note first; the answer then refers to it.
          const form = new FormData();
          form.append("sessionId", sid ?? "");
          form.append("voice", base64ToBlob(item.voice.base64, item.voice.mime), "voice-note");
          const up = await fetch("/api/voice", { method: "POST", body: form });
          if (up.status === 410) {
            sessionIdRef.current = null;
            throw new Error("session gone");
          }
          if (up.status >= 500 || up.status === 429) throw new Error(`voice ${up.status}`);
          item.voiceNoteId = up.ok ? ((await up.json()) as { voiceNoteId: string }).voiceNoteId : null;
          item.voice = null;
          // Re-read: answers may have been added while uploading. New items only go at the end.
          queue = loadQueue(temple.slug);
          queue[0] = item;
          saveQueue(temple.slug, queue);
        }
        const res =
          item.kind === "answer"
            ? await fetch("/api/answers", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                  sessionId: sid,
                  questionId: item.questionId,
                  skipped: item.skipped,
                  choices: item.choices,
                  rating: item.rating,
                  // A voice note that could not be stored still leaves a valid (empty) answer.
                  text: item.text ?? (item.skipped || item.voiceNoteId ? null : ""),
                  voiceNoteId: item.voiceNoteId ?? null,
                }),
                keepalive: true,
              })
            : await fetch(`/api/sessions/${sid}`, {
                method: "PATCH",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ event: item.event, language: item.language }),
                keepalive: true,
              });
        if (res.status === 410) {
          // Session no longer exists on the server: start a new one next time.
          sessionIdRef.current = null;
          throw new Error("session gone");
        }
        if (res.status >= 500 || res.status === 429) throw new Error(`save ${res.status}`);
        // 2xx, or a 4xx that will never succeed: drop it from the queue.
        // Re-read first so items added while this request was running are kept.
        queue = loadQueue(temple.slug).slice(1);
        saveQueue(temple.slug, queue);
      }
      setSaveProblem(false);
    } catch {
      setSaveProblem(loadQueue(temple.slug).length > 0);
    } finally {
      flushing.current = false;
    }
    if (flushAgain.current && loadQueue(temple.slug).length > 0) void flushRef.current?.();
  }, [preview, mounted, temple.slug, temple.videoId, controller]);
  flushRef.current = flush;

  const enqueue = useCallback(
    (...items: QueueItem[]) => {
      if (preview || items.length === 0) return;
      saveQueue(temple.slug, [...loadQueue(temple.slug), ...items]);
      void flush();
    },
    [preview, temple.slug, flush],
  );

  // Register the visit (a "scan") once, and keep retrying unsaved items.
  useEffect(() => {
    if (preview) return;
    void flush();
    const id = window.setInterval(() => {
      if (loadQueue(temple.slug).length > 0 || !sessionIdRef.current) void flush();
    }, 30000);
    return () => window.clearInterval(id);
  }, [preview, flush, temple.slug]);

  // ---- controller events -----------------------------------------------------
  useEffect(() => {
    controller.setEvents({
      onProgress: (p) => {
        setProgress(p);
        // Slow-connection hint: buffering for a long time while the visitor wants to play.
        if (p.state === YTState.BUFFERING && controller.wantsToPlay) {
          if (bufferingSince.current === null) bufferingSince.current = Date.now();
          else if (Date.now() - bufferingSince.current > 8000) setSlow(true);
        } else {
          bufferingSince.current = null;
          if (p.state === YTState.PLAYING) setSlow(false);
        }
        if (p.playing) {
          setNeedsTap(false);
          setTapHint(false);
          setPausedByHide(false);
        }
        if (Date.now() - lastSave.current > 2000) {
          lastSave.current = Date.now();
          saveProgress(temple.slug, temple.videoId, {
            engine: controller.engine.serialize(),
            time: p.time,
            sessionId: sessionIdRef.current,
          });
        }
      },
      onQuestion: (checkpoint) => {
        setNudge(false);
        showQuestion({ checkpoint });
      },
      onEnded: () => {
        setEnded(true);
        enqueue({ kind: "event", event: "finished" });
        // The video was too short to reach the feedback stop: ask now.
        if (controller.engine.pendingAtEnd) showQuestion({ checkpoint: null });
        persist();
      },
      onFirstPlay: () => enqueue({ kind: "event", event: "video_started" }),
      onAutoplayBlocked: () => setNeedsTap(true),
    });
  }, [controller, temple.questions, temple.slug, temple.videoId, enqueue, persist, showQuestion]);

  // ---- create the YouTube player --------------------------------------------
  useEffect(() => {
    if (!mounted) return;
    const box = playerBoxRef.current;
    if (!box) return;
    let cancelled = false;
    let tick: number | undefined;
    const checks: number[] = [];
    setStatus("loading");

    // We build the iframe ourselves so we control its permissions:
    // autoplay allowed, picture-in-picture and fullscreen NOT allowed.
    const iframe = document.createElement("iframe");
    const params = new URLSearchParams({
      enablejsapi: "1",
      controls: "0",
      disablekb: "1",
      fs: "0",
      playsinline: "1",
      rel: "0",
      iv_load_policy: "3",
      origin: window.location.origin,
      widget_referrer: window.location.origin,
    });
    iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(temple.videoId)}?${params.toString()}`;
    iframe.title = `${temple.nameEn} – ${t(langRef.current).theStory} (YouTube)`;
    iframe.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture 'none'; fullscreen 'none'");
    iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    iframe.setAttribute("data-testid", "yt-iframe");
    iframe.setAttribute("data-video-id", temple.videoId);
    box.appendChild(iframe);

    // Keep YouTube's player exactly the size of its 16:9 box when the screen turns
    // or the window is resized (otherwise the picture can stay at the old size).
    let sizeFrame = 0;
    const fit = () => {
      cancelAnimationFrame(sizeFrame);
      sizeFrame = requestAnimationFrame(() => {
        const w = Math.round(box.clientWidth);
        const h = Math.round(box.clientHeight);
        if (w <= 0 || h <= 0) return;
        // Some browsers (and in-app browsers) do not tell YouTube's frame that it changed size,
        // so the picture stays small in one corner. Shrinking it by 1 px for one frame and then
        // restoring it makes YouTube redraw at the full size.
        iframe.width = String(w);
        iframe.height = String(h);
        iframe.style.height = `${h - 1}px`;
        try {
          playerRef.current?.setSize?.(w, h);
        } catch {
          /* ignore */
        }
        sizeFrame = requestAnimationFrame(() => {
          iframe.style.height = "";
        });
      });
    };
    fit();
    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(fit) : null;
    resizeObserver?.observe(box);
    window.addEventListener("orientationchange", fit);

    loadYouTubeApi()
      .then((YT) => {
        if (cancelled) return;
        const player = new YT.Player(iframe, {
          events: {
            onReady: (e) => {
              if (cancelled) return;
              playerRef.current = e.target;
              fit();
              controller.attach(e.target);
              setStatus("ready");
              const saved = savedRef.current;
              if (saved && saved.time > 1) controller.restorePosition(saved.time);
              if (document.visibilityState === "visible") {
                controller.tryAutoplay();
                const check = (n: number) => {
                  const r = controller.checkAutoplay();
                  if (r === "waiting" && n < 4) checks.push(window.setTimeout(() => check(n + 1), 2500));
                  else if (r === "waiting") setNeedsTap(true);
                };
                checks.push(window.setTimeout(() => check(0), 2500));
              } else {
                setNeedsTap(true);
              }
              tick = window.setInterval(() => controller.tick(), TICK_MS);
            },
            onStateChange: (e) => controller.handleStateChange(e.data),
            onError: () => {
              if (cancelled) return;
              // 2, 5, 100, 101, 150, 153: invalid, cannot play, removed, embedding disabled...
              setStatus("unavailable");
              controller.pause();
            },
          },
        });
        playerRef.current = player;
      })
      .catch(() => {
        if (!cancelled) setStatus("load-failed");
      });

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      window.removeEventListener("orientationchange", fit);
      cancelAnimationFrame(sizeFrame);
      if (tick) window.clearInterval(tick);
      checks.forEach((c) => window.clearTimeout(c));
      try {
        playerRef.current?.destroy();
      } catch {
        /* ignore */
      }
      playerRef.current = null;
      box.innerHTML = "";
    };
  }, [mounted, attempt, controller, temple.videoId, temple.nameEn]);

  // ---- no background play -----------------------------------------------------
  useEffect(() => {
    const hide = () => {
      if (!controller.isHidden) {
        controller.setHidden(true);
        if (playerRef.current) setPausedByHide(true);
        persist(playerRef.current ? safeTime(playerRef.current) : undefined);
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") hide();
      else controller.setHidden(false); // stay paused until the visitor presses Play
    };
    const onPageShow = () => {
      if (document.visibilityState === "visible") controller.setHidden(false);
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", hide);
    document.addEventListener("freeze", hide);
    window.addEventListener("pageshow", onPageShow);
    document.addEventListener("resume", onPageShow);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", hide);
      document.removeEventListener("freeze", hide);
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("resume", onPageShow);
    };
  }, [controller, persist]);

  // ---- Back button and Escape cannot dismiss an open question -----------------
  useEffect(() => {
    const onPop = () => {
      if (ignorePop.current) {
        ignorePop.current = false;
        return;
      }
      if (openRef.current) {
        try {
          window.history.pushState({ tsQuestion: true }, "");
        } catch {
          /* ignore */
        }
        setNudge(true);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && openRef.current) {
        e.preventDefault();
        setNudge(true);
      }
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey, true);
    };
  }, []);

  // ---- online / offline --------------------------------------------------------
  useEffect(() => {
    const update = () => {
      setOffline(!navigator.onLine);
      if (navigator.onLine) void flush();
    };
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, [flush]);

  // ---- visitor actions -------------------------------------------------------------
  /** A tap means the page is visible again (e.g. after pagehide/freeze without a pageshow). */
  function markVisible() {
    if (document.visibilityState === "visible") controller.setHidden(false);
  }

  function handlePlay() {
    markVisible();
    setPausedByHide(false);
    if (ended) {
      setEnded(false);
      controller.replay();
      return;
    }
    const ok = controller.play();
    if (ok && needsTap) {
      window.setTimeout(() => {
        if (playerRef.current && playerRef.current.getPlayerState() !== YTState.PLAYING) setTapHint(true);
      }, 2500);
    }
    setNeedsTap(false);
  }

  function handlePause() {
    controller.pause();
  }

  function handleSubmit(answers: SubmittedAnswer[]) {
    const current = openRef.current;
    if (!current) return;
    setNudge(false);
    markVisible();
    showQuestion(null);
    // Resume first, inside the visitor's tap, so the browser allows playback with sound.
    if (current.checkpoint !== null) controller.completeQuestion();
    else controller.engine.complete();
    persist();
    void (async () => {
      const items: QueueItem[] = [];
      for (const { questionId, answer } of answers) {
        let voice: { base64: string; mime: string } | null = null;
        try {
          voice = answer.voice ? { base64: await blobToBase64(answer.voice.blob), mime: answer.voice.mime } : null;
        } catch {
          voice = null;
        }
        items.push({ kind: "answer", questionId, skipped: answer.skipped, choices: answer.choices, rating: answer.rating, text: answer.text, voice });
      }
      enqueue(...items);
    })();
  }

  function handleReplay() {
    markVisible();
    setEnded(false);
    controller.replay();
  }

  function retryLoad() {
    setAttempt((a) => a + 1);
  }

  function retryConnection() {
    setSlow(false);
    void flush();
    const p = playerRef.current;
    if (status !== "ready" || !p) {
      retryLoad();
      return;
    }
    try {
      p.seekTo(safeTime(p), true);
    } catch {
      /* ignore */
    }
    if (controller.wantsToPlay) controller.play();
  }

  function changeLang(next: Lang) {
    setLang(next);
    enqueue({ kind: "event", event: "language", language: next });
  }

  // ---- render ---------------------------------------------------------------------
  const duration = progress.duration;
  const shownTime = scrub ?? progress.time;
  const questionOpen = openQ !== null;
  const canControl = status === "ready" && !questionOpen;
  const checkpoints = controller.engine.activeCheckpoints(duration);

  return (
    <>
      <div inert={questionOpen || undefined} aria-hidden={questionOpen || undefined}>
      <SiteHeader lang={lang}>
        <LanguageSwitch lang={lang} onChange={changeLang} />
      </SiteHeader>

      <main className="mx-auto max-w-5xl px-4 pb-10 pt-4">
        {preview ? (
          <p className="mb-3 rounded-xl bg-turmeric-light p-3 font-semibold" role="note">
            {d.preview}
          </p>
        ) : null}

        {/* a. Logo and name (English and Telugu) */}
        <div className="mb-4 flex items-center gap-4">
          <TempleIcon slug={temple.slug} logoUrl={temple.logoUrl} name={temple.nameEn} size={72} />
          <div>
            <h1 className="text-2xl font-bold leading-tight text-kumkum" data-testid="temple-name-en" lang="en">
              {temple.nameEn}
            </h1>
            <p className="text-xl font-semibold leading-snug" lang="te" data-testid="temple-name-te">
              {temple.nameTe}
            </p>
          </div>
        </div>

        {/* b. About the temple: exactly 10 short lines */}
        <section aria-labelledby="about-heading" className="mb-6 rounded-2xl bg-turmeric-light p-4">
          <h2 id="about-heading" className="mb-2 text-lg font-bold text-kumkum">
            {d.aboutTemple}
          </h2>
          <ol className="list-decimal space-y-1 pl-6" lang={lang} data-testid="about-lines">
            {lines.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ol>
          {temple.needsReview ? <p className="mt-3 text-sm text-ink/80">⚠ {d.needsReview}</p> : null}
        </section>

        {/* c + d. The video, its controls and the questions */}
        <section aria-labelledby="story-heading">
          <h2 id="story-heading" className="mb-2 text-lg font-bold text-kumkum">
            {d.theStory} — <span lang={lang}>{name}</span>
          </h2>

          {offline ? (
            <div role="status" className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border-2 border-kumkum bg-kumkum-light p-3">
              <span className="flex-1">{d.offline}</span>
              <button type="button" className="btn-primary" onClick={retryConnection}>
                {d.retry}
              </button>
            </div>
          ) : null}

          <div className="experience">
            {/* While the feedback pop-up is open the video is hidden (not covered): YouTube does not allow anything on top of its player. */}
            <div className="area-player" style={questionOpen ? { visibility: "hidden" } : undefined} data-testid="player-area">
              {status === "unavailable" ? (
                <div className="rounded-2xl border-2 border-kumkum bg-white p-4" role="alert" data-testid="video-unavailable">
                  <p className="mb-3 text-lg font-semibold">{d.videoUnavailable}</p>
                  <a className="btn-primary" href={watchUrl(temple.videoId)} target="_blank" rel="noopener noreferrer">
                    {d.watchOnYouTube} ↗
                  </a>
                </div>
              ) : (
                <>
                  {/* Nothing is ever placed on top of this box. */}
                  <div ref={playerBoxRef} className="player-box" data-testid="player-box" />
                  {status === "loading" ? <p className="mt-2 text-ink/80">{d.loading}</p> : null}
                  {status === "load-failed" ? (
                    <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border-2 border-kumkum bg-kumkum-light p-3">
                      <span className="flex-1">{d.loadFailed}</span>
                      <button type="button" className="btn-primary" onClick={retryLoad} data-testid="retry-load">
                        {d.retry}
                      </button>
                      <a className="btn-secondary" href={watchUrl(temple.videoId)} target="_blank" rel="noopener noreferrer">
                        {d.watchOnYouTube} ↗
                      </a>
                    </div>
                  ) : null}
                </>
              )}
            </div>

            {ended && !questionOpen ? (
              <div className="rounded-2xl border-4 border-turmeric bg-white p-4 text-center" data-testid="end-panel" role="status">
                <p className="mb-1 text-2xl font-bold text-kumkum">{d.thankYouFeedback}</p>
                <p className="mb-4 text-lg">{d.feedbackHelps}</p>
                <button type="button" className="btn-primary w-full" onClick={handleReplay} data-testid="replay">
                  ↺ {d.replay}
                </button>
              </div>
            ) : null}

            {status !== "unavailable" ? (
              <div className="area-controls">
                {needsTap && status === "ready" && !questionOpen && !ended ? (
                  <div className="mb-3">
                    <button type="button" className="btn-primary w-full py-4 text-xl" onClick={handlePlay} data-testid="tap-to-play">
                      ▶ {d.tapToPlay}
                    </button>
                    <p className="mt-1 text-sm text-ink/80">{d.tapToPlayHint}</p>
                  </div>
                ) : null}
                {tapHint ? <p className="mb-2 text-sm font-semibold">{d.tapVideoHint}</p> : null}
                {pausedByHide && !progress.playing && !questionOpen ? (
                  <p className="mb-2 font-semibold" role="status">
                    {d.pausedHidden}
                  </p>
                ) : null}
                {slow ? (
                  <div role="status" className="mb-3 flex flex-wrap items-center gap-3 rounded-xl bg-turmeric-light p-3">
                    <span className="flex-1">{d.slowConnection}</span>
                    <button type="button" className="btn-secondary" onClick={retryConnection} data-testid="retry-connection">
                      {d.retry}
                    </button>
                  </div>
                ) : null}

                {/* d. Progress bar */}
                <label htmlFor="progress" className="sr-only">
                  {d.progress}
                </label>
                <div className="relative">
                  <input
                    id="progress"
                    type="range"
                    className="progress-range"
                    min={0}
                    max={Math.max(1, Math.floor(duration))}
                    step={1}
                    value={Math.min(Math.floor(shownTime), Math.max(1, Math.floor(duration)))}
                    disabled={!canControl || duration <= 0}
                    aria-valuetext={d.elapsed(formatTime(shownTime), formatTime(duration))}
                    data-testid="progress"
                    onChange={(e) => setScrub(Number(e.target.value))}
                    onPointerUp={(e) => {
                      controller.seek(Number((e.target as HTMLInputElement).value));
                      setScrub(null);
                    }}
                    onKeyUp={(e) => {
                      controller.seek(Number((e.target as HTMLInputElement).value));
                      setScrub(null);
                    }}
                    onBlur={() => setScrub(null)}
                  />
                  <div className="pointer-events-none relative -mt-2 h-2" aria-hidden="true">
                    {duration > 0
                      ? checkpoints.map((cp) => (
                          <span
                            key={cp}
                            className={`absolute top-0 h-2 w-1 rounded ${controller.engine.isAnswered(cp) ? "bg-green-700" : "bg-turmeric-dark"}`}
                            style={{ left: `${(cp / duration) * 100}%` }}
                          />
                        ))
                      : null}
                  </div>
                </div>
                <div className="mt-1 flex justify-between text-sm tabular-nums text-ink/80">
                  <span>{formatTime(shownTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>

                {/* Play/Pause and Back 10 seconds */}
                <div className="mt-3 flex flex-wrap gap-3">
                  {ended ? (
                    <button type="button" className="btn-primary min-w-[140px] flex-1" onClick={handleReplay}>
                      ↺ {d.replay}
                    </button>
                  ) : progress.playing ? (
                    <button type="button" className="btn-primary min-w-[140px] flex-1" onClick={handlePause} disabled={!canControl} data-testid="play-pause" data-playing="true">
                      ❚❚ {d.pause}
                    </button>
                  ) : (
                    <button type="button" className="btn-primary min-w-[140px] flex-1" onClick={handlePlay} disabled={!canControl} data-testid="play-pause" data-playing="false">
                      ▶ {d.play}
                    </button>
                  )}
                  <button type="button" className="btn-secondary min-w-[140px] flex-1" onClick={() => controller.back(10)} disabled={!canControl} data-testid="back-10">
                    ⟲ {d.back10}
                  </button>
                </div>

                <p className="mt-3 text-lg font-semibold" aria-live="off" data-testid="next-question">
                  {questionOpen
                    ? d.answerToContinue
                    : progress.nextIn !== null
                      ? d.nextQuestionIn(progress.nextIn)
                      : controller.engine.done
                        ? d.noMoreQuestions
                        : ""}
                </p>

                {saveProblem ? (
                  <div role="status" className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-turmeric-light p-3">
                    <span className="flex-1">{d.saveFailed}</span>
                    <button type="button" className="btn-secondary" onClick={() => void flush()}>
                      {d.retry}
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </section>
      </main>
      </div>

      {openQ ? (
        <FeedbackModal
          questions={temple.questions}
          lang={lang}
          nudge={nudge}
          afterVideo={openQ.checkpoint === null}
          onSubmit={handleSubmit}
        />
      ) : null}
    </>
  );
}

function safeTime(p: YTPlayer): number {
  try {
    const v = p.getCurrentTime();
    return Number.isFinite(v) ? v : 0;
  } catch {
    return 0;
  }
}
