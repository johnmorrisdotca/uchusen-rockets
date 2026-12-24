// <uchusen-replay> on a page without WebGL: its attributes, its time bar and keys, its words, what it tells the page, when it asks for frames, and the flat map it falls back to.
import { strict as assert } from "node:assert";
import { afterEach, beforeEach, describe, test, vi } from "vitest";
import { FLIGHT_PATHS, loadFlightPath } from "../src/flightpath/catalogue.ts";
import { UNMOVED } from "../src/replay/cameras.ts";
import type { ReplayState, UchusenReplay } from "../src/replay/element.ts";
import { eventName, timeText, WORDS } from "../src/replay/words.ts";
import { type PageNode, page, until } from "./stage.ts";

vi.mock("../src/flightpath/catalogue.ts", async (original) => {
  const real = await original<typeof import("../src/flightpath/catalogue.ts")>();
  return { ...real, loadFlightPath: vi.fn(real.loadFlightPath) };
});
// the page must be there before the element is
const { UchusenReplay: Element } = await import("../src/replay/element.ts");

interface Seen {
  replay: UchusenReplay;
  told: ReplayState[];
  /** A part of the element, by its class names. */
  part: (...names: string[]) => PageNode;
  parts: (...names: string[]) => PageNode[];
  /** The name tag of a craft. */
  tag: (craft: string) => PageNode;
  range: PageNode & { value: string };
  /** The read-outs: height, speed, distance and engines. */
  numbers: () => string[];
  key: (key: string, held?: object) => Event;
}

/** Puts the element on the page, in sight, and waits until its flight is drawn. */
async function open(attributes: Record<string, string> = {}, into: PageNode = page.body): Promise<Seen> {
  const replay = document.createElement("uchusen-replay") as UchusenReplay;
  const node = replay as unknown as PageNode;
  const told: ReplayState[] = [];
  replay.addEventListener("uchusen-replay", (event) => told.push((event as CustomEvent<ReplayState>).detail));
  for (const [name, value] of Object.entries(attributes)) replay.setAttribute(name, value);
  into.append(node);
  const root = node.shadowRoot!;
  Object.assign(root.all("stage")[0]!, { clientWidth: 800, clientHeight: 400 });
  page.sight(true);
  await until(() => replay.flat, "the flat map");
  page.frame();
  const range = root.all("foot")[0]!.children.find((one) => one.tagName === "input") as Seen["range"];
  return {
    replay,
    told,
    part: (...names) => root.all(...names)[0]!,
    parts: (...names) => root.all(...names),
    tag: (craft) => root.all("mark").find((one) => one.getAttribute("data-craft") === craft)!,
    range,
    numbers: () => root.all("read")[0]!.children.filter((one) => one.tagName === "dd").slice(1).map((one) => one.textContent),
    key: (key, held = {}) => {
      const event = Object.assign(new Event("keydown", { cancelable: true }), { key, ...held });
      range.dispatchEvent(event);
      return event;
    },
  };
}
/** Runs the screen for so many seconds, and says how many frames were asked for. */
const run = (seconds: number, gap = 1000 / 60): number => {
  let asked = 0;
  for (let ms = 0; ms < seconds * 1000; ms += gap) asked += page.frame(gap);
  return asked;
};
const near = (a: number, b: number, off: number, what = "") => assert.ok(Math.abs(a - b) <= off, `${what} ${a} is not within ${off} of ${b}`);
const percent = (node: PageNode, side = "left"): number => Number.parseFloat(node.style[side]!);

beforeEach(() => {
  page.media.clear();
  page.tab("visible");
});
afterEach(() => {
  page.body.replaceChildren();
  assert.equal(page.observers.size, 0, "it still watches the page after it has left");
  assert.equal(page.waiting.size, 0, "it still asks for frames after it has left");
});

describe("a flight on the page", () => {
  test("loads, and shows the moment of liftoff until it is played", async () => {
    const { replay, told, part, numbers, range } = await open();
    const newest = FLIGHT_PATHS[0];
    const path = await loadFlightPath(newest.id);
    assert.equal(replay.flight, newest.id);
    assert.equal(replay.time, 0);
    assert.equal(replay.liftoff, path.liftoff);
    assert.equal(replay.start, -8);
    assert.equal(replay.end, path.tracks.ship!.t.at(-1));
    assert.equal(part("clock").textContent, "T+0:00");
    const [height, speed, away, engines] = numbers();
    assert.deepEqual([height, speed, away], ["0 m", "0 km/h", "0 m"]);
    assert.match(engines!, /^\d+ of 33$/);
    assert.equal(part("said").textContent, WORDS.en.flat, "it says why there is a map");
    assert.equal(range.getAttribute("aria-label"), WORDS.en.bar);
    assert.equal(range.getAttribute("aria-valuetext"), `T+0:00, ${eventName(path.events.find((one) => one.id === "liftoff")!, "en")}`);
    const last = told.at(-1)!;
    assert.deepEqual({ ...last, t: 0 }, { flight: newest.id, ready: true, playing: false, ended: false, t: 0, passed: "liftoff", follow: "ship", second: null, camera: "chase", hullCamera: null, secondCamera: "chase", secondHullCamera: null, inset: true, insetSize: "small", insetSide: "right", view: UNMOVED, moved: false, secondView: UNMOVED, secondMoved: false, hurry: true, speed: 1, flat: true });
    assert.deepEqual(replay.cost, { calls: 0, triangles: 0, geometries: 0, textures: 0 });
    // standing still it asks for nothing
    assert.equal(run(1), 0);
  });

  test("lists its events with their names and craft", async () => {
    const { replay } = await open({ flight: "starship-flight-5" });
    const path = await loadFlightPath("starship-flight-5");
    assert.deepEqual(replay.events.map((one) => one.id), path.events.map((one) => one.id));
    assert.equal(replay.events.find((one) => one.id === "liftoff")!.craft, "both");
    assert.equal(replay.events.find((one) => one.id === "booster-caught")!.craft, "booster");
    replay.setAttribute("lang", "ja");
    for (const [i, event] of replay.events.entries()) assert.equal(event.name, eventName(path.events[i]!, "ja"));
  });

  test("an attribute that makes no sense is left out", async () => {
    const { replay } = await open({ flight: "starship-flight-99", camera: "drone", speed: "fast", follow: "tower" });
    assert.deepEqual([replay.flight, replay.camera, replay.speed, replay.follow, replay.hurry], [FLIGHT_PATHS[0].id, "chase", 1, "ship", true]);
    for (const [asked, speed] of [["-2", 1], ["0", 1], ["12", 12], ["1e9", 1000]] as const) {
      replay.setAttribute("speed", asked);
      assert.equal(replay.speed, speed, asked);
    }
    replay.setAttribute("at", "soon");
    assert.equal(replay.time, 0);
    replay.setAttribute("at", "T+60");
    assert.equal(replay.time, 60);
    replay.setAttribute("at", "T-500");
    assert.equal(replay.time, replay.start, "not before the start");
  });

  test("names the craft as the flight has them, and none of a rocket whose stages never separated", async () => {
    const { replay } = await open({ flight: "falcon-9-starlink-2019", follow: "booster" });
    assert.equal(replay.follow, "booster");
    assert.deepEqual(replay.crafts.map(({ id, name, ending }) => [id, name, ending]), [["ship", "Second stage", "orbit"], ["booster", "First stage", "landed"]]);
    replay.setAttribute("lang", "ja");
    assert.deepEqual(replay.crafts.map(({ name }) => name), ["第2段", "第1段"]);
    replay.setAttribute("flight", "starship-flight-1");
    await until(() => replay.liftoff !== null, "the other flight");
    assert.deepEqual([replay.follow, replay.crafts], ["ship", []]);
  });

  test("a flight that does not come is told, and the next one is shown", async () => {
    vi.mocked(loadFlightPath).mockRejectedValueOnce(new Error("offline"));
    const { replay, part } = await (async () => {
      const node = document.createElement("uchusen-replay") as UchusenReplay;
      page.body.append(node as unknown as PageNode);
      const root = (node as unknown as PageNode).shadowRoot!;
      return { replay: node, part: (name: string) => root.all(name)[0]! };
    })();
    assert.equal(part("said").textContent, WORDS.en.loading);
    await until(() => part("said").textContent === WORDS.en.failed, "the bad news");
    assert.deepEqual([replay.liftoff, replay.passed, replay.end, replay.events.length], [null, null, 0, 0]);
    replay.setAttribute("flight", "starship-flight-5");
    await until(() => replay.liftoff !== null, "the next flight");
    assert.equal(part("said").textContent, "");
  });

  test("of two flights asked for one after the other, the last is shown", async () => {
    const { replay, told } = await open();
    type Path = Awaited<ReturnType<typeof loadFlightPath>>;
    let come!: (path: Path) => void;
    vi.mocked(loadFlightPath).mockReturnValueOnce(new Promise<Path>((done) => (come = done)));
    replay.setAttribute("flight", "starship-flight-4");
    assert.equal(replay.liftoff, null, "nothing of the old flight is left");
    replay.setAttribute("flight", "starship-flight-5");
    await until(() => replay.liftoff !== null, "the last flight");
    const { liftoff } = replay;
    come(await loadFlightPath("starship-flight-4"));
    await new Promise((done) => setTimeout(done, 20));
    assert.equal(replay.liftoff, liftoff, "the late one is not put in its place");
    assert.equal(told.at(-1)!.flight, "starship-flight-5");
  });
});

describe("playing", () => {
  test("runs at the speed asked for, sixty pictures a second at most, and stops when told", async () => {
    const { replay, told } = await open();
    replay.play();
    assert.equal(replay.playing, true);
    run(2);
    near(replay.time, 2, 0.06);
    replay.setAttribute("speed", "10");
    const before = replay.time;
    run(1);
    near(replay.time - before, 10, 0.3);
    // a screen of 120 frames a second
    const drawn = replay.frames;
    assert.ok(run(1, 1000 / 120) >= 119, "it goes on asking");
    near(replay.frames - drawn, 60, 3, "pictures in a second");
    replay.pause();
    const { time } = replay;
    page.frame();
    assert.equal(run(1), 0, "paused, it asks for no frames");
    assert.equal(replay.time, time);
    assert.deepEqual([told.at(-1)!.playing, told.at(-1)!.t], [false, time]);
  });

  test("tells the page about each event once, and not about every picture", async () => {
    const { replay, told } = await open({ at: "T-2" });
    const path = await loadFlightPath(replay.flight as (typeof FLIGHT_PATHS)[number]["id"]);
    replay.setAttribute("speed", "4");
    replay.play();
    told.length = 0;
    run(60);
    const passed = path.events.filter((one) => one.t <= replay.time && one.vehicle !== "booster").map((one) => one.id);
    assert.ok(passed.length >= 3, `${passed}`);
    assert.deepEqual(told.map((one) => one.passed), passed);
    assert.equal(replay.passed, passed.at(-1));
    // what changes nothing is not told
    replay.pause();
    replay.seek(100);
    const count = told.length;
    replay.pause();
    replay.seek(100);
    assert.equal(told.length, count);
    // each turn of the view is told, and one that changes nothing is not
    replay.look({ yaw: 5 });
    replay.look({ yaw: 6 });
    replay.look({ yaw: 6 });
    assert.deepEqual([told.length, told.at(-1)!.moved, told.at(-1)!.view.yaw], [count + 2, true, 6]);
  });

  test("asks for no frames in a hidden tab, out of sight or at the end, and goes on where it was", async () => {
    const { replay, told } = await open();
    replay.play();
    run(1);
    for (const [away, back] of [[() => page.tab("hidden"), () => page.tab("visible")], [() => page.sight(false), () => page.sight(true)]] as const) {
      away();
      page.frame();
      const { time } = replay;
      assert.equal(run(2), 0);
      back();
      page.frame();
      near(replay.time, time, 0.05, "the time away is not made up for");
      assert.ok(run(0.5) > 25);
    }
    replay.seek(1e9);
    run(0.2);
    assert.equal(replay.playing, false);
    assert.equal(told.at(-1)!.ended, true);
    assert.equal(run(1), 0);
    replay.play();
    assert.equal(replay.time, replay.start, "from the end it starts again");
    assert.equal(told.at(-1)!.ended, false);
  });

  test("starts by itself when asked to, unless the reader wants less movement", async () => {
    const { replay } = await open({ playing: "" });
    run(1);
    assert.equal(replay.playing, true);
    assert.ok(replay.time > 0.9);
    replay.removeAttribute("playing");
    assert.equal(replay.playing, false);
    replay.setAttribute("playing", "");
    assert.equal(replay.playing, true);
    page.body.replaceChildren();
    page.media.add("(prefers-reduced-motion: reduce)");
    const still = await open({ playing: "" });
    assert.equal(still.replay.playing, false);
    still.replay.removeAttribute("playing");
    still.replay.setAttribute("playing", "");
    assert.equal(still.replay.playing, false);
    still.replay.play();
    assert.equal(still.replay.playing, true, "their own button still works");
  });

  test("can be told to play before the flight has come", async () => {
    const replay = document.createElement("uchusen-replay") as UchusenReplay;
    page.body.append(replay as unknown as PageNode);
    page.sight(true);
    replay.play();
    assert.equal(page.waiting.size, 0);
    await until(() => replay.flat, "the flight");
    run(1);
    assert.ok(replay.time > 0.8);
  });

  test("runs through a coast and says how fast, or as it was flown", async () => {
    const { replay, part } = await open({ at: "T+9000" });
    replay.play();
    run(1);
    assert.match(part("said").textContent, /^Coasting: shown [\d,]+ times faster$/);
    assert.ok(replay.time > 9_100, `${replay.time}`);
    replay.setAttribute("coast", "flown");
    assert.equal(replay.hurry, false);
    const { time } = replay;
    run(1);
    near(replay.time - time, 1, 0.05);
    assert.equal(part("said").textContent, WORDS.en.flat);
  });
});

describe("the time bar", () => {
  test("shows what each part rests on without a gap, a mark for each event, and times that do not run into each other", async () => {
    for (const { id } of FLIGHT_PATHS) {
      const { replay, part, parts } = await open({ flight: id });
      const path = await loadFlightPath(id);
      const pieces = part("line").children.filter((one) => one !== part("done"));
      let at = 0;
      for (const piece of pieces) {
        assert.ok(["recorded", "planned", "calculated"].includes(piece.className), piece.className);
        near(percent(piece), at, 0.01, `${id}: ${piece.className}`);
        at += percent(piece, "width");
      }
      near(at, 100, 0.01, `${id} to the end`);
      const own = path.events.filter((one) => one.vehicle === "stack" || one.vehicle === replay.follow);
      const ticks = parts("ticks")[0]!.children;
      assert.deepEqual(ticks.filter((one) => one.tagName === "i" && one.className !== "other").map((one) => one.title), own.map((one) => eventName(one, "en")));
      const labels = ticks.filter((one) => one.tagName === "span").map((one) => percent(one));
      assert.ok(labels.length > 2);
      for (const [i, x] of labels.entries()) assert.ok(x <= 97 && (!i || x - labels[i - 1]! >= 8.49), `${id}: ${labels}`);
      page.body.replaceChildren();
    }
  });

  test("goes to the time under the finger, and follows the clock", async () => {
    const { replay, range, part } = await open();
    const times = [0, 250, 500, 750, 1000].map((value) => {
      range.value = String(value);
      range.dispatchEvent(new Event("input"));
      page.frame();
      near(Number(range.value), value, 0.01);
      near(percent(part("done"), "width"), value / 10, 0.001);
      return replay.time;
    });
    assert.deepEqual(times, [...times].sort((a, b) => a - b));
    assert.equal(times[0], replay.start);
    near(times[4]!, replay.end + 8, 0.001);
  });

  test("steps by five seconds with the arrows, by an event with page up and down, and plays with space", async () => {
    const { replay, key } = await open({ at: "T+20" });
    const path = await loadFlightPath(FLIGHT_PATHS[0].id);
    const own = path.events.filter((one) => one.vehicle !== "booster").map((one) => one.t);
    const press = (name: string) => {
      assert.equal(key(name).defaultPrevented, true, `${name} would scroll the page too`);
      return replay.time;
    };
    near(press("ArrowRight"), 25, 1e-6);
    near(press("ArrowUp"), 30, 1e-6);
    near(press("ArrowLeft"), 25, 1e-6);
    near(press("ArrowDown"), 20, 1e-6);
    const next = own.filter((t) => t > 20);
    assert.equal(press("PageUp"), next[0]);
    assert.equal(press("PageUp"), next[1]);
    assert.equal(press("PageDown"), next[0]);
    assert.equal(press("PageDown"), own.filter((t) => t < next[0]!).at(-1));
    assert.equal(press("End"), replay.end + 8);
    assert.equal(press("PageUp"), replay.end + 8);
    assert.equal(press("Home"), replay.start);
    assert.equal(press("PageDown"), replay.start);
    press(" ");
    assert.equal(replay.playing, true);
    press(" ");
    assert.equal(replay.playing, false);
    // the browser keeps the keys that are its own
    for (const [name, held] of [["Tab", {}], ["ArrowRight", { altKey: true }], ["ArrowLeft", { metaKey: true }], [" ", { ctrlKey: true }]] as const) assert.equal(key(name, held).defaultPrevented, false, name);
    assert.equal(replay.time, replay.start);
    // in a coast a step back is as long as one forward
    replay.seek(30_000);
    const forward = press("ArrowRight") - 30_000;
    assert.ok(forward > 1_000);
    near(30_000 + forward - press("ArrowLeft"), forward, forward * 0.2);
  });

  test("goes to two seconds before an event, and follows its craft", async () => {
    const { replay } = await open({ flight: "starship-flight-5" });
    const event = (id: string) => replay.events.find((one) => one.id === id)!;
    replay.jump("booster-caught");
    assert.equal(replay.follow, "booster");
    assert.equal(replay.time, event("booster-caught").t - 2);
    replay.jump("splashdown");
    assert.equal(replay.follow, "ship");
    assert.equal(replay.time, event("splashdown").t - 2);
    replay.jump("lunch");
    assert.equal(replay.time, event("splashdown").t - 2);
  });
});

describe("the words", () => {
  test("follow the page's language and the element's own, and change at once", async () => {
    const page_ = document.createElement("div") as unknown as PageNode;
    page_.setAttribute("lang", "ja-JP");
    page.body.append(page_);
    const { replay, part, parts, range, numbers } = await open({}, page_);
    assert.equal(replay.language, "ja");
    const terms = () => part("read").children.filter((one) => one.tagName === "dt").map((one) => one.textContent);
    for (const language of ["ja", "en"] as const) {
      replay.setAttribute("lang", language);
      page.frame();
      const words = WORDS[language];
      assert.deepEqual(terms(), [words.time, words.height, words.speed, words.away, words.engines]);
      assert.equal(range.getAttribute("aria-label"), words.bar);
      assert.equal(part("said").textContent, words.flat);
      assert.deepEqual(parts("mark").filter((one) => one.tagName === "button").map((one) => one.children[1]!.textContent), language === "ja" ? ["宇宙船", "ブースター"] : ["Ship", "Booster"]);
      assert.match(numbers()[3]!, language === "ja" ? /^33基のうち\d+基$/ : /^\d+ of 33$/);
      assert.ok([words.recorded, words.planned, words.calculated].includes(part("kind").textContent as never));
    }
  });

  test("say what was lost, where it was lost", async () => {
    for (const [flight, follow, word] of [["starship-flight-7", "ship", "lostShip"], ["starship-flight-15", "booster", "lostBooster"], ["starship-flight-1", "ship", "lostStack"]] as const) {
      const { replay, part } = await open({ flight, follow });
      replay.seek(replay.end - 1);
      page.frame();
      assert.doesNotMatch(part("said").textContent, /lost/, `${flight}, before`);
      replay.seek(replay.end + 1);
      page.frame();
      assert.equal(part("said").textContent, WORDS.en[word], flight);
      const swatch = part("swatch").className;
      assert.match(swatch, /^swatch (recorded|planned|calculated)$/);
      page.body.replaceChildren();
    }
  });
});

describe("the flat map", () => {
  test("draws the way already flown over the whole way, and marks each craft where it is", async () => {
    const { replay, part, parts, tag } = await open({ flight: "starship-flight-5" });
    const path = await loadFlightPath("starship-flight-5");
    const map = part("flat");
    const flown = () => part("way", "ship", "flown").getAttribute("d")!;
    const all = parts("way", "ship").find((one) => one.getAttribute("class") === "way ship")!.getAttribute("d")!;
    const count = (line: string) => line.match(/[ML]/g)!.length;
    replay.seek(100);
    page.frame();
    const early = count(flown());
    const box = map.getAttribute("viewBox")!.split(" ").map(Number);
    assert.equal(box.length, 4);
    assert.equal(tag("booster").hidden, true, "one mark while they are one");
    replay.seek(path.parted + 60);
    page.frame();
    assert.equal(tag("ship").hidden, false);
    assert.equal(tag("booster").hidden, false);
    const [, x, y] = /translate\(([\d.]+)px, ([\d.]+)px\)/.exec(tag("ship").style.transform!)!;
    assert.ok(Number(x) >= 0 && Number(x) <= 800 && Number(y) >= 0 && Number(y) <= 400, `${x}, ${y}`);
    replay.seek(replay.end);
    page.frame();
    assert.ok(count(flown()) > 4 * early);
    near(count(flown()), count(all) + 1, 2);
    // the booster's own flight is a small part of the map
    replay.setAttribute("follow", "booster");
    page.frame();
    assert.ok(Number(map.getAttribute("viewBox")!.split(" ")[2]) < box[2]! / 10);
  });

  test("marks the place where a craft was lost", async () => {
    const { replay, tag } = await open({ flight: "starship-flight-15", follow: "booster" });
    const mark = tag("booster");
    replay.seek(replay.end - 5);
    page.frame();
    assert.equal(mark.classList.contains("lost"), false);
    replay.seek(replay.end + 2);
    page.frame();
    assert.equal(mark.classList.contains("lost"), true);
  });
});

describe("the element", () => {
  test("draws one picture when it is turned, zoomed or given another size, and none when it has no size", async () => {
    const { replay, part } = await open();
    for (const change of [() => replay.look({ yaw: 20 }), () => replay.look({ zoom: 2 }), () => page.resized(), () => replay.setAttribute("camera", "map"), () => replay.setAttribute("camera", "map")]) {
      const before = replay.frames;
      change();
      assert.equal(run(0.5), 1);
      assert.equal(replay.frames, before + 1);
    }
    part("stage").clientWidth = 0;
    const before = replay.frames;
    replay.seek(50);
    run(0.1);
    assert.equal(replay.frames, before);
    assert.equal(part("clock").textContent, timeText(50), "the numbers go on");
  });

  test("lets everything go when it leaves the page, and comes back where it was", async () => {
    const { replay, part, parts } = await open({ at: "T+100" });
    const node = replay as unknown as PageNode;
    replay.play();
    node.remove();
    assert.equal(page.waiting.size, 0);
    assert.equal(parts("flat").length, 0);
    replay.pause();
    page.body.append(node);
    page.sight(true);
    await until(() => replay.flat, "the map again");
    page.frame();
    assert.equal(parts("stage").length, 1, "it is not built twice");
    assert.equal(part("clock").textContent, "T+1:40");
  });

  test("one that leaves before its picture has come makes none", async () => {
    const replay = document.createElement("uchusen-replay") as UchusenReplay;
    const node = replay as unknown as PageNode;
    page.body.append(node);
    page.sight(true);
    node.remove();
    await new Promise((done) => setTimeout(done, 50));
    assert.equal(replay.flat, false);
    assert.equal(replay.liftoff, null);
    assert.ok(replay instanceof Element);
  });
});
