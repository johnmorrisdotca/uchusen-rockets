// The first stage's whole way home in one clock: the computer can fly it from the parting to the deck, and can take it over from a reader at any moment from which it can still be saved.
import { strict as assert } from "node:assert";
import { beforeAll, describe, test } from "vitest";
import { type Fly, leftIn, STEP, timeOf, type Way, wayOf } from "../src/entry/fly.ts";
import { HOMEWARD } from "../src/entry/stages.ts";
import { loadFlightPath } from "../src/flightpath/catalogue.ts";
import type { FlightPath } from "../src/flightpath/index.ts";
import { landingOf } from "../src/land/landings.ts";
import { fieldOf } from "../src/land/places.ts";
import { ALONE, type Ask, askOf, goOn, type Help, type Home, homeOf, THINKS } from "../src/mission/home.ts";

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
