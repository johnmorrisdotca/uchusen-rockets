import { writeFileSync } from "node:fs";
import { expect, type Locator, type Page } from "@playwright/test";
import { test } from "./base.ts";

test.use({ reducedMotion: "no-preference" });
test.beforeEach(({ browserName }) => {
  test.skip(browserName !== "chromium", "WebGL is drawn in Chromium here");
});

const hero = (page: Page) => page.locator('[data-testid="hero"]');
const canvas = (page: Page) => hero(page).locator("canvas");

const ready = async (page: Page, drones: number) => {
  await expect(hero(page)).toHaveAttribute("data-state", "3d", { timeout: 90_000 });
  await expect(canvas(page)).toHaveAttribute("data-drones", "ready", { timeout: 60_000 });
  await expect(hero(page)).toHaveAttribute("data-painted", /^(code|model|mixed)$/, { timeout: 90_000 });
  await expect(canvas(page)).toHaveAttribute("data-swarm", String(drones));
  await expect(canvas(page)).toHaveAttribute("data-moving", "false");
  await expect(canvas(page)).toHaveCSS("opacity", "1", { timeout: 30_000 });
};

const open = async (page: Page, drones: number, speed = 3) => {
  await page.goto(`/uchusen-rockets/inspect.html?drones=${drones}&play=0&speed=${speed}`);
  await ready(page, drones);
};

// Read during the draw, before the buffer is cleared. Compare the same pixels at both
// ends of the flight so a moving projection over fixed lights cannot count as motion.
const watchLamp = async (page: Page) => {
  await hero(page).evaluate((node) => {
    const view = node.shadowRoot!.querySelector("canvas")!;
    const sample = document.createElement("canvas");
    sample.width = sample.height = 12;
    const pen = sample.getContext("2d", { willReadFrequently: true })!;
    const reference = document.createElement("canvas");
    const saved = reference.getContext("2d", { willReadFrequently: true })!;
    const patch = (source: HTMLCanvasElement, x: number, y: number) => {
      const sx = source.width / view.clientWidth;
      const sy = source.height / view.clientHeight;
      pen.clearRect(0, 0, 12, 12);
      pen.drawImage(source, (x - 6) * sx, (y - 6) * sy, 12 * sx, 12 * sy, 0, 0, 12, 12);
      return pen.getImageData(0, 0, 12, 12).data;
    };
    const lamp = (pixels: Uint8ClampedArray, background?: Uint8ClampedArray) => {
      let sumX = 0;
      let sumY = 0;
      let found = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        const red = pixels[i];
        const green = pixels[i + 1];
        const blue = pixels[i + 2];
        if (red < 140 || red - blue < 70 || green - blue < 20) continue;
        if (background && (red - background[i] < 30 || green - background[i + 1] < 15)) continue;
        sumX += (i / 4) % 12;
        sumY += Math.floor(i / 48);
        found++;
      }
      return found < 3 ? null : { x: sumX / found - 6, y: sumY / found - 6 };
    };
    let first: { x: number; y: number } | undefined;
    let last: { x: number; y: number } | undefined;
    let frames = 0;
    let start = 0;
    const read = () => {
      if (frames++ === 0) start = performance.now();
      const [x, y] = (view.dataset.inspect ?? "").split(",").map(Number);
      if (!Number.isFinite(x) || !Number.isFinite(y) || view.dataset.moving === "true") return;
      const pixels = patch(view, x, y);
      const light = lamp(pixels);
      if (!light) {
        first = last = undefined;
        return;
      }
      const centre = { x: x + light.x, y: y + light.y };
      if (last && Math.hypot(centre.x - last.x, centre.y - last.y) > 10) first = undefined;
      last = centre;
      if (!first) {
        first = centre;
        reference.width = view.width;
        reference.height = view.height;
        saved.drawImage(view, 0, 0);
        return;
      }
      const distance = Math.hypot(centre.x - first.x, centre.y - first.y);
      node.setAttribute("data-inspect-sample", `${frames} frames, ${distance.toFixed(1)} px`);
      const seconds = (performance.now() - start) / 1000;
      if (distance > 16 && seconds >= 1) {
        if (!lamp(pixels, patch(reference, x, y))) return;
        const old = patch(reference, first.x, first.y);
        const now = patch(view, first.x, first.y);
        if (!lamp(old, now) || lamp(now)) return;
        node.removeEventListener("uchusen-draw", read);
        node.setAttribute("data-rate", String((frames - 1) / seconds));
        node.setAttribute("data-moved", "yes");
      }
    };
    node.addEventListener("uchusen-draw", read);
  });
};

const watchFlight = async (page: Page, play: () => Promise<void>) => {
  await watchLamp(page);
  await play();
  await expect(hero(page)).toHaveAttribute("data-moved", "yes", { timeout: 60_000 });
  const rate = Number(await hero(page).getAttribute("data-rate"));
  expect(rate).toBeGreaterThan(0);
  expect(rate).toBeLessThanOrEqual(32);
};

test("a moving projection over fixed lights is still a stationary picture", async ({ page }) => {
  await page.setContent('<div data-testid="hero"></div>');
  await hero(page).evaluate((node) => {
    const view = document.createElement("canvas");
    view.width = 48;
    view.height = 24;
    node.attachShadow({ mode: "open" }).append(view);
    const pen = view.getContext("2d")!;
    pen.fillStyle = "rgb(200, 120, 50)";
    pen.fillRect(10, 10, 3, 1);
    pen.fillRect(20, 10, 3, 1);
    pen.fillRect(30, 10, 3, 1);
    view.dataset.inspect = "11,10";
  });
  await watchLamp(page);
  await hero(page).evaluate(async (node) => {
    node.dispatchEvent(new Event("uchusen-draw"));
    await new Promise((resolve) => setTimeout(resolve, 1050));
    const view = node.shadowRoot!.querySelector("canvas")!;
    for (const x of [21, 31]) {
      view.dataset.inspect = `${x},10`;
      node.dispatchEvent(new Event("uchusen-draw"));
    }
  });
  await expect(hero(page)).toHaveAttribute("data-inspect-sample", "3 frames, 20.0 px");
  expect(await hero(page).getAttribute("data-moved")).toBeNull();
});

for (const drones of [1, 10, 100]) {
  test(`${drones} drones move on the screen`, async ({ page }) => {
    await open(page, drones);
    await watchFlight(page, () => page.getByTestId("inspect-play").click());
    const calls = Number(await canvas(page).getAttribute("data-draw-calls"));
    expect(calls).toBeGreaterThan(0);
    expect(calls).toBeLessThan(200);
  });
}

test("pause holds the drone, and the keys change the count", async ({ page }) => {
  await open(page, 8, 1.2);
  await expect(page.getByTestId("inspect-speed")).toHaveValue("1");
  await expect(page.locator("#inspect-rate")).toHaveText("1×");
  await expect(page).toHaveURL(/[?&]speed=1(&|$)/);
  const play = page.getByTestId("inspect-play");
  await play.click();
  await expect(play).toHaveText("Pause");
  const before = await canvas(page).getAttribute("data-inspect");
  await expect(canvas(page)).not.toHaveAttribute("data-inspect", before!, { timeout: 30_000 });
  await play.evaluate((button) => {
    button.addEventListener("click", () => {
      const node = document.querySelector('[data-testid="hero"]')!;
      node.addEventListener("uchusen-draw", () => node.setAttribute("data-pause-drawn", "yes"), { once: true });
    }, { once: true });
  });
  await play.click();
  await expect(play).toHaveText("Play");
  await expect(page).toHaveURL(/play=0/);
  await expect(hero(page)).toHaveAttribute("data-pause-drawn", "yes", { timeout: 30_000 });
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
  await hero(page).evaluate((node) => {
    node.addEventListener("uchusen-change", () => {
      node.addEventListener("uchusen-draw", () => node.setAttribute("data-ship-drawn", "yes"), { once: true });
    }, { once: true });
  });
  await press(page.getByTestId("pick-saturn-v"));
  await expect(picker).not.toHaveAttribute("open", "");
  await expect(page).toHaveURL(/ship=saturn-v/);
  await expect(hero(page)).toHaveAttribute("rocket", "saturn-v");
  await expect(page.getByTestId("inspect-ship")).toContainText("Saturn V");
  await expect(canvas(page)).not.toHaveAttribute("data-parts", parts!, { timeout: 90_000 });
  await expect(hero(page)).toHaveAttribute("data-ship-drawn", "yes", { timeout: 90_000 });
  await ready(page, 10);
  await press(page.getByTestId("inspect-range"));
  const count = await page.getByTestId("inspect-count").inputValue();
  expect(Number(count)).toBeGreaterThan(10);
  await expect(canvas(page)).toHaveAttribute("data-swarm", count);
  await watchFlight(page, () => press(page.getByTestId("inspect-play")));
  await expect(page).toHaveURL(/play=1/);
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
      images.forEach((image, i) => { pen.drawImage(image, i * image.width, 0); });
      return sheet.toDataURL().split(",")[1];
    }, [picture, held, leaving].map((image) => image.toString("base64")));
    writeFileSync(`${name}-strip.png`, Buffer.from(strip, "base64"));
  }
});
