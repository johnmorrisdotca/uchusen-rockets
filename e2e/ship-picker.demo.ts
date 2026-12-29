// The shared ship picker floats on the Card window. layout switches Card and Browser. The choice is the page's craft.
import { expect } from "@playwright/test";
import { test } from "./base.ts";

const URL = "/uchusen-rockets/";
const OPEN = `${URL}?picker=on`;

test("the ship picker starts as its title, clear of the rocket, and shows every ship's whole name when opened", async ({ page }) => {
  await page.goto(URL);
  const frame = page.getByTestId("ship-picker-window");
  await expect(frame).not.toHaveAttribute("open", "");
  await expect(page.getByTestId("ship-picker")).toBeHidden();
  const chip = (await frame.boundingBox())!;
  expect(chip.height).toBeLessThan(60);
  expect(chip.width).toBeLessThan(200);
  await frame.locator('[data-act="title"]').click();
  await expect(page.getByTestId("ship-picker")).toBeVisible();
  const cut = await page.locator(".pk-craft").evaluateAll((all) => all.filter((node) => node.lastElementChild!.getBoundingClientRect().bottom > node.getBoundingClientRect().bottom).map((node) => node.textContent));
  expect(cut).toEqual([]);
});

test("the ship picker is a Card window, and one attribute switches it to the Browser", async ({ page }) => {
  await page.goto(OPEN);
  const frame = page.getByTestId("ship-picker-window");
  const picker = page.getByTestId("ship-picker");
  await expect(frame).toHaveAttribute("variant", "card");
  await expect(picker).toHaveAttribute("data-layout", "browser");
  await expect(picker.locator(".pk-side")).toBeVisible();
  await expect(picker.getByTestId("ship-picker-search")).toBeVisible();
  await expect(picker.getByTestId("ship-picker-facts")).toContainText(/Starship|m/);
  await picker.evaluate((node) => node.setAttribute("layout", "card"));
  await expect(picker).toHaveAttribute("data-layout", "card");
  await expect(picker.locator(".pk-side")).toHaveCount(0);
  await expect(picker.locator(".pk-kinds")).toBeVisible();
  await picker.evaluate((node) => node.setAttribute("layout", "browser"));
  await expect(picker.locator(".pk-side")).toBeVisible();
});

test("choosing a craft in the picker puts it on the stage and in the address, and folds the picker so the craft is seen", async ({ page }) => {
  await page.goto(OPEN);
  const picker = page.getByTestId("ship-picker");
  await picker.getByTestId("pick-kind-rocket").click();
  await picker.getByTestId("pick-saturn-v").click();
  await expect(page).toHaveURL(/rocket=saturn-v/);
  await expect(page.getByTestId("hero")).toHaveAttribute("rocket", "saturn-v");
  const frame = page.getByTestId("ship-picker-window");
  await expect(frame).not.toHaveAttribute("open", "");
  await frame.locator('[data-act="title"]').click();
  await expect(picker.getByTestId("pick-saturn-v")).toHaveAttribute("aria-selected", "true");
  await expect(picker.locator(".pk-craft .craft-pic svg").first()).toBeVisible();
});

for (const name of ["builder", "embed-page"]) {
  test(`${name} shares its search and choice between the panel and window`, async ({ page }) => {
    await page.goto(`${URL}${name}.html?picker=off`);
    await page.getByTestId("picker-inline").click();
    const search = page.getByTestId("ship-picker-search");
    await search.fill("saturn");
    const frame = page.getByTestId("ship-picker-window");
    await frame.locator('[data-act="title"]').click();
    await expect(frame.locator(".pk-browser")).toBeVisible();
    await expect(search).toHaveValue("saturn");
    await frame.getByTestId("pick-saturn-v").click();
    await expect(page).toHaveURL(/rocket=saturn-v/);
    await expect(page.getByTestId("picker-inline")).toContainText("Saturn V");
    await page.reload();
    await expect(page.getByTestId("picker-inline")).toContainText("Saturn V");
  });
}
