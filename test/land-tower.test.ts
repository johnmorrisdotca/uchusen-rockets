// The landings that end in the arms of a launch tower: the arms that are judged are the arms that are drawn, they close on what is between them, and a craft that is brought to them slowly is held.
import { strict as assert } from "node:assert";
import { type Light, Mesh, Points, Raycaster, Vector3 } from "three";
import { beforeAll, describe, test } from "vitest";
import { loadFlightPath } from "../src/flightpath/catalogue.ts";
import { craftAt, type FlightPath } from "../src/flightpath/index.ts";
import { onPicture, shotOf, sidesFrom, VIEWS } from "../src/land/camera.ts";
import { advance, begin, bite, comesDown, type Fly, type Help, type Input, STEP, wanted } from "../src/land/fly.ts";
import { adviceAt, scoreOf } from "../src/land/judge.ts";
import { LANDINGS, leastOf, powerAt, wayTo } from "../src/land/landings.ts";
import { awayFromTower, clearance, closedAt, type Field, fieldOf, noseOf, onDeck, onShip, restOf, roomAt, split, tiltOf } from "../src/land/places.ts";
import { WORDS } from "../src/land/words.ts";
import { Wardrobe } from "../src/replay/craft.ts";
import { Floodlight } from "../src/replay/floodlight.ts";
import { LaunchTower } from "../src/replay/site.ts";

type Pair = readonly [number, number];
const near = (a: number, b: number, off: number, what = "") => assert.ok(Math.abs(a - b) <= off, `${what} ${a} is not within ${off} of ${b}`);
const HELPS = { both: { upright: true, power: true }, upright: { upright: true, power: false }, power: { upright: false, power: true }, none: { upright: false, power: false } } as const satisfies Record<string, Help>;
const NOTHING: Input = { steer: [0, 0], power: 0 };
const clamp = (x: number, most = 1): number => Math.max(-most, Math.min(most, x));

const heavy = LANDINGS[1];
const { stands, limits } = heavy;
let path: FlightPath;
let field: Field;
let start: Fly;
beforeAll(async () => {
  path = await loadFlightPath(heavy.flight);
  field = fieldOf(heavy, path, awayFromTower(path));
  start = begin(field, path);
});

function flown(help: Help, pilot: (fly: Fly) => Input = () => NOTHING, from = start, seconds = 200): Fly {
  let fly = from;
  let input = NOTHING;
  for (let i = 0; i < seconds * 60 && !fly.touch; i++) {
    if (i % 6 === 0) input = pilot(fly);
    fly = advance(field, fly, input, help);
  }
  return fly;
}
/** A place so many metres along the arms and across them, east and south. */
const place = (along: number, across: number): Pair => [along * field.along[0] - across * field.along[1], along * field.along[1] + across * field.along[0]];
/** A booster upright with its pins so high over the rails, and so far along the arms and across them. */
const over = (gap: number, along = 0, across = 0, given: Partial<Fly> = {}): Fly => {
  const [x, z] = place(along, across);
  return { ...start, position: [x, restOf(field) + gap, z], velocity: [0, -1, 0], lean: [0, 0], swing: [0, 0], ...given };
};
/** Steers against the way the marker is off. */
const home = (fly: Fly): Pair => comesDown(field, fly).map((one) => clamp(-one / Math.max(4, clamp(clearance(field, fly) / 8, 60)))) as unknown as Pair;

describe("the arms of the tower", () => {
  test("a caught booster hangs where the real one did, and the arms point away from the tower", () => {
    const last = craftAt(path, heavy.craft, path.tracks[heavy.craft]!.t.at(-1)!);
    near(last.height, restOf(field), 0.3);
    near(clearance(field, over(0)), 0, 1e-9);
    near(Math.hypot(...field.along), 1, 1e-9);
    // tower 1 stands on the side of the land, to the west of its pad
    assert.ok(field.along[0] > 0.9);
    assert.equal(onDeck(field, 0, 0) || onShip(field, 0, 0), false);
  });

  test("the arms that are judged are the arms that are drawn, closed, wide and half way", () => {
    const tower = new LaunchTower(new Wardrobe(4, false));
    for (const closed of [1, 0.5, 0]) {
      // the drawing opens them by 14 degrees from closed to 0
      tower.set(1 - ((1 - closed) * stands.open) / 14, stands.rails);
      tower.group.updateMatrixWorld(true);
      const high = (x: number, z: number): number => new Raycaster(new Vector3(x, 160, z), new Vector3(0, -1, 0)).intersectObject(tower.group, true)[0]?.point.y ?? 0;
      for (const along of [-6, 0, 4])
        for (const side of [1, -1]) {
          const inner = stands.hull + roomAt(stands, along, closed);
          assert.ok(high(along, side * (inner - 1)) < 100, `${closed}, ${along}: nothing between the arms`);
          const rail = Math.max(...Array.from({ length: 12 }, (_, i) => high(along, side * (inner + i * 0.25))));
          near(rail, stands.rails, 0.9, `${closed}, ${along}: the rail`);
        }
    }
    const { wall } = stands;
    tower.set(1, stands.rails);
    const front = new Raycaster(new Vector3(0, 60, 5.9), new Vector3(-1, 0, 0)).intersectObject(tower.group, true).map((hit) => hit.point.x);
    near(Math.max(...front), -wall[0], 0.7, "the tower's face");
  });

  test("in the dark each arm carries a row of lamps, wherever it swings, and by day there are none", () => {
    const tower = new LaunchTower(new Wardrobe(4, false));
    const flood = new Floodlight(tower, stands.rails);
    const parts = <T>(kind: (node: unknown) => node is T): T[] => {
      const found: T[] = [];
      tower.group.traverse((node) => {
        if (kind(node)) found.push(node);
      });
      return found;
    };
    const rows = () => parts((node): node is Points => node instanceof Points && node.visible);
    const steel = () => new Set(parts((node): node is Mesh => node instanceof Mesh && !node.matrixAutoUpdate).map((arm) => arm.material));
    const lit = () => parts((node): node is Light => (node as Light).isLight && (node as Light).visible && (node as Light).intensity > 0);
    flood.set(0);
    const own = steel();
    assert.deepEqual([rows().length, lit().length], [0, 0]);
    for (const closed of [1, 0]) {
      tower.set(closed, stands.rails);
      flood.set(1);
      tower.group.updateMatrixWorld(true);
      const sides = rows().map((row) => {
        const at = row.geometry.getAttribute("position");
        const lamps = Array.from({ length: at.count }, (_, i) => new Vector3().fromBufferAttribute(at, i).applyMatrix4(row.matrixWorld));
        for (const lamp of lamps) {
          const under = new Raycaster(lamp, new Vector3(0, -1, 0)).intersectObject(tower.group, true).find((hit) => hit.object instanceof Mesh)!;
          assert.ok(under.distance < 3 && under.object.matrixAutoUpdate === false, `a lamp ${under.distance} m over the arm`);
        }
        return Math.sign(lamps.at(-1)!.z);
      });
      assert.deepEqual(sides.toSorted(), [-1, 1]);
      assert.equal(lit().length, 2);
      assert.ok(![...steel()].some((one) => own.has(one)), "the steel shows");
    }
    flood.set(0);
    assert.deepEqual([rows().length, lit().length, steel()], [0, 0, own]);
    flood.dispose();
    assert.equal(parts((node): node is Points => node instanceof Points).length, 0);
  });

  test("they close while the pins come down the last metres, and only on what is between them", () => {
    const closing = [30, stands.closes[0], 9, stands.closes[1], 0].map((gap) => closedAt(field, over(gap)));
    assert.deepEqual([closing[0], closing[1], closing[3], closing[4]], [0, 0, 1, 1]);
    assert.ok(closing[2]! > 0.3 && closing[2]! < 0.7);
    for (const [along, across, gap] of [[stands.reach + 1, 0, 1], [0, 30, 1], [-40, 0, 1], [0, 0, -5]] as const) assert.equal(closedAt(field, over(gap, along, across)), 0, `${along}, ${across}, ${gap}`);
  });

  test("the closing arms push a booster that is a little to one side to their middle, and that counts", () => {
    const { touch, pushed, position } = flown(HELPS.both, () => NOTHING, over(20, 1, 2.5));
    assert.equal(touch!.on, "arms");
    near(split(field, position[0], position[2])[1], 0, 0.05, "in the middle");
    near(pushed, 2.5, 0.4, "pushed");
    near(touch!.distance, Math.hypot(1, 2.5), 0.4, "the distance is where it would have been without the arms");
  });

  test("steered against an arm it is stood up by it, and its foot does not swing out the other way", () => {
    for (const side of [1, -1]) {
      const { touch, position } = flown(HELPS.upright, (fly) => ({ steer: place(0, side), power: wanted(field, fly) }), over(12));
      assert.equal(scoreOf(touch!, heavy).result, "landed", JSON.stringify(touch));
      near(split(field, position[0], position[2])[1], 0, 2.5, "metres across");
    }
  });

  test("a booster that comes down on an arm, sweeps into one or runs into the tower has struck it", () => {
    const wide = roomAt(stands, 0, 0);
    const high = stands.pins + 3;
    for (const [name, fly] of Object.entries({
      "down on an arm": over(high, 0, wide + 3),
      "sideways into an arm": over(30, 0, 0, { velocity: place(0, 9).flatMap((one, i) => (i ? [-6, one] : [one])) as unknown as Fly["velocity"] }),
      "into the tower": over(high, -16, 0, { velocity: place(-12, 0).flatMap((one, i) => (i ? [0, one] : [one])) as unknown as Fly["velocity"] }),
    })) {
      const { touch } = flown(HELPS.none, () => ({ steer: [0, 0], power: 0.1 }), fly);
      assert.equal(touch!.on, "struck", name);
      assert.deepEqual([scoreOf(touch!, heavy).result, scoreOf(touch!, heavy).total], ["struck", 0], name);
    }
  });

  test("past the ends of the arms, or beside them, it goes on to the ground", () => {
    for (const [along, across] of [[stands.reach + 8, 0], [0, 40]] as const) {
      const { touch, position } = flown(HELPS.both, () => NOTHING, over(20, along, across));
      assert.equal(touch!.on, "ground");
      assert.ok(position[1] < restOf(field) - 30);
      assert.equal(scoreOf(touch!, heavy).result, "missed");
      assert.equal(scoreOf(touch!, heavy).total, 0);
    }
  });
});

describe("the flight to the arms", () => {
  test("a careful pilot is caught with every help, and without any", () => {
    let lit = false;
    const power = (fly: Fly): number => {
      const want = wanted(field, fly);
      lit ||= want > heavy.brakes.lights;
      return lit && fly.velocity[1] < 0 ? Math.min(1, want) : 0;
    };
    // without the help, the push that brings the place and the sideways speed to nothing together in the time that is left
    const led = (fly: Fly): Pair => {
      const grip = bite(field, fly);
      const way = Math.sign(grip) || 1;
      const [gap, down] = [clearance(field, fly), Math.max(1, -fly.velocity[1])];
      const last = heavy.brakes.slow[0];
      const left = Math.max(4, (gap > last ? (2 * last) / 31 + (2 * (gap - last)) / (down + 30) : (2 * gap) / (down + 1)) - 3);
      return home(fly).map((one, i) => {
        const push = (-6 * fly.position[2 * i]!) / left ** 2 - (4 * fly.velocity[2 * i]!) / left;
        return clamp(((fly.power > 0 ? clamp(push / Math.max(6, grip), 0.2) : one * 0.2 * way) - fly.lean[i]!) * 5 * way);
      }) as unknown as Pair;
    };
    const pilots: Record<keyof typeof HELPS, readonly [least: number, pilot: (fly: Fly) => Input]> = {
      both: [90, (fly) => ({ steer: home(fly), power: 0 })],
      upright: [90, (fly) => ({ steer: home(fly), power: power(fly) })],
      power: [55, (fly) => ({ steer: led(fly), power: 0 })],
      none: [55, (fly) => ({ steer: led(fly), power: power(fly) })],
    };
    for (const [name, [least, pilot]] of Object.entries(pilots)) {
      lit = false;
      const { touch } = flown(HELPS[name as keyof typeof HELPS], pilot);
      const { result, total } = scoreOf(touch!, heavy);
      assert.equal(result, "landed", `${name}: ${JSON.stringify(touch)}`);
      assert.ok(total >= least, `${name}: ${total}`);
    }
  }, 30_000);

  test("with nobody at the controls it misses the arms", () => {
    for (const help of [HELPS.both, HELPS.none]) {
      const { touch } = flown(help);
      assert.equal(touch!.on, "ground");
      assert.ok(touch!.distance > 100, `${touch!.distance}`);
    }
  });

  test("the computer lights the engines as high as the real ones were lit, and brings it down slowly at the end", () => {
    let lit = 0;
    let slow = 0;
    const fly = flown(HELPS.both, (now) => {
      if (!lit && now.power > 0) lit = now.position[1];
      if (now.power > 0 && clearance(field, now) < heavy.brakes.slow[0]) slow += 6 * STEP;
      return { steer: home(now), power: 0 };
    });
    const track = path.tracks[heavy.craft]!;
    const real = craftAt(path, heavy.craft, track.t.at(-1)! - heavy.burn).height;
    near(lit, real, 450, "where they are lit");
    near(fly.burned, heavy.burn, 4, "how long they burn");
    assert.ok(slow > 12, `${slow} s for the last part`);
    assert.ok(fly.touch!.down < 2);
  });

  test("near the tower the upright help also takes the sideways speed off, and without it that is the reader's", () => {
    const sliding = over(150, 0, 0, { velocity: [8, -18, 0], power: 0.12, lit: true });
    const [held, loose] = [HELPS.both, HELPS.power].map((help) => flown(help, () => NOTHING, sliding, 9)) as [Fly, Fly];
    assert.ok(Math.abs(held.velocity[0]) < 1.5, `${held.velocity[0]}`);
    assert.ok(loose.velocity[0] > 7, `${loose.velocity[0]}`);
    // the marker says each as it is
    for (const [help, on] of [[HELPS.both, false], [HELPS.power, true]] as const) {
      const fly = flown(help, () => NOTHING, sliding);
      const [east] = comesDown(field, sliding, on);
      if (fly.touch!.on === "arms") near(east, fly.position[0], 3, "the marker");
      else assert.ok(east > 10, `${east}`);
    }
  });

  test("the same inputs always give the same landing", () => {
    const pilot = (fly: Fly): Input => ({ steer: [Math.sin(fly.n / 50), Math.cos(fly.n / 70)], power: fly.n > 700 ? 0.3 : 0 });
    for (const help of Object.values(HELPS)) assert.deepEqual(flown(help, pilot), flown(help, pilot));
  });

  test("the lever goes up by the same factor all the way, from the least to all of it", () => {
    for (const one of LANDINGS) {
      near(powerAt(one, 0), leastOf(one), 1e-12);
      assert.equal(powerAt(one, 1), 1);
      near(powerAt(one, 0.5) ** 2, leastOf(one), 1e-12);
      for (const way of [0, 0.3, 0.8, 1]) near(wayTo(one, powerAt(one, way)), way, 1e-12);
    }
  });
});

describe("what is said and seen of a catch", () => {
  const sides = sidesFrom(100);

  test("the limits are this landing's own", () => {
    const said = (fly: Fly, lands: Pair = [0, 0]) => adviceAt(field, fly, lands, sides, HELPS.none).say;
    const slow = { power: 0.12, lit: true, velocity: [0, -6, 0] } as const;
    assert.equal(said(over(60, 0, 0, slow)), "good");
    assert.match(said(over(60, 0, 0, slow), [heavy.near + 1, 0]), /^far-/);
    assert.match(said(over(60, 0, 0, { ...slow, velocity: [limits.speed, -6, 0] })), /^drift-/);
    assert.equal(said(over(60, 0, 0, { ...slow, lean: [0.08, 0] })), "lean");
    // the computer that holds it leans it on purpose, to take the sideways speed off
    assert.equal(adviceAt(field, over(60, 0, 0, { ...slow, lean: [0.08, 0] }), [0, 0], sides, HELPS.both).say, "good");
    assert.equal(adviceAt(field, over(10, 0, 0, { ...slow, lean: [0.08, 0] }), [0, 0], sides, HELPS.both).say, "lean");
    const high = over(1_800, 0, 0, { velocity: [0, -300, 0] });
    assert.ok(wanted(field, high) > heavy.brakes.lights);
    assert.equal(said(high), "light");
    assert.equal(said({ ...high, power: 0.12 }), "more");
    assert.equal(said(over(100, 0, 0, { velocity: [0, -200, 0] })), "fast");
  });

  test("the booster and the place it comes to are inside the picture all the way down", () => {
    const length = 71;
    const side = (Math.atan2(field.along[0], -field.along[1]) * 180) / Math.PI + 24;
    for (const [aspect, covered] of [[1.78, [0, 0]], [1.2, [0, 0]], [0.83, [0.18, 0.04]]] as const) {
      let fly = start;
      for (let i = 0; !fly.touch; i++) {
        if (i % 30 === 0) {
          const gap = clearance(field, fly);
          const nose = noseOf(field, fly);
          const shot = shotOf({ at: fly.position, nose, gap: Math.max(0, gap), view: VIEWS.tower, length, pivot: field.pivot, side, aspect, covered, aside: 0 });
          const where = `${aspect} wide, ${gap.toFixed(0)} m to go`;
          for (const up of [length - field.pivot, -field.pivot]) {
            const end = onPicture(shot, aspect, [nose[0] * up, nose[1] * up, nose[2] * up]);
            assert.ok(end.ahead && end.x > 0.02 && end.x < 0.98 && end.y > covered[0] + 0.02 && end.y < 0.98, `${where}: the booster at ${end.x.toFixed(2)}, ${end.y.toFixed(2)}`);
          }
          const arms = onPicture(shot, aspect, [-fly.position[0], stands.rails - fly.position[1], -fly.position[2]]);
          assert.ok(arms.ahead && arms.x > 0.05 && arms.x < 0.95 && arms.y > 0.05 && arms.y < 0.95, `${where}: the arms at ${arms.x.toFixed(2)}, ${arms.y.toFixed(2)}`);
        }
        fly = advance(field, fly, { steer: home(fly), power: 0 }, HELPS.both);
      }
      assert.equal(fly.touch!.on, "arms");
      assert.ok(tiltOf(field, fly) < limits.tilt);
    }
  }, 60_000);

  test("every word of its own takes the place of one that the others use", () => {
    for (const language of ["en", "ja"] as const)
      for (const key of Object.keys(WORDS[language])) if (key.endsWith("-tower")) assert.ok(key.slice(0, -6) in WORDS[language], key);
  });
});
