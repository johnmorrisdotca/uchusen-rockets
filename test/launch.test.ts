// Launching by hand without a page: every flight here is flown step by step with real inputs, from the pad to its end.
import { strict as assert } from "node:assert";
import { describe, test } from "vitest";
import { SOURCES } from "../src/data/sources.ts";
import { loadFlightPath } from "../src/flightpath/catalogue.ts";
import { EQUATOR_M, metresToPlace, RAD } from "../src/flightpath/earth.ts";
import { craftAt } from "../src/flightpath/state.ts";
import { breakupOf, drift, fallingAt, lostAt, onLand, trail } from "../src/launch/breakup.ts";
import { coastAt, coastOf } from "../src/launch/coast.ts";
import { advance, begin, type Fly, groundSpeed, type Help, heightOf, type Input, type Launch, launchOf, leftNow, massOf, orbitOf, secondsOf, turnBack } from "../src/launch/fly.ts";
import { roundAt, wishAt } from "../src/launch/guide.ts";
import { type Advice, adviceAt, busyAt, MEASURES, POINTS, type Reason, reasonOf, scoreOf } from "../src/launch/judge.ts";
import { Live } from "../src/launch/live.ts";
import { drawOrbit, wayRound } from "../src/launch/orbit.ts";
import { LAUNCH_ROCKETS } from "../src/launch/rockets.ts";
import { adviceOf, clockText, pointText, reasonText, valueText, WORDS } from "../src/launch/words.ts";
import { length } from "../src/physics/vector.ts";
import { frameAt, turned } from "../src/replay/place.ts";
import { WORLD } from "../src/replay/world.ts";
import { loadRocket } from "../src/replay/vehicles.ts";

const [ROCKET] = LAUNCH_ROCKETS;
const REAL = await loadFlightPath(ROCKET.flight);
const STOOD = craftAt(REAL, "stack", 0);
const LAUNCH: Launch = launchOf(ROCKET, { latitude: STOOD.latitude, longitude: STOOD.longitude, height: STOOD.height }, REAL.shipOnStack);
const HELP = { both: { tilt: true, power: true }, tilt: { tilt: true, power: false }, power: { tilt: false, power: true }, none: { tilt: false, power: false } } as const satisfies Record<string, Help>;

type Hand = (fly: Fly) => Partial<Input>;
interface Flown {
  fly: Fly;
  said: Set<Advice>;
  /** The seconds in which the clock would run at 1x. */
  busy: number[];
}
const flown = (help: Help, hand: Hand = () => ({}), each: (was: Fly, fly: Fly) => void = () => undefined): Flown => {
  let fly = begin(LAUNCH);
  let wish = wishAt(LAUNCH, fly);
  const said = new Set<Advice>();
  const busy: number[] = [];
  while (!fly.end && fly.n < 60_000) {
    const was = fly;
    fly = advance(LAUNCH, was, { tilt: 0, power: 1, drop: false, ...hand(was) }, help, wish);
    each(was, fly);
    if (fly.n % 6 === 0) {
      wish = wishAt(LAUNCH, fly);
      said.add(adviceAt(LAUNCH, fly, wish));
    }
    if (fly.n % 30 === 0 && busyAt(LAUNCH, fly)) busy.push(fly.n / 30);
  }
  return { fly, said, busy };
};
const empty = (fly: Fly): boolean => fly.stage === 1 && fly.left[0] <= 0;
/** Leans to the angles of a table, degrees by seconds, and drops the empty stage. */
const lean = (table: readonly (readonly [number, number])[], early = 0): Hand => (fly) => {
  const t = secondsOf(fly) + early;
  const k = Math.max(1, table.findIndex(([at]) => t < at) < 0 ? table.length - 1 : table.findIndex(([at]) => t < at));
  const [[from, low], [to, high]] = [table[k - 1]!, table[k]!];
  const off = (low + (high - low) * Math.min(1, Math.max(0, (t - from) / (to - from)))) * RAD - fly.tilt;
  return { tilt: Math.abs(off) < RAD ? 0 : Math.sign(off), drop: empty(fly) };
};
const STEADY = [[0, 0], [20, 3], [60, 30], [100, 55], [150, 68], [300, 78], [460, 92]] as const;
const near = (a: number, b: number, off: number, what = "") => assert.ok(Math.abs(a - b) <= off, `${what} ${a} is not within ${off} of ${b}`);

describe("the rocket", () => {
  test("every figure of it names a source that is in the list", () => {
    const figures = [ROCKET.first, ROCKET.second].flatMap(({ empty: dry, propellant, least }) => [dry, propellant, least]).concat([ROCKET.fairing, ROCKET.payload, ROCKET.coasts, ROCKET.real.low, ROCKET.real.high] as never);
    assert.equal(figures.length, 11);
    for (const { value, source } of figures) assert.ok(value > 0 && Object.hasOwn(SOURCES, source), source);
  });

  test("on the pad it has all of its mass, and it leaves only when its engines are stronger than its weight", () => {
    const start = begin(LAUNCH);
    near(massOf(LAUNCH, start), 25_600 + 395_700 + 3_900 + 92_670 + 1_700 + 15_600, 1e-6);
    near(groundSpeed(start), 0, 1e-9);
    assert.equal(leftNow(start), 395_700);
    let fly = start;
    for (let i = 0; i < 300; i++) fly = advance(LAUNCH, fly, { tilt: 1, power: 0.6, drop: true }, HELP.none, wishAt(LAUNCH, fly));
    assert.deepEqual([fly.held, fly.stage, fly.tilt, fly.end], [true, 1, 0, null], "it moved with too little power");
    near(heightOf(fly), LAUNCH.pad.height, 0.01);
    near(groundSpeed(fly), 0, 1e-6);
    assert.equal(adviceAt(LAUNCH, fly, wishAt(LAUNCH, fly)), "power");
  });
});

test("the camera counts the upper stage's nozzle with it, which hangs under its tank", async () => {
  const { pieces, hangs } = (await loadRocket("falcon-9", "block-5")).ship;
  const lowest = Math.min(...pieces.flatMap((one) => (one.kind === "lathe" ? one.profile.map(([, y]) => y) : [])));
  assert.ok(lowest < -2 && hangs! >= -lowest && hangs! < -lowest + 1, `${hangs} m, and the nozzle ends ${lowest} m down`);
});

describe("to orbit", () => {
  const helped = flown(HELP.both);

  test("with both helps and no hand on it, it reaches a real orbit, and what it says on the way is what comes next", () => {
    const { fly, said, busy } = helped;
    assert.equal(fly.end, "orbit");
    const { low, high, e } = orbitOf(fly);
    assert.ok(low >= ROCKET.orbit.least && high < 400_000 && e < 0.02, `${low} ${high} ${e}`);
    near(groundSpeed(fly), 7_500, 100);
    near(fly.parted!, 155, 5, "the stages part");
    assert.ok(fly.bared! > fly.parted! && fly.left[1] > 4_000);
    assert.ok(fly.worst.push > 15_000 && fly.worst.push < 36_000, `${fly.worst.push} Pa`);
    for (const advice of ["up", "lean", "first", "drop", "coast", "second", "nearly", "off"] as const) assert.ok(said.has(advice), `${advice} is never said`);
    for (const advice of ["bend", "less", "dry", "falls"] as const) assert.ok(!said.has(advice), `${advice} is said`);
    assert.ok(busy.includes(12) && busy.includes(Math.round(fly.parted!) - 4) && busy.includes(Math.floor(secondsOf(fly))), "the clock is not back to 1x for a thing to do");
    assert.ok(!busy.includes(60) && !busy.includes(300) && busy.length < 60, `${busy.length} s at 1x`);
  });

  test("it keeps going round: half an hour later it is as high as its orbit says", () => {
    const { position, velocity } = helped.fly;
    const { a } = orbitOf(helped.fly);
    const way = wayRound({ position, velocity });
    for (const [x, y] of way) assert.ok(Math.hypot(x, y) > EQUATOR_M + ROCKET.orbit.least - 1_000);
    near(way[0]![1], length(position), 1, "the picture starts at the rocket");
    near(2 * Math.PI * Math.sqrt(a ** 3 / 3.986004418e14), 5_360, 60, "seconds once round");
    near(roundAt(200_000), 7_784, 5);
  });

  test("by hand alone too, with less points for a lopsided orbit", () => {
    const { fly } = flown(HELP.none, (was) => ({ ...lean(STEADY)(was), power: orbitOf(was).low > ROCKET.orbit.least ? 0 : 1 }));
    assert.equal(fly.end, "orbit");
    const [mine, best] = [scoreOf(LAUNCH, fly), scoreOf(LAUNCH, helped.fly)];
    assert.ok(best.total >= 90 && mine.total < best.total && mine.total > 20, `${mine.total} and ${best.total}`);
    for (const score of [mine, best]) assert.equal(score.total, MEASURES.reduce((sum, key) => sum + score.points[key], 0));
    assert.equal(MEASURES.reduce((sum, key) => sum + POINTS[key].most, 0), 100);
  });

  test("the same hand at the same steps gives the same flight", () => {
    assert.deepEqual(flown(HELP.tilt, (was) => ({ tilt: was.n % 90 < 9 ? 0.3 : 0, drop: empty(was) })).fly, flown(HELP.tilt, (was) => ({ tilt: was.n % 90 < 9 ? 0.3 : 0, drop: empty(was) })).fly);
  });
});

describe("today's flight, number for number", () => {
  // the same to twelve figures: another machine's sine may differ in the last one or two
  const plain = ({ n, position, velocity, tilt, left, worst, parted, bared, end }: Fly) => [n, ...[...position, ...velocity, tilt, ...left, worst.strain, worst.push, parted ?? 0, bared ?? 0].map((x) => Number(x.toPrecision(12))), end];

  test("with both helps", () => {
    assert.deepEqual(plain(flown(HELP.both).fly), [13_944, 2055103.0815, -4837135.44233, 3955767.26084, 4786.52846794, 5000.77916796, 3633.4471458, 1.59136510508, 0, 6357.00021817, 0.596420686325, 29821.0343163, 154.566666667, 190.3, "orbit"]);
  });
  test("with the power by hand", () => {
    assert.deepEqual(plain(flown(HELP.tilt, (was) => ({ drop: empty(was) })).fly), [14_379, 2159805.93934, -4723062.79624, 4036993.00384, 5293.84709462, 5814.96443476, 3970.02897755, 1.62109157420, 0, 0, 0.744652596422, 37232.6298211, 147.933333333, 185.433333333, "orbit"]);
  });
  test("leaned over until it breaks", () => {
    assert.deepEqual(plain(flown(HELP.power, ({ n }) => ({ tilt: n > 270 && n < 600 ? 0.5 : 0 })).fly), [1_030, 932827.143275, -5530130.95166, 3033395.56684, 502.134631634, -30.9482968875, 154.422971294, 0.382808882604, 305354.712324, 92670, 1.002345215, 20207.3800583, 0, 0, "broke"]);
  });
});

describe("the lever", () => {
  test("is the most power the engines may give, with every help: the computer only takes some off", () => {
    for (const help of Object.values(HELP)) {
      flown(help, (was) => ({ ...lean(STEADY)(was), power: was.stage === 1 ? 0.8 : 0.9 }), (was, fly) =>
        // it takes a moment to go down to the lever's place
        assert.ok(fly.power <= Math.max(was.stage === 1 ? 0.8 : 0.9, was.power) + 1e-9, `${fly.power} at ${secondsOf(fly)} s`));
    }
    const least = { both: 1, tilt: 1 };
    for (const name of ["both", "tilt"] as const) flown(HELP[name], undefined, (_, { power, push }) => {
      if (push > 28_000) least[name] = Math.min(least[name], power);
    });
    assert.ok(least.both < 0.95 && least.tilt === 1, JSON.stringify(least));
  });

  test("at its lower end the engine is off, and it can be lit again", () => {
    let lit = 0;
    const { fly } = flown(HELP.tilt, (was) => {
      const t = secondsOf(was);
      if (t > 215 && t < 220) assert.equal(was.power, 0);
      if (t > 226 && was.power > 0.9) lit++;
      return { drop: empty(was), power: (t > 210 && t < 222) || orbitOf(was).low > 160_000 ? 0 : 1 };
    });
    assert.ok(lit > 0);
    assert.equal(fly.end, "orbit");
  });
});

describe("what goes wrong", () => {
  const cases: readonly [string, Help, Hand, Fly["end"], Reason][] = [
    ["the engines cut soon after the start", HELP.none, (was) => ({ power: secondsOf(was) > 14 ? 0 : 1 }), "fell", "weak"],
    ["over hard in thick air", HELP.none, (was) => ({ tilt: secondsOf(was) > 40 ? 1 : 0 }), "broke", "bent"],
    ["straight up all the way", HELP.none, (was) => ({ drop: empty(was) }), "dry", "steep"],
    ["the empty stage kept", HELP.none, lean(STEADY), "back", "kept"],
    ["the engine off too soon", HELP.tilt, (was) => ({ drop: empty(was), power: secondsOf(was) > 330 ? 0 : 1 }), "back", "stopped"],
  ];
  for (const [what, help, hand, end, reason] of cases)
    test(`${what}: ${end}, because of "${reason}"`, () => {
      const { fly } = flown(help, end === "back" && reason === "kept" ? (was) => ({ ...hand(was), drop: false }) : hand);
      assert.equal(fly.end, end, JSON.stringify(fly));
      assert.equal(reasonOf(LAUNCH, fly, help), reason);
      const score = scoreOf(LAUNCH, fly);
      assert.equal(score.total, 0);
      assert.ok(score.reached >= 0 && score.reached < 1);
      assert.equal(advance(LAUNCH, fly, { tilt: 1, power: 1, drop: true }, help, wishAt(LAUNCH, fly)), fly, "it goes on after its end");
    });

  test("falling back tail first is not being bent", () => {
    const { fly } = flown(HELP.none, (was) => ({ power: secondsOf(was) > 20 ? 0 : 1 }));
    assert.deepEqual([fly.end, fly.worst.strain < 0.5], ["fell", true]);
  });

  test("full power low down without help pushes harder than with it", () => {
    const [helped, alone] = [flown(HELP.both).fly, flown(HELP.tilt, (was) => ({ drop: empty(was), power: orbitOf(was).low > 160_000 ? 0 : 1 })).fly];
    assert.ok(alone.worst.push > helped.worst.push + 1_000, `${alone.worst.push} and ${helped.worst.push}`);
  });

  test("it says why, from what the flight was", () => {
    const { fly } = flown(HELP.both);
    const lost = (over: Partial<Fly>): Reason => reasonOf(LAUNCH, { ...fly, ...over }, HELP.none);
    assert.equal(lost({ end: "broke", worst: { strain: 1, bent: false, push: 50_000 } }), "pushed");
    assert.equal(lost({ end: "dry", left: [50_000, 0] }), "short");
    assert.equal(lost({ end: "dry", left: [0, 0], parted: 230, top: 200_000 }), "slow");
    assert.equal(lost({ end: "dry", left: [0, 0], top: 120_000 }), "flat");
    assert.equal(lost({ end: "back", stage: 1, left: [90_000, 92_670] }), "stopped");
  });

  test("the pieces come down on land west of the beach, and in the sea east of it", () => {
    const { pad } = LAUNCH;
    for (const [latitude, longitude, land] of [[pad.latitude, pad.longitude, true], [pad.latitude, pad.longitude + 0.02, false], [28.56, -81.2, true], [29.2, -79.9, false], [30.4, -78, false]] as const) assert.equal(onLand(WORLD, latitude, longitude, pad), land, `${latitude} ${longitude}`);
  });

  test("a wreck in the air goes on as it flew and falls, and one on the ground stays", () => {
    for (const [hand, end] of [[(was: Fly) => ({ tilt: secondsOf(was) > 40 ? 1 : 0 }), "broke"], [(was: Fly) => ({ power: secondsOf(was) > 14 ? 0 : 1 }), "fell"]] as const) {
      const { fly } = flown(HELP.none, hand);
      const [latitude, longitude] = metresToPlace(turnBack(fly.position, secondsOf(fly)));
      const breakup = breakupOf(fly, secondsOf(fly), frameAt(latitude / RAD, longitude / RAD, 0), { tall: 48, radius: 1.83, pivot: 20, turn: [0, 0, 0, 1] });
      assert.equal(breakup.down, end === "fell");
      const [soon, late] = [lostAt(breakup, 0.5), lostAt(breakup, 6)];
      assert.equal(soon.chunks.length, 3);
      assert.deepEqual([soon.chunks[0]!.from, soon.chunks[2]!.to], [0, 48]);
      const far = Math.hypot(...drift(breakup, 6));
      const behind = Math.hypot(...trail(breakup, 6));
      if (end === "fell") {
        assert.deepEqual([far, behind], [0, 0]);
        for (const { at } of late.chunks) assert.ok(at[1] >= 1.83, "a part lies under the ground");
      } else {
        assert.ok(far > 100, `${far}`);
        assert.equal(breakup.hits.length, 3);
        assert.ok(Math.min(...breakup.hits) > 6 && breakup.rests < 40, `${breakup.hits} ${breakup.rests}`);
        // every part comes down to the sea, throws up water there and goes under it
        const [at, end] = [Math.max(...breakup.hits), lostAt(breakup, breakup.rests)];
        assert.ok(lostAt(breakup, at + 0.1).chunks.every(({ at: [, y] }) => y < 5), "a part stays in the air");
        assert.ok(end.sea && end.chunks.every(({ at: [, y] }) => y < -5));
        assert.equal(end.bursts.filter(({ kind }) => kind === "water").length, 3);
        assert.equal(fallingAt(breakup, breakup.rests).speed, 0);
        // on land they lie flat, and one burns
        const land = lostAt({ ...breakup, sea: false }, breakup.rests);
        assert.ok(land.fire && land.scar && !land.sea);
        for (const { at: [, y], turn } of land.chunks) assert.ok(Math.abs(y - 1.83) < 1 && Math.abs(turned(turn, [0, 1, 0])[1]) < 0.02, `${y} ${turned(turn, [0, 1, 0])}`);
      }
      assert.ok(end === "fell" || (behind > 0.5 * breakup.wide && behind < breakup.wide), `the fire is ${behind} m behind`);
      assert.ok(breakup.wide > 20 && breakup.lasts > 1);
    }
  });
});

describe("a rocket with nothing left to burn", () => {
  test("falls back whole until the air breaks it, and the whole way is shown in a few seconds", () => {
    const { fly } = flown(HELP.none, (was) => ({ drop: empty(was) }));
    assert.equal(fly.end, "dry");
    const coast = coastOf(LAUNCH, fly);
    const last = coast.falls.at(-1)!;
    assert.ok(coast.breaks);
    assert.ok(heightOf(last) > 20_000 && heightOf(last) < 90_000, `${heightOf(last)}`);
    assert.ok(coast.shown > 3 && coast.shown < 12, `${coast.shown}`);
    assert.ok(last.strain >= 1 && coastAt(coast, coast.shown / 2).fly.strain === 0, "the air load is what breaks it, and in space there is none");
    assert.deepEqual(coastAt(coast, 0).fly.position, fly.position);
    const [end, slow] = [coastAt(coast, coast.shown), coastAt(coast, coast.shown / 2)];
    assert.ok(Math.abs(end.fly.n - last.n) < 1 && end.pace <= 3 && slow.pace > 20, `${end.pace} ${slow.pace}`);
    assert.ok(end.fly.top >= heightOf(slow.fly), "how high it got counts the climb after the engine");
  });

  test("still goes round where its path stays above the thick air", () => {
    const { fly } = flown(HELP.none, (was) => ({ drop: empty(was) }));
    const radius = EQUATOR_M + 145_000;
    const round = { ...fly, position: [radius, 0, 0], velocity: [0, roundAt(145_000), 0] } as unknown as Fly;
    assert.equal(coastOf(LAUNCH, round).breaks, false);
  });
});

describe("the flight as the view reads it", () => {
  test("is the one that is flown: the place, the parting, the fairing, and the stage that falls away", () => {
    const live = new Live(LAUNCH, REAL, [...STOOD.turn] as unknown as [number, number, number, number]);
    live.start(begin(LAUNCH));
    const at = craftAt(live.path, "ship", 0);
    near(at.latitude, STOOD.latitude, 1e-6);
    near(at.height, craftAt(REAL, "ship", 0).height, 0.5);
    let changes = 0;
    const { fly } = flown(HELP.both, undefined, (was, now) => {
      live.follow(was, now);
      if (live.changed) changes++;
      live.changed = false;
      if (now.n % 900) return;
      const seen = craftAt(live.path, "ship", secondsOf(now));
      const [latitude, , height] = metresToPlace(turnBack(now.position, secondsOf(now)));
      near(seen.latitude, latitude / RAD, 0.001, `latitude at ${secondsOf(now)} s`);
      near(seen.height, height, 60, `height at ${secondsOf(now)} s`);
      assert.equal(now.stage === 1 ? craftAt(live.path, "booster", secondsOf(now)).engines : seen.engines, now.power > 0.02 ? (now.stage === 1 ? 9 : 1) : 0);
    });
    assert.equal(changes, 2 + 1, "the start, the parting and the fairing");
    near(live.path.parted!, fly.parted!, 0.05);
    assert.equal(live.path.events[0]!.id, "fairing");
    const dropped = craftAt(live.path, "booster", secondsOf(fly));
    assert.ok(dropped.climb < -500 && dropped.height < 110_000 && dropped.engines === 0, `the first stage does not fall: ${dropped.height} m, ${dropped.climb} m/s`);
    live.real();
    assert.equal(live.path.tracks, REAL.tracks);
  });
});

describe("the small picture and the words", () => {
  test("a path that falls back is under the ground, and one that leaves the Earth is cut", () => {
    const start = begin(LAUNCH);
    assert.ok(wayRound(start).some(([x, y]) => Math.hypot(x, y) < 0.2 * EQUATOR_M));
    assert.equal(wayRound({ position: [7e6, 0, 0], velocity: [100, 0, 0] }).length, 2, "straight up and down");
    const gone = { position: [7e6, 0, 0], velocity: [0, 12_000, 0] } as const;
    assert.equal(orbitOf(gone).high, Number.POSITIVE_INFINITY);
    assert.ok(wayRound(gone).length < 181);
    const strokes: string[] = [];
    const nothing = (): void => undefined;
    const pen = { strokeStyle: "", stroke: () => strokes.push(pen.strokeStyle), beginPath: nothing, arc: nothing, fill: nothing, lineTo: nothing, moveTo: nothing, setLineDash: nothing };
    const c = pen as unknown as CanvasRenderingContext2D;
    drawOrbit(c, 0, 0, 100, { ...start, ...gone }, ROCKET.orbit.least);
    assert.equal(strokes.at(-1), "#6fd08c", "an orbit is green");
    drawOrbit(c, 0, 0, 100, start, ROCKET.orbit.least);
    assert.equal(strokes.at(-1), "#ffd166");
  });

  test("both languages have every word, and no word is left with a gap", () => {
    assert.deepEqual(Object.keys(WORDS.ja).sort(), Object.keys(WORDS.en).sort());
    for (const key of Object.keys(WORDS.en) as (keyof typeof WORDS.en)[]) {
      const gaps = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
      assert.deepEqual(gaps(WORDS.ja[key]), gaps(WORDS.en[key]), key);
    }
    assert.equal(adviceOf("drop", "en"), "Drop the stage now");
    assert.match(reasonText("kept", "ja"), /第1段/);
    assert.deepEqual([pointText(-6_370_000, "en"), pointText(-1, "ja"), pointText(0, "en"), pointText(640, "en"), pointText(200_400, "en"), pointText(Number.POSITIVE_INFINITY, "en")], ["Under the ground", "地面の下", "0 m", "640 m", "200 km", "∞"]);
    assert.deepEqual([clockText(465), valueText("strain", 0.6, "en"), valueText("left", 6_360, "en")], ["7:45", "60%", "6,360 kg"]);
  });
});
