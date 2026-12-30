import { expect } from "@playwright/test";
import { test } from "./base.ts";

const home = "/uchusen-rockets/";

test("both dimensions keep the selection, filter, search and colour", async ({ page }) => {
  await page.goto(`${home}?cmp=towers#compare`);
  const canvas = page.getByTestId("compare-canvas");
  await expect(page.getByTestId("lineup")).toHaveAttribute("data-count", "6");
  await expect(canvas).toHaveCount(0);
  await page.getByTestId("compare-colour").selectOption("sky");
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
  await page.getByTestId("compare-colour").selectOption("dark");
  await expect(page).not.toHaveURL(/[?&]cg=/);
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
  const motion = page.getByTestId("compare-motion");
  const canvas = page.getByTestId("compare-canvas");
  await expect(canvas).toHaveAttribute("data-turn", "off");
  await motion.selectOption("spin");
  await expect(page).toHaveURL(/[?&]turn=spin\b/);
  await page.getByTestId("compare-pace").locator("button").last().click();
  await expect(page).toHaveURL(/[?&]cp=2\b/);
  await motion.selectOption("row");
  await expect(page).toHaveURL(/[?&]turn=row\b/);
  await page.reload();
  await expect(canvas).toHaveAttribute("data-turn", "row");
  await expect(page.getByTestId("compare-pace")).toHaveJSProperty("value", 2);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(motion).toBeDisabled();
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
