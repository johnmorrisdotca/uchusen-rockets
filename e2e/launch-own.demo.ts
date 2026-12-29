// A rocket of the reader's own: from the builder to the pad, what is said before the flight, how good and bad ones end, and that the address brings it all back.
import { type Page, expect as plainExpect } from "@playwright/test";
import type { UchusenLaunch } from "../src/launch/element.ts";
import { test } from "./base.ts";

// drawn in software, the flight can take many seconds to come
const expect = plainExpect.configure({ timeout: 60_000 });
const SITE = "/uchusen-rockets/";
const launch = (page: Page) => page.locator('[data-testid="launch"]');
const read = <T>(page: Page, what: (node: UchusenLaunch) => T): Promise<T> => launch(page).evaluate(what as never) as Promise<T>;
const part = (page: Page, css: string) => launch(page).locator(css);
const button = (page: Page, id: string) => page.locator(`[data-testid="${id}"]`);
const ready = (page: Page) => expect(page.locator("body")).toHaveAttribute("data-phase", "ready");
const query = (rocket: string, variant: string, rest: Record<string, string> = {}): string => `launch.html?${new URLSearchParams({ build: JSON.stringify({ rocket, variant }), ...rest })}`;
/** Flies to its end at once, by the element's own steps. */
const flown = (page: Page) =>
  read(page, (node) => {
    const inside = node as unknown as { fly: { n: number }; result: unknown; running: boolean; pass(s: number): void };
    node.play();
    while (!inside.result && inside.fly.n < 60_000) inside.pass(0.1);
  });
const errorsOf = (page: Page): string[] => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  return errors;
};

test.beforeEach(({ browserName }, info) => {
  test.skip(browserName !== "chromium" || (info.project.name === "chromium-phone" && !info.title.includes("phone")), "flown in the desk Chromium, and the phone's own tests on the phone");
});

test("the builder's rocket goes to the pad, says what decides its flight, reaches orbit, and leads back to its parts", async ({ page }) => {
  const errors = errorsOf(page);
  await page.goto(`${SITE}index.html#builder`);
  await page.locator('[data-testid="pick-0"]').selectOption("ariane-5-eca-first-stage");
  await expect(button(page, "builder-fly")).toHaveAttribute("href", /ariane-5/);
  await button(page, "builder-fly").click();
  await expect(page).toHaveURL(/launch\.html\?build=/);
  await ready(page);
  await expect(button(page, "goal")).toContainText("Ariane 5 ECA");
  await expect(button(page, "plan")).toContainText("about");
  await expect(button(page, "says")).toContainText("It can reach orbit. Its 2 boosters");
  await flown(page);
  await expect(part(page, ".score h2")).toHaveText("In orbit");
  await expect(part(page, ".score")).not.toContainText("Real flight");
  await button(page, "parts").click();
  await expect(page.locator('[data-testid="pick-0"]')).toHaveValue("ariane-5-eca-first-stage");
  await expect(button(page, "builder-report")).toContainText("Ariane 5 ECA");
  expect(errors).toEqual([]);
});

test("a first visit has a rocket that reaches orbit, and one of the others fails and says why", async ({ page }) => {
  const errors = errorsOf(page);
  await page.goto(`${SITE}launch.html`);
  await ready(page);
  await expect(button(page, "says")).toHaveText("It can reach orbit.");
  await button(page, "maker").getByText("Northrop Grumman", { exact: true }).click();
  await button(page, "rocket").getByText("Pegasus", { exact: true }).click();
  await expect(page).toHaveURL(/pegasus/);
  await expect(button(page, "says")).toContainText("cannot reduce its thrust");
  await flown(page);
  await expect(part(page, ".score h2")).toHaveText("Lost: it broke up in the air");
  await expect(part(page, ".score .why")).toContainText("a first stage whose engines can be throttled down");
  await button(page, "maker").getByText("SpaceX", { exact: true }).click();
  await ready(page);
  await expect(page).not.toHaveURL(/build=/);
  expect(errors).toEqual([]);
});

test("the load is in the address: too much of it runs the rocket dry, and far too much keeps it on the pad", async ({ page }) => {
  await page.goto(SITE + query("falcon-9", "block-5"));
  await ready(page);
  await button(page, "load").getByText("50 t", { exact: true }).click();
  await expect(page).toHaveURL(/payload=50000/);
  await page.reload();
  await ready(page);
  await expect(button(page, "says")).toContainText("Not enough speed for orbit");
  await flown(page);
  await expect(part(page, ".score h2")).toHaveText("Lost: out of propellant before orbit");
  await expect(part(page, ".score .why")).toContainText("a lighter payload");
  await page.goto(SITE + query("falcon-9", "block-5", { payload: "500000" }));
  await ready(page);
  await expect(button(page, "says")).toContainText("Too heavy");
  await flown(page);
  await expect(part(page, ".score h2")).toHaveText("Too heavy: it never left the pad");
});

test("one without published figures is not flown, and the builder and the page say which part it is", async ({ page }) => {
  await page.goto(`${SITE}index.html#builder`);
  await page.locator('[data-testid="pick-0"]').selectOption("electron-electron-first-stage");
  await expect(button(page, "builder-fly")).toBeHidden();
  await expect(button(page, "builder-grounded")).toContainText("First stage, Electron");
  await page.goto(SITE + query("electron", "electron"));
  await expect(page.locator("body")).toHaveAttribute("data-phase", "refused");
  await expect(part(page, ".said")).toContainText("First stage, Electron");
  await expect(part(page, ".lever")).toBeHidden();
  await expect(button(page, "go")).toBeDisabled();
});

test("on a phone the picture, the buttons, the rocket, its version and its load are on one screen and its numbers begin on it, in both languages", async ({ page }, info) => {
  test.skip(info.project.name !== "chromium-phone", "a phone's own test");
  for (const lang of ["en", "ja"]) {
    await page.goto(SITE + query("ariane-5", "eca", { lang }));
    await ready(page);
    for (const id of ["launch", "go", "again", "show", "maker", "rocket", "version", "load"]) {
      const box = (await button(page, id).boundingBox())!;
      expect(box.y >= 0 && box.y + box.height <= 844, `${id} ${lang} ${JSON.stringify(box)}`).toBe(true);
    }
    expect((await button(page, "plan").boundingBox())!.y, `plan ${lang}`).toBeLessThan(844);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (lang === "ja") for (const id of ["show", "rocket", "says"]) expect(await button(page, id).innerText(), id).not.toMatch(/[A-Za-z]{3}/);
  }
});

test("nothing is drawn on the pad or after the end", async ({ page }) => {
  await page.goto(SITE + query("soyuz", "soyuz-2"));
  await ready(page);
  const quiet = () =>
    expect
      .poll(async () => {
        const before = await read(page, (node) => node.frames);
        await page.waitForTimeout(1_500);
        return (await read(page, (node) => node.frames)) - before;
      })
      .toBe(0);
  await quiet();
  await flown(page);
  await quiet();
});
