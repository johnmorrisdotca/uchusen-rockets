// <uchusen-land> on a page: from the start to the score, its keys, stick and lever, its help, its words, when it asks for frames, and the two pictures it is flown on, with WebGL and without.
import { strict as assert } from "node:assert";
import { afterEach, beforeEach, describe, test, vi } from "vitest";
import { DECKS, FEET } from "../src/data/decks.ts";
import { loadFlightPath } from "../src/flightpath/catalogue.ts";
import type { Wreck } from "../src/land/crash.ts";
import type { LandState, UchusenLand } from "../src/land/element.ts";
import { type Fly, needed } from "../src/land/fly.ts";
import type { Sides } from "../src/land/judge.ts";
import { type Deck, landingOf, shipsOf } from "../src/land/landings.ts";
import { type Field, tiltOf } from "../src/land/places.ts";
import { loadWay } from "../src/land/way.ts";
import { paceText, WORDS } from "../src/land/words.ts";
import type { Vec3 } from "../src/physics/vector.ts";
import { type PageCanvas, type PageNode, page, Reflections, Renderer, renderers, until } from "./stage.ts";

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
const { UchusenLand: Element, setReplayAssets } = await import("../src/land/index.ts");
setReplayAssets("https://assets.test/");

/** What the tests read of the flight itself. */
interface Inside {
  fly: Fly | null;
  field: Field | null;
  lands: readonly [number, number];
  sides: Sides;
  lever: number;
}
interface Seen {
  land: UchusenLand;
  inside: Inside;
  told: LandState[];
  part: (...names: string[]) => PageNode;
  key: (code: string, type?: "keydown" | "keyup", held?: object) => Event;
  press: (part: string, type: string, x?: number, y?: number) => void;
  numbers: () => Record<string, string>;
}

/** Puts the element on the page, in sight, and waits until it is ready to fly. */
async function open(attributes: Record<string, string> = {}, size: readonly [number, number] = [1000, 560]): Promise<Seen> {
  const land = document.createElement("uchusen-land") as UchusenLand;
  const node = land as unknown as PageNode;
  const told: LandState[] = [];
  land.addEventListener("uchusen-land", (event) => told.push((event as CustomEvent<LandState>).detail));
  for (const [name, value] of Object.entries(attributes)) land.setAttribute(name, value);
  page.body.append(node);
  const root = node.shadowRoot!;
  const part = (...names: string[]) => root.all(...names)[0]!;
  Object.assign(part("stage"), { clientWidth: size[0], clientHeight: size[1] });
  Object.assign(part("stick"), { clientWidth: 100, clientHeight: 100 });
  Object.assign(part("lever"), { clientWidth: 50, clientHeight: 200 });
  page.sight(true);
  await until(() => {
    page.frame();
    return land.frames > 0;
  }, "the first picture");
  return {
    land,
    inside: land as unknown as Inside,
    told,
    part,
    key: (code, type = "keydown", held = {}) => {
      const event = Object.assign(new Event(type, { cancelable: true }), { key: code.replace("Key", "").toLowerCase(), code, ...(code.startsWith("Arrow") ? { key: code } : {}), ...held });
      page.focus?.dispatchEvent(event);
      return event;
    },
    press: (name, type, x = 0, y = 0) => {
      const on = part(name);
      if (type === "pointerup") on.letGo();
      on.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { pointerId: 3, clientX: x, clientY: y }));
    },
    numbers: () => {
      const all = part("read").children;
      return Object.fromEntries(all.flatMap((one, i) => (one.tagName === "dt" ? [[one.textContent, all[i + 1]!.textContent]] : [])));
    },
  };
}
/** Runs the screen for so many seconds, and says how many frames were asked for. */
const run = (seconds: number, gap = 1000 / 60, each: () => void = () => undefined): number => {
  let asked = 0;
  for (let ms = 0; ms < seconds * 1000; ms += gap) {
    each();
    asked += page.frame(gap);
  }
  return asked;
};
const stop = (seen: Seen) => () => seen.land.score !== null;
/** Flies until the landing is over. */
const finish = (seen: Seen, each: () => void = () => undefined, gap = 1000 / 60): void => {
  for (let i = 0; i < 6_000 && !stop(seen)(); i++) {
    each();
    page.frame(gap);
  }
  assert.notEqual(seen.land.score, null, "it never came down");
};
/** Holds the arrow keys that bring the marker to the deck, or as near to the middle as is asked. */
const steer = ({ inside, key }: Seen, dead = 6) => (): void => {
  const { right, away } = inside.sides;
  const [east, south] = inside.lands;
  const off = [east * right[0] + south * right[1], east * away[0] + south * away[1]] as const;
  for (const [i, [less, more]] of [["ArrowLeft", "ArrowRight"], ["ArrowDown", "ArrowUp"]].entries()) {
    key(more!, off[i]! < -dead ? "keydown" : "keyup");
    key(less!, off[i]! > dead ? "keydown" : "keyup");
  }
};
/** Lets the craft fall on the middle of the deck from 60 m up, far too fast. */
const tooFast = ({ land, inside }: Seen): void => {
  land.play();
  const { log } = inside as Inside & { log: { flies: Fly[] } };
  inside.fly = { ...inside.fly!, position: [1, 60, 1], velocity: [0, -40, 0], lean: [0, 0] };
  log.flies[0] = inside.fly;
  for (let i = 0; i < 200 && land.score === null; i++) page.frame(1000 / 60);
  assert.equal(inside.fly!.touch!.on, "deck");
};
const near = (a: number, b: number, off: number, what = "") => assert.ok(Math.abs(a - b) <= off, `${what} ${a} is not within ${off} of ${b}`);

beforeEach(() => {
  vi.stubGlobal("localStorage", undefined);
  Object.assign(page, { webgl: false, files: true, pictures: "come", focus: null });
  page.media.clear();
  page.tab("visible");
});
afterEach(() => {
  page.body.replaceChildren();
  vi.unstubAllGlobals();
  assert.equal(page.observers.size, 0, "it still watches the page after it has left");
  assert.equal(page.waiting.size, 0, "it still asks for frames after it has left");
});

describe("a landing on the page", () => {
  test("waits at the start, 40 seconds before the real landing, and draws nothing until it is started", async () => {
    const seen = await open();
    const { land, told, part, numbers } = seen;
    assert.deepEqual([land.landing, land.assist, land.language, land.playing, land.score], ["falcon-9", "both", "en", false, null]);
    assert.deepEqual(told.at(-1), { landing: "falcon-9", ship: "ocisly", assist: "both", phase: "ready", score: null, best: null, retried: false, touch: null, loss: null });
    assert.equal(part("said").textContent, WORDS.en.ready);
    assert.equal(part("advice").textContent, "");
    assert.equal(part("hint").hidden, false);
    const said = numbers();
    assert.deepEqual(Object.keys(said), ["Height", "Falling at", "Sideways", "Tilt", "Propellant"]);
    assert.match(said.Height!, /^5,\d{3} m$/);
    assert.equal(said.Propellant, "8,400 kg");
    assert.equal(run(1), 0, "it asks for frames before the start");
    assert.equal(part("stage").getAttribute("aria-label"), WORDS.en.game);
    assert.equal(part("stage").getAttribute("role"), "application");
  });

  test("steered with the keys it lands on the deck, says the score and how each thing counted, and then rests", async () => {
    const seen = await open();
    const { land, told, part, key } = seen;
    land.play();
    assert.equal(page.focus, part("stage"), "the keys go to the picture");
    assert.equal(told.at(-1)!.phase, "flying");
    finish(seen, steer(seen));
    const { touch } = seen.inside.fly!;
    assert.equal(touch!.on, "deck", JSON.stringify(touch));
    assert.ok(land.score! >= 75, `${land.score}`);
    assert.deepEqual(told.at(-1), { landing: "falcon-9", ship: "ocisly", assist: "both", phase: "over", score: land.score, best: land.score, retried: false, touch: seen.inside.fly!.touch, loss: null });
    assert.equal(land.playing, false);
    assert.equal(part("score").hidden, true, "the score comes when the smoke has begun to clear");
    run(2);
    const text = part("score").textContent;
    for (const words of [WORDS.en.landed, `${land.score} of 100`, "Assist: Both. Your best with this assist", "Speed at touchdown", "Distance from the centre", "Propellant left", "/ 40", "/ 25", "/ 20", "/ 15", WORDS.en.unknown, "about 27 s"]) assert.ok(text.includes(words), `${words} is not in: ${text}`);
    assert.ok(!text.includes(WORDS.en.real), "there is no column for a real landing that has no figures");
    assert.equal(part("stick").hidden && part("lever").hidden, true);
    run(6);
    assert.equal(run(2), 0, "it goes on asking for frames after the end");
    // the same key starts it again, from the start
    key("KeyP");
    assert.equal(land.playing, true);
    assert.equal(land.score, null);
    assert.equal(part("score").hidden, true);
    assert.equal(seen.inside.fly!.n, 0);
  });

  test("left alone it misses, scores nothing, and a better score is kept", async () => {
    const seen = await open();
    const { land, told, part } = seen;
    land.play();
    finish(seen);
    assert.equal(seen.inside.fly!.touch!.on, "sea");
    assert.equal(land.score, 0);
    run(3);
    const text = part("score").textContent;
    assert.ok(text.includes(WORDS.en.missed) && text.includes(WORDS.en.nothing) && !text.includes(" / 40"), text);
    const best = told.at(-1)!.best!;
    assert.ok(best >= 75, "the best of this page's earlier landing stays");
    assert.ok(part("score").textContent.includes(`Best with this assist: ${best}`));
  });

  test("nothing is said of a best score until there is one", async () => {
    const seen = await open();
    seen.land.setAttribute("assist", "upright");
    seen.land.play();
    finish(seen);
    run(3);
    assert.equal(seen.land.score, 0);
    assert.ok(seen.part("score").textContent.includes("Assist: Upright"));
    assert.ok(!/best/i.test(seen.part("score").textContent));
  });

  test("the same keys give the same landing on a slow screen and on a fast one", async () => {
    const flown: Fly[] = [];
    for (const gap of [1000 / 60, 1000 / 144, 1000 / 24, 1000 / 11]) {
      const seen = await open();
      seen.land.play();
      seen.key("ArrowRight");
      finish(seen, undefined, gap);
      flown.push(seen.inside.fly!);
      page.body.replaceChildren();
    }
    for (const one of flown) assert.deepEqual(one, flown[0]);
  });

  test("a screen that stood still for a while does not make it jump", async () => {
    const seen = await open();
    seen.land.play();
    run(1);
    const { n } = seen.inside.fly!;
    page.frame(5_000);
    assert.ok(seen.inside.fly!.n - n <= 7, `${seen.inside.fly!.n - n} steps`);
  });

  test("a fast screen gets every second picture, and the flight is as fast as a clock", async () => {
    const seen = await open();
    seen.land.play();
    const { frames } = seen.land;
    run(2, 1000 / 144);
    near(seen.land.frames - frames, 144, 2, "pictures in 2 s");
    near(seen.inside.fly!.n, 120, 4);
  });
});

describe("the ship", () => {
  test("another ship starts it again from the start, over that ship's own deck, and a wrong one is the first", async () => {
    const seen = await open();
    const { land, inside, told } = seen;
    const deck = () => (inside.field!.landing.stands as Deck).clear[0]![0];
    assert.deepEqual([land.ship, deck()], ["ocisly", DECKS.ocisly.clear[0]![0]]);
    land.play();
    run(2);
    land.setAttribute("ship", "asog");
    await until(() => told.at(-1)!.ship === "asog" && told.at(-1)!.phase === "ready", "the other ship");
    assert.deepEqual([land.ship, land.playing, inside.fly!.n, deck()], ["asog", false, 0, DECKS.asog.clear[0]![0]]);
    for (const name of ["nonsense", "", "jacklyn", "tianju", "toString"]) {
      land.setAttribute("ship", name);
      assert.equal(land.ship, "ocisly", name);
    }
    await until(() => inside.field !== null, "the first ship");
    assert.equal(deck(), DECKS.ocisly.clear[0]![0]);
    land.setAttribute("landing", "super-heavy");
    land.setAttribute("ship", "asog");
    await until(() => inside.field !== null, "the tower");
    assert.deepEqual([land.ship, told.at(-1)!.ship, inside.field!.landing.stands.kind], [null, null, "tower"]);
    land.setAttribute("ship", "jrti");
    assert.ok(inside.field, "at a tower the ship changes nothing");
  });
});

describe("the controls", () => {
  test("the arrow keys push the craft to the reader's own left and right, away and near", async () => {
    for (const [code, side, way] of [["ArrowLeft", "right", -1], ["ArrowRight", "right", 1], ["ArrowUp", "away", 1], ["ArrowDown", "away", -1]] as const) {
      const seen = await open({ assist: "none" });
      const sideways = () => {
        const [east, , south] = seen.inside.fly!.velocity;
        const to = seen.inside.sides[side];
        return east * to[0] + south * to[1];
      };
      seen.land.play();
      run(3);
      const free = sideways();
      seen.land.restart();
      assert.equal(seen.key(code).defaultPrevented, true, "the page must not scroll");
      run(3);
      assert.ok((sideways() - free) * way > 1, `${code}: ${sideways() - free}`);
      page.body.replaceChildren();
    }
  });

  test("W and S move the lever, and it stays where it is left", async () => {
    const seen = await open({ assist: "upright" });
    const { land, inside, key, part } = seen;
    land.play();
    assert.equal(inside.lever, 0);
    key("KeyW");
    run(0.5);
    near(inside.lever, 0.5, 0.04);
    key("KeyW", "keyup");
    run(0.5);
    near(inside.lever, 0.5, 0.04);
    assert.ok(inside.fly!.power > 0.4, "the engine burns");
    near(Number.parseFloat(part("hold").style.bottom!), 50, 4);
    assert.match(part("lever").firstElementChild!.textContent, /^Power \d\d%$/);
    key("KeyS");
    run(1);
    assert.equal(inside.lever, 0);
    run(1.6);
    assert.equal(inside.fly!.power, 0);
    assert.equal(part("lever").firstElementChild!.textContent, "Power Off");
  });

  test("the stick and the lever do the same for a thumb, and lifting the thumb lets only the stick go", async () => {
    const seen = await open({ assist: "none" });
    const { land, inside, press, part } = seen;
    land.play();
    press("stick", "pointermove", 100, 50);
    run(0.2);
    assert.deepEqual(inside.fly!.swing, [0, 0], "a pointer that is not down moves nothing");
    press("stick", "pointerdown", 100, 50);
    assert.equal(part("knob").style.transform === undefined, false);
    run(0.3);
    assert.equal(part("knob").style.transform, "translate(38.0px, 0.0px)", "at the edge and no further");
    assert.ok(Math.hypot(...inside.fly!.swing) > 0.05);
    press("stick", "pointermove", 50, 40);
    run(0.1);
    assert.match(part("knob").style.transform!, /^translate\(0\.0px, -\d+\.\dpx\)$/, "up is away");
    press("stick", "pointerup");
    run(0.1);
    assert.equal(part("knob").style.transform, "translate(0.0px, 0.0px)");
    press("lever", "pointerdown", 25, 0);
    assert.equal(inside.lever, 1);
    press("lever", "pointermove", 25, 100);
    near(inside.lever, 0.5, 0.01);
    press("lever", "pointerup");
    run(0.1);
    near(inside.lever, 0.5, 0.01);
    press("lever", "pointerdown", 25, 200);
    assert.equal(inside.lever, 0, "its lower end is off");
  });

  test("P pauses and goes on, R starts again, and a key held down does each once", async () => {
    const seen = await open();
    const { land, inside, key, part, told } = seen;
    land.play();
    run(1);
    key("KeyP");
    assert.equal(told.at(-1)!.phase, "paused");
    page.frame();
    assert.equal(part("said").textContent, WORDS.en.paused);
    const { n } = inside.fly!;
    assert.equal(run(1), 0, "it asks for frames while it is paused");
    key("KeyP", "keydown", { repeat: true });
    assert.equal(land.playing, false);
    key("KeyP");
    run(0.5);
    assert.ok(inside.fly!.n > n);
    key("KeyR");
    assert.equal(inside.fly!.n, 0);
    assert.equal(land.playing, true, "it flies at once");
    for (const [code, held] of [["KeyR", { metaKey: true }], ["KeyP", { ctrlKey: true }], ["KeyX", {}], ["Tab", {}]] as const) assert.equal(key(code, "keydown", held).defaultPrevented, false, `${code} is the browser's`);
    assert.equal(land.playing, true);
  });

  test("keys are let go when the picture loses the focus", async () => {
    const seen = await open({ assist: "upright" });
    seen.land.play();
    seen.key("KeyW");
    run(0.2);
    seen.part("stage").dispatchEvent(new Event("blur"));
    const { lever } = seen.inside;
    run(0.3);
    assert.equal(seen.inside.lever, lever);
  });
});

describe("the help", () => {
  test("another help starts again from the start, and the score says which it was", async () => {
    const seen = await open();
    const { land, inside, told } = seen;
    land.play();
    run(2);
    land.setAttribute("assist", "none");
    assert.equal(inside.fly!.n, 0);
    assert.equal(land.playing, false);
    assert.deepEqual([told.at(-1)!.assist, told.at(-1)!.phase], ["none", "ready"]);
    const tilt = tiltOf(inside.field!, inside.fly!);
    land.play();
    run(5);
    near(tiltOf(inside.field!, inside.fly!), tilt, 0.5, "nobody brings it upright");
    assert.equal(inside.fly!.power, 0);
    // the last three are names that every object has
    for (const name of ["nonsense", "", "BOTH", "toString", "constructor", "__proto__"]) {
      land.setAttribute("assist", name);
      assert.equal(land.assist, "both", name);
    }
  });

  test("it is said when the engine must come on, and when it is too late", async () => {
    const seen = await open({ assist: "upright" });
    const { land, part } = seen;
    const said = new Set<string>();
    land.play();
    finish(seen, () => {
      said.add(part("advice").textContent.split(":")[0]!);
      if (part("advice").textContent.startsWith("Engine")) assert.ok(part("advice").classList.contains("urgent"));
    });
    for (const words of ["Too far left", "Engine on now", "Too fast"]) assert.ok([...said].some((one) => one.startsWith(words)), `${words} was never said: ${[...said]}`);
  });

  test("with the lever at the mark the reader stops it by hand", async () => {
    const seen = await open({ assist: "upright" });
    const { land, inside, part, key } = seen;
    const move = steer(seen);
    const field = (land as unknown as { field: Parameters<typeof needed>[0] }).field;
    let lit = false;
    land.play();
    finish(seen, () => {
      move();
      lit ||= needed(field, inside.fly!) > 0.8;
      // by eye: the lever's hold against the mark beside it
      const [hold, mark] = [part("hold"), part("need")].map((one) => Number.parseFloat(one.style.bottom!)) as [number, number];
      key("KeyW", lit && hold < mark - 1 ? "keydown" : "keyup");
      key("KeyS", !lit || hold > mark + 1 ? "keydown" : "keyup");
    });
    const { touch } = inside.fly!;
    assert.equal(touch!.on, "deck");
    assert.ok(touch!.speed < 6, JSON.stringify(touch));
    assert.ok(land.score! > 60, `${land.score}`);
  });
});

describe("a page that is not looked at", () => {
  test("a hidden tab pauses it, and so does leaving the screen", async () => {
    const seen = await open();
    const { land } = seen;
    land.play();
    run(1);
    page.tab("hidden");
    assert.equal(land.playing, false);
    const { frames } = land;
    // the one that was asked for before
    page.frame();
    assert.equal(run(1), 0);
    assert.equal(land.frames, frames);
    land.play();
    assert.equal(land.playing, false, "it does not start where nobody sees it");
    page.tab("visible");
    run(0.1);
    assert.equal(land.playing, false, "it waits for the reader");
    land.play();
    run(0.5);
    page.sight(false);
    assert.equal(land.playing, false);
    page.frame();
    assert.equal(run(1), 0);
  });

  test("it is taken off the page and put back", async () => {
    const seen = await open();
    seen.land.play();
    run(0.5);
    const node = seen.land as unknown as PageNode;
    node.remove();
    assert.equal(page.waiting.size, 0);
    assert.equal(seen.land.playing, false);
    page.body.append(node);
    page.sight(true);
    const { frames } = seen.land;
    await until(() => {
      page.frame();
      return seen.land.frames > frames && node.shadowRoot!.all("plain").length > 0;
    }, "the picture again");
    assert.equal(node.shadowRoot!.all("plain").length, 1);
  });
});

describe("another landing", () => {
  test("starts from its own start, says its own words, and is caught with the same keys", async () => {
    for (const webgl of [false, true]) {
      page.webgl = webgl;
      const seen = await open();
      const { land, told, part, numbers } = seen;
      land.setAttribute("landing", "super-heavy");
      await until(() => {
        page.frame();
        return told.at(-1)?.landing === "super-heavy" && told.at(-1)?.phase === "ready" && "To the arms" in numbers() && seen.inside.fly !== null;
      }, "the other landing");
      page.frame();
      assert.match(numbers()["To the arms"]!, /^6,\d{3} m$/);
      assert.equal(numbers().Propellant, "65,000 kg");
      assert.equal(part("deck").lastElementChild!.textContent, "Arms");
      land.play();
      const move = steer(seen, 1.5);
      finish(seen, move);
      const { touch } = seen.inside.fly!;
      assert.equal(touch!.on, "arms", JSON.stringify(touch));
      assert.ok(land.score! >= 70, `${land.score}: ${JSON.stringify(touch)}`);
      run(3);
      const text = part("score").textContent;
      for (const words of ["Caught", `${land.score} of 100`, "Speed at the catch", "Pins from the arms' middle", "/ 25", WORDS.en["unknown-tower"], "about 26 s"]) assert.ok(text.includes(words), `${words} is not in: ${text}`);
      assert.deepEqual([told.at(-1)!.landing, told.at(-1)!.best! >= land.score!], ["super-heavy", true]);
      land.setAttribute("landing", "no-such-landing");
      await until(() => told.at(-1)?.landing === "falcon-9" && told.at(-1)?.phase === "ready", "the first landing again");
      assert.ok("Height" in numbers());
      page.body.replaceChildren();
    }
  }, 30_000);
});

describe("a landing of the page's own", () => {
  test("is flown from the path that comes with it, tells what was measured, keeps its own best, and leaves again", async () => {
    const seen = await open({ ship: "jrti" });
    const { land, told, part, numbers } = seen;
    const real = landingOf("falcon-9", "jrti-2015");
    const landing = { ...real, id: "from-the-page", start: real.start - 2_000, real: { distance: { value: 1.3, source: "wikipedia-falcon-9" } }, burn: 0 } as const;
    const load = vi.fn(() => loadWay(landing, "jrti-2015"));
    land.given = { landing, load };
    await until(() => {
      page.frame();
      return told.at(-1)?.landing === landing.id && told.at(-1)?.phase === "ready";
    }, "the page's landing");
    page.frame();
    assert.equal(load.mock.calls.length, 1);
    assert.deepEqual([land.ship, numbers().Propellant, told.at(-1)!.touch], [null, "6,400 kg", null]);
    land.play();
    finish(seen, steer(seen));
    const { touch } = seen.inside.fly!;
    assert.deepEqual([told.at(-1)!.touch, told.at(-1)!.loss, told.at(-1)!.best], [touch, null, land.score]);
    run(3);
    const text = part("score").textContent;
    for (const words of ["Real landing", "1.3 m"]) assert.ok(text.includes(words), text);
    assert.ok(!text.includes("engine burned"), text);
    land.given = null;
    await until(() => told.at(-1)?.landing === "falcon-9" && told.at(-1)?.phase === "ready", "the element's own landing again");
    assert.deepEqual([land.ship, told.at(-1)!.best], ["jrti", null]);
  }, 30_000);
});

describe("a ship that has to flip", () => {
  /** Opens it, and flies it to so many metres over the arms. */
  const falling = async (assist: string, metres: number): Promise<Seen> => {
    const seen = await open({ landing: "starship", assist });
    seen.land.play();
    for (let i = 0; i < 3_000 && !(Number(seen.numbers()["To the arms"]!.replace(/[^\d.]/g, "")) < metres); i++) page.frame();
    return seen;
  };

  test("F starts the flip, or the button on the picture does, and only once it is flown", async () => {
    for (const way of ["key", "button"] as const) {
      const seen = await falling("upright", 900);
      const { inside, part, key, press, numbers } = seen;
      assert.equal(part("flip").hidden, false);
      assert.equal(part("flip").firstElementChild!.textContent, "Flip");
      assert.ok(part("stage").getAttribute("aria-label")!.endsWith(WORDS.en["game-flip"]));
      assert.ok(part("hint").textContent.endsWith("F: flip"));
      assert.deepEqual([part("advice").textContent, part("advice").classList.contains("urgent"), part("flip").classList.contains("now"), part("need").hidden], ["Flip now", true, true, true]);
      assert.match(numbers().Tilt!, /^(8\d|90|9\d)°$/);
      assert.equal(inside.fly!.flips, false);
      key("KeyP");
      if (way === "key") key("KeyF");
      else press("flip", "pointerdown");
      run(0.5);
      assert.equal(inside.fly!.flips, false, "not in a pause");
      key("KeyP");
      if (way === "key") key("KeyF");
      else press("flip", "pointerdown");
      run(0.2);
      assert.equal(inside.fly!.flips, true, way);
      assert.deepEqual([part("flip").classList.contains("done"), part("need").hidden], [true, false]);
      run(8);
      assert.equal(inside.fly!.lie, 0);
      assert.ok(parseFloat(numbers().Tilt!) < 20, numbers().Tilt);
      seen.land.restart();
      run(0.2);
      assert.deepEqual([inside.fly!.flips, part("flip").classList.contains("done")], [false, false]);
      page.body.replaceChildren();
    }
  });

  test("with the whole help it is only steered, stands up by itself and is caught, on both pictures", async () => {
    for (const webgl of [false, true]) {
      page.webgl = webgl;
      const seen = await open({ landing: "starship" });
      seen.land.play();
      finish(seen, steer(seen, 1.5));
      assert.equal(seen.inside.fly!.touch!.on, "arms", JSON.stringify(seen.inside.fly!.touch));
      assert.ok(seen.land.score! >= 80, `${seen.land.score}`);
      run(9);
      if (webgl) assert.deepEqual([...new Set(renderers.at(-1)!.wrong)], [], "numbers that are none");
      assert.ok(seen.part("score").textContent.includes("Caught"));
      assert.equal(seen.part("flip").hidden, true);
      page.body.replaceChildren();
    }
  }, 60_000);

  test("no other landing has the button, and F does nothing there", async () => {
    const { land, part, key } = await open();
    assert.equal(part("flip").hidden, true);
    assert.equal(part("stage").getAttribute("aria-label"), WORDS.en.game);
    land.play();
    assert.equal(key("KeyF").defaultPrevented, false);
  });
});

describe("the words", () => {
  test("are Japanese where the page is, and change with it", async () => {
    const seen = await open({ lang: "ja" });
    const { land, part, numbers } = seen;
    assert.deepEqual(Object.keys(numbers()), [WORDS.ja.height, WORDS.ja.down, WORDS.ja.aside, WORDS.ja.tilt, WORDS.ja.left]);
    assert.equal(part("said").textContent, WORDS.ja.ready);
    land.play();
    finish(seen, steer(seen));
    run(2);
    for (const words of ["着陸成功", `100点中${land.score}点`, "補助：両方", WORDS.ja["row-speed"], "約27秒"]) assert.ok(part("score").textContent.includes(words), words);
    land.setAttribute("lang", "en");
    assert.ok(part("score").textContent.includes(`${land.score} of 100`));
  });

  test("a landing that does not come is told", async () => {
    vi.mocked(loadFlightPath).mockRejectedValueOnce(new Error("offline"));
    const land = document.createElement("uchusen-land") as UchusenLand;
    page.body.append(land as unknown as PageNode);
    page.sight(true);
    const root = (land as unknown as PageNode).shadowRoot!;
    Object.assign(root.all("stage")[0]!, { clientWidth: 800, clientHeight: 450 });
    const said = root.all("said")[0]!;
    assert.equal(said.textContent, WORDS.en.loading);
    await until(() => said.textContent === WORDS.en.failed, "the news");
    land.play();
    assert.equal(land.playing, false);
    land.setAttribute("landing", "falcon-9");
    await until(() => {
      page.frame();
      return land.frames > 0;
    }, "the landing on the second try");
  });
});

describe("the pictures", () => {
  test("without WebGL it is flown on two flat ones, with the craft, the deck and the marker", async () => {
    const seen = await open();
    const { land, part } = seen;
    const picture = part("stage").children[0]!;
    assert.equal(picture.getAttribute("class"), "plain");
    const words = picture.children.filter((one) => one.tagName === "text").map((one) => one.textContent);
    assert.deepEqual(words, [WORDS.en.side, WORDS.en.above]);
    assert.ok(part("deck").hidden && part("lands").hidden, "the marks of the 3D picture are not over it");
    const spot = picture.children.filter((one) => one.tagName === "circle").at(-1)!;
    const place = () => [Number(spot.getAttribute("cx")) - 150, 48 - Number(spot.getAttribute("cy"))] as const;
    const off = () => Math.hypot(...place());
    // right is right and away is up
    const { fly, sides } = seen.inside;
    const [east, , south] = fly!.position;
    for (const [i, way] of [sides.right, sides.away].entries()) {
      const metres = east * way[0] + south * way[1];
      assert.ok(Math.abs(metres) < 30 || Math.sign(place()[i]!) === Math.sign(metres), `${metres} m is drawn at ${place()[i]}`);
    }
    const from = off();
    assert.ok(from > 20 && from < 48, `${from}`);
    land.play();
    finish(seen, steer(seen));
    page.frame();
    assert.ok(off() < 8, `it ends on the deck, not ${off()} from it`);
    for (const one of picture.children) for (const value of one.attributes.values()) assert.ok(!/NaN|Infinity/.test(value), value);
    assert.deepEqual(land.cost, { calls: 0, triangles: 0, geometries: 0, textures: 0 });
  });

  test("in 3D the craft, the marks and the smoke are where the flight is, to the end", async () => {
    page.webgl = true;
    const seen = await open();
    const { land, part } = seen;
    const renderer = renderers.at(-1)!;
    assert.equal(part("stage").children[0], renderer.domElement as unknown as PageNode);
    assert.deepEqual(renderer.sizes.at(-1), [1000, 560]);
    const place = (name: string) => /translate\(([\d.-]+)px, ([\d.-]+)px\)/.exec(part(name).style.transform!)!.slice(1).map(Number) as [number, number];
    page.frame();
    const [deck, lands] = [place("deck"), place("lands")];
    assert.ok(Math.hypot(deck[0] - lands[0], deck[1] - lands[1]) > 20, "the marker starts away from the deck");
    assert.equal(part("lands").classList.contains("good"), false);
    land.play();
    finish(seen, steer(seen));
    assert.equal(part("lands").classList.contains("good"), true);
    assert.ok(land.cost.calls > 3 && land.cost.calls < 120, `${land.cost.calls} draw calls`);
    const smoke = () => (land as unknown as { view: { cloud: { mesh: { visible: boolean } } } }).view.cloud.mesh.visible;
    run(1);
    assert.equal(smoke(), true);
    const memory = land.cost;
    run(7);
    assert.equal(run(1), 0, "it rests");
    assert.deepEqual([...new Set(renderer.wrong)], [], "numbers that are none");
    // again and again it takes no more of the graphics card
    for (let i = 0; i < 2; i++) {
      land.restart();
      finish(seen, steer(seen));
      run(8);
    }
    assert.ok(land.cost.geometries <= memory.geometries + 1 && land.cost.textures <= memory.textures + 1, JSON.stringify([memory, land.cost]));
    page.body.replaceChildren();
    assert.equal(renderer.gone && renderer.lost, true, "the graphics card has it all back");
    assert.deepEqual([renderer.held.shapes.size, renderer.held.materials.size, renderer.held.textures.size], [0, 0, 0]);
  }, 60_000);

  test("a craft that is lost breaks and burns on the picture, is whole again at the start, and 20 of them take no more of the graphics card than one", async () => {
    page.webgl = true;
    const seen = await open();
    const { land } = seen;
    const renderer = renderers.at(-1)!;
    const { parts } = (land as unknown as { view: { parts: { booster: { group: { visible: boolean } } } } }).view;
    const remains = () => (land as unknown as { view: { remains: { group: { visible: boolean } } | null } }).view.remains;
    await until(() => page.frame() + Number(Boolean(remains())) && remains(), "the shapes of a wreck");
    let [most, held] = [0, [0, 0, 0]];
    for (let i = 0; i < 20; i++) {
      land.restart();
      run(0.1);
      assert.deepEqual([parts.booster.group.visible, remains()!.group.visible], [true, false], "it is whole at the start");
      tooFast(seen);
      run(3, 1000 / 20);
      assert.deepEqual([parts.booster.group.visible, remains()!.group.visible], [false, true], "in pieces");
      assert.ok(seen.part("stick").hidden && seen.part("lever").hidden, "nothing is left to steer");
      most = Math.max(most, land.cost.calls);
      const now = [renderer.held.shapes.size, renderer.held.materials.size, renderer.held.textures.size];
      if (i) assert.deepEqual(now, held, `crash ${i + 1}`);
      held = now;
    }
    assert.ok(most < 120, `${most} draw calls`);
    assert.deepEqual([...new Set(renderer.wrong)], [], "numbers that are none");
    run(20);
    assert.equal(run(1), 0, "it rests");
    page.body.replaceChildren();
    assert.deepEqual([renderer.held.shapes.size, renderer.held.materials.size, renderer.held.textures.size], [0, 0, 0]);
  }, 60_000);

  test("without WebGL the flat picture has the fire, the smoke and the pieces", async () => {
    const seen = await open();
    const { land, part } = seen;
    tooFast(seen);
    run(2);
    const [smoke, fire] = part("stage").children[0]!.children.filter((one) => one.tagName === "circle");
    for (const one of [smoke!, fire!]) assert.ok(Number(one.getAttribute("r")) > 2 && Number(one.getAttribute("cy")) < 92, one.getAttribute("r")!);
    const ship = part("stage").children[0]!.children.find((one) => one.getAttribute("stroke") === "#ffb347")!;
    assert.equal(ship.getAttribute("d")!.split("M").length - 1, 3, "three pieces");
    land.restart();
    run(0.1);
    assert.deepEqual([smoke!.getAttribute("r"), ship.getAttribute("d")!.split("M").length - 1], ["0.0", 1]);
  });

  test("when the browser takes WebGL away it opens another picture, and the flat ones after the third time", async () => {
    page.webgl = true;
    const seen = await open();
    seen.land.play();
    for (let i = 0; i < 3; i++) {
      const canvas = seen.part("stage").children[0]!;
      (canvas as PageCanvas).dispatchEvent(new Event("webglcontextlost"));
      await until(() => seen.part("stage").children[0] !== canvas && (seen.part("stage").children[0]!.tagName === "canvas" || seen.part("plain")), `picture ${i + 2}`);
    }
    assert.ok(seen.part("plain"), "the flat ones");
    finish(seen, steer(seen));
    assert.equal(seen.inside.fly!.touch!.on, "deck");
  }, 60_000);

  test("a craft that comes down far from the place to land stays in the picture", async () => {
    page.webgl = true;
    const seen = await open();
    const { land, inside } = seen;
    land.play();
    inside.fly = { ...inside.fly!, position: [600, 40, 300], velocity: [0, -20, 0], lean: [0, 0] };
    const { marks } = (land as unknown as { view: { marks: { craft: string; x: number; y: number }[] } }).view;
    for (let i = 0; i < 100 && land.score === null; i++) {
      page.frame();
      const { x, y } = marks.find((one) => one.craft === "booster")!;
      assert.ok(x > 0.1 && x < 0.9 && y > 0.05 && y < 0.95, `${x}, ${y}`);
    }
    assert.equal(inside.fly!.touch!.on, "sea");
  }, 60_000);

  test("beside each ship it is seen, and its height is told from that ship's own deck", async () => {
    page.webgl = true;
    for (const ship of shipsOf("falcon-9")) {
      const { land, inside, numbers } = await open({ ship });
      land.play();
      inside.fly = { ...inside.fly!, position: [60, 40, 60], velocity: [0, -20, 0], lean: [0, 0] };
      const { marks } = (land as unknown as { view: { marks: { craft: string; x: number; y: number }[] } }).view;
      for (let i = 0; i < 200 && land.score === null; i++) {
        page.frame();
        const { x, y } = marks.find((one) => one.craft === "booster")!;
        assert.ok(x > 0.1 && x < 0.9 && y > 0.05 && y < 0.95, `${ship}: ${x}, ${y}`);
      }
      assert.equal(inside.fly!.touch!.on, "sea");
      const [, below] = /^([\d.]+) m$/.exec(numbers()["Below the deck"] ?? "") ?? [];
      // its feet are lower than its engines, which are at the water
      assert.ok(Math.abs(Number(below) - DECKS[ship].deck - FEET["falcon-9"].legs) < 0.5, `${ship}: ${JSON.stringify(numbers())}`);
      land.remove();
    }
  }, 60_000);

  test("the camera looks at the pieces, however far from the place to land they are and however much of the hull is crushed", async () => {
    page.webgl = true;
    const { land, inside, numbers } = await open({ landing: "super-heavy" });
    land.play();
    inside.fly = { ...inside.fly!, position: [600, 130, 300], velocity: [0, -110, 0], lean: [0, 0] };
    run(1.5);
    assert.match(numbers()["Below the arms"] ?? "", /^[1-9]\d m$/, "it lies on the ground, not at the arms");
    const { wreck } = land as unknown as { wreck: Wreck };
    assert.ok(wreck.chunks.length > 1 && wreck.chunks.reduce((sum, { from, to }) => sum + to - from, 0) < wreck.tall * 0.95, `in ${wreck.chunks.length} pieces, and shorter`);
    const { middle } = (land as unknown as { remains: (wreck: Wreck) => { middle: Vec3 } }).remains(wreck);
    assert.ok(wreck.chunks.some(({ at }) => Math.hypot(...at.map((x, i) => x - middle[i]!)) < 30), `${middle}`);
  }, 60_000);

  test("on a phone the craft keeps clear of the score", async () => {
    page.webgl = true;
    const seen = await open({}, [390, 455]);
    const { land } = seen;
    land.play();
    finish(seen, steer(seen));
    run(4);
    const { marks } = (land as unknown as { view: { marks: { craft: string; x: number; y: number }[] } }).view;
    const { y } = marks.find((one) => one.craft === "booster")!;
    assert.ok(y > 0.1 && y < 0.45, `the middle of the craft is ${y} down the picture`);
  }, 60_000);
});

describe("the look back after a loss", () => {
  const inBack = (seen: Seen, tag: string): PageNode[] => seen.part("score").all("back")[0]!.children.filter((one) => one.tagName === tag);

  test("says until when it could still be saved, and the button starts there with a score that is not kept", async () => {
    const seen = await open();
    const { land, part, told } = seen;
    const inside = seen.inside as Inside & { look?: { n: number } | null; log: { flies: Fly[] } };
    land.play();
    finish(seen);
    const { best } = told.at(-1)!;
    run(3);
    assert.ok(part("score").textContent.includes(WORDS.en.look), part("score").textContent);
    await until(() => inside.look !== undefined, "the look back");
    const text = part("score").textContent;
    for (const words of [/The last moment to save it was \d+(\.\d)? s before the end, [\d,]+ m above the deck\./, /From there, steering (left|right|towards you|away from you) would have saved it\./, /This starts 3 s before that moment\./]) assert.match(text, words);
    const { n } = inside.look!;
    const was = inside.log.flies[n - 180]!;
    inBack(seen, "button")[0]!.dispatchEvent(new Event("click"));
    assert.deepEqual(inside.fly, was, "exactly as it was there");
    assert.deepEqual([land.playing, land.score, part("score").hidden, told.at(-1)!.retried], [true, null, true, true]);
    finish(seen, steer(seen));
    run(3);
    assert.equal(inside.fly!.touch!.on, "deck");
    assert.ok(land.score! > 60, `${land.score}`);
    assert.ok(part("score").textContent.includes(WORDS.en.retried));
    assert.equal(told.at(-1)!.best, best, "the best score stays what it was");
    // and from the start again everything counts
    land.restart();
    assert.equal(told.at(-1)!.retried, false);
  }, 30_000);

  test("another start stops it, and so does leaving the page", async () => {
    for (const leave of [(seen: Seen) => seen.land.restart(), () => page.body.replaceChildren()]) {
      const seen = await open();
      const inside = seen.inside as Inside & { look?: unknown };
      seen.land.play();
      finish(seen);
      leave(seen);
      await new Promise((done) => setTimeout(done, 60));
      assert.equal(inside.look, undefined);
      page.body.replaceChildren();
    }
  });

  test("an engine lit too early runs dry: it is said in time, and it is its own way to lose", async () => {
    const seen = await open({ assist: "upright" });
    const { land, part } = seen;
    const said: string[] = [];
    const move = steer(seen);
    land.play();
    finish(seen, () => {
      move();
      (seen.inside as { lever: number }).lever = 0.15;
      const now = part("advice").textContent;
      if (now !== said.at(-1)) said.push(now);
    });
    const [low, out] = [WORDS.en["say-low"], WORDS.en["say-out"]].map((words) => said.findIndex((one) => one.startsWith(words)));
    assert.ok(low! >= 0 && out! > low!, JSON.stringify(said));
    run(6);
    assert.ok(part("score").textContent.includes(WORDS.en.dry), part("score").textContent);
    await until(() => inBack(seen, "button")[0], "the look back");
    const text = part("score").textContent;
    assert.match(text, /The engine was lit [\d.]+ s too early\./);
    assert.ok(text.includes(WORDS.en.only) && text.includes("0 / 40") && !text.includes("/ 20"), text);
    // the numbers stay as it touched down
    const { down, side } = seen.inside.fly!.touch!;
    assert.deepEqual([seen.numbers()["Falling at"], seen.numbers().Sideways], [paceText(down, "en"), paceText(side, "en")]);
  }, 30_000);

  test("with less motion there is one picture of how it ended, and the score is there at once", async () => {
    page.media.add("(prefers-reduced-motion: reduce)");
    const seen = await open();
    seen.land.play();
    finish(seen);
    assert.equal(seen.part("score").hidden, false);
    page.frame();
    assert.equal(run(1), 0);
  });
});

test("the element is defined under its name", () => {
  assert.equal(customElements.get("uchusen-land"), Element);
});
