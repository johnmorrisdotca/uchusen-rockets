// Ships for crews and cargo: each keeps its source's sizes, and its line drawing and its painted model fill one box.
import assert from "node:assert/strict";
import { test } from "vitest";
import { build } from "../src/build/index.ts";
import { partnersOf, ROCKETS, variantOf } from "../src/index.ts";

const CRAFT: readonly [keyof typeof ROCKETS, number, number, number, number, string][] = [
  // id, height, width, span across the wings or the pods, top, maker
  ["orion", 8.13, 5.03, 19, 8.13, "nasa"],
  ["starliner", 5.03, 4.57, 5.37, 5.03, "boeing"],
  ["soyuz-ms", 7, 2.72, 10.6, 7.98, "russia"],
  ["progress-ms", 7.4, 2.72, 10.7, 8.38, "russia"],
  ["htv", 9.8, 4.4, 4.4, 9.8, "japan"],
  ["htv-x", 8, 4.4, 18.2, 8, "japan"],
  ["atv", 9.794, 4.48, 22.281, 10.3, "europe"],
  ["cygnus", 6.39, 3.05, 10.72, 6.39, "northrop-grumman"],
  ["dream-chaser", 13.71, 4.57, 4.57, 13.71, "sierra"],
  ["shenzhou", 9, 2.8, 17, 9, "china"],
  ["tianzhou", 10.6, 3.35, 14.9, 10.6, "china"],
  ["x-37b", 8.92, 4.55, 4.55, 8.92, "boeing"],
];

for (const [id, height, width, span, top, maker] of CRAFT) {
  test(`${id}: the sizes of its sources, in the facts and in the drawing`, () => {
    const facts = variantOf(id, id)?.facts;
    assert.equal(facts?.height.value, height);
    assert.equal(facts?.diameter.value, width);
    assert.equal(ROCKETS[id].maker, maker);
    const built = build({ rocket: id, variant: id });
    const box = built.boundsOf("together");
    assert.ok(Math.abs(box.max[1] - top) < 0.05 && Math.abs(box.min[1]) < 0.05, `${box.min[1]} to ${box.max[1]}`);
    const wide = id === "orion" ? 2 * box.max[2] : box.max[0] - box.min[0];
    assert.ok(Math.abs(wide - span) < 0.1, `${wide} against ${span}`);
    assert.deepEqual(built.parts[0]?.record.painted, { file: `${id}-craft.glb`, credit: null });
    assert.ok(built.svg({ look: "line" }).startsWith("<svg"));
  });
}

test("some carry crews and the others carry cargo", () => {
  for (const id of ["orion", "starliner", "soyuz-ms", "shenzhou"] as const) assert.ok(ROCKETS[id].tags.includes("crew-capsule"), id);
  for (const id of ["progress-ms", "htv", "htv-x", "atv", "cygnus", "dream-chaser", "tianzhou", "x-37b"] as const) {
    assert.ok(ROCKETS[id].tags.includes("spacecraft"), id);
    assert.equal(ROCKETS[id].tags.includes("crew-capsule"), false, id);
  }
  assert.ok(partnersOf("orion").length > 20, "NASA and ESA's Member States");
  assert.equal(variantOf("dream-chaser", "dream-chaser")?.firstFlight.value, null);
});

test("Buran: the sizes of its sources, alone and on Energia's empty side", () => {
  const alone = build({ rocket: "buran" });
  const box = alone.boundsOf("together");
  assert.ok(Math.abs(box.max[1] - 36.37) < 0.05 && Math.abs(box.min[1]) < 0.05, `${box.min[1]} to ${box.max[1]}`);
  assert.ok(Math.abs(box.max[0] - box.min[0] - 23.92) < 0.05);
  assert.ok(box.min[2] < -10, "its tail fin is to the rear, as the Shuttle's orbiter has it");
  assert.ok(ROCKETS.buran.tags.includes("shuttle"));
  const stack = build({ rocket: "energia", variant: "buran" });
  assert.deepEqual(stack.parts.map((part) => part.slot), ["first-stage", "orbiter", "booster-1", "booster-2", "booster-3", "booster-4"]);
  assert.equal(stack.parts[1]?.record.painted?.file, alone.parts[0]?.record.painted?.file);
  const whole = stack.boundsOf("together");
  assert.ok(Math.abs(whole.max[1] - 58.765) < 0.05 && whole.min[1] > -0.1);
  assert.ok(whole.min[2] < -18 && whole.max[2] < 6, `${whole.min[2]} to ${whole.max[2]}`);
  assert.deepEqual(build({ rocket: "energia", variant: "buran", form: "space" }).parts.map((part) => part.slot), ["orbiter"]);
  assert.equal(build({ rocket: "energia" }).parts.length, 5);
});
