import { writeFileSync } from "node:fs";
import { expect, type Locator, type Page } from "@playwright/test";
import { test } from "./base.ts";

test.use({ reducedMotion: "no-preference" });
test.beforeEach(({ browserName }) => {
  test.skip(browserName !== "chromium", "WebGL is drawn in Chromium here");
});

const hero = (page: Page) => page.locator('[data-testid="hero"]');
const canvas = (page: Page) => hero(page).locator("canvas");

const open = async (page: Page, drones: number, speed = 3) => {
  await page.goto(`/uchusen-rockets/inspect.html?drones=${drones}&play=0&speed=${speed}`);
  await expect(hero(page)).toHaveAttribute("data-state", "3d", { timeout: 90_000 });
  await expect(canvas(page)).toHaveAttribute("data-drones", "ready", { timeout: 60_000 });
  await expect(hero(page)).toHaveAttribute("data-painted", /code|model|mixed/, { timeout: 90_000 });
  await expect(canvas(page)).toHaveAttribute("data-swarm", String(drones));
  await expect(canvas(page)).toHaveAttribute("data-moving", "false");
};

// Read the picture during the draw, before the drawing buffer is cleared. The projected position
// only narrows the search. Both ends of the measured distance must contain the drone's amber lamp.
const watchFlight = async (page: Page) => {
  await hero(page).evaluate((node) => {
    const view = node.shadowRoot!.querySelector("canvas")!;
    const sample = document.createElement("canvas");
    sample.width = sample.height = 12;
    const pen = sample.getContext("2d", { willReadFrequently: true })!;
    let first: { x: number; y: number } | undefined;
    let frames = 0;
    let start = 0;
    const read = () => {
      if (frames++ === 0) start = performance.now();
      const [x, y] = (view.dataset.inspect ?? "").split(",").map(Number);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      const sx = view.width / view.clientWidth;
      const sy = view.height / view.clientHeight;
      pen.drawImage(view, (x - 6) * sx, (y - 6) * sy, 12 * sx, 12 * sy, 0, 0, 12, 12);
      const pixels = pen.getImageData(0, 0, 12, 12).data;
      let sumX = 0;
      let sumY = 0;
      let found = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        const red = pixels[i];
        const green = pixels[i + 1];
        const blue = pixels[i + 2];
        if (red < 140 || red - blue < 70 || green - blue < 20) continue;
        sumX += (i / 4) % 12;
        sumY += Math.floor(i / 48);
        found++;
      }
      if (found < 3) return;
      const lamp = { x: x - 6 + sumX / found, y: y - 6 + sumY / found };
      first ??= lamp;
      const distance = Math.hypot(lamp.x - first.x, lamp.y - first.y);
      node.setAttribute("data-inspect-sample", `${frames} frames, ${distance.toFixed(1)} px`);
      const seconds = (performance.now() - start) / 1000;
      if (distance > 16 && seconds >= 1) {
        node.removeEventListener("uchusen-draw", read);
        node.setAttribute("data-rate", String((frames - 1) / seconds));
        node.setAttribute("data-moved", "yes");
      }
    };
    node.addEventListener("uchusen-draw", read);
  });
  await page.getByTestId("inspect-play").click();
  await expect(hero(page)).toHaveAttribute("data-moved", "yes", { timeout: 60_000 });
  const rate = Number(await hero(page).getAttribute("data-rate"));
  expect(rate).toBeGreaterThan(0);
  expect(rate).toBeLessThanOrEqual(32);
};

for (const drones of [1, 10, 100]) {
  test(`${drones} drones move on the screen`, async ({ page }) => {
    await open(page, drones);
    await watchFlight(page);
    const calls = Number(await canvas(page).getAttribute("data-draw-calls"));
    expect(calls).toBeGreaterThan(0);
    expect(calls).toBeLessThan(200);
  });
}

test("pause holds the drone, and the keys change the count", async ({ page }) => {
  await open(page, 8);
  const play = page.getByTestId("inspect-play");
  await play.click();
  await expect(play).toHaveText("Pause");
  const before = await canvas(page).getAttribute("data-inspect");
  await expect(canvas(page)).not.toHaveAttribute("data-inspect", before!, { timeout: 30_000 });
  await play.click();
  await expect(play).toHaveText("Play");
  await expect(page).toHaveURL(/play=0/);
  await expect(canvas(page)).toHaveAttribute("data-inspect", /\d+,\d+/);
  const first = await canvas(page).getAttribute("data-inspect");
  await page.waitForTimeout(500);
  await expect(canvas(page)).toHaveAttribute("data-inspect", first!);
  const count = page.getByTestId("inspect-count");
  const range = page.getByTestId("inspect-range");
  await range.press("ArrowRight");
  await expect(count).toHaveValue("9");
  await count.fill("101");
  await count.press("Tab");
  await expect(count).toHaveValue("100");
  await expect(range).toHaveValue("100");
  await count.fill("0");
  await count.press("Tab");
  await expect(count).toHaveValue("1");
  await expect(range).toHaveValue("1");
  await page.getByTestId("inspect-speed").press("Home");
  await expect(page).toHaveURL(/speed=0.5/);
  await play.press("Enter");
  await expect(play).toHaveText("Pause");
});

test("choose a ship and fly around it with the same controls", async ({ page }, info) => {
  await open(page, 10);
  const press = (target: Locator) => info.project.name === "chromium-phone" ? target.tap() : target.click();
  const parts = await canvas(page).getAttribute("data-parts");
  const picker = page.getByTestId("ship-picker-window");
  await press(picker.locator('[data-act="title"]'));
  await page.getByTestId("ship-picker-search").fill("Saturn V");
  await press(page.getByTestId("pick-saturn-v"));
  await expect(picker).not.toHaveAttribute("open", "");
  await expect(page).toHaveURL(/ship=saturn-v/);
  await expect(hero(page)).toHaveAttribute("rocket", "saturn-v");
  await expect(page.getByTestId("inspect-ship")).toContainText("Saturn V");
  await expect(canvas(page)).not.toHaveAttribute("data-parts", parts!, { timeout: 90_000 });
  await expect(hero(page)).toHaveAttribute("data-state", "3d", { timeout: 90_000 });
  await press(page.getByTestId("inspect-range"));
  const count = await page.getByTestId("inspect-count").inputValue();
  expect(Number(count)).toBeGreaterThan(10);
  await expect(canvas(page)).toHaveAttribute("data-swarm", count);
  await press(page.getByTestId("inspect-play"));
  await expect(page).toHaveURL(/play=1/);
  const first = await canvas(page).getAttribute("data-inspect");
  await expect(canvas(page)).not.toHaveAttribute("data-inspect", first!, { timeout: 30_000 });
  await expect(canvas(page)).toHaveAttribute("data-drones", "ready");
});

test("inspection pictures and strips", async ({ page }, info) => {
  test.skip(!process.env.SHOTS, "pictures only when SHOTS is set");
  test.setTimeout(300_000);
  const dir = process.env.SHOTS ?? "";
  const device = info.project.name === "chromium-phone" ? "phone" : "desk";
  for (const drones of [1, 10, 100]) {
    await open(page, drones, 1);
    const name = `${dir}/inspect-${drones}-${device}`;
    const picture = await page.locator(".stage-box").screenshot({ path: `${name}.png` });
    await page.getByTestId("inspect-play").click();
    await expect(canvas(page)).toHaveAttribute("data-inspect-paused", "1", { timeout: 60_000 });
    const held = await page.locator(".stage-box").screenshot();
    const spot = await canvas(page).getAttribute("data-inspect");
    await expect(canvas(page)).toHaveAttribute("data-inspect-paused", "0", { timeout: 30_000 });
    await expect(canvas(page)).not.toHaveAttribute("data-inspect", spot!, { timeout: 30_000 });
    const leaving = await page.locator(".stage-box").screenshot();
    const strip = await page.evaluate(async (frames) => {
      const images = await Promise.all(frames.map(async (frame) => {
        const image = new Image();
        image.src = `data:image/png;base64,${frame}`;
        await image.decode();
        return image;
      }));
      const sheet = document.createElement("canvas");
      sheet.width = images[0].width * images.length;
      sheet.height = images[0].height;
      const pen = sheet.getContext("2d")!;
      images.forEach((image, i) => pen.drawImage(image, i * image.width, 0));
      return sheet.toDataURL().split(",")[1];
    }, [picture, held, leaving].map((image) => image.toString("base64")));
    writeFileSync(`${name}-strip.png`, Buffer.from(strip, "base64"));
  }
});
