// The page of a mission by hand: it is flown with real keys and with thumbs, from the pad or from stage separation to its end; all of its choices and the picture are on one screen; and nothing is drawn before the start, in a pause or after the end.
import { type Page, expect as plainExpect } from "@playwright/test";
import type { UchusenMission } from "../src/mission/element.ts";
import type { Flight } from "../src/mission/flight.ts";
import { test } from "./base.ts";

// drawn in software, the flight can take many seconds to come
const expect = plainExpect.configure({ timeout: 60_000 });
const URL = "/uchusen-rockets/mission.html";
const mission = (page: Page) => page.locator('[data-testid="mission"]');
const read = <T>(page: Page, what: (node: UchusenMission) => T): Promise<T> => mission(page).evaluate(what as never) as Promise<T>;
const part = (page: Page, css: string) => mission(page).locator(css);
const button = (page: Page, id: string) => page.locator(`[data-testid="${id}"]`);

/** Without WebGL it is quick: the numbers, the stick and the words are the same. */
const open = async (page: Page, query = "", flat = true) => {
  if (flat)
    await page.addInitScript(() => {
      const real = HTMLCanvasElement.prototype.getContext;
      Object.assign(HTMLCanvasElement.prototype, { getContext(this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return kind.includes("webgl") ? null : (real as (...all: unknown[]) => unknown).call(this, kind, ...rest); } });
    });
  await page.goto(URL + query);
  await expect.poll(() => read(page, (node) => node.frames)).toBeGreaterThan(0);
};
const flown = async (page: Page, done: () => Promise<boolean> = async () => false) => {
  for (let i = 0; i < 500 && (await read(page, (node) => node.score)) === null && !(await done()); i++) await page.clock.runFor(1_000);
};
const turned = (page: Page) => read(page, (node) => Boolean((node as unknown as { flight: Flight }).flight.home?.fall.turns));
const parted = (page: Page) => read(page, (node) => (node as unknown as { flight: Flight }).flight.home !== null);

test.beforeEach(({ browserName }, info) => {
  test.skip(browserName !== "chromium" || (info.project.name === "chromium-phone" && !info.title.includes("phone")), "flown in the desk Chromium, and the phone's own tests on the phone");
});

test("the return flight waits for the reader to drop the first stage and can start again", async ({ page }) => {
  await page.clock.install();
  await page.goto(URL);
  await button(page, "return").click();
  await expect(button(page, "rt-go")).toBeEnabled();
  await expect(page.locator("#rt-craft svg")).toBeVisible();
  await button(page, "rt-go").click();
  await page.clock.runFor(2_000);
  await button(page, "rt-go").click();
  const clock = page.locator("#rt-clock");
  const seconds = async () => (await clock.innerText()).split(":").reduce((total, part) => 60 * total + Number(part), 0);
  const paused = await clock.innerText();
  expect(paused).not.toBe("0:00");
  await page.clock.runFor(1_000);
  await expect(clock).toHaveText(paused);
  await button(page, "rt-go").click();
  await page.clock.runFor(24_000);
  await expect(button(page, "rt-act")).toHaveText("Drop stage");
  await expect(button(page, "rt-go")).toBeDisabled();
  const droppedAt = await seconds();
  await button(page, "rt-act").click();
  await page.clock.runFor(1_000);
  await expect(button(page, "rt-act")).toBeHidden();
  await expect(button(page, "rt-go")).toBeEnabled();
  await expect(button(page, "rt-go")).toHaveText("Pause");
  expect(await seconds()).toBeGreaterThan(droppedAt);
  await button(page, "rt-again").click();
  await expect(clock).toHaveText("0:00");
  await page.goto(`${URL}?flight=return&lang=ja`);
  await expect(button(page, "rt-go")).toHaveText("スタート");
  await expect(button(page, "rt-hint")).toContainText("着水");
});

test("from the pad: the stages part, X swaps them, the computer lands the first, and the result is for both", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.clock.install();
  await open(page, "?speed=8&slow=off");
  await expect(part(page, ".dial")).toBeVisible();
  await expect(part(page, ".round")).toBeVisible();
  await button(page, "go").click();
  await flown(page, () => parted(page));
  await page.clock.runFor(200);
  await expect(part(page, ".stick")).toBeVisible();
  await page.keyboard.press("x");
  await page.clock.runFor(200);
  await expect(part(page, ".dial")).toBeVisible();
  await expect(button(page, "craft").getByRole("radio", { name: "Second" })).toBeChecked();
  await flown(page);
  await page.clock.runFor(5_000);
  await expect(part(page, ".score")).toContainText("Landed, and in orbit");
  await expect(part(page, ".score")).toContainText("/ 50");
  expect(errors).toEqual([]);
});

test("a stage that nobody steers turns, burns and misses its ship, and the page says so", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.clock.install();
  await open(page, "?start=separation&speed=8&slow=off");
  await expect(part(page, ".said")).toHaveText("Press Start");
  await button(page, "go").click();
  await expect(button(page, "go")).toHaveText("Pause");
  await page.clock.runFor(1_000);
  await expect(part(page, ".advice")).toHaveText("Turning around. Next: the entry burn");
  await flown(page);
  await page.clock.runFor(5_000);
  await expect(part(page, ".score")).toContainText("Lost: it missed");
  await expect(button(page, "go")).toHaveText("Start");
  expect(errors).toEqual([]);
});

test("by hand with the keys: T turns it round, and without the entry burn it is lost in the air", async ({ page }) => {
  await page.clock.install();
  await open(page, "?start=separation&assist=none&speed=8&slow=off");
  await button(page, "go").click();
  await page.clock.runFor(1_000);
  expect(await turned(page)).toBe(false);
  await page.keyboard.press("t");
  await page.clock.runFor(500);
  expect(await turned(page)).toBe(true);
  await flown(page);
  await page.clock.runFor(5_000);
  await expect(part(page, ".score")).toContainText("There was no entry burn");
  await page.keyboard.press("r");
  await expect(part(page, ".score")).toBeHidden();
  expect(await read(page, (node) => node.playing)).toBe(true);
});

test("the choices are the family's buttons, stay in the address, and speak the reader's language", async ({ page }) => {
  await open(page);
  await button(page, "assist").getByText("Lean", { exact: true }).click();
  await button(page, "speed").getByText("8×", { exact: true }).click();
  await button(page, "hints").getByText("Off", { exact: true }).click();
  await expect(page.locator("#helps")).toHaveText("The computer leans the rocket as the flight needs. You set the power, drop the first stage, turn it around and steer it home.");
  for (const one of ["assist=upright", "speed=8", "hints=off"]) await expect(page).toHaveURL(new RegExp(one));
  await page.reload();
  await expect.poll(() => read(page, (node) => [node.assist, node.speed, node.slow, node.hints].join(" "))).toBe("upright 8 on off");
  await button(page, "start").getByText("Separation", { exact: true }).click();
  await expect(button(page, "craft")).toBeHidden();
  await button(page, "start").getByText("Pad", { exact: true }).click();
  await button(page, "craft").getByText("Second", { exact: true }).click();
  expect(await read(page, (node) => [node.start, node.craft].join(" "))).toBe("pad second");
  await page.goto(`${URL}?lang=ja`);
  await expect(page.locator(".ld-side h1")).toHaveText("ミッション全体に挑戦する");
  await expect(page.locator("#guide")).toHaveAttribute("href", "docs/ja/guides/fly-a-mission.html");
});

test("on a phone the picture, its controls and every choice are on the first screen, and thumbs fly it", async ({ page }, info) => {
  test.skip(info.project.name !== "chromium-phone", "a phone's own test");
  await open(page, "", false);
  await expect.poll(() => read(page, (node) => node.cost.calls)).toBeGreaterThan(0);
  for (const id of ["go", "again", "start", "craft", "assist", "speed", "slow", "hints"]) await expect(button(page, id)).toBeInViewport();
  const apart = async (...names: string[]) => {
    const boxes = await Promise.all(names.map((css) => part(page, css).boundingBox()));
    for (const [i, one] of boxes.entries())
      for (const other of boxes.slice(i + 1)) expect(one!.x + one!.width <= other!.x || other!.x + other!.width <= one!.x || one!.y + one!.height <= other!.y || other!.y + other!.height <= one!.y, `two of ${names} lie over each other`).toBe(true);
  };
  await apart(".dial", ".lever", ".drop", ".round");
  await button(page, "start").getByText("Separation", { exact: true }).click();
  await apart(".stick", ".lever", ".flip", ".other");
  await button(page, "assist").getByText("None", { exact: true }).click();
  await button(page, "go").tap();
  await part(page, ".flip").tap();
  await expect.poll(() => turned(page)).toBe(true);
  await button(page, "go").tap();
  expect(await read(page, (node) => node.playing)).toBe(false);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("nothing is drawn before the start or in a pause", async ({ page }) => {
  await open(page);
  const quiet = async (where: string) => {
    await page.waitForTimeout(500);
    const before = await read(page, (node) => node.frames);
    await page.waitForTimeout(1_000);
    expect(await read(page, (node) => node.frames), where).toBe(before);
  };
  await quiet("before the start");
  await button(page, "go").click();
  await page.waitForTimeout(300);
  await button(page, "go").click();
  await quiet("in a pause");
});
