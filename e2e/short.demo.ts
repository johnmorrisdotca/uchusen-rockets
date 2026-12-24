// The page of short missions: a card chooses one, the address keeps it, it is flown to a level, what really happened stands beside it before and after, and everything needed to fly is on one screen.
import { type Page, expect as plainExpect } from "@playwright/test";
import type { UchusenShort } from "../src/short/element.ts";
import { test } from "./base.ts";

// drawn in software, the flight can take many seconds to come
const expect = plainExpect.configure({ timeout: 60_000 });
const URL = "/uchusen-rockets/short.html";
const read = <T>(page: Page, what: (node: UchusenShort) => T): Promise<T> => page.locator('[data-testid="short"]').evaluate(what as never) as Promise<T>;
const part = (page: Page, css: string) => page.locator('[data-testid="short"]').locator(css);
const button = (page: Page, id: string) => page.locator(`[data-testid="${id}"]`);
const card = (page: Page, id: string) => page.locator(`[data-mission="${id}"]`);
const ready = (page: Page) => expect.poll(() => read(page, (node) => node.flown?.frames ?? 0)).toBeGreaterThan(0);

/** Without WebGL it is quick: the numbers, the controls and the words are the same. */
const open = async (page: Page, query = "", flat = true) => {
  if (flat)
    await page.addInitScript(() => {
      const real = HTMLCanvasElement.prototype.getContext;
      Object.assign(HTMLCanvasElement.prototype, { getContext(this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return kind.includes("webgl") ? null : (real as (...all: unknown[]) => unknown).call(this, kind, ...rest); } });
    });
  await page.goto(URL + query);
  await ready(page);
};
/** Runs the page's clock on until this flight is over; a landing is steered to the centre. */
const flown = async (page: Page) => {
  for (let i = 0; i < 1_000 && (await read(page, (node) => node.playing)); i++) {
    await read(page, (node) => {
      const land = node.flown as unknown as { lands?: number[]; sides: Record<"right" | "away", [number, number]>; stick: [number, number] };
      if (!land.lands) return;
      const [x, y] = land.lands.map((off) => Math.max(-1, Math.min(1, -off / 30))) as [number, number];
      const { right, away } = land.sides;
      land.stick = [x * right[0] + y * right[1], x * away[0] + y * away[1]];
    });
    await page.clock.runFor(500);
  }
  await page.clock.runFor(5_000);
};

test.beforeEach(({ browserName }, info) => {
  test.skip(browserName !== "chromium" || ((info.project.name === "chromium-phone") !== info.title.includes("on a phone")), "flown in the desk Chromium, and the phone's own tests on the phone");
});

test("a launch from its last push reaches a level, says what was measured, and the browser keeps the best", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.clock.install();
  await open(page, "?mission=last-push&speed=8");
  await expect(button(page, "result")).toBeHidden();
  const real = (await button(page, "real").textContent()) ?? "";
  expect(real).toContain("Source: ");
  await button(page, "go").click();
  await expect(button(page, "go")).toHaveText("Pause");
  await flown(page);
  await expect(button(page, "result")).toContainText(/^(Reached|Good|Excellent) /);
  await expect(button(page, "levels").locator(".met").first()).toContainText("in orbit");
  await expect(button(page, "real")).toHaveText(real);
  await expect(card(page, "last-push")).toHaveAttribute("aria-label", /Best: (Reached|Good|Excellent)$/);
  await page.reload();
  await ready(page);
  await expect(card(page, "last-push").locator(".sm-dots")).toContainText("●");
  await expect(button(page, "result")).toBeHidden();
  expect(errors).toEqual([]);
});

test("two boosters land one after the other, and only then is there a level", async ({ page }) => {
  await page.clock.install();
  await open(page, "?mission=two-at-once");
  await button(page, "go").click();
  await flown(page);
  await expect(button(page, "go")).toHaveText("Next flight");
  await expect(button(page, "levels").locator(".met")).toHaveCount(0);
  await button(page, "go").click();
  await expect(button(page, "go")).toHaveText("Pause");
  await flown(page);
  await expect(button(page, "result")).toContainText(/^(Good|Excellent) From the centre [\d.]+ m \/ [\d.]+ m/);
});

test("a try that is lost has no level, and Start again begins it anew", async ({ page }) => {
  await page.clock.install();
  await open(page, "?mission=bullseye&assist=none");
  await button(page, "go").click();
  for (let i = 0; i < 300 && (await read(page, (node) => node.playing)); i++) await page.clock.runFor(1_000);
  await page.clock.runFor(5_000);
  await expect(button(page, "result")).toHaveText(/^Not reached/);
  await expect(button(page, "levels").locator(".met")).toHaveCount(0);
  await button(page, "again").click();
  await expect(button(page, "result")).toBeHidden();
  expect(await read(page, (node) => node.playing)).toBe(true);
});

test("a card chooses its mission, the address keeps every choice, and the page speaks the reader's language", async ({ page }) => {
  await open(page);
  await expect(page.locator(".sm-card")).toHaveCount(12);
  await expect(card(page, "jacklyn")).toHaveAttribute("aria-pressed", "true");
  await expect(button(page, "speed")).toBeHidden();
  await card(page, "eight").click();
  await expect(button(page, "name")).toContainText("Eight engines");
  await expect(card(page, "eight")).toHaveAttribute("aria-pressed", "true");
  await expect(button(page, "name")).toContainText(/about 3 min$/);
  // from the pad the clock begins at 4×, and the last push at 2×
  await expect(button(page, "speed")).toHaveJSProperty("value", "4");
  await card(page, "last-push").click();
  await expect(button(page, "speed")).toHaveJSProperty("value", "2");
  await card(page, "eight").click();
  await button(page, "assist").getByText("None", { exact: true }).click();
  await button(page, "speed").getByText("8×", { exact: true }).click();
  for (const one of ["mission=eight", "assist=none", "speed=8"]) await expect(page).toHaveURL(new RegExp(one));
  await page.reload();
  await expect.poll(() => read(page, (node) => [node.mission, node.assist, node.speed].join(" "))).toBe("eight none 8");
  await expect(button(page, "speed")).toHaveJSProperty("value", "8");
  await page.goto(`${URL}?lang=ja&mission=arms`);
  await expect(page.locator(".ld-side h1")).toHaveText("短いミッション");
  await expect(button(page, "name")).toContainText("アームの間へ");
  await expect(button(page, "watch")).toHaveAttribute("href", /replay\.html\?flight=/);
  await expect(page.locator("#guide")).toHaveAttribute("href", "docs/ja/guides/short-missions.html");
});

test("on a desk the picture, the twelve cards, the goal and what really happened are on one screen", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "?mission=eight");
  for (const id of ["short", "go", "again", "cards", "name", "goal", "levels", "real", "assist", "speed"]) await expect(button(page, id)).toBeInViewport({ ratio: 0.95 });
});

test("on a phone the picture, its controls, the buttons and the cards are on the first screen, and a thumb flies it", async ({ page }) => {
  await open(page, "", false);
  for (const id of ["short", "go", "again", "cards", "goal"]) await expect(button(page, id)).toBeInViewport({ ratio: 0.95 });
  await card(page, "last-push").tap();
  await ready(page);
  for (const css of [".dial", ".lever"]) await expect(part(page, css)).toBeInViewport({ ratio: 0.95 });
  await button(page, "go").tap();
  expect(await read(page, (node) => node.playing)).toBe(true);
  await button(page, "go").tap();
  expect(await read(page, (node) => node.playing)).toBe(false);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("on a phone Start flies it when the picture has been scrolled away, and brings the picture back", async ({ page }) => {
  await open(page);
  for (const id of ["go", "again"]) {
    await button(page, "go").evaluate((node) => window.scrollTo(0, node.getBoundingClientRect().top + scrollY));
    await expect(button(page, "short")).not.toBeInViewport();
    await button(page, id).tap();
    await expect.poll(() => read(page, (node) => node.playing)).toBe(true);
    await expect(button(page, "short")).toBeInViewport({ ratio: 0.95 });
    await button(page, "go").tap();
  }
});
