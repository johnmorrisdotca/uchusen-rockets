// The flight paths: every sourced point is met, nothing jumps, nothing goes under the ground, and each ends as its flight did.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { describe, test } from "vitest";
import { metresToPlace, placeToMetres, RAD } from "../src/flightpath/earth.ts";
import { craftAt, emptyState, FLIGHT_PATHS, type FlightPath, type FlightPathId, loadFlightPath, type Vehicle } from "../src/flightpath/index.ts";
import { FLIGHT_LOG } from "../src/data/flight-log.ts";
import { TOWER_HEIGHT } from "../src/data/tower.ts";
import { elementsOf } from "../src/physics/index.ts";
import { add, dot, frameAt, turned } from "../src/replay/place.ts";
import { missesOfPath, readingsOf } from "../scripts/flightpath/flight.ts";
import { FLIGHTS } from "../scripts/flightpath/flights.ts";

/** What each flight's sources say of its orbit and its ends, written out here again so that the facts file is not checked against itself. Heights are from the equator's radius. */
const KNOWN: Partial<Record<FlightPathId, { cutoff?: { at: number; high: number; low: number; inclination: number; within: number }; orbit?: { low: number; high: number; from: number; to: number }; ship?: { latitude: number; longitude: number; within: number }; booster?: { latitude: number; longitude: number; within: number }; pads?: Readonly<Record<string, readonly [latitude: number, longitude: number]>>; ends?: Readonly<Record<string, number>>; top?: readonly [vehicle: Vehicle, km: number, within: number]; /** Heights are given as "about", km: how far off they may be. */ about?: number }>> = {
  "starship-flight-16": { cutoff: { at: 800, high: 278, low: -40, inclination: 30.5, within: 8 }, orbit: { low: 264, high: 275, from: 1600, to: 77_700 }, ship: { latitude: 25.9971, longitude: -97.1581, within: 0.001 }, booster: { latitude: 25.9971, longitude: -97.1581, within: 0.001 }, ends: { ship: 81_141 } },
  // 272 by 261 km as tracked, and 278 by 276 as another source has it: the path lies between
  "starship-flight-15": { cutoff: { at: 800, high: 275, low: -40, inclination: 30.5, within: 8 }, orbit: { low: 264, high: 276, from: 1600, to: 77_700 }, ship: { latitude: 25.9971, longitude: -97.1581, within: 0.001 }, booster: { latitude: 25.97, longitude: -97, within: 0.3 }, ends: { ship: 81_152 } },
  "starship-flight-14": { cutoff: { at: 800, high: 278, low: -40, inclination: 30.5, within: 8 }, orbit: { low: 262, high: 275, from: 1600, to: 7900 }, ship: { latitude: 25.5, longitude: -155.4167, within: 0.05 }, booster: { latitude: 25.95, longitude: -96.9, within: 0.4 }, ends: { booster: 421, ship: 11_310 } },
  // the booster came down near its launch plane between the coast and where it turned, and the ship's place is only given as the Indian Ocean
  "starship-flight-13": { cutoff: { at: 800, high: 195, low: 8, inclination: 26.5, within: 8 }, ship: { latitude: -22, longitude: 103, within: 10 }, booster: { latitude: 25.95, longitude: -96.9, within: 0.4 }, ends: { booster: 402, ship: 3921 } },
  // the booster fell well out in the Gulf, still fast, and the ship's place is only given as the Indian Ocean; the readings take the ship all the way down
  "starship-flight-12": { cutoff: { at: 800, high: 194, low: -7, inclination: 28, within: 8 }, ship: { latitude: -22, longitude: 103, within: 10 }, booster: { latitude: 25.7, longitude: -94, within: 0.3 }, ends: { booster: 375, ship: 3982 } },
  // the ship's place is the target area, the same as flight 10's
  "starship-flight-11": { cutoff: { at: 800, high: 192, low: -1, inclination: 26.5, within: 8 }, ship: { latitude: -19, longitude: 107, within: 0.2 }, booster: { latitude: 25.95, longitude: -96.9, within: 0.4 }, ends: { ship: 3985 } },
  // no source says how far out the booster came down
  "starship-flight-10": { cutoff: { at: 800, high: 192, low: 2, inclination: 26.5, within: 8 }, ship: { latitude: -19, longitude: 107, within: 0.2 }, booster: { latitude: 25.95, longitude: -96.85, within: 0.2 }, ends: { booster: 410, ship: 3990 }, top: ["booster", 90, 1.5] },
  // its perigee is given as 5 km by the speeds and -15 km by the heights; the ship was lost over the Indian Ocean at 59 km
  "starship-flight-9": { cutoff: { at: 800, high: 189, low: -5, inclination: 26.5, within: 13 }, ship: { latitude: -26, longitude: 60, within: 10 }, booster: { latitude: 25.95, longitude: -96.85, within: 0.2 }, ends: { booster: 376, ship: 2808 }, top: ["booster", 95, 1.5] },
  // both ships broke up on the way: how far each had come was only seen from the ground, over the Bahamas and the Turks and Caicos
  "starship-flight-8": { cutoff: { at: 500, high: 146, low: -3600, inclination: 26.4, within: 15 }, ship: { latitude: 24, longitude: -82, within: 4 }, booster: { latitude: 25.9961, longitude: -97.1544, within: 0.001 }, ends: { booster: 422, ship: 575 } },
  "starship-flight-7": { cutoff: { at: 510, high: 146, low: -3170, inclination: 26.4, within: 15 }, ship: { latitude: 22.5, longitude: -76, within: 4 }, booster: { latitude: 25.9961, longitude: -97.1544, within: 0.001 }, ends: { booster: 415, ship: 683 }, top: ["booster", 91, 1.5] },
  // the booster came down 32 km from the pad
  "starship-flight-6": { cutoff: { at: 800, high: 190, low: 8, inclination: 26.3, within: 8 }, ship: { latitude: -22, longitude: 103, within: 10 }, booster: { latitude: 25.95, longitude: -96.835, within: 0.05 }, ends: { booster: 411, ship: 3924 } },
  // where the ship came down is only given as the Indian Ocean
  "starship-flight-5": { cutoff: { at: 800, high: 212, low: -15, inclination: 26.2, within: 8 }, ship: { latitude: -22, longitude: 103, within: 10 }, booster: { latitude: 25.9961, longitude: -97.1544, within: 0.001 }, ends: { booster: 416, ship: 3940 } },
  // north-west of Australia
  "starship-flight-4": { cutoff: { at: 800, high: 213, low: -15, inclination: 26.8, within: 8 }, ship: { latitude: -17, longitude: 106, within: 8 }, booster: { latitude: 25.95, longitude: -96.85, within: 0.2 }, ends: { booster: 444, ship: 3957 } },
  // the ship was lost at 65 km, probably near 26 S and 70 E; its perigee, as given, would have had it lower by then
  "starship-flight-3": { cutoff: { at: 800, high: 234, low: -50, inclination: 26.5, within: 15 }, ship: { latitude: -26, longitude: 70, within: 3 }, booster: { latitude: 25.95, longitude: -96.85, within: 0.2 }, ends: { booster: 421, ship: 2981 }, top: ["booster", 106, 1.5] },
  // the booster broke up at "about 90 km", and its debris was seen further on, near 25.6 N and 94.35 W; the ship was still over the Gulf
  "starship-flight-2": { cutoff: { at: 484, high: 149, low: -1750, inclination: 26.5, within: 15 }, ship: { latitude: 24.7, longitude: -87.4, within: 1 }, booster: { latitude: 25.85, longitude: -96, within: 0.4 }, ends: { booster: 201, ship: 485 }, about: 1.6 },
  // the stages never parted, and the stack was destroyed over the Gulf
  "starship-flight-1": { ends: { stack: 241 }, top: ["stack", 39, 0.5] },
  // 650 km from the pad and roughly due east of Charleston
  // the orbit before the short second burn: the satellites were let go in one of 298 by 303 km
  "falcon-9-starlink-2019": { cutoff: { at: 535, high: 300, low: 160, inclination: 53, within: 12 }, booster: { latitude: 32.7, longitude: -75.78, within: 0.35 }, ends: { booster: 504, ship: 540 } },
  // the ship held 990 km out, and the side boosters came back to Landing Zones 1 and 2. Of the first orbit only the inclination follows from the pad
  "falcon-heavy-arabsat-6a": { cutoff: { at: 540, high: 200, low: 170, inclination: 28.6, within: 25 }, booster: { latitude: 28.18, longitude: -70.52, within: 0.02 }, pads: { "side-left": [28.48583, -80.54444], "side-right": [28.4878, -80.54668] }, ends: { "side-left": 471, "side-right": 471, booster: 588, ship: 600 } },
};

/** How far a path may lie from a reading of the webcast: km/h, and km above and below a height of 10 km. The readings themselves are whole kilometres above that, and hold still for some seconds now and then. */
const LIMITS = { speed: 120, height: 1.3, low: 0.4 };

/** Where each booster was in 0.48.0: seconds, degrees and metres, and when its burn back ends. */
const BEFORE: Partial<Record<FlightPathId, { burnt: number; points: [number, number, number, number][] }>> = JSON.parse(readFileSync("test/data/booster-paths.json", "utf8"));
/** How far a booster may have moved from there, metres: until its burn back ends, and after that with and without readings of its own. With none, nothing says that another path is better. */
const MOVED = { burning: 400, read: 100, unread: 10 };

const at = (path: FlightPath, vehicle: Vehicle, t: number) => craftAt(path, vehicle, t, emptyState());
const all = (path: FlightPath): Vehicle[] => ["stack", ...path.crafts.map((one) => one.id)];
const metres = (state: { latitude: number; longitude: number; height: number }) => placeToMetres(state.latitude * RAD, state.longitude * RAD, state.height);
const apart = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
const noseUp = ([x, , z]: readonly number[]) => 1 - 2 * (x! * x! + z! * z!);
const spanOf = (path: FlightPath, vehicle: Vehicle): readonly [number, number] => {
  const { t } = path.tracks[vehicle]!;
  return [t[0]!, t[t.length - 1]!];
};
/** Close steps where there is air or an engine, and long ones round the Earth. */
function* times(path: FlightPath, vehicle: Vehicle): Generator<readonly [number, number]> {
  const [from, to] = spanOf(path, vehicle);
  for (let t = from; t < to; ) {
    const quiet = t > 700 && to - t > 2200 && !path.events.some((one) => Math.abs(one.t - t) < 60);
    const step = Math.min(quiet ? 10 : 0.1, to - t);
    yield [t, step];
    t += step;
  }
}

describe.each(FLIGHT_PATHS.map((one) => [one.id, one] as const))("%s", (id, entry) => {
  const facts = FLIGHTS.find((one) => one.id === id)!;
  const loaded = loadFlightPath(id);

  test("opens, and ends as the catalogue says", async () => {
    const path = await loaded;
    assert.equal(path.id, id);
    assert.ok(!Number.isNaN(Date.parse(path.liftoff)));
    const ends: Record<string, string | undefined> = { stack: "parted", ...entry.ends };
    for (const vehicle of all(path)) assert.equal(path.tracks[vehicle]?.ending, ends[vehicle]);
    const sorted = path.events.map((one) => one.t);
    assert.deepEqual(sorted, sorted.toSorted((a, b) => a - b));
    for (const event of path.events) {
      assert.ok(event.source.length > 0 && event.name.length > 0);
      if (path.tracks[event.vehicle]) assert.ok(event.t <= spanOf(path, event.vehicle)[1] + 1e-6, `${event.id} is after the end`);
    }
  });

  test("meets every reading within what it states", async () => {
    const path = await loaded;
    const misses = missesOfPath(facts, readingsOf(facts), path);
    if (!path.within) return assert.equal(misses.length, 0);
    assert.ok(misses.length >= (facts.readings ? 300 : facts.points!.booster.length + facts.points!.ship.length), `${misses.length} readings`);
    for (const miss of misses) {
      assert.ok(Math.abs(miss.speed ?? 0) <= path.within.speed, `${miss.vehicle} at ${miss.t}: ${miss.speed} km/h`);
      assert.ok(Math.abs(miss.height ?? 0) <= path.within.height, `${miss.vehicle} at ${miss.t}: ${miss.height} km`);
    }
    assert.ok(path.within.speed <= LIMITS.speed && path.within.height <= (KNOWN[id]?.about ?? LIMITS.height), JSON.stringify(path.within));
    for (const miss of misses) if (at(path, miss.vehicle, miss.t).height < 10_000) assert.ok(Math.abs(miss.height ?? 0) <= LIMITS.low, `${miss.vehicle} at ${miss.t}: ${miss.height} km near the ground`);
  });

  test("never jumps in place, speed or turn, and never goes under the ground", async () => {
    const path = await loaded;
    for (const vehicle of all(path)) {
      if (!path.tracks[vehicle]) continue;
      for (const [t, step] of times(path, vehicle)) {
        const [a, b] = [at(path, vehicle, t), at(path, vehicle, t + step)];
        const where = `${vehicle} at ${t.toFixed(1)}`;
        const moved = apart(metres(a), metres(b));
        const speed = (a.speed + b.speed) / 2;
        const last = t + step >= spanOf(path, vehicle)[1];
        if (!last) assert.ok(Math.abs(moved - speed * step) < 0.3 + 0.002 * speed * step, `${where} moved ${moved} m in ${step} s at ${speed} m/s`);
        if (!last) assert.ok(Math.abs(b.speed - a.speed) < 90 * step + 0.3, `${where} went from ${a.speed} to ${b.speed} m/s`);
        const same = Math.abs(a.turn.reduce((sum, one, i) => sum + one * b.turn[i]!, 0));
        const turned = (2 * Math.acos(Math.min(1, same))) / RAD;
        assert.ok(turned < 30 * Math.min(step, 5) + 0.3, `${where} turned ${turned} degrees in ${step} s`);
        assert.ok(Math.abs(Math.hypot(...a.turn) - 1) < 1e-6, where);
        assert.ok(a.base > (vehicle === "ship" && a.speed < 20 ? -12 : -1), `${where} stands at ${a.base} m`);
        assert.ok(Math.abs(a.latitude) <= 90 && Math.abs(a.longitude) <= 180, where);
      }
    }
  });

  test("goes straight up until it has passed the tower", async () => {
    const path = await loaded;
    const pad = at(path, "stack", 0);
    let state = pad;
    for (let t = 0; state.base - pad.base < TOWER_HEIGHT; t += 0.25) {
      state = at(path, "stack", t);
      const lean = Math.acos(noseUp(state.turn)) / RAD;
      const aside = Math.hypot((state.latitude - pad.latitude) * 111_000, (state.longitude - pad.longitude) * 111_000 * Math.cos(pad.latitude * RAD));
      assert.ok(lean < 3 && aside < 6, `at ${t} s it leans ${lean} degrees and is ${aside} m aside`);
    }
    assert.ok(state.t < 20, `passes the tower at ${state.t} s`);
  });

  test("the crafts part from where the stack is", async () => {
    const path = await loaded;
    for (const { id: vehicle, parted } of path.crafts) {
      if (!path.tracks[vehicle]) continue;
      const [before, after] = [parted! - 1e-4, parted!];
      const [a, b] = [at(path, vehicle, before), at(path, vehicle, after)];
      assert.equal(a.phase, "joined");
      assert.equal(b.phase, "flying");
      assert.ok(apart(metres(a), metres(b)) < 3, `${vehicle} jumps ${apart(metres(a), metres(b))} m`);
      assert.ok(Math.abs(a.turn.reduce((sum, one, i) => sum + one * b.turn[i]!, 0)) > 0.9998, `${vehicle} turns as it parts`);
    }
  });

  test("the booster keeps clear of the ship it has let go", async () => {
    const path = await loaded;
    const [ship, booster] = [path.tracks.ship, path.tracks.booster];
    if (!ship || !booster) return;
    const radius = entry.rocket === "starship" ? 4.5 : 1.85;
    const long = path.shipOnStack - ship.pivot + booster.pivot;
    const stood = (vehicle: "ship" | "booster", t: number) => {
      const state = at(path, vehicle, t);
      const { at: point, east, up, south } = frameAt(state.latitude, state.longitude, state.height);
      return (x: number, y: number, z: number) => {
        const [e, u, s] = turned(state.turn, [x, y - path.tracks[vehicle]!.pivot, z]);
        return add(add(add(point, east, e), up, u), south, s);
      };
    };
    const { parted } = path.crafts.find((one) => one.id === "ship")!;
    for (let t = parted! + 0.1; t < parted! + 10; t += 0.1) {
      const [above, below] = [stood("ship", t), stood("booster", t)];
      // the booster's top edge as the ship has it, and the ship's lower edge as the booster has it
      for (const [edge, height, body, from, to] of [[below, long, above, 0.3, 50], [above, 0, below, 0, long - 0.3]] as const)
        for (let k = 0; k < 12; k++) {
          const off = add(edge(radius * Math.cos((k * Math.PI) / 6), height, radius * Math.sin((k * Math.PI) / 6)), body(0, 0, 0), -1);
          const along = dot(off, add(body(0, 1, 0), body(0, 0, 0), -1));
          assert.ok(along < from || along > to || Math.sqrt(dot(off, off) - along * along) > radius, `${(t - parted!).toFixed(1)} s after separation they overlap`);
        }
    }
  });

  test("the booster's way back stays where it was in 0.48.0", async () => {
    const was = BEFORE[id];
    if (!was) return;
    const path = await loaded;
    for (const [t, latitude, longitude, height] of was.points) {
      const moved = apart(metres(at(path, "booster", t)), metres({ latitude, longitude, height }));
      const most = t < was.burnt ? MOVED.burning : facts.readings ? MOVED.read : MOVED.unread;
      assert.ok(moved <= most, `${moved.toFixed(0)} m away at ${t} s, and ${most} m is allowed`);
    }
  });

  test("climbs as high as its source says", async () => {
    const path = await loaded;
    const known = KNOWN[id]?.top;
    if (!known) return;
    const [vehicle, km, within] = known;
    const [from, to] = spanOf(path, vehicle);
    let top = 0;
    for (let t = from; t < to; t++) top = Math.max(top, at(path, vehicle, t).height / 1000);
    assert.ok(Math.abs(top - km) < within, `${vehicle} climbs to ${top} km`);
  });

  test("ends as its flight did", async () => {
    const path = await loaded;
    const known = KNOWN[id];
    for (const vehicle of all(path)) {
      const track = path.tracks[vehicle];
      if (!track) continue;
      const end = spanOf(path, vehicle)[1];
      if (known?.ends?.[vehicle]) assert.ok(Math.abs(end - known.ends[vehicle]) < 0.01, `${vehicle} ends at ${end}`);
      const state = at(path, vehicle, end);
      const goal = vehicle === "booster" || vehicle === "ship" ? known?.[vehicle as "booster" | "ship"] : undefined;
      const pad = known?.pads?.[vehicle];
      if (pad) assert.ok(apart(metres(state), metres({ latitude: pad[0], longitude: pad[1], height: state.height })) < 2, `${vehicle} misses its pad: ${state.latitude}, ${state.longitude}`);
      if (goal) assert.ok(Math.abs(state.latitude - goal.latitude) < goal.within && Math.abs(state.longitude - goal.longitude) < goal.within, `${vehicle} ends at ${state.latitude}, ${state.longitude}`);
      const later = at(path, vehicle, end + 500);
      assert.equal(later.phase, "ended");
      assert.deepEqual([later.latitude, later.longitude, later.height, later.speed, later.engines, later.heading], [state.latitude, state.longitude, state.height, 0, 0, null]);
      if (track.ending === "lost" || track.ending === "parted") continue;
      if (track.ending === "orbit") {
        // fast enough and high enough to stay up, all round the Earth
        const { height, speed, climb } = at(path, vehicle, end - 0.02);
        assert.ok(height > 150_000 && speed > 7_300 && Math.abs(climb) < 60, `${vehicle}: ${height} m, ${speed} m/s, rising at ${climb}`);
        continue;
      }
      const close = at(path, vehicle, end - 0.02);
      assert.ok(close.speed < (track.ending === "splashdown" ? 6 : 1), `${vehicle} comes down at ${close.speed} m/s`);
      assert.ok(noseUp(close.turn) > Math.cos(3 * RAD), `${vehicle} is ${Math.acos(noseUp(close.turn)) / RAD} degrees from upright`);
      if (track.ending === "caught") {
        // it hangs in the arms the way round it stood on the pad
        const same = Math.abs(state.turn.reduce((sum, one, i) => sum + one * at(path, "stack", 0).turn[i]!, 0));
        assert.ok((2 * Math.acos(Math.min(1, same))) / RAD < 2, `${vehicle} hangs ${(2 * Math.acos(Math.min(1, same))) / RAD} degrees off`);
      }
      if (track.ending === "caught") assert.ok(close.base > (vehicle === "ship" ? 80 : 50) && close.base < (vehicle === "ship" ? 95 : 65), `${vehicle} is held at ${close.base} m`);
      // on its legs, on the deck of a drone ship or on a pad on the ground
      else if (track.ending === "landed") assert.ok(Math.abs(close.base - (path.crafts.find((one) => one.id === vehicle)?.pad ? 2.4 : 5.9)) < 0.1, `${vehicle} stands at ${close.base} m`);
      else assert.ok(Math.abs(close.base) < 3, `${vehicle} comes down at ${close.base} m`);
    }
  });

  test("once it has stopped it stays stopped", async () => {
    const path = await loaded;
    for (const { id: vehicle } of path.crafts) {
      const track = path.tracks[vehicle];
      if (!track || track.ending === "orbit") continue;
      const end = spanOf(path, vehicle)[1];
      let slowest = Number.POSITIVE_INFINITY;
      for (let t = end - 40; t <= end; t += 0.1) {
        const { speed, climb } = at(path, vehicle, t);
        slowest = Math.min(slowest, speed);
        // a slow last metre is a landing; picking up speed again, or rising, is not
        assert.ok(slowest > 3 || speed < slowest + 1, `${vehicle} at ${t.toFixed(1)} went from ${slowest} to ${speed} m/s`);
        if (track.ending !== "lost") assert.ok(climb < 0.5, `${vehicle} at ${t.toFixed(1)} rises at ${climb} m/s`);
      }
    }
  });

  test("coasts on the path its engines left it on", async () => {
    const path = await loaded;
    const cutoff = KNOWN[id]?.cutoff;
    if (!cutoff) return;
    const [a, b] = [at(path, "ship", cutoff.at), at(path, "ship", cutoff.at + 1)];
    const still = (state: typeof a): [number, number, number] => {
      const [x, y, z] = metres(state);
      const turn = 7.292115e-5 * state.t;
      return [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn), z];
    };
    const [p, q] = [still(a), still(b)];
    const middle: [number, number, number] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
    const got = elementsOf(3.986004418e14, middle, [q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
    const [high, low] = [got.apoapsis / 1000 - 6378.137, got.periapsis / 1000 - 6378.137];
    assert.ok(Math.abs(high - cutoff.high) < cutoff.within && Math.abs(low - cutoff.low) < cutoff.within, `${high} by ${low} km`);
    assert.ok(Math.abs(got.i / RAD - cutoff.inclination) < 0.1, `${got.i / RAD} degrees`);
  });

  test("goes round as its orbit says", async () => {
    const path = await loaded;
    const orbit = KNOWN[id]?.orbit;
    if (!orbit) return;
    const { t, latitude, longitude, height } = path.tracks.ship!;
    const from = t.findIndex((one) => one >= orbit.from);
    const to = t.findIndex((one) => one >= orbit.to);
    const heights: number[] = [];
    const crossings: number[] = [];
    for (let i = from; i < to; i++) {
      heights.push(Math.hypot(...placeToMetres(latitude[i]! * RAD, longitude[i]! * RAD, height[i]!)) / 1000 - 6378.137);
      if (latitude[i]! < 0 !== latitude[i + 1]! < 0) crossings.push(t[i]! - (latitude[i]! * (t[i + 1]! - t[i]!)) / (latitude[i + 1]! - latitude[i]!));
    }
    const [low, high] = [Math.min(...heights), Math.max(...heights)];
    assert.ok(Math.abs(low - orbit.low) < 8 && Math.abs(high - orbit.high) < 8, `${low} by ${high} km`);
    const size = 6378.137e3 + ((orbit.low + orbit.high) / 2) * 1000;
    const round = 2 * Math.PI * Math.sqrt(size ** 3 / 3.986004418e14);
    // over the equator twice a turn
    const took = (2 * (crossings.at(-1)! - crossings[0]!)) / (crossings.length - 1);
    assert.ok(Math.abs(took - round) < 25, `${took} s round against ${round}`);
    // over the ground it is the orbit's speed less the Earth's turning
    const middle = at(path, "ship", (orbit.from + orbit.to) / 2);
    assert.ok(middle.speed > 7200 && middle.speed < 7450, `${middle.speed} m/s`);
  });
});

/** The craft that turned over once their steering was lost: from when, and how many turns to the end. */
const TUMBLES: Partial<Record<FlightPathId, readonly [vehicle: Vehicle, from: number, turns: number]>> = {
  "starship-flight-1": ["stack", 160, 3],
  "starship-flight-3": ["ship", 815, 15],
  "starship-flight-8": ["ship", 488, 3],
  "starship-flight-9": ["ship", 1320, 11],
};

test("only the craft that a source says turned over have a tumble", async () => {
  for (const { id } of FLIGHT_PATHS) {
    const { tracks } = await loadFlightPath(id);
    for (const vehicle of ["stack", "booster", "ship"] as const) assert.equal(tracks[vehicle]?.tumble !== undefined, TUMBLES[id]?.[0] === vehicle, `${id} ${vehicle}`);
  }
});

test.each(Object.entries(TUMBLES))("%s turns over as often as is written down, from a smooth start", async (id, [vehicle, from, turns]) => {
  const path = await loadFlightPath(id as FlightPathId);
  const track = path.tracks[vehicle]!;
  const { axis, source } = track.tumble!;
  assert.match(source, /^https:/);
  assert.ok(Math.abs(Math.hypot(...axis) - 1) < 1e-12);
  const steered: FlightPath = { ...path, tracks: { ...path.tracks, [vehicle]: { ...track, tumble: undefined } } };
  /** How far it has turned about its axis from where it would lie, half radians between -pi and pi. */
  const spun = (t: number) => {
    const [a, b, c, d] = at(steered, vehicle, t).turn;
    const [x, y, z, w] = at(path, vehicle, t).turn;
    return Math.atan2(axis[0] * (d * x - a * w - b * z + c * y) + axis[1] * (d * y + a * z - b * w - c * x) + axis[2] * (d * z - a * y + b * x - c * w), d * w + a * x + b * y + c * z);
  };
  assert.ok(Math.abs(spun(from)) < 1e-6 && Math.abs(spun(from + 0.1)) < 0.001, "it starts from the steered attitude, and slowly");
  const end = spanOf(path, vehicle)[1];
  let sum = 0;
  let last = 0;
  let fastest = 0;
  for (let t = from; t < end; ) {
    t = Math.min(t + 0.5, end);
    const now = spun(t);
    const step = now - last - Math.PI * Math.round((now - last) / Math.PI);
    assert.ok(step >= -1e-6 && step < fastest + 0.02, `it jumps at ${t}`);
    fastest = Math.max(fastest, step);
    sum += step;
    last = now;
    const [a, b] = [at(path, vehicle, t), at(steered, vehicle, t)];
    for (const key of ["latitude", "longitude", "height", "speed", "climb", "heading", "engines", "basis", "phase"] as const) assert.equal(a[key], b[key], `${key} at ${t}`);
  }
  assert.ok(Math.abs(sum / Math.PI - turns) < 0.01, `${sum / Math.PI} turns`);
});

test("fills the state it is given and allocates nothing", async () => {
  const path = await loadFlightPath("starship-flight-16");
  const out = emptyState();
  const { turn } = out;
  for (let t = -5; t < path.end + 5; t += 997) {
    assert.equal(craftAt(path, "ship", t, out), out);
    assert.equal(out.turn, turn);
    assert.equal(out.t, t);
  }
});

test("stands on the pad before liftoff and comes in belly first", async () => {
  const path = await loadFlightPath("starship-flight-16");
  const pad = at(path, "stack", -10);
  assert.equal(pad.phase, "waiting");
  assert.equal(pad.speed, 0);
  assert.ok(noseUp(pad.turn) > 0.9999);
  assert.ok(Math.abs(pad.base - 21) < 0.1, `${pad.base} m`);
  const ship = at(path, "ship", -10);
  assert.ok(Math.abs(ship.base - 21 - 72.3) < 0.2, `the ship stands at ${ship.base} m`);
  // the heat shield (+z) looks into the wind all through the entry
  for (let t = 79_900; t < 81_110; t += 10) {
    const { turn, heading, climb, speed } = at(path, "ship", t);
    const [x, y, z, w] = turn;
    const shield = [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)];
    const flat = Math.sqrt(speed * speed - climb * climb);
    const way = heading === null ? [0, climb, 0] : [Math.sin(heading * RAD) * flat, climb, -Math.cos(heading * RAD) * flat];
    const into = shield.reduce((sum, one, i) => sum + one * way[i]!, 0) / speed;
    assert.ok(into > 0.8, `at ${t} the shield looks ${Math.acos(into) / RAD} degrees off the wind`);
  }
});

test("a place becomes metres and comes back", () => {
  for (const [latitude, longitude, height] of [[25.9971, -97.1581, 47], [-33, 170, 275_000], [0, 0, 0], [89, 10, 1000]] as const) {
    const [a, b, c] = metresToPlace(placeToMetres(latitude * RAD, longitude * RAD, height));
    assert.ok(Math.abs(a / RAD - latitude) < 1e-9 && Math.abs(b / RAD - longitude) < 1e-9 && Math.abs(c - height) < 1e-3);
  }
});

test("the flight log dates each Starship flight by the launch site's own day, and so does its path", async () => {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", dateStyle: "short" });
  for (const { id, rocket } of FLIGHT_PATHS) if (rocket === "starship") assert.equal(day.format(new Date((await loadFlightPath(id)).liftoff)), FLIGHT_LOG.find((one) => one.id === id)?.date, id);
});

test("the guides give the largest differences that the paths have", async () => {
  const within = new Map(await Promise.all(FLIGHT_PATHS.map(async ({ id }) => [id, (await loadFlightPath(id)).within] as const)));
  const most = (from: number, to: number, key: "speed" | "height") => Math.max(...Array.from({ length: to - from + 1 }, (_, i) => within.get(`starship-flight-${from + i}` as FlightPathId)?.[key] ?? 0));
  for (const guide of ["docs/guides/flight-paths.md", "docs/guides/ja/flight-paths.md"]) {
    const text = readFileSync(guide, "utf8");
    assert.match(text, new RegExp(`${most(11, 16, "speed")} km/h.{1,5}${most(11, 16, "height").toFixed(1)} km`), guide);
    assert.ok(text.includes(`${most(1, 10, "height").toFixed(1)} km`), guide);
  }
});
