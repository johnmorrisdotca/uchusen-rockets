// <uchusen-launch> on a page: from the start to the score or the loss, its keys, dial, lever and button, its help, clock and hints, its words, and when it asks for frames.
import { strict as assert } from "node:assert";
import { afterEach, beforeEach, describe, test, vi } from "vitest";
import type { Fly, Launch } from "../src/launch/fly.ts";
import { scoreOf } from "../src/launch/judge.ts";
import type { LaunchState, UchusenLaunch } from "../src/launch/element.ts";
import { WORDS } from "../src/launch/words.ts";
import { type PageNode, page, Reflections, Renderer, until } from "./stage.ts";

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
const { setReplayAssets } = await import("../src/launch/index.ts");
setReplayAssets("https://assets.test/");

/** What the tests read of the flight itself. */
interface Inside {
  launch: Launch;
  fly: Fly;
  lever: number;
  lean: number;
  reader: { turn: number };
}
type Seen = Awaited<ReturnType<typeof open>>;

/** Puts the element on the page, in sight, and waits until it is ready to fly. */
async function open(attributes: Record<string, string> = {}) {
  const launch = document.createElement("uchusen-launch") as UchusenLaunch;
  const node = launch as unknown as PageNode;
  const told: LaunchState[] = [];
  launch.addEventListener("uchusen-launch", (event) => told.push((event as CustomEvent<LaunchState>).detail));
  for (const [name, value] of Object.entries(attributes)) launch.setAttribute(name, value);
  page.body.append(node);
  const part = (...names: string[]) => node.shadowRoot!.all(...names)[0]!;
  Object.assign(part("stage"), { clientWidth: 1000, clientHeight: 560 });
  for (const name of ["dial", "lever", "drop"]) Object.assign(part(name), { clientWidth: 100, clientHeight: 200 });
  page.sight(true);
  await until(() => {
    page.frame();
    return launch.frames > 0;
  }, "the first picture");
  return {
    launch,
    inside: launch as unknown as Inside,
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
      return Object.fromEntries(all.flatMap((one, i) => (one.tagName === "dt" ? [[one.textContent, all[i + 1]!.textContent]] : [])));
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
const until_ = ({ launch, inside }: Seen, done: (fly: Fly) => boolean = () => false, gap = 100): void => {
  for (let i = 0; i < 9_000 && launch.score === null && !done(inside.fly); i++) page.frame(gap);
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

describe("a launch on the page", () => {
  test("waits on the pad and draws nothing until it is started", async () => {
    const { launch, told, part, numbers } = await open();
    assert.deepEqual([launch.assist, launch.speed, launch.slow, launch.hints, launch.camera, launch.language, launch.playing, launch.score], ["both", 2, "on", "on", "chase", "en", false, null]);
    assert.deepEqual(told.at(-1), { rocket: "falcon-9", assist: "both", phase: "ready", end: null, score: null, best: null, measures: null, retried: false });
    assert.equal(part("said").textContent, WORDS.en.ready);
    assert.equal(part("advice").textContent, "");
    assert.equal(part("hint").hidden, false);
    assert.deepEqual(numbers(), { "Time (2×)": "T+0:00", Height: "0 m", Speed: "0 km/h", "Air load": "0%", "Highest point": "22 m", "Lowest point": "Under the ground", Propellant: "395,700 kg" });
    assert.equal(part("stage").getAttribute("role"), "application");
    assert.equal(part("stage").getAttribute("aria-label"), WORDS.en.game);
    assert.equal(part("round").getAttribute("aria-label"), WORDS.en.orbit);
    assert.ok(part("stage").classList.contains("flat"), "without WebGL the small picture is the large one");
    assert.equal(run(1), 0, "it asks for frames before the start");
  });

  test("with both helps it reaches orbit, shows the real orbit beside it, and then rests", async () => {
    const seen = await open({ speed: "8" });
    const { launch, told, part, key } = seen;
    launch.play();
    assert.equal(page.focus, part("stage"), "the keys go to the picture");
    const said = new Set<string>();
    until_(seen, () => !said.add(part("advice").textContent));
    for (const words of ["say-up", "say-lean", "say-first", "say-drop", "say-coast", "say-second"] as const) assert.ok(said.has(WORDS.en[words]), WORDS.en[words]);
    assert.ok(launch.score! >= 90, `${launch.score}`);
    assert.deepEqual(told.at(-1), { rocket: "falcon-9", assist: "both", phase: "over", end: "orbit", score: launch.score, best: launch.score, measures: scoreOf(seen.inside.launch, seen.inside.fly).values, retried: false });
    assert.equal(part("score").hidden, true);
    run(2);
    const text = part("score").textContent;
    for (const words of [WORDS.en["end-orbit"], `${launch.score} of 100`, "Assist: Both. Your best with this assist", "Real flight", "298 km", "2 km", "/ 30", "/ 25", "/ 15", "GCAT", "Once round takes 90 minutes."]) assert.ok(text.includes(words), `${words} is not in: ${text}`);
    assert.equal(part("dial").hidden && part("lever").hidden && part("drop").hidden, true);
    run(3);
    assert.equal(run(2), 0, "it goes on asking for frames after the end");
    launch.lang = "ja";
    launch.attributeChangedCallback("lang", null, "ja");
    assert.ok(part("score").textContent.includes(`100点中${launch.score}点`));
    key("KeyP");
    assert.deepEqual([launch.playing, launch.score, part("score").hidden, seen.inside.fly.n], [true, null, true, 0]);
  });

  test("the clock comes back to 1x by itself for each thing to do, unless the reader chose otherwise", async () => {
    const seen = await open({ speed: "8", assist: "tilt" });
    const { launch, part, inside } = seen;
    launch.play();
    until_(seen, (fly) => fly.n > 12 * 30);
    assert.equal(launch.clock, 1, "the first lean");
    until_(seen, (fly) => fly.n > 60 * 30);
    assert.equal(launch.clock, 8);
    until_(seen, (fly) => fly.left[0] <= 0);
    assert.equal(launch.clock, 1, "the empty stage");
    assert.match(part("read").textContent, /\(1×\)/);
    const { n } = inside.fly;
    run(1);
    assert.ok(inside.fly.n - n <= 33, `${inside.fly.n - n} steps in a second`);
    launch.setAttribute("slow", "off");
    assert.equal(launch.clock, 8);
  });

  test("the hints can be switched off, and nothing else changes", async () => {
    const seen = await open({ hints: "off" });
    seen.launch.play();
    until_(seen, (fly) => fly.n > 300);
    assert.equal(seen.part("advice").textContent, "");
    seen.launch.setAttribute("hints", "on");
    run(0.1);
    assert.notEqual(seen.part("advice").textContent, "");
  });
});

describe("the controls", () => {
  test("the arrows lean, W and S move the lever, Space drops the stage, P pauses and R starts again", async () => {
    const seen = await open({ assist: "none", speed: "1" });
    const { launch, inside, part, key } = seen;
    launch.play();
    until_(seen, (fly) => fly.n > 300);
    key("ArrowRight");
    until_(seen, (fly) => fly.n > 330);
    key("ArrowRight", "keyup");
    assert.ok(inside.fly.tilt > 0.01, `${inside.fly.tilt}`);
    assert.ok(part("dial").textContent.startsWith("Lean "));
    key("KeyS");
    until_(seen, (fly) => fly.n > 345);
    key("KeyS", "keyup");
    assert.ok(inside.lever < 0.7 && inside.lever > 0.2 && inside.fly.power < 0.95, `${inside.lever} ${inside.fly.power}`);
    key("Space");
    page.frame(100);
    page.frame(100);
    assert.equal(inside.fly.stage, 2);
    assert.equal(part("drop").hidden, true);
    key("KeyP");
    assert.equal(launch.playing, false);
    assert.equal(part("said").hidden, false);
    key("Space");
    assert.equal(run(1) <= 1, true, "it asks for frames in a pause");
    key("KeyR");
    assert.deepEqual([launch.playing, inside.fly.n, inside.fly.stage, inside.lever], [true, 0, 1, 1]);
    assert.equal(key("KeyR", "keydown", { metaKey: true }).defaultPrevented, false, "the browser's own keys are its own");
    assert.equal(key("KeyA").defaultPrevented, false);
  });

  test("the dial, the lever and the button do the same for a thumb, and the dial lets go by itself", async () => {
    const seen = await open({ assist: "none", speed: "1" });
    const { launch, inside, press } = seen;
    launch.play();
    until_(seen, (fly) => fly.n > 300);
    press("dial", "pointerdown", 95, 40);
    assert.equal(inside.lean, 1);
    press("dial", "pointermove", 50, 40);
    assert.equal(inside.lean, 0);
    press("dial", "pointermove", 20, 40);
    assert.ok(inside.lean < -0.5);
    press("dial", "pointerup");
    assert.equal(inside.lean, 0);
    press("lever", "pointerdown", 20, 200);
    press("lever", "pointerup");
    assert.equal(inside.lever, 0, "the lever stays where it was put");
    press("drop", "pointerdown", 5, 5);
    page.frame(100);
    page.frame(100);
    assert.equal(inside.fly.stage, 2);
  });

  test("another help starts it again, and a wrong one is both", async () => {
    const seen = await open();
    seen.launch.play();
    run(1);
    seen.launch.setAttribute("assist", "power");
    assert.deepEqual([seen.launch.playing, seen.inside.fly.n, seen.told.at(-1)!.assist], [false, 0, "power"]);
    for (const wrong of ["", "all", "toString"]) {
      seen.launch.setAttribute("assist", wrong);
      assert.equal(seen.launch.assist, "both");
    }
    seen.launch.setAttribute("speed", "3");
    seen.launch.setAttribute("camera", "nose");
    assert.deepEqual([seen.launch.speed, seen.launch.camera], [2, "chase"]);
  });
});

describe("a launch that is lost", () => {
  test("without its engines it falls back: it says what went wrong and what to try", async () => {
    const seen = await open({ assist: "none", speed: "1" });
    const { launch, told, part, press } = seen;
    launch.play();
    until_(seen, (fly) => fly.n > 14 * 30);
    press("lever", "pointerdown", 20, 200);
    until_(seen);
    assert.deepEqual([told.at(-1)!.end, told.at(-1)!.score, told.at(-1)!.best], ["fell", 0, null]);
    run(4);
    const text = part("score").textContent;
    for (const words of [WORDS.en["end-fell"], WORDS.en["why-weak"], "Assist: None", "% of the speed of an orbit"]) assert.ok(text.includes(words), `${words} is not in: ${text}`);
    assert.ok(!text.includes(" of 100"));
    run(8);
    assert.equal(run(1), 0);
  });

  test("out of propellant it falls back to Earth, and the page has its keys again", async () => {
    const seen = await open({ assist: "none", speed: "8", slow: "off" });
    const { launch, inside, part, key, numbers } = seen;
    launch.play();
    assert.equal(key("Space").defaultPrevented, true);
    until_(seen, ({ left, stage }) => {
      if (stage === 1 && left[0] <= 0) key("Space");
      return false;
    });
    assert.equal(seen.told.at(-1)!.end, "dry");
    for (const code of ["Space", "ArrowLeft", "KeyW"]) assert.equal(key(code).defaultPrevented, false, `${code} is kept from the page`);
    const { n } = inside.fly;
    run(3);
    assert.equal(part("advice").textContent, WORDS.en["falls-back"]);
    assert.equal(part("score").hidden, true, "the score comes before the fall is over");
    const high = Number.parseFloat(numbers().Height!.replace(",", ""));
    assert.ok(high > 500, `${high}`);
    run(40);
    assert.equal(inside.fly.n, n, "the flight itself has ended");
    assert.equal(part("score").hidden, false);
    assert.equal(numbers().Height, "0 m");
    assert.equal(run(1), 0, "it asks for frames when nothing moves");
    launch.back(30);
    page.frame();
    assert.equal(part("score").hidden, true);
    assert.notEqual(numbers().Height, "0 m", "it cannot go back from there");
  });

  test("a reader who prefers less motion sees how it ended at once", async () => {
    page.media.add("(prefers-reduced-motion: reduce)");
    const seen = await open({ assist: "none", speed: "8", slow: "off" });
    seen.launch.play();
    until_(seen, (fly) => fly.n > 40 * 30);
    seen.key("ArrowRight");
    until_(seen);
    assert.equal(seen.told.at(-1)!.end, "broke");
    assert.equal(seen.part("score").hidden, false);
    assert.ok(seen.part("score").textContent.includes(WORDS.en["why-bent"]));
    assert.ok(run(1) <= 1);
  });
});

describe("going back in a launch", () => {
  test("the same moment comes back exactly, it can be played back, and what is flown on from there is not kept as a best", async () => {
    const seen = await open({ speed: "8", slow: "off" });
    const { launch, inside, part, told } = seen;
    assert.equal(part("times").hidden, true, "there is nothing to go back to yet");
    launch.play();
    until_(seen, (fly) => fly.n >= 200 * 30);
    launch.pause();
    const { n } = inside.fly;
    const there = structuredClone(inside.fly);
    launch.back(100);
    assert.deepEqual([launch.playing, inside.fly.n, inside.fly.stage, part("times").hidden], [false, n - 3_000, 1, false]);
    launch.seek(1e9);
    assert.deepEqual(inside.fly, there, "the same steps give another flight");
    launch.seek(0);
    assert.equal(inside.fly.n, 0);
    launch.watchBack();
    until_(seen, () => !launch.playing);
    assert.deepEqual(inside.fly, there, "it is not the flight that was flown");
    assert.equal(told.at(-1)!.retried, false);
    launch.back(20);
    launch.play();
    until_(seen);
    assert.deepEqual([told.at(-1)!.end, told.at(-1)!.retried], ["orbit", true]);
    run(3);
    assert.ok(part("score").textContent.includes(WORDS.en.retried));
    const { score } = launch;
    launch.watchBack();
    until_(seen);
    assert.equal(launch.score, score, "played back it has another score");
    launch.restart();
    assert.equal(told.at(-1)!.retried, false);
  });

  test("the card with the score is taken off the picture, and stays off", async () => {
    const seen = await open({ assist: "none", speed: "1" });
    const { launch, part, press } = seen;
    launch.play();
    until_(seen, (fly) => fly.n > 14 * 30);
    press("lever", "pointerdown", 20, 200);
    until_(seen);
    run(4);
    assert.equal(part("score").hidden, false);
    assert.equal(part("shut").getAttribute("aria-label"), WORDS.en.shut);
    part("shut").dispatchEvent(new Event("click"));
    run(6);
    assert.equal(part("score").hidden, true);
  });

  test("the gauge shows how full the stage that burns still is", async () => {
    const seen = await open({ speed: "8", slow: "off" });
    assert.ok(seen.part("fuel").textContent.startsWith("Fuel\n100%"));
    seen.launch.play();
    until_(seen, (fly) => fly.left[0] < 0.2 * 395_700);
    assert.match(seen.part("fuel").textContent, /^Fuel\n(19|20)%/);
    until_(seen, (fly) => fly.stage === 2);
    assert.match(seen.part("fuel").textContent, /^Fuel\n(99|100)%/);
  });
});

describe("the page around it", () => {
  test("it stops in a hidden tab and out of sight, and waits there", async () => {
    const seen = await open();
    seen.launch.play();
    run(0.5);
    page.tab("hidden");
    assert.equal(seen.launch.playing, false);
    page.frame();
    assert.equal(run(0.5), 0);
    page.tab("visible");
    assert.equal(seen.launch.playing, false, "it goes on by itself");
    seen.launch.play();
    page.sight(false);
    assert.equal(seen.launch.playing, false);
    seen.launch.play();
    assert.equal(seen.launch.playing, false, "it starts out of sight");
  });

  test("it says so where the flight does not come", async () => {
    vi.spyOn(catalogue, "loadFlightPath").mockRejectedValue(new Error("no file"));
    const launch = document.createElement("uchusen-launch") as unknown as PageNode;
    page.body.append(launch);
    page.sight(true);
    await until(() => launch.shadowRoot!.all("said")[0]!.textContent === WORDS.en.failed, "the words of a failure");
  });

  test("in 3D it is flown in the flight view, which can be turned and put back", async () => {
    page.webgl = true;
    const seen = await open();
    const { launch, part, inside } = seen;
    await until(() => {
      page.frame();
      return launch.cost.calls > 0 || part("view").children.length > 0;
    }, "the 3D view");
    assert.equal(part("stage").classList.contains("flat"), false);
    launch.play();
    until_(seen, (fly) => fly.stage === 2 && fly.power > 0.5);
    assert.equal(part("centre").hidden, true);
    Object.assign(inside.reader, { turn: 1 });
    page.frame(100);
    assert.equal(part("centre").hidden, false);
    part("centre").dispatchEvent(new Event("click"));
    page.frame(100);
    assert.equal(part("centre").hidden, true);
    launch.setAttribute("camera", "ground");
    until_(seen);
    assert.equal(seen.told.at(-1)!.end, "orbit");
  });
});
