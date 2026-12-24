// Robot landers: each keeps its source's sizes, and its line drawing and its painted model fill one box.
import assert from "node:assert/strict";
import { test } from "vitest";
import { build } from "../src/build/index.ts";
import { ROCKETS, variantOf } from "../src/index.ts";

const LANDERS: readonly [keyof typeof ROCKETS, number | null, number | null, number, number, string][] = [
  // id, height, width, breadth of the drawing, its top, maker
  ["surveyor", 3.05, 4.27, 3.96, 3.05, "nasa"],
  ["luna-9", 1.12, 1.6, 1.15, 1.12, "ussr"],
];

for (const [id, height, width, breadth, top, maker] of LANDERS) {
  test(`${id}: the sizes of its sources, in the facts and in the drawing`, () => {
    const facts = variantOf(id, id)?.facts;
    assert.equal(facts?.height.value, height);
    assert.equal(facts?.diameter.value, width);
    assert.equal(ROCKETS[id].maker, maker);
    assert.ok(ROCKETS[id].tags.includes("lander"));
    const built = build({ rocket: id, variant: id });
    const box = built.boundsOf("together");
    assert.ok(Math.abs(box.max[1] - top) < 0.05 && Math.abs(box.min[1]) < 0.05, `${box.min[1]} to ${box.max[1]}`);
    assert.ok(Math.abs(box.max[0] - box.min[0] - breadth) < 0.1, `${box.max[0] - box.min[0]} against ${breadth}`);
    assert.deepEqual(built.parts[0]?.record.painted, { file: `${id}-craft.glb`, credit: null });
    assert.ok(built.svg({ look: "line" }).startsWith("<svg"));
  });
}

test("Luna 9: the whole craft stands as tall as its source says, and the page gives no width", () => {
  const facts = variantOf("luna-9", "flight")?.facts;
  assert.equal(facts?.height.value, 2.7);
  assert.equal(facts?.diameter.value, null);
  const built = build({ rocket: "luna-9", variant: "flight" });
  assert.ok(Math.abs(built.boundsOf("together").max[1] - 2.7) < 0.03);
  assert.equal(built.parts[0]?.record.painted?.file, "luna-9-flight-craft.glb");
});
