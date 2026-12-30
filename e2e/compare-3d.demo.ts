import { expect } from "@playwright/test";
import { covers } from "../demo/compare-layout.ts";
import { test } from "./base.ts";

const home = "/uchusen-rockets/";

test("both dimensions keep the selection, filter, search and colour", async ({ page }) => {
  await page.goto(`${home}?cmp=towers#compare`);
  const canvas = page.getByTestId("compare-canvas");
  await expect(page.getByTestId("lineup")).toHaveAttribute("data-count", "6");
  await expect(canvas).toHaveCount(0);
  await page.getByTestId("compare-colour-sky").click();
  await page.getByTestId("compare-search").fill("747");
  await page.getByTestId("compare-jet").click();
  await page.getByTestId("compare-3d").click();
  await expect(canvas).toHaveAttribute("data-items", "starship:v3,falcon-heavy:falcon-heavy,saturn-v:saturn-v,tower,liberty,jet,person");
  await expect(page.getByTestId("lineup")).toBeHidden();
  await expect(page.getByTestId("compare-view")).toHaveAttribute("data-ground", "sky");
  await expect(page).toHaveURL(/[?&]dim=3d\b/);
  await expect(page).toHaveURL(/[?&]cg=sky\b/);
  await expect(page.locator(".lineup-mark").first()).toHaveText("0 m");
  await page.locator('.lineup-label[data-item="tower"]').click();
  await expect(canvas).toHaveAttribute("data-focus", "tower");
  await page.getByTestId("compare-bar").locator('[data-b="fit"]').click();
  await expect(canvas).toHaveAttribute("data-focus", "");
  await page.getByTestId("compare-2d").click();
  await expect(page.getByTestId("compare-search")).toHaveValue("747");
  await expect(page.getByTestId("compare-filter-towers")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("lineup")).toHaveAttribute("data-count", "7");
  await expect(page.getByTestId("lineup")).toBeVisible();
  await expect(page).not.toHaveURL(/[?&]dim=/);
  await page.getByTestId("compare-colour-dark").click();
  await expect(page).toHaveURL(/[?&]cg=dark\b/);
});

test("a fleet row includes only the real craft missing from the front", async ({ page }) => {
  await page.goto(`${home}?dim=3d#compare`);
  const canvas = page.getByTestId("compare-canvas");
  await expect(canvas).toBeVisible();
  await page.getByTestId("compare-fleet-ship-01:hanabusa").click();
  await expect(canvas).toHaveAttribute("data-items", /person,fleet-ship-01:hanabusa,sls:block-1,iss:iss$/);
  await page.getByTestId("compare-real").uncheck();
  await expect(canvas).toHaveAttribute("data-items", /person,fleet-ship-01:hanabusa$/);
  await page.getByTestId("compare-clear").click();
  await expect(canvas).toHaveAttribute("data-items", "");
  await expect(page.locator(".lineup-label")).toHaveCount(0);
});

test("turn and pace survive reload and reduced motion stops the turn", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(`${home}?dim=3d#compare`);
  const canvas = page.getByTestId("compare-canvas");
  await expect(canvas).toHaveAttribute("data-turn", "off");
  await page.getByTestId("compare-motion-spin").click();
  await expect(page).toHaveURL(/[?&]turn=spin\b/);
  await page.getByTestId("compare-pace").locator("button").last().click();
  await expect(page).toHaveURL(/[?&]cp=2\b/);
  await page.getByTestId("compare-motion-row").click();
  await expect(page).toHaveURL(/[?&]turn=row\b/);
  await page.reload();
  await expect(canvas).toHaveAttribute("data-turn", "row");
  await expect(page.getByTestId("compare-pace")).toHaveJSProperty("value", 2);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByTestId("compare-motion-row")).toBeDisabled();
  await expect(canvas).toHaveAttribute("data-turn", "off");
  await expect(page).not.toHaveURL(/[?&]turn=/);
});

test("the Japanese chart fits a phone and starts still with reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${home}?lang=ja&dim=3d&turn=spin&cg=light#compare`);
  const canvas = page.getByTestId("compare-canvas");
  await expect(canvas).toHaveAttribute("data-turn", "off");
  await expect(canvas).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.lineup-label[data-item="tower"]')).toContainText("エッフェル塔");
  await expect(page.locator(".lineup-mark").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  const boxes = await page.locator(".lineup-label:visible").evaluateAll((labels) => labels.map((label) => label.getBoundingClientRect().toJSON()));
  expect(boxes.length).toBeGreaterThan(1);
  // no name lies over a model
  const outlines = JSON.parse((await canvas.getAttribute("data-outlines"))!) as [number, number][][];
  const view = (await canvas.boundingBox())!;
  for (const box of boxes) {
    const rect = { x: box.left - view.x + 1, y: box.top - view.y + 1, width: box.width - 2, height: box.height - 2 };
    for (const outline of outlines) expect(covers(rect, outline)).toBe(false);
  }
  for (const [i, a] of boxes.entries()) {
    for (const b of boxes.slice(0, i)) expect(a.left >= b.right || a.right <= b.left || a.top >= b.bottom || a.bottom <= b.top).toBe(true);
  }
});

test("without WebGL the drawing stays available", async ({ page }) => {
  await page.addInitScript(() => {
    const native = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value(this: HTMLCanvasElement, kind: string, ...args: unknown[]) {
        return kind === "webgl2" ? null : Reflect.apply(native, this, [kind, ...args]);
      },
    });
  });
  await page.goto(`${home}?dim=3d#compare`);
  await expect(page.locator("#compare-error")).toBeVisible();
  await expect(page.getByTestId("lineup")).toBeVisible();
  await expect(page.getByTestId("compare-2d")).toHaveAttribute("aria-pressed", "true");
  await expect(page).not.toHaveURL(/[?&]dim=/);
});

test("Show keeps a paused set, Back wraps, and Stop restores the selection and filter", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(`${home}?cmp=towers&show=apart#compare`);
  const lineup = page.getByTestId("lineup");
  const show = page.getByTestId("compare-show");
  const play = page.getByTestId("compare-play");
  await page.getByTestId("compare-search").fill("747");
  await page.getByTestId("compare-jet").click();
  const saved = await lineup.getAttribute("items");
  await show.click();
  await expect(play).toHaveText("Pause");
  await expect(lineup).toHaveAttribute("data-count", "2");
  await expect(page).toHaveURL(/[?&]cshow=rockets\b/);
  await play.click();
  await expect(play).toHaveText("Play");
  await page.getByTestId("compare-back").click();
  await expect(lineup).toHaveAttribute("data-count", "4");
  await expect(page).toHaveURL(/[?&]cshow=person\b/);
  await play.click();
  await lineup.locator('[data-compare="jet"]').dispatchEvent("click");
  await expect(play).toHaveText("Play");
  await play.click();
  await page.getByTestId("compare-person").click();
  await expect(play).toHaveText("Play");
  await expect(lineup).toHaveAttribute("data-count", "3");
  await expect(page.getByTestId("compare-caption")).toHaveText("Your selection");
  await show.click();
  await expect(lineup).toHaveAttribute("items", saved!);
  await expect(page.getByTestId("compare-filter-towers")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("compare-search")).toHaveValue("747");
  await expect(page).toHaveURL(/[?&]show=apart\b/);
  await expect(play).toBeHidden();
});

test("the show and cloud drift rest in a hidden tab and out of sight", async ({ page }) => {
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(`${home}?clouds=on#compare`);
  const sky = page.getByTestId("lineup").locator("g[data-clouds]");
  const caption = page.getByTestId("compare-caption");
  await page.getByTestId("compare-show").click();
  await expect(sky).toHaveCSS("animation-play-state", "running");
  await page.clock.fastForward(6500);
  await expect(caption).toHaveText("Tallest towers");
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(sky).toHaveCSS("animation-play-state", "paused");
  await page.clock.fastForward(7000);
  await expect(caption).toHaveText("Tallest towers");
  await page.evaluate(() => {
    Reflect.deleteProperty(document, "hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    document.getElementById("compare-page")!.hidden = true;
  });
  await expect(page.getByTestId("lineup")).not.toHaveAttribute("data-awake", "");
  await page.clock.fastForward(7000);
  await expect(caption).toHaveText("Tallest towers");
  await page.evaluate(() => { document.getElementById("compare-page")!.hidden = false; });
  await expect(sky).toHaveCSS("animation-play-state", "running");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(sky).toHaveCSS("animation-name", "none");
  await expect(page.getByTestId("compare-play")).toBeDisabled();
  await page.clock.fastForward(7000);
  await expect(caption).toHaveText("Tallest towers");
});

test("a shared show stays still on a phone and keeps clouds across dimensions and colours", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${home}?lang=ja&cshow=towers#compare`);
  const clouds = page.getByTestId("compare-clouds");
  const lineup = page.getByTestId("lineup");
  const canvas = page.getByTestId("compare-canvas");
  await expect(page.getByTestId("compare-caption")).toHaveText("いちばん高いタワー");
  await expect(page.getByTestId("compare-play")).toBeDisabled();
  await expect(lineup.locator('g[data-compare="landmark:burj-khalifa"]')).toBeAttached();
  await expect(clouds).toHaveAttribute("aria-pressed", "false");
  await clouds.click();
  await expect(lineup.locator("g[data-clouds]")).toHaveCSS("animation-name", "none");
  await expect(page).toHaveURL(/[?&]clouds=on\b/);
  await page.getByTestId("compare-3d").click();
  // the first 3D drawing takes a while in software
  await expect(canvas).toHaveAttribute("data-clouds", /^[1-7]$/, { timeout: 30_000 });
  await page.reload();
  await expect(canvas).toHaveAttribute("data-items", /^landmark:burj-khalifa,.*person$/, { timeout: 60_000 });
  await expect(clouds).toHaveAttribute("aria-pressed", "true");
  for (const ground of ["light", "sky", "grey", "dark"]) {
    await page.getByTestId(`compare-colour-${ground}`).click();
    await expect(page.getByTestId("compare-view")).toHaveAttribute("data-ground", ground);
    await expect(page.locator(".lineup-mark").first()).toBeVisible();
  }
  await page.getByTestId("compare-back").click();
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-clouds", "3", { timeout: 30_000 });
  await expect(page.getByTestId("compare-caption")).toHaveText("スターシップとサターンV");
  await page.getByTestId("compare-next").click();
  await expect(page).toHaveURL(/[?&]cshow=towers\b/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  await clouds.click();
  // it draws only while it is in sight
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-clouds", "0", { timeout: 30_000 });
  await expect(page).not.toHaveURL(/[?&]clouds=/);
});

test("picking a 3D model pauses the show and Next fits the new row", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(`${home}?dim=3d&cshow=rockets#compare`);
  const canvas = page.getByTestId("compare-canvas");
  await expect(page.getByTestId("compare-play")).toHaveText("Pause");
  await expect(canvas).toHaveAttribute("data-turn", "sweep");
  await page.locator('.lineup-label[data-item="starship:v3"]').click();
  await expect(canvas).toHaveAttribute("data-focus", "starship:v3");
  await expect(page.getByTestId("compare-play")).toHaveText("Play");
  await expect(canvas).toHaveAttribute("data-turn", "off");
  await page.getByTestId("compare-next").click();
  await expect(canvas).toHaveAttribute("data-focus", "");
  await page.getByTestId("compare-next").click();
  await expect(canvas).toHaveAttribute("data-items", /^(fleet-[^,]+,){7}fleet-[^,]+$/);
});

test("clouds bring the sky with them until a colour is chosen", async ({ page }) => {
  await page.goto(`${home}#compare`);
  const view = page.getByTestId("compare-view");
  await expect(view).toHaveAttribute("data-ground", "dark");
  await page.getByTestId("compare-clouds").click();
  await expect(view).toHaveAttribute("data-ground", "sky");
  await page.getByTestId("compare-colour-grey").click();
  await page.getByTestId("compare-clouds").click();
  await expect(view).toHaveAttribute("data-ground", "grey");
  await expect(page.getByTestId("compare-show")).toHaveText("Slide show");
});

test("the ships' comparison starts dark and clear with every name, and the next one gives the choices back", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${home}?dim=3d&cshow=fleet&clouds=on&cg=light#compare`);
  const canvas = page.getByTestId("compare-canvas");
  const view = page.getByTestId("compare-view");
  const clouds = page.getByTestId("compare-clouds");
  await expect(canvas).toHaveAttribute("data-items", /^(fleet-[^,]+,){7}fleet-[^,]+$/, { timeout: 60_000 });
  await expect(view).toHaveAttribute("data-ground", "dark");
  await expect(clouds).toHaveAttribute("aria-pressed", "false");
  await expect(canvas).toHaveAttribute("data-horizon", "");
  await expect(page.locator(".lineup-label:visible")).toHaveCount(8);
  await clouds.click();
  await expect(view).toHaveAttribute("data-ground", "sky");
  await page.getByTestId("compare-next").click();
  await expect(view).toHaveAttribute("data-ground", "light");
  await expect(clouds).toHaveAttribute("aria-pressed", "true");
  await expect(canvas).toHaveAttribute("data-horizon", /^\d+$/);
  await expect(page).toHaveURL(/[?&]cg=light\b/);
});
