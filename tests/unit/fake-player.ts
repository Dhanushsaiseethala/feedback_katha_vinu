import { YTState, type PlayerLike } from "@/lib/player-controller";

/**
 * A fake YouTube player driven by a manual clock. `audible` is true only when
 * the video is playing AND not muted — that is "sound is coming out".
 */
export class FakePlayer implements PlayerLike {
  time = 0;
  state: number = YTState.CUED;
  muted = false;
  duration: number;
  onStateChange?: (s: number) => void;
  calls: string[] = [];

  constructor(duration = 120) {
    this.duration = duration;
  }

  get audible(): boolean {
    return this.state === YTState.PLAYING && !this.muted;
  }

  private setState(s: number) {
    if (this.state === s) return;
    this.state = s;
    this.onStateChange?.(s);
  }

  /** Advance the video clock (only moves while playing). */
  advance(seconds: number) {
    if (this.state !== YTState.PLAYING) return;
    this.time = Math.min(this.duration, this.time + seconds);
    if (this.time >= this.duration) this.setState(YTState.ENDED);
  }

  getCurrentTime() { return this.time; }
  getDuration() { return this.duration; }
  getPlayerState() { return this.state; }
  playVideo() { this.calls.push("play"); this.setState(YTState.PLAYING); }
  pauseVideo() { this.calls.push("pause"); if (this.state === YTState.PLAYING || this.state === YTState.BUFFERING) this.setState(YTState.PAUSED); }
  seekTo(s: number) { this.calls.push(`seek:${s}`); this.time = Math.max(0, Math.min(this.duration, s)); }
  mute() { this.muted = true; }
  unMute() { this.muted = false; }
  isMuted() { return this.muted; }

  /** Something other than our buttons starts the video (e.g. a tap inside the iframe). */
  externalPlay() { this.setState(YTState.PLAYING); }
}
