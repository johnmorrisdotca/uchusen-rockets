import { expect, type Page, type TestInfo } from "@playwright/test";
import { test } from "./base.ts";

test.beforeEach(({ browserName }, info) => {
  test.skip(browserName !== "chromium" || info.project.name !== "chromium-desk", "The fleet pictures use desk Chromium");
  test.setTimeout(180_000);
});

async function stand(page: Page, options: Record<string, string>) {
  await page.setViewportSize({ width: 900, height: 900 });
  const query = new URLSearchParams({
    rocket: "fleet-parasol", variant: "parasol", show: "together", view: "three-quarter",
    look: "painted", spin: "off", lights: "all", motion: "off", ...options,
  });
  await page.goto(`/uchusen-rockets/embed.html?${query}`);
  const hero = page.locator("uchusen-rocket#rocket");
  await hero.evaluate((node) => {
    document.documentElement.style.background = "#101418";
    document.body.style.cssText = "margin:0;background:#101418";
    node.style.cssText = "display:block;width:900px;height:900px;--uchusen-aspect:900 / 900";
  });
  const canvas = hero.locator("canvas");
  await expect(hero).toHaveAttribute("data-state", "3d", { timeout: 120_000 });
  await expect(canvas).toHaveAttribute("data-look", "painted");
  await expect(canvas).toHaveAttribute("data-lights", query.get("lights")!);
  await expect.poll(() => canvas.evaluate((node) => Number(getComputedStyle(node).opacity))).toBe(1);
  return { hero, canvas };
}

async function picture(page: Page, info: TestInfo, name: string, options: Record<string, string>) {
  const { hero } = await stand(page, options);
  await info.attach(name, { body: await hero.screenshot(), contentType: "image/png" });
}

test("Parasol and Hanabusa at one scale", async ({ page }, info) => {
  await page.goto("/uchusen-rockets/compare.html?layout=lineup&ships=fleet-parasol,fleet-ship-01,fleet-kyotori&view=side");
  const lineup = page.getByTestId("cmp-lineup");
  await expect(lineup).toHaveAttribute("data-count", "3", { timeout: 90_000 });
  await expect(page.getByTestId("cmp-length-fleet-parasol")).toContainText("900");
  await info.attach("explorers", { body: await lineup.screenshot(), contentType: "image/png" });
});

for (const [name, options] of Object.entries({
  deployed: {},
  bank: { show: "parasol-fin-1" },
  bow: { show: "parasol-shield" },
  braces: { show: "parasol-shield", view: "below" },
  drive: { show: "parasol-drive" },
  spine: { show: "parasol-spine" },
  tanks: { show: "parasol-tanks" },
  pod: { show: "parasol-port-aft" },
  survey: { show: "parasol-survey" },
  probe: { show: "parasol-probe-starboard" },
  hinge: { rocket: "fleet-insets-parasol", variant: "parasol-hinge" },
  cutaway: { variant: "parasol-cutaway", show: "parasol-crew", view: "front" },
  folded: { variant: "parasol-stowed" },
  separated: { variant: "parasol-separated" },
  exploded: { show: "apart" },
})) {
  test(`Parasol for review, ${name}`, async ({ page }, info) => {
    await picture(page, info, name, options);
  });
}

test("Parasol windows and work lights in all three modes", async ({ page }, info) => {
  const { hero, canvas } = await stand(page, { show: "parasol-crew", lights: "off" });
  for (const mode of ["off", "running", "all"]) {
    await hero.evaluate((node, value) => node.setAttribute("lights", value), mode);
    await expect(canvas).toHaveAttribute("data-lights", mode);
    await info.attach(mode, { body: await hero.screenshot(), contentType: "image/png" });
  }
});

test("all three banks fold together and open again", async ({ page }, info) => {
  const { hero, canvas } = await stand(page, {});
  await hero.evaluate((node) => node.setAttribute("motion", "on"));
  await expect(canvas).toHaveAttribute("data-turned", /parasol-fin-1:parasol-fold-0~0=4[0-9]/, { timeout: 60_000 });
  await info.attach("half folded", { body: await hero.screenshot(), contentType: "image/png" });
  const folded = [1, 2, 3].flatMap((bank) => [90, -180, 180, -180].map((angle, leaf) =>
    `parasol-fin-${bank}:parasol-fold-${leaf}~0=${angle}`));
  await expect.poll(async () => {
    const turns = (await canvas.getAttribute("data-turned"))?.split(" ") ?? [];
    return folded.every((joint) => turns.includes(joint));
  }, { timeout: 60_000 }).toBe(true);
  await info.attach("folded in motion", { body: await hero.screenshot(), contentType: "image/png" });
  await expect(canvas).toHaveAttribute("data-turned", "", { timeout: 60_000 });
});

test("the starboard probe leaves its cradle and returns", async ({ page }, info) => {
  const { hero, canvas } = await stand(page, {});
  await hero.evaluate((node) => node.setAttribute("leave", "parasol-probe-starboard:1"));
  await expect(canvas).toHaveAttribute("data-leave", "parasol-probe-starboard");
  await expect(canvas).toHaveAttribute("data-leave-at", "1.00");
  await info.attach("probe away", { body: await hero.screenshot(), contentType: "image/png" });
  await hero.evaluate((node) => node.removeAttribute("leave"));
  await expect(canvas).not.toHaveAttribute("data-leave", "parasol-probe-starboard");
});
