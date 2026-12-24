// Sputnik 1: the launch announcement's sphere. The mount locations and rod diameters are unsourced.
import assert from "node:assert/strict";
import { test } from "vitest";
import { build } from "../src/build/index.ts";
import { PLANNED_ROCKETS, ROCKETS, variantOf } from "../src/index.ts";

test("Sputnik 1 uses the announcement's diameter and keeps the other accounts alongside it", () => {
  const craft = variantOf("sputnik-1", "sputnik-1");
  assert.ok(craft);
  assert.equal(craft.facts.diameter.value, 0.58);
  assert.equal(craft.facts.diameter.source, "tass-sputnik-announcement");
  assert.deepEqual(craft.facts.diameter.others?.map((figure) => figure.value), [0.5588, 0.5842]);
  assert.equal(craft.facts.height.value, 0.58);
  assert.equal(craft.facts.more.mass?.value, 83.6);
  assert.equal(craft.facts.more.antennas?.value, 4);
  assert.equal(craft.facts.more.shortAntennaLength?.value, 2.4);
  assert.equal(craft.facts.more.longAntennaLength?.value, 2.9);
  assert.equal(craft.facts.more.longAntennaLength?.source, "nasa-history-sputnik-siddiqi");
  assert.equal(craft.facts.more.antennaDeploymentAngle?.value, 35);
  assert.equal(craft.facts.more.antennaDeploymentAngle?.source, "gctc-sputnik-anniversary");
  assert.equal(craft.firstFlight?.value, "1957-10-04");
  assert.equal(ROCKETS["sputnik-1"].maker, "ussr");
  assert.equal(ROCKETS["sputnik-1"].country.value, null);
  assert.equal(PLANNED_ROCKETS.some((rocket) => rocket.id === "sputnik-1"), false);
  const text = JSON.stringify(craft);
  assert.ok(!/wikipedia/i.test(text), "no figure of Sputnik 1 is from Wikipedia");
});

test("the drawing is the sphere, not the antennas", () => {
  const built = build({ rocket: "sputnik-1", variant: "sputnik-1" });
  const box = built.boundsOf("together");
  const span = box.max[0] - box.min[0];
  const tall = box.max[1] - box.min[1];
  assert.ok(Math.abs(span - 0.58) < 0.001);
  assert.ok(Math.abs(tall - 0.58) < 0.001);
  assert.ok(span < 1);
  assert.ok(built.parts[0]?.pieces.every((piece) => piece.kind === "lathe"));
  assert.deepEqual(built.parts[0]?.record.painted, { file: "sputnik-1-craft.glb", credit: null });
  assert.ok(built.glb().bytes.length < 600 * 1024);
  assert.equal(built.flamesOf("together").length, 0);
});
