// The landing flown by hand: it starts on the real path, moves as the package's own physics says, answers each control in one way, gives the same landing for the same inputs, and scores what was measured.
import { strict as assert } from "node:assert";
import { Raycaster, Vector3 } from "three";
import { afterEach, beforeAll, describe, test, vi } from "vitest";
import { SOURCES } from "../src/data/sources.ts";
import { loadFlightPath } from "../src/flightpath/catalogue.ts";
import { craftAt, type FlightPath } from "../src/flightpath/index.ts";
import { bestOf, keepBest } from "../src/land/best.ts";
import { onPicture, shotOf, sidesFrom, VIEWS } from "../src/land/camera.ts";
import { advance, begin, bite, comesDown, type Fly, type Help, type Input, needed, STEP, wanted } from "../src/land/fly.ts";
import { adviceAt, MEASURES, scoreOf } from "../src/land/judge.ts";
import { LANDINGS, type Landing, landingOf, leastOf, placeOf, powerAt, wayTo } from "../src/land/landings.ts";
import { awayFromTower, clearance, closedAt, type Field, fieldOf, leftIn, noseOf, onDeck, restOf, roomAt, type Touch, tiltOf } from "../src/land/places.ts";
import { approachOf, flyHome, handover, RETURN } from "../src/land/return.ts";
import { adviceText, burnText, degreesText, kiloText, measureText, metresText, paceText, powerText, say, sayAt, WORDS, type WordKey } from "../src/land/words.ts";
import { scale } from "../src/physics/vector.ts";
import { Wardrobe } from "../src/replay/craft.ts";
import { add, frameAt, RAD, turnInto } from "../src/replay/place.ts";
import { droneShip, LaunchTower } from "../src/replay/site.ts";
import { loadRocket } from "../src/replay/vehicles.ts";

type Pair = readonly [number, number];
const near = (a: number, b: number, off: number, what = "") => assert.ok(Math.abs(a - b) <= off, `${what} ${a} is not within ${off} of ${b}`);
const HELPS = { both: { upright: true, power: true }, upright: { upright: true, power: false }, power: { upright: false, power: true }, none: { upright: false, power: false } } as const satisfies Record<string, Help>;
const NOTHING: Input = { steer: [0, 0], power: 0 };

describe("Starship from orbit", () => {
  test("the computer fires on time and hands the ship over at the start of the flip game", async () => {
    const path = await loadFlightPath("starship-flight-16");
    const field = fieldOf(RETURN, path, awayFromTower(path));
    const way = approachOf(path, field);
    assert.equal(way.state.t, 77_725);
    flyHome(way, field, NOTHING, true, 2);
    assert.equal(way.state.t, 77_727);
    flyHome(way, field, NOTHING, true, STEP);
    assert.equal(way.fired, 77_727);
    assert.equal(way.state.engines, 1);
    flyHome(way, field, NOTHING, true, 10);
    assert.equal(way.state.t, 77_737);
    assert.equal(way.state.engines, 0);
    flyHome(way, field, NOTHING, true, 16);
    assert.equal(way.state.t, 79_813);
    flyHome(way, field, NOTHING, true, 100);
    assert.equal(way.state.t, 81_041);
    flyHome(way, field, NOTHING, true, 16);
    assert.equal(way.state.t, 81_101);
    const first = begin(field, path);
    assert.deepEqual(handover(way, first), first);
  });

  test("an early burn falls short and a late burn goes too far along the heading", async () => {
    const path = await loadFlightPath("starship-flight-16");
    const field = fieldOf(RETURN, path, awayFromTower(path));
    for (const delay of [-2, 2]) {
      const way = approachOf(path, field);
      flyHome(way, field, NOTHING, false, 2 + delay);
      const { latitude, longitude, height, heading } = way.state;
      assert.ok(heading !== null);
      flyHome(way, field, { ...NOTHING, power: 1 }, false, STEP);
      const [x, z] = way.offset;
      const error = add(scale(field.home.east, x), field.home.south, z);
      const [east, , south] = turnInto(frameAt(latitude, longitude, height), error);
      const along = east * Math.sin(heading * RAD) - south * Math.cos(heading * RAD);
      assert.ok(along * delay > 0);
    }
  });

  test("a late burn misses the course, and steering changes the place and speed at handover", async () => {
    const path = await loadFlightPath("starship-flight-16");
    const field = fieldOf(RETURN, path, awayFromTower(path));
    const way = approachOf(path, field);
    flyHome(way, field, NOTHING, false, 8);
    assert.equal(way.state.t, 77_729);
    assert.equal(way.fired, null);
    flyHome(way, field, { ...NOTHING, power: 1 }, false, 10);
    assert.equal(way.fired, 77_729);
    const miss = Math.hypot(...way.offset);
    assert.ok(miss > 0);
    flyHome(way, field, NOTHING, false, 16);
    const steer: Input = { steer: [-way.offset[0] / miss, -way.offset[1] / miss], power: 0 };
    flyHome(way, field, steer, false, 4);
    assert.ok(Math.hypot(...way.offset) < miss);
    flyHome(way, field, NOTHING, false, 100);
    flyHome(way, field, steer, false, 15);
    const first = begin(field, path);
    const next = handover(way, first);
    assert.equal(way.state.t, way.end);
    assert.equal(next.position[0], first.position[0] + way.offset[0]);
    assert.equal(next.velocity[2], first.velocity[2] + way.drift[1]);
    assert.notDeepEqual(next.velocity, first.velocity);
    assert.equal(next.mass, first.mass);
    assert.equal(advance(field, next, NOTHING, HELPS.both).n, 1);
  });
});

const clamp = (x: number): number => Math.max(-1, Math.min(1, x));

const falcon = LANDINGS[0];
const { limits: LIMITS, near: NEAR, points: POINTS } = falcon;
let path: FlightPath;
let field: Field;
let start: Fly;
beforeAll(async () => {
  path = await loadFlightPath(falcon.flight);
  field = fieldOf(falcon, path, [1, 0]);
  start = begin(field, path);
});

/** Flies to the end, or for so many seconds, with what the pilot asks for ten times a second. */
function flown(help: Help, pilot: (fly: Fly) => Input = () => NOTHING, from = start, seconds = 200): Fly {
  let fly = from;
  let input = NOTHING;
  for (let i = 0; i < seconds * 60 && !fly.touch; i++) {
    if (i % 6 === 0) input = pilot(fly);
    fly = advance(field, fly, input, help);
  }
  return fly;
}
/** Steers against the way the marker is off. */
const home = (fly: Fly): Pair => comesDown(field, fly).map((one) => clamp(-one / 60)) as unknown as Pair;
/** A craft at rest and upright at a height over the deck, but for what is given. */
const at = (height: number, given: Partial<Fly> = {}): Fly => ({ ...start, position: [0, height, 0], velocity: [0, 0, 0], lean: [0, 0], swing: [0, 0], ...given });

describe("the landings", () => {
  test("a pad on land has its own words, and a ship keeps the ones of a deck", () => {
    const pad: Landing = { ...falcon, stands: { ...falcon.stands, pad: true } };
    assert.deepEqual([placeOf(falcon), placeOf(pad), placeOf(landingOf("super-heavy"))], ["deck", "pad", "tower"]);
    for (const language of ["en", "ja"] as const) {
      const said = (key: WordKey, landing: Landing) => sayAt(language, placeOf(landing), key);
      for (const key of ["middle", "too-fast", "look-when"] as const) assert.notEqual(said(key, pad), said(key, falcon));
      assert.equal(said("landed", pad), said("landed", falcon));
    }
  });

  test("each starts where the real path is, so many seconds before its end", () => {
    const track = path.tracks[falcon.craft]!;
    const real = craftAt(path, falcon.craft, track.t.at(-1)! - falcon.from);
    const [x, y, z] = start.position;
    near(y + (x * x + z * z) / (2 * field.radius), real.height, 0.5, "the height");
    near(Math.hypot(...start.velocity), real.speed, 0.01, "the speed");
    near(start.velocity[1], real.climb, 0.2, "the fall");
    assert.ok(real.height > 5_000 && real.speed > 200, "it starts in the fall, not on the deck");
    assert.ok(tiltOf(field, start) > 15, "with the tilt of the real path");
    assert.ok(falcon.from >= 30 && falcon.from <= 60);
  });

  test("a real craft that has landed stands at the height the landing here ends at", async () => {
    const last = craftAt(path, falcon.craft, path.tracks[falcon.craft]!.t.at(-1)!);
    const { deck, legs } = falcon.stands;
    const { lands } = await loadRocket("falcon-9", "block-5");
    near(last.height, restOf(field), 0.3);
    near(restOf(field), deck + legs + field.pivot, 1e-9);
    assert.equal(deck, lands!.deck, "the deck is the drone ship's");
  });

  test("each figure names a source that the package has, and what the real landing was is left out where nothing says it", () => {
    for (const one of LANDINGS as readonly Landing[]) {
      for (const figure of [one.empty, ...(typeof one.least === "number" ? [] : [one.least]), ...Object.values(one.real)]) {
        assert.ok(figure.source! in SOURCES, `${one.id}: ${figure.source}`);
        assert.ok(figure.value! >= 0);
      }
      assert.ok(one.start > one.empty.value!);
      assert.deepEqual(one.wind, [0, 0, 0]);
    }
    assert.deepEqual(falcon.real, {});
    assert.equal(landingOf("falcon-9"), falcon);
    assert.equal(landingOf("no-such-landing"), falcon);
    assert.equal(landingOf(null), falcon);
  });
});

describe("the flight", () => {
  test("falls with the Earth's pull where there is no air, and drifts east as the Earth turns", () => {
    const high = 80_000;
    const fly = flown(HELPS.none, () => NOTHING, at(high), 30);
    const pull = 9.80665 * (6_371_000 / (6_371_000 + high)) ** 2;
    near(-fly.velocity[1] / 30, pull, 0.05, "the pull");
    // a third of the turning, the pull and the time three times over, by the cosine of the latitude
    const latitude = craftAt(path, falcon.craft, path.tracks[falcon.craft]!.t.at(-1)!).latitude;
    near(fly.position[0], (7.292e-5 * pull * 30 ** 3 * Math.cos((latitude * Math.PI) / 180)) / 3, 0.3, "the drift");
  });

  test("the air holds it back more the lower it is", () => {
    const slowed = (height: number): number => {
      const fly = at(height, { velocity: [0, -200, 0] });
      return (advance(field, fly, NOTHING, HELPS.none).velocity[1] - fly.velocity[1]) / STEP;
    };
    assert.ok(slowed(50) > slowed(3_000) && slowed(3_000) > slowed(20_000));
    near(slowed(60_000), -9.6, 0.1, "hardly any air");
  });

  test("the engine pushes and burns as its figures say", () => {
    const full = { ...at(60_000), power: 1 };
    const next = advance(field, full, { steer: [0, 0], power: 1 }, HELPS.none);
    near((next.velocity[1] - full.velocity[1]) / STEP, 981_000 / start.mass - 9.63, 0.05, "the push in space");
    near((full.mass - next.mass) / STEP, 981_000 / (311 * 9.80665), 0.1, "the propellant");
    const low = { ...at(5), power: 1 };
    near((advance(field, low, { steer: [0, 0], power: 1 }, HELPS.none).velocity[1] - low.velocity[1]) / STEP, 845_000 / start.mass - 9.79, 0.1, "the push at the sea");
  });

  test("a burning engine has a least power, takes its time to answer, and stops when the propellant is gone", () => {
    const lit = (power: number, seconds: number, from = at(4_000)) => flown(HELPS.none, () => ({ steer: [0, 0], power }), from, seconds);
    near(lit(0.05, 3).power, falcon.least.value!, 1e-9, "the least power");
    near(lit(5, 3).power, 1, 1e-9, "no more than all of it");
    near(lit(1, falcon.spool / 2).power, 0.5, 0.02, "half way up");
    assert.equal(lit(0, 3).power, 0);
    assert.equal(lit(0, 3).burned, 0);
    near(lit(1, 3).burned, 3, 1e-6);
    const dry = lit(1, 5, at(20_000, { mass: falcon.empty.value! + 100 }));
    assert.equal(dry.power, 0);
    assert.equal(dry.mass, falcon.empty.value);
    assert.equal(leftIn(falcon, dry), 0);
  });

  test("the same inputs always give the same landing", () => {
    const pilot = (fly: Fly): Input => ({ steer: [Math.sin(fly.n / 50), Math.cos(fly.n / 70)], power: fly.n > 900 ? 0.7 : 0 });
    for (const help of Object.values(HELPS)) assert.deepEqual(flown(help, pilot), flown(help, pilot));
    const before = structuredClone(start);
    flown(HELPS.both, pilot);
    assert.deepEqual(start, before, "a step changes nothing of the one before it");
  });

  test("steering left is left at every speed, with the engine on and off, and with every help", () => {
    const moments: Record<string, Fly> = {
      "falling fast, engine off": at(4_000, { velocity: [0, -230, 0] }),
      "falling fast, engine on": at(2_000, { velocity: [0, -210, 0], power: 0.8 }),
      "falling at 60 m/s, engine on": at(900, { velocity: [0, -60, 0], power: 0.6 }),
      "nearly down, engine on": at(400, { velocity: [0, -8, 0], power: 0.45 }),
    };
    const signs = Object.values(moments).map((fly) => Math.sign(bite(field, fly)));
    assert.deepEqual(signs, [-1, -1, 1, 1], "the air is stronger than the engine in the first two, and weaker in the others");
    for (const [name, fly] of Object.entries(moments))
      for (const [help, on] of Object.entries(HELPS))
        for (const steer of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const power = fly.power;
          const pushed = flown(on, () => ({ steer, power }), fly, 3);
          const left = flown(on, () => ({ steer: [0, 0], power }), fly, 3);
          const moved = (pushed.position[0] - left.position[0]) * steer[0] + (pushed.position[2] - left.position[2]) * steer[1];
          assert.ok(moved > 0.3, `${name}, ${help}, ${steer}: moved ${moved.toFixed(2)} m`);
        }
  });

  test("steering with two keys is not stronger than with one", () => {
    const fly = at(4_000, { velocity: [0, -230, 0] });
    const [one, two] = ([[1, 0], [1, 1]] as const).map((steer) => flown(HELPS.none, () => ({ steer, power: 0 }), fly, 0.5)) as [Fly, Fly];
    near(Math.hypot(...two.swing), Math.hypot(...one.swing), 1e-3);
  });

  test("the help with the leaning brings it upright, and without it a lean goes on", () => {
    const leaning = at(9_000, { velocity: [0, -200, 0], lean: [0.35, -0.1], swing: [0.02, 0] });
    assert.ok(tiltOf(field, flown(HELPS.upright, () => NOTHING, leaning, 8)) < 0.5);
    const left = flown(HELPS.none, () => NOTHING, leaning, 8);
    assert.ok(tiltOf(field, left) > 20, `${tiltOf(field, left)}`);
    assert.deepEqual(left.swing, [0, 0], "it stops turning");
  });

  test("it never leans past level", () => {
    let fly = at(9_000, { velocity: [0, -200, 0] });
    for (let i = 0; i < 20 * 60; i++) {
      fly = advance(field, fly, { steer: [1, 0], power: 0 }, HELPS.none);
      assert.ok(noseOf(field, fly)[1] > 0);
      assert.ok(fly.position.every(Number.isFinite));
    }
    assert.ok(tiltOf(field, fly) > 70);
  });

  test("the help with the power lights the engine in time, and the reader can only add to it", () => {
    const alone = flown(HELPS.both, (fly) => ({ steer: home(fly), power: 0 }));
    assert.equal(alone.touch!.on, "deck");
    assert.ok(alone.touch!.down < 3, `${alone.touch!.down}`);
    const early = at(1_800, { velocity: [0, -200, 0] });
    assert.equal(advance(field, early, NOTHING, HELPS.power).power, 0, "too early for the computer");
    assert.ok(advance(field, early, { steer: [0, 0], power: 1 }, HELPS.power).power > 0, "the reader's own power counts");
    const late = at(300, { velocity: [0, -90, 0] });
    const want = needed(field, late);
    assert.ok(want > 0.8 && want < 1, `${want}`);
    near(flown(HELPS.power, () => NOTHING, late, 2).power, flown(HELPS.power, () => ({ steer: [0, 0], power: 0.4 }), late, 2).power, 1e-9, "less than the computer gives is no less");
    // where the computer would ease off, the reader's own power still counts
    const easy = at(400, { velocity: [0, -50, 0], power: 0.7, lit: true });
    assert.ok(needed(field, easy) < 0.6, `${needed(field, easy)}`);
    assert.ok(advance(field, easy, NOTHING, HELPS.power).power < 0.7);
    assert.ok(advance(field, easy, { steer: [0, 0], power: 1 }, HELPS.power).power > 0.7, "and more than the computer gives is more");
  });

  test("with nobody at the controls it misses the deck", () => {
    for (const help of [HELPS.both, HELPS.none]) {
      const { touch } = flown(help);
      assert.equal(touch!.on, "sea");
      assert.ok(touch!.distance > 300, `${touch!.distance}`);
      assert.equal(scoreOf(touch!, falcon).total, 0);
    }
  });

  test("a careful pilot can land it with every help, and without any", () => {
    let lit = false;
    const power = (fly: Fly): number => {
      const want = needed(field, fly);
      lit ||= want > 0.8;
      return lit && fly.velocity[1] < 0 ? Math.min(1, want) : 0;
    };
    // without the help, the lean has to be led by hand to where the steering would have put it
    const led = (fly: Fly): Pair => {
      const way = Math.sign(bite(field, fly)) || 1;
      return home(fly).map((one, i) => clamp((one * 0.2 - way * fly.lean[i]!) * 5)) as unknown as Pair;
    };
    const pilots: Record<keyof typeof HELPS, (fly: Fly) => Input> = {
      both: (fly) => ({ steer: home(fly), power: 0 }),
      upright: (fly) => ({ steer: home(fly), power: power(fly) }),
      power: (fly) => ({ steer: led(fly), power: 0 }),
      none: (fly) => ({ steer: led(fly), power: power(fly) }),
    };
    for (const [name, pilot] of Object.entries(pilots)) {
      lit = false;
      const { touch } = flown(HELPS[name as keyof typeof HELPS], pilot);
      const { result, total } = scoreOf(touch!, falcon);
      assert.equal(result, "landed", `${name}: ${JSON.stringify(touch)}`);
      assert.ok(total >= 75, `${name}: ${total}`);
    }
  });

  test("the power that is needed is what stops it: at the mark it lands softly, and past the top it is too late", () => {
    const fall = (height: number) => at(height, { velocity: [0, -120, 0] });
    const heights = Array.from({ length: 60 }, (_, i) => 200 + i * 10);
    const last = heights.find((height) => needed(field, fall(height)) < 0.95)!;
    const saved = flown(HELPS.none, (fly) => ({ steer: [0, 0], power: fly.velocity[1] < -1 ? needed(field, fly) : 0 }), { ...fall(last), power: 0.9 });
    assert.ok(saved.touch!.down < LIMITS.speed, `${saved.touch!.down}`);
    const lost = heights.filter((height) => needed(field, fall(height)) > 1.25).at(-1)!;
    const fallen = flown(HELPS.none, () => ({ steer: [0, 0], power: 1 }), { ...fall(lost), power: 1 });
    assert.ok(fallen.touch!.down > LIMITS.speed, `${fallen.touch!.down}`);
  });

  test("the marker is where it does come down when nobody steers", () => {
    const pushed = flown(HELPS.both, (fly) => ({ steer: [0.6, -0.4], power: fly.n > 600 ? 0.5 : 0 }), start, 14);
    for (const [from, off] of [[start, 15], [pushed, 15], [flown(HELPS.both, () => NOTHING, pushed, 6), 5]] as const) {
      const [east, south] = comesDown(field, from);
      const { position } = flown(HELPS.both, () => NOTHING, from);
      near(Math.hypot(position[0] - east, position[2] - south), 0, off, "the marker");
    }
  });

  test("it meets the deck from above, and beside the deck it goes on to the sea", () => {
    const { deck, legs } = falcon.stands;
    const down = (x: number, z: number) => flown(HELPS.none, () => NOTHING, at(deck + legs + field.pivot + 1, { position: [x, deck + legs + field.pivot + 1, z], velocity: [0, -1, 0] }));
    const on = down(20, 0);
    assert.equal(on.touch!.on, "deck");
    near(clearance(field, on), 0, 0.2);
    near(on.touch!.distance, 20, 0.2);
    assert.equal(down(0, 12).touch!.on, "deck");
    assert.equal(down(0, 18).touch!.on, "edge", "a foot is over the side");
    for (const [x, z, where] of [[30, 0, "a foot is on the wall"], [44, 0, "it comes down on the containers"], [53, 0, "a foot catches them"]] as const) assert.equal(down(x, z).touch!.on, "struck", where);
    for (const [x, z, where] of [[62, 0, "past the end"], [0, 24, "past the side"], [31, 23, "past the cut corner"]] as const) assert.equal(down(x, z).touch!.on, "sea", where);
    assert.ok(down(62, 0).position[1] < on.position[1] - 3, "the sea is lower than the deck");
    assert.ok(onDeck(field, 0, 22) && !onDeck(field, 0, 24));
    const turnedShip = { ...field, along: [0, 1] as const };
    assert.ok(onDeck(turnedShip, 0, 32) && !onDeck(turnedShip, 32, 0), "the deck lies as the ship does");
    const over = advance(field, on, { steer: [1, 0], power: 1 }, HELPS.both);
    assert.equal(over, on, "after that nothing moves it");
  });

  test("a leaning craft meets the deck with its foot first", () => {
    const straight = clearance(field, at(60));
    assert.ok(clearance(field, at(60, { lean: [0.2, 0] })) < straight - 1);
  });
});

describe("the score", () => {
  const perfect: Touch = { on: "deck", speed: 1, down: 1, side: 0, distance: 0.5, tilt: 0.2, left: 6_000, burned: 14 };

  test("is a hundred for a landing with nothing wrong, and falls evenly with each thing that counts", () => {
    assert.equal(MEASURES.reduce((sum, key) => sum + POINTS[key].most, 0), 100);
    assert.deepEqual(scoreOf(perfect, falcon), { result: "landed", loss: null, total: 100, points: { speed: 40, distance: 25, tilt: 20, left: 15 }, touch: perfect });
    assert.equal(scoreOf({ ...perfect, speed: 6 }, falcon).points.speed, 20);
    assert.equal(scoreOf({ ...perfect, distance: 13.5 }, falcon).points.distance, 13);
    assert.equal(scoreOf({ ...perfect, tilt: 5.25 }, falcon).points.tilt, 10);
    assert.equal(scoreOf({ ...perfect, left: 1_000 }, falcon).points.left, 3);
    for (const key of MEASURES) {
      const { best, none } = POINTS[key];
      let last = Infinity;
      for (let i = 0; i <= 10; i++) {
        const { points, total } = scoreOf({ ...perfect, [key]: best + ((none - best) * i) / 10 }, falcon);
        assert.ok(points[key] <= last, key);
        assert.equal(total, points.speed + points.distance + points.tilt + points.left);
        last = points[key];
      }
    }
  });

  test("a craft that is lost gets nothing for its tilt or its propellant, and one that missed gets nothing at all", () => {
    assert.equal(scoreOf({ ...perfect, speed: LIMITS.speed }, falcon).result, "landed");
    const fast = scoreOf({ ...perfect, speed: LIMITS.speed + 0.1 }, falcon);
    assert.deepEqual([fast.result, fast.points.tilt, fast.points.left, fast.points.distance], ["too-fast", 0, 0, 25]);
    const over = scoreOf({ ...perfect, tilt: LIMITS.tilt + 0.1 }, falcon);
    assert.deepEqual([over.result, over.points.tilt, over.points.left, over.points.speed], ["tipped", 0, 0, 40]);
    const edge = scoreOf({ ...perfect, on: "edge" }, falcon);
    assert.deepEqual([edge.result, edge.points.tilt, edge.points.left, edge.points.speed], ["edge", 0, 0, 40]);
    assert.deepEqual([scoreOf({ ...perfect, on: "sea" }, falcon).result, scoreOf({ ...perfect, on: "sea" }, falcon).total], ["missed", 0]);
    assert.ok(fast.total < scoreOf({ ...perfect, speed: LIMITS.speed }, falcon).total);
  });
});

describe("what is said on the way down", () => {
  const sides = sidesFrom(0);
  const [right, away] = [sides.right, sides.away];
  const scale = ([x, y]: Pair, n: number): Pair => [x * n, y * n];
  const said = (fly: Fly, lands: Pair = [0, 0], help: Help = HELPS.none) => adviceAt(field, fly, lands, sides, help);

  test("the most urgent thing comes first", () => {
    assert.deepEqual(said(at(300, { velocity: [0, -150, 0] })), { say: "fast" });
    const light = at(1_000, { velocity: [0, -170, 0] });
    assert.ok(needed(field, light) > 0.78 && needed(field, light) < 1, `${needed(field, light)}`);
    assert.deepEqual(said(light, scale(right, 400)), { say: "light" });
    assert.deepEqual(said({ ...light, power: 0.4 }), { say: "more" });
    assert.deepEqual(said({ ...light, power: needed(field, light) }), { say: "good" });
    assert.deepEqual(said(at(200, { velocity: [0, 3, 0] })), { say: "up" });
    assert.deepEqual(said(at(100, { velocity: [0, -5, 0], lean: [0.2, 0], power: 0.5 })), { say: "lean" });
  });

  test("nothing about the power while the computer gives it", () => {
    assert.deepEqual(said(at(300, { velocity: [0, -150, 0] }), [0, 0], HELPS.power), { say: "good" });
  });

  test("the four sides are the reader's own", () => {
    const high = at(4_000, { velocity: [0, -150, 0] });
    for (const [way, side] of [[right, "right"], [scale(right, -1), "left"], [away, "away"], [scale(away, -1), "near"]] as const) {
      const far = said(high, scale(way, 200));
      assert.equal(far.say, `far-${side}`);
      near(far.metres!, 200, 1e-9);
      assert.deepEqual(said(at(90, { velocity: [way[0] * 6, -5, way[1] * 6], power: 0.5 })), { say: `drift-${side}` });
    }
    assert.deepEqual(said(high, scale(right, NEAR - 1)), { say: "good" });
  });
});

describe("the picture", () => {
  const LENGTH = 42;

  test("has the craft over the deck, both inside it, all the way down, on a wide screen and on a phone", () => {
    for (const side of [0, 77, 200])
      for (const [aspect, covered] of [[1.78, [0, 0]], [1.2, [0, 0]], [0.83, [0.18, 0.04]], [2.4, [0, 0]]] as const) {
        let fly = start;
        for (let i = 0; !fly.touch; i++) {
          if (i % 30 === 0) {
            const gap = clearance(field, fly);
            const nose = noseOf(field, fly);
            const shot = shotOf({ at: fly.position, nose, gap, view: VIEWS.deck, length: LENGTH, pivot: field.pivot, side, aspect, covered, aside: 0 });
            const where = `side ${side}, ${aspect} wide, ${gap.toFixed(0)} m up`;
            const [top, foot] = [LENGTH - field.pivot, -field.pivot].map((up) => onPicture(shot, aspect, [nose[0] * up, nose[1] * up, nose[2] * up])) as [ReturnType<typeof onPicture>, ReturnType<typeof onPicture>];
            for (const end of [top, foot]) assert.ok(end.ahead && end.x > 0.02 && end.x < 0.98 && end.y > covered[0] + 0.02 && end.y < 0.98, `${where}: the craft at ${end.x.toFixed(2)}, ${end.y.toFixed(2)}`);
            assert.ok(top.y < foot.y, `${where}: upside down`);
            const deck = onPicture(shot, aspect, [-fly.position[0], falcon.stands.deck - fly.position[1], -fly.position[2]]);
            assert.ok(deck.ahead && deck.x > 0.1 && deck.x < 0.9 && deck.y > 0.6 && deck.y < 0.9, `${where}: the deck at ${deck.x.toFixed(2)}, ${deck.y.toFixed(2)}`);
            assert.ok(shot.fov >= 39.9 && shot.fov <= 85, `${where}: ${shot.fov}`);
          }
          fly = advance(field, fly, { steer: home(fly), power: 0 }, HELPS.both);
        }
      }
  }, 60_000);

  test("left on the picture is the same left at every height, and away is up", () => {
    for (const side of [0, 90, 135, 300]) {
      const { right, away } = sidesFrom(side);
      near(Math.hypot(...right), 1, 1e-9);
      near(right[0] * away[0] + right[1] * away[1], 0, 1e-9);
      for (const height of [40, 300, 5_000]) {
        const shot = shotOf({ at: [0, height, 0], nose: [0, 1, 0], gap: height, view: VIEWS.deck, length: LENGTH, pivot: 20, side, aspect: 1.6, covered: [0, 0], aside: 0 });
        const put = ([x, z]: Pair) => onPicture(shot, 1.6, [x * 10, 0, z * 10]);
        assert.ok(put(right).x > put([-right[0], -right[1]]).x + 0.01);
        assert.ok(put(away).y < put([-away[0], -away[1]]).y);
      }
    }
  });

  test("the craft makes room for the score by moving to the left, and stays as high", () => {
    const scene = { at: [0, 25, 0], nose: [0, 1, 0], gap: 0, view: VIEWS.deck, length: LENGTH, pivot: 20, side: 137, aspect: 1.6, covered: [0, 0] } as const;
    const [before, after] = [0, 0.2].map((aside) => onPicture(shotOf({ ...scene, aside }), 1.6, [0, 1, 0])) as [ReturnType<typeof onPicture>, ReturnType<typeof onPicture>];
    near(before.x, 0.5, 0.01);
    near(after.x, 0.3, 0.02);
    near(after.y, before.y, 0.03);
  });

  test("a place behind the camera is not ahead of it", () => {
    const shot = { eye: [0, 0, 10], look: [0, 0, 0], up: [0, 1, 0], fov: 90 } as const;
    assert.deepEqual(onPicture(shot, 2, [0, 0, 0]), { x: 0.5, y: 0.5, ahead: true });
    near(onPicture(shot, 2, [10, 0, 0]).x, 0.75, 1e-9);
    near(onPicture(shot, 2, [0, 10, 0]).y, 0, 1e-9);
    assert.equal(onPicture(shot, 2, [0, 0, 20]).ahead, false);
  });
});

describe("the best score", () => {
  const shelf = new Map<string, string>();
  const store = { getItem: (key: string) => shelf.get(key) ?? null, setItem: (key: string, value: string) => void shelf.set(key, value) };
  afterEach(() => {
    vi.unstubAllGlobals();
    shelf.clear();
  });

  test("is kept for each landing and each help, and only a better one takes its place", () => {
    vi.stubGlobal("localStorage", store);
    assert.equal(bestOf("a", "both"), null);
    assert.equal(keepBest("a", "both", 40), true);
    assert.equal(keepBest("a", "both", 40), false);
    assert.equal(keepBest("a", "both", 71), true);
    assert.equal(keepBest("a", "both", 12), false);
    assert.equal(bestOf("a", "both"), 71);
    assert.equal(bestOf("a", "none"), null);
    assert.equal(keepBest("a", "none", 0), true, "nought is a score too");
    assert.equal(bestOf("a", "none"), 0);
    assert.deepEqual(JSON.parse(shelf.get("uchusen-land.best")!), { "a:both": 71, "a:none": 0 });
  });

  test("is kept for each ship, and one from before there was a choice stays with the ship it was flown on", () => {
    vi.stubGlobal("localStorage", store);
    shelf.set("uchusen-land.best", `{"falcon-9:both":87}`);
    assert.deepEqual([bestOf("falcon-9", "both", "ocisly"), bestOf("falcon-9", "both")], [87, 87]);
    for (const ship of ["jrti", "asog", "jrti-2015"]) assert.equal(bestOf("falcon-9", "both", ship), null, ship);
    assert.equal(keepBest("falcon-9", "both", 60, "asog"), true);
    assert.equal(keepBest("falcon-9", "both", 60, "ocisly"), false);
    assert.equal(keepBest("falcon-9", "both", 91, "ocisly"), true);
    assert.deepEqual([bestOf("falcon-9", "both", "asog"), bestOf("falcon-9", "none", "asog"), bestOf("falcon-9", "both", "jrti")], [60, null, null]);
    assert.deepEqual(JSON.parse(shelf.get("uchusen-land.best")!), { "falcon-9:both": 91, "falcon-9:asog:both": 60 });
  });

  test("a browser that refuses to store it still has it until the page closes", () => {
    const no = () => {
      throw new DOMException("no", "SecurityError");
    };
    vi.stubGlobal("localStorage", { getItem: no, setItem: no });
    assert.equal(keepBest("b", "both", 55), true);
    assert.equal(bestOf("b", "both"), 55);
    vi.stubGlobal("localStorage", undefined);
    assert.equal(keepBest("b", "both", 60), true);
    assert.equal(bestOf("b", "both"), 60);
  });

  test("what is stored but makes no sense is left out", () => {
    vi.stubGlobal("localStorage", store);
    for (const kept of ["{", "null", "7", `{"c:both":"99"}`, `{"c:both":4000}`, `{"c:both":-5}`]) {
      shelf.set("uchusen-land.best", kept);
      assert.equal(bestOf("c", "both"), null, kept);
    }
    shelf.set("uchusen-land.best", `{"c:both":33}`);
    assert.equal(bestOf("c", "both"), 33);
  });
});

describe("the words", () => {
  test("the burn countdown only reaches zero when it is time to fire", () => {
    assert.equal(burnText(2 * STEP, false, "en"), "Fire in 0.1 s");
    assert.equal(burnText(STEP, true, "ja"), "点火まで0.1秒");
    assert.equal(burnText(0, true, "en"), "Burn in 0 s");
    assert.equal(burnText(0, false, "en"), "Press W or raise the lever");
    assert.equal(burnText(-2, false, "en"), "Press W or raise the lever");
  });

  test("are the same ones in both languages, with the same places for numbers", () => {
    assert.deepEqual(Object.keys(WORDS.ja).sort(), Object.keys(WORDS.en).sort());
    const places = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(String).sort();
    for (const key of Object.keys(WORDS.en) as WordKey[]) {
      assert.deepEqual(places(WORDS.ja[key]), places(WORDS.en[key]), key);
      assert.ok(WORDS.ja[key].trim(), key);
    }
  });

  test("numbers are said as people read them", () => {
    assert.deepEqual([metresText(5_426, "en"), metresText(7.35, "ja"), metresText(12_400, "en"), metresText(-0.01, "en")], ["5,426 m", "7.4 m", "12 km", "0 m"]);
    assert.deepEqual([paceText(1.5, "en"), paceText(100, "en")], ["5.4 km/h", "360 km/h"]);
    assert.deepEqual([degreesText(0.84, "en"), degreesText(22.5, "en")], ["0.8°", "23°"]);
    assert.deepEqual([kiloText(4_837, "en"), powerText(0, "en"), powerText(0.456, "ja")], ["4,840 kg", "Off", "46%"]);
    assert.equal(measureText("speed", 2, "en"), "7.2 km/h");
    assert.equal(measureText("left", 995, "en"), "1,000 kg");
    assert.equal(adviceText({ say: "far-left", metres: 417 }, "en"), "Too far left: 417 m");
    assert.equal(adviceText({ say: "far-left", metres: 417 }, "ja"), "左に寄りすぎです：417 m");
    assert.equal(adviceText({ say: "good" }, "en"), "On course");
    assert.equal(say("en", "of", { n: 94 }), "94 of 100");
  });
});
