import { expect, type Page } from "@playwright/test";
import { test } from "./base.ts";

const lineup = "/uchusen-rockets/compare.html?layout=lineup&turn=0";
const field = (page: Page, name: string) => page.getByTestId(`craft-${name}`);

async function row(page: Page) {
  await page.goto(lineup);
  await expect(page.getByTestId("cmp-lineup")).toHaveAttribute("data-count", "3");
  const view = page.getByTestId("cmp-view");
  await view.focus();
  return view;
}

test("the keys edit one ship, and a shared address restores its place, angles and spin", async ({ page }) => {
  const view = await row(page);
  await page.keyboard.press("Tab");
  await expect(view).toHaveAttribute("data-selected", "0");
  await page.keyboard.press("Tab");
  await expect(view).toHaveAttribute("data-selected", "1");
  await page.keyboard.press("ArrowRight");
  const step = Number(await field(page, "x").inputValue());
  expect(step).toBeGreaterThan(0);
  await page.keyboard.press("Home");
  await page.keyboard.press("Shift+ArrowRight");
  expect(Number(await field(page, "x").inputValue())).toBeCloseTo(10 * step, 2);
  await page.keyboard.press("Alt+ArrowRight");
  await page.keyboard.press("Alt+ArrowUp");
  await page.keyboard.press("Alt+Shift+ArrowLeft");
  await field(page, "z").fill("8.5");
  await field(page, "look").selectOption("line");
  await field(page, "spin").selectOption("long");
  await field(page, "speed").selectOption("2");
  await page.keyboard.press("Escape");
  await expect(view).not.toHaveAttribute("data-selected");
  await expect.poll(() => new URL(page.url()).searchParams.get("poses")).toContain("long~2~line");
  await page.reload();
  await expect(page.getByTestId("cmp-lineup")).toHaveAttribute("data-count", "3");
  await view.focus();
  await page.keyboard.press("Tab");
  await expect(field(page, "x")).toHaveValue("0");
  await expect(field(page, "roll")).toHaveValue("0");
  await page.keyboard.press("Tab");
  await expect(field(page, "z")).toHaveValue("8.5");
  await expect(field(page, "angle")).toHaveValue("1");
  await expect(field(page, "tilt")).toHaveValue("1");
  await expect(field(page, "roll")).toHaveValue("-1");
  await expect(field(page, "spin")).toHaveValue("long");
  await expect(field(page, "speed")).toHaveValue("2");
  await page.keyboard.press("Home");
  await expect(field(page, "x")).toHaveValue("0");
  await expect(field(page, "angle")).toHaveValue("0");
  await expect(field(page, "spin")).toHaveValue("long");
  await page.keyboard.press("Shift+Tab");
  await expect(view).toHaveAttribute("data-selected", "0");
  await page.keyboard.press("Shift+Tab");
  await expect(view).toHaveAttribute("data-selected", "2");
  await page.keyboard.press("Tab");
  await expect(view).toHaveAttribute("data-selected", "0");
  await page.keyboard.press("Enter");
  await expect(field(page, "name")).toBeFocused();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Tab");
  await expect(view).not.toBeFocused();
});

test("each rotation ring changes its own angle without moving the ship", async ({ page }) => {
  const view = await row(page);
  await page.keyboard.press("Tab");
  await view.locator('.picker-frame button[data-act="fold"]').click();
  const rings = view.locator(".craft-rings");
  await rings.scrollIntoViewIfNeeded();
  const box = await rings.boundingBox();
  expect(box).not.toBeNull();
  const x = box!.x + box!.width / 2;
  const y = box!.y + box!.height / 2;
  for (const name of ["angle", "tilt", "roll"]) {
    const ring = await view.getByTestId(`ring-${name}`).boundingBox();
    const r = ring!.width / 2 - 4;
    await page.mouse.move(x + r, y);
    await page.mouse.down();
    await page.mouse.move(x, y + r);
    await page.mouse.up();
    expect(Math.abs(Number(await field(page, name).inputValue()) - 90)).toBeLessThan(4);
  }
  await expect(field(page, "x")).toHaveValue("0");
  await expect(field(page, "y")).toHaveValue("0");
  await expect(view).toHaveAttribute("data-selected", "0");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 10, y);
  await page.mouse.up();
  expect(Number(await field(page, "x").inputValue())).toBeGreaterThan(0);
});

test("a fleet swap carries the edited pose to the other slot", async ({ page }) => {
  const view = await row(page);
  await page.keyboard.press("Tab");
  await field(page, "x").fill("10");
  await field(page, "name").selectOption("fleet-ship-03");
  await expect(field(page, "x")).toHaveValue("0");
  await view.focus();
  await page.keyboard.press("Tab");
  await expect(field(page, "name")).toHaveValue("fleet-ship-01");
  await expect(field(page, "x")).toHaveValue("10");
});

test("the companion menu leaves out the primary rocket", async ({ page }) => {
  await page.goto("/uchusen-rockets/?beside=saturn-v:saturn-v");
  const hero = page.locator("#hero");
  await expect(hero).toHaveAttribute("beside", "saturn-v:saturn-v");
  await hero.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(field(page, "name")).toHaveValue("saturn-v");
  await expect(field(page, "name").locator('option[value="starship"]')).toHaveCount(0);
});

test("the Card and the Docked panel share one berth through reload", async ({ page }) => {
  await page.goto("/uchusen-rockets/?rocket=fleet-ship-01&variant=hanabusa");
  const hero = page.locator("#hero");
  await expect(hero).toHaveAttribute("docked", "");
  await hero.focus();
  await page.keyboard.press("Tab");
  await field(page, "dock-crew-s").selectOption("dragon");
  await expect(page.getByTestId("docked-crew-s-dragon")).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => new URL(page.url()).searchParams.get("docked")).toBe("dragon@crew-s");
  await page.keyboard.press("Escape");
  await page.getByTestId("panel-docked").click();
  await page.getByTestId("docked-crew-s-none").click();
  await expect.poll(() => new URL(page.url()).searchParams.get("docked")).toBeNull();
  await page.reload();
  await expect(hero).toHaveAttribute("docked", "");
  await hero.focus();
  await page.keyboard.press("Tab");
  await expect(field(page, "dock-crew-s")).toHaveValue("");
});

test("a tap selects, two fingers roll the ship and a tap on empty space clears it", async ({ page }) => {
  const view = await row(page);
  const ship = page.getByTestId("cmp-lineup").locator('[data-craft="0"]');
  await expect(ship).toBeVisible();
  const box = await ship.boundingBox();
  expect(box).not.toBeNull();
  const x = box!.x + box!.width / 2;
  const y = box!.y + box!.height / 2;
  await view.evaluate((node, { x, y }) => {
    const touch = (type: string, pointerId: number, clientX: number, clientY: number) =>
      node.dispatchEvent(new PointerEvent(type, { pointerId, clientX, clientY, pointerType: "touch", bubbles: true, composed: true, button: 0 }));
    touch("pointerdown", 1, x, y);
    touch("pointerup", 1, x, y);
    touch("pointerdown", 1, x - 3, y);
    touch("pointerdown", 2, x + 3, y);
    touch("pointermove", 2, x - 3, y + 6);
    touch("pointerup", 2, x - 3, y + 6);
    touch("pointerup", 1, x - 3, y);
  }, { x, y });
  await expect(view).toHaveAttribute("data-selected", "0");
  await expect(field(page, "roll")).toHaveValue("90");
  await expect(field(page, "x")).toHaveValue("0");
  await view.evaluate((node) => {
    const { left, top } = node.getBoundingClientRect();
    for (const type of ["pointerdown", "pointerup"]) {
      node.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: left + 2, clientY: top + 2, pointerType: "touch", bubbles: true, button: 0 }));
    }
  });
  await expect(view).not.toHaveAttribute("data-selected");
  await expect(field(page, "roll")).toHaveCount(0);
});

for (const name of ["index", "fleet-db"]) {
  test(`the ${name} stage opens the craft's properties and applies an edit live`, async ({ page }) => {
    await page.goto(`/uchusen-rockets/${name}.html`);
    const hero = page.locator("#hero");
    await expect(hero).toHaveAttribute("data-view-stage", "");
    await hero.focus();
    await page.keyboard.press("Tab");
    await expect(page.getByTestId("ship-picker-window")).toHaveAttribute("open", "");
    await field(page, "angle").fill("25");
    await expect.poll(() => new URL(page.url()).searchParams.get("poses")).toContain("~25~");
    await page.keyboard.press("Escape");
    await expect(field(page, "angle")).toHaveCount(0);
  });
}
