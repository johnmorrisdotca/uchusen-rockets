// The header leads back to Rockets and Explore. The tabs mark the active section and the page frame names each destination.
import { expect } from "@playwright/test";
import { test } from "./base.ts";

const BASE = "/uchusen-rockets/";

const CARDS = [
  ["journey.html", "Journey to a planet", "journey mode"],
  ["replay.html", "Watch a real flight", "watch a real flight"],
  ["compare.html", "Compare craft", "compare craft"],
  ["embed-page.html", "Put one on your page", "embed"],
  ["yard.html", "The yard", "yard"],
  ["fleet-db.html", "Fleet record", "fleet record"],
] as const;

test("the header and tabs fit on one row and lead to each named page", async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const titles = new Set<string>();
  const pages = [
    ["index.html", ""],
    ...CARDS.map(([file, , what]) => [file, what] as const),
    ["builder.html", "code builder"],
    ["docs/index.html", ""],
  ] as const;
  for (const [file, what] of pages) {
    await page.goto(`${BASE}${file}`, { waitUntil: "domcontentloaded" });
    titles.add(await page.title());
    if (file === "docs/index.html") continue;
    const home = file === "index.html";
    const bar = page.locator("header nav");
    const links = bar.locator(":scope > a");
    await expect(links).toHaveText(home ? ["Docs"] : ["Rockets", "Explore", "Docs"]);
    expect(await links.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href"))), file)
      .toEqual(home ? ["docs/index.html"] : ["./", "./#explore", "docs/index.html"]);
    const tops = await bar.locator(":scope > *").evaluateAll((nodes) => nodes.map((node) => Math.round(node.getBoundingClientRect().top)));
    expect(new Set(tops).size, `${file}: ${tops.join(",")}`).toBe(1);
    if (home) {
      const tabs = page.locator(".fam-tabs > [role=tab]");
      await expect(tabs).toHaveCount(4);
      await expect(page.locator("#tab-rockets")).toHaveAttribute("aria-selected", "true");
      await expect(page.getByTestId("more-builder")).toBeVisible();
      await page.locator("#tab-explore").click();
      await expect(page.locator('.fam-tabs [aria-selected="true"]')).toHaveId("tab-explore");
      const looks = await tabs.evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).borderBottomColor));
      for (const [index, look] of looks.entries()) if (index !== 1) expect(look).not.toBe(looks[1]);
      const cards = page.locator(CARDS.map(([href]) => `#explore a[href="${href}"] b`).join(", "));
      await expect(cards).toHaveText(CARDS.map(([, label]) => label));
      for (const card of await cards.all()) await expect(card).toBeVisible();
    } else {
      await expect(page.locator('kazoku-page-header [part="line"]')).toContainText(what);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), file).toBe(true);
  }
  expect(titles.size).toBe(pages.length);
});
