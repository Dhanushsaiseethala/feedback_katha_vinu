/**
 * FeedbackSchedule: decides WHEN the feedback form pops up.
 *
 * The video stops ONCE, at `askAtSeconds` of VIDEO time (30 s by default), and all the
 * feedback questions are shown together in one pop-up.
 *
 * - The stop stays "due" until the form is submitted, so jumping past it does not skip it.
 * - After the form is submitted the video never stops again (also after going back or replaying).
 * - No stop is placed in the last `endGuardSeconds` (3 s). If the video is too short to
 *   reach the stop, the page shows the form when the video ends (see `pendingAtEnd`).
 *
 * Pure logic: no timers, no DOM, no YouTube. Unit-tested on its own.
 */

export interface EngineState {
  done: boolean;
}

/** Small epsilon so a stop at 30 fires when the player reports 29.999. */
const EPS = 0.05;
export const DEFAULT_ASK_AT_SECONDS = 30;

export class FeedbackSchedule {
  readonly askAt: number;
  readonly endGuard: number;
  private readonly hasQuestions: boolean;
  private state: EngineState;

  constructor(opts: { askAtSeconds: number; hasQuestions: boolean; endGuardSeconds?: number; state?: EngineState | null }) {
    this.askAt = Math.max(5, Math.floor(opts.askAtSeconds || DEFAULT_ASK_AT_SECONDS));
    this.endGuard = opts.endGuardSeconds ?? 3;
    this.hasQuestions = opts.hasQuestions;
    this.state = FeedbackSchedule.sanitize(opts.state) ?? { done: false };
  }

  /** Has the visitor submitted the feedback form? */
  get done(): boolean {
    return this.state.done;
  }

  /** Feedback is still owed when the video ends (it was too short to reach the stop). */
  get pendingAtEnd(): boolean {
    return this.hasQuestions && !this.state.done;
  }

  /** The stop time for a video of this duration, or null when the video is too short for it. */
  private point(duration: number): number | null {
    if (!this.hasQuestions) return null;
    const last = duration > 0 ? duration - this.endGuard : Number.POSITIVE_INFINITY;
    return this.askAt <= last + 1e-9 ? this.askAt : null;
  }

  /** Stop times for the marker on the progress bar (shown green once answered). */
  activeCheckpoints(duration: number): number[] {
    if (!(duration > 0)) return [];
    const p = this.point(duration);
    return p === null ? [] : [p];
  }

  isAnswered(_cp?: number): boolean {
    return this.state.done;
  }

  /**
   * The stop if it has been reached (or jumped past) and the form is not yet submitted.
   * This is what makes skipping impossible: a jump from 10 s to 80 s returns 30.
   */
  dueCheckpoint(time: number, duration: number): number | null {
    if (this.state.done) return null;
    const p = this.point(duration);
    return p !== null && p <= time + EPS ? p : null;
  }

  /** The stop if it is still ahead, else null. */
  nextCheckpoint(time: number, duration: number): number | null {
    if (this.state.done) return null;
    const p = this.point(duration);
    return p !== null && p > time + EPS ? p : null;
  }

  /** What to show at the stop: the whole form ("all"), or null if already submitted. */
  questionFor(_cp: number): string | null {
    return this.hasQuestions && !this.state.done ? "all" : null;
  }

  /** The form was submitted. */
  complete(_cp?: number): void {
    this.state.done = true;
  }

  restore(state: EngineState | null | undefined): void {
    const clean = FeedbackSchedule.sanitize(state);
    if (clean) this.state = clean;
  }

  serialize(): EngineState {
    return { done: this.state.done };
  }

  private static sanitize(s: EngineState | null | undefined): EngineState | null {
    if (!s || typeof s !== "object" || typeof s.done !== "boolean") return null;
    return { done: s.done };
  }
}
