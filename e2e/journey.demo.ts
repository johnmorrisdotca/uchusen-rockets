// Journey mode in a real browser: the page opens with a trip already shown, the choices are rows of buttons kept in the address, Play reaches the summary, a craft that cannot go says why in one line, no control is left in the
// browser's own style, nothing scrolls sideways. The line views draw with no WebGL and ask for no frame while nothing moves. The painted side view is the one context, and leaving it lets that context go.
import { expect, type Page } from "@playwright/test";
import { test } from "./base.ts";
import { expectStillPicture } from "./still.ts";

const URL = "/uchusen-rockets/journey.html?date=2026-11-04";

/** Opens an address and waits for the painted craft. */
const open = async (page: Page, address: string): Promise<void> => {
  await page.goto(address);
  // WebKit reports a texture or a model the page was still loading as a failure when the next address replaces it: let the painted craft finish first
  await page.waitForLoadState("networkidle");
  await page.waitForFunction(() => {
    const host = document.getElementById("painted");
    const rocket = document.getElementById("painted-rocket");
    if (host === null || host.hidden) return true;
    const state = rocket?.getAttribute("data-state");
    return state === "fallback" || (state === "3d" && /^(model|mixed|code)$/.test(rocket?.getAttribute("data-painted") ?? ""));
  }, undefined, { timeout: 90_000 });
};

const problems = (page: Page): string[] => {
  const found: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") found.push(`console: ${message.text()} ${message.location().url}`);
  });
  page.on("pageerror", (error) => found.push(`page: ${error.message}`));
  return found;
};

test("the page opens with Earth to Mars chosen, a verdict, a route, a map and the numbers, and the choices are rows of buttons", async ({ page }) => {
  const found = problems(page);
  await open(page, URL);
  await expect(page.getByTestId("verdict")).toContainText("no braking engine");
  await expect(page.getByTestId("from-earth")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("to-mars")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("picker-inline").click();
  await expect(page.getByTestId("pick-falcon-heavy")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("when-0")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("when-0")).toContainText("2026");
  await expect(page.getByTestId("phase")).toHaveText("READY");
  await expect(page.getByTestId("craft").locator("svg")).toHaveCount(1);
  await expect(page.getByTestId("route").locator("text").first()).toBeVisible();
  await expect(page.getByTestId("trip-straight")).toContainText("km");
  await expect(page.getByTestId("trip-radiation")).toContainText("No source");
  await expect(page.getByTestId("trip-cmb")).toContainText("2.72548 K");
  await expect(page.getByTestId("trip-cmb")).toContainText("Fixsen 2009");
  await expect(page.getByTestId("trip-cmb")).toContainText("matches");
  await expect(page.getByTestId("trip-time")).toContainText("d");
  await expect(page.getByTestId("trip-dvout")).toContainText("km/s");
  await expect(page.getByTestId("now-speed")).toHaveText("0 m/s");
  await expect(page.getByTestId("when-stamp")).toBeVisible();
  await expect(page.getByTestId("when-date")).toContainText("UTC");
  await expect(page.getByTestId("when-day")).toContainText("Day");
  await expect(page.getByTestId("from")).toContainText("Earth");
  await expect(page.getByTestId("dest")).toContainText("Mars");
  const width = (id: string) => page.getByTestId(id).evaluate((el) => el.getBoundingClientRect().width);
  const fromStart = await width("from");
  const destStart = await width("dest");
  expect(fromStart).toBeGreaterThan(destStart * 4);
  const atStart = await page.getByTestId("when-date").innerText();
  await page.getByTestId("scrub").fill("1000");
  await expect(page.getByTestId("when-date")).not.toHaveText(atStart);
  expect(await width("dest")).toBeGreaterThan(destStart * 2);
  // the shared view bar has its own More control once the painted model is up, and the family Menu and the language picker have their openers; the journey's rows stay buttons
  const disclosures = await page.locator("details, [aria-expanded]").evaluateAll((nodes) =>
    nodes
      .filter((node) => {
        let current: Element | null = node;
        while (current) {
          if (["KAZOKU-VIEW-CONTROLS", "KAZOKU-MENU", "KAZOKU-LANGUAGE-PICKER", "UCHUSEN-SHIP-PICKER", "KAZOKU-OPTIONS-WINDOW"].includes(current.tagName)) return false;
          const root = current.getRootNode();
          current = current.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
        }
        return true;
      })
      .map((node) => `${node.tagName} ${node.getAttribute("aria-label") ?? node.getAttribute("data-testid") ?? ""}`.trim()),
  );
  expect(disclosures).toEqual([]);
  expect(found).toEqual([]);
});

test("choosing a place, a craft, a date and a view changes the trip and the address, and the address opens the same trip", async ({ page }) => {
  const found = problems(page);
  await open(page, URL);
  await page.getByTestId("to-moon").click();
  await expect(page.getByTestId("verdict")).toContainText("no braking engine");
  await page.getByTestId("picker-inline").click();
  await page.getByTestId("pick-saturn-v").click();
  await expect(page.getByTestId("verdict")).toContainText("Rated: 43.5 t to the Moon");
  await page.getByTestId("view-map").click();
  await expect(page.getByTestId("stage")).toHaveAttribute("data-view", "map");
  await expect(page.getByTestId("when-date")).toContainText("UTC");
  await expect(page.getByTestId("map").locator(".path-ahead")).toHaveCount(1);
  expect(page.url()).toContain("to=moon");
  expect(page.url()).toContain("craft=saturn-v");
  expect(page.url()).toContain("view=map");
  await open(page, page.url());
  await page.getByTestId("picker-inline").click();
  await expect(page.getByTestId("pick-saturn-v")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("view-map")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("to-mars").click();
  await page.getByTestId("when-1").click();
  await expect(page.getByTestId("when-1")).toHaveAttribute("aria-pressed", "true");
  expect(found).toEqual([]);
});

test("a craft that cannot go says why in one line and offers no Play; one that can only fly past says so", async ({ page }) => {
  await open(page, `${URL}&from=mars&to=earth&craft=saturn-v`);
  await expect(page.getByTestId("verdict")).toHaveAttribute("data-level", "cannot");
  await expect(page.getByTestId("verdict")).toContainText("leave from the Earth or the Moon");
  await expect(page.getByTestId("play")).toBeDisabled();
  await open(page, `${URL}&craft=sls&to=mars`);
  await expect(page.getByTestId("verdict")).toHaveAttribute("data-level", "flyby");
  await expect(page.getByTestId("verdict")).toContainText("not enough fuel on board to stop at Mars");
  await expect(page.getByTestId("play")).toBeEnabled();
  await open(page, `${URL}&craft=saturn-v&to=mars`);
  await expect(page.getByTestId("verdict")).toHaveAttribute("data-level", "not-rated");
});

test("Saturn V aimed past the solar system says it cannot and names the delta-v", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, `${URL}&from=earth&to=beyond&craft=saturn-v`);
  await expect(page.getByTestId("to-beyond")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("verdict")).toHaveAttribute("data-level", "cannot");
  await expect(page.getByTestId("verdict")).toContainText(/needs [\d,]+ m\/s/);
  await expect(page.locator("#verdict-because")).toContainText("not invented");
  await expect(page.getByTestId("blocked-why")).toContainText(/needs [\d,]+ m\/s/);
  await expect(page.getByTestId("play")).toBeDisabled();
  await page.screenshot({ path: "/tmp/its-batch/mass-ratio-desk.png" });
});

test("leaving the Moon for the Earth is rated for Saturn V and can be played; Falcon Heavy cannot leave", async ({ page }) => {
  await open(page, `${URL}&from=moon&to=earth&craft=saturn-v`);
  await expect(page.getByTestId("from-moon")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("verdict")).toHaveAttribute("data-level", "rated");
  await expect(page.getByTestId("verdict")).toContainText("Apollo 11");
  await expect(page.getByTestId("route")).toContainText("ATMOSPHERE");
  await expect(page.getByTestId("craft")).toHaveAttribute("data-stage", "Apollo command and service module");
  await expect(page.getByTestId("play")).toBeEnabled();
  await expect(page.getByText("Since departure")).toBeVisible();
  await page.getByTestId("view-map").click();
  const path = await page.getByTestId("map").locator(".path-ahead").boundingBox();
  // A phone's map is shorter than a desk's, so the bar is "not a dot", not a desk size.
  expect(path).not.toBeNull();
  expect(path!.width).toBeGreaterThan(20);
  expect(path!.height).toBeGreaterThan(10);
  await open(page, `${URL}&from=moon&to=earth&craft=falcon-heavy`);
  await expect(page.getByTestId("verdict")).toHaveAttribute("data-level", "cannot");
  await expect(page.getByTestId("play")).toBeDisabled();
});

test("Play counts down, flies, flips, brakes and ends on a summary; the numbers move and the clocks run", async ({ page }) => {
  const found = problems(page);
  await open(page, `${URL}&craft=saturn-v&to=moon&speed=4`);
  await expect(page.getByTestId("play")).not.toHaveAttribute("aria-pressed");
  await page.getByTestId("play").click();
  // the name (Pause, Play) says what a press does, so the chip does not also say pressed: that would be read twice
  await expect(page.getByTestId("play")).toHaveAttribute("data-lit", "true");
  await expect(page.getByTestId("play")).not.toHaveAttribute("aria-pressed");
  await expect(page.getByTestId("phase")).toHaveText("MAIN ENGINE PREHEATING");
  await expect(page.getByTestId("preheat")).toBeVisible();
  await expect(page.getByTestId("ignition")).toBeVisible({ timeout: 8000 });
  await expect(page.getByTestId("now-speed")).not.toHaveText("0 m/s", { timeout: 8000 });
  await expect(page.getByTestId("phase")).toHaveText("COASTING", { timeout: 15_000 });
  await expect(page.getByTestId("timer")).toContainText("DECELERATION BURN IN");
  await expect(page.getByTestId("summary")).toBeVisible({ timeout: 40_000 });
  await expect(page.getByTestId("summary")).toContainText("Earth → Moon");
  await expect(page.getByTestId("summary")).toContainText("Saturn V");
  await expect(page.getByTestId("play")).toHaveText("Fly it again");
  expect(found).toEqual([]);
});

test("seeking to a moment draws that moment on its own, and the end shows the summary", async ({ page }) => {
  await open(page, `${URL}&craft=kaminari&to=mars&t=30`);
  await expect(page.getByTestId("phase")).not.toHaveText("READY");
  await expect(page.getByTestId("now-since")).toContainText("T+");
  await open(page, `${URL}&craft=kaminari&to=mars&t=1000`);
  await expect(page.getByTestId("summary")).toBeVisible();
  await expect(page.getByTestId("now-speed")).toHaveText("0 m/s");
  await expect(page.getByTestId("summary-leaves")).toContainText("UTC");
  await expect(page.getByTestId("summary-arrives")).toContainText("UTC");
  await expect(page.getByTestId("summary")).toContainText("runs slower than clocks at the start and destination");
  await expect(page.getByTestId("summary")).toContainText("smaller than the times above");
  await expect(page.getByTestId("now-clocks")).toContainText("runs slower than clocks at the start and destination");
  const beside = await page.getByTestId("now-clocks").evaluate((note) => {
    const box = note.parentElement;
    const ship = box?.querySelector("[data-testid=now-ship]");
    const frame = box?.querySelector("[data-testid=now-frame]");
    if (!box || !ship || !frame) return false;
    const clocks = box.getBoundingClientRect();
    const line = note.getBoundingClientRect();
    const left = ship.getBoundingClientRect();
    const right = frame.getBoundingClientRect();
    return Math.abs(left.top - right.top) < 2 && line.top >= left.bottom - 1 && line.left <= clocks.left + 1 && line.right >= clocks.right - 1;
  });
  expect(beside, "the sentence sits under the two clocks").toBe(true);
  const fit = await page.getByTestId("summary").evaluate((el) => {
    const stage = el.closest("[data-testid=stage]");
    const card = el.getBoundingClientRect();
    const box = stage?.getBoundingClientRect();
    const inside = !!box && card.top >= box.top - 1 && card.bottom <= box.bottom + 1 && card.left >= box.left - 1 && card.right <= box.right + 1;
    return { inside, slack: el.clientHeight - el.scrollHeight };
  });
  expect(fit.inside, "the arrival card stays inside the stage").toBe(true);
  expect(fit.slack, "the arrival card shows every row").toBeGreaterThanOrEqual(-1);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByTestId("now-clocks").scrollIntoViewIfNeeded();
  await page.screenshot({ path: "/tmp/its-batch/twin-clocks-desk.png" });
  await open(page, `${URL}&craft=saturn-v&to=moon&t=1000`);
  await expect(page.getByTestId("summary")).toBeVisible();
  await expect(page.getByTestId("summary")).not.toContainText("runs slower");
  await expect(page.getByTestId("now-clocks")).toHaveCount(0);
});

test("no control is left in the browser's own style, and nothing scrolls sideways", async ({ page }) => {
  await open(page, URL);
  const bad = await page.evaluate(() => {
    const out: string[] = [];
    for (const node of document.querySelectorAll<HTMLElement>("button, input, select, textarea")) {
      const box = node.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) continue;
      const css = getComputedStyle(node);
      const name = `${node.tagName.toLowerCase()}${node.id ? `#${node.id}` : ""}${node.dataset.testid ? `[${node.dataset.testid}]` : ""}`;
      if (node.tagName === "INPUT" && (node as HTMLInputElement).type === "range") {
        if (css.appearance !== "none") out.push(`${name}: appearance ${css.appearance}`);
        continue;
      }
      if (css.borderTopLeftRadius === "0px") out.push(`${name}: square corners`);
      if (css.backgroundColor === "rgb(239, 239, 239)" || css.backgroundColor === "rgba(239, 239, 239, 1)") out.push(`${name}: the default grey`);
      if (box.height < 43.5) out.push(`${name}: ${box.height}px high`);
    }
    return out;
  });
  expect(bad).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("the page makes no WebGL context and asks for no frame while nothing moves", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __gl: number; __raf: number };
    w.__gl = 0;
    w.__raf = 0;
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      if (/webgl/i.test(kind)) w.__gl += 1;
      return (real as (...args: unknown[]) => unknown).call(this, kind, ...rest) as never;
    } as typeof real;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback: FrameRequestCallback) => {
      w.__raf += 1;
      return raf(callback);
    };
  });
  await open(page, `${URL}&look=line`);
  await expect(page.getByTestId("phase")).toHaveText("READY");
  const before = await page.evaluate(() => (window as unknown as { __raf: number }).__raf);
  await page.waitForTimeout(900);
  const after = await page.evaluate(() => (window as unknown as { __raf: number }).__raf);
  expect(after - before).toBe(0);
  await page.getByTestId("view-map").click();
  await page.locator("#speeds").getByRole("button", { name: "4×" }).click();
  await page.getByTestId("play").click();
  await expect(page.getByTestId("phase")).not.toHaveText("READY");
  await page.getByTestId("play").click();
  const paused = await page.evaluate(() => (window as unknown as { __raf: number }).__raf);
  await page.waitForTimeout(600);
  expect((await page.evaluate(() => (window as unknown as { __raf: number }).__raf)) - paused).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => (window as unknown as { __gl: number }).__gl)).toBe(0);
});

test("the Japanese page says its words in Japanese and keeps the trip", async ({ page }) => {
  await open(page, `${URL}&lang=ja`);
  await expect(page.getByTestId("phase")).toHaveText("準備完了");
  await expect(page.getByTestId("play")).toHaveText("再生");
  await expect(page.getByTestId("to-mars")).toHaveText("火星");
  await expect(page.getByTestId("verdict")).toHaveAttribute("data-level", "flyby");
  await page.getByTestId("picker-inline").click();
  await page.getByTestId("pick-saturn-v").click();
  await page.getByTestId("to-moon").click();
  await expect(page.getByTestId("trip-fuel")).toContainText("、");
});

test("after each burn only what is left is drawn: the whole rocket, the upper stage with its payload, then the payload", async ({ page }) => {
  const found = problems(page);
  await open(page, `${URL}&craft=saturn-v&to=moon`);
  await expect(page.getByTestId("craft")).toHaveAttribute("data-stage", "Saturn V");
  const size = async () => (await page.getByTestId("craft").locator("svg").innerHTML()).length;
  const whole = await size();
  await open(page, `${URL}&craft=saturn-v&to=moon&t=26`);
  await expect(page.getByTestId("craft")).toHaveAttribute("data-stage", "S-IVB with the Apollo spacecraft");
  const upper = await size();
  await open(page, `${URL}&craft=saturn-v&to=moon&t=51`);
  await expect(page.getByTestId("craft")).toHaveAttribute("data-stage", "Apollo command and service module");
  const payload = await size();
  expect(whole).toBeGreaterThan(upper);
  expect(upper).toBeGreaterThan(payload);
  await open(page, `${URL}&craft=falcon-heavy&to=mars&t=26`);
  await expect(page.getByTestId("craft")).toHaveAttribute("data-stage", "Upper stage with its payload");
  await open(page, `${URL}&craft=sls&to=moon&t=26`);
  await expect(page.getByTestId("craft")).toHaveAttribute("data-stage", "Upper stage with Orion");
  expect(found).toEqual([]);
});

test("Falcon Heavy at lift-off shows all three cores", async ({ page }) => {
  await open(page, `${URL}&craft=falcon-heavy&to=mars`);
  await expect(page.getByTestId("craft")).toHaveAttribute("data-stage", "Falcon Heavy");
  // three cores are many more paths than the upper stage and its payload
  await open(page, `${URL}&craft=falcon-heavy&to=mars`);
  const paths = await page.getByTestId("craft").locator("svg path").count();
  await open(page, `${URL}&craft=falcon-heavy&to=mars&t=26`);
  const upperPaths = await page.getByTestId("craft").locator("svg path").count();
  expect(paths).toBeGreaterThan(upperPaths * 2);
});

test("the Fuel row is the propellant used or n/a with a reason, and the payload has its own row, named for the target", async ({ page }) => {
  await open(page, `${URL}&craft=falcon-heavy&to=mars`);
  await expect(page.getByTestId("trip-payload")).toHaveText("16.8 t");
  await expect(page.locator("#trip").getByText("Payload to Mars")).toBeVisible();
  await expect(page.getByTestId("trip-fuel")).toContainText("n/a: it does not brake");
  await expect(page.getByTestId("trip-ratio")).toContainText("n/a: it does not brake");
  await open(page, `${URL}&craft=saturn-v&to=moon`);
  await expect(page.getByTestId("trip-payload")).toHaveText("43.5 t");
  await expect(page.getByTestId("trip-fuel")).toContainText("10.2 t");
  await expect(page.getByTestId("trip-escsurf")).toContainText("km/s");
  await expect(page.getByTestId("trip-escpark")).toContainText("km/s");
  await expect(page.getByTestId("trip-ratio")).toContainText("the braking burn only");
  await open(page, `${URL}&craft=saturn-v&to=mars`);
  await expect(page.getByTestId("trip-payload")).toContainText("n/a: no published payload figure covers a trip to Mars");
  await open(page, `${URL}&craft=kaminari&to=mars`);
  await expect(page.getByTestId("trip-fuel")).toContainText("/");
  await expect(page.getByTestId("trip-ratio")).toHaveText(/^[0-9]+\.[0-9]+, fits in the tanks$/);
  await expect(page.getByTestId("trip-escsurf")).toHaveCount(0);
  await expect(page.getByTestId("trip-payload")).toContainText("million t");
});

test("Side, Front, Rear, Cockpit and Map are one row, and each one changes the picture", async ({ page }) => {
  const found = problems(page);
  await open(page, `${URL}&look=line`);
  const names = ["side", "front", "rear", "cockpit", "chase", "orbit", "map"];
  const tops = [];
  for (const name of names) {
    const box = await page.getByTestId(`view-${name}`).boundingBox();
    expect(box).not.toBeNull();
    tops.push(box!.y);
  }
  expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(8);
  await page.getByTestId("view-front").click();
  await expect(page.getByTestId("stage")).toHaveAttribute("data-view", "front");
  await expect(page.getByTestId("dest")).toBeVisible();
  await expect(page.getByTestId("from")).toBeHidden();
  await expect(page.getByTestId("craft").locator("svg")).toHaveCount(1);
  expect(page.url()).toContain("view=front");
  await page.getByTestId("view-rear").click();
  await expect(page.getByTestId("stage")).toHaveAttribute("data-view", "rear");
  await expect(page.getByTestId("craft").locator("svg")).toHaveCount(1);
  await page.getByTestId("view-cockpit").click();
  await expect(page.getByTestId("stage")).toHaveAttribute("data-view", "cockpit");
  await expect(page.getByTestId("dest")).toBeVisible();
  await expect(page.getByTestId("dest")).toContainText("Mars");
  await expect(page.getByTestId("from")).toBeHidden();
  await expect(page.getByTestId("craft")).toBeHidden();
  await page.getByTestId("view-chase").click();
  await expect(page.getByTestId("stage")).toHaveAttribute("data-view", "chase");
  await expect(page.getByTestId("dest")).toBeVisible();
  await expect(page.getByTestId("craft").locator("svg")).toHaveCount(1);
  await page.getByTestId("view-orbit").click();
  await expect(page.getByTestId("stage")).toHaveAttribute("data-view", "orbit");
  await expect(page.getByTestId("dest")).toBeHidden();
  await expect(page.getByTestId("craft").locator("svg")).toHaveCount(1);
  await page.getByTestId("hold").click();
  await expect(page.getByTestId("hold")).toHaveAttribute("aria-pressed", "true");
  expect(page.url()).toContain("hold=1");
  const svg = page.getByTestId("craft").locator("svg");
  const box = await svg.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await page.mouse.move(box!.x + box!.width / 2 + 90, box!.y + box!.height / 2);
  await page.mouse.up();
  await expect(page.getByTestId("craft")).not.toHaveAttribute("data-yaw", "0");
  expect(found).toEqual([]);
});

test("Painted is the one WebGL context, and leaving Side lets it go", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __gl: number };
    w.__gl = 0;
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      if (/webgl/i.test(kind)) w.__gl += 1;
      return (real as (...args: unknown[]) => unknown).call(this, kind, ...rest) as never;
    } as typeof real;
  });
  await open(page, `${URL}&look=line`);
  expect(await page.evaluate(() => (window as unknown as { __gl: number }).__gl)).toBe(0);
  await page.getByTestId("look-painted").click();
  await expect(page.getByTestId("painted-rocket")).toBeVisible();
  await expect(page.getByTestId("painted-rocket")).toHaveAttribute("look", "painted");
  await expect(page.getByTestId("painted-controls")).toBeVisible();
  await expect(page.getByTestId("painted-note")).toBeHidden();
  const bar = await page.getByTestId("painted-bar").evaluate((node) => getComputedStyle(node).backgroundColor);
  expect(bar).toBe("rgb(28, 29, 34)");
  await expect.poll(() => page.getByTestId("painted-rocket").getAttribute("data-state")).toBe("3d");
  expect(await page.evaluate(() => (window as unknown as { __gl: number }).__gl)).toBeGreaterThan(0);
  await page.getByTestId("view-front").click();
  await expect(page.getByTestId("painted-rocket")).toBeVisible();
  await page.getByTestId("view-map").click();
  await expect(page.getByTestId("painted-rocket")).toHaveCount(0);
  const left = await page.evaluate(() => (window as unknown as { __gl: number }).__gl);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => (window as unknown as { __gl: number }).__gl)).toBe(left);
  await page.getByTestId("view-side").click();
  await expect(page.getByTestId("painted-rocket")).toBeVisible();
  expect(page.url()).not.toContain("look=");
});

test("the painted craft stays whole and every HUD block has the same backing", async ({ page }) => {
  await open(page, `${URL}&from=earth&to=jupiter&craft=falcon-heavy&look=painted`);
  const rocket = page.getByTestId("painted-rocket");
  await expect(rocket).toBeVisible();
  await expect(rocket).toHaveAttribute("look", "painted");
  const read = () => page.evaluate(() => {
    const stage = document.querySelector(".jr-stage")!.getBoundingClientRect();
    const craft = document.getElementById("painted-rocket")!.getBoundingClientRect();
    const box = (id: string) => document.getElementById(id)!.getBoundingClientRect();
    const hits = (a: DOMRect, b: DOMRect) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
    const speed = box("speed");
    const when = box("when-stamp");
    const phase = box("phase");
    return {
      inside: craft.width > 40 && craft.left >= stage.left - 1 && craft.right <= stage.right + 1 && craft.top >= stage.top - 1 && craft.bottom <= stage.bottom + 1,
      clear: !hits(craft, speed) && !hits(craft, when) && !hits(craft, phase),
      plate: getComputedStyle(document.getElementById("speed")!).backgroundColor,
    };
  });
  await expect.poll(async () => (await read()).inside).toBe(true);
  const start = await read();
  expect(start.clear).toBe(true);
  expect(start.plate).toBe("rgba(5, 10, 20, 0.82)");
  await page.getByTestId("scrub").evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = input.max;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.getByTestId("summary-close").click();
  await expect(page.getByTestId("phase")).toHaveText("ARRIVED");
  await expect.poll(async () => (await read()).inside).toBe(true);
  await expect.poll(async () => (await read()).clear).toBe(true);
});

test("a ship that burns all the way can be asked for 1 g, and a rocket is not offered the choice", async ({ page }) => {
  await open(page, `${URL}&craft=kaminari`);
  await expect(page.getByTestId("pull-field")).toBeVisible();
  await expect(page.getByTestId("pull-ship")).toHaveAttribute("aria-pressed", "true");
  const rated = await page.getByTestId("trip-time").innerText();
  const note = page.getByTestId("pull-longer");
  await expect(note).toBeVisible();
  await expect(note).toContainText("longer");
  await expect(note).toContainText("1 g");
  const compared = await note.innerText();
  await page.getByTestId("pull-1").click();
  await expect(page.getByTestId("pull-1")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("verdict")).toContainText("at 1 g");
  await expect(page.getByTestId("verdict")).toContainText("rated at 0.015 g");
  expect(page.url()).toContain("pull=1");
  expect(await page.getByTestId("trip-time").innerText()).not.toBe(rated);
  await expect(note).toHaveText(compared);
  await open(page, page.url());
  await expect(page.getByTestId("pull-1")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("picker-inline").click();
  await page.getByTestId("pick-kind-rocket").click();
  await page.getByTestId("pick-falcon-heavy").click();
  await expect(page.getByTestId("pull-field")).toBeHidden();
  await expect(page.getByTestId("pull-longer")).toBeHidden();
  expect(page.url()).not.toContain("pull=");
});

test("a rocket to Saturn can swing past Jupiter, and the path says it is an assist", async ({ page }) => {
  await open(page, `${URL}&from=earth&to=saturn&craft=falcon-heavy&view=map&via=jupiter`);
  await expect(page.getByTestId("via-field")).toBeVisible();
  await expect(page.getByTestId("via-jupiter")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("map").locator("[data-assist=jupiter]")).toHaveText("ASSIST");
  await expect(page.getByTestId("trip-swing")).toContainText("km/s");
  await expect(page.getByTestId("verdict")).toContainText("swings past Jupiter");
  expect(page.url()).toContain("via=jupiter");
  await page.getByTestId("via-direct").click();
  await expect(page.getByTestId("trip-swing")).toHaveCount(0);
  expect(page.url()).not.toContain("via=");
  await page.getByTestId("to-mars").click();
  await expect(page.getByTestId("via-field")).toBeHidden();
  await open(page, `${URL}&from=moon&to=saturn&craft=saturn-v`);
  await expect(page.getByTestId("via-field")).toBeHidden();
});

test("plan a departure, choose a launch window and fly the route shown on the map", async ({ page }) => {
  await open(page, `${URL}&look=line&play=0`);
  await page.getByTestId("plan-flight").click();
  await expect(page.getByTestId("stage")).toHaveAttribute("data-view", "map");
  await page.getByTestId("departure").fill("2030-01-01");
  await page.getByTestId("when-1").click();
  await expect(page.getByTestId("trip-time")).toContainText("est.");
  await expect(page.getByTestId("trip-fuel")).toContainText("Departure fuel unknown");
  await expect(page.getByTestId("plan-preview")).toContainText("Trip time");
  const leaves = await page.getByTestId("trip-leaves").innerText();
  expect(page.url()).toContain("date=2030-01-01");
  await open(page, page.url());
  await expect(page.getByTestId("when-1")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("trip-leaves")).toHaveText(leaves);
  await page.getByTestId("play").click();
  await expect(page.getByTestId("play")).toHaveAttribute("data-lit", "true");
});

test("closing the planner keeps a newly chosen date in the link", async ({ page }) => {
  await open(page, "/uchusen-rockets/journey.html?plan=1&look=line");
  await page.getByTestId("departure").fill("2030-01-01");
  await page.getByTestId("plan-flight").click();
  expect(page.url()).not.toContain("plan=1");
  expect(page.url()).toContain("date=2030-01-01");
  await open(page, page.url());
  await page.getByTestId("plan-flight").click();
  await expect(page.getByTestId("departure")).toHaveValue("2030-01-01");
});

test("the planner keeps flybys in order and direct clears them", async ({ page }) => {
  await open(page, "/uchusen-rockets/journey.html?date=2109-10-01&look=line&plan=1&to=uranus");
  await page.getByTestId("via-saturn").click();
  await page.getByTestId("via-jupiter").click();
  expect(page.url()).toContain("via=jupiter%2Csaturn");
  await expect(page.getByTestId("via-saturn")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("when-0")).toContainText("27 Oct 2109");
  await expect(page.getByTestId("play")).toBeEnabled();
  const markers = page.getByTestId("map").locator("[data-assist]");
  await expect(markers).toHaveCount(2);
  await expect(markers.nth(0)).toHaveAttribute("data-assist", "jupiter");
  await expect(markers.nth(1)).toHaveAttribute("data-assist", "saturn");
  await page.getByTestId("via-direct").click();
  expect(page.url()).not.toContain("via=");
  await expect(page.getByTestId("play")).toBeEnabled();
  await expect(markers).toHaveCount(0);
});

test("the demo lines up the other planets and keeps the flight and the choice in the address", async ({ page }) => {
  await open(page, `${URL}&look=line&view=map&play=0`);
  await expect(page.getByTestId("planets-real")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("scrub").fill("520");
  const date = await page.getByTestId("now-date").innerText();
  await page.getByTestId("planets-demo").click();
  await expect(page.getByTestId("now-date")).toHaveText(date);
  await expect(page.getByTestId("demo-note")).toContainText("made up");
  await expect(page.getByTestId("map").locator("[data-demo-planet]")).toHaveCount(6);
  await expect(page.getByTestId("passes")).toBeVisible();
  expect(page.url()).toContain("planets=demo");
  await open(page, page.url());
  await expect(page.getByTestId("planets-demo")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("planets-real").click();
  await expect(page.getByTestId("demo-note")).toBeHidden();
  await expect(page.getByTestId("map").locator("[data-demo-planet]")).toHaveCount(0);
  expect(page.url()).toContain("planets=real");
});

test("perceived size is the default and the destination grows through the trip; true size is a choice", async ({ page }) => {
  await open(page, URL);
  await expect(page.getByTestId("size-perceived")).toHaveAttribute("aria-pressed", "true");
  expect(page.url()).not.toContain("size=");
  const span = () => page.getByTestId("dest").getAttribute("data-span").then((value) => Number(value));
  const start = await span();
  expect(start).toBeLessThan(0.08);
  await page.getByTestId("scrub").fill("400");
  const mid = await span();
  await page.getByTestId("scrub").fill("1000");
  const end = await span();
  expect(mid).toBeGreaterThan(start);
  expect(end).toBeGreaterThan(mid);
  expect(end).toBeGreaterThan(0.5);
  await page.getByTestId("size-true").click();
  expect(page.url()).toContain("size=true");
  await expect(page.getByTestId("size-true")).toHaveAttribute("aria-pressed", "true");
});

test("Painted draws a painted planet and the craft's painted model", async ({ page }) => {
  await open(page, `${URL}&look=painted`);
  await expect(page.getByTestId("stage")).toHaveAttribute("data-look", "painted");
  const planet = page.getByTestId("dest").locator("wakusei-body");
  await expect(planet).toHaveAttribute("body", "mars");
  await expect(planet).toHaveAttribute("look", "painted");
  await expect(page.getByTestId("painted-rocket")).toBeVisible();
  await expect(page.getByTestId("from").locator("chikyu-earth-realistic")).toBeVisible();
});

test("the arrival card closes by the cross, Escape and a click outside, and Summary opens it again", async ({ page }) => {
  await open(page, `${URL}&craft=saturn-v&to=moon&t=1000`);
  const card = page.getByTestId("summary");
  await expect(card).toBeVisible();
  const stage = await page.getByTestId("stage").boundingBox();
  const box = await card.boundingBox();
  expect(stage && box && box.width < stage.width * 0.9).toBe(true);
  await page.getByTestId("summary-close").click();
  await expect(card).toBeHidden();
  await page.getByTestId("summary-open").click();
  await expect(card).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(card).toBeHidden();
  await page.getByTestId("summary-open").click();
  await page.getByTestId("stage").click({ position: { x: 8, y: 8 } });
  await expect(card).toBeHidden();
});

test("a trip that cannot start says why on the stage and on Play, and can leave from the Earth", async ({ page }) => {
  await open(page, `${URL}&from=uranus&to=saturn&craft=falcon-heavy`);
  await expect(page.getByTestId("blocked")).toBeVisible();
  await expect(page.getByTestId("blocked-title")).toHaveText("NO TRIP");
  await expect(page.getByTestId("phase")).toHaveText("");
  await expect(page.getByTestId("blocked-why")).toContainText("leave from the Earth or the Moon");
  await expect(page.getByTestId("play")).toBeDisabled();
  await expect(page.getByTestId("play")).toHaveAttribute("title", /leave from the Earth or the Moon/);
  await page.getByTestId("leave-earth").click();
  await expect(page.getByTestId("from-earth")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("blocked")).toBeHidden();
  await expect(page.getByTestId("play")).toBeEnabled();
});

test("the header links to Explore on one row, names the journey and offers Help", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, URL);
  const bar = page.locator("header nav");
  const links = bar.locator(":scope > a");
  await expect(links).toHaveText(["Rockets", "Explore", "Docs"]);
  await expect(page.locator('kazoku-page-header [part="line"]')).toContainText("journey mode");
  const tops = await bar.locator(":scope > a, :scope > kazoku-menu").evaluateAll((nodes) => nodes.map((node) => Math.round(node.getBoundingClientRect().top)));
  expect(new Set(tops).size, tops.join(",")).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await bar.locator("kazoku-menu .opener").click();
  await expect(bar.getByRole("button", { name: "Help" })).toBeVisible();
  await page.keyboard.press("Escape");
  await bar.locator('a[href="./#explore"]').first().click();
  await expect(page.locator("#tab-explore")).toHaveAttribute("aria-selected", "true");
  for (const file of ["compare", "journey", "fleet-db", "yard", "embed-page"]) {
    await expect(page.locator(`#explore a[href="${file}.html"]`)).toBeVisible();
  }
  await page.locator("#tab-rockets").click();
  await expect(page.getByTestId("more-builder")).toBeVisible();
});

test("a fast trip shows a hotter microwave sky ahead", async ({ page }) => {
  await open(page, `${URL}&craft=kaminari&to=neptune&pull=1`);
  await page.getByTestId("picker-inline").click();
  await expect(page.getByTestId("pick-fleet-02")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("trip-radiation")).toContainText("No source");
  await expect(page.getByTestId("trip-cmb")).toContainText("straight ahead");
  const text = await page.getByTestId("trip-cmb").innerText();
  const kelvin = Number(text.match(/([\d.]+) K straight/)?.[1]);
  expect(kelvin).toBeGreaterThan(2.73);
});

test("the ship turns round for the braking burn, and the timeline names the flip", async ({ page }) => {
  await open(page, `${URL}&craft=kaminari&to=mars`);
  await expect(page.getByTestId("route-flip")).toHaveText("TURNING AROUND");
  await page.locator("#scrub").evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "800";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await expect(page.getByTestId("phase")).toHaveText("DECELERATE");
  await expect.poll(() => page.locator("#craft").evaluate((node) => (node as HTMLElement).style.getPropertyValue("--turn"))).toBe("-90.0deg");
  await expect.poll(() => page.locator("#route g").last().getAttribute("data-turned")).toBe("180.0");
});

test("no braking shows where keeping on would reach, out to Andromeda", async ({ page }) => {
  await open(page, `${URL}&craft=kaminari&to=mars`);
  const toggle = page.getByTestId("no-brake");
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  const route = page.getByTestId("route");
  await expect(route).toHaveAttribute("data-coast", "1");
  await expect(route.getByTestId("coast-title")).toContainText("0.015 g");
  await expect(route.getByTestId("coast-title")).toContainText("no braking");
  await expect(route.getByTestId("coast-proxima")).toHaveText("Proxima");
  await expect(route.getByTestId("coast-centre")).toContainText("Galactic");
  await expect(route.getByTestId("coast-centre")).toContainText("centre");
  await expect(route.getByTestId("coast-andromeda")).toHaveText("Andromeda");
  await expect(route.getByTestId("coast-ship")).toContainText("Ship");
  await expect(route.getByTestId("coast-earth")).toContainText("Earth");
  await expect(route).toContainText("1 light second");
  await expect(route).toContainText("1 million ly");
  const before = Number(await route.getByTestId("coast-mark").getAttribute("data-x"));
  const shipBefore = await route.getByTestId("coast-ship").textContent();
  await page.locator("#scrub").evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "800";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await expect(page.getByTestId("phase")).toHaveText("DECELERATE");
  const after = Number(await route.getByTestId("coast-mark").getAttribute("data-x"));
  const proxima = Number(await route.getByTestId("coast-proxima").getAttribute("x"));
  expect(after).toBeGreaterThan(before);
  expect(after).toBeLessThan(proxima);
  await expect.poll(async () => route.getByTestId("coast-ship").textContent()).not.toBe(shipBefore);
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(route.getByTestId("route-flip")).toHaveText("TURNING AROUND");
  await expect(route.getByTestId("coast-andromeda")).toHaveCount(0);
});

test("on a phone the view buttons and the zoom controls never cover the date or the other readouts, at 390 and 360 pixels wide", async ({ page }) => {
  type Box = { name: string; x: number; y: number; width: number; height: number };
  const boxes = (): Promise<Box[]> =>
    page.evaluate(() => {
      const shown = (node: Element) => !(node as HTMLElement).hidden && getComputedStyle(node).visibility !== "hidden" && getComputedStyle(node).display !== "none";
      const box = (node: Element, name: string) => {
        const r = node.getBoundingClientRect();
        return { name, x: r.x, y: r.y, width: r.width, height: r.height };
      };
      const hud = [...document.querySelectorAll("#views button, .jr-hud > *")].filter((node) => shown(node) && (node.textContent ?? "").trim() !== "").map((node) => box(node, (node as HTMLElement).dataset.testid ?? node.id));
      const bar = document.querySelector(".jr-stage > kazoku-view-controls");
      const zoom = [...(bar?.shadowRoot?.querySelectorAll("button") ?? [])].filter((node) => shown(node) && (node as HTMLElement).offsetParent !== null).map((node) => box(node, `view-controls ${node.getAttribute("data-b")}`));
      return [...hud, ...zoom];
    });
  const crossing = (all: Box[]): string[] => {
    const found: string[] = [];
    for (const [i, a] of all.entries())
      for (const b of all.slice(i + 1)) {
        const buttons = (a.name.startsWith("view-") && b.name.startsWith("view-")) || (a.name.startsWith("view-controls") && b.name.startsWith("view-controls"));
        if (!buttons && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height) found.push(`${a.name} over ${b.name}`);
      }
    return found;
  };
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    await open(page, `${URL}&craft=saturn-v&to=moon&speed=4`);
    const rest = await boxes();
    expect(rest.some((one) => one.name === "when-stamp"), `the date is shown at ${width}`).toBe(true);
    expect(crossing(rest), `at rest, ${width} px`).toEqual([]);
    await page.getByTestId("play").click();
    await expect(page.getByTestId("preheat")).toBeVisible();
    expect(crossing(await boxes()), `preheating, ${width} px`).toEqual([]);
    await expect(page.getByTestId("ignition")).toBeVisible({ timeout: 8000 });
    expect(crossing(await boxes()), `counting down, ${width} px`).toEqual([]);
    await expect(page.getByTestId("phase")).toHaveText("COASTING", { timeout: 15_000 });
    await expect(page.getByTestId("timer")).toBeVisible();
    expect(crossing(await boxes()), `coasting, ${width} px`).toEqual([]);
    await expect(page.getByTestId("phase")).toHaveText("DECELERATION BURN", { timeout: 20_000 });
    await expect(page.getByTestId("accel")).toBeVisible();
    expect(crossing(await boxes()), `braking, ${width} px`).toEqual([]);
  }
});

test.describe("every view opens moving", () => {
  test.use({ reducedMotion: "no-preference" });

  // The route carries no planet, which turns by itself on the origin too: only the trip's own play moves it.
  test("the trip plays by itself, and its route changes between two frames", async ({ page }) => {
    await open(page, `${URL}&look=line`);
    const route = page.getByTestId("route");
    const first = await route.screenshot();
    await expect(page.getByTestId("play")).toHaveAttribute("data-lit", "true");
    await expect.poll(async () => !(await route.screenshot()).equals(first), { timeout: 30_000 }).toBe(true);
  });

  test("reduced motion keeps the trip still, with Play ready", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, `${URL}&look=line`);
    await expect(page.getByTestId("play")).toHaveAttribute("data-lit", "false");
    await expectStillPicture(page, () => page.getByTestId("route").screenshot(), "the trip stays still");
  });

  test("a held address stays held: Pause is written to it, and the trip stays still on a reload", async ({ page }) => {
    await open(page, `${URL}&look=line`);
    await page.getByTestId("play").click();
    await expect(page.getByTestId("play")).toHaveAttribute("data-lit", "false");
    await expect(page).toHaveURL(/play=0/);
    await page.reload();
    await expect(page.getByTestId("play")).toHaveAttribute("data-lit", "false");
    await expectStillPicture(page, () => page.getByTestId("route").screenshot(), "the held trip stays still");
  });

  test("the play label says what a press will do, and data-lit says what is on", async ({ page }) => {
    await open(page, `${URL}&look=line`);
    const play = page.getByTestId("play");
    const label = page.locator("#play-label");
    const refill = () => page.evaluate(() => {
      const word = (window as unknown as { uchusenLanguage?: { word(key: string): string | undefined } }).uchusenLanguage?.word;
      if (!word) return;
      document.querySelectorAll("[data-say]").forEach((el) => {
        const text = word((el as HTMLElement).dataset.say ?? "");
        if (text !== undefined) el.textContent = text;
      });
    });
    await expect(play).toHaveAttribute("data-lit", "true");
    await expect(label).toHaveText("Pause");
    await refill();
    await expect(play).toHaveAttribute("data-lit", "true");
    await expect(label).toHaveText("Pause");
    await play.click();
    await expect(play).toHaveAttribute("data-lit", "false");
    await expect(label).toHaveText("Play");
    await refill();
    await expect(play).toHaveAttribute("data-lit", "false");
    await expect(label).toHaveText("Play");
  });
});
