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

test("a search narrows the list, a name is added and pressed away again, and Starbase is a group", async ({ page }) => {
  await page.goto(`${URL}?cmp=starbase#compare`);
  const shown = page.getByTestId("compare-picks").locator("button:visible");
  await expect(shown).toHaveCount(6);
  await page.getByTestId("compare-filter-all").click();
  await page.getByTestId("compare-search").fill("hubble");
  await expect(shown).toHaveText(["Hubble Space Telescope"]);
  await shown.click();
  const chosen = page.getByTestId("chosen-hubble:hubble");
  await expect(chosen).toHaveAttribute("aria-label", "Remove Hubble Space Telescope");
  await chosen.click();
  await expect(chosen).toHaveCount(0);
  await expect(page.getByTestId("compare-hubble:hubble")).toHaveAttribute("aria-pressed", "false");
  await page.getByTestId("compare-search").fill("no such craft");
  await expect(page.locator("#compare-none")).toBeVisible();
});

test("in Japanese the list and the chosen names are Japanese, and the search reads them", async ({ page }) => {
  await page.goto(`${URL}?lang=ja#compare`);
  await page.getByTestId("compare-search").fill("ハッブル");
  await expect(page.getByTestId("compare-picks").locator("button:visible")).toHaveText(["ハッブル宇宙望遠鏡"]);
  await expect(page.getByTestId("chosen-starship:v3")).toHaveText("スターシップ V3");
});
