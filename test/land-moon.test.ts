// The landing on the Moon: its ground, the flight over it, what is lost and why, the look back, and the camera.
import { strict as assert } from "node:assert";
import { readFileSync, statSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import { describe, test } from "vitest";
import { enough, type Log, type Look, lookBack, lookText } from "../src/land/back.ts";
import { onPicture, sidesFrom } from "../src/land/camera.ts";
import { type Wreck, wreckAt, wreckOf } from "../src/land/crash.ts";
import { advance, comesDown, type Fly, type Help, type Input } from "../src/land/fly.ts";
import { adviceAt, roughAt, scoreOf, sideMost } from "../src/land/judge.ts";
import { givenAt, landingOf } from "../src/land/landings.ts";
import { blockAt, clearance, type Open, type Pair, standsAt, tiltOf } from "../src/land/places.ts";
import { groundOf, heightAt, MOON_RADIUS, tallOf, WEST } from "../src/moon/ground.ts";
import { shotBehind } from "../src/moon/shot.ts";
import { moonField, moonStart, PULL, SIZE, START } from "../src/moon/way.ts";

const near = (a: number, b: number, off: number, what = "") => assert.ok(Math.abs(a - b) <= off, `${what} ${a} is not within ${off} of ${b}`);
const bytes = new Uint8Array(inflateRawSync(readFileSync("models/ground/tranquility.bin")));
const ground = groundOf(bytes);
const landing = landingOf("apollo-11");
const field = moonField(landing, ground);
const start = moonStart(field);
const { limits } = landing;
const { rise, foot } = landing.stands as Open;
const HELPS = { both: { upright: true, power: true }, upright: { upright: true, power: false }, power: { upright: false, power: true }, none: { upright: false, power: false } } as const satisfies Record<string, Help>;
const sides = sidesFrom(90);
const NOTHING: Input = { steer: [0, 0], power: 0 };

/** Steers so that it comes down on a place. */
const toward = (to: Pair = [0, 0], loose = false) => (fly: Fly): Input => {
  const most = Math.max(4, Math.min(60, clearance(field, fly) / 8));
  const [east, south] = comesDown(field, fly, loose).map((one, i) => Math.max(-1, Math.min(1, (to[i]! - one) / most))) as [number, number];
  return { steer: [east, south], power: 0 };
};
/** Flies to the end. The pilot decides three times a second. */
function flown(help: Help, pilot: (fly: Fly) => Input, from = start): { log: Log; fly: Fly; score: ReturnType<typeof scoreOf> } {
  const log: Log = { flies: [from], inputs: [], help };
  let fly = from;
  let input = NOTHING;
  for (let i = 0; !fly.touch; i++) {
    assert.ok(i < 60 * 260, "it never came down");
    if (i % 20 === 0) input = pilot(fly);
    fly = advance(field, fly, input, help);
    log.flies.push(fly);
    log.inputs.push(input);
  }
  return { log, fly, score: scoreOf(fly.touch, landing) };
}
/** A craft upright over a place, so many metres over the ground, moving as is said. */
const over = ([east, south]: Pair, gap: number, given: Partial<Fly> = {}): Fly => {
  const fly: Fly = { ...start, position: [east, 0, south], velocity: [0, -0.5, 0], lean: [0, 0], swing: [0, 0], power: 0, ...given };
  return { ...fly, position: [east, gap - clearance(field, fly), south] };
};
function broken(fly: Fly): { wreck: Wreck; score: ReturnType<typeof scoreOf> } {
  const { log, fly: last, score } = flown(HELPS.none, () => NOTHING, fly);
  assert.ok(score.loss, score.result);
  return { wreck: wreckOf(field, log.flies.at(-2)!, last, score.loss, { tall: SIZE.height, radius: SIZE.radius }), score };
}
const looked = (log: Log): Look | null => {
  const work = lookBack(field, log);
  let next = work.next();
  while (!next.done) next = work.next();
  return next.value;
};

describe("the ground", () => {
  test("it is small, and comes out the same each time", () => {
    const size = ["tranquility.bin", "tranquility-near.webp", "tranquility-middle.webp"].reduce((sum, file) => sum + statSync(`models/ground/${file}`).size, 0);
    assert.ok(size < 500_000, `${size}`);
    const again = groundOf(bytes);
    assert.deepEqual(again.rocks, ground.rocks);
    for (const [east, south] of [[0, 0], [310, -75], [813, -40], [-900, 1_200], [5_000, -9_000]] as const) assert.equal(heightAt(again, east, south), heightAt(ground, east, south));
  });

  test("West Crater lies where the crew flew past it, and Eagle's place is one to stand on", () => {
    const floor = field.ground!.heightAt(WEST.east, WEST.south);
    const rim = [0, 1, 2, 3].map((i) => field.ground!.heightAt(WEST.east + WEST.rim * Math.cos((i * Math.PI) / 2), WEST.south + WEST.rim * Math.sin((i * Math.PI) / 2)));
    for (const one of rim) assert.ok(one - floor > 15, `${one} over ${floor}`);
    assert.equal(field.ground!.heightAt(0, 0), 0);
    near(standsAt(field, 0, 0).tilt, landing.real.tilt!.value!, 1);
    for (const [east, south] of [[0, 0], [5, 0], [-5, 5], [0, -8]] as const) assert.equal(roughAt(field, [east, south]), false);
  });

  test("the landing is judged on the ground and the blocks that are drawn", () => {
    const zero = heightAt(ground, 0, 0);
    for (let i = 0; i < 60; i++) {
      const [east, south] = [900 - 31 * i, -300 + 11 * i];
      near(field.ground!.heightAt(east, south), heightAt(ground, east, south) - zero - (east * east + south * south) / (2 * MOON_RADIUS), 1e-9);
    }
    const high = ground.rocks.filter((rock) => tallOf(rock) > rise);
    assert.deepEqual(field.ground!.rocks.map(({ east, south }) => [east, south]), high.map(({ east, south }) => [east, south]));
    assert.ok(high.length > 40 && high.length < ground.rocks.length / 5, `${high.length}`);
    // what can tip it is no pebble: it is seen in time
    for (const { wide } of high) assert.ok(wide > 0.8, `${wide}`);
  });
});

describe("the flight", () => {
  test("it starts as the report's figures have it", () => {
    near(clearance(field, start), START.high - field.ground!.heightAt(START.east, START.south), 2);
    near(Math.hypot(start.velocity[0], start.velocity[2]), 17.5, 1e-9);
    assert.equal(start.velocity[1], -3);
    near(tiltOf(field, start), 5, 1e-6);
    near(PULL, 1.624, 0.001);
  });

  test("nothing but the Moon's pull holds it: no air", () => {
    const from = over([0, 0], 100, { velocity: [30, 0, 0] });
    let fly = from;
    for (let i = 0; i < 300; i++) fly = advance(field, fly, NOTHING, HELPS.none);
    near(fly.velocity[1], -5 * PULL, 0.01);
    near(fly.velocity[0], 30, 0.01);
  });

  test("the engine never runs between 65% and its most, and never over that", () => {
    assert.deepEqual([0.3, 0.65, 0.7, 0.85, 1].map((power) => givenAt(landing, power)), [0.3, 0.65, 0.65, 0.925, 0.925]);
    let fly = over([0, 0], 100);
    for (let i = 0; i < 240; i++) fly = advance(field, fly, { steer: [0, 0], power: 0.72 }, HELPS.none);
    near(fly.power, 0.65, 1e-9);
  });

  test("left alone with both assists it comes down short, by West Crater, as far as the report says the real one would have", () => {
    const { score } = flown(HELPS.both, () => NOTHING);
    assert.equal(score.result, "landed");
    // about 1,100 feet up range of where Eagle stands (nasa-lm-descent)
    near(score.touch.distance, 335, 40);
    assert.equal(score.points.distance, 0);
  });

  test("steered to Eagle's place it gets nearly every point, with more propellant left than the real one", () => {
    const { score } = flown(HELPS.both, toward());
    assert.equal(score.result, "landed");
    assert.ok(score.total >= 95, JSON.stringify(score.points));
    assert.ok(score.touch.left > 200 && score.touch.burned < landing.burn);
  });

  test("the propellant that is needed is less than what there is at the start", () => {
    const spare = enough(field, start);
    assert.ok(spare > 1.5 && spare < 4, `${spare}`);
  });
});

describe("what is lost", () => {
  test("the sideways speed that its legs take is less the faster it comes down", () => {
    assert.equal(sideMost(landing, 0.5), limits.side);
    near(sideMost(landing, 2.5), (0.55 * 4) / 3, 1e-9);
    assert.equal(sideMost(landing, 3.05), 0);
    const touches = ([down, side]: readonly [number, number]) => scoreOf(flown(HELPS.none, () => NOTHING, over([0, 0], 0.02, { velocity: [side, -down, 0] })).fly.touch!, landing).result;
    assert.deepEqual(([[0.8, 0.6], [0.8, 1.6], [2.6, 0.9], [3.4, 0]] as const).map(touches), ["landed", "slid", "slid", "too-fast"]);
  });

  test("on a block, and only over one that is too high for its legs", () => {
    const block = field.ground!.rocks.find(({ east, south, tall }) => tall > 0.9 && standsAt(field, east, south).tilt < 5)!;
    assert.equal(blockAt(field, block.east, block.south), block);
    const { score } = broken(over([block.east, block.south], 5));
    assert.equal(score.result, "struck");
    assert.equal(score.total, 0);
    const out = foot + block.wide / 2 + 0.1;
    assert.notEqual(blockAt(field, block.east + out, block.south), block);
    assert.equal(adviceAt(field, over([block.east, block.south], 30), [block.east, block.south], sides, HELPS.both).say, "rough");
    assert.equal(adviceAt(field, over([0, 0], 30), [0, 0], sides, HELPS.both).say, "good");
  });

  test("on the wall of West Crater it falls over", () => {
    let steep: Pair = [0, 0];
    for (let r = 20; r < WEST.rim; r += 2) if (!blockAt(field, WEST.east - r, WEST.south) && standsAt(field, WEST.east - r, WEST.south).tilt > limits.tilt + 4) steep = [WEST.east - r, WEST.south];
    assert.notDeepEqual(steep, [0, 0]);
    assert.equal(broken(over(steep, 1)).score.result, "tipped");
  });

  test("too fast: it breaks in its two stages, and with no air nothing burns on", () => {
    const { wreck, score } = broken(over([0, 0], 60, { velocity: [2, -8, 0] }));
    assert.equal(score.loss, "too-fast");
    wreckAt(wreck, 0.8);
    assert.equal(wreck.chunks.length, 2);
    assert.equal(wreck.fire, null);
    wreckAt(wreck, 20);
    for (const { at, speed } of wreck.chunks) {
      assert.ok(Math.hypot(...speed) < 0.6, `${speed}`);
      near(at[1], field.ground!.heightAt(at[0], at[2]), 4);
    }
  });

  test("sliding: it goes over the way it was moving, and stays on the ground", () => {
    const { wreck, score } = broken(over([0, 0], 0.1, { velocity: [-3, -0.6, 0] }));
    assert.equal(score.loss, "slid");
    wreckAt(wreck, 20);
    const [{ turn: [x, y, z, w], at }] = wreck.chunks as [Wreck["chunks"][number]];
    assert.ok(1 - 2 * (x * x + z * z) < 0.5, "it lies");
    assert.ok(2 * (x * y - z * w) < -0.5, "to the west");
    near(at[1], field.ground!.heightAt(at[0], at[2]), 4);
  });
});

describe("the look back", () => {
  test("too little power: when it was too late, and that more of it would have done", () => {
    const { log, score } = flown(HELPS.upright, () => ({ steer: [0, 0], power: 0.21 }));
    assert.equal(score.result, "too-fast");
    const look = looked(log)!;
    assert.equal(look.by, "power");
    assert.ok(look.power > 0);
    near((log.inputs.length - look.n) / 60, 4, 2);
    assert.match(lookText(field, log, look, false, sides, "en").join(" "), /above the ground.*More power/);
    assert.match(lookText(field, log, look, false, sides, "ja").join(""), /地面の\d+/);
  });

  test("after a long slide it finds the moment late in the flight, with somewhere to stand near by", () => {
    const { log, score } = flown(HELPS.power, (fly) => (clearance(field, fly) > 10 ? toward([0, 0], true)(fly) : { steer: [-0.7, 0], power: 0 }));
    assert.equal(score.result, "slid");
    const look = looked(log)!;
    assert.equal(look.by, "steer");
    assert.ok(log.inputs.length - look.n < 40 * 60, `${log.inputs.length - look.n}`);
  });
});

test("the camera has the craft in its picture all the way down, on a wide screen and on a phone", () => {
  for (const [aspect, covered] of [[1.78, [0.1, 0]], [0.56, [0.11, 0.2]]] as const) {
    const { log } = flown(HELPS.both, toward());
    for (const fly of log.flies.filter((_, i) => i % 60 === 0)) {
      const gap = Math.max(0, clearance(field, fly));
      const shot = shotBehind({ at: fly.position, gap, sides, aspect, covered, aside: 0, far: 1, heightAt: field.ground!.heightAt });
      for (const up of [-2.5, 0, 3]) {
        const { ahead, x, y } = onPicture(shot, aspect, [0, up, 0]);
        assert.ok(ahead && x > 0.1 && x < 0.9 && y > covered[0] && y < 0.98 - covered[1], `${aspect}: ${x.toFixed(2)}, ${y.toFixed(2)} with ${gap.toFixed(0)} m to go`);
      }
      const floor = field.ground!.heightAt(fly.position[0] + shot.eye[0], fly.position[2] + shot.eye[2]);
      assert.ok(fly.position[1] + shot.eye[1] - floor > 1.5, "over the ground");
    }
  }
});
