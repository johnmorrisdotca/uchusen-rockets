// The flight view's own sums: its clock, its cameras, its poses, its words and the numbers it reads out, for every flight there is a path for.
import { strict as assert } from "node:assert";
import { existsSync } from "node:fs";
import { describe, test } from "vitest";
import { missesOfPath, readingsOf } from "../scripts/flightpath/flight.ts";
import { FLIGHTS } from "../scripts/flightpath/flights.ts";
import { loadFlightPath } from "../src/flightpath/catalogue.ts";
import { craftAt, emptyState, FLIGHT_PATHS, type FlightPath, type Vehicle } from "../src/flightpath/index.ts";
import { craftOf } from "../src/flightpath/state.ts";
import { chase, fromTower, ground, map, onBoard, type Shot, type Subject, sideAt, sidesOf, spotsOf } from "../src/replay/cameras.ts";
import { barAt, barOf, coastWatch, endOf, flightAt, flyers, hurryAt, LEAD_IN, Pace, RUN_OUT, seenAt, step, timelineOf, timeOnBar, trackOf, watched } from "../src/replay/clock.ts";
import { boxOf, groundTrack, lineOf } from "../src/replay/flat.ts";
import { hullAt, hullsAt, SHELLS, shedAt } from "../src/replay/hull.ts";
import { frameAt, into, outOf, sizeOf, unit } from "../src/replay/place.ts";
import { armsAt, glowAt, poseAt } from "../src/replay/pose.ts";
import { readingAt } from "../src/replay/read.ts";
import { drawOf, loadRocket } from "../src/replay/vehicles.ts";
import { basisText, engineText, eventName, hurryText, lengthText, readTime, speedText, timeText, WORDS } from "../src/replay/words.ts";

type Craft = string;
const flights = await Promise.all(FLIGHT_PATHS.map(async (entry) => ({ id: entry.id, entry, path: watched(await loadFlightPath(entry.id)), rocket: await loadRocket(entry.rocket, entry.variant) })));
const flight = (id: string) => flights.find((one) => one.id === id)!;
/** The craft of a flight that a reader can follow. */
const crafts = (path: FlightPath): Craft[] => (flyers(path).length ? flyers(path) : ["ship"]);
const near = (a: number, b: number, off: number, what = "") => assert.ok(Math.abs(a - b) <= off, `${what} ${a} is not within ${off} of ${b}`);
const every = (from: number, to: number, count: number) => Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);

describe.each(flights.map((one) => [one.id, one] as const))("%s", (id, { path, rocket }) => {
  test("the clock runs forward through all of it, and back to the same times", () => {
    for (const follow of crafts(path)) {
      const line = timelineOf(path, follow);
      assert.equal(line.from, -LEAD_IN);
      assert.equal(line.to, endOf(path, follow) + RUN_OUT);
      let before = Number.NEGATIVE_INFINITY;
      for (const seen of every(0, line.watch, 400)) {
        const t = flightAt(line, seen);
        assert.ok(t > before, `${follow} at ${seen}`);
        near(seenAt(line, t), seen, 0.02, `${follow} at ${t}`);
        before = t;
      }
      near(before, line.to, 1e-6);
      assert.ok(line.watch < 45 * 60, `${follow} takes ${line.watch} s to watch`);
    }
  });

  test("every event is passed at the speed it was flown", () => {
    for (const follow of crafts(path)) {
      const line = timelineOf(path, follow);
      for (const event of path.events) if (event.vehicle === "stack" || event.vehicle === follow) assert.ok(hurryAt(line, event.t) < 1.6, `${event.id} is passed ${hurryAt(line, event.t)} times too fast`);
    }
  });

  test("the time bar runs one way, and reads back what it shows", () => {
    for (const follow of crafts(path)) {
      const line = timelineOf(path, follow);
      const bar = barOf(line, path.events.map((one) => one.t));
      for (let i = 1; i < bar.x.length; i++) assert.ok(bar.x[i]! > bar.x[i - 1]!);
      for (const t of every(line.from, line.to, 200)) near(timeOnBar(bar, barAt(bar, t)), t, 0.01);
      near(barAt(bar, line.to), 1, 1e-9);
    }
  });

  test("the numbers read out are the ones its sources give", () => {
    const facts = FLIGHTS.find((one) => one.id === id)!;
    const { within } = path;
    if (!within) return;
    const misses = missesOfPath(facts, readingsOf(facts), path);
    assert.ok(misses.length > 0);
    for (const miss of misses) {
      const craft: Craft = miss.vehicle === "stack" ? crafts(path)[0]! : (miss.vehicle as Craft);
      const read = readingAt(path, craft, miss.t);
      const state = craftAt(path, miss.vehicle, miss.t, emptyState());
      // the sources' own speed and height: the path's, less how far it is from them
      if (miss.speed !== undefined && !read.lost) near(read.speed * 3.6, state.speed * 3.6 - miss.speed, within.speed + 1, `${craft} at ${miss.t}, km/h`);
      // the read-out counts from the engines, and a source from anywhere on the craft
      const pad = facts.climb.pad.base + facts.climb.booster.pivot;
      if (miss.height !== undefined) near(read.height / 1000, (state.height - (miss.vehicle === "stack" ? pad : 0)) / 1000 - miss.height, within.height + 0.13, `${craft} at ${miss.t}, km`);
    }
  });

  test("the height starts at nothing on the pad, and is counted from the sea where a craft comes down on it", () => {
    for (const follow of crafts(path)) {
      const start = readingAt(path, follow, 0);
      near(start.height, 0, 0.01, `${follow} on the pad`);
      assert.equal(start.away, 0);
      assert.deepEqual(start.of, path.crafts.filter(({ share }) => share > 0).map(({ id }) => id));
      const track = trackOf(path, follow)!;
      const end = readingAt(path, follow, endOf(path, follow) + 1);
      assert.equal(end.lost, track.ending === "lost", follow);
      if (track.ending === "caught") near(end.height, follow === "booster" ? 37 : 65, 5, `${follow} in the arms`);
      if (track.ending === "splashdown") near(end.height, 0, 12, `${follow} in the sea`);
      if (track.ending === "landed") near(end.height, craftOf(path, follow)!.pad ? 2 : 7, 2, `${follow} on the ship or the pad`);
      if (track.ending === "orbit") near(end.speed, 0, 0.1, `${follow} is not followed any further`);
      if (track.ending === "lost") near(end.speed, craftAt(path, follow, endOf(path, follow) - 0.1, emptyState()).speed, 5, `${follow} keeps the speed it had`);
      else assert.ok(end.speed < 5, `${follow} has stopped: ${end.speed}`);
    }
  });

  test("every camera has a place to stand over the ground, and looks somewhere", () => {
    const pad = craftAt(path, "stack", 0, emptyState());
    const tower = frameAt(pad.latitude, pad.longitude + 0.0002, 120);
    for (const follow of crafts(path)) {
      const line = timelineOf(path, follow);
      const sides = sidesOf(path, follow);
      const spots = spotsOf(path, follow, sides, endOf(path, follow));
      const { height } = drawOf(rocket, follow);
      for (const aspect of [0.6, 1.8])
        for (const t of [...every(line.from, 600, 60), ...every(line.from, line.to, 60), ...path.events.map((one) => one.t)]) {
          const state = craftAt(path, follow, t, emptyState());
          const here = frameAt(state.latitude, state.longitude, state.height);
          const subject: Subject = { state, length: height, middle: height / 2 };
          const shots: Record<string, Shot> = {
            chase: chase(subject, sideAt(sides, t), 172, aspect),
            ground: ground(spots, here, subject, 0.5),
            tower: fromTower(tower, spots, here, subject),
            ...Object.fromEntries(drawOf(rocket, follow).cameras.map((one) => [`board, ${one.camera.id}`, onBoard(state, 0, one)])),
            map: map(path, follow, line, here, t, aspect),
          };
          for (const [name, { eye, look, up, fov }] of Object.entries(shots)) {
            const where = `${follow}, ${name} at ${t.toFixed(1)}`;
            for (const n of [...eye, ...look, ...up, fov]) assert.ok(Number.isFinite(n), where);
            assert.ok(sizeOf([eye[0] - look[0], eye[1] - look[1], eye[2] - look[2]]) > 0.5, `${where} looks at itself`);
            assert.ok(fov > 0 && fov <= 100, `${where} takes in ${fov} degrees`);
            // off the pad's own height, which is a few metres
            if (!name.startsWith("board")) assert.ok(sizeOf(outOf(here, eye)) > sizeOf(frameAt(state.latitude, state.longitude, 0).at) - 15_000, `${where} is under the ground`);
          }
          assert.ok(shots.chase!.eye[1] >= 3.9 - state.height, `chase at ${t} is under the ground`);
        }
    }
  });

  test("each craft has cameras on its hull, and one on a shell goes with it and is then gone", () => {
    for (const follow of crafts(path)) {
      const draw = drawOf(rocket, follow);
      assert.ok(draw.cameras.length > 0, follow);
      const shed = shedAt(path, draw);
      const [before, after] = [hullsAt(path, draw, Math.min(shed, 1e9) - 1), hullsAt(path, draw, 1e9)];
      assert.deepEqual(before, draw.cameras);
      assert.deepEqual(after.map(({ camera }) => camera.slot).includes("fairing"), false);
      assert.equal(hullAt(path, draw, 0, "none"), draw.cameras[0], "one it does not have is its first");
      if (after.length === before.length) continue;
      const { id } = before.find(({ camera }) => camera.slot === "fairing")!.camera;
      const at = (s: number) => hullAt(path, draw, shed + s, id)!;
      assert.equal(at(-1).camera.id, id);
      const [start, later] = [at(0), at(SHELLS / 2)];
      near(sizeOf([later.to[0] - later.from[0], later.to[1] - later.from[1], later.to[2] - later.from[2]]), 10, 1e-9);
      assert.ok(later.from[1] < start.from[1] - 100 && later.from[2] > start.from[2], "left behind, and to its own side");
      assert.equal(at(SHELLS).camera.id, after[0]!.camera.id);
    }
  });

  test("a camera on the hull stays steady on its mount from the pad to the end", () => {
    for (const follow of crafts(path)) {
      const { from, to } = timelineOf(path, follow);
      for (const one of drawOf(rocket, follow).cameras) {
        // where a place on the hull is in the picture: ahead of the camera, up in it and across it
        const seen = (t: number) => {
          const { turn } = craftAt(path, follow, t, emptyState());
          const [{ eye, look, up }, { eye: spot }] = [onBoard({ turn }, 3, one), onBoard({ turn }, 3, { ...one, from: [1, one.from[1] - 6, -2] })];
          const off = spot.map((n, i) => n - eye[i]!);
          return [unit(look.map((n, i) => n - eye[i]!) as [number, number, number]), unit(up)].map((way) => way.reduce((sum, n, i) => sum + n * off[i]!, 0)).concat(sizeOf(off as [number, number, number]));
        };
        const first = seen(from);
        for (const t of every(from, to, 80)) for (const [i, n] of seen(t).entries()) near(n, first[i]!, 1e-6, `${follow}, ${one.camera.id} at ${t.toFixed(0)}`);
      }
    }
  });

  test("the camera behind a craft that turns over does not turn with it", () => {
    for (const follow of crafts(path)) {
      const { tumble } = trackOf(path, follow)!;
      if (!tumble) continue;
      const sides = sidesOf(path, follow);
      const { height } = drawOf(rocket, follow);
      const wayAt = (t: number) => {
        const { eye, look } = chase({ state: craftAt(path, follow, t, emptyState()), length: height, middle: height / 2 - trackOf(path, follow)!.pivot }, sideAt(sides, t), 0, 1.8);
        return unit([look[0] - eye[0], look[1] - eye[1], look[2] - eye[2]]);
      };
      const end = endOf(path, follow);
      for (const t of every(Math.max(tumble.from, end - 300), end - 1, 200)) {
        const [a, b] = [wayAt(t), wayAt(t + 1)];
        assert.ok(sizeOf([a[0] - b[0], a[1] - b[1], a[2] - b[2]]) < 0.02, `${follow} at ${t.toFixed(0)}: more than a degree in a second`);
      }
    }
  });

  test("the moving parts stay within what they can do, and the arms close on a caught craft alone", () => {
    for (const craft of crafts(path)) {
      const folding = drawOf(rocket, craft).folding;
      for (const t of every(-8, endOf(path, craft) + 8, 900)) {
        const pose = poseAt(path, craft, craftAt(path, craft, t, emptyState()), folding);
        const { fore = 0, aft = 0 } = pose.flaps ?? {};
        for (const angle of [fore, aft].flat()) assert.ok(angle >= 0 && angle <= 60, `a flap at ${t} stands at ${angle}`);
        for (const angle of [pose.fins ?? 0].flat()) assert.ok(Math.abs(angle) <= 45, `a fin at ${t} is turned ${angle}`);
        for (const share of [pose.finsOut ?? 0, pose.legs ?? 0]) assert.ok(share >= 0 && share <= 1, `${t}: ${share}`);
      }
    }
    const caught = (["booster", "ship"] as const).filter((one) => path.tracks[one]?.ending === "caught");
    assert.equal(armsAt(path, 0), 0);
    for (const craft of caught) assert.equal(armsAt(path, endOf(path, craft)), 1);
    if (!caught.length) for (const t of every(0, path.end, 300)) assert.equal(armsAt(path, t), 0);
  });

  test("its events all have a Japanese name, and its painted models are in the package", () => {
    for (const event of path.events) assert.match(eventName(event, "ja"), /[぀-ヿ一-鿿]/, event.id);
    for (const craft of ["booster", "ship", ...Object.keys(rocket.others ?? {})]) if (drawOf(rocket, craft).file) assert.ok(existsSync(`models/${drawOf(rocket, craft).file}`), drawOf(rocket, craft).file!);
  });

  test("the flat map shows all of its path", () => {
    for (const craft of crafts(path)) {
      const track = groundTrack(path, craft)!;
      assert.equal(track.t.length, track.latitude.length);
      for (let i = 1; i < track.t.length; i++) assert.ok(track.t[i]! >= track.t[i - 1]!, `${craft} goes back in time at ${track.t[i]}`);
      const [x, y, wide, tall] = boxOf(track.latitude, track.longitude);
      const line = lineOf(track.latitude, track.longitude);
      for (const [, across, down] of line.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) {
        assert.ok(Math.abs(Number(across)) <= 180.001, `${across}`);
        if (wide < 360) assert.ok(Number(across) >= x && Number(across) <= x + wide, `${across} is off the map`);
        assert.ok(Number(down) >= y && Number(down) <= y + tall, `${down} is off the map`);
      }
    }
  });
});

test("a day in orbit is watched in under a minute and a half, and a coast eases in and out", () => {
  const { path } = flight("starship-flight-16");
  const line = timelineOf(path, "ship");
  const coasts = line.stretches.filter((one) => one.coast);
  assert.ok(coasts.length > 0);
  assert.ok(coasts.reduce((sum, one) => sum + one.watch, 0) < 200);
  assert.ok(coastWatch(80_000) < 90);
  const long = coasts.reduce((a, b) => (b.to - b.from > a.to - a.from ? b : a));
  near(hurryAt(line, long.from + 0.01), 1, 0.05);
  assert.ok(hurryAt(line, (long.from + long.to) / 2) > 500);
  // played as flown, a second is a second even there
  const middle = (long.from + long.to) / 2;
  near(step(line, middle, 1, false) - middle, 1, 1e-9);
  assert.ok(step(line, middle, 1, true) - middle > 500);
  assert.equal(step(line, line.to - 0.1, 5, true), line.to);
});

test("the pictures come at 60 a second, and at 30 once they are late", () => {
  const pace = new Pace();
  const run = (gap: number, seconds: number) => Array.from({ length: Math.ceil((seconds * 1000) / gap) }, () => pace.add(gap)).some(Boolean);
  assert.equal(run(16.7, 10), false);
  assert.equal(pace.half, false);
  assert.ok(pace.least < 16.7);
  // one long stop is not a slow picture
  pace.add(4_000);
  assert.equal(pace.half, false);
  assert.equal(run(26, 1), false);
  assert.equal(pace.half, false, "not on the first late second");
  run(16.7, 1);
  for (let i = 0; i < 12; i++) pace.add(i % 3 ? 16.7 : 150);
  run(16.7, 2);
  assert.equal(pace.half, false, "not for a few long stops while something loads");
  assert.equal(run(26, 2), false);
  assert.equal(pace.half, true);
  assert.ok(pace.least > 16.7 && pace.least < 33.3);
  assert.equal(run(33.3, 6), false, "30 a second is what was asked for");
  assert.equal(run(60, 3), true, "still late: fewer pixels");
});

test("a place comes back from a frame it was put into, and the way round the edge of the map is cut in two", () => {
  const frame = frameAt(26, -97, 20);
  const p = frameAt(26.01, -97.01, 1_000).at;
  const back = outOf(frame, into(frame, p));
  for (const i of [0, 1, 2]) near(back[i]!, p[i]!, 1e-6);
  assert.equal(lineOf([10, 20], [170, -170]), "M170.000 -10.000L180.000 -15.000M-180.000 -15.000L-170.000 -20.000");
  assert.equal(lineOf([10, 20], [170, 190]), lineOf([10, 20], [170, -170]));
});

test("the air glows on the way in from orbit, and not on the way up", () => {
  const { path } = flight("starship-flight-16");
  const glow = (t: number) => {
    const { height, speed } = craftAt(path, "ship", t, emptyState());
    return glowAt(height, speed);
  };
  assert.ok(Math.max(...every(0, 500, 500).map(glow)) < 0.35);
  assert.ok(Math.max(...every(endOf(path, "ship") - 2_000, endOf(path, "ship"), 500).map(glow)) > 0.8);
});

describe("the words", () => {
  test("are in both languages, with the same blanks", () => {
    assert.deepEqual(Object.keys(WORDS.ja), Object.keys(WORDS.en));
    const blanks = (text: string) => text.match(/\{\w+\}/g) ?? [];
    for (const key of Object.keys(WORDS.en) as (keyof typeof WORDS.en)[]) {
      assert.deepEqual(blanks(WORDS.ja[key]), blanks(WORDS.en[key]), key);
      assert.match(WORDS.ja[key], /[぀-ヿ一-鿿]/, key);
    }
  });

  test("write times, lengths and speeds", () => {
    assert.equal(timeText(-8), "T−0:08");
    assert.equal(timeText(-0.2), "T−0:01");
    assert.equal(timeText(0), "T+0:00");
    assert.equal(timeText(81_141), "T+22:32:21");
    assert.equal(lengthText(-0.2, "en"), "0 m");
    assert.equal(lengthText(37.4, "en"), "37 m");
    assert.equal(lengthText(2_340, "en"), "2.3 km");
    assert.equal(lengthText(13_317_000, "en"), "13,317 km");
    assert.equal(speedText(7_388.6, "en"), "26,599 km/h");
    assert.equal(engineText(3, 33, "en"), "3 of 33");
    assert.equal(engineText(3, 33, "ja"), "33基のうち3基");
    assert.equal(hurryText(187.3, "en"), "Coasting: shown 190 times faster");
    assert.deepEqual(basisText("calculated", "en"), ["Calculated", "Calculated between known points"]);
  });

  test("read a time as an attribute has it", () => {
    assert.equal(readTime("390"), 390);
    assert.equal(readTime("T+390.5"), 390.5);
    assert.equal(readTime("T-5"), -5);
    assert.equal(readTime("T−5"), -5);
    for (const wrong of [null, "", "soon", "1:30"]) assert.equal(readTime(wrong), null);
  });
});
