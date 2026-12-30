// The Compare tab: the chart first, its choices beside it (under it on a phone) in a block that does not grow with the number of names.
import { expect } from "@playwright/test";
import { test } from "./base.ts";

const URL = "/uchusen-rockets/";

test("the chart and the search are on the first screen, and the names scroll inside their own block", async ({ page }) => {
  await page.goto(`${URL}#compare`);
  const picks = page.getByTestId("compare-picks");
  await expect(page.getByTestId("lineup")).toHaveAttribute("data-count", /^[1-9]/);
  await expect(page.getByTestId("compare-view")).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId("compare-search")).toBeInViewport({ ratio: 1 });
  const block = await picks.evaluate((node) => ({ shown: node.clientHeight, all: node.scrollHeight, row: node.firstElementChild!.getBoundingClientRect().height, page: document.documentElement.scrollWidth - innerWidth }));
  expect(block.shown).toBeLessThan(500);
  expect(block.all).toBeGreaterThan(5000);
  expect(block.row).toBeGreaterThanOrEqual(44);
  expect(block.page).toBeLessThanOrEqual(1);
});

test("a search narrows the list, a tap adds or takes away, chosen names come first, and Starbase is a group", async ({ page }) => {
  await page.goto(`${URL}?cmp=starbase#compare`);
  const shown = page.getByTestId("compare-picks").locator("button:visible");
  await expect(shown).toHaveCount(6);
  await page.getByTestId("compare-filter-all").click();
  await page.getByTestId("compare-search").fill("hubble");
  await expect(shown).toHaveText(["Hubble Space Telescope"]);
  await shown.click();
  await expect(shown).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("compare-search").fill("");
  // the six chosen at the start and the one added now, above the first that is not
  const pressed = await page.getByTestId("compare-picks").locator("button").evaluateAll((all) => all.map((node) => node.getAttribute("aria-pressed") === "true"));
  expect(pressed.indexOf(false)).toBe(7);
  expect(pressed.lastIndexOf(true)).toBe(6);
  await page.getByTestId("compare-hubble:hubble").click();
  await expect(page.getByTestId("compare-hubble:hubble")).toHaveAttribute("aria-pressed", "false");
  await page.getByTestId("compare-search").fill("no such craft");
  await expect(page.locator("#compare-none")).toBeVisible();
});

test("Clear takes everything away, and every tower of the package can be chosen", async ({ page }) => {
  await page.goto(`${URL}?cmp=towers#compare`);
  const lineup = page.getByTestId("lineup");
  const burj = page.getByTestId("compare-landmark:burj-khalifa");
  await expect(burj).toHaveText("Burj Khalifa, 829.8 m");
  await page.getByTestId("compare-clear").click();
  await expect(page.getByTestId("compare-clear")).toBeDisabled();
  await expect(lineup).toHaveAttribute("data-count", "0");
  await burj.click();
  await page.getByTestId("compare-person").click();
  await expect(lineup).toHaveAttribute("data-count", "2");
});

test("the chart is as high as its frame, the first mix fits it, and a longer row scrolls sideways in it, never the page", async ({ page }) => {
  await page.goto(`${URL}#compare`);
  await expect(page.getByTestId("lineup")).toHaveAttribute("data-count", "6");
  await expect(page.getByTestId("lineup").locator('g[data-compare="landmark:burj-khalifa"]')).toBeAttached();
  const size = () => page.getByTestId("compare-view").evaluate((node) => {
    const svg = node.querySelector("uchusen-lineup")!.shadowRoot!.querySelector("svg")!;
    return { frame: node.clientHeight, drawing: svg.getBoundingClientRect().height, wide: node.scrollWidth - node.clientWidth, down: node.scrollHeight - node.clientHeight, page: document.documentElement.scrollWidth - innerWidth };
  });
  await expect.poll(async () => Math.abs((await size()).drawing - (await size()).frame)).toBeLessThanOrEqual(1);
  await expect.poll(async () => (await size()).wide).toBeLessThanOrEqual(1);
  // each tap moves the name up among the chosen, so the first one not chosen is another one every time
  for (let i = 0; i < 20; i++) await page.getByTestId("compare-picks").locator('button[aria-pressed="false"]').first().click();
  await expect.poll(async () => (await size()).wide).toBeGreaterThan(0);
  const at = await size();
  expect(at.down).toBeLessThanOrEqual(1);
  expect(at.page).toBeLessThanOrEqual(1);
});

test("in Japanese the list is Japanese, and the search reads it", async ({ page }) => {
  await page.goto(`${URL}?lang=ja#compare`);
  await page.getByTestId("compare-search").fill("ハッブル");
  await expect(page.getByTestId("compare-picks").locator("button:visible")).toHaveText(["ハッブル宇宙望遠鏡"]);
  await page.getByTestId("compare-search").fill("ブルジュ");
  await expect(page.getByTestId("compare-landmark:burj-khalifa")).toBeVisible();
});
