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
  for (const name of ["angle", "tilt", "roll"]) {
    await view.getByTestId(`ring-${name}`).evaluate((ring) => {
      const { left, top, width, height } = ring.getBoundingClientRect();
      const x = left + width / 2;
      const y = top + height / 2;
      const r = width / 2 - 2;
      const send = (type: string, clientX: number, clientY: number) =>
        ring.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: "mouse", clientX, clientY, bubbles: true }));
      send("pointerdown", x + r, y);
      send("pointermove", x, y + r);
      send("pointerup", x, y + r);
    });
    await expect(field(page, name)).toHaveValue("90");
  }
  await expect(field(page, "x")).toHaveValue("0");
  await expect(field(page, "y")).toHaveValue("0");
  await expect(view).toHaveAttribute("data-selected", "0");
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
