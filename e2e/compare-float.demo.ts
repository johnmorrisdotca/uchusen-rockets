// The compare page floats the craft: no plinth, names at the top right, and a Ground choice puts the plinth back. Hide takes the names off, and both choices stay in the address.
import { expect, type Page } from "@playwright/test";
import { test } from "./base.ts";

const URL = "/uchusen-rockets/compare.html";
const hero = (page: Page) => page.locator('[data-testid="hero"]');
const canvasOf = (page: Page) =>
  hero(page).evaluate((node) => {
    const canvas = node.shadowRoot?.querySelector("canvas");
    return { float: canvas?.dataset.float ?? "", plinth: canvas?.dataset.plinth ?? "" };
  });

test("the craft float, the names sit at the top right, and Ground and Hide are in the address", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "WebGL is drawn in Chromium here");
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  await page.goto(URL);
  await expect(page.locator("html")).toHaveAttribute("data-ready", "true");
  await expect(hero(page)).toHaveAttribute("float", "");
  await expect(hero(page)).toHaveAttribute("data-state", "3d", { timeout: 90_000 });
  await expect.poll(() => canvasOf(page)).toEqual({ float: "on", plinth: "off" });
  const side = await hero(page).evaluate((node) => {
    const canvas = node.shadowRoot?.querySelector("canvas");
    const label = node.shadowRoot?.querySelector("[data-beside-label]");
    if (!canvas || !label) return null;
    const picture = canvas.getBoundingClientRect();
    const name = label.getBoundingClientRect();
    return { rightGap: picture.right - name.right, topGap: name.top - picture.top };
  });
  expect(side).not.toBeNull();
  expect(side!.rightGap).toBeGreaterThan(-2);
  expect(side!.rightGap).toBeLessThan(24);
  expect(side!.topGap).toBeGreaterThan(-2);
  expect(side!.topGap).toBeLessThan(24);

  await page.locator('[data-testid="labels-off"]').click();
  await expect.poll(() => hero(page).evaluate((node) => node.shadowRoot?.querySelectorAll("[data-beside-label]").length ?? 0)).toBe(0);
  await expect.poll(() => new globalThis.URL(page.url()).searchParams.get("labels")).toBe("off");

  await page.locator('[data-testid="place-ground"]').click();
  await expect(hero(page)).not.toHaveAttribute("float", "");
  await expect.poll(() => canvasOf(page)).toEqual({ float: "off", plinth: "off" });
  await expect.poll(() => new globalThis.URL(page.url()).searchParams.get("place")).toBe("ground");
  expect(problems).toEqual([]);
});

test("dragging a craft before selecting it turns the view, and a click opens its properties", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "The test reads the projected bounds");
  await page.goto(`${URL}?with=none&spin=still&picker=off`);
  await expect(hero(page)).toHaveAttribute("data-state", "3d", { timeout: 90_000 });
  const canvas = hero(page).locator("canvas");
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-craft", /,/);
  const center = () => canvas.evaluate((node) => {
    const rect = node.getBoundingClientRect();
    const [left, top, right, bottom] = ((node as HTMLCanvasElement).dataset.craft ?? "").split(",").map(Number);
    return { x: rect.left + (left + right) / 2, y: rect.top + (top + bottom) / 2 };
  });
  const start = await center();
  const angle = await canvas.getAttribute("data-azimuth");
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 40, start.y, { steps: 4 });
  await page.mouse.up();
  await expect(canvas).not.toHaveAttribute("data-azimuth", angle!);
  await expect(canvas).not.toHaveAttribute("data-moves");
  await expect(page.locator(".cw-stage .view-space")).not.toHaveAttribute("data-selected");
  const next = await center();
  await page.mouse.click(next.x, next.y);
  await expect(page.getByTestId("ship-picker-window")).toHaveAttribute("open", "");
  await expect(page.getByTestId("craft-angle")).toHaveValue("0");
  await expect(page.locator(".cw-stage .view-space")).toHaveAttribute("data-selected", "0");
});

test("a selected craft moves with the drag and stops in reduced motion", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "WebGL is drawn in Chromium here");
  await page.goto(`${URL}?with=none`);
  await expect(hero(page)).toHaveAttribute("data-state", "3d", { timeout: 90_000 });
  await hero(page).focus();
  await page.keyboard.press("Tab");
  await expect(page.locator(".cw-stage .view-space")).toHaveAttribute("data-selected", "0");
  const canvas = hero(page).locator("canvas");
  await expect(canvas).toHaveAttribute("data-craft", /,/);
  const angle = await canvas.evaluate((node) => Number((node as HTMLCanvasElement).dataset.azimuth ?? "0"));
  const dragged = await canvas.evaluate((node) => {
    const spot = (node as HTMLCanvasElement).dataset.craft ?? "";
    const [minX, minY, maxX, maxY] = spot.split(",").map(Number);
    const width = node.clientWidth;
    const height = node.clientHeight;
    const x0 = Math.max(8, minX);
    const y0 = Math.max(8, minY);
    const x1 = Math.min(width - 8, maxX);
    const y1 = Math.min(height - 8, maxY);
    if (!(x1 > x0 && y1 > y0)) return spot;
    const rect = node.getBoundingClientRect();
    const fire = (type: string, x: number, y: number) =>
      node.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, clientX: rect.left + x, clientY: rect.top + y, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1 }));
    const x = (x0 + x1) / 2;
    const y = (y0 + y1) / 2;
    fire("pointerdown", x, y);
    fire("pointermove", Math.min(width - 8, x + 120), y);
    fire("pointerup", Math.min(width - 8, x + 120), y);
    return "ok";
  });
  expect(dragged).toBe("ok");
  // The suite asks for reduced motion, so the craft stays where it is let go. The coast itself is the unit test. Here the drag has to move the craft and leave the angle alone.
  await expect.poll(() => canvas.evaluate((node) => Number((node as HTMLCanvasElement).dataset.moves ?? "0"))).toBeGreaterThan(0);
  await expect.poll(() => canvas.evaluate((node) => Number((node as HTMLCanvasElement).dataset.thrown ?? "0"))).toBeGreaterThan(1);
  await expect(canvas).toHaveAttribute("data-drift", "0");
  const later = await canvas.evaluate((node) => Number((node as HTMLCanvasElement).dataset.azimuth ?? "0"));
  expect(Math.abs(later - angle)).toBeLessThan(1);
});

test("a fast throw stays under the cap and is still moving ten seconds later", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "WebGL is drawn in Chromium here");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(`${URL}?with=none&spin=still`);
  await expect(hero(page)).toHaveAttribute("data-state", "3d", { timeout: 90_000 });
  await expect.poll(() => canvasOf(page)).toEqual({ float: "on", plinth: "off" });
  await hero(page).focus();
  await page.keyboard.press("Tab");
  await expect(page.locator(".cw-stage .view-space")).toHaveAttribute("data-selected", "0");
  const canvas = hero(page).locator("canvas");
  await expect.poll(() => canvas.evaluate((node) => (node as HTMLCanvasElement).dataset.craft ?? "")).not.toBe("");
  const dragged = await canvas.evaluate((node) => {
    const canvas = node as HTMLCanvasElement;
    const spot = canvas.dataset.craft ?? "";
    const [minX = 0, minY = 0, maxX = 0, maxY = 0] = spot.split(",").map(Number);
    const width = node.clientWidth;
    const rect = node.getBoundingClientRect();
    const x = Math.max(8, (minX + maxX) / 2);
    const y = Math.max(8, (minY + maxY) / 2);
    const fire = (type: string, px: number, py: number) =>
      node.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, clientX: rect.left + px, clientY: rect.top + py, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1 }));
    fire("pointerdown", x, y);
    fire("pointermove", Math.min(width - 8, x + 240), y);
    fire("pointerup", Math.min(width - 8, x + 240), y);
    return canvas.dataset.hit ?? "";
  });
  expect(dragged).not.toBe("miss");
  await expect.poll(() => canvas.evaluate((node) => Number((node as HTMLCanvasElement).dataset.drift ?? "0"))).toBeGreaterThan(0);
  const speed = await canvas.evaluate((node) => {
    const el = node as HTMLCanvasElement;
    return { drift: Number(el.dataset.drift ?? "0"), cap: Number(el.dataset.driftCap ?? "0"), x: Number(el.dataset.driftX ?? "0") };
  });
  expect(speed.drift).toBeLessThanOrEqual(speed.cap + 0.01);
  expect(speed.x).toBeGreaterThan(0);
  await page.waitForTimeout(10_000);
  const later = await canvas.evaluate((node) => {
    const el = node as HTMLCanvasElement;
    return { drift: Number(el.dataset.drift ?? "0"), x: Number(el.dataset.driftX ?? "0") };
  });
  expect(later.drift).toBeGreaterThan(0);
  expect(later.x).toBeGreaterThan(0);
});

test("picking Mars replaces the Earth", async ({ page }) => {
  await page.goto(`${URL}?background=mars&with=none`);
  await expect(page.locator("html")).toHaveAttribute("data-ready", "true");
  await expect(page.locator('[data-testid="earth"]')).toBeHidden();
  await expect.poll(() => page.locator('[data-testid="sky"]').getAttribute("data-draws"), { timeout: 30_000 }).toBe("mars");
  await page.locator('[data-testid="background-earth"]').click();
  await expect(page.locator('[data-testid="earth"]')).toBeHidden();
  await expect(hero(page)).toHaveAttribute("world", "earth");
  await expect.poll(() => new globalThis.URL(page.url()).searchParams.get("background")).toBeNull();
});

test("Ground puts a plinth under a craft that flies in space", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "WebGL is drawn in Chromium here");
  await page.goto(`${URL}?rocket=fleet-ship-01&variant=hanabusa&with=none&place=ground`);
  await expect(hero(page)).toHaveAttribute("data-state", "3d", { timeout: 90_000 });
  await expect.poll(() => canvasOf(page), { timeout: 30_000 }).toEqual({ float: "off", plinth: "on" });
});
