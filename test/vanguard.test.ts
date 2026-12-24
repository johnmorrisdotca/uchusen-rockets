// Vanguard 1: a sphere and six antennas sized from NASA TN D-495.
import assert from "node:assert/strict";
import { test } from "vitest";
import { build } from "../src/build/index.ts";
import { PLANNED_ROCKETS, ROCKETS, variantOf } from "../src/index.ts";

test("Vanguard 1 uses NASA's diameter, mass, antenna count and date", () => {
  const craft = variantOf("vanguard-1", "vanguard-1");
  assert.ok(craft);
  assert.equal(craft.facts.diameter.value, 0.163576);
  assert.equal(craft.facts.diameter.source, "nasa-vanguard-technical-note");
  assert.equal(craft.facts.height.value, 0.773176);
  assert.equal(craft.facts.height.estimate, true);
  assert.deepEqual(craft.facts.diameter.others?.map((figure) => figure.value), [0.152, 0.15]);
  assert.equal(craft.facts.more.mass?.value, 1.47);
  assert.equal(craft.facts.more.antennas?.value, 6);
  assert.equal(craft.facts.sizes?.["Antenna length"]?.value, 0.3048);
  assert.equal(craft.facts.sizes?.["Antenna diameter"]?.value, 0.0079375);
  assert.equal(craft.firstFlight?.value, "1958-03-17");
  assert.equal(craft.firstFlight?.source, "nasa-vanguard-satellite-1958");
  assert.equal(ROCKETS["vanguard-1"].maker, "us-navy");
  assert.equal(ROCKETS["vanguard-1"].country.value, "US");
  assert.equal(PLANNED_ROCKETS.some((rocket) => rocket.id === "vanguard-1"), false);
});

test("the sphere and six radial antennas share the drawing and mesh", () => {
  const built = build({ rocket: "vanguard-1", variant: "vanguard-1" });
  const box = built.boundsOf("together");
  for (const axis of [0, 1, 2] as const) assert.ok(Math.abs(box.max[axis] - box.min[axis] - 0.773176) < 1e-9);
  const antennas = built.parts[0]?.pieces.filter((piece) => piece.kind === "plate");
  assert.deepEqual(antennas?.map((piece) => piece.frame.w.map((value) => Math.round(value) || 0)), [
    [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
  ]);
  assert.ok(antennas?.every((piece) => piece.only === undefined));
  assert.deepEqual(built.parts[0]?.record.painted, { file: "vanguard-1-craft.glb", credit: null });
  assert.ok(built.svg({ look: "line" }).startsWith("<svg"));
  assert.ok(built.svg({ look: "painted" }).startsWith("<svg"));
  assert.ok(built.glb().bytes.length < 600 * 1024);
  assert.equal(built.flamesOf("together").length, 0);
});
