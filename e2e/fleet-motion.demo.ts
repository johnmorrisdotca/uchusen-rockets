// The fleet ships' moving parts: with Motion on the rings of Hanabusa turn, drawn at most thirty times a second; with it off, or for a reader who asked for reduced motion, they stand still and nothing draws; out of sight or on a hidden
// tab nothing draws either. The Motion choice is kept in the address.
import { expect as plainExpect, type Page } from "@playwright/test";
import { test } from "./base.ts";
import { expectFlatCount } from "./still.ts";

const expect = plainExpect.configure({ timeout: 60_000 });
const ROOT = "/uchusen-rockets/";
const hero = (page: Page) => page.locator('[data-testid="hero"]');
const canvasData = (page: Page, key: string) => hero(page).evaluate((node, name) => (node as HTMLElement).shadowRoot?.querySelector("canvas")?.dataset[name] ?? "", key);
const drawn = async (page: Page) => Number(await canvasData(page, "frames")) || 0;
/** Only the motion should draw: the view's own controls and spin stand down. */
const quiet = async (page: Page) => {
  await page.locator('[data-testid="view-bar"]').evaluate((node) => (node as HTMLElement & { pause(): void }).pause());
  await hero(page).evaluate((node) => {
    (node as HTMLElement & { drive(choice: null): void }).drive(null);
    node.setAttribute("spin", "off");
  });
};
const stand = async (page: Page, query: string) => {
  await page.goto(`${ROOT}?rocket=fleet-ship-01&variant=hanabusa&look=painted${query}`);
  await expect.poll(() => canvasData(page, "frames"), { timeout: 90_000 }).not.toBe("");
  await quiet(page);
};

test.beforeEach(({ browserName }, info) => {
  test.skip(browserName !== "chromium" || info.project.name !== "chromium-desk", "WebGL is drawn in the desk Chromium here");
});

test.describe("motion on", () => {
  test.use({ reducedMotion: "no-preference" });

  test("Hanabusa's rings turn, drawn at most thirty times a second", async ({ page }) => {
    await stand(page, "&motion=on");
    await expect(hero(page)).toHaveAttribute("data-motion", "on");
    await expect.poll(() => canvasData(page, "motionAngle"), { timeout: 90_000 }).not.toBe("");
    const a0 = Number(await canvasData(page, "motionAngle"));
    const f0 = await drawn(page);
    const t0 = Date.now();
    // A painted frame of this ship can take longer than a few seconds when the machine is busy. Wait until the ring has moved, then check the rate.
    await expect.poll(() => canvasData(page, "motionAngle"), { timeout: 60_000 }).not.toBe(a0.toFixed(1));
    const seconds = (Date.now() - t0) / 1000;
    expect((await drawn(page)) - f0).toBeLessThanOrEqual(Math.ceil(30 * seconds) + 3);
    expect(await canvasData(page, "motion")).toBe("1x");
  });

  test("ten times faster turns it ten times as far", async ({ page }) => {
    await stand(page, "&motion=fast");
    await expect(hero(page)).toHaveAttribute("data-motion", "fast");
    await expect.poll(() => canvasData(page, "motion"), { timeout: 90_000 }).toBe("10x");
  });

  test("off, it stands at rest and draws nothing once settled", async ({ page }) => {
    await stand(page, "&motion=off");
    await expect(hero(page)).toHaveAttribute("data-motion", "off");
    await expect.poll(async () => {
      const mark = await drawn(page);
      await page.waitForTimeout(1000);
      return (await drawn(page)) - mark;
    }, { timeout: 90_000 }).toBe(0);
    expect(await canvasData(page, "motionAngle")).toBe("");
  });

  test("a hidden tab draws nothing, and the rings go on when it is back", async ({ page }) => {
    await stand(page, "&motion=on");
    await expect.poll(() => canvasData(page, "motionAngle"), { timeout: 90_000 }).not.toBe("");
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expectFlatCount(page, () => drawn(page), "a hidden tab draws nothing");
    const mark = await drawn(page);
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect.poll(() => drawn(page), { timeout: 60_000 }).toBeGreaterThan(mark);
  });

  test("the Motion choice is kept in the address, and the Speed choice goes with it", async ({ page }) => {
    await page.goto(`${ROOT}?rocket=fleet-ship-01&variant=hanabusa`);
    await page.locator('[data-testid="panel-motion"]').click();
    await page.locator('[data-testid="motion-off"]').click();
    await expect(hero(page)).toHaveAttribute("motion", "off");
    await expect.poll(() => new URL(page.url()).searchParams.get("motion")).toBe("off");
    await page.locator('[data-testid="motion-on"]').click();
    await page.locator('[data-testid="motion-fast"]').click();
    await expect(hero(page)).toHaveAttribute("motion", "fast");
    await expect.poll(() => new URL(page.url()).searchParams.get("motion")).toBe("fast");
    await expect(page.locator('[data-testid="motion-note"]')).toContainText("3.43 rpm");
    await page.goto(`${ROOT}?rocket=starship`);
    await expect(page.locator("#motion-field")).toBeHidden();
  });

  for (const alternating of [false, true]) {
    test(`a chute keeps turning while the Sun ${alternating ? "disappears and returns" : "changes direction"} on successive draws`, async ({ page }) => {
      await page.goto(`${ROOT}?rocket=fleet-kaminari&variant=fleet-kaminari-ring-open&show=chute&look=line&spin=still&motion=off&lights=off&sun-track=off`);
      await expect(hero(page)).toHaveAttribute("data-state", "3d", { timeout: 90_000 });
      const angle = () => canvasData(page, "arrayAngle");
      await expect.poll(angle).toBe("0.00,0.00");
      await quiet(page);
      const during = await hero(page).evaluate(async (node, alternate) => {
        node.setAttribute("sun", "1,0,0");
        node.setAttribute("sun-track", "on");
        for (let i = 1; i <= 12; i++) {
          await new Promise<void>((resolve) => node.addEventListener("uchusen-draw", () => resolve(), { once: true }));
          if (alternate && i % 2 === 1) node.removeAttribute("sun");
          else node.setAttribute("sun", alternate ? "1,0,0" : `1,0,${i / 100}`);
        }
        return Number(node.shadowRoot?.querySelector("canvas")?.dataset.arrayAngle?.split(",")[0]);
      }, alternating);
      expect(during).toBeGreaterThan(0);
      await hero(page).evaluate((node) => node.setAttribute("sun", "1,0,0"));
      await expect.poll(angle).toBe("90.00,0.00");
      await expectFlatCount(page, () => drawn(page), "the chute rests once it faces the Sun");
    });
  }

  test("a solar kit tracks the light, holds its angle on request, and keeps the choice in the address", async ({ page }) => {
    await page.goto(`${ROOT}?rocket=fleet-ship-03&variant=miyamoto-rollout&show=kit&look=line&motion=off&lights=off&sun-track=off`);
    const angle = () => canvasData(page, "arrayAngle");
    await expect.poll(angle).toBe("0.00,0.00");
    await quiet(page);
    await page.getByTestId("panel-motion").click();
    await page.getByTestId("sun-track-on").click();
    await expect(hero(page)).toHaveAttribute("sun-track", "on");
    await expect.poll(angle).not.toBe("0.00,0.00");

    await hero(page).evaluate((node) => node.setAttribute("sun", "0,1,0"));
    await expect.poll(angle).toBe("0.00,90.00");
    await expectFlatCount(page, () => drawn(page), "tracking needs no draws once the array faces the Sun");

    await page.getByTestId("sun-track-off").click();
    await expect.poll(() => new URL(page.url()).searchParams.get("sun-track")).toBe("off");
    await hero(page).evaluate((node) => node.setAttribute("sun", "1,0,0"));
    await expectFlatCount(page, () => drawn(page), "an array held in place does not follow a new Sun");
    expect(await angle()).toBe("0.00,90.00");
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("asked to move, a reader who wants reduced motion still sees the rings still", async ({ page }) => {
    await stand(page, "&motion=on");
    await expect(hero(page)).toHaveAttribute("data-motion", "off");
    await expectFlatCount(page, () => drawn(page), "the rings stay still");
    expect(await canvasData(page, "motionAngle")).toBe("");
  });
});
