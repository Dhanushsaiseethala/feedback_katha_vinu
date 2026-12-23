/**
 * Section 10 rules, tested against the controller with a fake YouTube player.
 * The 200 ms polling loop is simulated by calling tick() every 0.2 s of time.
 */
import { describe, expect, it } from "vitest";
import { FeedbackSchedule } from "@/lib/feedback-engine";
import { PlayerController, YTState } from "@/lib/player-controller";
import { FakePlayer } from "./fake-player";

function setup(opts: { duration?: number; questions?: number; interval?: number } = {}) {
  const player = new FakePlayer(opts.duration ?? 120);
  const engine = new FeedbackSchedule({ askAtSeconds: opts.interval ?? 30, hasQuestions: (opts.questions ?? 10) > 0 });
  const opened: number[] = [];
  let ended = 0;
  let blocked = 0;
  const c = new PlayerController(engine, {
    onQuestion: (cp) => opened.push(cp),
    onEnded: () => ended++,
    onAutoplayBlocked: () => blocked++,
  });
  player.onStateChange = (s) => c.handleStateChange(s);
  c.attach(player);
  /** Run the real-time loop for `seconds`: the video advances only while playing. */
  const run = (seconds: number) => {
    for (let i = 0; i < Math.round(seconds / 0.2); i++) {
      player.advance(0.2);
      c.tick();
    }
  };
  return { player, engine, c, opened, ended: () => ended, run, blocked: () => blocked };
}

describe("the feedback form opens once at 30 seconds and the sound stops", () => {
  it("pauses and mutes at 30 s, then plays to the end without stopping again", () => {
    const { player, c, opened, run } = setup();
    c.play();
    run(29);
    expect(opened).toEqual([]);
    run(2);
    expect(opened).toEqual([30]);
    expect(player.state).toBe(YTState.PAUSED);
    expect(player.audible).toBe(false);
    expect(Math.abs(player.time - 30)).toBeLessThanOrEqual(0.25);
    run(10); // still stopped while the form is open
    expect(player.time).toBeLessThan(30.3);
    c.completeQuestion();
    expect(player.state).toBe(YTState.PLAYING);
    expect(player.audible).toBe(true);
    run(80);
    expect(opened).toEqual([30]);
  });

  it("buffering and pauses do not count (video time, not wall time)", () => {
    const { player, c, opened, run } = setup();
    c.play();
    run(10);
    c.pause();
    run(60); // a long pause: video time stays at 10
    expect(opened).toEqual([]);
    expect(player.time).toBeCloseTo(10, 1);
  });
});

describe("the video cannot continue without submitting", () => {
  it("ignores Play, Back and seeking while the form is open", () => {
    const { player, c, run } = setup();
    c.play();
    run(31);
    expect(c.openCheckpoint).toBe(30);
    expect(c.play()).toBe(false);
    c.back(10);
    c.seek(5);
    run(5);
    expect(player.state).toBe(YTState.PAUSED);
    expect(c.openCheckpoint).toBe(30);
  });

  it("pauses again immediately if the video starts by other means", () => {
    const { player, c, run } = setup();
    c.play();
    run(31);
    player.externalPlay(); // e.g. tap inside the YouTube frame
    expect(player.state).toBe(YTState.PAUSED);
    expect(player.audible).toBe(false);
    player.state = YTState.PLAYING; // even without a state event, the next tick catches it
    c.tick();
    expect(player.state).toBe(YTState.PAUSED);
  });
});

describe("jumping ahead cannot skip the feedback", () => {
  it("returns to 30 s", () => {
    const { player, c, opened, run } = setup();
    c.play();
    run(5);
    c.seek(90);
    expect(opened).toEqual([30]);
    expect(player.time).toBe(30);
    expect(player.audible).toBe(false);
    c.completeQuestion();
    c.seek(90);
    run(5);
    expect(opened).toEqual([30]);
    expect(player.time).toBeGreaterThan(90);
  });

  it("catches a jump made directly on the player", () => {
    const { player, c, opened, run } = setup();
    c.play();
    run(2);
    player.seekTo(80);
    run(0.2);
    expect(opened).toEqual([30]);
    expect(player.time).toBe(30);
  });

  it("does not ask again after going back", () => {
    const { c, opened, run } = setup();
    c.play();
    run(31);
    c.completeQuestion();
    c.back(10); // back to ~20
    run(20); // passes 30 again
    expect(opened).toEqual([30]);
  });
});

describe("no background play", () => {
  it("pauses when the page is hidden and stays paused on return", () => {
    const { player, c, run } = setup();
    c.play();
    run(5);
    c.setHidden(true);
    expect(player.state).toBe(YTState.PAUSED);
    expect(player.audible).toBe(false);
    c.setHidden(false);
    run(3);
    expect(player.state).toBe(YTState.PAUSED); // waits for the visitor to press Play
    c.play();
    expect(player.state).toBe(YTState.PLAYING);
  });

  it("pauses if the player reports playing while hidden", () => {
    const { player, c } = setup();
    c.play();
    c.setHidden(true);
    player.state = YTState.PLAYING;
    c.tick();
    expect(player.state).toBe(YTState.PAUSED);
    expect(c.play()).toBe(false); // cannot start while hidden
  });

  it("keeps an open question open across hide and return", () => {
    const { c, run } = setup();
    c.play();
    run(31);
    c.setHidden(true);
    c.setHidden(false);
    expect(c.openCheckpoint).toBe(30);
  });
});

describe("autoplay", () => {
  it("never autoplays muted", () => {
    const { player, c, blocked } = setup();
    player.mute = () => { player.muted = true; };
    // Browser forces mute on autoplay:
    player.unMute = () => { /* browser refuses */ };
    player.muted = true;
    c.tryAutoplay();
    expect(player.state).toBe(YTState.PAUSED);
    expect(blocked()).toBe(1);
  });

  it("reports blocked autoplay when the browser refuses to play", () => {
    const { player, c, blocked } = setup();
    player.playVideo = () => { /* refused */ };
    c.tryAutoplay();
    expect(c.checkAutoplay()).toBe("blocked");
    expect(blocked()).toBe(1);
  });
});

describe("end of video", () => {
  it("asks nothing in the last 3 seconds and reports the end", () => {
    const { c, opened, ended, run, engine } = setup({ duration: 32 }); // 30 > 32 - 3
    c.play();
    run(40);
    expect(opened).toEqual([]);
    expect(ended()).toBe(1);
    expect(engine.pendingAtEnd).toBe(true); // the page shows the form now
  });

  it("replay does not ask again", () => {
    const { c, opened, run } = setup({ duration: 40 });
    c.play();
    run(31);
    c.completeQuestion();
    run(15);
    c.replay();
    run(35);
    expect(opened).toEqual([30]);
  });

  it("never stops when there are no questions", () => {
    const { c, opened, ended, run } = setup({ duration: 60, questions: 0 });
    c.play();
    run(70);
    expect(opened).toEqual([]);
    expect(ended()).toBe(1);
  });
});
