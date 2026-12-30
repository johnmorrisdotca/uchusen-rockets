// <uchusen-mission> on a page: from stage separation to the score or the loss, its keys, stick, lever and button, its help, clock and hints, its words, its two pictures, and when it asks for frames.
import { strict as assert } from "node:assert";
import { afterEach, beforeEach, describe, test, vi } from "vitest";
import { WORDS as FALL } from "../src/entry/words.ts";
import { sidesFrom } from "../src/land/camera.ts";
import { say } from "../src/land/words.ts";
import type { MissionState, UchusenMission } from "../src/mission/element.ts";
import type { Flight, Mind } from "../src/mission/flight.ts";
import { askOf, type Home } from "../src/mission/home.ts";
import { WORDS } from "../src/mission/words.ts";
import type { Reader } from "../src/replay/cameras.ts";
import { type PageNode, page, Reflections, Renderer, renderers, until as waits } from "./stage.ts";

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
const catalogue = await import("../src/flightpath/catalogue.ts");
const { setReplayAssets } = await import("../src/mission/index.ts");
setReplayAssets("https://assets.test/");

/** What the tests read of the flight itself. */
interface Inside {
  flight: Flight;
  mind: Mind;
  lever: number;
  stick: readonly [number, number];
  readers: Record<"first" | "second", Reader>;
  bearing: number;
}
const homeIn = ({ flight }: Inside): Home => flight.home!;
type Seen = Awaited<ReturnType<typeof open>>;

/** Puts the element on the page, in sight, and waits until it is ready to fly: the way home alone, if nothing else is asked for. */
async function open(attributes: Record<string, string> = {}) {
  const mission = document.createElement("uchusen-mission") as UchusenMission;
  const node = mission as unknown as PageNode;
  const told: MissionState[] = [];
  mission.addEventListener("uchusen-mission", (event) => told.push((event as CustomEvent<MissionState>).detail));
  for (const [name, value] of Object.entries({ start: "separation", ...attributes })) mission.setAttribute(name, value);
  page.body.append(node);
  const part = (...names: string[]) => node.shadowRoot!.all(...names)[0]!;
  Object.assign(part("stage"), { clientWidth: 1000, clientHeight: 560 });
  Object.assign(part("view"), { clientWidth: 1000, clientHeight: 560 });
  Object.assign(part("other"), { offsetLeft: 774, offsetTop: 10, offsetWidth: 216, offsetHeight: 136, clientWidth: 212, clientHeight: 132 });
  for (const name of ["stick", "lever", "flip"]) Object.assign(part(name), { clientWidth: 100, clientHeight: 200 });
  page.sight(true);
  await waits(() => {
    page.frame();
    return mission.frames > 0;
  }, "the first picture");
  const inside = mission as unknown as Inside;
  return {
    mission,
    inside,
    told,
    part,
    key: (code: string, type: "keydown" | "keyup" = "keydown", held: object = {}) => {
      const event = Object.assign(new Event(type, { cancelable: true }), { code, ...held });
      page.focus?.dispatchEvent(event);
      return event;
    },
    press: (name: string, type: string, x = 0, y = 0) => {
      if (type === "pointerup") part(name).letGo();
      part(name).dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { pointerId: 3, clientX: x, clientY: y }));
    },
    numbers: () => {
      const all = part("read").children;
      return Object.fromEntries(all.flatMap((one, i) => (one.tagName === "dt" && !one.hidden ? [[one.textContent, all[i + 1]!.textContent]] : [])));
    },
  };
}
/** Runs the screen for so many seconds, and says how many frames were asked for. */
const run = (seconds: number, gap = 1000 / 60): number => {
  let asked = 0;
  for (let ms = 0; ms < seconds * 1000; ms += gap) asked += page.frame(gap);
  return asked;
};
/** Flies until it is over, or until something is so. */
const fly = ({ mission, inside }: Seen, done: (home: Home) => boolean = () => false, before: () => void = () => undefined): void => {
  for (let i = 0; i < 9_000 && mission.score === null && !done(homeIn(inside)); i++) {
    before();
    page.frame(100);
  }
};
/** A reader who steers on the stick as the computer would. */
const steers = ({ inside }: Seen) => (): void => {
  const { steer } = askOf(inside.flight.way, homeIn(inside));
  const { right, away } = sidesFrom(inside.bearing + 180);
  const over = ([x, y]: readonly [number, number]) => steer[0] * x + steer[1] * y;
  inside.stick = homeIn(inside).land ? [over(right), over(away)] : steer;
};

beforeEach(() => {
  vi.stubGlobal("localStorage", undefined);
  Object.assign(page, { webgl: false, files: true, pictures: "come", focus: null });
  page.media.clear();
  page.tab("visible");
});
afterEach(() => {
  page.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  assert.equal(page.observers.size, 0, "it still watches the page after it has left");
  assert.equal(page.waiting.size, 0, "it still asks for frames after it has left");
});

describe("a mission on the page", () => {
  test("waits where the stages part and draws nothing until it is started", async () => {
    const { mission, told, part, numbers } = await open();
    assert.deepEqual([mission.assist, mission.speed, mission.slow, mission.hints, mission.language, mission.playing, mission.score], ["both", 4, "on", "on", "en", false, null]);
    assert.deepEqual(told.at(-1), { start: "separation", craft: "first", assist: "both", phase: "ready", first: null, second: null, score: null, best: null });
    assert.equal(part("said").textContent, say("en", "ready"));
    assert.equal(part("advice").textContent, "");
    assert.equal(part("hint").textContent, WORDS.en["keys-home"]);
    assert.deepEqual(numbers(), { "Time (1×)": "T+2:36", Height: "65 km", Speed: "8,331 km/h", "Air and heat": "0%", Propellant: "18,700 kg" });
    assert.equal(part("stage").getAttribute("aria-label"), WORDS.en["game-home"]);
    assert.equal(part("flip").textContent, FALL.en.turn);
    assert.equal(part("deck").hidden && part("lands").hidden, true, "the ship is far away");
    assert.equal(run(1), 0, "it asks for frames before the start");
  });

  test("with both helps the reader only steers: it turns, burns, falls and lands, says what comes next, and then rests", async () => {
    const seen = await open({ speed: "8" });
    const { mission, told, part, key, numbers } = seen;
    mission.play();
    assert.equal(page.focus, part("stage"), "the keys go to the picture");
    const said = new Set<string>();
    fly(seen, () => !said.add(part("advice").textContent), steers(seen));
    for (const words of ["say-turns", "say-wait", "say-ready", "say-burn", "say-good"] as const) assert.ok(said.has(FALL.en[words]), `${FALL.en[words]} is not in ${[...said].join("; ")}`);
    assert.ok(mission.score! >= 90, `${mission.score}`);
    assert.deepEqual(told.at(-1), { start: "separation", craft: "first", assist: "both", phase: "over", first: "landed", second: null, score: mission.score, best: mission.score });
    assert.equal(part("score").hidden, true);
    run(2);
    const text = part("score").textContent;
    for (const words of ["Landed", `${mission.score} of 100`, "Assist: Both", "/ 40", "/ 25", "/ 20", "/ 15"]) assert.ok(text.includes(words), `${words} is not in: ${text}`);
    assert.equal(part("stick").hidden && part("lever").hidden && part("flip").hidden, true);
    assert.ok("Sideways" in numbers());
    run(11);
    assert.equal(run(2), 0, "it goes on asking for frames after the end");
    mission.lang = "ja";
    mission.attributeChangedCallback("lang", null, "ja");
    assert.ok(part("score").textContent.includes(`100点中${mission.score}点`));
    assert.equal(part("stage").getAttribute("aria-label"), WORDS.ja["game-home"]);
    key("KeyP");
    assert.deepEqual([mission.playing, mission.score, part("score").hidden, homeIn(seen.inside).fall.n], [true, null, true, 0]);
  });

  test("the clock comes back to 1x by itself for the turn, the burn and the landing, unless the reader chose otherwise", async () => {
    const seen = await open({ speed: "8" });
    const { mission, part, inside } = seen;
    mission.play();
    assert.equal(mission.clock, 1, "the turn");
    fly(seen, ({ fall }) => fall.n > 60 * 30);
    assert.equal(mission.clock, 8);
    fly(seen, ({ fall }) => fall.power > 0);
    assert.equal(mission.clock, 1, "the burn");
    assert.match(part("read").textContent, /\(1×\)/);
    const { n } = homeIn(inside).fall;
    run(1);
    assert.ok(homeIn(inside).fall.n - n <= 33, `${homeIn(inside).fall.n - n} steps in a second`);
    mission.setAttribute("slow", "off");
    assert.equal(mission.clock, 8);
    fly(seen, ({ land }) => land !== null, steers(seen));
    assert.equal(mission.clock, 1, "a landing is always flown at its own speed");
  });

  test("the hints can be switched off, and nothing else changes", async () => {
    const seen = await open({ hints: "off" });
    seen.mission.play();
    run(1);
    assert.equal(seen.part("advice").textContent, "");
    seen.mission.setAttribute("hints", "on");
    run(0.1);
    assert.notEqual(seen.part("advice").textContent, "");
  });
});

describe("the controls", () => {
  test("T turns it round, W and S move the lever, the arrows steer, P pauses and R starts again", async () => {
    const seen = await open({ assist: "none", speed: "1" });
    const { mission, inside, part, key } = seen;
    mission.play();
    run(2);
    assert.equal(homeIn(inside).fall.turns, false, "nobody turns it but the reader");
    assert.equal(part("flip").classList.contains("now"), true);
    key("KeyT");
    run(0.2);
    assert.deepEqual([homeIn(inside).fall.turns, part("flip").classList.contains("done")], [true, true]);
    key("KeyW");
    run(0.5);
    key("KeyW", "keyup");
    assert.ok(inside.lever > 0.4 && inside.lever < 0.6, `${inside.lever}`);
    key("KeyS");
    run(1);
    key("KeyS", "keyup");
    assert.equal(inside.lever, 0);
    key("ArrowRight");
    page.frame();
    assert.match(part("knob").style.transform!, /translate\(38\.0px, 0\.0px\)|translate\(38\.0px, -0\.0px\)/);
    key("ArrowRight", "keyup");
    key("KeyP");
    page.frame();
    assert.deepEqual([mission.playing, part("said").textContent], [false, say("en", "paused")]);
    assert.ok(run(1) <= 1, "it asks for frames in a pause");
    key("KeyR");
    assert.deepEqual([mission.playing, homeIn(inside).fall.n, inside.lever], [true, 0, 0]);
    assert.equal(key("KeyR", "keydown", { metaKey: true }).defaultPrevented, false, "the browser's own keys are its own");
    assert.equal(key("KeyA").defaultPrevented, false);
  });

  test("the stick, the lever and the button do the same for a thumb, and the stick lets go by itself", async () => {
    const seen = await open({ assist: "none", speed: "1" });
    const { mission, inside, press } = seen;
    press("flip", "pointerdown", 5, 5);
    mission.play();
    run(0.5);
    assert.equal(homeIn(inside).fall.turns, false, "a press before the start is not kept");
    press("flip", "pointerup");
    press("flip", "pointerdown", 5, 5);
    run(0.2);
    assert.equal(homeIn(inside).fall.turns, true);
    press("stick", "pointerdown", 100, 100);
    assert.deepEqual(inside.stick, [1, 0]);
    press("stick", "pointermove", 50, 0);
    assert.deepEqual(inside.stick, [0, 1]);
    press("stick", "pointerup");
    assert.deepEqual(inside.stick, [0, 0]);
    press("lever", "pointerdown", 20, 0);
    press("lever", "pointerup");
    assert.equal(inside.lever, 1, "the lever stays where it was put");
    run(1);
    assert.ok(homeIn(inside).fall.power > 0, "it gives power at any time");
  });

  test("another help starts it again, and a wrong one is both", async () => {
    const seen = await open();
    seen.mission.play();
    run(1);
    seen.mission.setAttribute("assist", "power");
    assert.deepEqual([seen.mission.playing, homeIn(seen.inside).fall.n, seen.told.at(-1)!.assist], [false, 0, "power"]);
    for (const wrong of ["", "all", "toString"]) {
      seen.mission.setAttribute("assist", wrong);
      assert.equal(seen.mission.assist, "both");
    }
    seen.mission.setAttribute("speed", "3");
    assert.equal(seen.mission.speed, 4);
  });
});

describe("a stage that is lost", () => {
  test("with nobody at the controls it does not come through the air: it says what went wrong and what to try", async () => {
    const seen = await open({ assist: "none", speed: "8", slow: "off" });
    const { mission, told, part } = seen;
    mission.play();
    fly(seen);
    assert.ok(["hot", "broke", "bent"].includes(told.at(-1)!.first!), `${told.at(-1)!.first}`);
    assert.deepEqual([told.at(-1)!.score, told.at(-1)!.best], [0, null]);
    run(5);
    const text = part("score").textContent;
    for (const words of [FALL.en[`end-${told.at(-1)!.first as "hot"}`], FALL.en["why-unturned"], "Assist: None"]) assert.ok(text.includes(words), `${words} is not in: ${text}`);
    assert.ok(!text.includes(" of 100"));
    run(20);
    assert.equal(run(1), 0);
  });

  test("a stage that nobody steers comes down beside its ship", async () => {
    const seen = await open({ speed: "8", slow: "off" });
    seen.mission.play();
    fly(seen);
    assert.deepEqual([seen.told.at(-1)!.first, seen.told.at(-1)!.score], ["missed", 0]);
    run(5);
    assert.ok(seen.part("score").textContent.includes(say("en", "missed")), seen.part("score").textContent);
  });

  test("a reader who prefers less motion sees how it ended at once", async () => {
    page.media.add("(prefers-reduced-motion: reduce)");
    const seen = await open({ assist: "none", speed: "8", slow: "off" });
    seen.mission.play();
    fly(seen);
    assert.equal(seen.part("score").hidden, false);
    assert.ok(run(1) <= 1);
  });
});

describe("the page around it", () => {
  test("it stops in a hidden tab and out of sight, and waits there", async () => {
    const seen = await open();
    seen.mission.play();
    run(0.5);
    page.tab("hidden");
    assert.equal(seen.mission.playing, false);
    page.frame();
    assert.equal(run(0.5), 0);
    page.tab("visible");
    assert.equal(seen.mission.playing, false, "it goes on by itself");
    seen.mission.play();
    page.sight(false);
    assert.equal(seen.mission.playing, false);
    seen.mission.play();
    assert.equal(seen.mission.playing, false, "it starts out of sight");
  });

  test("it says so where the flight does not come", async () => {
    vi.spyOn(catalogue, "loadFlightPath").mockRejectedValue(new Error("no file"));
    const mission = document.createElement("uchusen-mission") as unknown as PageNode;
    page.body.append(mission);
    page.sight(true);
    await waits(() => mission.shadowRoot!.all("said")[0]!.textContent === WORDS.en.failed, "the words of a failure");
  });

  test("in 3D the second stage flies its own way in the small picture, each picture is turned by itself, and everything is given back", async () => {
    page.webgl = true;
    const seen = await open({ speed: "8" });
    const { mission, inside, part, press } = seen;
    await waits(() => page.frame() + mission.cost.calls && mission.cost.calls > 0, "the 3D view");
    const renderer = renderers.at(-1)!;
    assert.equal(part("stage").classList.contains("flat"), false);
    mission.play();
    run(1);
    assert.equal(part("other").hidden, false);
    assert.equal(part("other").textContent, "Second stage");
    assert.ok(renderer.pictures.length > 2, `${renderer.pictures.length} pictures`);
    assert.equal(part("centre").hidden, true);
    mission.pause();
    page.frame(100);
    const eye = () => renderer.pictures.at(-1)!.camera.position.toArray().map(Math.round);
    const small = eye();
    const drag = (name: string, x: number) => {
      press(name, "pointerdown", 20, 20);
      press(name, "pointermove", x, 20);
      press(name, "pointerup", x, 20);
      page.frame(100);
    };
    drag("other", 90);
    assert.ok(Math.abs(inside.readers.second.yaw) > 10 && inside.readers.first.yaw === 0, JSON.stringify([inside.readers.second, inside.readers.first]));
    assert.notDeepEqual(eye(), small, "the last picture drawn is the small one");
    const turned = { ...inside.readers.second };
    drag("view", 60);
    assert.ok(Math.abs(inside.readers.first.yaw) > 1);
    assert.deepEqual(inside.readers.second, turned);
    assert.equal(part("centre").hidden, false);
    part("centre").dispatchEvent(new Event("click"));
    page.frame(100);
    assert.equal(part("centre").hidden, true);
    assert.deepEqual(eye(), small);
    mission.play();
    fly(seen, ({ land }) => land !== null, steers(seen));
    run(0.2);
    assert.equal(part("deck").hidden || part("lands").hidden, false, "a frame round the ship, and where it comes down");
    fly(seen, () => false, steers(seen));
    assert.equal(seen.told.at(-1)!.first, "landed");
    run(5);
    assert.equal(part("other").hidden, true, "the score has the place of the small picture");
    assert.deepEqual([...new Set(renderer.wrong)], [], "numbers that are none");
    page.body.replaceChildren();
    assert.deepEqual([renderer.held.shapes.size, renderer.held.materials.size, renderer.held.textures.size], [0, 0, 0]);
  });
});

describe("a whole mission", () => {
  const whole = { start: "pad", speed: "8", slow: "off" };
  /** A reader with both helps, who steers the first stage home. */
  const guides = (seen: Seen) => (): void => {
    if (seen.inside.flight.home && seen.mission.craft === "first") steers(seen)();
  };
  const until = (seen: Seen, done: (flight: Flight) => boolean, before = guides(seen)): void => {
    for (let i = 0; i < 20_000 && seen.mission.score === null && !done(seen.inside.flight); i++) {
      before();
      page.frame(100);
    }
  };

  /** A reader who keeps the nose on the dial's mark. */
  const leans = ({ inside }: Seen) => (): void => {
    const { up } = inside.flight;
    inside.stick = [Math.max(-1, Math.min(1, 6 * (inside.mind.wish.tilt - up!.tilt) - 4 * up!.swing)), 0];
  };

  test("from the pad to the ship and to orbit: the reader flies the first stage, the computer the second, and one score is for both", async () => {
    const seen = await open(whole);
    const { mission, told, part, numbers } = seen;
    assert.deepEqual(told.at(-1), { start: "pad", craft: "first", assist: "both", phase: "ready", first: null, second: null, score: null, best: null });
    assert.deepEqual(Object.keys(numbers()), ["Time (8×)", "Height", "Speed", "Highest point", "Lowest point", "Air load", "Propellant"]);
    assert.deepEqual([part("dial").hidden, part("drop").hidden, part("stick").hidden, part("flip").hidden], [false, false, true, true], "the controls of a rocket");
    mission.play();
    until(seen, ({ home }) => home !== null);
    page.frame();
    assert.deepEqual([part("dial").hidden, part("drop").hidden, part("stick").hidden, part("flip").hidden], [true, true, false, false], "the controls of the first stage");
    assert.equal(seen.inside.lever, 0, "its engines are out");
    until(seen, ({ up }) => up!.end !== null);
    assert.deepEqual([told.at(-1)!.phase, told.at(-1)!.second, told.at(-1)!.first], ["flying", "orbit", null], "the second stage is there first");
    until(seen, () => false);
    const { first, second, score, best } = told.at(-1)!;
    assert.deepEqual([first, second, best], ["landed", "orbit", score]);
    assert.ok(score! >= 90, `${score}`);
    run(2);
    const text = part("score").textContent;
    for (const words of [WORDS.en.both, `${score} of 100`, "First stage", "Second stage", "Landed", "In orbit", "/ 50"]) assert.ok(text.includes(words), `${words} is not in: ${text}`);
  });

  test("X swaps the two at any time, the lever stands where it was, and the computer brings home what the reader leaves", async () => {
    const seen = await open(whole);
    const { mission, inside, part, key, told } = seen;
    mission.play();
    until(seen, ({ home, n, way }) => home !== null && n / 30 > way.parted + 20);
    assert.equal(part("other").firstElementChild!.textContent, "Second stage");
    key("KeyX");
    page.frame(100);
    assert.deepEqual([mission.craft, told.at(-1)!.craft, inside.lever, part("dial").hidden, part("stick").hidden, part("drop").hidden], ["second", "second", 1, false, true, true]);
    assert.equal(part("other").firstElementChild!.textContent, "First stage");
    assert.equal(part("swap").getAttribute("aria-label"), WORDS.en["fly-first"]);
    until(seen, ({ home }) => home!.end !== null);
    assert.equal(inside.flight.home!.end, "landed", "the computer lands it");
    until(seen, () => false);
    assert.deepEqual([told.at(-1)!.first, told.at(-1)!.second], ["landed", "orbit"]);
    key("KeyR");
    assert.deepEqual([mission.craft, mission.playing, inside.flight.home, inside.lever], ["second", true, null, 1], "it starts again on the pad, and the choice stays");
  });

  test("with no help the reader drops the stage, and a rocket that is lost on the way up is lost with both", async () => {
    const seen = await open({ ...whole, assist: "none" });
    const { mission, inside, part, key, told } = seen;
    mission.play();
    until(seen, ({ up }) => up!.left[0] <= 0 || up!.end !== null, leans(seen));
    assert.equal(inside.flight.up!.end, null);
    run(1);
    assert.equal(inside.flight.home, null, "nobody drops it but the reader");
    assert.equal(part("drop").classList.contains("now"), true);
    key("Space");
    run(0.2);
    assert.notEqual(inside.flight.home, null);
    key("KeyR");
    key("ArrowRight");
    until(seen, () => false, () => undefined);
    assert.deepEqual([told.at(-1)!.first, told.at(-1)!.second, mission.score], [null, "broke", 0]);
    run(5);
    const text = part("score").textContent;
    assert.ok(text.includes("Lost: it broke up in the air") && !text.includes("First stage"), text);
  });

  test("where one is lost the other flies on, and the reader can take it", async () => {
    const seen = await open({ ...whole, assist: "power" });
    const { mission, inside, part, told } = seen;
    mission.play();
    until(seen, ({ up }) => up!.left[0] <= 0, leans(seen));
    seen.key("Space");
    until(seen, ({ home }) => Boolean(home?.end), () => {
      inside.stick = [1, 0];
    });
    assert.notEqual(inside.flight.home!.end, "landed");
    assert.equal(mission.playing, true);
    run(1);
    assert.equal(part("advice").textContent, WORDS.en["goes-second"]);
    assert.equal(part("stick").hidden && part("lever").hidden, true, "there is nothing left to fly");
    until(seen, () => false, () => undefined);
    assert.equal(told.at(-1)!.second, "orbit");
    assert.ok(mission.score! > 30 && mission.score! <= 50, `${mission.score}`);
    run(5);
    assert.ok(part("score").textContent.includes(WORDS.en.one), part("score").textContent);
  });

  test("in 3D it has one picture until the stages part, then two, and gives everything back", async () => {
    page.webgl = true;
    const seen = await open(whole);
    const { mission, inside, part } = seen;
    await waits(() => page.frame() + mission.cost.calls && mission.cost.calls > 0, "the 3D view");
    const renderer = renderers.at(-1)!;
    mission.play();
    run(1);
    assert.deepEqual([part("other").hidden, part("round").hidden], [true, false]);
    until(seen, ({ home }) => home !== null);
    run(1);
    assert.deepEqual([part("other").hidden, inside.flight.home!.end], [false, null]);
    mission.swap();
    run(0.5);
    until(seen, () => false);
    run(3);
    assert.equal(part("score").hidden, false);
    assert.deepEqual([...new Set(renderer.wrong)], [], "numbers that are none");
    mission.setAttribute("start", "separation");
    run(0.5);
    assert.deepEqual([mission.craft, part("swap").hidden, inside.flight.up], ["first", true, null]);
    page.body.replaceChildren();
    assert.deepEqual([renderer.held.shapes.size, renderer.held.materials.size, renderer.held.textures.size], [0, 0, 0]);
  });
});
