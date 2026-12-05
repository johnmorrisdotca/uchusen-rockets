// Vanguard 1: a sphere sized from NASA TN D-495.
import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "../src/build/index.ts";
import { PLANNED_ROCKETS, ROCKETS, variantOf } from "../src/index.ts";

test("Vanguard 1 uses NASA's diameter, mass, antenna count and date", () => {
  const craft = variantOf("vanguard-1", "vanguard-1");
  assert.ok(craft);
  assert.equal(craft.facts.diameter.value, 0.163576);
  assert.equal(craft.facts.diameter.source, "nasa-vanguard-technical-note");
  assert.equal(craft.facts.height.value, 0.163576);
  assert.deepEqual(craft.facts.diameter.others?.map((figure) => figure.value), [0.152, 0.15]);
  assert.equal(craft.facts.more.mass?.value, 1.47);
  assert.equal(craft.facts.more.antennas?.value, 6);
  assert.equal(craft.firstFlight?.value, "1958-03-17");
  assert.equal(craft.firstFlight?.source, "nasa-vanguard-satellite-1958");
  assert.equal(ROCKETS["vanguard-1"].maker, "us-navy");
  assert.equal(ROCKETS["vanguard-1"].country.value, "US");
  assert.equal(PLANNED_ROCKETS.some((rocket) => rocket.id === "vanguard-1"), false);
});

test("the drawing is this package's own sphere and the code-made mesh stays small", () => {
  const built = build({ rocket: "vanguard-1", variant: "vanguard-1" });
  const box = built.boundsOf("together");
  assert.ok(Math.abs(box.max[0] - box.min[0] - 0.163576) < 0.001);
  assert.ok(Math.abs(box.max[1] - box.min[1] - 0.163576) < 0.001);
  assert.equal(built.parts[0]?.record.painted, null);
  assert.ok(built.svg({ look: "line" }).startsWith("<svg"));
  assert.ok(built.svg({ look: "painted" }).startsWith("<svg"));
  assert.ok(built.glb().bytes.length < 600 * 1024);
  assert.equal(built.flamesOf("together").length, 0);
});
