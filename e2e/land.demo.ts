// The page of the hand landing: it is flown with real keys and with two thumbs, from the start to the score; it fits one screen and never scrolls while it is flown; and nothing is drawn before the start, in a pause, in a hidden tab or after the end.
import { type Page, expect as plainExpect } from "@playwright/test";
import type { UchusenLand } from "../src/land/element.ts";
import { test } from "./base.ts";

// drawn in software, the landing can take many seconds to come
const expect = plainExpect.configure({ timeout: 60_000 });
const URL = "/uchusen-rockets/land.html";
const land = (page: Page) => page.locator('[data-testid="land"]');
const read = <T>(page: Page, what: (node: UchusenLand) => T): Promise<T> => land(page).evaluate(what as never) as Promise<T>;
const frames = (page: Page): Promise<number> => read(page, (node) => node.frames);
const part = (page: Page, css: string) => land(page).locator(css);
const button = (page: Page, id: string) => page.locator(`[data-testid="${id}"]`);

/** Takes WebGL away before the page asks for it: the landing comes on the two flat pictures, which are quick to draw. */
const NO_WEBGL = () => {
  const getContext = HTMLCanvasElement.prototype.getContext;
  // @ts-expect-error a wrapper with the same overloads is not worth writing out
  HTMLCanvasElement.prototype.getContext = function (type: string, ...rest: unknown[]) {
    return /webgl/.test(type) ? null : getContext.call(this, type, ...(rest as []));
  };
};
const ready = (page: Page) => expect.poll(() => frames(page)).toBeGreaterThan(0);
/** How far the marker is off the deck, in metres to the reader's right and away. */
const off = (page: Page): Promise<readonly [number, number]> =>
  read(page, (node) => {
    const { lands, sides } = node as unknown as { lands: [number, number]; sides: Record<"right" | "away", [number, number]> };
    return [lands[0] * sides.right[0] + lands[1] * sides.right[1], lands[0] * sides.away[0] + lands[1] * sides.away[1]] as const;
  });
/** Flies to the end with the arrow keys, and waits for the score. */
const steered = async (page: Page, seconds = 60) => {
  const held = new Set<string>();
  const hold = async (key: string, on: boolean) => {
    if (on === held.has(key)) return;
    held[on ? "add" : "delete"](key);
    await page.keyboard[on ? "down" : "up"](key);
  };
  for (let i = 0; i < seconds * 10 && (await read(page, (node) => node.score)) === null; i++) {
    const [x, y] = await off(page);
    for (const [key, on] of [["ArrowRight", x < -7], ["ArrowLeft", x > 7], ["ArrowUp", y < -7], ["ArrowDown", y > 7]] as const) await hold(key, on);
    await page.clock.runFor(100);
  }
  for (const key of held) await page.keyboard.up(key);
  await page.clock.runFor(2_000);
};
/** How far a ship still lies, radians. */
const lies = (page: Page): Promise<number> => read(page, (node) => (node as unknown as { fly: { lie: number } }).fly.lie);
const hide = (page: Page, hidden: boolean) =>
  page.evaluate((state) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden ? "hidden" : "visible");
/** Nothing is drawn for a second and a half, once the ground's photographs are in: each of them is drawn when it arrives. */
const quiet = (page: Page, where: string) =>
  expect
    .poll(async () => {
      const before = await frames(page);
      await page.waitForTimeout(1_500);
      return (await frames(page)) - before;
    }, { message: where, timeout: 30_000 })
    .toBe(0);

test.beforeEach(({ browserName }, info) => {
  test.skip(browserName !== "chromium" || (info.project.name === "chromium-phone" && !info.title.includes("phone")), "flown in the desk Chromium, and the phone's own tests on the phone");
});

test("flown with the arrow keys it lands on the deck, and the score says how each thing counted", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  await page.addInitScript(NO_WEBGL);
  await page.clock.install();
  await page.goto(URL);
  await ready(page);
  await expect(part(page, ".said")).toHaveText("Press Start");
  await button(page, "go").click();
  await expect(button(page, "go")).toHaveText("Pause");
  await steered(page);
  const score = await read(page, (node) => node.score);
  expect(score).toBeGreaterThan(60);
  const panel = part(page, ".score");
  await expect(panel).toBeVisible();
  await expect(panel).toContainText(`${score} of 100`);
  await expect(panel.locator("tbody tr")).toHaveCount(4);
  await expect(panel.locator("tbody th").first()).toHaveText("Speed at touchdown");
  await expect(button(page, "go")).toHaveText("Start");
  // the best is still there after the page is opened again
  await page.reload();
  await ready(page);
  await button(page, "again").click();
  await expect.poll(() => read(page, (node) => node.playing)).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem("uchusen-land.best"))).toBe(JSON.stringify({ "falcon-9:both": score }));
  expect(errors).toEqual([]);
});

test("after a loss it says until when it could be saved, and the button starts there again", async ({ page }) => {
  await page.addInitScript(NO_WEBGL);
  await page.clock.install();
  await page.goto(URL);
  await ready(page);
  await button(page, "go").click();
  const lose = async () => {
    for (let i = 0; i < 200 && (await read(page, (node) => node.score)) === null; i++) await page.clock.runFor(500);
    for (let i = 0; i < 40 && !(await part(page, ".back button").isVisible()); i++) await page.clock.runFor(500);
  };
  await lose();
  const panel = part(page, ".score");
  await expect(panel).toContainText("missed the deck");
  await expect(panel).toContainText(/The last moment to save it was [\d.]+ s before the end/);
  await part(page, ".back button").click();
  await expect(button(page, "go")).toHaveText("Pause");
  await expect(panel).toBeHidden();
  const { n, stage } = await read(page, (node) => ({ n: (node as unknown as { fly: { n: number } }).fly.n, stage: node.shadowRoot!.activeElement?.className ?? "" }));
  expect(n, "well after the start").toBeGreaterThan(60);
  expect(stage, "the keys go to the picture").toContain("stage");
  await lose();
  await expect(panel).toContainText("Started again from a look back");
});

test("the help is chosen with the family's buttons, starts it again and stays in the address", async ({ page }) => {
  await page.addInitScript(NO_WEBGL);
  await page.goto(URL);
  await ready(page);
  await button(page, "go").click();
  await expect.poll(() => read(page, (node) => node.playing)).toBe(true);
  await button(page, "assist").getByText("Upright", { exact: true }).click();
  await expect.poll(() => read(page, (node) => `${node.assist} ${node.playing}`)).toBe("upright false");
  await expect(button(page, "helps")).toContainText("You steer and set the power");
  await expect(page).toHaveURL(/assist=upright/);
  await page.reload();
  await ready(page);
  expect(await read(page, (node) => node.assist)).toBe("upright");
  await expect(button(page, "helps")).toContainText("You steer and set the power");
  // W gives power, and the lever says so
  await button(page, "go").click();
  await page.keyboard.down("w");
  await expect(part(page, ".lever p")).toHaveText(/Power \d\d+%/);
  await page.keyboard.up("w");
  await page.keyboard.press("p");
  await expect(button(page, "go")).toHaveText("Start");
  await expect(part(page, ".said")).toHaveText("Paused");
});

test("another landing is chosen with its button, and it has its own words, its own flight and its place in the address", async ({ page }) => {
  await page.addInitScript(NO_WEBGL);
  await page.goto(`${URL}?assist=upright`);
  await ready(page);
  await button(page, "landing").getByText("Super Heavy", { exact: true }).click();
  await expect(part(page, ".read")).toContainText("To the arms");
  await expect(button(page, "goal")).toContainText("between the arms");
  await expect(button(page, "watch")).toHaveAttribute("href", "replay.html?flight=starship-flight-5");
  await expect(page).toHaveURL(/landing=super-heavy/);
  await page.reload();
  await ready(page);
  await expect(part(page, ".read")).toContainText("To the arms");
  expect(await read(page, (node) => `${node.landing} ${node.assist}`)).toBe("super-heavy upright");
  await button(page, "go").click();
  await expect.poll(() => read(page, (node) => node.playing)).toBe(true);
  await button(page, "landing").getByText("Falcon 9", { exact: true }).click();
  await expect(part(page, ".read")).not.toContainText("To the arms");
  expect(await read(page, (node) => `${node.landing} ${node.assist} ${node.playing}`)).toBe("falcon-9 upright false");
  await expect(page).not.toHaveURL(/landing=/);
});

test("the ship to land on is chosen with its button: the stage lands on that one, and its score is kept beside the old one", async ({ page }) => {
  await page.addInitScript(NO_WEBGL);
  await page.addInitScript(() => localStorage.getItem("uchusen-land.best") ?? localStorage.setItem("uchusen-land.best", JSON.stringify({ "falcon-9:both": 88 })));
  await page.clock.install();
  await page.goto(URL);
  await ready(page);
  const ship = () => read(page, (node) => {
    const { field } = node as unknown as { field: { landing: { stands: { clear: [[number, number]] } } } | null };
    return `${node.ship} ${field?.landing.stands.clear[0][0]} ${node.playing}`;
  });
  expect(await ship()).toBe("ocisly -28.4 false");
  await button(page, "go").click();
  await button(page, "ship").getByText("A Shortfall of Gravitas", { exact: true }).click();
  await expect.poll(ship).toBe("asog -34.5 false");
  await expect(page).toHaveURL(/ship=asog/);
  await page.reload();
  await ready(page);
  expect(await ship()).toBe("asog -34.5 false");
  await button(page, "go").click();
  await steered(page);
  const score = await read(page, (node) => node.score);
  expect(score).toBeGreaterThan(60);
  await expect(part(page, ".score")).toContainText("Your best with this assist");
  expect(JSON.parse((await page.evaluate(() => localStorage.getItem("uchusen-land.best")))!)).toEqual({ "falcon-9:both": 88, "falcon-9:asog:both": score });
  // a tower has no ships, and the choice is still there afterwards
  await button(page, "landing").getByText("Super Heavy", { exact: true }).click();
  await expect(button(page, "ship")).toBeHidden();
  await button(page, "landing").getByText("Falcon 9", { exact: true }).click();
  await expect.poll(ship).toBe("asog -34.5 false");
  await button(page, "ship").getByText("Of Course I Still Love You", { exact: true }).click();
  await expect.poll(ship).toBe("ocisly -28.4 false");
  await expect(page).not.toHaveURL(/ship=/);
});

test("New Glenn has one ship, so there is no choice of ships and no flight to watch, and it lands on Jacklyn", async ({ page }) => {
  await page.addInitScript(NO_WEBGL);
  await page.clock.install();
  await page.goto(URL);
  await ready(page);
  await button(page, "landing").getByText("New Glenn", { exact: true }).click();
  await expect.poll(() => read(page, (node) => `${node.landing} ${node.ship}`)).toBe("new-glenn jacklyn");
  await expect(button(page, "ship")).toBeHidden();
  await expect(button(page, "watch")).toBeHidden();
  await expect(button(page, "goal")).toContainText("Jacklyn");
  await expect(page).toHaveURL(/landing=new-glenn/);
  await page.reload();
  await ready(page);
  expect(await read(page, (node) => `${node.landing} ${node.ship}`)).toBe("new-glenn jacklyn");
  await button(page, "go").click();
  await steered(page);
  const score = await read(page, (node) => node.score);
  expect(score).toBeGreaterThan(60);
  expect(JSON.parse((await page.evaluate(() => localStorage.getItem("uchusen-land.best")))!)).toEqual({ "new-glenn:both": score });
  await button(page, "landing").getByText("Falcon 9", { exact: true }).click();
  await expect(button(page, "ship")).toBeVisible();
  await expect(button(page, "watch")).toBeVisible();
});

test("Apollo 11 lands on the Moon: no choice of ships, its own words, and points for being near Eagle's place", async ({ page }) => {
  await page.addInitScript(NO_WEBGL);
  await page.clock.install();
  await page.goto(URL);
  await ready(page);
  await button(page, "landing").getByText("Apollo 11", { exact: true }).click();
  await expect.poll(() => read(page, (node) => `${node.landing} ${node.ship}`)).toBe("apollo-11 null");
  await expect(button(page, "ship")).toBeHidden();
  await expect(button(page, "watch")).toBeHidden();
  await expect(button(page, "goal")).toContainText("West Crater");
  await expect(page).toHaveURL(/landing=apollo-11/);
  await ready(page);
  await button(page, "go").click();
  await expect.poll(() => read(page, (node) => node.playing)).toBe(true);
  // it glides down for a minute and a half
  await steered(page, 150);
  expect(await read(page, (node) => node.score)).toBeGreaterThan(80);
});

test("from orbit the ship waits for the burn, answers the arrows and can start over", async ({ page }) => {
  await page.addInitScript(NO_WEBGL);
  await page.clock.install();
  await page.goto(`${URL}?landing=starship&start=orbit&assist=none`);
  await ready(page);
  await expect(button(page, "route")).toHaveText("Fly the last 40 seconds");
  await expect(part(page, ".advice")).toHaveText("Fire in 2 s");
  await button(page, "go").click();
  await page.clock.runFor(4_500);
  await expect(part(page, ".advice")).toHaveText("Press W or raise the lever");
  expect(await read(page, (node) => node.playing)).toBe(false);
  const still = await frames(page);
  await page.clock.runFor(1_000);
  expect(await frames(page)).toBe(still);
  await page.keyboard.press("w");
  await page.clock.runFor(500);
  await expect(part(page, ".advice")).toHaveText("Leaving orbit");
  await page.clock.runFor(26_000);
  await expect(part(page, ".stick")).toBeVisible();
  await expect(part(page, ".flip")).toBeHidden();
  const course = () => read(page, (node) => (node as unknown as { approach: { offset: [number, number] } }).approach.offset);
  const before = await course();
  await page.keyboard.down("ArrowRight");
  await page.clock.runFor(1_000);
  await page.keyboard.up("ArrowRight");
  expect(await course()).not.toEqual(before);
  await button(page, "again").click();
  await expect(part(page, ".advice")).toHaveText(/^Fire in/);
  await button(page, "landing").getByText("Super Heavy", { exact: true }).click();
  await expect(button(page, "route")).toBeHidden();
  await expect(page).not.toHaveURL(/start=orbit/);
  await expect(part(page, ".read")).toContainText("Propellant");
});

test("the assisted return reaches the flip and keeps its own score", async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(NO_WEBGL);
  await page.clock.install();
  await page.goto(`${URL}?landing=starship&start=orbit`);
  await ready(page);
  await button(page, "go").click();
  await page.clock.runFor(102_000);
  await expect(part(page, ".flip")).toBeHidden();
  await page.keyboard.down("ArrowRight");
  await page.keyboard.down("w");
  await page.clock.runFor(4_000);
  await page.keyboard.up("w");
  await page.keyboard.up("ArrowRight");
  await expect(part(page, ".flip")).toBeVisible();
  const first = await read(page, (node) => {
    const { log, sides } = node as unknown as { log: { inputs: { steer: number[]; power: number }[] }; sides: { right: number[] } };
    return { input: log.inputs[0], right: sides.right };
  });
  expect(first.input).toMatchObject({ steer: first.right, power: 0 });
  await expect(part(page, ".read")).toContainText("Propellant");
  await steered(page);
  const score = await read(page, (node) => node.score);
  expect(score).not.toBeNull();
  await expect(part(page, ".score")).toContainText(`${score} of 100`);
  expect(await page.evaluate(() => localStorage.getItem("uchusen-land.best"))).toBe(JSON.stringify({ "starship-return:both": score }));
});

test("a ship lies flat until the reader stands it up with F, and only a ship has that button", async ({ page }) => {
  await page.addInitScript(NO_WEBGL);
  await page.clock.install();
  await page.goto(`${URL}?landing=starship&assist=upright`);
  await ready(page);
  await expect(part(page, ".hint")).toContainText("F: flip");
  await button(page, "go").click();
  await page.clock.runFor(3_000);
  expect(await lies(page)).toBeGreaterThan(1.5);
  await page.keyboard.press("f");
  await page.clock.runFor(9_000);
  expect(await lies(page)).toBeLessThan(0.1);
  await expect(part(page, ".flip")).toHaveClass(/done/);
  await button(page, "landing").getByText("Super Heavy", { exact: true }).click();
  await expect(part(page, ".flip")).toBeHidden();
  await expect(part(page, ".hint")).not.toContainText("flip");
});

test("in Japanese every word is Japanese, and the guide is the Japanese one", async ({ page }) => {
  await page.addInitScript(NO_WEBGL);
  await page.goto(`${URL}?lang=ja`);
  await ready(page);
  await expect(button(page, "go")).toHaveText("スタート");
  await expect(button(page, "assist")).toContainText("両方");
  await expect(part(page, ".read")).toContainText("高さ");
  await expect(part(page, ".said")).toHaveText("スタートを押してください");
  await expect(page.locator("#guide")).toHaveAttribute("href", "docs/ja/guides/land-by-hand.html");
});

test("the Flights page has a button to it, and it has one back", async ({ page }) => {
  await page.addInitScript(NO_WEBGL);
  await page.goto("/uchusen-rockets/replay.html?t=0");
  await button(page, "by-hand").click();
  await expect(page).toHaveURL(/land\.html/);
  await ready(page);
  await page.getByRole("link", { name: "Watch the real flight" }).click();
  await expect(page).toHaveURL(/replay\.html\?.*flight=falcon-9-starlink-2019/);
});

test("in 3D nothing is drawn before the start, in a pause, in a hidden tab or after the end", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto(URL);
  await ready(page);
  await page.waitForLoadState("networkidle");
  await quiet(page, "before the start");
  const moving = async () => {
    const before = await frames(page);
    await expect.poll(() => frames(page)).toBeGreaterThan(before + 1);
  };
  await button(page, "go").click();
  await moving();
  await button(page, "go").click();
  await quiet(page, "in a pause");
  await button(page, "go").click();
  await moving();
  await hide(page, true);
  expect(await read(page, (node) => node.playing)).toBe(false);
  await quiet(page, "in a hidden tab");
  await hide(page, false);
  await button(page, "again").click();
  await moving();
  // nobody steers: it goes into the sea. The first thirty seconds pass in one frame: drawn in software, they take minutes
  await read(page, (node) => { (node as unknown as { spare: number }).spare += 30; });
  await expect.poll(() => read(page, (node) => node.score), { timeout: 120_000 }).toBe(0);
  await expect(part(page, ".score")).toContainText("missed the deck");
  await expect.poll(async () => {
    const before = await frames(page);
    await page.waitForTimeout(1_500);
    return (await frames(page)) - before;
  }).toBe(0);
  await quiet(page, "after the end");
  const { calls } = await read(page, (node) => node.cost);
  expect(calls).toBeLessThan(120);
});

for (const [name, width, height] of [["a desk", 1440, 900], ["a small desk", 1280, 720], ["a phone", 390, 844], ["a small phone", 375, 667], ["a phone on its side", 844, 390]] as const)
  test(`on ${name} the picture, the buttons and the choices fit one screen`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(NO_WEBGL);
    for (const lang of ["en", "ja"]) {
      await page.goto(`${URL}?lang=${lang}`);
      await ready(page);
      // on a small phone the header leaves the screen first
      await button(page, "assist").scrollIntoViewIfNeeded();
      await button(page, "land").scrollIntoViewIfNeeded();
      for (const id of ["land", "go", "again", "landing", "ship", "assist"]) {
        const box = (await button(page, id).boundingBox())!;
        expect(box.y, `${id}, ${lang}`).toBeGreaterThanOrEqual(0);
        // a page scrolls by whole dots, and a row may end between two
        expect(box.y + box.height, `${id}, ${lang}`).toBeLessThan(height + 0.5);
        expect(box.x + box.width, `${id}, ${lang}`).toBeLessThanOrEqual(width);
      }
      for (const id of ["go", "again"]) expect((await button(page, id).boundingBox())!.height).toBeGreaterThanOrEqual(44);
      for (const css of [".stick", ".lever"]) {
        const box = (await part(page, css).boundingBox())!;
        expect(Math.min(box.width, box.height), css).toBeGreaterThanOrEqual(44);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  });

test("on a phone two thumbs steer and give power at once, and the page does not scroll", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(NO_WEBGL);
  await page.goto(`${URL}?assist=upright`);
  await ready(page);
  await button(page, "go").click();
  const [stick, lever] = [(await part(page, ".stick").boundingBox())!, (await part(page, ".lever").boundingBox())!];
  const touch = await page.context().newCDPSession(page);
  const thumbs = (type: "touchStart" | "touchMove" | "touchEnd", points: readonly (readonly [number, number])[]) => touch.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
  const middle = [stick.x + stick.width / 2, stick.y + stick.height / 2] as const;
  const low = [lever.x + lever.width / 2, lever.y + lever.height - 6] as const;
  await thumbs("touchStart", [middle, low]);
  for (let i = 1; i <= 8; i++) await thumbs("touchMove", [[middle[0] + i * 6, middle[1] - i * 6], [low[0], low[1] - (i * lever.height) / 10]]);
  await expect.poll(() => part(page, ".knob").evaluate((node) => (node as HTMLElement).style.transform)).toMatch(/translate\(2\d\.\dpx, -2\d\.\dpx\)/);
  await expect(part(page, ".lever p")).toHaveText(/Power [5-9]\d%/);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await thumbs("touchEnd", []);
  await expect.poll(() => part(page, ".knob").evaluate((node) => (node as HTMLElement).style.transform)).toBe("translate(0px, 0px)");
  // the lever stays where the thumb left it
  await expect(part(page, ".lever p")).toHaveText(/Power [5-9]\d%/);
});

test("on a phone a ship has a button for its flip, clear of the lever", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(NO_WEBGL);
  await page.goto(`${URL}?landing=starship&assist=upright`);
  await ready(page);
  const [flip, lever] = [(await part(page, ".flip").boundingBox())!, (await part(page, ".lever").boundingBox())!];
  expect(Math.min(flip.width, flip.height)).toBeGreaterThanOrEqual(44);
  expect(flip.y + flip.height).toBeLessThanOrEqual(lever.y);
  // before the start it does nothing
  await part(page, ".flip").click();
  await button(page, "go").click();
  await expect.poll(() => read(page, (node) => node.playing)).toBe(true);
  await expect(part(page, ".flip")).not.toHaveClass(/done/);
  await part(page, ".flip").click();
  await expect(part(page, ".flip")).toHaveClass(/done/);
  await expect.poll(() => lies(page)).toBeLessThan(1);
});
