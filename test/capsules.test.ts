// Orion, Starliner, Soyuz MS and Progress MS: each keeps its source's sizes, and its line drawing and its painted model fill one box.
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

test("Progress carries cargo and the other three carry crews", () => {
  for (const id of ["orion", "starliner", "soyuz-ms"] as const) assert.ok(ROCKETS[id].tags.includes("crew-capsule"), id);
  assert.ok(ROCKETS["progress-ms"].tags.includes("spacecraft"));
  assert.equal(ROCKETS["progress-ms"].tags.includes("crew-capsule"), false);
  assert.ok(partnersOf("orion").length > 20, "NASA and ESA's Member States");
});
