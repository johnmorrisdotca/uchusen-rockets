// The cameras on the hull: every rocket that has them offers them on its page, the picture rides with the part, and the flight page has them for both of its pictures.
import { type Page, expect as plainExpect } from "@playwright/test";
import { hullCameras } from "../src/data/hullCameras.ts";
import type { UchusenRocket } from "../src/element.ts";
import type { UchusenReplay } from "../src/replay/element.ts";
import { test } from "./base.ts";

// drawn in software, a picture can take many seconds to come
const expect = plainExpect.configure({ timeout: 60_000 });
const URL = "/uchusen-rockets/";
const button = (page: Page, id: string) => page.locator(`[data-testid="aboard-${id}"]`);
const canvas = (page: Page) => page.locator("#hero").locator("canvas.canvas");

test.beforeEach(({ browserName }, info) => {
  test.skip(browserName !== "chromium" || info.project.name !== "chromium-desk", "the same code everywhere: played once, in the desk Chromium");
});

test("a rocket is seen from any camera on its hull, through its launch, and the address keeps which", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`${URL}?rocket=falcon-9&variant=block-5&spin=still`);
  await expect.poll(() => page.locator("#hero").evaluate((node) => (node as UchusenRocket).state)).toBe("3d");
  await page.locator('[data-testid="panel-aboard"]').click();
  await expect(button(page, "none")).toHaveAttribute("aria-pressed", "true");
  // those that look away from the craft would see nothing here
  const cameras = hullCameras("falcon-9", "block-5").filter(({ away }) => !away);
  await expect(page.locator("#aboard button")).toHaveText(["From outside", ...cameras.map(({ basis, name }) => `${basis === "known" ? "●" : "○"} ${name.en}`)]);
  await button(page, "first-stage-down").click();
  await expect(canvas(page)).toHaveAttribute("data-aboard", "");
  await expect(page).toHaveURL(/aboard=first-stage-down/);
  await expect(page.locator('[data-testid="aboard-note"]')).toHaveText(`● Real camera: ${cameras[0]!.fact!.en}`);
  // the launch goes on under it, and it stays
  await page.locator("#hero").evaluate((node) => (node as UchusenRocket).seek(3.5));
  await expect(canvas(page)).toHaveAttribute("data-phase", "meco");
  await expect(canvas(page)).toHaveAttribute("data-aboard", "");
  // a part shown alone has only its own cameras
  await page.locator('[data-testid="panel-look"]').click();
  await page.locator('[data-testid="show-second-stage"]').click();
  await page.locator('[data-testid="panel-aboard"]').click();
  await expect(button(page, "first-stage-down")).toHaveCount(0);
  await expect(button(page, "none")).toHaveAttribute("aria-pressed", "true");
  await expect(canvas(page)).not.toHaveAttribute("data-aboard");
  await expect(page).not.toHaveURL(/aboard=/);
  expect(errors).toEqual([]);
});

test("a shared address opens on the hull, and a craft with no such camera has no tab for it", async ({ page }) => {
  await page.goto(`${URL}?rocket=starship&variant=v3&spin=still&panel=aboard&aboard=grid-fin&lang=ja`);
  await expect(canvas(page)).toHaveAttribute("data-aboard", "");
  await expect(button(page, "grid-fin")).toHaveAttribute("aria-pressed", "true");
  await expect(button(page, "none")).toHaveText("外から");
  await page.goto(`${URL}?rocket=hubble&panel=aboard`);
  await expect(page.locator('[data-testid="panel-look"]')).toHaveAttribute("aria-selected", "true");
  await expect(page.locator('[data-testid="panel-aboard"]')).toBeHidden();
});

test("on the flight page each picture has the cameras of its own craft", async ({ page }) => {
  await page.goto(`${URL}replay.html?play=0&t=200&camera=board`);
  const replay = page.locator('[data-testid="replay"]');
  const read = <T>(what: (node: UchusenReplay) => T): Promise<T> => replay.evaluate(what as never) as Promise<T>;
  const row = page.locator('[data-testid="hull"]');
  await expect(row.locator("button")).toHaveCount(hullCameras("starship", "v3").filter(({ slot }) => slot === "ship").length);
  await row.locator("button", { hasText: "Ship's engines" }).click();
  await expect(page).toHaveURL(/camera=board(:|%3A)ship-engines/);
  await expect(replay.locator(".lens b")).toHaveText("Ship's engines");
  await expect(replay.locator(".lens span").first()).toHaveText("○ A place we chose");
  await replay.locator(".inset").focus();
  await replay.locator(".tools select").selectOption("board:chine");
  await expect(replay.locator(".inset > small")).toContainText("Side cover, looking up");
  await expect(page).toHaveURL(/second-camera=board(:|%3A)chine/);
  // each goes with its craft when the two change places
  await replay.locator(".swap").click();
  await expect.poll(() => read((node) => `${node.follow} ${node.getAttribute("camera")} ${node.getAttribute("second-camera")}`)).toBe("booster board:chine board:ship-engines");
  await expect(row.locator("button")).toHaveCount(hullCameras("starship", "v3").filter(({ slot }) => slot === "booster").length);
  await page.locator('[data-testid="camera"]').locator("button", { hasText: "Chase" }).click();
  await expect(row).toBeHidden();
});
