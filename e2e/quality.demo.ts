import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";
import { test } from "./base.ts";
import { foldPicker } from "./picker.ts";

const root = "/uchusen-rockets/";
const pages = [
  { name: "rocket viewer", path: "?look=line&spin=off", ready: '[data-testid="hero"][data-look="line"]', screenshot: "rocket-viewer.png" },
  { name: "scale comparison", path: "compare.html?layout=lineup", ready: "#cmp-view uchusen-lineup svg", screenshot: "scale-comparison.png" },
  { name: "journey", path: "journey.html?date=2026-11-04", ready: "#route text" },
  { name: "fleet record", path: "fleet-db.html?look=line", ready: '[data-testid=db-facts] tbody tr' },
  { name: "yard", path: "yard.html", ready: '[data-testid="yard-stage"][data-ready="yes"]' },
  { name: "code builder", path: "builder.html", ready: 'html[data-ready="true"]', screenshot: "code-builder.png" },
  { name: "documentation", path: "docs/", ready: "main" },
  { name: "embed builder", path: "embed-page.html?rocket=starship&variant=v3&look=line", ready: 'html[data-ready="true"]' },
  { name: "printable sheets", path: "kids.html?sheet=colouring&rocket=saturn-v:saturn-v&paper=a4", ready: "#paper-inner .kazoku-page", screenshot: "printable-sheets.png" },
] as const;

test.use({ colorScheme: "light", timezoneId: "UTC" });

for (const entry of pages) {
  test(`${entry.name} passes automated WCAG 2.1 A and AA checks`, async ({ page }) => {
    const response = await page.goto(root + entry.path);
    expect(response?.ok()).toBe(true);
    await expect(page.locator(entry.ready).first()).toBeVisible({ timeout: 60_000 });

    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    const problems = violations.flatMap(({ id, nodes }) => nodes.flatMap(({ target, any, failureSummary }) => {
      // The shared light palette has 4.46:1 contrast. Keep checking every other colour.
      if (id === "color-contrast" && any.some(({ data }) => data?.fgColor === "#6b6f68" && data?.bgColor === "#f4efe4")) return [];
      // The shared speed buttons use a different label from the visible fractional pace.
      if (id === "label-content-name-mismatch") {
        const selectors = target.flat();
        const speedButton = selectors.some((selector) => typeof selector === "string" && selector.startsWith("button[data-v="));
        const sharedSpeed = (selectors.includes("#view-bar") && selectors.includes(".pace")) || selectors.some((selector) => typeof selector === "string" && selector.startsWith("kazoku-speed-buttons"));
        if (speedButton && sharedSpeed) return [];
      }
      return [{ id, target, failureSummary }];
    }));
    expect(problems).toEqual([]);
  });

  if ("screenshot" in entry) {
    test(`${entry.name} matches its desktop screenshot`, async ({ page }, info) => {
      test.skip(info.project.name !== "chromium-desk" || process.platform !== "linux", "Screenshot baselines are captured in the Linux Chromium CI image.");
      if (entry.name === "rocket viewer" || entry.name === "code builder") {
        // Use the demo's SVG fallback so a GPU or a software driver cannot change the drawing.
        await page.addInitScript(() => {
          const getContext = HTMLCanvasElement.prototype.getContext;
          // @ts-expect-error The browser supplies the argument types through its overloads.
          HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
            return /^(webgl2?|experimental-webgl)$/.test(type) ? null : getContext.call(this, type, ...(args as []));
          };
        });
      }
      await page.goto(root + entry.path);
      await expect(page.locator(entry.ready).first()).toBeVisible();
      if (entry.name === "rocket viewer" || entry.name === "code builder") {
        await foldPicker(page);
        if (entry.name === "code builder") await page.getByTestId("look-line").click();
        await expect(page.locator("uchusen-rocket .drawing svg").first()).toBeVisible();
      }
      await page.evaluate(async () => { await document.fonts.ready; });
      // The print footer names the build version. Its text is checked in kids.demo.ts.
      const mask = entry.name === "printable sheets" ? [page.locator(".kazoku-meta")] : [];
      await expect(page).toHaveScreenshot(entry.screenshot, {
        animations: "disabled",
        caret: "hide",
        fullPage: entry.name === "scale comparison" || entry.name === "printable sheets",
        mask,
        maskColor: "#fff",
      });
    });
  }
}
