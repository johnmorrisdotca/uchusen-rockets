// The page of launching by hand: it is flown with real keys and with thumbs, from the pad to orbit or to a loss; all of its choices and the picture are on one screen; and nothing is drawn before the start, in a pause or after the end.
import { type Page, expect as plainExpect } from "@playwright/test";
import type { UchusenLaunch } from "../src/launch/element.ts";
import { test } from "./base.ts";

// drawn in software, the flight can take many seconds to come
const expect = plainExpect.configure({ timeout: 60_000 });
const URL = "/uchusen-rockets/launch.html";
const launch = (page: Page) => page.locator('[data-testid="launch"]');
const read = <T>(page: Page, what: (node: UchusenLaunch) => T): Promise<T> => launch(page).evaluate(what as never) as Promise<T>;
const part = (page: Page, css: string) => launch(page).locator(css);
const button = (page: Page, id: string) => page.locator(`[data-testid="${id}"]`);
const steps = (page: Page) => read(page, (node) => (node as unknown as { fly: { n: number } }).fly.n);

/** Takes WebGL away before the page asks for it: the launch is flown on the picture of its orbit, which is quick to draw. */
const NO_WEBGL = () => {
  const getContext = HTMLCanvasElement.prototype.getContext;
  // @ts-expect-error a wrapper with the same overloads is not worth writing out
  HTMLCanvasElement.prototype.getContext = function (type: string, ...rest: unknown[]) {
    return /webgl/.test(type) ? null : getContext.call(this, type, ...(rest as []));
  };
};
const ready = (page: Page) => expect.poll(() => read(page, (node) => node.frames)).toBeGreaterThan(0);
const open = async (page: Page, query = "", flat = true) => {
  if (flat) await page.addInitScript(NO_WEBGL);
  // the page opens with the rocket: these tests are of the settings beside it
  await page.goto(`${URL}?show=settings${query.replace("?", "&")}`);
  await ready(page);
};
/** Runs the page's clock on until the launch is over, or until something is so. */
const flown = async (page: Page, done: () => Promise<boolean> = async () => false) => {
  for (let i = 0; i < 400 && (await read(page, (node) => node.score)) === null && !(await done()); i++) await page.clock.runFor(1_000);
};
/** Nothing is drawn for a second and a half, once the ground's photographs are in: each of them is drawn when it arrives. */
const quiet = (page: Page, where: string) =>
  expect
    .poll(async () => {
      const before = await read(page, (node) => node.frames);
      await page.waitForTimeout(1_500);
      return (await read(page, (node) => node.frames)) - before;
    }, { message: where, timeout: 30_000 })
    .toBe(0);

test.beforeEach(({ browserName }, info) => {
  test.skip(browserName !== "chromium" || (info.project.name === "chromium-phone" && !info.title.includes("phone")), "flown in the desk Chromium, and the phone's own tests on the phone");
});

test("with both helps it reaches orbit, says what comes next, and shows the real orbit beside the reader's", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  await page.clock.install();
  await open(page, "?speed=8&slow=off");
  await expect(part(page, ".said")).toHaveText("Press Start");
  await button(page, "go").click();
  await expect(button(page, "go")).toHaveText("Pause");
  await page.clock.runFor(500);
  await expect(part(page, ".advice")).toHaveText("Straight up. Next: lean over");
  await flown(page);
  await page.clock.runFor(2_000);
  expect(await read(page, (node) => node.score)).toBeGreaterThan(85);
  const panel = part(page, ".score");
  await expect(panel).toBeVisible();
  await expect(panel).toContainText("In orbit");
  await expect(panel.locator("tbody tr")).toHaveCount(4);
  await expect(panel).toContainText("298 km");
  await expect(panel).toContainText("Data from GCAT (J. McDowell, planet4589.org/space/gcat)");
  await expect(button(page, "go")).toHaveText("Start");
  expect(errors).toEqual([]);
});

test("by hand with the keys: over too hard it breaks, and it says why", async ({ page }) => {
  await page.clock.install();
  await open(page, "?assist=none&speed=4&slow=off");
  await button(page, "go").click();
  await flown(page, async () => (await steps(page)) > 40 * 30);
  await page.keyboard.down("ArrowRight");
  await flown(page);
  await page.keyboard.up("ArrowRight");
  await page.clock.runFor(4_000);
  await expect(part(page, ".score")).toContainText("Lost: it broke up in the air");
  await expect(part(page, ".score")).toContainText("Try leaning a little at a time");
  await page.keyboard.press("r");
  await expect(part(page, ".score")).toBeHidden();
  expect(await read(page, (node) => node.playing)).toBe(true);
});

test("the choices are the family's buttons, stay in the address, and mean the same whatever else is chosen", async ({ page }) => {
  await open(page);
  await button(page, "assist").getByText("Lean", { exact: true }).click();
  await button(page, "speed").getByText("4×", { exact: true }).click();
  await button(page, "slow").getByText("Off", { exact: true }).click();
  await button(page, "hints").getByText("Off", { exact: true }).click();
  await button(page, "camera").getByText("Ground", { exact: true }).click();
  await expect(button(page, "helps")).toContainText("You set the power");
  for (const one of ["assist=tilt", "speed=4", "slow=off", "hints=off", "camera=ground"]) await expect(page).toHaveURL(new RegExp(one));
  await page.reload();
  await ready(page);
  expect(await read(page, (node) => [node.assist, node.speed, node.slow, node.hints, node.camera].join(" "))).toBe("tilt 4 off off ground");
  await button(page, "assist").getByText("None", { exact: true }).click();
  expect(await read(page, (node) => [node.speed, node.slow, node.hints, node.camera].join(" "))).toBe("4 off off ground");
});

test("the sky and time of day survive a reload and leave the address at their defaults", async ({ page }) => {
  await open(page);
  await button(page, "sky").getByText("Clouds", { exact: true }).click();
  await button(page, "time").getByText("Night", { exact: true }).click();
  await expect(page).toHaveURL(/sky=clouds/);
  await expect(page).toHaveURL(/time=night/);
  await page.reload();
  await ready(page);
  await expect(button(page, "sky")).toHaveJSProperty("value", "clouds");
  await expect(button(page, "time")).toHaveJSProperty("value", "night");
  await button(page, "sky").getByText("Clear", { exact: true }).click();
  await button(page, "time").getByText("Day", { exact: true }).click();
  await expect(page).not.toHaveURL(/[?&](sky|time)=/);
  await expect(page).toHaveURL(/show=settings/);
});

/** The word over the lever is clear of its handle, with the lever at the top. */
const clear = async (page: Page, where: string) => {
  const [word, handle] = await Promise.all([".lever p", ".hold"].map(async (css) => (await part(page, css).boundingBox())!));
  // the words' own letters end where their padding begins
  const under = await part(page, ".lever p").evaluate((node) => Number.parseFloat(getComputedStyle(node).paddingBottom));
  expect(word!.y + word!.height - under, where).toBeLessThanOrEqual(handle!.y);
};

for (const [where, width, height] of [["a desk", 1440, 900], ["a small desk", 1280, 800]] as const)
  test(`the picture and every choice are on one screen of ${where}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const query of ["", "?lang=ja"]) {
      await open(page, query);
      for (const id of ["launch", "go", "assist", "speed", "slow", "hints", "camera", "helps", "goal", "guide"]) {
        const box = (await (id === "guide" ? page.locator("#guide") : button(page, id)).boundingBox())!;
        expect(box.y + box.height, `${id} ${query}`).toBeLessThanOrEqual(height);
      }
      await clear(page, `${where} ${query}`);
    }
  });

test("on a phone the picture and every choice are on one screen, and nothing covers a control", async ({ page }, info) => {
  test.skip(info.project.name !== "chromium-phone", "a phone's own test");
  await page.setViewportSize({ width: 390, height: 844 });
  for (const query of ["", "?lang=ja"]) {
    await open(page, query);
    for (const id of ["launch", "go", "again", "assist", "speed", "slow", "hints", "camera"]) {
      const box = (await button(page, id).boundingBox())!;
      expect(box.y >= 0 && box.y + box.height <= 844, `${id} ${query} ${JSON.stringify(box)}`).toBe(true);
    }
    await clear(page, `a phone ${query}`);
    const boxes = await Promise.all([".dial", ".drop", ".lever", ".round"].map(async (css) => ({ css, ...(await part(page, css).boundingBox())! })));
    for (const a of boxes) {
      if (a.css !== ".round") expect(Math.min(a.width, a.height), a.css).toBeGreaterThanOrEqual(44);
      for (const b of boxes) if (a !== b) expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y, `${a.css} and ${b.css} ${query}`).toBe(true);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("on a phone a thumb on the lever and one on the button do their work, and the page stays where it is", async ({ page }, info) => {
  test.skip(info.project.name !== "chromium-phone", "a phone's own test");
  await open(page, "?assist=none&speed=1");
  await button(page, "go").tap();
  await expect.poll(() => read(page, (node) => (node as unknown as { fly: { held: boolean } }).fly.held)).toBe(false);
  const at = await page.evaluate(() => scrollY);
  const lever = (await part(page, ".lever").boundingBox())!;
  await page.touchscreen.tap(lever.x + lever.width / 2, lever.y + lever.height / 2);
  const held = await read(page, (node) => (node as unknown as { lever: number }).lever);
  expect(held).toBeGreaterThan(0.4);
  expect(held).toBeLessThan(0.6);
  await part(page, ".drop").tap();
  await expect(part(page, ".drop")).toBeHidden();
  expect(await page.evaluate(() => scrollY)).toBe(at);
});

test("in Japanese every word is Japanese, and the guide is the Japanese one", async ({ page }) => {
  await open(page, "?lang=ja");
  await expect(part(page, ".said")).toHaveText("スタートを押してください");
  await expect(button(page, "goal")).toContainText("ファルコン9");
  await expect(page.locator("#guide")).toHaveAttribute("href", "docs/ja/guides/launch-by-hand.html");
  for (const id of ["assist", "camera", "slow", "hints", "helps"]) expect(await button(page, id).innerText(), id).not.toMatch(/[A-Za-z]{3}/);
  expect(await part(page, ".read").innerText()).not.toMatch(/[A-Za-z]{5}/);
});

test("the Flights page has a button to it, and it has one back", async ({ page }) => {
  await open(page);
  await expect(page.locator(".ld-links a").first()).toHaveAttribute("href", "replay.html?flight=falcon-9-starlink-2019");
  await page.goto("/uchusen-rockets/replay.html");
  await expect(button(page, "launch-by-hand")).toHaveAttribute("href", "launch.html");
});

test("in 3D nothing is drawn before the start or in a pause, and the view can be turned and put back", async ({ page }) => {
  await open(page, "", false);
  await expect.poll(() => read(page, (node) => node.cost.calls)).toBeGreaterThan(0);
  await quiet(page, "before the start");
  await button(page, "go").click();
  const { frames } = await launch(page).evaluate((node) => ({ frames: (node as UchusenLaunch).frames }));
  await expect.poll(() => read(page, (node) => node.frames)).toBeGreaterThan(frames + 5);
  await page.keyboard.press("p");
  await quiet(page, "in a pause");
  await expect(part(page, ".centre")).toBeHidden();
  const box = (await part(page, ".view").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  await part(page, ".centre").click();
  await expect(part(page, ".centre")).toBeHidden();
});
