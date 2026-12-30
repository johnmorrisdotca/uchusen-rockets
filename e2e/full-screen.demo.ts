// Full screen, on demand: every page keeps the family's 1,100 px column, the floating button gives the page's own part the whole window, and the button or Escape goes back. A phone has no button.
import { expect, type Page } from "@playwright/test";
import { test } from "./base.ts";
import { foldPicker } from "./picker.ts";

const BASE = "/uchusen-rockets/";
const COLUMN = 1100;

type Shape = { page: string; view: string; panel?: string };
const SHAPES: readonly Shape[] = [
  { page: "index.html", view: "#main-view .view-space", panel: "#main-view > .panel" },
  { page: "builder.html", view: ".stage-box .view-space", panel: ".stage-row > .panel" },
  { page: "embed-page.html", view: ".stage-box .view-space", panel: ".stage-row > .panel" },
  { page: "fleet-db.html", view: ".stage-box .view-space", panel: ".stage-row > .panel" },
  { page: "compare.html", view: ".cw-stage .view-space" },
  { page: "journey.html", view: ".jr-stage", panel: ".jr-side" },
  { page: "yard.html", view: ".yard-stage", panel: ".yard-side" },
  { page: "land.html", view: ".ld-stage", panel: ".ld-side" },
  { page: "replay.html", view: ".rp-stage", panel: ".rp-side" },
  { page: "poster.html", view: ".poster-frame" },
];

const box = (page: Page, selector: string) => page.locator(selector).first().evaluate((node) => {
  const r = node.getBoundingClientRect();
  return { left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
});
const isFull = (page: Page) => page.evaluate(() => document.documentElement.hasAttribute("data-full"));
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

for (const shape of SHAPES) {
  test(`${shape.page}: Full screen gives the picture more room, and the button goes back`, async ({ page }) => {
    test.skip(test.info().project.name !== "chromium-desk", "A desk; the phone has its own test");
    await page.goto(`${BASE}${shape.page}`);
    await foldPicker(page);
    const button = page.getByTestId("full-switch");
    await expect(button).toBeVisible();
    const column = await page.locator("main").evaluate((node) => { const css = getComputedStyle(node); return node.clientWidth - Number.parseFloat(css.paddingLeft) - Number.parseFloat(css.paddingRight); });
    expect(column, "Normal: the family's column").toBeLessThanOrEqual(COLUMN + 1);
    const before = await box(page, shape.view);

    await button.click();
    await expect.poll(() => isFull(page)).toBe(true);
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect.poll(async () => { const now = await box(page, shape.view); return now.width * now.height; }).toBeGreaterThan(before.width * before.height);
    const view = await box(page, shape.view);
    const window = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
    expect(view.left, "the picture starts at the window's edge").toBeLessThanOrEqual(24);
    if (shape.panel) {
      const panel = await box(page, shape.panel);
      expect(panel.left, "the choices are beside the picture").toBeGreaterThanOrEqual(view.right - 1);
      expect(panel.right, "the choices end at the window's edge").toBeGreaterThanOrEqual(window.width - 40);
      expect(panel.bottom, "the choices scroll by themselves").toBeLessThanOrEqual(window.height + 1);
    }
    expect(await sideways(page)).toBeLessThanOrEqual(1);

    await button.click();
    await expect.poll(() => isFull(page)).toBe(false);
    await expect.poll(async () => Math.round((await box(page, shape.view)).width)).toBe(Math.round(before.width));
  });
}

test("Escape leaves Full screen, and the front page's button belongs to its first tab", async ({ page }) => {
  test.skip(test.info().project.name !== "chromium-desk", "A desk");
  await page.goto(`${BASE}index.html?picker=off`);
  const button = page.getByTestId("full-switch");
  await button.click();
  await expect.poll(() => isFull(page)).toBe(true);
  await page.keyboard.press("Escape");
  await expect.poll(() => isFull(page)).toBe(false);
  await page.locator("#tab-explore").click();
  await expect(button).toBeHidden();
  // the Compare tab has a picture of its own, and the button with it
  await page.locator("#tab-compare").click();
  const chartWidth = async () => (await page.locator("#compare-view").boundingBox())!.width;
  const before = await chartWidth();
  await button.click();
  await expect.poll(() => isFull(page)).toBe(true);
  await expect.poll(chartWidth).toBeGreaterThan(before);
  await expect(page.locator("#compare-search")).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect.poll(() => isFull(page)).toBe(false);
});

test("a phone has no Full screen button, and no page scrolls sideways", async ({ page }) => {
  test.skip(test.info().project.name.endsWith("desk"), "A phone");
  for (const shape of SHAPES) {
    await page.goto(`${BASE}${shape.page}?picker=off`);
    await expect(page.getByTestId("full-switch")).toBeHidden();
    expect(await sideways(page), `${shape.page}: no sideways scroll`).toBeLessThanOrEqual(1);
  }
});
