// The first stage's whole way home in one clock: the computer can fly it from stage separation to the deck, and can take it over from a reader at any moment from which it can still be saved.
import { strict as assert } from "node:assert";
import { beforeAll, describe, test } from "vitest";
import { type Fly, leftIn, noseOf, STEP, timeOf, type Way, wayOf } from "../src/entry/fly.ts";
import { HOMEWARD } from "../src/entry/stages.ts";
import { loadFlightPath } from "../src/flightpath/catalogue.ts";
import { craftAt, type FlightPath } from "../src/flightpath/index.ts";
import { landingOf } from "../src/land/landings.ts";
import { fieldOf } from "../src/land/places.ts";
import { groundSpeed, launchOf, secondsOf, waysAt } from "../src/launch/fly.ts";
import { wishAt } from "../src/launch/guide.ts";
import { type Asks, type Craft, type Crew, type Flight, flightOf, goBoth, isOver, type Mind, secondsIn } from "../src/mission/flight.ts";
import { ALONE, type Ask, askOf, goOn, type Help, type Home, homeOf, THINKS } from "../src/mission/home.ts";
import { resultOf } from "../src/mission/judge.ts";
import { planOf } from "../src/mission/plan.ts";
import { add, dot, length, scale, sub } from "../src/physics/vector.ts";

const NOTHING: Ask = { steer: [0, 0], power: 0, turn: false };
const [stage] = HOMEWARD;
let path: FlightPath;
let way: Way;
beforeAll(async () => {
  const landing = landingOf(stage.landing);
  path = await loadFlightPath(landing.flight!);
  way = wayOf(stage, fieldOf(landing, path, [1, 0]), path);
});

/** Flies on to the end, or for so many seconds. */
function flown(from: Home, ask: ((home: Home) => Ask) | null, seconds = 900, help: Help = ALONE): Home {
  let home = from;
  let now = NOTHING;
  for (let i = 0; i < seconds / STEP && !home.end; i++) {
    if (i % THINKS === 0) now = ask ? ask(home) : askOf(way, home);
    home = goOn(way, path, home, now, help);
  }
  return home;
}
const seconds = (home: Home): number => timeOf(way, home.fall) + (home.land?.n ?? 0) / 60;
const spare = (fly: Fly): number => leftIn(way, fly);

describe("the whole way home", () => {
  test("the computer flies it from stage separation to the deck, as long as the real one took", () => {
    const home = flown(homeOf(way, path), null);
    assert.equal(home.end, "landed");
    assert.ok(home.land!.touch!.distance < 5);
    const real = path.tracks[way.field.landing.craft]!.t.at(-1)!;
    assert.ok(Math.abs(seconds(home) - real) < 12, `${seconds(home)} s, really ${real} s`);
  });

  test("the computer takes it over from a reader who has steered it off", () => {
    const upright: Help = { upright: true, power: false };
    // the reader has not turned it round for 170 seconds, or steers hard to one side for 8 in the thick air
    const late = flown(homeOf(way, path), () => NOTHING, 170, upright);
    assert.equal(flown(late, null).end, "landed");
    const well = flown(homeOf(way, path), null, 260);
    const off = flown(well, () => ({ ...NOTHING, steer: [1, 0] }), 8, upright);
    assert.ok(spare(off.fall) > 0);
    assert.equal(flown(off, null).end, "landed");
  });

  test("nobody at the controls loses it on the way", () => {
    const home = flown(homeOf(way, path), () => NOTHING, 900, { upright: false, power: false });
    assert.equal(home.land, null);
    assert.ok(["hot", "broke", "bent"].includes(home.end!));
  });
});

describe("both stages from the pad", () => {
  const plan = planOf();
  const NOBODY: Asks = { up: { tilt: 0, power: 1, drop: false }, home: NOTHING };
  let crew: Crew;
  let own: Way;
  beforeAll(() => {
    const { latitude, longitude, height } = craftAt(path, "stack", 0);
    crew = { path, launch: launchOf(plan.rocket, { latitude, longitude, height }, path.shipOnStack) };
    own = wayOf(plan.stage, way.field, path);
  });
  /** The computer flies both, or the reader the one that `craft` names: as the computer would, but for what `spoil` changes in it. */
  const flies = (spoil: (asks: Asks, now: Flight) => Asks = (asks) => asks, craft: (now: Flight) => Craft = () => "second", help = ALONE): Flight[] => {
    const moments: Flight[] = [flightOf(crew, own)];
    const mind: Mind = { wish: { tilt: 0, power: 1 }, home: NOTHING, own: 0 };
    for (let now = moments[0]!; !isOver(now); moments.push(now)) {
      const { n, up, home } = now;
      if (n % THINKS === 0) {
        if (!up!.end) mind.wish = wishAt(crew.launch!, up!);
        if (home && !home.end) mind.home = askOf(now.way, home);
      }
      now = goBoth(crew, now, craft(now), spoil({ ...NOBODY, home: mind.home }, now), help, mind);
    }
    return moments;
  };
  const partsOf = (moments: Flight[]): number => moments.findIndex(({ home }) => home !== null);

  test("both come to where they belong: one to orbit, one to the real ship, with nearly all of the points", () => {
    const moments = flies();
    const { up, home } = moments.at(-1)!;
    assert.deepEqual([up!.end, home!.end], ["orbit", "landed"]);
    assert.ok(home!.land!.touch!.distance < 5);
    const real = craftAt(path, "booster", path.parted);
    const parts = moments[partsOf(moments) - 1]!.up!;
    assert.ok(Math.abs(groundSpeed(parts) - real.speed) < 60, `parts at ${groundSpeed(parts)} m/s, really ${real.speed}`);
    const { first, second, total } = resultOf(crew.launch!, way.field.landing, up!, home);
    assert.ok(first!.points >= 48 && second.points >= 46 && total === first!.points + second.points, JSON.stringify([first, second, total]));
  });

  test("where the stages part nothing jumps: place, speed, nose, propellant and time go on", () => {
    const moments = flies();
    const k = partsOf(moments);
    const [before, after] = [moments[k - 1]!.up!, moments[k]!];
    const { fall } = after.home!;
    assert.equal(after.way.parted, secondsOf(before));
    assert.ok(Math.abs(secondsIn(after) - timeOf(after.way, fall)) < 1e-6);
    assert.ok(length(sub(sub(fall.position, before.position), scale(before.velocity, STEP))) < 0.1, "its place");
    assert.ok(length(sub(fall.velocity, before.velocity)) < 1);
    const { up, along } = waysAt(crew.launch!, before.position);
    const nose = add(scale(up, Math.cos(before.tilt)), scale(along, Math.sin(before.tilt)));
    assert.ok(dot(noseOf(fall), nose) > 0.9999, `${dot(noseOf(fall), nose)}`);
    assert.equal(spare(fall), plan.keeps);
    assert.equal(fall.burned, 0, "its engines are out");
  });

  test("a launch a little off is still brought home, and one far off misses the ship", () => {
    const over = (degrees: number) => flies((asks, { up }) => ({ ...asks, up: { ...asks.up, tilt: up!.stage === 1 && Math.abs(degrees) > (up!.tilt - wishAt(crew.launch!, up!).tilt) * Math.sign(degrees) * 57.3 ? Math.sign(degrees) * 0.3 : 0 } })).at(-1)!;
    assert.equal(over(-1).home!.end, "landed");
    assert.equal(over(8).home!.end, "missed");
  });

  test("the reader and the computer can change places at any time", () => {
    const { up, home } = flies(undefined, ({ n }) => (n % 200 < 100 ? "first" : "second")).at(-1)!;
    assert.deepEqual([up!.end, home!.end], ["orbit", "landed"]);
  });

  test("a stage that is dropped too soon keeps what was in it, and every such flight comes to an end", () => {
    for (const at of [3, 60, 100]) {
      const moments = flies((asks, { n }) => ({ ...asks, up: { ...asks.up, drop: n === at * 30 } }));
      const { fall } = moments[partsOf(moments)]!.home!;
      assert.ok(spare(fall) > plan.keeps + 50_000, `${spare(fall)} kg after ${at} s`);
      const { up, home } = moments.at(-1)!;
      assert.ok(up!.end !== "orbit" && home!.end !== "landed", `${at} s: ${up!.end}, ${home!.end}`);
      assert.equal(resultOf(crew.launch!, way.field.landing, up!, home).total, 0);
    }
  });

  test("a rocket that is lost before its stages part takes both with it", () => {
    const moments = flies((asks) => ({ ...asks, up: { ...asks.up, tilt: 1 } }));
    const { up, home } = moments.at(-1)!;
    assert.deepEqual([up!.end, home], ["broke", null]);
    assert.deepEqual(resultOf(crew.launch!, way.field.landing, up!, home), { first: null, second: { end: "broke", points: 0 }, total: 0 });
  });
});
