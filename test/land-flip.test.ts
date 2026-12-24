// The landing of a ship that falls lying flat: it slides to where it is tipped, stands up once and in time, and is then flown into the arms like a booster.
import { strict as assert } from "node:assert";
import { beforeAll, describe, test } from "vitest";
import { loadFlightPath } from "../src/flightpath/catalogue.ts";
import { craftAt, type FlightPath } from "../src/flightpath/index.ts";
import { onPicture, shotOf, sidesFrom, VIEWS } from "../src/land/camera.ts";
import { advance, begin, bite, comesDown, type Fly, type Help, type Input, STANDS, STEP, wanted } from "../src/land/fly.ts";
import { adviceAt, scoreOf } from "../src/land/judge.ts";
import { LANDINGS } from "../src/land/landings.ts";
import { awayFromTower, axisOf, clearance, type Field, fieldOf, noseOf, restOf, split, tiltOf } from "../src/land/places.ts";
import { dot, sizeOf } from "../src/replay/place.ts";

type Pair = readonly [number, number];
const near = (a: number, b: number, off: number, what = "") => assert.ok(Math.abs(a - b) <= off, `${what} ${a} is not within ${off} of ${b}`);
const HELPS = { both: { upright: true, power: true }, upright: { upright: true, power: false }, power: { upright: false, power: true }, none: { upright: false, power: false } } as const satisfies Record<string, Help>;
const NOTHING: Input = { steer: [0, 0], power: 0 };
const clamp = (x: number, most = 1): number => Math.max(-most, Math.min(most, x));

const ship = LANDINGS[2];
const { flip } = ship;
let path: FlightPath;
let field: Field;
let start: Fly;
beforeAll(async () => {
  path = await loadFlightPath(ship.flight);
  field = fieldOf(ship, path, awayFromTower(path));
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
/** A direction along the arms and across them, east and south. */
const way = (along: number, across: number): Pair => [along * field.along[0] - across * field.along[1], along * field.along[1] + across * field.along[0]];
/** Steers against the way the marker is off. */
const home = (fly: Fly): Pair => comesDown(field, fly).map((one) => clamp(-one / Math.max(4, clamp(clearance(field, fly) / 8, 60)))) as unknown as Pair;
/** The power of a careful pilot: enough for the flip, and then what stops it in time. */
const power = (fly: Fly): number => (fly.lie > STANDS ? (fly.flips ? flip.power : 0) : fly.velocity[1] < 0 ? Math.min(1, wanted(field, fly)) : 0);
const under = (height: number) => (fly: Fly): Input => ({ steer: home(fly), power: power(fly), stand: clearance(field, fly) < height });

describe("the fall", () => {
  test("starts where the real ship was, lying flat with its nose out over the arms and a little up", () => {
    const real = craftAt(path, "ship", path.tracks.ship!.t.at(-1)! - ship.from);
    near(start.position[1], real.height, 5);
    near(-start.velocity[1], -real.climb, 1);
    assert.equal(start.lie, Math.PI / 2);
    const nose = noseOf(field, start);
    near(sizeOf(nose), 1, 1e-9);
    assert.ok(nose[1] > 0.1 && nose[1] < 0.3, `${nose[1]}`);
    assert.ok(split(field, nose[0], nose[2])[0] > 0.95);
    near(dot(nose, axisOf(start.lean)), 0, 1e-9, "its back is square to its nose");
    near(clearance(field, { ...start, position: [0, restOf(field), 0], lean: [0, 0], lie: 0 }), 0, 1e-9);
  });

  test("it falls at the pace of the real one, and at a steady pace", () => {
    const real = path.tracks.ship!.t.at(-1)! - ship.from;
    // the real one kept its nose up a little, so it fell a little faster
    for (const [seconds, off] of [[5, 40], [10, 80], [20, 140]] as const) near(flown(HELPS.upright, () => NOTHING, start, seconds).position[1], craftAt(path, "ship", real + seconds).height, off, `${seconds} s`);
    near(-flown(HELPS.upright, () => NOTHING, start, 20).velocity[1], 102, 3);
  });

  test("steering pushes it that way while it lies, as it does once it stands", () => {
    const flat = { ...start, lean: [0, 0], velocity: [0, -110, 0] } as const;
    const standing = { ...flat, lie: 0, flips: true, velocity: [0, -20, 0], power: 0.4 } as const;
    for (const [name, from] of Object.entries({ flat, standing }))
      for (const push of [way(1, 0), way(-1, 0), way(0, 1), way(0, -1)]) {
        assert.ok(bite(field, from) > 0);
        const [still, pushed] = [NOTHING, { steer: push, power: from.power }].map((input) => flown(HELPS.upright, () => ({ ...input, power: from.power }), from, 4)) as [Fly, Fly];
        const moved = (pushed.velocity[0] - still.velocity[0]) * push[0] + (pushed.velocity[2] - still.velocity[2]) * push[1];
        assert.ok(moved > 2, `${name}, ${push}: ${moved}`);
      }
  });

  test("left alone with no help it falls flat to the ground", () => {
    const { touch, lie, burned } = flown(HELPS.none);
    assert.deepEqual([touch!.on, lie, burned, scoreOf(touch!, ship).total], ["ground", Math.PI / 2, 0, 0]);
    assert.ok(touch!.speed > 90);
  });
});

describe("the flip", () => {
  test("the computer starts it only where it helps with everything, and lights the engines for it", () => {
    for (const [name, help] of Object.entries(HELPS)) {
      const before = flown(help, () => NOTHING, start, 23);
      assert.deepEqual([before.flips, before.power], [false, 0], name);
      const fly = flown(help, () => NOTHING, start, 27);
      assert.equal(fly.flips, name === "both", name);
      assert.equal(fly.power > 0, name === "both", name);
    }
  });

  test("once asked it goes on by itself, takes about seven seconds, and ends upright", () => {
    const asked = advance(field, start, { ...NOTHING, stand: true }, HELPS.upright);
    assert.equal(asked.flips, true);
    let fly = asked;
    let [last, fastest] = [fly.lie, 0];
    while (fly.lie > 0.02) {
      fly = advance(field, fly, NOTHING, HELPS.upright);
      assert.ok(fly.lie <= last);
      fastest = Math.max(fastest, (last - fly.lie) / STEP);
      last = fly.lie;
    }
    near((fly.n - asked.n) * STEP, 7, 1.2, "seconds");
    near(fastest, 0.35, 0.01, "radians a second");
    assert.ok(tiltOf(field, fly) < 3);
    assert.equal(flown(HELPS.upright, () => NOTHING, fly, 2).lie, 0);
  });

  test("flown well it is caught with every help, about as long after the start as the real one", () => {
    const [both, upright] = [flown(HELPS.both, (fly) => ({ steer: home(fly), power: 0 })), flown(HELPS.upright, under(flip.at))];
    for (const fly of [both, upright]) {
      const { result, total } = scoreOf(fly.touch!, ship);
      assert.equal(result, "landed", JSON.stringify(fly.touch));
      assert.ok(total >= 92, `${total}`);
      near(fly.n * STEP, ship.from, 6, "seconds");
      near(fly.burned, ship.burn, 4, "seconds of burning");
    }
    // without the help that holds it, the reader brings the lean and the sideways speed to nothing
    const led = (fly: Fly): Pair => {
      const [gap, down] = [clearance(field, fly), Math.max(1, -fly.velocity[1])];
      if (fly.lie > STANDS || gap > 330) return comesDown(field, fly, true).map((one, i) => clamp((clamp(-one / Math.max(150, gap / 2), 0.2) - fly.lean[i]!) * 4)) as unknown as Pair;
      const [last, pace] = ship.brakes.slow;
      const left = Math.max(4, (gap > last ? (2 * last) / (pace + 1) + (2 * (gap - last)) / (down + pace) : (2 * gap) / (down + 1)) - 3);
      return [0, 1].map((i) => clamp((clamp(((-6 * fly.position[2 * i]!) / left ** 2 - (4 * fly.velocity[2 * i]!) / left) / Math.max(6, bite(field, fly)), 0.2) - fly.lean[i]!) * 5)) as unknown as Pair;
    };
    for (const name of ["power", "none"] as const) {
      const { touch } = flown(HELPS[name], (fly) => ({ steer: led(fly), power: name === "none" ? power(fly) : 0, stand: clearance(field, fly) < flip.at * 1.1 }));
      const { result, total } = scoreOf(touch!, ship);
      assert.equal(result, "landed", `${name}: ${JSON.stringify(touch)}`);
      assert.ok(total >= 70, `${name}: ${total}`);
    }
  }, 30_000);

  test("too late it is lost, and much too early it runs short of propellant", () => {
    const at = (height: number) => scoreOf(flown(HELPS.upright, under(height)).touch!, ship);
    const [late, good, early] = [at(450), at(flip.at), at(1_800)] as const;
    assert.notEqual(late.result, "landed");
    assert.equal(late.total, 0);
    assert.ok(early.points.left < good.points.left - 4, `${early.points.left}, ${good.points.left}`);
  });

  test("with nobody at the controls it stands up, and comes down far from the arms", () => {
    const { touch, flips } = flown(HELPS.both);
    assert.deepEqual([flips, touch!.on, scoreOf(touch!, ship).total], [true, "ground", 0]);
    assert.ok(touch!.distance > 100);
  });

  test("the same inputs always give the same landing", () => {
    const pilot = (fly: Fly): Input => ({ steer: [Math.sin(fly.n / 50), Math.cos(fly.n / 70)], power: fly.n > 1_500 ? 0.4 : 0, stand: fly.n > 1_400 });
    for (const help of Object.values(HELPS)) assert.deepEqual(flown(help, pilot), flown(help, pilot));
  });

  test("a ship that still lies when it comes to the arms or the tower strikes them", () => {
    const { rails, wall } = ship.stands;
    const lying = { ...start, lean: [0, 0], velocity: [0, -60, 0] } as const;
    for (const [name, position] of Object.entries({ "the arms": [0, rails + 40, 0], "the tower": [-wall[0] * field.along[0], wall[2] + 30, -wall[0] * field.along[1]] } as const)) {
      const { touch } = flown(HELPS.none, () => NOTHING, { ...lying, position });
      assert.equal(touch!.on, "struck", name);
      assert.ok(touch!.tilt > 80);
    }
  });
});

describe("what is said and seen of a flip", () => {
  const sides = sidesFrom(100);
  const said = (fly: Fly, help: Help) => adviceAt(field, fly, [0, 0], sides, help).say;

  test("a reader who has to start it is told to, a little before the computer would", () => {
    const high = (gap: number, given: Partial<Fly> = {}): Fly => ({ ...start, lean: [0, 0], position: [0, restOf(field) + gap, 0], ...given });
    for (const help of [HELPS.upright, HELPS.power, HELPS.none]) {
      assert.equal(said(high(1_500), help), "good");
      assert.equal(said(high(flip.at * 1.1), help), "flip");
      assert.equal(said(high(60), help), "flip");
    }
    assert.equal(said(high(flip.at * 1.1), HELPS.both), "good");
    // then the engines are the next thing, where nobody lights them
    assert.equal(said(high(700, { flips: true, lie: 1.2 }), HELPS.upright), "light");
    assert.notEqual(said(high(700, { flips: true, lie: 1.2, power: 0.4, lit: true }), HELPS.power), "light");
  });

  test("the ship and the arms are inside the picture all the way down", () => {
    const length = 52.1;
    const side = (Math.atan2(field.along[0], -field.along[1]) * 180) / Math.PI + 62;
    for (const [aspect, covered] of [[1.78, [0, 0]], [1.2, [0, 0]], [0.83, [0.18, 0.04]]] as const) {
      let fly = start;
      for (let i = 0; !fly.touch; i++) {
        if (i % 30 === 0) {
          const gap = clearance(field, fly);
          const nose = noseOf(field, fly);
          const shot = shotOf({ at: fly.position, nose, gap: Math.max(0, gap), view: VIEWS.ship, length, pivot: field.pivot, side, aspect, covered, aside: 0 });
          const where = `${aspect} wide, ${gap.toFixed(0)} m to go`;
          for (const up of [length - field.pivot, -field.pivot]) {
            const end = onPicture(shot, aspect, [nose[0] * up, nose[1] * up, nose[2] * up]);
            assert.ok(end.ahead && end.x > 0.02 && end.x < 0.98 && end.y > covered[0] + 0.02 && end.y < 0.98, `${where}: the ship at ${end.x.toFixed(2)}, ${end.y.toFixed(2)}`);
          }
          const arms = onPicture(shot, aspect, [-fly.position[0], ship.stands.rails - fly.position[1], -fly.position[2]]);
          assert.ok(arms.ahead && arms.x > 0.05 && arms.x < 0.95 && arms.y > 0.05 && arms.y < 0.95, `${where}: the arms at ${arms.x.toFixed(2)}, ${arms.y.toFixed(2)}`);
        }
        fly = advance(field, fly, { steer: home(fly), power: 0 }, HELPS.both);
      }
      assert.equal(fly.touch!.on, "arms");
    }
  }, 60_000);
});
