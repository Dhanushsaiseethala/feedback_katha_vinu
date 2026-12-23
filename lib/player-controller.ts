/**
 * PlayerController: enforces the video rules on top of any YouTube-like player.
 *
 * - Polls the player's VIDEO time every 200 ms (the component calls tick()).
 *   A wall clock is never used, so buffering, pauses and adverts do not count.
 * - When a pause is due: pause, mute, seek back to it if the visitor jumped
 *   past it, and open the feedback pop-up.
 * - While a question is open, or the page is hidden, or the visitor has not
 *   pressed Play, any playback that starts "by other means" is paused at once.
 * - Playback resumes only from an explicit visitor action (Play / Continue / Replay).
 *
 * This file has no DOM or React code so it can be unit-tested with a fake player.
 */

import { FeedbackSchedule } from "./feedback-engine";

export const YTState = {
  UNSTARTED: -1,
  ENDED: 0,
  PLAYING: 1,
  PAUSED: 2,
  BUFFERING: 3,
  CUED: 5,
} as const;

/** The subset of the YouTube IFrame Player API that the controller uses. */
export interface PlayerLike {
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  mute(): void;
  unMute(): void;
  isMuted(): boolean;
}

export interface Progress {
  time: number;
  duration: number;
  state: number;
  playing: boolean;
  /** Whole seconds until the next question, or null when no question remains. */
  nextIn: number | null;
}

export interface ControllerEvents {
  onQuestion?(checkpoint: number, questionId: string): void;
  onProgress?(p: Progress): void;
  onEnded?(): void;
  onFirstPlay?(): void;
  onAutoplayBlocked?(): void;
}

function num(fn: () => number, fallback = 0): number {
  try {
    const v = fn();
    return typeof v === "number" && Number.isFinite(v) ? v : fallback;
  } catch {
    return fallback;
  }
}

export class PlayerController {
  private player: PlayerLike | null = null;
  private intent = false; // the visitor wants the video to play
  private hidden = false; // the page is hidden / frozen / being left
  private openCp: number | null = null;
  private ended = false;
  private startedOnce = false;
  private autoplayAttempt = false;

  constructor(
    readonly engine: FeedbackSchedule,
    private events: ControllerEvents = {},
  ) {}

  setEvents(events: ControllerEvents): void {
    this.events = events;
  }

  attach(player: PlayerLike): void {
    this.player = player;
  }

  get openCheckpoint(): number | null {
    return this.openCp;
  }

  get isHidden(): boolean {
    return this.hidden;
  }

  get wantsToPlay(): boolean {
    return this.intent;
  }

  get isEnded(): boolean {
    return this.ended;
  }

  // ---- stopping -------------------------------------------------------------

  /** Stop picture AND sound. Mute is a second safety net; Play/Continue unmute. */
  private hardPause(): void {
    const p = this.player;
    if (!p) return;
    try {
      p.pauseVideo();
    } catch {
      /* player not ready */
    }
    try {
      p.mute();
    } catch {
      /* player not ready */
    }
  }

  private isActive(state: number): boolean {
    return state === YTState.PLAYING || state === YTState.BUFFERING;
  }

  // ---- the 200 ms loop ------------------------------------------------------

  tick(): void {
    const p = this.player;
    if (!p) return;
    const state = num(() => p.getPlayerState(), YTState.UNSTARTED);
    const time = num(() => p.getCurrentTime());
    const duration = num(() => p.getDuration());

    if (this.hidden) {
      // Rule: if the player reports "playing" while the page is hidden, pause it.
      if (this.isActive(state)) {
        this.intent = false;
        this.hardPause();
      }
    } else if (this.openCp !== null) {
      // A question is open: nothing may play.
      if (this.isActive(state)) this.hardPause();
    } else {
      // Started by any means other than our buttons: stop it.
      if (!this.intent && state === YTState.PLAYING) this.hardPause();
      // A checkpoint is due (reached normally, or jumped past): ask it.
      if (!this.ended) {
        const due = this.engine.dueCheckpoint(time, duration);
        if (due !== null) this.openQuestion(due);
      }
    }
    this.emitProgress(state, time, duration);
  }

  private emitProgress(state: number, time: number, duration: number): void {
    const next = this.openCp === null ? this.engine.nextCheckpoint(time, duration) : null;
    this.events.onProgress?.({
      time,
      duration,
      state,
      playing: this.isActive(state) && this.openCp === null && !this.hidden,
      nextIn: next === null ? null : Math.max(0, Math.ceil(next - time - 1e-6)),
    });
  }

  private openQuestion(cp: number): void {
    const p = this.player;
    if (!p) return;
    const questionId = this.engine.questionFor(cp);
    if (!questionId) return; // every question has already been asked
    this.openCp = cp;
    this.hardPause();
    // Jumped past the checkpoint (or behind it): go back to the checkpoint's time.
    const now = num(() => p.getCurrentTime());
    if (Math.abs(now - cp) > 1) {
      try {
        p.seekTo(cp, true);
      } catch {
        /* ignore */
      }
      this.hardPause();
    }
    this.events.onQuestion?.(cp, questionId);
  }

  // ---- player events --------------------------------------------------------

  handleStateChange(state: number): void {
    const p = this.player;
    if (!p) return;
    if (state === YTState.PLAYING || state === YTState.BUFFERING) {
      if (this.hidden || this.openCp !== null || !this.intent) {
        this.hardPause();
        return;
      }
      if (state === YTState.PLAYING) {
        // Never autoplay muted: if the browser forced mute on our autoplay attempt, stop.
        if (this.autoplayAttempt && !this.startedOnce && safeBool(() => p.isMuted())) {
          this.intent = false;
          this.autoplayAttempt = false;
          this.hardPause();
          this.events.onAutoplayBlocked?.();
          return;
        }
        this.ended = false;
        if (!this.startedOnce) {
          this.startedOnce = true;
          this.autoplayAttempt = false;
          this.events.onFirstPlay?.();
        }
      }
      // React at once rather than waiting for the next tick.
      const due = this.engine.dueCheckpoint(num(() => p.getCurrentTime()), num(() => p.getDuration()));
      if (due !== null) this.openQuestion(due);
      return;
    }
    if (state === YTState.ENDED) {
      const duration = num(() => p.getDuration());
      const time = Math.max(num(() => p.getCurrentTime()), duration);
      const due = this.engine.dueCheckpoint(time, duration);
      if (due !== null) {
        this.openQuestion(due);
        return;
      }
      if (this.openCp === null && !this.ended) {
        this.ended = true;
        this.intent = false;
        this.events.onEnded?.();
      }
    }
  }

  // ---- visitor actions (call these from click handlers) ---------------------

  /** First attempt to start on page load. The browser may refuse sound; then the visitor must tap. */
  tryAutoplay(): void {
    const p = this.player;
    if (!p || this.hidden || this.openCp !== null) return;
    this.intent = true;
    this.autoplayAttempt = true;
    try {
      p.unMute();
      p.playVideo();
    } catch {
      /* ignore */
    }
  }

  /**
   * Called a few seconds after tryAutoplay(). Returns "playing", "blocked" or "waiting"
   * (still buffering on a slow connection; check again later).
   */
  checkAutoplay(): "playing" | "blocked" | "waiting" {
    const p = this.player;
    if (!p) return "waiting";
    if (this.startedOnce) return "playing";
    if (!this.autoplayAttempt) return "blocked";
    const state = num(() => p.getPlayerState(), YTState.UNSTARTED);
    if (state === YTState.BUFFERING) return "waiting";
    if (state === YTState.PLAYING && !safeBool(() => p.isMuted())) return "playing";
    this.intent = false;
    this.autoplayAttempt = false;
    this.hardPause();
    this.events.onAutoplayBlocked?.();
    return "blocked";
  }

  play(): boolean {
    const p = this.player;
    if (!p || this.hidden || this.openCp !== null) return false;
    if (this.ended) {
      this.replay();
      return true;
    }
    this.intent = true;
    this.autoplayAttempt = false;
    try {
      p.unMute();
      p.playVideo();
    } catch {
      return false;
    }
    return true;
  }

  pause(): void {
    this.intent = false;
    const p = this.player;
    if (!p) return;
    try {
      p.pauseVideo();
    } catch {
      /* ignore */
    }
  }

  back(seconds = 10): void {
    const p = this.player;
    if (!p || this.openCp !== null) return;
    const t = num(() => p.getCurrentTime());
    try {
      p.seekTo(Math.max(0, t - seconds), true);
    } catch {
      /* ignore */
    }
    if (!this.intent) this.hardPause();
  }

  /** Seek from the progress bar. Seeking past an unanswered checkpoint opens that question. */
  seek(target: number): void {
    const p = this.player;
    if (!p || this.openCp !== null) return;
    const duration = num(() => p.getDuration());
    const clamped = Math.max(0, duration > 0 ? Math.min(target, duration - 0.5) : target);
    const due = this.engine.dueCheckpoint(clamped, duration);
    if (due !== null) {
      this.openQuestion(due);
      return;
    }
    try {
      p.seekTo(clamped, true);
    } catch {
      /* ignore */
    }
    if (!this.intent) this.hardPause();
  }

  /** The visitor submitted (or skipped) the question: a user gesture, so playback may resume. */
  completeQuestion(): void {
    if (this.openCp === null) return;
    this.engine.complete(this.openCp);
    this.openCp = null;
    if (this.hidden) return;
    this.play();
  }

  /** Page hidden (tab/app change, phone locked, leaving) or shown again. */
  setHidden(hidden: boolean): void {
    if (hidden) {
      this.hidden = true;
      this.intent = false; // on return, stay paused until the visitor presses Play
      this.hardPause();
    } else {
      this.hidden = false;
    }
  }

  /** Watch again. Questions already answered in this visit are not asked again. */
  replay(): void {
    const p = this.player;
    if (!p || this.hidden) return;
    this.ended = false;
    this.openCp = null;
    this.intent = true;
    try {
      p.seekTo(0, true);
      p.unMute();
      p.playVideo();
    } catch {
      /* ignore */
    }
  }

  /** Restore a saved position (on reload) without starting playback. */
  restorePosition(seconds: number): void {
    const p = this.player;
    if (!p || !(seconds > 1)) return;
    try {
      p.seekTo(seconds, true);
    } catch {
      /* ignore */
    }
  }
}

function safeBool(fn: () => boolean): boolean {
  try {
    return Boolean(fn());
  } catch {
    return false;
  }
}
