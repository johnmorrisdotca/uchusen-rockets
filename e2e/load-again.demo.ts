// A file that the host does not send is asked for again, and the page says so when it still does not come. No reload.
import { readdirSync, readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { test } from "./base.ts";

const home = "/uchusen-rockets/";
const built = new URL("../site/js/", import.meta.url);
// a file that the page's own script is built on: without it the whole script does not run
const under = () => [...readFileSync(new URL("demo.js", built), "utf8").matchAll(/from"\.\/chunks\/([^"]+)"/g)].at(-1)![1]!;
const solid = () => readdirSync(new URL("chunks/", built)).find((file) => file.startsWith("compare-3d-"))!;

/** Refuses `file` the first `times` times it is asked for; `send` lets it through from then on. */
async function refuse(page: Page, file: string, times = Number.POSITIVE_INFINITY) {
  let left = times;
  await page.route(
    (url) => url.pathname.endsWith(`/chunks/${file}`),
    (route) => (left-- > 0 ? route.fulfill({ status: 503, body: "" }) : route.continue()),
  );
  return () => {
    left = 0;
  };
}

const stayed = (page: Page) => page.evaluate(() => (window as { stayed?: boolean }).stayed);
const mark = (page: Page) => page.evaluate(() => void Object.assign(window, { stayed: true }));

test("a part that fails once is fetched again without a word", async ({ page }) => {
  await refuse(page, under(), 1);
  await page.goto(`${home}#compare`);
  await expect(page.getByTestId("lineup")).toHaveAttribute("data-count", /\d/);
  await expect(page.getByTestId("lineup").locator("svg").first()).toBeVisible();
  await expect(page.getByTestId("load-failed")).toHaveCount(0);
});

for (const [lang, line, again] of [
  ["en", "Part of this page did not load.", "Try again"],
  ["ja", "ページの一部を読み込めませんでした。", "もう一度試す"],
] as const) {
  test(`a part that stays away is named, and the button brings it: ${lang}`, async ({ page }) => {
    const send = await refuse(page, under());
    await page.goto(`${home}?lang=${lang}#compare`);
    const said = page.getByTestId("load-failed");
    await expect(said).toContainText(line);
    await mark(page);
    send();
    await said.getByRole("button", { name: again }).click();
    await expect(page.getByTestId("lineup").locator("svg").first()).toBeVisible();
    await expect(said).toHaveCount(0);
    expect(await stayed(page)).toBe(true);
  });
}

test("the 3D view's own part comes with the button", async ({ page }) => {
  const send = await refuse(page, solid());
  await page.goto(`${home}?dim=3d#compare`);
  const said = page.getByTestId("load-failed");
  await expect(said).toBeVisible();
  await expect(page.getByTestId("lineup")).toBeVisible();
  await mark(page);
  send();
  await said.getByRole("button").click();
  await expect(page.getByTestId("compare-canvas")).toBeVisible();
  await expect(said).toHaveCount(0);
  expect(await stayed(page)).toBe(true);
});
