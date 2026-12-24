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
  await expect(page.locator('[data-testid="landing"]')).toHaveText(/[぀-ヿ一-鿿]/);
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
  const [stage, grid] = [(await replay(page).boundingBox())!, (await page.locator('[data-testid="flight"]').boundingBox())!];
  expect(stage.y).toBeLessThan(290);
  expect(stage.y + stage.height).toBeLessThanOrEqual(grid.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("on a desk the picture, every flight and every control fit one screen", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(NO_WEBGL);
  for (const lang of ["en", "ja"]) {
    await page.goto(`${URL}?lang=${lang}&t=60`);
    await expect(event(page, "liftoff")).toBeVisible();
    const all = (await page.locator(".rp").boundingBox())!;
    expect(all.y + all.height, lang).toBeLessThanOrEqual(900);
  }
});
