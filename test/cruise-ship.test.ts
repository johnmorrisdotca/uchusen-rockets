// The three cruise ships as they are drawn: each hull against the size its source gives, their width over the bridge, their weight as files, and every one of them in every look.
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { build } from "../src/build/index.ts";
import { LOOK_NAMES, ROCKETS } from "../src/index.ts";
import { CRUISE_SHIPS, CRUISE_TOP, CRUISE_WIDEST } from "../src/model/cruiseship.ts";

const { variants } = ROCKETS["cruise-ship"];

test("the catalogue and the drawings have the same three ships, with the same sizes", () => {
  assert.deepEqual(variants.map(({ id }) => id), Object.keys(CRUISE_SHIPS));
  for (const { id, facts } of variants) {
    const { length, beam, draught } = CRUISE_SHIPS[id as keyof typeof CRUISE_SHIPS];
    const sizes = facts.sizes!;
    assert.deepEqual([sizes["Hull length"]!.value, sizes["Hull width"]!.value, sizes.Draught!.value, sizes["Widest point"]!.value], [length, beam, draught, CRUISE_WIDEST], id);
    for (const [name, { source }] of Object.entries(sizes)) assert.ok(source, `${id}'s ${name} has a source`);
    assert.equal(facts.height.value, null, "its source does not say from where the height is measured");
  }
});

describe.each(variants.map(({ id }) => id))("%s", (id) => {
  const built = build({ rocket: "cruise-ship", variant: id });
  const { length, beam } = CRUISE_SHIPS[id as keyof typeof CRUISE_SHIPS];
  const faces = [...built.parts.find(({ slot }) => slot === "deck")!.mesh.faces];

  test("is as long as its source says, as wide as its class over the bridge, and lies on its own keel", () => {
    const { min, max } = built.boundsOf("deck");
    assert.ok(Math.abs(max[0] - min[0] - length) < 0.5, `${max[0] - min[0]} m long`);
    assert.ok(Math.abs(max[2] - min[2] - CRUISE_WIDEST) < 0.1, `${max[2] - min[2]} m wide`);
    assert.ok(Math.abs(min[1]) < 0.001 && Math.abs(max[1] - CRUISE_TOP) < 0.1, `from ${min[1]} to ${max[1]} m`);
  });

  test("its painted hull is as wide as its source says", () => {
    const positions = faces.find(([material]) => material === "liner-blue")![1].positions;
    const across = Array.from({ length: positions.length / 3 }, (_, i) => positions[i * 3 + 2]!);
    const wide = Math.max(...across) - Math.min(...across);
    assert.ok(Math.abs(wide - beam) < beam * 0.02, `${wide} m wide, not ${beam}`);
  });

  test("it is the same on both sides", () => {
    const { min, max } = built.boundsOf("deck");
    assert.ok(Math.abs(max[2] + min[2]) < 0.01);
  });

  test("its mesh stays under 600 KB, and its drawing under 80 KB in every look", () => {
    const { bytes } = built.glb();
    assert.ok(bytes.length < 600 * 1024, `${Math.round(bytes.length / 1024)} KB`);
    for (const look of LOOK_NAMES) {
      const svg = built.svg({ look });
      assert.match(svg, /^<svg/, look);
      assert.ok(Buffer.byteLength(svg) < 80 * 1024, `${look}: ${Math.round(Buffer.byteLength(svg) / 1024)} KB`);
    }
  });

  test("the same description gives the same ship", () => {
    assert.equal(build({ rocket: "cruise-ship", variant: id }).svg(), built.svg());
    assert.deepEqual(build({ rocket: "cruise-ship", variant: id }).glb().bytes, built.glb().bytes);
  });
});
