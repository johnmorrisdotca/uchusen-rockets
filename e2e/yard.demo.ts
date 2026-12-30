// The yard page: the whole yard, a jump to each bay, day and night, the free spine leaving and coming back, and the build player for the chosen bay.
import { expect } from "@playwright/test";
import { test } from "./base.ts";
import { expectStillPicture } from "./still.ts";

// A trace is kept when a yard test fails, so a pause that did not hold says what the page did (MODULES-896).
test.use({ trace: "retain-on-failure" });

const URL = "/uchusen-rockets/yard.html";

test("the yard and its build controls fit at 1440 by 900", async ({ page }, info) => {
  test.skip(info.project.name !== "chromium-desk", "A desk");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${URL}?wide=off`);
  const stage = page.getByTestId("yard-stage");
  await expect(stage).toHaveAttribute("data-ready", "yes", { timeout: 60_000 });
  await page.getByTestId("full-switch").click();
  await expect(page.locator("html")).toHaveAttribute("data-full", "");
  await page.getByTestId("yard-dock").click();
  await page.getByTestId("yard-build").click();
  const bar = page.getByTestId("build-bar");
  await expect(bar.getByTestId("build-repeat")).toBeVisible();
  await expect(bar.getByTestId("build-start")).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  for (const control of [stage, page.getByTestId("view-bar"), bar]) {
    const box = await control.boundingBox();
    expect(box).toBeTruthy();
    expect(box!.x).toBeGreaterThanOrEqual(-1);
    expect(box!.y).toBeGreaterThanOrEqual(-1);
    expect(box!.y + box!.height).toBeLessThanOrEqual(901);
    expect(box!.x + box!.width).toBeLessThanOrEqual(1441);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1441);
});

test("the yard's picture and build player are on the first screen of a desk", async ({ page }, info) => {
  test.skip(info.project.name !== "chromium-desk", "A desk");
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const lang of ["en", "ja"]) {
    await page.goto(`${URL}?lang=${lang}`);
    const stage = page.getByTestId("yard-stage");
    await expect(stage).toHaveAttribute("data-ready", "yes", { timeout: 60_000 });
    const first = async (name: string) => {
      await page.evaluate(() => scrollTo(0, 0));
      const boxes = [(await stage.boundingBox())!];
      if (name === "building") boxes.push((await page.getByTestId("build-bar").boundingBox())!);
      for (const box of boxes) expect(box.y >= 0 && box.y + box.height <= 900, `${name} ${lang} ${JSON.stringify(box)}`).toBe(true);
    };
    await first("yard");
    await page.getByTestId("yard-build").click();
    await expect(page.getByTestId("build-bar").getByTestId("build-repeat")).toBeVisible();
    await first("building");
  }
});

test("the yard restores its choice of clouds and hour", async ({ page }) => {
  await page.goto(URL);
  const stage = page.getByTestId("yard-stage");
  await expect(stage).toHaveAttribute("data-ready", "yes", { timeout: 60_000 });
  await page.getByTestId("yard-clouds").click();
  await page.getByTestId("yard-golden").click();
  await expect(page).toHaveURL(/sky=clouds/);
  await expect(page).toHaveURL(/time=golden/);
  await page.reload();
  await expect(stage).toHaveAttribute("data-ready", "yes", { timeout: 60_000 });
  await expect(page.getByTestId("yard-clouds")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("yard-golden")).toHaveAttribute("aria-pressed", "true");
});

test("the yard page jumps to a bay, lights the night, slides the free spine and plays that bay", async ({ page }) => {
  await page.goto(URL);
  const stage = page.getByTestId("yard-stage");
  await expect(stage).toHaveAttribute("data-ready", "yes", { timeout: 60_000 });
  await expect(page.locator("#yard-earth chikyu-earth-realistic")).toBeAttached();
  await expect(stage).toHaveAttribute("data-shot", "whole");
  await page.getByTestId("yard-lounge").click();
  await expect(stage).toHaveAttribute("data-shot", "lounge");
  await page.getByTestId("yard-visitor").click();
  await expect(stage).toHaveAttribute("data-shot", "visitor");
  await page.getByTestId("yard-night").click();
  await expect(stage).toHaveAttribute("data-sky", "night");
  await page.getByTestId("yard-day").click();
  await expect(stage).toHaveAttribute("data-sky", "day");
  await page.getByTestId("yard-loose").click();
  await expect(stage).toHaveAttribute("data-loose", "out");
  await page.getByTestId("yard-loose").click();
  await expect(stage).toHaveAttribute("data-loose", "home");
  await page.getByTestId("yard-hall").click();
  await page.getByTestId("yard-build").click();
  await expect(stage).toHaveAttribute("data-build", "on");
  await expect(stage).toHaveAttribute("data-ship", "fleet-kaminari");
  await expect(page.getByTestId("build-bar")).toBeVisible();
  const fit = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(fit).toBeLessThanOrEqual(1);
});

test("an address picks the ship and the bay, and the build starts there", async ({ page }) => {
  await page.goto(`${URL}?bay=hall&ship=miyamoto`);
  const stage = page.getByTestId("yard-stage");
  await expect(stage).toHaveAttribute("data-ready", "yes", { timeout: 60_000 });
  await expect(stage).toHaveAttribute("data-shot", "hall");
  await expect(stage).toHaveAttribute("data-ship", "miyamoto");
  await expect(stage).toHaveAttribute("data-build", "on");
  await expect(page.getByTestId("yard-ship")).toHaveValue("miyamoto");
  await expect(page.getByTestId("yard-hall")).toHaveAttribute("aria-pressed", "true");
  const address = new globalThis.URL(page.url());
  expect(address.searchParams.get("bay")).toBe("hall");
  expect(address.searchParams.get("ship")).toBe("miyamoto");
  await expect(page.getByTestId("build-now")).toContainText("Miyamoto");
  await expect(page.getByTestId("build-now")).toContainText("Hall");
  await expect(page.getByTestId("build-now")).toContainText("0 of ");
  await page.getByTestId("yard-ship").selectOption("hanabusa");
  await expect(page.getByTestId("yard-hall")).toHaveAttribute("aria-pressed", "true");
  expect(new globalThis.URL(page.url()).searchParams.get("ship")).toBe("hanabusa");
  await expect(page.getByTestId("build-now")).toContainText("Hanabusa");
});

test("choosing a ship from the lounge replaces the ship in the last bay", async ({ page }) => {
  await page.goto(URL);
  const stage = page.getByTestId("yard-stage");
  await expect(stage).toHaveAttribute("data-ready", "yes", { timeout: 60_000 });
  await page.getByTestId("yard-dock").click();
  await page.getByTestId("yard-build").click();
  await page.getByTestId("yard-lounge").click();
  await page.getByTestId("yard-ship").selectOption("miyamoto");
  await expect(stage).toHaveAttribute("data-shot", "dock");
  await expect(stage).toHaveAttribute("data-ship", "miyamoto");
  await expect(page.getByTestId("build-now")).toContainText(/Miyamoto.*Dock/);
  await expect(page.getByTestId("build-range")).toHaveValue("0");
  expect(new globalThis.URL(page.url()).searchParams.get("bay")).toBe("dock");
});

test.describe("the build keeps moving while it plays", () => {
  test.use({ reducedMotion: "no-preference" });

  test("returning to the same bay keeps the build playing until reduced motion pauses it", async ({ page }) => {
    await page.goto(URL);
    const stage = page.getByTestId("yard-stage");
    await expect(stage).toHaveAttribute("data-ready", "yes", { timeout: 60_000 });
    await page.getByTestId("yard-spine").click();
    await page.getByTestId("yard-build").click();
    const range = page.getByTestId("build-range");
    await range.fill("0.5");
    const play = page.getByTestId("build-play");
    await play.click();
    await page.getByTestId("yard-lounge").click();
    await page.getByTestId("yard-spine").click();
    await expect(stage).toHaveAttribute("data-playing", "yes");
    const frames = Number(await stage.getAttribute("data-frames"));
    await expect.poll(async () => Number(await stage.getAttribute("data-frames"))).toBeGreaterThan(frames);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(stage).toHaveAttribute("data-playing", "no");
    await expect(play).toBeDisabled();
    await expect(play).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByTestId("build-still-1")).toBeVisible();
    await expect(range).toHaveValue("0.5");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect(play).toBeEnabled();
    await expect(page.getByTestId("build-still-1")).toHaveCount(0);
    await expect(stage).toHaveAttribute("data-playing", "no");
  });

  test("frames run, a drone moves across the picture, one flight finishes in about 30 seconds, and a pause holds the drone still", async ({ page }) => {
    await page.goto(URL);
    const stage = page.getByTestId("yard-stage");
    await expect(stage).toHaveAttribute("data-ready", "yes", { timeout: 60_000 });
    await page.getByTestId("yard-spine").click();
    await page.getByTestId("yard-build").click();
    await page.getByTestId("build-play").click();
    await expect(stage).toHaveAttribute("data-playing", "yes");
    await expect.poll(async () => Number(await stage.getAttribute("data-frames"))).toBeGreaterThan(2);
    const mark = page.getByTestId("yard-drone");
    await expect(mark).toBeVisible({ timeout: 15_000 });
    const at = async () => {
      const box = await mark.boundingBox();
      expect(box).toBeTruthy();
      return { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 };
    };
    const first = await at();
    const started = Date.now();
    let far = 0;
    while (Date.now() - started < 6_000) {
      await page.waitForTimeout(350);
      const next = await at();
      far = Math.max(far, Math.hypot(next.x - first.x, next.y - first.y));
      if (far > 16) break;
    }
    expect(far).toBeGreaterThan(16);
    const built = async () => Number(((await page.getByTestId("build-now").textContent()) ?? "").match(/(\d+) of /)?.[1] ?? "0");
    const before = await built();
    await page.getByTestId("yard-watch").click();
    await expect(page.getByTestId("yard-watch")).toHaveAttribute("aria-pressed", "true");
    await expect.poll(built, { timeout: 45_000 }).toBeGreaterThan(before);
    // The bar's own state and the clicks its button gets, around the pause: a failure then says whether the click was missed (0), doubled (2) or undone after it.
    const barState = () =>
      page.locator("#build-bar").evaluate((node) => ({
        bar: (node as HTMLElement).dataset.playing ?? "",
        pressed: node.shadowRoot?.querySelector("[data-testid=build-play]")?.getAttribute("aria-pressed") ?? "",
        clicks: Number((node as HTMLElement).dataset.testClicks ?? "0"),
      }));
    await page.locator("#build-bar").evaluate((node) => {
      const host = node as HTMLElement;
      host.dataset.testClicks = "0";
      node.shadowRoot?.querySelector("[data-testid=build-play]")?.addEventListener("click", () => (host.dataset.testClicks = String(Number(host.dataset.testClicks) + 1)));
    });
    expect(await barState(), "the bar plays before the pause").toEqual({ bar: "true", pressed: "true", clicks: 0 });
    await page.getByTestId("build-play").click();
    await expect.poll(barState, { message: "after one click on Pause the bar stops" }).toEqual({ bar: "false", pressed: "false", clicks: 1 });
    await expect(stage).toHaveAttribute("data-playing", "no");
    await page.waitForTimeout(300);
    const held = Number(await stage.getAttribute("data-frames"));
    const heldAt = await page.getByTestId("yard-drone").boundingBox();
    await page.waitForTimeout(700);
    expect(Number(await stage.getAttribute("data-frames"))).toBe(held);
    const still = await page.getByTestId("yard-drone").boundingBox();
    if (heldAt && still) expect(Math.hypot(still.x - heldAt.x, still.y - heldAt.y)).toBeLessThan(2);
  });

  test("a press on Pause that is held while the bar redraws still counts as a click", async ({ page }) => {
    await page.goto(URL);
    const stage = page.getByTestId("yard-stage");
    await expect(stage).toHaveAttribute("data-ready", "yes", { timeout: 60_000 });
    await page.getByTestId("yard-spine").click();
    await page.getByTestId("yard-build").click();
    await page.getByTestId("build-play").click();
    await expect(stage).toHaveAttribute("data-playing", "yes");
    await expect.poll(async () => Number(await stage.getAttribute("data-frames"))).toBeGreaterThan(2);
    await page.locator("#build-bar").evaluate((node) => {
      const host = node as HTMLElement;
      host.dataset.testClicks = "0";
      node.shadowRoot?.querySelector("[data-testid=build-play]")?.addEventListener("click", () => (host.dataset.testClicks = String(Number(host.dataset.testClicks) + 1)));
    });
    const box = await page.getByTestId("build-play").boundingBox();
    expect(box).toBeTruthy();
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await page.mouse.down();
    // a finger rests on the button for a few tenths of a second while the playing bar redraws every tenth: the click is the press and the release on the same button, however the bar was redrawn between them
    await page.waitForTimeout(450);
    await page.mouse.up();
    await expect.poll(() => page.locator("#build-bar").evaluate((node) => ({ bar: (node as HTMLElement).dataset.playing ?? "", clicks: Number((node as HTMLElement).dataset.testClicks ?? "0") })), { message: "a press held across redraws is one click and pauses" }).toEqual({ bar: "false", clicks: 1 });
  });

  test("play builds the chosen ship from the start, and a drone is on the picture", async ({ page }) => {
    await page.goto(`${URL}?bay=hall&ship=miyamoto`);
    const stage = page.getByTestId("yard-stage");
    await expect(stage).toHaveAttribute("data-ready", "yes", { timeout: 60_000 });
    await expect(stage).toHaveAttribute("data-build", "on");
    const built = async () => Number(((await page.getByTestId("build-now").textContent()) ?? "").match(/(\d+) of /)?.[1] ?? "0");
    expect(await built()).toBe(0);
    await page.getByTestId("build-play").click();
    await expect(stage).toHaveAttribute("data-playing", "yes");
    await expect(page.getByTestId("yard-drone")).toBeVisible({ timeout: 15_000 });
    await page.getByTestId("yard-watch").click();
    await expect.poll(built, { timeout: 45_000 }).toBeGreaterThan(0);
  });
});

test.describe("the yard opens moving", () => {
  test.use({ reducedMotion: "no-preference" });

  test("the yard turns by itself: its picture changes between two frames", async ({ page }) => {
    test.skip(test.info().project.name !== "chromium-desk", "WebGL is drawn on the desk");
    await page.goto(URL);
    const stage = page.getByTestId("yard-stage");
    await expect(stage).toHaveAttribute("data-ready", "yes", { timeout: 60_000 });
    const picture = page.getByTestId("yard-view");
    const first = await picture.screenshot();
    await expect.poll(async () => !(await picture.screenshot()).equals(first), { timeout: 30_000 }).toBe(true);
  });
});

test("a reader who asked for less motion gets a still yard", async ({ page }) => {
  test.skip(test.info().project.name !== "chromium-desk", "WebGL is drawn on the desk");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(URL);
  const stage = page.getByTestId("yard-stage");
  await expect(stage).toHaveAttribute("data-ready", "yes", { timeout: 60_000 });
  const picture = page.getByTestId("yard-view");
  await expectStillPicture(page, () => picture.screenshot(), "the yard stays still");
});
