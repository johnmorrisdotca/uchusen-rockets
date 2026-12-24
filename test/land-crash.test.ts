// A craft that is lost: what becomes of it follows from the state it came down in, running out of propellant is its own way to lose it, and the look back finds the moment and the thing that would have saved it by flying it again.
import { strict as assert } from "node:assert";
import { beforeAll, describe, test } from "vitest";
import { enough, type Log, type Look, lookBack, lookText } from "../src/land/back.ts";
import { sidesFrom } from "../src/land/camera.ts";
import { fireballOf, scarOf, type Wreck, wreckAt, wreckOf } from "../src/land/crash.ts";
import { advance, begin, comesDown, type Fly, type Help, type Input, STANDS, wanted } from "../src/land/fly.ts";
import { adviceAt, type Loss, scoreOf } from "../src/land/judge.ts";
import { LANDINGS } from "../src/land/landings.ts";
import { awayFromTower, clearance, type Field, fieldOf, leftIn, restOf } from "../src/land/places.ts";
import { loadWay } from "../src/land/way.ts";
import { sayAt } from "../src/land/words.ts";
import { turned } from "../src/replay/place.ts";

const near = (a: number, b: number, off: number, what = "") => assert.ok(Math.abs(a - b) <= off, `${what} ${a} is not within ${off} of ${b}`);
const SIZES = [{ tall: 47.7, radius: 1.83 }, { tall: 71, radius: 4.5 }, { tall: 52.1, radius: 4.5 }, { tall: 57.5, radius: 3.5 }] as const;
const HELPS = { both: { upright: true, power: true }, upright: { upright: true, power: false }, none: { upright: false, power: false } } as const satisfies Record<string, Help>;
let places: { field: Field; start: Fly }[];
beforeAll(async () => {
  places = await Promise.all(
    LANDINGS.filter(({ stands }) => stands.kind !== "ground").map(async (landing) => {
      const [path] = await loadWay(landing);
      const field = fieldOf(landing, path, landing.stands.kind === "tower" ? awayFromTower(path) : [1, 0]);
      return { field, start: begin(field, path) };
    }),
  );
});

/** Lets a craft go in a state, upright but for what is given, until it touches something. */
function lost(id: 0 | 1 | 2, { left = 4_000, ...given }: Partial<Fly> & { left?: number }): { wreck: Wreck; fly: Fly; loss: Loss; result: string } {
  const { field, start } = places[id]!;
  let fly: Fly = { ...start, lean: [0, 0], swing: [0, 0], lie: 0, mass: field.landing.empty.value! + left, ...given };
  let before = fly;
  while (!fly.touch) [before, fly] = [fly, advance(field, fly, { steer: [0, 0], power: fly.power }, HELPS.none)];
  const { loss, result } = scoreOf(fly.touch, field.landing);
  assert.ok(loss, `${result}`);
  return { wreck: wreckOf(field, before, fly, loss, SIZES[id]), fly, loss, result };
}
const upright = ({ turn }: { turn: readonly [number, number, number, number] }): number => turned(turn, [0, 1, 0])[1];
const fires = (wreck: Wreck) => wreck.bursts.filter(({ kind }) => kind === "fire");
const waters = (wreck: Wreck) => wreck.bursts.filter(({ kind }) => kind === "water");
const DECK = LANDINGS[0].stands.deck;

describe("what becomes of a lost craft", () => {
  test("too fast: the legs fold, the hull comes down on the deck, breaks and burns, and a mark stays", () => {
    const { wreck, loss } = lost(0, { position: [2, 60, 1], velocity: [1, -20, 0] });
    assert.equal(loss, "too-fast");
    assert.deepEqual([wreck.chunks.length, wreck.legs.length, wreck.bursts.length], [1, 4, 0], "whole at the touchdown");
    wreckAt(wreck, 1);
    assert.ok(wreck.legs.every(({ out }) => out < 0.35), JSON.stringify(wreck.legs));
    assert.equal(wreck.chunks.length, 3);
    assert.deepEqual([wreck.chunks[0]!.from, wreck.chunks.at(-1)!.to], [0, SIZES[0].tall], "every part of it is still there");
    for (const [i, { from }] of wreck.chunks.slice(1).entries()) assert.equal(from, wreck.chunks[i]!.to);
    const [fire] = fires(wreck);
    assert.deepEqual([fires(wreck).length, fire!.wide, fire!.lasts], [1, fireballOf(leftIn(places[0]!.field.landing, { mass: LANDINGS[0].empty.value! + 4_000 } as Fly)).wide, fireballOf(4_000).lasts]);
    wreckAt(wreck, 13);
    for (const { at, speed } of wreck.chunks) assert.ok(Math.hypot(...speed) < 1.5 && Math.hypot(at[0], at[2]) < 60 && at[1] < DECK + 8, `${at}`);
    const scar = scarOf(wreck)!;
    assert.equal(scar.at[1], DECK);
    assert.ok(scar.wide > 4 && scar.wide <= 16);
  });

  test("at full speed the hull is crushed from its end on, and what is over the hit still comes down", () => {
    const { wreck } = lost(0, { position: [2, 60, 1], velocity: [1, -190, 0] });
    const high = wreck.chunks[0]!.at[1];
    wreckAt(wreck, 0.6);
    const left = wreck.chunks.reduce((sum, { from, to }) => sum + to - from, 0);
    assert.ok(left < SIZES[0].tall * 0.7 && left > 4, `${left} m of it is left`);
    assert.ok(wreck.chunks.every(({ at }) => at[1] < high + 4), "nothing of it still stands where it was");
    for (const { from, to, mid } of wreck.chunks) assert.ok(from < to && mid >= from && mid <= to);
  });

  test("leaning too far: it falls over the way it leaned, and burns once it lies", () => {
    for (const way of [1, -1]) {
      const { wreck, loss } = lost(0, { position: [2, 24, 1], velocity: [way, -2, 0], lean: [0.21 * way, 0.02], power: 0.4 });
      assert.equal(loss, "tipped");
      assert.ok(wreck.legs.some(({ broken }) => broken) && wreck.legs.some(({ broken }) => !broken), "the legs on that side give way");
      wreckAt(wreck, 0.8);
      const [whole] = wreck.chunks;
      assert.deepEqual([wreck.chunks.length, wreck.bursts.length], [1, 0]);
      assert.ok(upright(whole!) < 0.98 && upright(whole!) > 0.5, `${upright(whole!)}`);
      const from = whole!.at[0];
      wreckAt(wreck, 9);
      assert.ok(fires(wreck).length === 1 && fires(wreck)[0]!.t > 1.5, JSON.stringify(wreck.bursts));
      assert.ok((wreck.chunks.reduce((sum, { at }) => sum + at[0], 0) / wreck.chunks.length - from) * way > 5, "it lies on the side to which it leaned");
    }
  });

  test("a foot over the edge: it tips off the deck into the sea", () => {
    const { wreck, loss } = lost(0, { position: [3, 21, 17], velocity: [0, -1, 0.5], power: 0.4 });
    assert.equal(loss, "edge");
    assert.equal(wreck.legs.every(({ broken }) => broken), false);
    wreckAt(wreck, 14);
    assert.ok(waters(wreck).length > 0 && fires(wreck).length === 0, JSON.stringify(wreck.bursts));
    for (const { at } of wreck.chunks) assert.ok(at[2] > 18 && at[1] < DECK, `${at}`);
    assert.equal(scarOf(wreck), null, "no mark on the deck");
  });

  test("beside the deck: a splash that is higher the faster it came, and it breaks if that was fast", () => {
    const fast = lost(0, { position: [80, 160, 10], velocity: [3, -60, 0] });
    const slow = lost(0, { position: [80, places[0]!.field.pivot + 1, 10], velocity: [1, -2, 0] });
    for (const { wreck, loss } of [fast, slow]) {
      assert.equal(loss, "missed");
      wreckAt(wreck, 3);
      assert.ok(waters(wreck).length > 0);
    }
    assert.ok(waters(fast.wreck)[0]!.wide > waters(slow.wreck)[0]!.wide);
    assert.deepEqual([fast.wreck.chunks.length > 1, slow.wreck.chunks.length], [true, 1]);
  });

  test("at the tower: beside the arms it hits the ground, and against an arm it breaks there", () => {
    const { rails } = LANDINGS[1].stands;
    const missed = lost(1, { position: [80, 220, 11], velocity: [-6, -20, -1], left: 20_000 });
    assert.equal(missed.loss, "missed");
    wreckAt(missed.wreck, 1);
    assert.equal(missed.wreck.chunks.length, 3);
    near(fires(missed.wreck)[0]!.at[1], 0, 1);
    assert.equal(missed.wreck.legs.length, 0, "it has none");
    near(scarOf(wreckAt(missed.wreck, 4))!.at[1], 0, 0.01);
    const struck = lost(1, { position: [30, 220, 11], velocity: [-6, -20, -1], left: 20_000 });
    assert.equal(struck.loss, "struck");
    assert.equal(struck.wreck.chunks.length, 2, "broken at once");
    near(fires(struck.wreck)[0]!.at[1], rails, 30, "where the arm met it");
    wreckAt(struck.wreck, 13);
    for (const { at } of struck.wreck.chunks) assert.ok(at[1] < 45, `${at}: it is down`);
  });

  test("too fast or leaning in the arms: it goes through them, or slips off", () => {
    for (const [given, loss] of [[{ position: [0, 130, 0], velocity: [0, -20, 0] }, "too-fast"], [{ position: [0, restOf(places[1]!.field) + 0.3, 0], velocity: [0, -1, 0], lean: [0.12, 0] }, "tipped"]] as const) {
      const one = lost(1, { ...given, left: 20_000 });
      assert.equal(one.loss, loss);
      const high = one.wreck.chunks[0]!.at[1];
      wreckAt(one.wreck, 9);
      assert.ok(one.wreck.chunks.every(({ at }) => at[1] < high - 15), JSON.stringify(one.wreck.chunks.map(({ at }) => at)));
      assert.equal(fires(one.wreck).length, 1);
    }
  });

  test("the fire is as large as the propellant that was left, by the report's own equations, and small when there was none", () => {
    // the report's units: feet, pounds and seconds
    for (const pounds of [100, 25_000, 250_000]) {
      const { wide, lasts } = fireballOf(pounds * 0.45359237);
      near(wide / 0.3048, 10.05 * pounds ** 0.316, 0.02 * pounds ** 0.316);
      near(lasts, 0.196 * pounds ** 0.349, 0.002 * pounds ** 0.349);
    }
    const width = (left: number): number => fires(wreckAt(lost(0, { position: [2, 60, 1], velocity: [1, -30, 0], left }).wreck, 2))[0]!.wide;
    assert.ok(width(8_000) > width(1_000) && width(1_000) > 2 * width(0), "fire by propellant");
    assert.ok(width(0) > 0);
  });

  test("the same landing is always lost in the same way, whatever the screen's pace", () => {
    const [one, other] = [0, 1].map(() => lost(0, { position: [2, 60, 1], velocity: [1, -30, 0] }).wreck) as [Wreck, Wreck];
    wreckAt(one, 6);
    for (let t = 0; t < 6; t += 0.1) wreckAt(other, t);
    wreckAt(other, 6);
    assert.deepEqual([other.chunks, other.bursts, other.legs], [one.chunks, one.bursts, one.legs]);
  });
});

describe("out of propellant", () => {
  const sides = sidesFrom(0);

  test("a craft that is lost with none left is told so, on the deck and at the tower, whatever it met", () => {
    const falls = [lost(0, { position: [2, 60, 1], velocity: [1, -30, 0], left: 0 }), lost(0, { position: [80, 60, 1], velocity: [1, -30, 0], left: 0 }), lost(1, { position: [0, 130, 0], velocity: [0, -20, 0], left: 0 })];
    assert.deepEqual(falls.map(({ result, loss }) => [result, loss]), [["dry", "too-fast"], ["dry", "missed"], ["dry", "too-fast"]]);
    for (const place of ["deck", "tower"] as const) assert.equal(sayAt("en", place, "dry"), "Lost: it ran out of propellant");
  });

  test("one that runs dry just over the deck and still comes down softly has landed", () => {
    const { field, start } = places[0]!;
    let fly: Fly = { ...start, position: [0, field.pivot + DECK + LANDINGS[0].stands.legs + 1.2, 0], velocity: [0, -1.5, 0], lean: [0, 0], swing: [0, 0], power: 0.4, mass: LANDINGS[0].empty.value! + 1 };
    while (!fly.touch) fly = advance(field, fly, { steer: [0, 0], power: 0.4 }, HELPS.upright);
    assert.deepEqual([fly.power, fly.touch.left], [0, 0], "the engine is out");
    const { result, loss, points } = scoreOf(fly.touch, LANDINGS[0]);
    assert.deepEqual([result, loss, points.left], ["landed", null, 0]);
    assert.ok(points.speed > 0);
  });

  test("it is said while there is still time, and then that the engine is out", () => {
    const { field, start } = places[0]!;
    const high = { ...start, position: [0, 1_500, 0], velocity: [0, -60, 0], lean: [0, 0], power: 0.4 } as Fly;
    const said = (fly: Fly, left = enough(field, fly)) => adviceAt(field, fly, [300, 0], sides, HELPS.upright, left).say;
    const full = { ...high, mass: LANDINGS[0].empty.value! + 8_000 };
    const low = { ...high, mass: LANDINGS[0].empty.value! + 2_000 };
    assert.ok(enough(field, full) > 1.5 && enough(field, low) < 1.2, `${enough(field, full)} ${enough(field, low)}`);
    assert.match(said(full), /^far-/);
    assert.equal(said(low), "low");
    assert.equal(said({ ...low, velocity: [0, 3, 0] }), "up", "climbing is what wastes it");
    assert.equal(said({ ...low, mass: LANDINGS[0].empty.value! }), "out");
    assert.deepEqual([sayAt("en", "deck", "say-out"), sayAt("en", "tower", "say-out")], ["Engine out: no propellant left", "Engines out: no propellant left"]);
  });

  test("a good landing never hears of it", () => {
    for (const { field, start } of places) {
      let fly = start;
      let input: Input = { steer: [0, 0], power: 0 };
      let least = Number.POSITIVE_INFINITY;
      for (let i = 0; !fly.touch; i++) {
        if (i % 12 === 0) input = { steer: homeward(field, fly), power: 0 };
        if (i % 60 === 0) least = Math.min(least, enough(field, fly));
        fly = advance(field, fly, input, HELPS.both);
      }
      assert.equal(scoreOf(fly.touch, field.landing).result, "landed");
      assert.ok(least > 1.25, `${field.landing.id}: ${least}`);
    }
  });
});

/** Steers against the way it is going to miss. */
const homeward = (field: Field, fly: Fly): readonly [number, number] => {
  const most = Math.max(4, Math.min(60, clearance(field, fly) / 8));
  return comesDown(field, fly).map((one) => Math.max(-1, Math.min(1, -one / most))) as unknown as readonly [number, number];
};

describe("the look back", () => {
  /** Flies a whole landing as a pilot does, and looks back on it. */
  function flown(id: 0 | 1 | 2, help: Help, pilot: (field: Field, fly: Fly, n: number) => Input): { field: Field; log: Log; look: Look; result: string; pieces: number } {
    const { field, start } = places[id]!;
    const log: Log = { flies: [start], inputs: [], help };
    let input: Input = { steer: [0, 0], power: 0 };
    for (let i = 0; !log.flies.at(-1)!.touch; i++) {
      const fly = log.flies.at(-1)!;
      if (i % 6 === 0) input = pilot(field, fly, i);
      log.inputs.push(input);
      log.flies.push(advance(field, fly, input, help));
    }
    const { result } = scoreOf(log.flies.at(-1)!.touch!, field.landing);
    let pieces = 0;
    const search = lookBack(field, log);
    for (;;) {
      const next = search.next();
      pieces++;
      if (next.done) return { field, log, look: next.value!, result, pieces };
    }
  }
  /** Whether the computer, given every control, still saves it from a step on. */
  const saved = ({ field, log }: { field: Field; log: Log }, n: number): boolean => {
    let fly = log.flies[n]!;
    let steer: readonly [number, number] = [0, 0];
    for (let i = 0; !fly.touch; i++) {
      if (i % 12 === 0) steer = homeward(field, fly);
      const lies = fly.lie > STANDS && fly.flips;
      fly = advance(field, fly, { steer, power: lies ? wanted(field, fly) : 0 }, HELPS.both);
    }
    return scoreOf(fly.touch, field.landing).result === "landed";
  };
  const words = ({ field, log, look, result }: ReturnType<typeof flown>): string => lookText(field, log, look, result === "dry", sidesFrom(0), "en").join(" ");

  test("an engine lit too late: more power would have saved it, up to the moment it names", () => {
    const one = flown(0, HELPS.upright, (field, fly) => ({ steer: homeward(field, fly), power: clearance(field, fly) < 900 ? 1 : 0 }));
    assert.equal(one.result, "too-fast");
    assert.equal(one.look.by, "power");
    assert.ok(one.look.power > 0.2 && one.look.sooner! < -1, JSON.stringify(one.look));
    assert.equal(saved(one, one.look.n), true, "from there it can be saved");
    assert.equal(saved(one, one.look.n + 60), false, "and a second later it cannot");
    assert.match(words(one), /^The last moment to save it was [\d.]+ s before the end, [\d,]+ m above the deck\. More power from there would have saved it\. The engine was lit [\d.]+ s too late\.$/);
    assert.ok(one.pieces > 200, "in small pieces of work");
  }, 30_000);

  test("an engine lit too early runs dry, and that is what is said", () => {
    const one = flown(0, HELPS.upright, (field, fly, n) => ({ steer: homeward(field, fly), power: n > 300 ? 0.62 : 0 }));
    assert.equal(one.result, "dry");
    assert.deepEqual([one.look.by, one.look.power < 0], ["power", true]);
    assert.ok(one.look.sooner! > 5 && one.look.over > 1_000, JSON.stringify(one.look));
    assert.match(words(one), /Less power from there would have saved it\. The engine was lit [\d.]+ s too early\.$/);
  }, 30_000);

  test("nobody who steers: steering would have saved it, and the way is the reader's own", () => {
    const one = flown(0, HELPS.both, () => ({ steer: [0, 0], power: 0 }));
    assert.deepEqual([one.result, one.look.by], ["missed", "steer"]);
    const off = one.log.flies.at(-1)!.position;
    const { right, away } = sidesFrom(0);
    const [x, y] = [off[0] * right[0] + off[2] * right[1], off[0] * away[0] + off[2] * away[1]];
    const way = Math.abs(x) >= Math.abs(y) ? (x > 0 ? "left" : "right") : y > 0 ? "towards you" : "away from you";
    assert.ok(words(one).includes(`From there, steering ${way} would have saved it.`), `${words(one)} (${x}, ${y})`);
  }, 30_000);

  test("a ship that nobody stood up needed the flip too", () => {
    const one = flown(2, HELPS.upright, (field, fly) => ({ steer: homeward(field, fly), power: 0 }));
    assert.equal(one.result, "missed");
    // this pilot is not the look back's own to the last step
    assert.equal(saved(one, one.look.n - 30), true);
    assert.match(words(one), /above the arms\. (From there it needed the flip|Flipping)/);
  }, 30_000);

  test("what it has to say when there is little or nothing to say", () => {
    const { field, start } = places[2]!;
    const log: Log = { flies: [start, start], inputs: [{ steer: [0, 0], power: 0 }], help: HELPS.none };
    const look: Look = { n: 0, by: "stand", power: 0, steer: [0, 0], sooner: null, over: 0, flips: 2.5 };
    const text = (given: Partial<Look>, dry = false) => lookText(field, log, { ...look, ...given }, dry, sidesFrom(0), "en").slice(1).join(" ");
    assert.equal(text({}), "Flipping 2.5 s sooner would have saved it.");
    assert.equal(text({ flips: null }), "Flipping there would have saved it.");
    assert.equal(text({ by: "power", power: -1, sooner: 0.4 }), "Less power from there would have saved it.");
    assert.equal(text({ by: "power", power: 1, sooner: -3, over: 1_234 }, true), "More power from there would have saved it. It used 1,230 kg more propellant than the computer needs.");
    assert.equal(text({ by: "all" }), "From there it needed the flip, the right power and the right steering together.");
    assert.deepEqual(lookText(field, log, null, true, sidesFrom(0), "ja"), ["助かるチャンスは見つかりませんでした。"]);
  });
});
