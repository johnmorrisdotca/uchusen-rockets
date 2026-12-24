// Following any craft of a flight: a made-up rocket whose four craft go four ways, the clock that lets nothing slip by, where the name tags stand, the small picture, and turning the camera away and back.
import { strict as assert } from "node:assert";
import { Vector3 } from "three";
import { afterEach, beforeEach, describe, test, vi } from "vitest";
import { hullCameras } from "../src/data/hullCameras.ts";
import { loadFlightPath } from "../src/flightpath/catalogue.ts";
import { openFlight, type PackedFlight, type PackedTrack, STEPS } from "../src/flightpath/decode.ts";
import { craftAt, type FlightPath } from "../src/flightpath/index.ts";
import { carrierAt } from "../src/flightpath/state.ts";
import { moved, type Reader, UNMOVED } from "../src/replay/cameras.ts";
import { coastsOf, endOf, flyers, hurryAt, RUN_OUT, timelineOf } from "../src/replay/clock.ts";
import type { ReplayState, UchusenReplay } from "../src/replay/element.ts";
import { bindHands } from "../src/replay/hands.ts";
import { SHELLS } from "../src/replay/hull.ts";
import { type Box, clearOf, craftUnder, edgeAt, type Mark } from "../src/replay/marks.ts";
import { goneAt } from "../src/replay/overlay.ts";
import { frameAt, into } from "../src/replay/place.ts";
import { HELD } from "../src/replay/pose.ts";
import { WORDS } from "../src/replay/words.ts";
import { type PageNode, page, Reflections, Renderer, renderers, until } from "./stage.ts";

const made = vi.hoisted(() => ({}) as { Renderer: unknown; Reflections: unknown });
vi.mock("three", async (original) => ({
  ...(await original<typeof import("three")>()),
  get WebGLRenderer() {
    return made.Renderer;
  },
  get PMREMGenerator() {
    return made.Reflections;
  },
}));
Object.assign(made, { Renderer, Reflections });
vi.mock("../src/flightpath/catalogue.ts", async (original) => {
  const real = await original<typeof import("../src/flightpath/catalogue.ts")>();
  return { ...real, loadFlightPath: vi.fn(real.loadFlightPath) };
});
await import("../src/replay/element.ts");

const near = (a: number, b: number, off: number, what = "") => assert.ok(Math.abs(a - b) <= off, `${what} ${a} is not within ${off} of ${b}`);

/** A craft that goes straight up at `climb` and north at `north` degrees a second, nose up, a point every five seconds. */
function track(from: number, to: number, [height, climb]: readonly [number, number], [latitude, north]: readonly [number, number], rest: Omit<PackedTrack, "legs" | "basis" | "pivot">): PackedTrack {
  const rows: number[][] = [];
  for (let t = from; t <= to; t += 5) rows.push([t, latitude + north * (t - from), -80, height + climb * (t - from), north, 0, climb, 0, 0, 0, 1]);
  const steps = rows.map((row) => row.map((one, k) => Math.round(one / STEPS[k]!)));
  return { pivot: 20, basis: [[from, "c"]], ...rest, legs: [steps[0]!.map((_, k) => steps.map((row, i) => row[k]! - (i ? steps[i - 1]![k]! : 0)))] };
}
const SIDE = 3.7;
// two side boosters leave at 150 s, the core and the upper stage part at 200 s
const PACKED: PackedFlight = {
  id: "made-up",
  liftoff: "2026-01-01T12:00:00Z",
  shipOnStack: 40,
  within: null,
  sources: ["made up"],
  crafts: [
    { id: "ship", name: "Upper stage", nameJa: "上段" },
    { id: "booster", name: "Core", nameJa: "中央", share: 1 / 3 },
    { id: "left", name: "Left booster", nameJa: "左", share: 1 / 3, mount: [-SIDE, 0, 0] },
    { id: "right", name: "Right booster", nameJa: "右", share: 1 / 3, mount: [SIDE, 0, 0] },
  ],
  events: [
    ["liftoff", "Liftoff", 0, "k", "c", 0],
    ["sides", "Side boosters away", 150, "k", "c", 0],
    ["separation", "Stages part", 200, "k", "c", 0],
    ["core-lost", "Core lost", 420, "b", "c", 0],
    ["left-landing", "Left lands", 400, "left", "c", 0],
    ["right-landing", "Right lands", 405, "right", "c", 0],
    ["second-burn", "Second burn", 2_500, "s", "c", 0],
  ],
  tracks: {
    stack: track(0, 200, [20, 600], [28, 0.001], { ending: "parted", engines: [[0, 27], [150, 9]] }),
    booster: track(200, 420, [120_020, -100], [28.2, 0.005], { ending: "lost", engines: [[200, 0]] }),
    left: track(150, 400, [90_020, -355], [28.15, -0.0005], { ending: "landed", engines: [[150, 0], [380, 1], [400, 0]] }),
    right: track(150, 405, [90_020, -350], [28.15, -0.0004], { ending: "landed", engines: [[150, 0], [385, 1], [405, 0]] }),
    ship: track(200, 3_000, [120_060, 40], [28.2, 0.02], { ending: "orbit", engines: [[200, 1], [500, 0], [2_500, 1], [2_510, 0]] }),
  },
};
const four = (): FlightPath => openFlight(PACKED);

describe("a flight of four craft", () => {
  const path = four();

  test("each is carried until it separates, and then flies on its own", () => {
    assert.deepEqual(flyers(path), ["ship", "booster", "left", "right"]);
    assert.deepEqual(path.crafts.map(({ parted, ending }) => [parted, ending]), [[200, "orbit"], [200, "lost"], [150, "landed"], [150, "landed"]]);
    for (const [craft, parted] of [["left", 150], ["ship", 200]] as const) {
      assert.equal(carrierAt(path, craft, parted - 0.01), "stack");
      assert.equal(carrierAt(path, craft, parted), craft);
      assert.equal(craftAt(path, craft, parted - 1).phase, "joined");
      assert.equal(craftAt(path, craft, parted + 1).phase, "flying");
    }
    // side by side: the two boosters are as far apart as they are mounted, and each burns its own nine engines
    const [left, right] = [craftAt(path, "left", 100), craftAt(path, "right", 100)];
    const at = into(frameAt(left.latitude, left.longitude, left.height), frameAt(right.latitude, right.longitude, right.height).at);
    near(Math.hypot(...at), 2 * SIDE, 0.01, "metres between them");
    assert.deepEqual([left.engines, craftAt(path, "booster", 100).engines, craftAt(path, "ship", 100).engines, craftAt(path, "stack", 100).engines], [9, 9, 0, 27]);
  });

  test("a coast is played fast only while no craft that is on screen has something to do", () => {
    const coast = (others: readonly string[]) => timelineOf(path, "ship", others).stretches.filter((one) => one.coast).map(({ from, to }) => [from, to]);
    assert.deepEqual(coast([]), [[500, 2_500], [2_510, 3_000]]);
    assert.deepEqual(coast(["booster", "left", "right"]), coast([]), "they are all down by then");
    // the core coasts from 200 s on, but the others burn and land
    const alone = timelineOf(path, "booster");
    assert.ok(hurryAt(alone, 220) > 1);
    for (const others of [["ship"], ["left"], ["left", "right"]]) {
      const line = timelineOf(path, "booster", others, 0);
      for (let t = 375; t < 405; t++) assert.equal(hurryAt(line, t), 1, `${others} at ${t}`);
    }
    // a landing stays on screen some seconds
    assert.equal(hurryAt(timelineOf(path, "ship", ["booster"], 0), 420 + RUN_OUT - 0.5), 1);
    assert.equal(timelineOf(path, "left", [], 900).to, 900, "it can be made to last longer");
  });

  test("every real flight's burns, landings and events pass at the speed they were flown, whoever is followed", async () => {
    for (const id of ["starship-flight-16", "starship-flight-5", "starship-flight-7", "falcon-9-starlink-2019"] as const) {
      const real = await loadFlightPath(id);
      const ids = flyers(real);
      for (const follow of ids) {
        const line = timelineOf(real, follow, ids.filter((one) => one !== follow));
        for (const other of ids) {
          for (const { t } of real.events.filter((one) => one.vehicle === other && one.t < line.to)) assert.ok(hurryAt(line, t) < 1.01, `${id}, following ${follow}: ${other} at ${t}`);
          const { t: times } = real.tracks[other]!;
          const still = coastsOf(real.tracks[other]!);
          for (const t of times) if (t < line.to && t > line.from && !still.some(([from, to]) => t > from && t < to)) assert.ok(hurryAt(line, t) < 1.01, `${id}, following ${follow}: ${other} at ${t}`);
        }
      }
    }
  });

  test("a craft that came down stays to be seen, a lost one a minute", () => {
    assert.equal(goneAt(path, "left"), 400 + HELD);
    assert.equal(goneAt(path, "booster"), 480);
  });
});

describe("the camera in the reader's hands", () => {
  const here = frameAt(28, -80, 5_000);
  const shot = { eye: [0, 10, 100], look: [0, 0, 0], up: [0, 1, 0], fov: 30 } as const;
  const as = (reader: Partial<Reader>) => moved({ ...shot, eye: [...shot.eye], look: [...shot.look], up: [...shot.up] }, { ...UNMOVED, ...reader }, here);
  const size = (v: readonly number[]) => Math.hypot(...v);

  test("round the craft it keeps its distance and looks at it", () => {
    const turned = as({ yaw: 90 });
    near(size(turned.eye), size(shot.eye), 1e-6);
    near(Math.abs(turned.eye[0]!), 100, 1e-6);
    assert.deepEqual(turned.look.map((one) => Math.round(one * 1e6) / 1e6 + 0), [0, 0, 0]);
  });

  test("looking around it stays where it is, and can turn its back on the craft", () => {
    const back = as({ pan: 180 });
    for (const [i, one] of back.eye.entries()) near(one, shot.eye[i]!, 1e-6);
    const way = new Vector3(...back.look).sub(new Vector3(...back.eye)).normalize();
    assert.ok(way.z > 0.9, `${way.toArray()}`);
    near(new Vector3(...as({ nod: 30 }).look).sub(new Vector3(...shot.eye)).normalize().y, Math.sin(Math.atan2(-10, 100) + Math.PI / 6), 0.02);
  });

  test("rolled, the picture turns clockwise and what it looks at stays in the middle", () => {
    const rolled = as({ roll: 90 });
    assert.deepEqual([rolled.eye, rolled.look], [[...shot.eye], [...shot.look]]);
    // the camera looks along -z: turned clockwise by a quarter, the top of the picture shows what was on its left
    near(rolled.up[0]!, -1, 1e-9);
  });

  test("zoom only narrows what it sees", () => {
    const zoomed = as({ zoom: 4 });
    assert.deepEqual(zoomed.eye, shot.eye);
    near(Math.tan((zoomed.fov * Math.PI) / 360), Math.tan((30 * Math.PI) / 360) / 4, 1e-9);
    assert.ok(as({ zoom: 0.1 }).fov <= 100);
  });
});

describe("the name tags", () => {
  const picture = { width: 800, height: 400 };

  test("stand at the edge on the side where the craft is", () => {
    assert.deepEqual(edgeAt([1, 0], picture, 10), [790, 200]);
    assert.deepEqual(edgeAt([-5, 0], picture, 10), [10, 200]);
    assert.deepEqual(edgeAt([0, 3], picture, 10), [400, 390]);
    const [x, y] = edgeAt([-1, -1], picture, 10);
    assert.deepEqual([x, y], [210, 10]);
  });

  test("keep off the numbers and the small picture, by the shortest way", () => {
    const numbers: Box = { x: 0, y: 0, width: 200, height: 120 };
    const tag: Box = { x: 150, y: 100, width: 80, height: 30 };
    assert.deepEqual(clearOf(tag, [numbers], picture), { ...tag, y: 121 });
    assert.deepEqual(clearOf(tag, [], picture), tag);
    const placed = clearOf({ x: 700, y: 380, width: 90, height: 20 }, [{ x: 600, y: 200, width: 200, height: 200 }], picture);
    assert.ok(placed.x + placed.width <= 600 || placed.y + placed.height <= 200, JSON.stringify(placed));
    // a phone's top right corner, with words on both sides and other tags under them
    const phone = { width: 294, height: 336 };
    const taken: Box[] = [{ x: 8, y: 8, width: 150, height: 78 }, { x: 170, y: 8, width: 116, height: 140 }, { x: 20, y: 87, width: 150, height: 24 }, { x: 156, y: 188, width: 130, height: 98 }];
    const free = clearOf({ x: 168, y: 4, width: 104, height: 24 }, taken, phone);
    for (const one of taken) assert.ok(free.x + free.width <= one.x || free.x >= one.x + one.width || free.y + free.height <= one.y || free.y >= one.y + one.height, JSON.stringify([free, one]));
    assert.deepEqual(clearOf(tag, [{ x: 0, y: 0, ...picture }], picture), tag, "it stays where nothing is free");
  });

  test("a press is for the nearest craft that can be seen, within reach", () => {
    const mark = (craft: string, x: number, more: Partial<Mark> = {}): Mark => ({ craft, x, y: 0.5, ends: [x, 0.75, x, 0.25], tall: 200, seen: true, hidden: false, way: [0, 0], away: 0, lost: false, ...more });
    const marks = [mark("ship", 0.5), mark("booster", 0.6), mark("left", 0.7, { hidden: true }), mark("right", 0.8, { lost: true })];
    assert.equal(craftUnder(marks, 405, 150, picture, 22), "ship");
    assert.equal(craftUnder(marks, 462, 260, picture, 22), "booster");
    assert.equal(craftUnder(marks, 560, 200, picture, 22), null, "behind the Earth");
    assert.equal(craftUnder(marks, 640, 200, picture, 22), null, "a lost one");
    assert.equal(craftUnder(marks, 300, 200, picture, 22), null, "too far off");
  });
});

/** Something the reader does to a picture: a press, a wheel, a key. It counts whether it went further, and whether the browser may still do what it does by itself. */
function act(node: PageNode, type: string, more: Record<string, unknown> = {}): { stopped: boolean; kept: boolean } {
  const event = Object.assign(new Event(type, { cancelable: true }), { pointerId: 1, button: 0, clientX: 0, clientY: 0, deltaX: 0, deltaY: 0, deltaMode: 0, ...more });
  const stop = vi.spyOn(event, "stopPropagation");
  node.dispatchEvent(event);
  return { stopped: stop.mock.calls.length > 0, kept: event.defaultPrevented };
}
/** A drag from one place to another, with a mouse or a finger. */
function drag(node: PageNode, from: readonly [number, number], to: readonly [number, number], more: Record<string, unknown> = {}): void {
  act(node, "pointerdown", { clientX: from[0], clientY: from[1], ...more });
  act(node, "pointermove", { clientX: to[0], clientY: to[1], ...more });
  act(node, "pointerup", { clientX: to[0], clientY: to[1], ...more });
}

describe("the hands on one picture", () => {
  const F = 500;
  const picture = () => {
    const node = document.createElement("div") as unknown as PageNode;
    Object.assign(node, { clientWidth: 300, clientHeight: 200 });
    let reader: Reader = UNMOVED;
    const look = (more: Partial<Reader>): void => {
      reader = { ...reader, ...more };
    };
    bindHands(node as unknown as HTMLElement, { reader: () => reader, focal: () => F * reader.zoom, look, centre: () => look(UNMOVED) });
    return { node, now: () => reader };
  };
  const rounded = (reader: Reader) => Object.fromEntries(Object.entries(reader).map(([key, value]) => [key, Math.round(value * 1000) / 1000 + 0]));

  test("a drag goes round the craft, with Shift it rolls, and with another button it moves the picture", () => {
    const { node, now } = picture();
    drag(node, [10, 10], [40, 30]);
    assert.deepEqual(rounded(now()), { ...UNMOVED, yaw: 18, tilt: -6 });
    drag(node, [10, 10], [40, 30], { shiftKey: true });
    assert.deepEqual(rounded(now()), { ...UNMOVED, yaw: 18, tilt: -6, roll: 18 });
    for (const how of [{ button: 2 }, { button: 1 }, { ctrlKey: true }, { metaKey: true }]) {
      const { pan, nod } = now();
      drag(node, [10, 10], [40, 30], how);
      // what is under the pointer goes along: the camera turns the other way
      near(now().pan - pan, (-30 / F) * (180 / Math.PI), 1e-9);
      near(now().nod - nod, (20 / F) * (180 / Math.PI), 1e-9);
    }
    act(node, "pointermove", { clientX: 200 });
    near(now().yaw, 18, 1e-9, "nothing is held any more");
  });

  test("two fingers zoom about the place between them and move the picture", () => {
    const { node, now } = picture();
    act(node, "pointerdown", { pointerId: 1, clientX: 200, clientY: 100 });
    act(node, "pointerdown", { pointerId: 2, clientX: 240, clientY: 100 });
    act(node, "pointermove", { pointerId: 1, clientX: 180 , clientY: 100 });
    act(node, "pointermove", { pointerId: 2, clientX: 260, clientY: 100 });
    near(now().zoom, 2, 1e-9);
    // the place between them, 70 dots right of the middle, still shows what it showed
    near(now().pan, (70 / F - 70 / (2 * F)) * (180 / Math.PI), 0.35);
    const { pan } = now();
    act(node, "pointermove", { pointerId: 1, clientX: 190, clientY: 100 });
    act(node, "pointermove", { pointerId: 2, clientX: 270, clientY: 100 });
    near(now().zoom, 2, 1e-9);
    near(now().pan - pan, (-10 / (2 * F)) * (180 / Math.PI), 0.05);
    // one is lifted: the other goes on moving the picture, and does not turn it
    act(node, "pointerup", { pointerId: 1 });
    act(node, "pointermove", { pointerId: 2, clientX: 300, clientY: 100 });
    assert.equal(now().yaw, 0);
    act(node, "pointercancel", { pointerId: 2 });
  });

  test("the wheel and a trackpad's pinch zoom, and the page never scrolls or zooms with them", () => {
    const { node, now } = picture();
    assert.deepEqual(act(node, "wheel", { deltaY: -100 }), { stopped: true, kept: true });
    near(now().zoom, Math.exp(0.2), 1e-9);
    act(node, "wheel", { deltaY: -10, ctrlKey: true });
    near(now().zoom, Math.exp(0.3), 1e-9);
    act(node, "wheel", { deltaY: -100_000 });
    act(node, "wheel", { deltaY: -100_000 });
    act(node, "wheel", { deltaY: -100_000 });
    act(node, "wheel", { deltaY: -100_000 });
    act(node, "wheel", { deltaY: -100_000 });
    assert.equal(now().zoom, 20, "it ends somewhere");
    act(node, "wheel", { deltaY: 100, shiftKey: true });
    act(node, "dblclick");
    assert.deepEqual([now().zoom, now().pan, now().nod], [1, 0, 0], "it fits the picture");
    act(node, "dblclick");
    assert.equal(now().zoom, 2);
    const { pan } = now();
    act(node, "wheel", { deltaY: 100, shiftKey: true });
    near(now().pan - pan, (100 / (2 * F)) * (180 / Math.PI), 1e-9);
    act(node, "gesturestart", { scale: 1 });
    act(node, "gesturechange", { scale: 1.5 });
    act(node, "gesturechange", { scale: 2 });
    assert.deepEqual(act(node, "gestureend", { scale: 2 }), { stopped: true, kept: true });
    near(now().zoom, 4, 1e-9);
  });

  test("the keys are those of the large picture", () => {
    const { node, now } = picture();
    for (const [key, more, wanted] of [["ArrowRight", {}, { yaw: 15 }], ["ArrowLeft", {}, { yaw: 0 }], ["ArrowUp", {}, { tilt: 5 }], ["ArrowDown", {}, { tilt: 0 }], ["ArrowRight", { shiftKey: true }, { roll: 15 }], ["+", {}, { zoom: 1.25 }], ["-", {}, { zoom: 1 }], ["Home", {}, UNMOVED]] as const) {
      assert.deepEqual(act(node, "keydown", { key, ...more }), { stopped: true, kept: true }, key);
      for (const [name, value] of Object.entries(wanted)) near(now()[name as keyof Reader], value, 1e-9, key);
    }
    assert.equal(act(node, "keydown", { key: "Tab" }).kept, false);
    assert.equal(act(node, "keydown", { key: "+", ctrlKey: true }).kept, false, "the browser's own");
    assert.deepEqual(now(), UNMOVED);
  });

  test("a press on one of its buttons is the button's", () => {
    const { node, now } = picture();
    const button = document.createElement("button") as unknown as PageNode;
    node.append(button);
    const event = Object.assign(new Event("pointerdown"), { pointerId: 1, button: 0 });
    Object.defineProperty(event, "target", { value: button });
    node.dispatchEvent(event);
    act(node, "pointermove", { clientX: 90 });
    assert.deepEqual(now(), UNMOVED);
  });
});

interface Seen {
  replay: UchusenReplay;
  root: PageNode;
  told: ReplayState[];
  tag: (craft: string) => PageNode;
  part: (name: string) => PageNode;
  /** Goes to a time and draws it. */
  at: (t: number) => void;
}

/** The element with a flight on it, 800 by 450. */
async function element(attributes: Record<string, string> = {}, path?: FlightPath): Promise<Seen> {
  if (path) vi.mocked(loadFlightPath).mockResolvedValueOnce(path);
  const replay = document.createElement("uchusen-replay") as UchusenReplay;
  const told: ReplayState[] = [];
  replay.addEventListener("uchusen-replay", (event) => told.push((event as CustomEvent<ReplayState>).detail));
  for (const [name, value] of Object.entries(attributes)) replay.setAttribute(name, value);
  page.body.append(replay as unknown as PageNode);
  const root = (replay as unknown as PageNode).shadowRoot!;
  const stage = root.all("stage")[0]!;
  Object.assign(stage, { clientWidth: 800, clientHeight: 450 });
  page.sight(true);
  await until(() => replay.flat || stage.children.some((one) => one.tagName === "canvas"), "a picture");
  page.frame();
  const at = (t: number) => {
    replay.seek(t);
    page.frame();
    page.frame();
  };
  return { replay, root, told, tag: (craft) => root.all("mark").find((one) => one.getAttribute("data-craft") === craft)!, part: (name) => root.all(name)[0]!, at };
}
const press = (node: PageNode): void => void node.dispatchEvent(new Event("click"));

describe("the element", () => {
  beforeEach(() => {
    page.webgl = true;
    page.pictures = "come";
    page.files = true;
    page.media.clear();
    page.tab("visible");
  });
  afterEach(() => page.body.replaceChildren());

  test("opens the small picture when the craft separate, and folds it some seconds after the end of the other one", async () => {
    const { replay, part, tag, at } = await element({ flight: "starship-flight-16", at: "T+100" });
    const told = () => part("inset").children.slice(0, 2).map((one) => one.textContent).join("");
    const parted = replay.crafts[0]!.parted;
    const { end } = replay.crafts.find((one) => one.id === "booster")!;
    assert.deepEqual([replay.follow, replay.second, part("inset").hidden, part("fold").hidden], ["ship", null, true, true]);
    assert.equal(tag("booster").hidden, true, "one rocket, no tags of its craft");
    at(parted + 8);
    assert.deepEqual([replay.second, part("inset").hidden, tag("booster").hidden, tag("ship").hidden], ["booster", false, false, false]);
    assert.deepEqual([tag("ship").classList.contains("quiet"), tag("booster").classList.contains("quiet")], [true, false], "a ship as large as this needs no name on it");
    assert.equal(tag("booster").tagName, "button");
    assert.equal(tag("booster").getAttribute("aria-label"), "Follow: Booster");
    assert.equal(tag("ship").getAttribute("aria-pressed"), "true");
    assert.match(told(), /^Booster\d+\skm\s{2}[\d,]+\skm\/h$/);
    at(end + 3);
    assert.match(told(), /^BoosterCaught T\+\d:\d\d$/, "its end is held");
    at(end + RUN_OUT + 1);
    assert.deepEqual([replay.second, part("inset").hidden, tag("booster").hidden], [null, true, false], "and then only its tag is left");
  });

  test("swaps the two at the same moment, with their cameras, in one drawing surface", async () => {
    const { replay, part, told, at } = await element({ flight: "starship-flight-16", camera: "ground", "second-camera": "board:chine" });
    at(200);
    const count = renderers.length;
    replay.seek(201);
    page.frame();
    assert.equal(renderers.at(-1)!.pictures.length, 4, "both pictures, each with what is far and what is near");
    told.length = 0;
    press(part("swap"));
    assert.deepEqual([replay.follow, replay.second, replay.camera, replay.secondCamera, replay.time], ["booster", "ship", "board", "ground", 201]);
    assert.deepEqual([replay.getAttribute("camera"), told[0]!.hullCamera, told[0]!.secondHullCamera], ["board:chine", "chine", null], "the same one on its hull");
    assert.equal(told.length, 1, "told once");
    page.frame();
    press(part("swap"));
    page.frame();
    assert.deepEqual([replay.follow, replay.second, replay.camera, replay.secondCamera, replay.time], ["ship", "booster", "ground", "board", 201]);
    assert.equal(renderers.length, count, "the same renderer");
  });

  test("the two pictures are turned, moved and zoomed apart, and nothing done to one touches the other", async () => {
    const { replay, part, told, at } = await element({ flight: "starship-flight-16" });
    at(200);
    const inset = part("inset");
    Object.assign(inset, { clientWidth: 250, clientHeight: 187 });
    const now = () => told.at(-1)!;
    // in the small one: a drag, a drag with the other button, the wheel, a key and its own buttons
    drag(inset, [20, 20], [70, 40]);
    drag(inset, [20, 20], [70, 40], { button: 2 });
    act(inset, "wheel", { deltaY: -200 });
    act(inset, "keydown", { key: "ArrowUp" });
    press(part("in"));
    page.frame();
    assert.deepEqual([now().view, now().moved, now().secondMoved], [UNMOVED, false, true]);
    const { yaw, tilt, pan, nod, zoom } = now().secondView;
    assert.ok(yaw > 30 && tilt < 0 && pan < 0 && nod > 0 && zoom > 2, JSON.stringify(now().secondView));
    assert.deepEqual([part("back").hidden, part("back").textContent, part("centre").hidden], [false, "Back to the booster", true]);
    // in the large one
    const small = now().secondView;
    replay.look({ yaw: -50, tilt: 12, pan: 4, zoom: 3, roll: 10 });
    page.frame();
    assert.deepEqual([now().secondView, now().view], [small, { yaw: -50, tilt: 12, pan: 4, nod: 0, zoom: 3, roll: 10 }]);
    // a swap takes both along, each with its craft
    press(part("swap"));
    page.frame();
    assert.deepEqual([now().follow, now().view, now().secondView], ["booster", small, { yaw: -50, tilt: 12, pan: 4, nod: 0, zoom: 3, roll: 10 }]);
    // the small one goes back to its craft, and the large one stays as it is
    press(part("back"));
    for (let i = 0; i < 60; i++) page.frame(1000 / 60);
    assert.deepEqual([now().secondView, now().view], [UNMOVED, small]);
    assert.equal(page.waiting.size, 0);
    // and the other way round
    act(inset, "wheel", { deltaY: -200 });
    replay.centre();
    for (let i = 0; i < 60; i++) page.frame(1000 / 60);
    assert.deepEqual([now().view, now().secondMoved], [UNMOVED, true]);
  });

  test("the large picture has the hands itself, until a view bar takes it", async () => {
    const { replay, part, told, at } = await element({ flight: "starship-flight-16" });
    at(200);
    const stage = part("stage");
    assert.equal(stage.getAttribute("tabindex"), "0");
    drag(stage, [100, 100], [180, 100]);
    page.frame();
    assert.deepEqual([told.at(-1)!.view.yaw, told.at(-1)!.secondMoved], [18, false]);
    assert.equal(act(stage, "wheel", { deltaY: -100 }).stopped, false, "the page may hear it");
    act(stage, "keydown", { key: "0" });
    replay.setAttribute("data-kazoku-bar", "");
    replay.dispatchEvent(new Event("kazoku-viewbar"));
    assert.equal(stage.getAttribute("tabindex"), null);
    drag(stage, [100, 100], [180, 100]);
    assert.deepEqual([act(stage, "wheel", { deltaY: -100 }).kept, replay.moved], [false, false]);
    drag(Object.assign(part("inset"), { clientWidth: 250, clientHeight: 187 }), [10, 10], [40, 10]);
    assert.equal(told.at(-1)!.secondMoved, true, "the small one keeps its own");
  });

  test("a press on the small picture never swaps", async () => {
    const { replay, part, at } = await element({ flight: "starship-flight-16" });
    at(200);
    drag(Object.assign(part("inset"), { clientWidth: 250, clientHeight: 187 }), [50, 50], [50, 50]);
    act(part("inset"), "click");
    page.frame();
    assert.deepEqual([replay.follow, replay.second, part("inset").tagName], ["ship", "booster", "div"]);
    assert.ok(page.focus === part("inset"), "it has the keys now");
    // a press beside it takes them away again
    act(part("stage"), "pointerdown");
    assert.ok(page.focus === part("stage"));
  });

  test("the small picture has its own camera, size and corner", async () => {
    const { replay, part, told, at } = await element({ flight: "starship-flight-16", camera: "tower" });
    at(200);
    const select = part("tools").children.find((one) => one.tagName === "select")!;
    const hulls = hullCameras("starship", "v3").filter(({ slot }) => slot === "booster");
    assert.deepEqual(select.children.map((one) => (one as unknown as HTMLOptGroupElement).label ?? one.textContent), ["Chase", "Ground", "Tower", "On board", "Map"]);
    assert.deepEqual(select.children[3]!.children.map((one) => [(one as unknown as HTMLOptionElement).value, one.textContent]), hulls.map(({ id, name, basis }) => [`board:${id}`, `${basis === "known" ? "●" : "○"} ${name.en}`]));
    assert.equal((select as unknown as HTMLSelectElement).value, "chase");
    replay.look({ yaw: 20 }, "small");
    Object.assign(select, { value: "ground" });
    select.dispatchEvent(new Event("change"));
    assert.deepEqual([replay.camera, replay.secondCamera, told.at(-1)!.secondView], ["tower", "ground", UNMOVED]);
    page.frame();
    const wide = () => Number.parseFloat(part("inset").style.width!);
    const small = wide();
    const seen = [small];
    for (const name of ["medium", "large"] as const) {
      press(part("size"));
      page.frame();
      assert.deepEqual([replay.insetSize, part("size").getAttribute("aria-label")], [name, WORDS.en[`size_${name}`]]);
      seen.push(wide());
    }
    assert.ok(seen[0]! < seen[1]! && seen[1]! < seen[2]!, `${seen}`);
    // it is on the right, and beside the craft in the middle
    assert.ok(Number.parseFloat(part("inset").style.left!) > 400);
    press(part("side"));
    page.frame();
    assert.deepEqual([replay.insetSide, part("inset").style.left, part("side").getAttribute("aria-label")], ["left", "10px", WORDS.en.toRight]);
    press(part("size"));
    page.frame();
    assert.equal(wide(), small);
    // two presses before the next picture are two steps
    press(part("size"));
    press(part("size"));
    press(part("side"));
    press(part("side"));
    assert.deepEqual([replay.insetSize, replay.insetSide], ["large", "left"]);
  });

  test("in a low, wide picture it still grows on the right, beside the numbers", async () => {
    const { part, at } = await element({ flight: "starship-flight-16", "inset-size": "large" });
    Object.assign(part("stage"), { clientHeight: 284 });
    Object.assign(part("read"), { offsetTop: 14, offsetHeight: 130 });
    at(200);
    const wide = () => Number.parseFloat(part("inset").style.width!);
    assert.equal(part("size").hidden, false);
    assert.ok(wide() > 200 && Number.parseFloat(part("inset").style.left!) > 400, `${wide()}`);
    // on the left the numbers stand over it
    press(part("side"));
    page.frame();
    assert.equal(part("size").hidden, true);
  });

  test("the large picture's craft moves over into what a large small picture leaves free, and back", async () => {
    for (const calm of [false, true]) {
      if (calm) page.media.add("(prefers-reduced-motion: reduce)");
      const { replay, part, at } = await element({ flight: "starship-flight-16" });
      const ship = () => (replay as unknown as { view: { marks: { craft: string; x: number; y: number }[] } }).view.marks.find(({ craft }) => craft === "ship")!;
      at(200);
      for (let i = 0; i < 40; i++) page.frame();
      const [{ x, y }, { frames }] = [ship(), replay];
      assert.ok(Math.abs(x - 0.5) < 0.06, `with the small one small it is in the middle: ${x}`);
      replay.setAttribute("inset-size", "large");
      page.frame();
      const first = ship().x;
      for (let i = 0; i < 40; i++) page.frame();
      const { left } = part("inset").style;
      const free = Number.parseFloat(left!) / part("stage").clientWidth;
      assert.ok(Math.abs(ship().x - free / 2) < 0.08 && Math.abs(ship().y - y) < 0.05, `${ship().x} is not in the middle of ${free}`);
      assert.equal(Math.abs(first - ship().x) < 0.001, calm, "smoothly, or at once");
      assert.ok(calm ? replay.frames - frames <= 2 : replay.frames - frames < 35, `${replay.frames - frames} pictures, and then it rests`);
      press(part("side"));
      for (let i = 0; i < 40; i++) page.frame();
      assert.ok(ship().x > 0.6, "on the other side of a small picture that stands on the left");
      replay.setAttribute("inset", "off");
      for (let i = 0; i < 40; i++) page.frame();
      assert.ok(Math.abs(ship().x - x) < 0.001, "and back");
      page.body.replaceChildren();
    }
  });

  test("a space bar that moves the view still presses the button it is on", async () => {
    const { replay, part, at } = await element({ flight: "starship-flight-16" });
    at(200);
    for (const [kept, size] of [[true, "medium"], [false, "medium"]] as const) {
      const event = Object.assign(new Event("keydown", { cancelable: true }), { key: " " });
      Object.defineProperty(event, "target", { value: Object.assign(part("size"), { closest: () => part("size") }) });
      Object.defineProperty(event, "defaultPrevented", { value: kept });
      part("stage").dispatchEvent(event);
      assert.equal(replay.insetSize, size, "a press that nobody has taken is the browser's own to give");
    }
  });

  test("its controls and the way back make room for each other", async () => {
    const { replay, part, tag, at } = await element({ flight: "starship-flight-16" });
    const own = tag("booster");
    Object.assign(own, { clientWidth: 120, clientHeight: 30 });
    at(200);
    const stood = own.style.transform!;
    const [left, top] = /translate\((.+)px, (.+)px\)/.exec(stood)!.slice(1).map(Number);
    part("in").getBoundingClientRect = () => ({ left: left!, top: top!, width: 100, height: 34 });
    for (const [over, type] of [[true, "pointerenter"], [false, "pointerleave"]] as const) {
      part("inset").over = over;
      part("inset").dispatchEvent(new Event(type));
      assert.equal(own.style.transform === stood, !over, "the tag is beside the controls while they are out");
    }
    // where the small picture leaves no room for the words, the button has its mark alone, and its name
    Object.assign(part("centre"), { offsetWidth: 420 });
    replay.look({ yaw: 40 });
    page.frame();
    assert.equal(part("centre").classList.contains("bare"), false);
    replay.setAttribute("inset-size", "large");
    page.frame();
    page.frame();
    assert.equal(part("centre").classList.contains("bare"), true);
    assert.equal(part("centre").getAttribute("aria-label"), "Back to the ship");
  });

  test("the small picture's view is for its craft: another craft in it is seen as the camera has it", async () => {
    const { replay, told, at } = await element({ flight: "falcon-9-starlink-2019" }, four());
    at(390);
    replay.setAttribute("second", "left");
    page.frame();
    replay.look({ yaw: 40 }, "small");
    // the left booster has landed and folds away; the right one comes next
    at(406.5);
    assert.deepEqual([replay.second, told.at(-1)!.secondView.yaw], ["left", 40]);
    at(400 + RUN_OUT + 0.5);
    assert.notEqual(replay.second, "left");
    assert.deepEqual(told.at(-1)!.secondView, UNMOVED);
  });

  test("on board, each picture is from a camera on its own craft's hull, and says which and whether its place is known", async () => {
    const { replay, part, root, told, tag, at } = await element({ flight: "starship-flight-11", camera: "board" });
    at(200);
    assert.deepEqual([tag("ship").hidden, tag("booster").hidden], [true, false], "a craft seen from its own hull needs no mark");
    const lens = root.all("lens")[0]!;
    const ship = hullCameras("starship", "v2").filter(({ slot }) => slot === "ship");
    assert.deepEqual([replay.hullCameras, told.at(-1)!.hullCamera, lens.hidden], [ship, ship[0]!.id, false], "the first, if none is asked for");
    assert.deepEqual(lens.children.map((one) => one.textContent), [ship[0]!.name.en, `● ${WORDS.en.lens_known}`, ship[0]!.fact!.en]);
    const chosen = ship.find(({ basis }) => basis === "chosen")!;
    replay.setAttribute("camera", `board:${chosen.id}`);
    page.frame();
    assert.deepEqual(lens.children.map((one) => one.textContent), [chosen.name.en, `○ ${WORDS.en.lens_chosen}`, WORDS.en.lensOurs]);
    const select = part("tools").children.find((one) => one.tagName === "select")!;
    Object.assign(select, { value: "board:grid-fin" });
    select.dispatchEvent(new Event("change"));
    page.frame();
    assert.deepEqual([replay.secondCamera, told.at(-1)!.secondHullCamera, (select as unknown as HTMLSelectElement).value], ["board", "grid-fin", "board:grid-fin"]);
    assert.equal(part("inset").children[2]!.textContent, `Grid fin, looking down\n● ${WORDS.en.lens_known}`);
    // the other craft has other cameras
    replay.setAttribute("follow", "booster");
    page.frame();
    assert.deepEqual([replay.hullCameras.map(({ slot }) => slot).every((slot) => slot === "booster"), told.at(-1)!.hullCamera], [true, "grid-fin"]);
    replay.setAttribute("camera", "chase");
    page.frame();
    assert.deepEqual([lens.hidden, told.at(-1)!.hullCamera, tag("booster").hidden], [true, null, false]);
  });

  test("a camera on the fairing is gone with it", async () => {
    const { replay, told, at } = await element({ flight: "falcon-9-starlink-2019", camera: "board:fairing-down" });
    const { t } = replay.events.find(({ id }) => id === "fairing")!;
    at(t + 5);
    assert.equal(told.at(-1)!.hullCamera, "fairing-down");
    const count = replay.hullCameras.length;
    at(t + SHELLS + 1);
    assert.deepEqual([told.at(-1)!.hullCamera, replay.hullCameras.length], ["second-stage-engine", count - 1]);
  });

  test("a rocket that lands on a ship has the ship's camera", async () => {
    const { part, at } = await element({ flight: "falcon-9-starlink-2019", lang: "ja" });
    at(300);
    assert.deepEqual(part("tools").children.find((one) => one.tagName === "select")!.children.map((one) => (one as unknown as HTMLOptGroupElement).label ?? one.textContent), ["追いかける", "地上から", "ドローン船から", "機体から", "地図"]);
  });

  test("follows a craft whose tag or hull is pressed, and puts the last one into the small picture", async () => {
    const { replay, tag, root, at } = await element({ flight: "starship-flight-16" });
    at(200);
    press(tag("booster"));
    page.frame();
    assert.deepEqual([replay.follow, replay.second, replay.time], ["booster", "ship", 200]);
    // the followed craft is in the middle of its picture: pressing the empty sky does nothing
    const stage = root.all("stage")[0]!;
    const tap = (x: number, y: number) => {
      stage.dispatchEvent(Object.assign(new Event("pointerdown"), { isPrimary: true, button: 0, clientX: x, clientY: y }));
      replay.dispatchEvent(Object.assign(new Event("pointerup"), { clientX: x, clientY: y }));
      page.frame();
    };
    tap(790, 5);
    assert.equal(replay.follow, "booster");
    at(144.5);
    const { view } = replay as unknown as { view: { marks: readonly Mark[] } };
    const ship = view.marks.find((one) => one.craft === "ship")!;
    assert.equal(ship.seen, true);
    tap(ship.ends[2] * 800, ship.ends[3] * 450);
    assert.equal(replay.follow, "ship");
  });

  test("hides the small picture and brings it back, and draws one picture meanwhile", async () => {
    const { replay, part, at } = await element({ flight: "starship-flight-16" });
    at(200);
    const calls = replay.cost.calls;
    press(part("fold"));
    page.frame();
    assert.deepEqual([replay.inset, replay.second, part("inset").hidden, part("fold").hidden, part("fold").getAttribute("aria-label")], [false, null, true, false, WORDS.en.showSmall]);
    assert.ok(replay.cost.calls < calls);
    press(part("fold"));
    page.frame();
    assert.deepEqual([replay.inset, replay.second, part("fold").getAttribute("aria-label")], [true, "booster", WORDS.en.hideSmall]);
  });

  test("offers to go on with the others when the followed craft's flight has ended first", async () => {
    const { replay, part, at } = await element({ flight: "starship-flight-16", follow: "booster" });
    const { end } = replay;
    at(end - 1);
    assert.equal(part("offer").hidden, true);
    replay.play();
    for (let i = 0; i < 700 && replay.playing; i++) page.frame(1000 / 60);
    assert.equal(replay.playing, false);
    near(replay.time, end + RUN_OUT, 0.01);
    assert.deepEqual(part("offer").children.map((one) => one.textContent), ["Go on with: Ship"]);
    const place = () => ["right", "bottom"].map((side) => (part("offer").style as unknown as Record<string, string>)[side]);
    assert.deepEqual(place(), ["10px", "242px"], "over the small picture and its controls");
    Object.assign(part("how"), { offsetTop: 14, offsetHeight: 160 });
    replay.setAttribute("speed", "2");
    page.frame();
    assert.deepEqual(place(), ["260px", "10px"], "beside it, where the words on the camera need that room");
    const { time } = replay;
    press(part("offer").children[0]!);
    assert.deepEqual([replay.follow, replay.playing, replay.time], ["ship", true, time]);
    page.frame();
    assert.equal(part("offer").hidden, true);
    replay.pause();
    page.frame();
  });

  test("a row of names chooses among three craft or more, and any of them can be followed", async () => {
    const { replay, part, tag, at } = await element({ flight: "falcon-9-starlink-2019" }, four());
    assert.deepEqual(replay.crafts.map(({ id, name, parted }) => [id, name, parted]), [["ship", "Upper stage", 200], ["booster", "Core", 200], ["left", "Left booster", 150], ["right", "Right booster", 150]]);
    at(170);
    const names = () => part("row").children.map((one) => `${one.textContent}${one.getAttribute("aria-pressed") === "true" ? " *" : ""}`);
    assert.equal(replay.second, "left");
    assert.deepEqual(names(), ["Left booster *", "Right booster"], "the core and the upper stage are still one");
    at(250);
    assert.deepEqual(names().map((one) => one.replace(" *", "")).sort(), ["Core", "Left booster", "Right booster"]);
    press(part("row").children.find((one) => one.textContent === "Right booster")!);
    page.frame();
    assert.equal(replay.second, "right");
    press(tag("left"));
    page.frame();
    assert.deepEqual([replay.follow, replay.second], ["left", "right"].reverse().includes(replay.second!) ? ["left", replay.second] : ["left", "ship"]);
    // the core is lost at 420 s: its end is held, then it leaves the row
    replay.setAttribute("follow", "ship");
    at(421);
    assert.ok(names().some((one) => one.startsWith("Core")));
    at(430);
    assert.equal(replay.second, null);
    assert.equal(part("row").hidden, true);
  });

  test("a time that is no number is left out", async () => {
    const { replay, part, at } = await element({ flight: "starship-flight-16" });
    at(50);
    for (const wrong of [Number.NaN, Number.POSITIVE_INFINITY]) {
      replay.seek(wrong);
      page.frame();
      assert.deepEqual([replay.time, part("clock").textContent], [50, "T+0:50"]);
    }
  });

  test("a turned view shows the way back, and one press turns it", async () => {
    const { replay, part, told, at } = await element({ flight: "starship-flight-16" });
    at(150);
    assert.equal(part("centre").hidden, true);
    for (const turn of [{ yaw: 40 }, { pan: -80, nod: 5 }, { zoom: 3 }]) {
      replay.look(turn);
      page.frame();
      assert.deepEqual([replay.moved, part("centre").hidden, part("centre").textContent], [true, false, "Back to the ship"]);
      press(part("centre"));
      assert.equal(replay.moved, false);
      for (let i = 0; i < 60; i++) page.frame(1000 / 60);
      assert.deepEqual(told.at(-1)!.view, UNMOVED);
      assert.equal(part("centre").hidden, true);
      assert.equal(page.waiting.size, 0, "and it rests again");
    }
    // at once for a reader who wants less movement
    page.media.add("(prefers-reduced-motion: reduce)");
    replay.look({ pan: 90 });
    replay.centre();
    assert.deepEqual(told.at(-1)!.view, UNMOVED);
    // another craft is followed: its own view
    replay.look({ pan: 90 });
    replay.setAttribute("follow", "booster");
    page.frame();
    assert.equal(replay.moved, false);
  });

  test("a Falcon Heavy offers its four craft, and shows both side boosters as they land", async () => {
    const { replay, part, at } = await element({ flight: "falcon-heavy-arabsat-6a" });
    assert.deepEqual(replay.crafts.map(({ id, pad }) => [id, pad]), [["side-left", "lz-1"], ["side-right", "lz-2"], ["booster", undefined], ["ship", undefined]]);
    at(100);
    assert.deepEqual([replay.follow, replay.second], ["side-left", null]);
    for (const t of [160, 300, 470, 473]) {
      at(t);
      assert.deepEqual([replay.follow, replay.second], ["side-left", "side-right"], `at ${t}`);
    }
    const cameras = () => part("tools").children.find((one) => one.tagName === "select")!.children.map((one) => one.textContent);
    assert.ok(cameras().includes("Landing pad"), cameras().join());
    replay.setAttribute("second", "booster");
    at(300);
    assert.equal(replay.second, "booster");
    assert.ok(cameras().includes("Drone ship"), cameras().join());
  });

  test("the flat map marks every craft, and the tags choose there too", async () => {
    page.webgl = false;
    const { replay, tag, part, at } = await element({ flight: "falcon-9-starlink-2019" }, four());
    assert.equal(replay.flat, true);
    at(250);
    for (const { id } of replay.crafts) assert.equal(tag(id).hidden, false, id);
    assert.deepEqual([replay.second, part("inset").hidden], [null, true]);
    press(tag("right"));
    page.frame();
    assert.equal(replay.follow, "right");
  });
});

