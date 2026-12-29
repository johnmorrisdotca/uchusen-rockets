// The compare page camera: the choice is kept, open space is the default, wrap returns to the free camera, and follow selected waits until a craft is marked.
import { expect, type Page } from "@playwright/test";
import { test } from "./base.ts";
import { expectStillPicture } from "./still.ts";

const URL = "/uchusen-rockets/compare.html?with=none";

test("sky groups start on, and turning the planets off is kept in the address", async ({ page }, testInfo) => {
  await page.goto(URL);
  await expect(page.locator("html")).toHaveAttribute("data-ready", "true");
  const row = page.getByTestId("cw-groups");
  await expect(row.getByTestId("group-planets")).toHaveAttribute("aria-pressed", "true");
  await expect(row.getByTestId("group-moons")).toHaveAttribute("aria-pressed", "true");
  await expect(row.getByTestId("group-dwarfs")).toHaveAttribute("aria-pressed", "true");
  await expect(row.getByTestId("group-belts")).toHaveAttribute("aria-pressed", "true");
  await expect(row.getByTestId("group-craft")).toHaveAttribute("aria-pressed", "true");
  await row.scrollIntoViewIfNeeded();
  if (testInfo.project.name.startsWith("chromium")) await page.screenshot({ path: testInfo.outputPath("sky-groups.png") });
  await row.getByTestId("group-planets").click();
  await expect(row.getByTestId("group-planets")).toHaveAttribute("aria-pressed", "false");
  await expect.poll(() => new URLSearchParams(page.url().split("?")[1] ?? "").get("groups")).toBe("moons,dwarfs,belts,craft");
  await expect(page.locator("#hero")).toHaveAttribute("data-groups", "moons,dwarfs,belts,craft");
});

test("a click flies to that body and the address keeps the place", async ({ page }, testInfo) => {
  await page.goto(URL);
  await expect(page.locator("html")).toHaveAttribute("data-ready", "true");
  const query = (): URLSearchParams => new URLSearchParams(page.url().split("?")[1] ?? "");
  const pivot = () => page.locator("#hero").evaluate((node) => node.shadowRoot?.querySelector("canvas")?.dataset.pivot ?? "");
  const fly = async (mark: string, id: string): Promise<void> => {
    const chip = page.getByTestId(`mark-${mark}`);
    await chip.scrollIntoViewIfNeeded();
    await chip.click();
    await expect.poll(() => query().get("at")).toBe(id);
    await expect(page.locator("#hero")).toHaveAttribute("data-at", id);
    await expect(chip).toHaveAttribute("aria-pressed", "true");
  };
  const drawn = testInfo.project.name.startsWith("chromium");
  if (drawn) await expect(page.locator("#hero")).toHaveAttribute("data-state", "3d", { timeout: 90_000 });
  await fly("cmpBodyJupiter", "jupiter");
  if (drawn) {
    await expect.poll(pivot, { timeout: 30_000 }).toBe("jupiter");
    await expect.poll(() => page.locator("#hero").evaluate((node) => node.shadowRoot?.querySelector("canvas")?.dataset.moving ?? ""), { timeout: 30_000 }).toBe("false");
    if (testInfo.project.name === "chromium-desk") await page.locator("#hero").screenshot({ path: testInfo.outputPath("desk.png") });
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-ready", "true");
    await expect.poll(() => query().get("at")).toBe("jupiter");
    await expect(page.locator("#hero")).toHaveAttribute("data-at", "jupiter");
    await expect.poll(pivot, { timeout: 30_000 }).toBe("jupiter");
  }
  await fly("cmpBodyCeres", "ceres");
  await fly("cmpMarkMoon", "moon");
  await fly("cmpMarkAsteroids", "asteroids");
  await fly("cmpMarkKuiper", "kuiper");
  if (drawn) await expect.poll(pivot, { timeout: 30_000 }).toBe("kuiper");
  await page.getByTestId("mark-cmpMarkAu").click();
  await expect.poll(() => query().get("at")).toBe(null);
  await expect(page.locator("#hero")).not.toHaveAttribute("data-at");
});

test("the camera row keeps the choice, and open space is the start", async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator("html")).toHaveAttribute("data-ready", "true");
  await expect(page.getByTestId("cam-free")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("edges-open")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("turn-camera")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("hero")).toHaveAttribute("edges", "open");
  await page.getByTestId("edges-wrap").click();
  await expect(page.getByTestId("cam-free")).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/edges=wrap/);
  await page.getByTestId("cam-all").click();
  await expect(page).toHaveURL(/camera=all/);
  await expect(page).not.toHaveURL(/edges=wrap/);
  await expect(page.getByTestId("edges-wrap")).toHaveAttribute("data-unavailable", "");
  await page.getByTestId("edges-wrap").click();
  await expect(page.getByTestId("cam-free")).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/edges=wrap/);
  await page.locator("#view-bar").evaluate((node) => {
    (node as unknown as { set(value: { zoom: number }): void }).set({ zoom: 0.1 });
  });
  await expect(page.getByTestId("edges-wrap")).toBeDisabled();
  await expect(page.getByTestId("edges-open")).toHaveAttribute("aria-pressed", "true");
  await page.locator("#view-bar").evaluate((node) => {
    (node as unknown as { set(value: { zoom: number }): void }).set({ zoom: 1 });
  });
  await expect(page.getByTestId("edges-wrap")).toBeEnabled();
  await page.getByTestId("cam-follow").click();
  await expect(page).toHaveURL(/camera=follow/);
  await expect(page).not.toHaveURL(/edges=wrap/);
  await page.getByTestId("cam-selected").click();
  await expect(page.locator(".cw-stage .view-space, #hero").first()).toBeVisible();
  const hook = await page.locator("#hero").evaluate((node) => (node.parentElement?.dataset.cameraHook ?? node.dataset.cameraHook) ?? "");
  expect(hook === "waiting" || hook === "ready").toBe(true);
});

test("a marked craft is what Follow selected keeps, and the Moon mark is a distance chip", async ({ page }) => {
  await page.goto(`${URL}&camera=selected&poses=20~0~0~0~0~0`);
  await expect(page.locator("html")).toHaveAttribute("data-ready", "true");
  await page.locator("#hero").focus();
  await page.keyboard.press("Tab");
  await expect(page.locator(".cw-stage .view-space")).toHaveAttribute("data-selected", "0");
  await expect(page.locator(".cw-stage .view-space")).toHaveAttribute("data-camera-hook", "ready");
  await expect(page.locator("#hero")).toHaveAttribute("edges", "open");
  await expect(page.getByTestId("mark-cmpMarkMoon")).toBeVisible();
  if (test.info().project.name === "chromium-desk") {
    await expect.poll(async () => {
      const center = await craftCenter(page);
      return center ? Math.hypot(center.dx, center.dy) : Infinity;
    }, { timeout: 90_000 }).toBeLessThan(12);
    await expect(page.getByTestId("cw-distance")).not.toHaveText("");
  }
});

test("a phone keeps the followed craft's place in the full list", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/uchusen-rockets/compare.html?camera=follow:1&picker=off");
  const hero = page.locator("#hero");
  await expect(hero).toHaveAttribute("rocket", "saturn-v");
  await expect(hero).toHaveAttribute("data-follow", "0");
  await expect(page).toHaveURL(/camera=follow(?:%3A|:)1/);
  await page.getByTestId("cw-craft-0").locator(".cw-picture").click();
  await expect(page).toHaveURL(/camera=follow(?:%3A|:)0/);
  await page.getByTestId("cw-craft-1").locator(".cw-picture").click();
  await expect(page).toHaveURL(/camera=follow(?:%3A|:)1/);
  await page.getByTestId("cam-planet").click();
  await expect(page).toHaveURL(/follow=1/);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-ready", "true");
  await expect(hero).toHaveAttribute("rocket", "saturn-v");
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(hero).toHaveAttribute("data-follow", "1");
  await expect(hero).toHaveAttribute("rocket", "starship");
});

test("the first wheel step out of Follow changes the distance", async ({ page }, info) => {
  test.skip(info.project.name !== "chromium-desk", "WebGL is drawn on the desk");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/uchusen-rockets/compare.html?spin=still&picker=off&camera=follow:1");
  const canvas = page.locator("#hero canvas").first();
  await expect(canvas).toHaveAttribute("data-reach", /\d/, { timeout: 90_000 });
  await expect(canvas).toHaveAttribute("data-zoom", "1.00");
  const before = Number(await canvas.getAttribute("data-reach"));
  await page.locator("#view-bar").evaluate((node) => {
    node.dispatchEvent(new CustomEvent("kazoku-viewchange", { detail: { zoom: 2, reason: "wheel" } }));
  });
  await expect(page.locator("#hero")).toHaveAttribute("data-camera", "free");
  await expect(canvas).toHaveAttribute("data-zoom", "2.00");
  expect(Number(await canvas.getAttribute("data-reach")) / before).toBeCloseTo(0.5);
});

function craftCenter(page: Page) {
  return page.locator("#hero").evaluate((node) => {
    const canvas = node.shadowRoot?.querySelector("canvas");
    const raw = canvas?.dataset.craftBoxes ?? "";
    const part = raw.split(" ").find((item) => item.startsWith("-1:"));
    if (!canvas || !part) return null;
    const [, rest] = part.split(":");
    const [x, y, w, h, on] = (rest ?? "").split(",").map(Number);
    if (on !== 1 || w < 8) return null;
    const rect = canvas.getBoundingClientRect();
    return { dx: x + w / 2 - rect.width / 2, dy: y + h / 2 - rect.height / 2 };
  });
}

test("turning the camera keeps the craft near the middle and moves the Earth", async ({ page }, info) => {
  test.skip(info.project.name !== "chromium-desk", "WebGL is drawn on the desk");
  await page.goto("/uchusen-rockets/compare.html?spin=still&picker=off&place=ground");
  await expect(page.locator("#hero")).toHaveAttribute("data-state", "3d", { timeout: 90_000 });
  const canvas = page.locator("#hero canvas").first();
  await expect(canvas).toHaveAttribute("data-earth", "painted", { timeout: 90_000 });
  await expect(canvas).toHaveAttribute("data-reach", /\d/);
  const seen = new Set<string | null>();
  const rotation = () => page.locator("#hero").evaluate((node) => {
    const viewer = (node as unknown as { viewer: { root: { quaternion: { toArray(): number[] } } } }).viewer;
    return viewer.root.quaternion.toArray();
  });
  const before = await rotation();
  for (const yaw of [0, 90, 180, 270, 360]) {
    const frame = await canvas.getAttribute("data-frames");
    await page.locator("#view-bar").evaluate((node, value) => {
      (node as unknown as { set(value: { yaw: number }): void }).set({ yaw: value });
    }, yaw);
    if (yaw !== 0) await expect(canvas).not.toHaveAttribute("data-frames", frame!);
    const offset = await page.locator("#hero").evaluate((node) => {
      type Point = [number, number, number];
      const viewer = (node as unknown as { viewer: {
        craftBoxes(): { min: Point; max: Point }[];
        screenPoint(point: Point): { x: number; y: number };
      } }).viewer;
      const boxes = viewer.craftBoxes();
      if (boxes.length !== 2) throw new Error("Expected both craft");
      const middle = (axis: number) => {
        const low = Math.min(...boxes.map((box) => box.min[axis]));
        const high = Math.max(...boxes.map((box) => box.max[axis]));
        return (low + high) / 2;
      };
      const point = viewer.screenPoint([middle(0), middle(1), middle(2)]);
      const frame = node.shadowRoot!.querySelector("canvas")!.getBoundingClientRect();
      return Math.hypot(point.x - frame.width / 2, point.y - frame.height / 2);
    });
    expect(offset).toBeLessThan(2);
    expect(await rotation()).toEqual(before);
    seen.add(await canvas.getAttribute("data-limb"));
  }
  expect(seen.has("true")).toBe(true);
  expect(seen.has("false")).toBe(true);
});

test("three drifting craft can be framed together, separately or with the planet", async ({ page }, info) => {
  test.skip(info.project.name !== "chromium-desk", "WebGL is drawn on the desk");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/uchusen-rockets/compare.html?spin=still&picker=off&with=saturn-v:saturn-v,space-shuttle:stack");
  const hero = page.locator("#hero");
  const canvas = hero.locator("canvas").first();
  await expect(hero).toHaveAttribute("data-state", "3d", { timeout: 90_000 });
  await expect(canvas).toHaveAttribute("data-craft-boxes", /1:/, { timeout: 90_000 });
  await hero.evaluate((node) => {
    const viewer = (node as unknown as { viewer: {
      tossOf(id: number): { offset: { set(x: number, y: number, z: number): void } };
      applyDrift(): void;
      wake(): void;
    } }).viewer;
    viewer.tossOf(-1).offset.set(-10_000, 0, 0);
    viewer.tossOf(1).offset.set(10_000, 0, 0);
    viewer.applyDrift();
    viewer.wake();
  });
  const inside = () => canvas.evaluate((node) => {
    const boxes = (node.dataset.craftBoxes ?? "").split(" ").filter(Boolean);
    return boxes.flatMap((box) => {
      const [id, rect] = box.split(":");
      const [x, y, w, h, on] = rect.split(",").map(Number);
      const fits = on === 1 && x > 0 && y > 0 && x + w < node.clientWidth && y + h < node.clientHeight;
      return fits ? [Number(id) + 1] : [];
    }).sort();
  });
  await page.getByTestId("cam-all").click();
  await expect.poll(inside).toEqual([0, 1, 2]);
  await expect(canvas).toHaveAttribute("data-moving", "false");
  await hero.evaluate((node) => { node.parentElement!.dataset.selected = "0,1"; });
  await page.getByTestId("cam-selected").click();
  await expect.poll(inside).toEqual([0, 1]);
  const arrow = page.getByTestId("edge-2");
  await expect(arrow).toBeVisible();
  await expect(arrow.locator("svg")).toHaveCount(1);
  await expect(hero.locator("[data-beside-label]")).toHaveCount(3);
  await expect(hero.locator("[data-beside-label]").filter({ hasText: "off screen" })).toHaveCount(1);
  await arrow.click();
  await expect(page).toHaveURL(/camera=follow/);
  await expect.poll(inside).toEqual([2]);
  await expect(arrow).toHaveCount(0);
  const frame = await canvas.getAttribute("data-frames");
  await page.getByTestId("cam-planet").click();
  await expect(page).toHaveURL(/follow=2/);
  await expect(canvas).not.toHaveAttribute("data-frames", frame!);
  await expect.poll(inside).toEqual([2]);
  await page.getByTestId("cam-all").click();
  await page.getByTestId("cam-planet").click();
  await expect.poll(inside).toEqual([0, 1, 2]);
  await expect(canvas).toHaveAttribute("data-limb", "true");
  await hero.evaluate((node) => node.dispatchEvent(new PointerEvent("pointerdown")));
  await expect(page.getByTestId("cam-free")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("cw-camera-back").click();
  await expect(page.getByTestId("cam-planet")).toHaveAttribute("aria-pressed", "true");
});

test("a new camera pivot eases for about 600 ms", async ({ page }, info) => {
  test.skip(info.project.name !== "chromium-desk", "WebGL is drawn on the desk");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/uchusen-rockets/compare.html?spin=still&picker=off");
  const canvas = page.locator("#hero canvas").first();
  await expect(canvas).toHaveAttribute("data-reach", /\d/, { timeout: 90_000 });
  await expect(canvas).toHaveAttribute("data-moving", "false");
  await page.locator("#hero").evaluate((node) => {
    const canvas = node.shadowRoot!.querySelector("canvas")!;
    let started: number | undefined;
    const draw = () => {
      if (canvas.dataset.moving === "true") started ??= performance.now();
      else if (started !== undefined) {
        canvas.dataset.elapsed = String(performance.now() - started);
        node.removeEventListener("uchusen-draw", draw);
      }
    };
    node.addEventListener("uchusen-draw", draw);
  });
  await page.getByTestId("cam-follow").click();
  await expect(canvas).toHaveAttribute("data-elapsed", /\d/);
  const elapsed = Number(await canvas.getAttribute("data-elapsed"));
  expect(elapsed).toBeGreaterThan(450);
  expect(elapsed).toBeLessThan(1000);
});

test("Miyamoto with the radiators out is painted when it fills the frame, and every variant chip has a name", async ({ page }, info) => {
  test.skip(info.project.name !== "chromium-desk", "WebGL is drawn on the desk");
  await page.goto("/uchusen-rockets/compare.html?rocket=fleet-ship-03&variant=miyamoto-deployed&look=painted&background=saturn&camera=planet&with=none");
  await expect(page.locator("html")).toHaveAttribute("data-ready", "true");
  await page.getByTestId("picker-inline").click();
  const labels = page.locator(".pk-variants button");
  await expect(labels.first()).toBeVisible();
  for (const text of await labels.allTextContents()) expect(text.trim().length).toBeGreaterThan(0);
  await expect(page.getByTestId("pick-variant-miyamoto-array")).toHaveText("ISV 宮本 Miyamoto, SPX-452, solar array out");
  await expect(page.locator("#hero")).toHaveAttribute("data-detail", "full", { timeout: 90_000 });
});

test("one astronomical unit shows the Sun and Jupiter", async ({ page }, info) => {
  test.skip(info.project.name !== "chromium-desk", "WebGL is drawn on the desk");
  await page.goto(URL);
  await expect(page.locator("#hero")).toHaveAttribute("data-state", "3d", { timeout: 90_000 });
  await page.getByTestId("mark-cmpMarkAu").click();
  await expect(page.getByTestId("body-jupiter")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId("body-sun")).toBeVisible();
  // The Sun's mark is the one always kept: which small bodies have a mark beside it depends on the date (on 10 November 2026 a day's step brought Pluto's in and Mercury's out).
  const before = await page.getByTestId("body-sun").getAttribute("data-angle");
  await page.getByTestId("cmp-day").click();
  await expect.poll(() => page.getByTestId("body-sun").getAttribute("data-angle")).not.toBe(before);
  const text = await page.getByTestId("cw-distance").innerText();
  expect(Number(text.replaceAll(/[^0-9]/g, ""))).toBeGreaterThan(100_000_000);
});

test("a body marker moves the pivot, the paths can hide, and the days play", async ({ page }, info) => {
  test.skip(info.project.name !== "chromium-desk", "WebGL is drawn on the desk");
  await page.goto(URL);
  await expect(page.locator("#hero")).toHaveAttribute("data-state", "3d", { timeout: 90_000 });
  await page.getByTestId("mark-cmpMarkAu").click();
  await expect(page.getByTestId("body-jupiter")).toBeVisible({ timeout: 15_000 });
  const before = await page.getByTestId("body-sun").getAttribute("data-angle");
  await page.getByTestId("cmp-day").click();
  await expect.poll(() => page.getByTestId("body-sun").getAttribute("data-angle")).not.toBe(before);
  await page.getByTestId("body-jupiter").click();
  const canvasOf = (key: string) => page.locator("#hero").evaluate((node, name) => node.shadowRoot?.querySelector("canvas")?.dataset[name] ?? "", key);
  await expect.poll(() => canvasOf("pivot")).toBe("jupiter");
  await expect(page.getByTestId("body-mercury")).toHaveCount(0);
  await page.getByTestId("cmp-paths").click();
  await expect.poll(() => canvasOf("paths")).toBe("off");
  await page.getByTestId("cmp-play").click();
  await expect(page.getByTestId("cmp-play")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("cmp-play").click();
  await expect(page.getByTestId("cmp-play")).toHaveAttribute("aria-pressed", "false");
});

test.describe("the compare page opens moving", () => {
  test.use({ reducedMotion: "no-preference" });

  test("the craft turns by itself: its picture changes between two frames", async ({ page }) => {
    test.skip(test.info().project.name !== "chromium-desk", "WebGL is drawn on the desk");
    test.setTimeout(180_000);
    // the picker is off, as it floats over the view; the Space Shuttle is not the same from every side, as a round rocket is, so a turn shows
    await page.goto("/uchusen-rockets/compare.html?rocket=space-shuttle&variant=stack&with=none&background=none&picker=off");
    await expect(page.locator("html")).toHaveAttribute("data-ready", "true");
    const hero = page.locator("#hero");
    await expect(hero).toHaveAttribute("data-state", "3d", { timeout: 90_000 });
    const first = await hero.screenshot();
    await expect.poll(async () => !(await hero.screenshot()).equals(first), { timeout: 30_000 }).toBe(true);
  });

  test("reduced motion keeps the craft still", async ({ page }) => {
    test.skip(test.info().project.name !== "chromium-desk", "WebGL is drawn on the desk");
    test.setTimeout(180_000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/uchusen-rockets/compare.html?rocket=space-shuttle&variant=stack&with=none&background=none&picker=off");
    await expect(page.locator("html")).toHaveAttribute("data-ready", "true");
    const hero = page.locator("#hero");
    await expect(hero).toHaveAttribute("data-state", "3d", { timeout: 90_000 });
    await expectStillPicture(page, () => hero.screenshot(), "the view stays still");
  });
});
