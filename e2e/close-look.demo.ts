import { expect } from "@playwright/test";
import { test } from "./base.ts";

test("a close look keeps its place when the frame changes size", async ({ page }) => {
  await page.goto("/uchusen-rockets/embed.html?rocket=saturn-v&variant=saturn-v&look=line");
  const rocket = page.locator("uchusen-rocket");
  await expect(rocket).toHaveAttribute("data-state", "3d", { timeout: 60000 });
  await rocket.evaluate((node) => (node as HTMLElement & { lookAt(target: number[], direction: number[], distance: number): void }).lookAt([0, 100, 0], [0.3, 0.2, 1], 30));
  /** How large 5 m at the point looked at is, as a share of the picture's height. */
  const share = () =>
    rocket.evaluate((node) => {
      const element = node as HTMLElement & { screenPoint(point: number[]): { y: number } };
      const canvas = node.shadowRoot?.querySelector("canvas") as HTMLCanvasElement;
      return Math.abs(element.screenPoint([0, 105, 0]).y - element.screenPoint([0, 100, 0]).y) / canvas.getBoundingClientRect().height;
    });
  await expect.poll(share, { timeout: 30000 }).toBeGreaterThan(0.2);
  /** The same, once the view has come to rest: a slow machine draws it seconds later. */
  const rest = async () => {
    await expect.poll(async () => {
      const early = await share();
      await page.waitForTimeout(1_000);
      return (await share()) - early;
    }, { timeout: 30000 }).toBe(0);
    return share();
  };
  const before = await rest();
  const size = page.viewportSize() as { width: number; height: number };
  const width = () => rocket.evaluate((node) => node.shadowRoot?.querySelector("canvas")?.clientWidth ?? 0);
  const wide = await width();
  await page.setViewportSize({ width: Math.round(size.width * 0.8), height: Math.round(size.height * 0.6) });
  await expect.poll(width).not.toBe(wide);
  expect(Math.abs((await rest()) - before)).toBeLessThan(0.05);
});
