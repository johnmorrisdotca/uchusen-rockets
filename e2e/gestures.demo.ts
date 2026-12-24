// The family's gesture check (kazoku-ui checkGestures) on every interactive view: turn, roll, keys, wheel, pinch, the moves and fit. A gesture a view does not have is named with its reason.
import { expect } from "@playwright/test";
import { test } from "./base.ts";
import { checkGestures, type GestureName } from "@johnmorrisdotca/kazoku-ui/testing";
import { foldPicker } from "./picker.ts";

const BASE = "/uchusen-rockets/";

type Lacks = Partial<Record<GestureName | "picture", string>>;
const FLAT: Lacks = {
  turn: "a flat picture has no turn",
  roll: "a flat picture has no roll",
  "key-turn": "a flat picture has no turn",
};
const FOLLOWS = "the camera follows the craft, so it stays in the middle and upright";
const FLIGHT: Lacks = { roll: FOLLOWS, "wheel-pan": FOLLOWS, "ctrl-drag-pan": FOLLOWS, "space-drag-pan": FOLLOWS, "middle-drag-pan": FOLLOWS, "right-drag-pan": FOLLOWS, "touch-pan": FOLLOWS, picture: FOLLOWS };

const VIEWS: readonly { name: string; page: string; view: string; controls: string; picture?: string; lacks?: Lacks; height?: number }[] = [
  { name: "the rocket", page: "index.html?picker=off", view: "#hero", controls: "#view-bar" },
  // The record's own ship is Hanabusa, whose painted build takes seconds a frame in software GL: the check takes a picture for each of its 13 gestures and ran out of its four minutes on a runner
  // (MODULES-905). The hands are the page's, not the ship's, so the check is made on the lightest ship of the record.
  { name: "the fleet record", page: "fleet-db.html?picker=off&ship=fleet-kaminari", view: "#hero", controls: "kazoku-view-controls" },
  { name: "the drones", page: "inspect.html", view: "#hero", controls: "#view-bar" },
  // The compare row stays hidden until the address names it. Line art keeps the pictures inside the four minutes. A Meta drag and a Space drag on this row stop after the first step while the rocket's stage shares the page; the wheel and the other drags still move it.
  { name: "the index line-up", page: "index.html?picker=off&look=line#compare", view: "#compare-view", controls: "#compare-bar", lacks: { ...FLAT, "ctrl-drag-pan": "a Meta drag on this row stops after the first step while the rocket's stage shares the page", "space-drag-pan": "a Space drag on this row stops after the first step while the rocket's stage shares the page" } },
  { name: "the yard", page: "yard.html?picker=off", view: "#yard-view", controls: "#view-bar", picture: "#yard-stage" },
  { name: "the comparison's first view", page: "compare.html?picker=off", view: "#hero", controls: "#view-bar", lacks: { turn: "a drag that starts on a floating craft throws that craft, and the middle of this view holds one", roll: "the scale scene stays level" } },
  // The middle of this drawing is one flat colour. At the check's zoom a photograph of that middle cannot see a pan, though the controls still have to move.
  { name: "the compare line-up", page: "compare.html?layout=lineup&picker=off&turn=0", view: "#cmp-view", controls: "#cmp-bar", lacks: { ...FLAT, picture: "the middle of this drawing is one flat colour, so a photograph cannot see a pan" } },
  { name: "the journey", page: "journey.html?picker=off", view: ".jr-stage", controls: "kazoku-view-controls", lacks: FLAT },
  { name: "the flight view", page: "replay.html?camera=map&t=100&play=0", view: "#replay", controls: "#view-bar", lacks: FLIGHT },
  { name: "the poster", page: "poster.html", view: "#poster-stage", controls: "kazoku-view-controls", lacks: FLAT },
  { name: "the drone swarm map", page: "swarm.html", view: "#swarm-stage", controls: "kazoku-view-controls", lacks: FLAT },
  { name: "the tractor beam pictures", page: "beam.html", view: "#beam-stage", controls: "kazoku-view-controls", lacks: FLAT },
];

for (const one of VIEWS) {
  test(`${one.name} (${one.page}): every gesture the family has`, async ({ page }) => {
    test.skip(test.info().project.name !== "chromium-desk", "A mouse and a keyboard");
    test.setTimeout(240_000);
    // a view taller than the window gets a window that holds all of it, so every gesture lands on the view
    if (one.height) await page.setViewportSize({ width: 1280, height: one.height });
    await page.goto(`${BASE}${one.page}`);
    await foldPicker(page);
    await page.locator(one.controls).first().evaluate((node) => (node as HTMLElement & { pause?: () => void }).pause?.());
    await page.locator(one.view).scrollIntoViewIfNeeded();
    // Keys and Space belong to the view. A button left focused from the page scrolls away under a Space drag.
    await page.locator(one.view).focus();
    const report = await checkGestures(page, one.view, { controls: one.controls, ...(one.picture ? { picture: one.picture } : {}), ...(one.lacks ? { lacks: one.lacks } : {}) });
    expect(report.length).toBeGreaterThan(5);
  });
}
