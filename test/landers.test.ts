// Robot landers: each keeps its source's sizes, and its line drawing and its painted model fill one box.
import assert from "node:assert/strict";
import { test } from "vitest";
import { build } from "../src/build/index.ts";
import { ROCKETS, variantOf } from "../src/index.ts";

const LANDERS: readonly [keyof typeof ROCKETS, number | null, number | null, number, number, string][] = [
  // id, height, width, breadth of the drawing, its top, maker
  ["surveyor", 3.05, 4.27, 3.96, 3.05, "nasa"],
  ["luna-9", 1.12, 1.6, 1.15, 1.12, "ussr"],
  ["vikram", null, 2, 2.63, 2.84, "india"],
  ["slim", 2.4, 2.7, 2.7, 2.4, "japan"],
  ["blue-moon-mark-1", 8.05, 3.08, 4.5, 7.9, "blue-origin"],
  ["starship-hls", 52, 9, 13.73, 52, "spacex"],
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

test("Lunokhod 1: as high and as long as its source says, and on Luna 17 it stands on the stage with its lid shut", () => {
  const alone = build({ rocket: "lunokhod-1", variant: "lunokhod-1" });
  const facts = variantOf("lunokhod-1", "lunokhod-1")?.facts;
  const box = alone.boundsOf("together");
  assert.ok(Math.abs(box.max[1] - (facts?.height.value ?? 0)) < 0.03, `${box.max[1]}`);
  assert.ok(Math.abs(box.max[2] - box.min[2] - (facts?.sizes?.["Length with the lid open"].value ?? 0)) < 0.06, `${box.max[2] - box.min[2]}`);
  assert.deepEqual(alone.parts.map((part) => part.record.painted?.file), ["lunokhod-1-craft.glb", "lunokhod-1-lid.glb"]);
  const landed = build({ rocket: "lunokhod-1", variant: "luna-17" });
  assert.deepEqual(landed.parts.map((part) => part.record.painted?.file), ["lunokhod-1-stage.glb", "lunokhod-1-craft.glb", "lunokhod-1-lid-shut.glb"]);
  assert.equal(variantOf("lunokhod-1", "luna-17")?.facts.height.value, null);
});

test("Chang'e 5: its legs span what eoPortal gives for the same lander, marked as an estimate, and no height is made up", () => {
  const facts = variantOf("change-5", "change-5")?.facts;
  assert.equal(facts?.height.value, null);
  assert.equal(facts?.diameter.value, 4.76);
  assert.equal(facts?.diameter.estimate, true);
  assert.ok(ROCKETS["change-5"].tags.includes("lander"));
  const built = build({ rocket: "change-5", variant: "change-5" });
  assert.deepEqual(built.parts.map((part) => part.record.painted?.file), ["change-5-lander.glb", "change-5-ascender.glb"]);
  assert.ok(Math.abs(built.boundsOf("together").min[1]) < 0.05);
});
