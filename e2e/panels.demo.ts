// The choices under Maker, Rocket and Variant are one group at a time. The tab is kept in the address.
import { expect } from "@playwright/test";
import { test } from "./base.ts";
import { openPanel } from "./picker.ts";

const URL = "/uchusen-rockets/";

test("a link to the facts opens the panel that contains them", async ({ page }) => {
  await page.goto(`${URL}?picker=off&look=line#facts`);
  await expect(page.getByTestId("panel-facts")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("facts")).toBeVisible();
});

test("the rocket tabs work from the keyboard and the long list can be searched", async ({ page }) => {
  await page.goto(`${URL}?picker=off&look=line`);
  const look = page.getByTestId("panel-look");
  const choose = page.getByTestId("panel-choose");
  const facts = page.getByTestId("panel-facts");
  await expect(look).toHaveAttribute("aria-controls", "group-look");
  await look.press("Home");
  await expect(choose).toBeFocused();
  await expect(choose).toHaveAttribute("aria-selected", "true");
  await expect(look).toHaveAttribute("tabindex", "-1");
  await page.getByTestId("makers").selectOption("fleet");
  const search = page.locator('[data-panel="choose"] input[type="search"]').first();
  await search.fill("Miyamoto");
  await expect(page.getByTestId("rocket-fleet-ship-03")).toBeVisible();
  await expect(page.getByTestId("rocket-fleet-ship-01")).toBeHidden();
  await search.clear();
  await expect(page.getByTestId("rocket-fleet-ship-01")).toBeVisible();
  await choose.press("ArrowLeft");
  await expect(facts).toBeFocused();
  await expect(page.getByTestId("facts")).toBeVisible();
  await expect(page.getByTestId("makers")).toBeHidden();
  await expect(page).toHaveURL(/panel=facts/);
  await page.reload();
  await expect(facts).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("makers")).toHaveValue("fleet");
  await facts.press("ArrowRight");
  await expect(choose).toBeFocused();
  await choose.press("End");
  await expect(facts).toBeFocused();
});

test("one group shows at a time, and the tab is kept in the address", async ({ page }) => {
  await page.goto(`${URL}?rocket=fleet-ship-01&variant=hanabusa`);
  await openPanel(page, "choose");
  await expect(page.getByTestId("makers")).toBeVisible();
  await expect(page.getByTestId("makers")).toHaveValue("fleet");
  await expect(page.locator('[data-testid="rocket-fleet-ship-01"]')).toBeVisible();
  await expect(page.locator('[data-testid="variant-hanabusa"]')).toBeVisible();
  await openPanel(page, "look");
  await expect(page.getByTestId("makers")).toBeHidden();
  await expect(page.locator('[data-testid="panel-look"]')).toHaveAttribute("aria-selected", "true");
  const look = page.getByTestId("panel-parts");
  await expect(look).toHaveAttribute("data-lit", "true");
  const selected = await look.evaluate((node) => getComputedStyle(node).backgroundColor);
  await expect(page.getByTestId("panel-background")).not.toHaveCSS("background-color", selected);
  await expect(page.locator('[data-testid="look-line"]')).toBeVisible();
  await expect(page.locator('[data-testid="background-none"]')).toBeHidden();
  await expect(page.locator('[data-testid="panel-lights"]')).toBeVisible();
  await expect(page.locator('[data-testid="panel-docked"]')).toBeVisible();
  await expect(page.locator('[data-testid="lights-off"]')).toBeHidden();
  await page.locator('[data-testid="panel-lights"]').click();
  await expect(page.locator('[data-testid="lights-off"]')).toBeVisible();
  await expect(page.locator('[data-testid="lights-running"]')).toBeVisible();
  await expect(page.locator('[data-testid="lights-all"]')).toBeVisible();
  await expect(page.locator('[data-testid="engines-off"]')).toBeHidden();
  await page.locator('[data-testid="panel-look"]').click();
  await expect(page.locator('[data-testid="engines-off"]')).toBeVisible();
  await expect(page.locator('[data-testid="panel-motion"]')).toBeVisible();
  await expect(page.locator('[data-testid="panel-build"]')).toBeVisible();

  await page.locator('[data-testid="panel-background"]').click();
  await expect(page.locator('[data-testid="background-none"]')).toBeVisible();
  await expect(page.locator('[data-testid="look-line"]')).toBeHidden();
  await expect.poll(() => new globalThis.URL(page.url()).searchParams.get("panel")).toBe("background");
  await page.reload();
  await expect(page.locator('[data-testid="panel-background"]')).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("panel-background")).toHaveAttribute("data-lit", "true");
  await expect(page.getByTestId("panel-background")).toHaveCSS("background-color", selected);
  await expect(look).toHaveAttribute("data-lit", "false");
  await expect(look).not.toHaveCSS("background-color", selected);
  await expect(page.locator('[data-testid="background-earth"]')).toBeVisible();

  await page.locator('[data-testid="panel-look"]').click();
  await expect.poll(() => new globalThis.URL(page.url()).searchParams.get("panel")).toBeNull();
  await expect(page.locator('[data-testid="look-line"]')).toBeVisible();
});

test("a craft with no build and no moving parts hides those tabs", async ({ page }) => {
  await page.goto(`${URL}?rocket=starship&variant=v3`);
  await expect(page.locator('[data-testid="panel-build"]')).toBeHidden();
  await expect(page.locator('[data-testid="panel-motion"]')).toBeHidden();
  await expect(page.locator('[data-testid="panel-lights"]')).toBeHidden();
  await expect(page.locator('[data-testid="panel-docked"]')).toBeHidden();
  await expect(page.locator('[data-testid="panel-look"]')).toBeVisible();
  await expect(page.locator('[data-testid="panel-background"]')).toBeVisible();
});
