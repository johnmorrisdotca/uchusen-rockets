// The flight page: every flight has a button, the numbers and the events work with and without WebGL, and nothing is drawn while the flight stands still, is out of sight, is in a hidden tab or has ended.
import { type Page, expect as plainExpect } from "@playwright/test";
import { FLIGHT_PATHS } from "../src/flightpath/catalogue.ts";
import type { UchusenReplay } from "../src/replay/element.ts";
import { test } from "./base.ts";

// drawn in software, a flight can take many seconds to come
const expect = plainExpect.configure({ timeout: 60_000 });
const URL = "/uchusen-rockets/replay.html";
const replay = (page: Page) => page.locator('[data-testid="replay"]');
const read = <T>(page: Page, what: (node: UchusenReplay) => T): Promise<T> => replay(page).evaluate(what as never) as Promise<T>;
const frames = (page: Page): Promise<number> => read(page, (node) => node.frames);
const event = (page: Page, id: string) => page.locator(`[data-testid="events"] [data-event="${id}"]`);
const text = (page: Page, css: string) => replay(page).locator(css);
/** How the reader has moved the views of the two pictures: turned round the craft, turned where the camera is, and zoomed. */
const views = (page: Page) =>
  read(page, (node) => {
    let state!: { view: object; secondView: object };
    const keep = (event: Event) => {
      state = (event as CustomEvent).detail;
    };
    node.addEventListener("uchusen-replay", keep);
    // a word about anything makes it say how it stands
    for (const speed of ["3", "1"]) node.setAttribute("speed", speed);
    node.removeEventListener("uchusen-replay", keep);
    const round = (view: object): Record<string, number> => Object.fromEntries(Object.entries(view).map(([key, value]) => [key, Math.round((value as number) * 100) / 100]));
    return { large: round(state.view), small: round(state.secondView) };
  });
const UNMOVED = { yaw: 0, tilt: 0, zoom: 1, pan: 0, nod: 0, roll: 0 };

/** Takes WebGL away before the page asks for it: the flights come on the flat map, which is quick to draw. */
const NO_WEBGL = () => {
  const getContext = HTMLCanvasElement.prototype.getContext;
  // @ts-expect-error a wrapper with the same overloads is not worth writing out
  HTMLCanvasElement.prototype.getContext = function (type: string, ...rest: unknown[]) {
    return /webgl/.test(type) ? null : getContext.call(this, type, ...(rest as []));
  };
};
/** Counts the graphics card's objects and the draw calls, and keeps every context. */
const COUNT = () => {
  const seen = { made: 0, freed: 0, draws: 0, asked: 0, contexts: [] as WebGL2RenderingContext[] };
  const proto = WebGL2RenderingContext.prototype as unknown as Record<string, (...args: unknown[]) => unknown>;
  for (const name of Object.getOwnPropertyNames(proto)) {
    const kind = /^(create|delete)(Buffer|Texture|VertexArray|Program|Framebuffer|Renderbuffer)$|^draw(Elements|Arrays)/.exec(name);
    if (!kind) continue;
    const original = proto[name]!;
    proto[name] = function (this: unknown, ...args: unknown[]) {
      if (kind[1] === "create") seen.made++;
      else if (kind[1] === "delete") seen.freed += args[0] ? 1 : 0;
      else seen.draws++;
      return original.apply(this, args);
    };
  }
  const getContext = HTMLCanvasElement.prototype.getContext;
  // @ts-expect-error a wrapper with the same overloads is not worth writing out
  HTMLCanvasElement.prototype.getContext = function (type: string, ...rest: unknown[]) {
    const context = getContext.call(this, type, ...(rest as []));
    if (type === "webgl2" && context && !seen.contexts.includes(context as WebGL2RenderingContext)) seen.contexts.push(context as WebGL2RenderingContext);
    return context;
  };
  const frame = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => {
    seen.asked++;
    return frame(callback);
  };
  Object.assign(window, { __seen: seen });
};
type Seen = { made: number; freed: number; draws: number; asked: number; contexts: WebGL2RenderingContext[] };
const seen = (page: Page) =>
  page.evaluate(() => {
    const { contexts, ...counts } = (window as unknown as { __seen: Seen }).__seen;
    return { ...counts, live: contexts.filter((one) => !one.isContextLost()).length };
  });
/** Waits until the flight stands on the page and everything it loads has come: no picture for a second. */
const settled = async (page: Page) => {
  await expect.poll(() => frames(page), { timeout: 90_000 }).toBeGreaterThan(0);
  await expect
    .poll(async () => {
      const before = await frames(page);
      await page.waitForTimeout(1_000);
      return (await frames(page)) - before;
    }, { timeout: 90_000 })
    .toBe(0);
};
const hide = (page: Page, hidden: boolean) =>
  page.evaluate((state) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden ? "hidden" : "visible");

test.beforeEach(({ browserName }, info) => {
  test.skip(browserName !== "chromium" || (info.project.name === "chromium-phone" && !info.title.includes("phone")), "played in the desk Chromium, and the phone's own test on the phone");
});

test("every flight that has a path has a button, and each opens with its events, on the flat map where there is no WebGL", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(NO_WEBGL);
  await page.goto(URL);
  const buttons = page.locator('[data-testid="flight"] button');
  await expect(buttons).toHaveCount(FLIGHT_PATHS.length);
  expect(await buttons.evaluateAll((all) => all.map((one) => (one as HTMLElement).dataset.flight))).toEqual(FLIGHT_PATHS.map((one) => one.id));
  for (const { id, ends } of [...FLIGHT_PATHS].reverse()) {
    await page.locator(`[data-flight="${id}"]`).click();
    await expect.poll(() => read(page, (node) => `${node.flight} ${node.liftoff !== null} ${node.flat}`)).toBe(`${id} true true`);
    await expect(page.locator(`[data-flight="${id}"]`)).toHaveAttribute("aria-pressed", "true");
    await expect(event(page, "liftoff")).toBeVisible();
    await expect(page).toHaveURL(id === FLIGHT_PATHS[0].id ? /replay\.html(?!.*flight=)/ : new RegExp(`flight=${id}(&|$)`));
    // to its end, and what became of the craft
    await read(page, (node) => node.seek(node.end + 5));
    const lost = "ship" in ends ? ends.ship === "lost" : !("booster" in ends) || (ends.booster as string) === "lost";
    await expect(text(page, ".said")).toHaveText(lost ? /was lost here/ : /flat map/);
    await expect(text(page, "svg.flat")).toBeVisible();
    await expect(page.locator('[data-testid="about"]')).toContainText(/\d{4}/);
  }
  await expect(page.locator('[data-testid="camera"]')).toBeHidden();
  expect(errors).toEqual([]);
});

test("an event's button goes there, the keys of the time bar work, and the address keeps the choices", async ({ page }) => {
  await page.addInitScript(NO_WEBGL);
  await page.goto(`${URL}?flight=starship-flight-16&t=0`);
  await event(page, "hot-staging").click();
  const parted = await read(page, (node) => node.events.find((one) => one.id === "hot-staging")!.t);
  await expect.poll(() => read(page, (node) => node.time)).toBeCloseTo(parted - 2, 3);
  await expect(text(page, ".clock")).toHaveText(`T+${Math.floor((parted - 2) / 60)}:${String(Math.floor((parted - 2) % 60)).padStart(2, "0")}`);
  // the booster's own event is watched with the booster
  await page.locator('[data-testid="follow"]').getByRole("radio", { name: "Booster" }).or(page.locator('[data-testid="follow"]').getByRole("button", { name: "Booster" })).first().click();
  await expect.poll(() => read(page, (node) => node.follow)).toBe("booster");
  await expect(page).toHaveURL(/follow=booster/);
  await event(page, "booster-caught").click();
  await expect(event(page, "booster-landing")).toHaveAttribute("aria-pressed", "true");
  const slider = text(page, 'input[type="range"]');
  await slider.focus();
  await page.keyboard.press("Home");
  await expect(text(page, ".clock")).toHaveText("T−0:08");
  await page.keyboard.press("PageDown");
  await page.keyboard.press("PageUp");
  await expect(text(page, ".clock")).toHaveText("T+0:00");
  await page.keyboard.press("ArrowRight");
  await expect(text(page, ".clock")).toHaveText("T+0:05");
  await expect(slider).toHaveAttribute("aria-valuetext", /T\+0:05, .+/);
  await page.keyboard.press("Space");
  await expect.poll(() => read(page, (node) => node.playing)).toBe(true);
  // the button of an event goes on as the flight passes it
  await read(page, (node) => node.seek(57));
  await expect(event(page, "liftoff")).toHaveAttribute("aria-pressed", "true");
  await expect(event(page, "max-q")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Space");
  await expect.poll(() => read(page, (node) => node.playing)).toBe(false);
  const t = await read(page, (node) => Math.round(node.time));
  await expect(page).toHaveURL(new RegExp(`t=${t}(&|$)`));
  await page.reload();
  await expect.poll(() => read(page, (node) => `${node.follow} ${Math.round(node.time)} ${node.playing}`)).toBe(`booster ${t} false`);
});

test("in Japanese the read-outs, the events and the flights are in Japanese", async ({ page }) => {
  await page.addInitScript(NO_WEBGL);
  await page.goto(`${URL}?lang=ja&t=300`);
  await expect(event(page, "liftoff")).toHaveText("打ち上げ");
  await expect(text(page, ".read")).toContainText("高さ");
  await expect(text(page, ".kind")).toHaveText(/記録|計算|予定の時刻/);
  for (const button of await page.locator('[data-testid="landings"] button').all()) await expect(button).toHaveText(/の着陸$/);
});

test("a landing starts in space for Starship and at separation for the returning stages", async ({ page }) => {
  await page.addInitScript(NO_WEBGL);
  await page.goto(`${URL}?play=0`);
  await expect(event(page, "deorbit")).toBeVisible();
  const opening = () => read(page, (node) => [node.follow, node.time, node.playing]);
  // Read the first moment before a frame can advance the clock.
  const watch = (selector: string) =>
    page.locator(selector).evaluate((button: HTMLButtonElement) => {
      const node = document.getElementById("replay") as UchusenReplay;
      button.click();
      const first = [node.follow, node.time, node.playing];
      node.pause();
      return first;
    });
  const deorbit = await read(page, (node) => node.events.find((one) => one.id === "deorbit")!.t - 2);
  const mission = page.getByTestId("mission");
  const route = page.getByTestId("route");
  await expect(mission).toHaveAttribute("href", "mission.html");
  await expect(route).toHaveAttribute("href", "land.html?landing=starship&start=orbit");
  await expect(route).toHaveText("Fly from orbit");
  expect(await opening()).toEqual(["ship", deorbit, false]);
  const parted = await read(page, (node) => node.crafts.find((one) => one.id === "booster")!.parted);
  expect(await watch('[data-landing="booster"]')).toEqual(["booster", parted - 2, true]);
  expect(await watch('[data-landing="ship"]')).toEqual(["ship", deorbit, true]);

  await page.locator('[data-flight="starship-flight-5"]').click();
  await expect(event(page, "splashdown")).toBeVisible();
  await expect(mission).toHaveAttribute("href", "mission.html");
  await expect(route).toBeHidden();
  const cutoff = await read(page, (node) => node.events.find((one) => one.id === "seco")!.t);
  expect(await opening()).toEqual(["ship", cutoff - 2, false]);

  await page.locator('[data-flight="falcon-9-starlink-2019"]').click();
  await expect(event(page, "entry-burn")).toBeVisible();
  await expect(mission).toHaveAttribute("href", "mission.html");
  await expect(route).toHaveAttribute("href", "mission.html?start=separation");
  await expect(route).toHaveText("Fly from separation");
  const separation = await read(page, (node) => node.events.find((one) => one.id === "separation")!.t);
  expect(await opening()).toEqual(["booster", separation - 2, false]);
  const orbit = await read(page, (node) => node.crafts.find((one) => one.id === "ship")!.end);
  await page.locator('[data-landing="ship"]').click();
  await expect.poll(() => read(page, (node) => [node.follow, node.playing])).toEqual(["ship", true]);
  await expect(page).toHaveURL(/follow=ship(&|$)/);
  // Keep the opening time still on reload so a frame cannot advance it.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(event(page, "entry-burn")).toBeVisible();
  expect(await opening()).toEqual(["ship", orbit - 120, false]);
  expect(await watch('[data-landing="ship"]')).toEqual(["ship", orbit - 120, true]);
  expect(await watch("#whole")).toEqual(["ship", await read(page, (node) => node.start), true]);
});

test("each craft has its landing and its own row of events, and a tag on the map follows it", async ({ page }) => {
  await page.addInitScript(NO_WEBGL);
  await page.goto(`${URL}?flight=starship-flight-5&t=300`);
  const landings = page.locator('[data-testid="landings"] button');
  await expect(landings).toHaveText(["Ship's landing", "Booster's landing"]);
  const rows = page.locator('[data-testid="events"] [role="group"]');
  await expect(rows).toHaveCount(3);
  expect(await rows.evaluateAll((all) => all.map((one) => one.getAttribute("aria-label")))).toEqual(["Rocket", "Booster", "Ship"]);
  await landings.nth(1).click();
  await expect.poll(() => read(page, (node) => `${node.follow} ${node.playing} ${Math.round(node.end - node.time) > 100}`)).toBe("booster true true");
  await read(page, (node) => node.pause());
  await event(page, "splashdown").focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => read(page, (node) => node.follow)).toBe("ship");
  await expect(event(page, "splashdown"), "the keyboard stays where it was").toBeFocused();
  await read(page, (node) => node.seek(300));
  await expect(text(page, 'button.mark[data-craft="booster"]')).toBeVisible();
  await text(page, 'button.mark[data-craft="booster"]').focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => read(page, (node) => `${node.follow} ${node.time}`)).toBe("booster 300");
  await expect(page).toHaveURL(/follow=booster/);
  // a rocket with a stage that stays up there
  await page.locator('[data-flight="falcon-9-starlink-2019"]').click();
  await expect(landings).toHaveText(["Second stage into orbit", "First stage's landing"]);
  await expect(page.locator('[data-flight="falcon-9-starlink-2019"]')).toContainText("landed on a drone ship");
  // four craft, each of them followed from its own button and landing
  await page.locator('[data-flight="falcon-heavy-arabsat-6a"]').click();
  await expect(landings).toHaveText(["Side booster 1's landing", "Side booster 2's landing", "Centre core's landing", "Upper stage into orbit"]);
  await landings.nth(1).click();
  await expect.poll(() => read(page, (node) => node.follow)).toBe("side-right");
  await expect(page).toHaveURL(/follow=side-right/);
});

test("a slow screen gets 30 pictures a second and not 60", async ({ page }) => {
  await page.addInitScript(NO_WEBGL);
  // a screen whose frames come 25 ms apart by its own clock, however fast this machine is
  await page.addInitScript(() => {
    const clock = { now: 1_000, gap: 16.7, count: 0 };
    window.requestAnimationFrame = (callback) => window.setTimeout(() => {
      clock.count++;
      clock.now += clock.gap;
      callback(clock.now);
    }, 1);
    window.cancelAnimationFrame = (handle) => window.clearTimeout(handle);
    Object.assign(window, { __clock: clock });
  });
  await page.goto(`${URL}?t=20`);
  await settled(page);
  /** Pictures drawn for each of the screen's frames, over so many of them. */
  const share = async (gap: number, over: number) => {
    const at = () => page.evaluate((gap) => {
      const clock = (window as unknown as { __clock: { gap: number; count: number } }).__clock;
      clock.gap = gap;
      return { count: clock.count, drawn: (document.getElementById("replay") as UchusenReplay).frames };
    }, gap);
    const from = await at();
    await expect.poll(async () => (await at()).count - from.count).toBeGreaterThan(over);
    const to = await at();
    return (to.drawn - from.drawn) / (to.count - from.count);
  };
  await read(page, (node) => node.play());
  expect(await share(16.7, 200)).toBeGreaterThan(0.95);
  await share(25, 80);
  const late = await share(25, 200);
  expect(late).toBeGreaterThan(0.45);
  expect(late).toBeLessThan(0.55);
});

test.describe("in 3D", () => {
  test("nothing is drawn, and no frame is asked for, while it is paused, hidden, out of sight or at its end", async ({ page }) => {
    await page.addInitScript(COUNT);
    // the tests' browser asks for less motion: it opens on a still, paused
    await page.goto(`${URL}?camera=map&t=100`);
    await settled(page);
    expect(await read(page, (node) => node.playing)).toBe(false);
    /** The pictures, draw calls and frame requests of two seconds. */
    const quiet = async (where: string) => {
      await page.waitForTimeout(1_000);
      // a busy machine may still owe it the last picture
      await page.evaluate(() => new Promise(requestAnimationFrame));
      const before = { frames: await frames(page), ...(await seen(page)) };
      await page.waitForTimeout(2_000);
      expect({ frames: await frames(page), ...(await seen(page)) }, where).toEqual(before);
    };
    await quiet("paused");
    const moving = async () => {
      const before = await frames(page);
      await expect.poll(() => frames(page)).toBeGreaterThan(before + 1);
    };
    await read(page, (node) => node.play());
    await moving();
    await hide(page, true);
    const at = await read(page, (node) => node.time);
    await quiet("in a hidden tab");
    expect(await read(page, (node) => node.time) - at).toBeLessThan(1);
    await hide(page, false);
    await moving();
    await page.evaluate(() => {
      document.body.style.paddingBottom = "4000px";
      window.scrollTo(0, 3_500);
    });
    await quiet("scrolled away");
    await page.evaluate(() => window.scrollTo(0, 0));
    await moving();
    await read(page, (node) => node.pause());
    await quiet("paused again");
    await read(page, (node) => {
      node.seek(node.end + 7.5);
      node.play();
    });
    await expect.poll(() => read(page, (node) => node.playing)).toBe(false);
    await quiet("at its end");
  });

  test("changing flights keeps nothing of the last one, and leaving the page frees it all", async ({ page }) => {
    await page.addInitScript(COUNT);
    await page.goto(`${URL}?camera=map&t=60`);
    await settled(page);
    const go = async (id: string) => {
      const before = await frames(page);
      await read(page, new Function("node", `node.setAttribute("at", "60"); node.setAttribute("flight", ${JSON.stringify(id)})`) as never);
      await expect.poll(() => frames(page), { timeout: 90_000 }).toBeGreaterThan(before);
      await settled(page);
      const { geometries, textures } = await read(page, (node) => node.cost);
      const { made, freed } = await seen(page);
      return { geometries, textures, held: made - freed };
    };
    // once round first: what is shared between flights comes on the way
    await go("starship-flight-11");
    await go("starship-flight-16");
    const [one, two] = [await go("starship-flight-11"), await go("starship-flight-16")];
    for (let i = 0; i < 2; i++) {
      expect(await go("starship-flight-11")).toEqual(one);
      expect(await go("starship-flight-16")).toEqual(two);
    }
    expect((await seen(page)).live).toBe(1);
    await page.evaluate(() => document.getElementById("replay")!.remove());
    await expect.poll(async () => (await seen(page)).live).toBe(0);
    const { asked } = await seen(page);
    await page.waitForTimeout(1_000);
    expect((await seen(page)).asked).toBe(asked);
  });

  test("the small picture swaps with the large one at the same moment, folds and comes back, and the view turns away and back", async ({ page }) => {
    await page.addInitScript(COUNT);
    await page.goto(`${URL}?t=150`);
    await settled(page);
    const [small, swap, fold, back] = [".inset", ".swap", ".fold", ".centre"].map((css) => text(page, css)) as [ReturnType<typeof text>, ReturnType<typeof text>, ReturnType<typeof text>, ReturnType<typeof text>];
    await expect(small).toBeVisible();
    await expect(small).toHaveAttribute("aria-label", "Small picture: Booster");
    await expect(small.locator("> span")).toHaveText(/km.*km\/h/);
    const [box, numbers] = [(await small.boundingBox())!, (await text(page, ".read").boundingBox())!];
    expect(box.x > numbers.x + numbers.width || box.y > numbers.y + numbers.height, "it leaves the numbers free").toBe(true);
    await swap.click();
    await expect.poll(() => read(page, (node) => `${node.follow} ${node.second} ${node.time}`)).toBe("booster ship 150");
    await expect(page).toHaveURL(/follow=booster/);
    await fold.click();
    await expect(small).toBeHidden();
    await expect(page).toHaveURL(/inset=off/);
    await fold.click();
    await expect(small).toBeVisible();
    // a drag that looks around turns the camera and leaves the craft
    await page.locator('[data-testid="turn"]').getByText("Look around").click();
    await expect(page).toHaveURL(/turn=look/);
    await expect(back).toBeHidden();
    const stage = (await replay(page).boundingBox())!;
    await page.mouse.move(stage.x + 200, stage.y + 250);
    await page.mouse.down();
    await page.mouse.move(stage.x + 520, stage.y + 250, { steps: 6 });
    await page.mouse.up();
    await expect(back).toHaveText("Back to the booster");
    await back.click();
    await expect(back).toBeHidden();
    await expect.poll(() => read(page, (node) => node.moved)).toBe(false);
    expect((await seen(page)).live, "all of it in one context").toBe(1);
  });

  test("each picture is turned, moved and zoomed on its own, the page stays where it is, and a swap takes both views along", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 700 });
    await page.goto(`${URL}?t=152`);
    await settled(page);
    const [small, tools, bar] = [text(page, ".inset"), text(page, ".tools"), page.locator('[data-testid="view-bar"]')];
    await expect(tools).toBeHidden();
    const [stage, inset] = [(await replay(page).boundingBox())!, (await small.boundingBox())!];
    const [x, y] = [inset.x + 100, inset.y + 60];
    const drag = async (from: number, down: number, button: "left" | "right" = "left") => {
      await page.mouse.move(from, down);
      await page.mouse.down({ button });
      await page.mouse.move(from + 40, down + 20, { steps: 4 });
      await page.mouse.up({ button });
    };
    await drag(x, y);
    await expect(tools).toBeVisible();
    await drag(x, y, "right");
    await page.mouse.wheel(0, -300);
    await page.keyboard.press("ArrowUp");
    const { large, small: first } = await views(page);
    expect(large).toEqual(UNMOVED);
    expect([first.yaw! > 20, first.tilt! < 0, first.pan! < 0, first.nod! > 0, first.zoom! > 1.5], JSON.stringify(first)).toEqual([true, true, true, true, true]);
    await expect(text(page, ".centre")).toBeHidden();
    // the large one, by hand and by the panel beside it
    await drag(stage.x + 400, stage.y + 150);
    await drag(stage.x + 400, stage.y + 150, "right");
    await page.mouse.wheel(0, -300);
    const second = await views(page);
    expect(second.small).toEqual(first);
    expect([second.large.yaw! > 5, second.large.pan! < 0, second.large.zoom! > 1.5], JSON.stringify(second.large)).toEqual([true, true, true]);
    await expect(bar).toContainText(`${second.large.zoom!.toFixed(1).replace(/\.0$/, "")}×`);
    expect(await page.evaluate(() => scrollY), "the wheel belongs to the pictures").toBe(0);
    await text(page, ".swap").click();
    expect(await views(page)).toEqual({ large: first, small: second.large });
    await expect(bar).toContainText(`${first.zoom!.toFixed(1).replace(/\.0$/, "")}×`);
    // the panel's Fit is for the large one
    await bar.getByRole("button", { name: "Fit", exact: true }).click();
    const third = await views(page);
    expect([third.large.zoom, third.large.pan, third.large.nod, third.small]).toEqual([1, 0, 0, second.large]);
    // the small one's own controls, by keyboard, with the pointer resting on the picture
    await page.mouse.move(stage.x + 400, stage.y + 200);
    await small.focus();
    await page.keyboard.press("0");
    await expect.poll(async () => (await views(page)).small).toEqual(UNMOVED);
    await small.locator("select").selectOption("ground");
    await expect(page).toHaveURL(/second-camera=ground/);
    expect(await read(page, (node) => node.camera)).toBe("chase");
    const wide = (await small.boundingBox())!.width;
    await small.locator(".size").focus();
    await page.keyboard.press("Space");
    await page.keyboard.press("Enter");
    await expect.poll(() => read(page, (node) => node.insetSize)).toBe("large");
    await expect.poll(async () => (await small.boundingBox())!.width).toBeGreaterThan(wide + 20);
    const [big, numbers] = [(await small.boundingBox())!, (await text(page, ".read").boundingBox())!];
    expect(big.x > numbers.x + numbers.width || big.y > numbers.y + numbers.height, "it leaves the numbers free").toBe(true);
    expect(big.y + big.height).toBeLessThan((await text(page, ".foot").boundingBox())!.y);
    await small.locator(".side").click();
    await expect(page).toHaveURL(/inset-side=left/);
    await page.reload();
    await settled(page);
    expect(await read(page, (node) => `${node.insetSize} ${node.insetSide} ${node.secondCamera}`)).toBe("large left ground");
  });

  test("a change made while the still picture is out of sight shows when it comes back", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 700 });
    await page.goto(`${URL}?t=152`);
    await settled(page);
    const small = text(page, ".inset");
    const wide = (await small.boundingBox())!.width;
    await replay(page).evaluate((node) => {
      (node as HTMLElement).style.marginTop = "3000px";
    });
    await page.waitForTimeout(500);
    await replay(page).evaluate((node) => node.setAttribute("inset-size", "large"));
    await page.waitForTimeout(500);
    await replay(page).evaluate((node) => {
      (node as HTMLElement).style.marginTop = "";
    });
    await expect.poll(async () => (await small.boundingBox())!.width).toBeGreaterThan(wide + 20);
  });

  test("on a phone two fingers in one picture leave the other and the page alone, and a tap brings the small one's controls", async ({ page }) => {
    test.skip(test.info().project.name !== "chromium-phone", "it takes fingers");
    await page.goto(`${URL}?t=152`);
    await settled(page);
    const [small, tools] = [text(page, ".inset"), text(page, ".tools")];
    await expect(tools).toBeHidden();
    const [stage, inset] = [(await replay(page).boundingBox())!, (await small.boundingBox())!];
    await page.touchscreen.tap(inset.x + 50, inset.y + 80);
    await expect(tools).toBeVisible();
    expect(await read(page, (node) => node.follow), "a tap does not swap").toBe("ship");
    for (const button of await tools.locator("button:visible, select").all()) {
      const box = (await button.boundingBox())!;
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
      expect([box.x >= stage.x, box.x + box.width <= stage.x + stage.width]).toEqual([true, true]);
    }
    const hands = await page.context().newCDPSession(page);
    const pinch = async (x: number, y: number) => {
      const at = (off: number, down = 0) => [{ x: x - off, y: y + down, id: 1 }, { x: x + off, y: y + down, id: 2 }];
      await hands.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(12) });
      for (let i = 1; i <= 5; i++) await hands.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(12 + 3 * i, 4 * i) });
      await hands.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };
    const swipe = async (x: number, y: number) => {
      await hands.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] });
      for (let i = 1; i <= 5; i++) await hands.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + 5 * i, y: y - 8 * i, id: 1 }] });
      await hands.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };
    await pinch(inset.x + 60, inset.y + 70);
    await swipe(inset.x + 40, inset.y + 85);
    const { large, small: first } = await views(page);
    expect(large).toEqual(UNMOVED);
    expect([first.zoom! > 1.8, first.nod! > 0, first.yaw! > 5, first.tilt! > 5], JSON.stringify(first)).toEqual([true, true, true, true]);
    await pinch(stage.x + 180, stage.y + 170);
    // clear of the booster's tag, which is a button
    await swipe(stage.x + 60, stage.y + 330);
    const second = await views(page);
    expect(second.small).toEqual(first);
    expect([second.large.zoom! > 1.8, second.large.yaw! > 5, second.large.tilt! > 2], JSON.stringify(second.large)).toEqual([true, true, true]);
    expect(await page.evaluate(() => [scrollY, visualViewport!.scale]), "the page neither scrolls nor zooms").toEqual([0, 1]);
  });

  test("a context the browser takes away is made again, and after three times the flat map is shown", async ({ page }) => {
    await page.addInitScript(COUNT);
    await page.goto(`${URL}?camera=map&t=100`);
    for (let i = 0; i < 3; i++) {
      await settled(page);
      expect(await read(page, (node) => node.flat)).toBe(false);
      const { contexts } = await page.evaluate(() => {
        const { contexts } = (window as unknown as { __seen: Seen }).__seen;
        contexts.find((one) => !one.isContextLost())!.getExtension("WEBGL_lose_context")!.loseContext();
        return { contexts: contexts.length };
      });
      if (i < 2) await expect.poll(() => page.evaluate(() => (window as unknown as { __seen: Seen }).__seen.contexts.length)).toBeGreaterThan(contexts);
    }
    await expect.poll(() => read(page, (node) => node.flat)).toBe(true);
    await expect(text(page, "svg.flat")).toBeVisible();
  });
});

test("on a phone the picture comes first, and nothing runs off the side", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(NO_WEBGL);
  await page.goto(`${URL}?t=60`);
  await expect(event(page, "liftoff")).toBeVisible();
  const [stage, follow, grid] = [(await replay(page).boundingBox())!, (await page.locator('[data-testid="follow"]').boundingBox())!, (await page.locator('[data-testid="flight"]').boundingBox())!];
  expect(follow.y - stage.y - stage.height, "the Follow buttons are right under the picture").toBeLessThan(20);
  expect(follow.y + follow.height, "and on the first screen").toBeLessThanOrEqual(844);
  expect(stage.y).toBeLessThan(290);
  expect(stage.y + stage.height).toBeLessThanOrEqual(grid.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

const DESK = ["en", "ja"].flatMap((lang) => ["starship-flight-16", "falcon-heavy-arabsat-6a"].map((flight) => ({ lang, flight })));

test("on a desk the picture, every flight and every control fit one screen", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(NO_WEBGL);
  // and the one with four craft
  for (const { lang, flight } of DESK) {
    await page.goto(`${URL}?lang=${lang}&t=60&flight=${flight}`);
    await expect(event(page, "liftoff")).toBeVisible();
    await page.getByTestId("full-switch").click();
    await expect(page.locator("html")).toHaveAttribute("data-full", "");
    // nothing ends below the screen, and no part of the page has to be scrolled to be reached
    const beyond = await page.locator(".rp").evaluate((part) =>
      [part, ...part.querySelectorAll("*")]
        .filter((node) => {
          const box = node.getBoundingClientRect();
          const scrolls = node === part || /auto|scroll/.test(getComputedStyle(node).overflowY);
          return box.height > 0 && (box.bottom > 901 || box.right > 1441 || (scrolls && node.scrollHeight > node.clientHeight + 1));
        })
        .map((node) => `${node.tagName.toLowerCase()}#${node.id}.${node.getAttribute("class") ?? ""}`),
    );
    expect(beyond, `${lang} ${flight}`).toEqual([]);
  }
});

test("on a desk the picture, the play controls and the time line are on the first screen", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(NO_WEBGL);
  for (const { lang, flight } of DESK) {
    await page.goto(`${URL}?lang=${lang}&t=60&flight=${flight}`);
    await expect(event(page, "liftoff")).toBeVisible();
    for (const id of ["replay", "replay-bar"]) {
      const box = (await page.getByTestId(id).boundingBox())!;
      expect(box.y >= 0 && box.y + box.height <= 900, `${id} ${lang} ${flight} ${JSON.stringify(box)}`).toBe(true);
    }
  }
});
