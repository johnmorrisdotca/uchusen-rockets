// What the demo says about the SPX fleet: the Maker row and the Made by line read "SPX" for every fleet ship, the Rocket list holds the ships by their registry names with a provisional name and registry for Parasol, and the first tab of a ship's panel under the 3D view is drawn, not a blank pill.
import { expect, type Page } from "@playwright/test";
import { test } from "./base.ts";
import { ROCKETS } from "../src/rockets.ts";
import { foldPicker, selectMaker } from "./picker.ts";

const URL = "/uchusen-rockets/";
const SHIPS = ["fleet-ship-01", "fleet-kyotori", "fleet-parasol", "fleet-ship-03", "fleet-ship-ariake", "fleet-kaminari", "fleet-emiake", "fleet-romaryu"] as const;
/** What the Rocket row lists for SPX, in the registry's order: the ships, the small craft, and the repair drone. Kit boxes stay off it. */
const LISTED = ["fleet-ship-01", "fleet-kyotori", "fleet-parasol", "fleet-atc", "fleet-drone", "fleet-ship-03", "fleet-ship-ariake", "fleet-kaminari", "fleet-emiake", "fleet-romaryu"] as const;
const names = LISTED.map((id) => ROCKETS[id].name);

const listed = (page: Page) => page.locator('#rocket-choices button:visible').allTextContents();

/** The selected maker, waited for: the row is built after the page's load event, so a read straight after `goto` or a click can come before it holds this ship. */
const makerIsSpx = (page: Page) => expect(page.locator('#makers option:checked')).toHaveText(["SPX"], { timeout: 30_000 });

for (const id of SHIPS) {
  test(`the Maker row and the Made by line read SPX for ${id} opened by address`, async ({ page }) => {
    await page.goto(`${URL}?rocket=${id}`);
    await makerIsSpx(page);
    await expect(page.locator("#facts")).toContainText(/Made by\s*SPX/i);
    await expect(page.locator("#facts")).not.toContainText("SpaceX");
  });
}

test("the Maker row and the Made by line read SPX for every fleet ship chosen from the list", async ({ page }) => {
  await page.goto(URL);
  for (const id of SHIPS) {
    await selectMaker(page, "fleet");
    await page.locator(`[data-testid="rocket-${id}"]`).click();
    await makerIsSpx(page);
    await expect(page.locator("#facts"), id).toContainText(/Made by\s*SPX/i);
    await expect(page.locator("#facts"), id).not.toContainText("SpaceX");
  }
});

test("the Rocket list under SPX holds the fleet ships by their registry names, with a provisional name and registry for Parasol, on the demo and on the code builder", async ({ page }) => {
  await page.goto(URL);
  await foldPicker(page);
  await selectMaker(page, "fleet");
  const got = await listed(page);
  expect(got.every((name) => !name.startsWith("Fleet "))).toBe(true);
  expect(got).toEqual(names);
  expect(got.find((name) => name.includes("Parasol"))).toMatch(/placeholder.*SPX-\?\?\?.*placeholder/);
  await page.goto(`${URL}builder.html`);
  await expect(page.locator("html")).toHaveAttribute("data-ready", "true");
  await foldPicker(page);
  await page.getByTestId("picker-inline").click();
  await page.getByTestId("pick-kind-fleet").click();
  await expect(page.locator("#ship-choice .pk-craft > span:last-child")).toHaveText(names);
  expect(names.join(" ")).toContain("Miyamoto, SPX-452");
});

/** The spread of light in the middle of a picture of the tab: a pill whose fill and words are one colour has none. */
async function spread(page: Page, png: Buffer): Promise<number> {
  const scratch = await page.context().newPage();
  try {
    return await scratch.evaluate(async (base64) => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const draw = canvas.getContext("2d")!;
      draw.drawImage(image, 0, 0);
      const inset = Math.round(Math.min(image.width, image.height) * 0.25);
      const { data } = draw.getImageData(inset, inset, image.width - 2 * inset, image.height - 2 * inset);
      let low = 255;
      let high = 0;
      for (let i = 0; i < data.length; i += 4) {
        const light = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        low = Math.min(low, light);
        high = Math.max(high, light);
      }
      return high - low;
    }, png.toString("base64"));
  } finally {
    await scratch.close();
  }
}

for (const scheme of ["dark", "light"] as const) {
  test(`the chosen tab of a ship's panel under the 3D view is readable in the ${scheme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(`${URL}?rocket=fleet-kaminari`);
    await foldPicker(page);
    const tab = page.locator("#hero").locator('.panel [role="tab"][aria-selected="true"]');
    await expect(tab).toHaveText("Specification", { timeout: 60_000 });
    await tab.scrollIntoViewIfNeeded();
    expect(await spread(page, await tab.screenshot())).toBeGreaterThan(80);
    await page.locator("#hero").locator('.panel [data-tab="history"]').click();
    const next = page.locator("#hero").locator('.panel [role="tab"][aria-selected="true"]');
    await expect(next).toHaveText("History");
    expect(await spread(page, await next.screenshot())).toBeGreaterThan(80);
  });
}
