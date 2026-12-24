// The first stage's whole way home in one clock: the computer can fly it from the parting to the deck, and can take it over from a reader at any moment from which it can still be saved.
import { strict as assert } from "node:assert";
import { beforeAll, describe, test } from "vitest";
import { begin, type Fly, leftIn, STEP, timeOf, type Way, wayOf } from "../src/entry/fly.ts";
import { HOMEWARD } from "../src/entry/stages.ts";
import { loadFlightPath } from "../src/flightpath/catalogue.ts";
import { craftAt, type FlightPath } from "../src/flightpath/index.ts";
import { landingOf } from "../src/land/landings.ts";
import { fieldOf } from "../src/land/places.ts";
import { groundSpeed, launchOf, begin as leave, type Fly as Rising, advance as rise, secondsOf } from "../src/launch/fly.ts";
import { wishAt } from "../src/launch/guide.ts";
import { ALONE, type Ask, askOf, goOn, type Help, type Home, homeFrom, homeOf, THINKS } from "../src/mission/home.ts";
import { planOf } from "../src/mission/plan.ts";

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
  test("the computer flies it from the parting to the deck, as long as the real one took", () => {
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

describe("from the pad", () => {
  const plan = planOf();
  /** The computer's launch, with its nose so many degrees farther over than it wants: what it was when the stages parted, and at its end. */
  const launched = (over: number): { parts: Rising; ends: Rising } => {
    const { latitude, longitude, height } = craftAt(path, "stack", 0);
    const launch = launchOf(plan.rocket, { latitude, longitude, height }, path.shipOnStack);
    let fly = leave(launch);
    let parts = fly;
    while (!fly.end) {
      if (fly.stage === 1) parts = fly;
      const wish = wishAt(launch, fly);
      if (fly.stage === 1) wish.tilt += ((over * Math.PI) / 180) * Math.min(1, secondsOf(fly) / 60);
      fly = rise(launch, fly, { tilt: 0, power: 1, drop: false }, { tilt: true, power: true }, wish);
    }
    return { parts, ends: fly };
  };
  const homeAfter = ({ position, velocity, ...parts }: Rising): Home => {
    const own = { ...wayOf(plan.stage, way.field, path), parted: secondsOf({ position, velocity, ...parts }) };
    let home = homeFrom({ ...begin(own, path), position, velocity });
    let now = NOTHING;
    for (let i = 0; !home.end; i++) {
      if (i % THINKS === 0) now = askOf(own, home);
      home = goOn(own, path, home, now, ALONE);
    }
    return home;
  };

  test("both stages come to where they belong: one to orbit, one to the real ship", () => {
    const { parts, ends } = launched(0);
    assert.equal(ends.end, "orbit");
    const real = craftAt(path, "booster", path.parted);
    assert.ok(Math.abs(groundSpeed(parts) - real.speed) < 60, `parts at ${groundSpeed(parts)} m/s, really ${real.speed}`);
    const home = homeAfter(parts);
    assert.equal(home.end, "landed");
    assert.ok(home.land!.touch!.distance < 5);
  });

  test("a launch a little off is still brought home, and one far off misses the ship", () => {
    for (const over of [-3, 1]) assert.equal(homeAfter(launched(over).parts).end, "landed", `${over} degrees`);
    const short = homeAfter(launched(4).parts);
    assert.equal(short.end, "missed");
  });
});
