import fs from "node:fs";
import path from "node:path";
import { expect, type Locator, type Page } from "@playwright/test";

const FAKE_YT = fs.readFileSync(path.join(__dirname, "fake-youtube.js"), "utf8");

export interface FakeYTConfig {
  duration?: number;
  blockAutoplay?: boolean;
  errorCode?: number;
}

export interface YTSnapshot {
  state: number;
  time: number;
  audible: boolean;
  muted: boolean;
  videoId: string;
}

export const PLAYING = 1;
export const PAUSED = 2;

/** Replace YouTube with the fake API. Nothing is fetched from YouTube during tests. */
export async function useFakeYouTube(page: Page, cfg: FakeYTConfig = {}) {
  await page.addInitScript((c) => {
    (window as unknown as { __FAKE_YT: FakeYTConfig }).__FAKE_YT = c;
  }, cfg);
  // Later routes win in Playwright, so the catch-all block is registered first.
  await page.route(/(youtube\.com|ytimg\.com|googlevideo\.com)/, (r) => r.abort());
  await page.route("https://www.youtube.com/embed/**", (r) =>
    r.fulfill({ contentType: "text/html", body: '<!doctype html><body style="margin:0;background:#222"></body>' }),
  );
  await page.route("https://www.youtube.com/iframe_api", (r) => r.fulfill({ contentType: "text/javascript", body: FAKE_YT }));
}

/** Open a temple page with a controllable clock and the fake player. */
export async function openTemple(page: Page, slug: string, cfg: FakeYTConfig = {}) {
  await page.clock.install({ time: new Date("2026-01-01T06:00:00Z") });
  await useFakeYouTube(page, cfg);
  await page.goto(`/t/${slug}`);
  await expect(page.getByTestId("yt-iframe")).toBeAttached();
  await page.clock.runFor(1000); // API loads, player becomes ready, autoplay starts
}

export async function yt(page: Page): Promise<YTSnapshot> {
  return page.evaluate(() => {
    const p = (window as unknown as { __yt: { state: number; getCurrentTime(): number; audible: boolean; muted: boolean; videoId: string } }).__yt;
    return { state: p.state, time: p.getCurrentTime(), audible: p.audible, muted: p.muted, videoId: p.videoId };
  });
}

/** Advance the page clock; the 200 ms polling loop runs during this time. */
export async function wait(page: Page, ms: number) {
  await page.clock.runFor(ms);
}

/** Answer one question of the feedback form the way a visitor would, by its answer type. */
async function answerOne(q: Locator) {
  const type = await q.getAttribute("data-question-type");
  if (type === "SINGLE" || type === "MULTI") await q.getByTestId("answer-option").first().click();
  else if (type === "STARS" || type === "SMILEYS") await q.getByTestId("answer-rating").nth(3).click();
  else await q.getByTestId("answer-text").fill("More drinking water near the queue");
}

/**
 * Fill in the feedback form and submit it.
 * `all`: answer every question; otherwise only the required ones (the rest are left empty).
 */
export async function answerAndContinue(page: Page, mode: "all" | "required" = "all") {
  const panel = page.getByTestId("question-panel");
  await expect(panel).toBeVisible();
  const qs = panel.getByTestId("feedback-question");
  const n = await qs.count();
  for (let i = 0; i < n; i++) {
    const q = qs.nth(i);
    if (mode === "all" || (await q.getAttribute("data-required")) === "true") await answerOne(q);
  }
  await panel.getByTestId("submit-answer").click();
  await expect(panel).toBeHidden();
}

export const E2E_ORIGIN = `http://localhost:${process.env.E2E_PORT || 3100}`;

/** Simulate switching app / locking the phone (the browser marks the page hidden). */
export async function setPageHidden(page: Page, hidden: boolean) {
  await page.evaluate((h) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (h ? "hidden" : "visible") });
    Object.defineProperty(document, "hidden", { configurable: true, get: () => h });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);
}
