// A hardpoint takes another module, and the build names the flight that is underway.
import { expect } from "@playwright/test";
import { test } from "./base.ts";
import { buildOf, flightNow } from "../src/buildPlay.ts";
import type { UchusenRocket } from "../src/element.ts";
import { foldPicker } from "./picker.ts";

const miyamoto = "/uchusen-rockets/?rocket=fleet-ship-03&variant=miyamoto&look=line";

test("the mission pod swaps, and the choice stays in the address", async ({ page }) => {
  await page.goto(miyamoto);
  await expect(page.getByTestId("swap-field")).toBeVisible();
  await expect(page.getByTestId("swap-pod-relay")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("swap-pod-relief").click();
  await expect.poll(() => new URL(page.url()).searchParams.get("swap")).toBe("pod:relief");
  await expect(page.getByTestId("swap-pod-relief")).toHaveAttribute("aria-pressed", "true");
  await expect.poll(async () => page.locator("#hero").evaluate((node) => {
    const report = (node as unknown as { report: { parts: { slot: string; part: { id: string } }[] } | null }).report;
    return report?.parts.find((part) => part.slot === "pod")?.part.id ?? "";
  }), { timeout: 20000 }).toBe("fleet-ship-03-pod-relief");
});

test("a click on a hardpoint opens that hardpoint's modules", async ({ page }, info) => {
  test.skip(info.project.name !== "chromium-desk", "The test clicks the 3D pod");
  await page.goto(`${miyamoto}&view=front&spin=still&motion=off`);
  await expect(page.getByTestId("swap-field")).toBeVisible();
  await foldPicker(page);
  const hero = page.locator("#hero");
  await expect(hero).toHaveAttribute("data-state", "3d", { timeout: 90_000 });
  const canvas = hero.locator("canvas");
  await expect(canvas).toHaveAttribute("data-craft-boxes", /-1:/);
  const point = await hero.evaluate((node) => (node as UchusenRocket).screenPoint([0, 204, 23]));
  expect(point?.visible).toBe(true);
  await canvas.click({ position: { x: point!.x, y: point!.y } });
  const pod = page.locator("#swaps [data-slot=pod]");
  await expect(pod).toHaveAttribute("data-picked", "on");
  await expect(pod.getByTestId("swap-pod-survey")).toBeVisible();
});

test("the build row names the assembly flight", async ({ page }) => {
  const steps = buildOf("miyamoto");
  if (!steps) throw new Error("Miyamoto has no build");
  const flight = flightNow(steps, 0.25);
  if (!flight) throw new Error("no flight");
  await page.goto(`${miyamoto}&build=on&at=0.25`);
  await page.locator('[data-testid="panel-build"]').click();
  await expect(page.locator("uchusen-build").getByTestId("build-now")).toContainText(`Flight ${flight.n}:`);
});
