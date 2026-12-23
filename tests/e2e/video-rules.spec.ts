/**
 * Section 10 of the brief: "Tests to pass".
 * Runs on an emulated Android phone (Chromium), iPhone (WebKit) and desktop.
 */
import { expect, test } from "@playwright/test";
import { E2E_ORIGIN, PAUSED, PLAYING, answerAndContinue, openTemple, setPageHidden, wait, yt } from "./helpers";
import { TEMPLES } from "../../prisma/data/temples";

test.describe("all feedback questions open together at 30 seconds and the sound stops", () => {
  test("pauses once with no sound, shows every question, then plays on", async ({ page }) => {
    await openTemple(page, "tirupati", { duration: 120 });
    expect((await yt(page)).audible).toBe(true);
    await expect(page.getByTestId("next-question")).toContainText(/Feedback questions in \d+ s/);

    await wait(page, 27_000); // the page has already run about 1 s
    await expect(page.getByTestId("question-panel")).toBeHidden();
    await wait(page, 2_500);
    const panel = page.getByTestId("question-panel");
    await expect(panel).toBeVisible();
    await expect(panel.getByTestId("feedback-question")).toHaveCount(10);
    let s = await yt(page);
    expect(s.state).toBe(PAUSED);
    expect(s.audible).toBe(false);
    expect(s.time).toBeGreaterThanOrEqual(29.95);
    expect(s.time).toBeLessThan(30.5);
    await wait(page, 5_000); // still stopped while the form is open
    expect((await yt(page)).audible).toBe(false);

    await answerAndContinue(page);
    await wait(page, 300);
    expect((await yt(page)).audible).toBe(true);
    await expect(page.getByTestId("next-question")).toContainText(/your feedback has been received/);

    // Never stops again.
    await wait(page, 60_000);
    await expect(panel).toBeHidden();
    s = await yt(page);
    expect(s.time).toBeGreaterThan(90);
    expect(s.state).toBe(PLAYING);
  });
});

test.describe("the video cannot continue without submitting", () => {
  test("no close button, Escape and Back do nothing, and other playback is stopped", async ({ page }) => {
    await openTemple(page, "srisailam");
    await wait(page, 30_000);
    const panel = page.getByTestId("question-panel");
    await expect(panel).toBeVisible();

    await expect(panel.getByRole("button", { name: /close|skip|dismiss/i })).toHaveCount(0);
    await expect(page.getByTestId("play-pause")).toBeDisabled();
    await expect(page.getByTestId("back-10")).toBeDisabled();
    await expect(page.getByTestId("progress")).toBeDisabled();

    await page.keyboard.press("Escape");
    await expect(panel).toBeVisible();

    const url = page.url();
    await page.evaluate(() => history.back());
    await wait(page, 300);
    expect(page.url()).toBe(url);
    await expect(panel).toBeVisible();

    // Started by other means (e.g. a tap inside the YouTube frame): paused again at once.
    await page.evaluate(() => (window as unknown as { __yt: { forcePlay(): void } }).__yt.forcePlay());
    await wait(page, 400);
    const s = await yt(page);
    expect(s.state).toBe(PAUSED);
    expect(s.audible).toBe(false);

    await wait(page, 20_000);
    expect((await yt(page)).time).toBeLessThan(30.5);
    await expect(panel).toBeVisible();
  });

  test("required questions must be answered; optional ones may be left empty", async ({ page }) => {
    await openTemple(page, "annavaram", { duration: 200 });
    await wait(page, 30_000);
    const panel = page.getByTestId("question-panel");
    await expect(panel.locator('[data-testid="feedback-question"][data-required="true"]')).toHaveCount(2);

    // Submitting an empty form marks the 2 required questions and keeps the video stopped.
    await panel.getByTestId("submit-answer").click();
    await expect(panel.getByTestId("missing-required")).toBeVisible();
    await expect(panel.locator('[data-invalid="true"]')).toHaveCount(2);
    await wait(page, 300);
    expect((await yt(page)).state).toBe(PAUSED);

    await answerAndContinue(page, "required");
    await wait(page, 300);
    expect((await yt(page)).state).toBe(PLAYING);
  });
});

test.describe("jumping ahead cannot skip the feedback", () => {
  test("seeking past 30 s returns to it; going back does not ask again", async ({ page }) => {
    await openTemple(page, "kanaka-durga", { duration: 120 });
    await wait(page, 5_000);

    const slider = page.getByTestId("progress");
    await slider.focus();
    await page.keyboard.press("End"); // jump to the end of the video
    await expect(page.getByTestId("question-panel")).toBeVisible();
    let s = await yt(page);
    expect(s.time).toBeCloseTo(30, 0);
    expect(s.audible).toBe(false);
    await answerAndContinue(page, "required");

    await page.getByTestId("back-10").click();
    await page.getByTestId("back-10").click(); // now about 10 s
    await wait(page, 30_000);
    await expect(page.getByTestId("question-panel")).toBeHidden();
    s = await yt(page);
    expect(s.time).toBeGreaterThan(30);
    expect(s.state).toBe(PLAYING);
  });

  test("progress is kept after a reload", async ({ page }) => {
    await openTemple(page, "kanipakam");
    await wait(page, 30_000);
    await answerAndContinue(page, "required");
    await wait(page, 3_000);
    await page.reload();
    await expect(page.getByTestId("yt-iframe")).toBeAttached();
    await wait(page, 1_000);
    const s = await yt(page);
    expect(s.time).toBeGreaterThan(30); // resumed near where it was
    await expect(page.getByTestId("question-panel")).toBeHidden(); // not asked again
  });
});

test.describe("changing app or locking the phone stops the sound", () => {
  test("visibilitychange pauses, and it stays paused until Play", async ({ page }) => {
    await openTemple(page, "srikalahasti");
    await wait(page, 5_000);
    expect((await yt(page)).audible).toBe(true);

    await setPageHidden(page, true);
    await wait(page, 300);
    let s = await yt(page);
    expect(s.state).toBe(PAUSED);
    expect(s.audible).toBe(false);

    // If the player reports "playing" while hidden, it is paused.
    await page.evaluate(() => (window as unknown as { __yt: { forcePlay(): void } }).__yt.forcePlay());
    await wait(page, 400);
    expect((await yt(page)).audible).toBe(false);

    await setPageHidden(page, false);
    await wait(page, 5_000);
    s = await yt(page);
    expect(s.state).toBe(PAUSED);
    await expect(page.getByTestId("play-pause")).toHaveAttribute("data-playing", "false");

    await page.getByTestId("play-pause").click();
    await wait(page, 300);
    expect((await yt(page)).audible).toBe(true);
  });

  test("pagehide and freeze pause the video", async ({ page }) => {
    await openTemple(page, "simhachalam");
    await wait(page, 3_000);
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })));
    await wait(page, 300);
    expect((await yt(page)).audible).toBe(false);

    await page.getByTestId("play-pause").click();
    await wait(page, 300);
    expect((await yt(page)).audible).toBe(true);
    await page.evaluate(() => document.dispatchEvent(new Event("freeze")));
    await wait(page, 300);
    expect((await yt(page)).audible).toBe(false);
  });

  test("an open question is still open after returning", async ({ page }) => {
    await openTemple(page, "mahanandi");
    await wait(page, 30_000);
    await expect(page.getByTestId("question-panel")).toBeVisible();
    await setPageHidden(page, true);
    await wait(page, 1_000);
    await setPageHidden(page, false);
    await wait(page, 1_000);
    await expect(page.getByTestId("question-panel")).toBeVisible();
    expect((await yt(page)).audible).toBe(false);
  });
});

test.describe("all 10 links open the correct temple and video", () => {
  for (const temple of TEMPLES) {
    test(`/t/${temple.slug}`, async ({ page }) => {
      await openTemple(page, temple.slug);
      await expect(page.getByTestId("temple-name-en")).toHaveText(temple.nameEn);
      await expect(page.getByTestId("temple-name-te")).toHaveText(temple.nameTe);
      await expect(page.getByTestId("about-lines").locator("li")).toHaveCount(10);
      const iframe = page.getByTestId("yt-iframe");
      await expect(iframe).toHaveAttribute("data-video-id", temple.videoId);
      const src = (await iframe.getAttribute("src")) ?? "";
      expect(src).toContain(`/embed/${temple.videoId}?`);
      for (const p of ["controls=0", "disablekb=1", "fs=0", "playsinline=1", "rel=0", "enablejsapi=1"]) expect(src).toContain(p);
      expect((await yt(page)).videoId).toBe(temple.videoId);
      // No picture-in-picture
      expect(await iframe.getAttribute("allow")).toContain("picture-in-picture 'none'");
    });
  }

  test("an unknown link shows the list of all temples", async ({ page }) => {
    await page.goto("/t/no-such-temple");
    await expect(page.getByTestId("unknown-temple")).toBeVisible();
    for (const t of TEMPLES) await expect(page.locator(`a[href="/t/${t.slug}"]`)).toHaveCount(1);
  });
});

test.describe("the question is a centred pop-up and the video is hidden, never covered", () => {
  for (const orientation of ["as configured", "rotated"] as const) {
    test(`layout: ${orientation}`, async ({ page }) => {
      const vp = page.viewportSize()!;
      if (orientation === "rotated") await page.setViewportSize({ width: vp.height, height: vp.width });
      await openTemple(page, "dwaraka-tirumala");
      const iframe = page.getByTestId("yt-iframe");
      await expect(iframe).toBeVisible();

      // The player fills its 16:9 box.
      const box = (await page.getByTestId("player-box").boundingBox())!;
      const fr = (await iframe.boundingBox())!;
      expect(Math.abs(fr.width - box.width)).toBeLessThanOrEqual(1);
      expect(Math.abs(fr.height - box.height)).toBeLessThanOrEqual(1);
      expect(Math.abs(box.width / box.height - 16 / 9)).toBeLessThan(0.02);

      await wait(page, 30_000);
      const panel = page.getByTestId("question-panel");
      await expect(panel).toBeVisible();
      await expect(iframe).toBeHidden(); // hidden (visibility), not covered

      const now = page.viewportSize()!;
      const b = (await panel.boundingBox())!;
      expect(Math.abs(b.x + b.width / 2 - now.width / 2)).toBeLessThanOrEqual(2);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.y + b.height).toBeLessThanOrEqual(now.height + 1);

      await answerAndContinue(page);
      await expect(iframe).toBeVisible();
    });
  }

  test("the player resizes with the screen", async ({ page }) => {
    await openTemple(page, "tirupati");
    const vp = page.viewportSize()!;
    await page.setViewportSize({ width: Math.max(320, Math.round(vp.width * 0.7)), height: vp.height });
    await wait(page, 300);
    const box = (await page.getByTestId("player-box").boundingBox())!;
    const fr = (await page.getByTestId("yt-iframe").boundingBox())!;
    expect(Math.abs(fr.width - box.width)).toBeLessThanOrEqual(1);
    const attr = Number(await page.getByTestId("yt-iframe").getAttribute("width"));
    expect(Math.abs(attr - box.width)).toBeLessThanOrEqual(1);
  });
});

test.describe("autoplay and errors", () => {
  test("blocked autoplay shows 'Tap to play' and never plays muted", async ({ page }) => {
    await openTemple(page, "annavaram", { blockAutoplay: true });
    await wait(page, 3_000);
    await expect(page.getByTestId("tap-to-play")).toBeVisible();
    let s = await yt(page);
    expect(s.state).not.toBe(PLAYING);
    await page.getByTestId("tap-to-play").click();
    await wait(page, 300);
    s = await yt(page);
    expect(s.state).toBe(PLAYING);
    expect(s.muted).toBe(false);
  });

  test("a removed or non-embeddable video shows a friendly message and the page still works", async ({ page }) => {
    await openTemple(page, "vadapalli", { errorCode: 150 });
    await expect(page.getByTestId("video-unavailable")).toBeVisible();
    await expect(page.getByRole("link", { name: /Watch on YouTube/ })).toHaveAttribute("href", "https://www.youtube.com/watch?v=X8MN4W96u_I");
    await expect(page.getByTestId("about-lines").locator("li")).toHaveCount(10);
    await page.getByRole("button", { name: "తెలుగు" }).click();
    await expect(page.getByTestId("about-lines")).toContainText("వాడపల్లి");
  });

  test("a video too short for the 30 s stop asks for feedback at the end; answers are saved", async ({ page, request }) => {
    await openTemple(page, "tirupati", { duration: 25 });
    await wait(page, 26_000); // the video ends without stopping
    const panel = page.getByTestId("question-panel");
    await expect(panel).toBeVisible();
    await expect(panel).toContainText("Before you go");
    await answerAndContinue(page, "all");
    await expect(page.getByTestId("end-panel")).toContainText("Thank you for your feedback");
    await wait(page, 2_000); // answers are sent

    const login = await request.post("/api/admin/login", { data: { email: "admin@test.local", password: "test-password-123" }, headers: { origin: E2E_ORIGIN } });
    expect(login.ok()).toBe(true);
    const list = await (await request.get("/api/admin/temples")).json();
    const temple = list.temples.find((t: { slug: string }) => t.slug === "tirupati");
    const csv = await (await request.get(`/api/admin/reports/${temple.id}`)).text();
    expect(csv).toContain("More drinking water near the queue");

    await page.getByTestId("replay").click();
    await wait(page, 500);
    expect((await yt(page)).state).toBe(PLAYING);
    await wait(page, 10_000);
    await expect(panel).toBeHidden(); // not asked again
  });

  test("optional questions left empty are saved as skipped", async ({ page, request }) => {
    await openTemple(page, "mahanandi", { duration: 120 });
    await wait(page, 30_000);
    await answerAndContinue(page, "required");
    await wait(page, 2_000);
    await request.post("/api/admin/login", { data: { email: "admin@test.local", password: "test-password-123" }, headers: { origin: E2E_ORIGIN } });
    const list = await (await request.get("/api/admin/temples")).json();
    const temple = list.temples.find((t: { slug: string }) => t.slug === "mahanandi");
    const csv = await (await request.get(`/api/admin/reports/${temple.id}`)).text();
    expect(csv).toContain("(skipped)");
  });
});
