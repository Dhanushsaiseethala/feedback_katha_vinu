import { describe, expect, it } from "vitest";
import { FeedbackSchedule } from "@/lib/feedback-engine";

const make = (opts: Partial<ConstructorParameters<typeof FeedbackSchedule>[0]> = {}) =>
  new FeedbackSchedule({ askAtSeconds: 30, hasQuestions: true, ...opts });

describe("FeedbackSchedule", () => {
  it("stops once at 30 s of video", () => {
    const e = make();
    expect(e.activeCheckpoints(300)).toEqual([30]);
    expect(e.nextCheckpoint(10, 300)).toBe(30);
    expect(e.dueCheckpoint(29, 300)).toBeNull();
    expect(e.dueCheckpoint(29.98, 300)).toBe(30);
    expect(e.questionFor(30)).toBe("all");
  });

  it("cannot be jumped past, and never stops again once submitted", () => {
    const e = make();
    expect(e.dueCheckpoint(200, 300)).toBe(30);
    e.complete();
    expect(e.done).toBe(true);
    expect(e.dueCheckpoint(200, 300)).toBeNull();
    expect(e.nextCheckpoint(0, 300)).toBeNull();
    expect(e.questionFor(30)).toBeNull();
    expect(e.isAnswered()).toBe(true);
  });

  it("does not stop in the last 3 s; a short video asks at the end instead", () => {
    const e = make();
    expect(e.activeCheckpoints(32)).toEqual([]);
    expect(e.dueCheckpoint(31, 32)).toBeNull();
    expect(e.pendingAtEnd).toBe(true);
    expect(make().activeCheckpoints(33)).toEqual([30]);
  });

  it("never stops when the temple has no questions", () => {
    const e = make({ hasQuestions: false });
    expect(e.dueCheckpoint(100, 300)).toBeNull();
    expect(e.activeCheckpoints(300)).toEqual([]);
    expect(e.pendingAtEnd).toBe(false);
  });

  it("uses the admin's time, at least 5 s", () => {
    expect(make({ askAtSeconds: 45 }).nextCheckpoint(0, 300)).toBe(45);
    expect(make({ askAtSeconds: 1 }).nextCheckpoint(0, 300)).toBe(5);
  });

  it("survives a reload through serialize/restore and ignores bad saved data", () => {
    const e = make();
    e.complete();
    expect(make({ state: e.serialize() }).done).toBe(true);
    const bad = make({ state: { answered: [25] } as never });
    expect(bad.done).toBe(false);
    bad.restore({ done: "yes" } as never);
    expect(bad.done).toBe(false);
  });
});
