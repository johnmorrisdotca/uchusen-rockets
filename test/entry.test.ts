// The way back of a first stage flown by hand, from where the stages part to where its landing begins: it keeps to the real path and its times with the package's own forces, the computer can fly all of it, each control does one thing, and each way to lose it is found.
import { strict as assert } from "node:assert";
import { beforeAll, describe, test } from "vitest";
import { SOURCES } from "../src/data/sources.ts";
import { advance, airAt, begin, type Fly, type Help, heightOf, type Input, landingFrom, leftIn, noseOf, speedOf, timeOf, type Way, wayOf, windOf } from "../src/entry/fly.ts";
import { comesDown, missOf, pilot, placeOf } from "../src/entry/guide.ts";
import { adviceAt, busyAt, reasonOf } from "../src/entry/judge.ts";
import { HOMEWARD } from "../src/entry/stages.ts";
import { adviceText, WORDS } from "../src/entry/words.ts";
import { loadFlightPath } from "../src/flightpath/catalogue.ts";
import { craftAt, type FlightPath } from "../src/flightpath/index.ts";
import { begin as beginLanding, advance as land, comesDown as landsAt } from "../src/land/fly.ts";
import { scoreOf } from "../src/land/judge.ts";
import { landingOf } from "../src/land/landings.ts";
import { type Field, fieldOf } from "../src/land/places.ts";
import { dot, length } from "../src/physics/vector.ts";
import { frameAt, into } from "../src/replay/place.ts";

const near = (a: number, b: number, off: number, what = "") => assert.ok(Math.abs(a - b) <= off, `${what} ${a} is not within ${off} of ${b}`);
const NOTHING: Input = { steer: [0, 0], power: 0, turn: false };
const HOLDS: Help = { upright: true, power: false };

const [stage] = HOMEWARD;
let path: FlightPath;
let field: Field;
let way: Way;
let start: Fly;
/** The computer's whole flight, second by second. */
const whole: Fly[] = [];

/** Flies to the end, or until a time after liftoff, with what the pilot asks for five times a second. */
function flown(ask: (fly: Fly) => Input, { from = start, until = 900, help = HOLDS, every = null as ((fly: Fly) => void) | null } = {}): Fly {
  let fly = from;
  let input = NOTHING;
  while (!fly.end && timeOf(way, fly) < until) {
    if (fly.n % 6 === 0) input = ask(fly);
    if (fly.n % 30 === 0) every?.(fly);
    fly = advance(way, fly, input, help, 0);
  }
  return fly;
}

beforeAll(async () => {
  const landing = landingOf(stage.landing);
  path = await loadFlightPath(landing.flight!);
  field = fieldOf(landing, path, [1, 0]);
  way = wayOf(stage, field, path);
  start = begin(way, path);
  whole.push(flown((fly) => pilot(way, fly), { every: (fly) => whole.push(fly) }));
});
const last = (): Fly => whole.at(-1)!;
const atTime = (t: number): Fly => whole.find((fly) => timeOf(way, fly) >= t)!;

describe("the way back", () => {
  test("starts where the stages part on the real path, nose first", () => {
    const real = craftAt(path, field.landing.craft, path.parted);
    near(heightOf(start), real.height, 1, "the height");
    near(speedOf(start), real.speed, 0.5, "the speed");
    assert.ok(dot(noseOf(start), windOf(start.position, start.velocity)) / speedOf(start) > 0.999);
    assert.ok(stage.engines.source in SOURCES);
  });

  test("the computer flies all of it as the real one went: path, speeds and times", () => {
    assert.equal(last().end, "landing");
    for (const t of [200, 260, 320, 375, 390, 400, 415, 430, 445, 460]) {
      const fly = atTime(t);
      const real = craftAt(path, field.landing.craft, timeOf(way, fly));
      const there = into(field.home, frameAt(real.latitude, real.longitude, real.height).at);
      const off = placeOf(way, fly).map((one, i) => one - there[i]!);
      // about a second of its way where it is fastest in the air, after more than 500 km
      assert.ok(Math.hypot(...off) < 1_100, `${Math.hypot(...off)} m off at ${t} s`);
      near(speedOf(fly), real.speed, 35, `the speed at ${t} s`);
    }
    const burns = whole.filter((fly) => fly.power > 0).map((fly) => timeOf(way, fly));
    near(burns[0]!, stage.burn[0], 2, "the start of the burn");
    near(burns.at(-1)!, stage.burn[1], 2, "its end");
    near(timeOf(way, last()), path.tracks[field.landing.craft]!.t.at(-1)! - field.landing.from, 5, "the start of the landing");
  });

  test("ends where the landing begins, and the landing goes on from there to the deck", () => {
    const from = landingFrom(way, last(), path);
    const real = beginLanding(field, path);
    near(Math.hypot(from.position[0] - real.position[0], from.position[2] - real.position[2]), 0, 150, "beside the real place");
    near(Math.hypot(...from.velocity), Math.hypot(...real.velocity), 15, "the speed");
    near(from.mass, field.landing.start, 600, "the mass");
    near(length(noseOf(last())), 1, 1e-9);
    let fly = from;
    let steer: readonly [number, number] = [0, 0];
    while (!fly.touch) {
      if (fly.n % 6 === 0) steer = landsAt(field, fly).map((one) => Math.max(-1, Math.min(1, -one / 60))) as unknown as [number, number];
      fly = land(field, fly, { steer, power: 0 }, { upright: true, power: true });
    }
    assert.equal(scoreOf(fly.touch, field.landing).result, "landed");
  });

  test("the same inputs give the same flight", () => {
    assert.deepEqual(flown((fly) => pilot(way, fly)), last());
  });
});

describe("the controls", () => {
  test("steering pushes it to the side that was asked for, in the air and in the burn", () => {
    for (const t of [390, 425, 450]) {
      const from = atTime(t);
      const power = from.power;
      const [right, along] = missOf(way, from);
      for (const [k, steer] of [[0, [1, 0]], [0, [-1, 0]], [1, [0, 1]], [1, [0, -1]]] as const) {
        const to = missOf(way, flown(() => ({ ...NOTHING, power, steer }), { from, until: timeOf(way, from) + 4 }));
        const still = missOf(way, flown(() => ({ ...NOTHING, power }), { from, until: timeOf(way, from) + 4 }));
        assert.ok((to[k] - still[k]) * steer[k] > 20, `at ${t} s, steer ${steer}: ${to[k] - still[k]} m from ${right}, ${along}`);
      }
    }
  });

  test("a burn brings the place where it comes down back towards the ship", () => {
    const from = atTime(382);
    const later = flown(() => ({ ...NOTHING, power: stage.power }), { from, until: 390 });
    assert.ok(missOf(way, later)[1] < missOf(way, from)[1] - 1_500);
    assert.ok(leftIn(way, later) < leftIn(way, from));
  });

  test("the mark stays where it is while nothing is done", () => {
    const [a, b] = [comesDown(way, atTime(250)), comesDown(way, atTime(370))];
    near(Math.hypot(a[0] - b[0], a[1] - b[1]), 0, 250);
  });

  test("once asked to turn round it goes on by itself, and the help does it alone", () => {
    const asked = flown((fly) => ({ ...NOTHING, turn: fly.n < 10 }), { until: 250 });
    assert.ok(asked.round < 0.01);
    assert.equal(flown(() => NOTHING, { until: 250 }).round, Math.PI);
    assert.ok(flown(() => NOTHING, { until: 250, help: { upright: true, power: true } }).round < 0.01);
  });
});

describe("how it is lost", () => {
  test("without the burn it gets too hot, and without the turn too", () => {
    const cold = flown((fly) => ({ ...pilot(way, fly), power: 0 }));
    assert.equal(cold.end, "hot");
    assert.equal(reasonOf(way, cold), "unburned");
    near(heightOf(cold), 37_000, 3_000);
    const nose = flown((fly) => ({ ...pilot(way, fly), power: 0, turn: false }));
    assert.notEqual(nose.end, "landing");
    assert.equal(reasonOf(way, nose), "unturned");
  });

  test("leaning far over where the air is thick breaks it", () => {
    const bent = flown(() => ({ ...NOTHING, steer: [1, 0] }), { from: atTime(420), help: { upright: false, power: false } });
    assert.equal(bent.end, "bent");
    assert.equal(reasonOf(way, bent), "leaned");
  });

  test("a burn that never stops leaves nothing for the landing", () => {
    const dry = flown((fly) => ({ ...pilot(way, fly), steer: [0, 0], power: fly.burned > 0 || pilot(way, fly).power > 0 ? 1 : 0 }));
    assert.equal(leftIn(way, dry), 0);
  });

  test("the real way stays well inside what it stands", () => {
    const { limits } = stage;
    assert.ok(last().worst.strain < 0.85);
    // the replay's own speeds and heights, with the same formulas
    const track = path.tracks[field.landing.craft]!;
    for (let t = path.parted; t < track.t.at(-1)! - field.landing.from; t += 2) {
      const real = craftAt(path, field.landing.craft, t);
      const { push, heat } = airAt(way, real.height, real.speed);
      assert.ok(push < limits.push * 0.8 && heat < limits.heat * 0.7, `${push} Pa and ${heat} W/m² at ${t} s`);
    }
  });
});

describe("what is said", () => {
  test("each step is said when it is due, and the clock is slow then", () => {
    const say = (fly: Fly) => adviceAt(way, fly, missOf(way, fly)).say;
    assert.equal(say(start), "turn");
    assert.equal(say(atTime(175)), "turns");
    assert.equal(say(atTime(300)), "wait");
    assert.equal(say(atTime(375)), "ready");
    assert.equal(say(atTime(390)), "burn");
    assert.equal(say(flown(() => NOTHING, { from: atTime(375), until: 384 })), "light");
    assert.equal(say({ ...atTime(390), position: atTime(399).position, velocity: atTime(415).velocity }), "stop");
    assert.match(say(atTime(405)), /^far-/);
    assert.equal(say(atTime(455)), "good");
    for (const [t, busy] of [[158, true], [300, false], [375, true], [390, true], [420, false], [457, true]] as const) assert.equal(busyAt(way, atTime(t)), busy, `${t} s`);
  });

  test("the words are there in both languages, and no gap in them is left open", () => {
    assert.deepEqual(Object.keys(WORDS.ja), Object.keys(WORDS.en));
    for (const language of ["en", "ja"] as const)
      for (const fly of whole) {
        const text = adviceText(adviceAt(way, fly, missOf(way, fly)), language);
        assert.ok(text && !text.includes("{"), text);
      }
  });
});
