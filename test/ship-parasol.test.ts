import assert from "node:assert/strict";
import { test } from "vitest";
import { toGlb } from "../src/build/glb.ts";
import { build } from "../src/build/index.ts";
import { BUILD_BUDGET_MS, buildOf, partEntry, partIdOf, ROCKETS, SLOT_NAMES } from "../src/index.ts";
import { builtOf } from "../src/launch/own.ts";
import { coarsen } from "../src/model/detail.ts";
import { dutyOf, lampFactor } from "../src/model/fleet/lights.ts";
import { angleAt, motionsOf } from "../src/model/fleet/motion.ts";
import { crew } from "../src/model/fleet/ship-parasol/bow.ts";
import { bank } from "../src/model/fleet/ship-parasol/fins.ts";
import { PARASOL_MODULES, PARASOL_VARIANTS } from "../src/model/fleet/ship-parasol/variants.ts";
import { moved } from "../src/model/moves.ts";
import { boundsOf, meshOf, moveGroups } from "../src/model/pieces.ts";
import { separationOf } from "../src/separation.ts";

const rocket = "fleet-parasol";
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.001, `${a} against ${b}`);

test("each form has the same 15 modules, a build order, a place for each part and no pad flight", () => {
  assert.equal(ROCKETS[rocket].variants.length, 4);
  for (const id of [rocket, "fleet-insets-parasol"]) {
    for (const variant of ROCKETS[id].variants) {
      for (const slot of variant.slots) {
        assert.ok(SLOT_NAMES[slot], slot);
        assert.ok(partEntry(partIdOf(id, variant.id, slot))?.record.trueTo.includes(variant.id), slot);
      }
    }
  }
  for (const variant of ROCKETS[rocket].variants) {
    const description = { rocket, variant: variant.id };
    const built = build(description);
    assert.deepEqual(builtOf(description), { why: "shape" });
    assert.equal(variant.facts.height.value, null);
    assert.equal(variant.slots.length, 15);
    assert.equal(variant.inspector!.insets.length, 4);
    const steps = buildOf(variant.id)!;
    assert.deepEqual(steps.map((step) => step.slot).sort(), [...variant.slots].sort());
    assert.equal(steps[4].slot, "parasol-shield");
    for (const step of steps.slice(5)) assert.equal(step.start + step.days, 150);
    const places = built.placesOf("together");
    const apart = built.placesOf("apart");
    for (const part of PARASOL_VARIANTS[variant.id as keyof typeof PARASOL_VARIANTS]) {
      assert.deepEqual(places.find((p) => p.slot === part.slot)?.at, part.at);
      assert.ok(apart.some((p) => p.slot === part.slot && p.shown), part.slot);
      assert.ok(built.shows.includes(part.slot));
    }
  }
  const bounds = build({ rocket, variant: "parasol" }).boundsOf("together");
  near(bounds.min[1], 0);
  near(bounds.max[1], 900);
  const released = separationOf(rocket)!;
  assert.equal(released.slot, "parasol-probe-starboard");
  const separated = ROCKETS[rocket].variants.find((v) => v.id === "parasol-separated")!;
  for (const section of separated.inspector!.sections) {
    if (!section.slot.startsWith("parasol-fin-")) continue;
    near(Math.hypot(section.at[0], section.at[2]), 168);
  }
  for (const part of PARASOL_VARIANTS["parasol-separated"]) {
    if (part.slot === "parasol-spine") continue;
    assert.notDeepEqual(part.at, PARASOL_MODULES.find((p) => p.slot === part.slot)!.at, part.slot);
  }
});

test("the three banks stand 120 degrees apart and each leaf follows its parent into the folded stack", () => {
  const banks = PARASOL_MODULES.filter((p) => p.slot.startsWith("parasol-fin-"));
  assert.equal(banks.length, 3);
  for (const [i, part] of banks.entries()) {
    const [x, , z] = part.at;
    near(Math.hypot(x, z), 22);
    near(Math.atan2(x, z) * 180 / Math.PI, [0, 120, -120][i]);
    assert.equal(moveGroups(part.pieces()).length, 4);
  }
  const motions = motionsOf(rocket);
  const pieces = bank(0, false);
  const leaves = moveGroups(pieces);
  const angles: Record<string, number> = {};
  for (const [i, leaf] of leaves.entries()) {
    assert.equal(leaf.parent, leaves[i - 1]?.name);
    const motion = motions.find((m) => m.group === leaf.name)!;
    assert.equal(angleAt(motion, 0), 0);
    assert.equal(angleAt(motion, 48), 0);
    angles[leaf.name] = angleAt(motion, 24);
  }
  const drawing = moved(pieces, angles);
  for (const [i, leaf] of leaves.entries()) {
    const pin = drawing[pieces.indexOf(leaf.pieces[2])];
    assert.ok(pin.kind === "plate");
    near(pin.frame.o[0], i % 2 ? 18.8 : 0.8);
    near(pin.frame.o[2], 1.6 * i);
  }
  const seam = drawing[pieces.indexOf(leaves[3].pieces.find((p) => p.kind === "lines")!)];
  assert.ok(seam.kind === "lines");
  near(seam.paths[0][0][0], 18.8);
  near(seam.paths[0][0][2], 5.6);
  const folded = boundsOf(meshOf(bank(0, true)));
  assert.ok(folded.max[0] - folded.min[0] < 20);
  assert.ok(folded.min[2] >= -0.53 && folded.max[2] < 6);
});

test("all three drums have lit windows, and work lights wait for All", () => {
  const pieces = crew();
  assert.equal(pieces.filter((p) => p.kind !== "lines" && p.material === "halo-window").length, 108);
  assert.ok(pieces.some((p) => p.kind !== "lines" && p.material === "lamp-amber"));
  const factors = (material: string) => (["off", "running", "all"] as const).map((mode) => lampFactor(dutyOf(material), mode, false, 0));
  assert.deepEqual(factors("halo-window"), [0, 1, 1]);
  assert.deepEqual(factors("lamp-amber"), [0, 0, 1]);
});

test("each module fits the fleet limit, including the folded banks and open drums", () => {
  const seen = new Set<string>();
  for (const variant of ROCKETS[rocket].variants) {
    for (const id of Object.values(variant.partIds!)) {
      if (seen.has(id)) continue;
      seen.add(id);
      const mesh = meshOf(partEntry(id)!.pieces());
      const bytes = toGlb([{ name: id, mesh, at: [0, 0, 0] }]).bytes.byteLength;
      assert.ok(bytes < 1280 * 1024, `${id}: ${bytes}`);
    }
  }
});

test("the build budget for Parasol, first picture and full detail", () => {
  const once = (level: "coarse" | "fine") => {
    const start = performance.now();
    let pieces = 0;
    toGlb(PARASOL_MODULES.map((part) => {
      const full = part.pieces();
      const made = level === "coarse" ? coarsen(full) : full;
      pieces += made.length;
      return { name: part.slot, mesh: meshOf(made), at: part.at };
    }));
    return { ms: performance.now() - start, pieces };
  };
  once("fine");
  const coarse = once("coarse");
  const full = once("fine");
  assert.ok(coarse.ms < BUILD_BUDGET_MS.coarse, `coarse: ${coarse.ms} ms`);
  assert.ok(full.ms < BUILD_BUDGET_MS.fine, `full: ${full.ms} ms`);
  assert.ok(coarse.pieces < full.pieces);
});
