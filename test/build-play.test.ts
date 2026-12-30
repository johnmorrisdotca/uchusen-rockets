// The player reads the build order: the keel is underway at the start, everything is finished at the end, and a ship with no order is not offered.
import assert from "node:assert/strict";
import { test } from "vitest";
import { PLAY_RATES, WATCH_FLIGHT_S, buildOf, playFrame, playFrom, steppedPlace, stills } from "../src/buildPlay.ts";
import { BUILD_DAYS } from "../src/model/fleet/ship-03/buildOrder.ts";
import { ROCKETS } from "../src/rockets.ts";

/** The ships whose build order is in, so the build row is on. Everyone else keeps it hidden. */
const builderOn = (id: string): boolean => id.startsWith("miyamoto") || id.startsWith("ariake") || id === "hanabusa" || id.startsWith("hanabusa-") || id === "fleet-kaminari" || id.startsWith("fleet-emiake") || id === "fleet-romaryu" || id.startsWith("fleet-02") || id === "hauler" || id.startsWith("kyotori") || ["parasol", "parasol-stowed", "parasol-separated", "parasol-cutaway"].includes(id);

test("Miyamoto starts on the drive, finishes every slot, and a rocket has no build", () => {
  const steps = buildOf("miyamoto");
  assert.ok(steps);
  const start = playFrame(steps, 0);
  assert.equal(start.total, BUILD_DAYS);
  assert.deepEqual(start.going, ["drive"]);
  assert.deepEqual(start.done, []);
  const end = playFrame(steps, 1);
  assert.equal(end.done.length, steps.length);
  assert.deepEqual(end.going, []);
  assert.equal(buildOf("starship"), undefined);
  assert.equal(buildOf("miyamoto-cutaway")?.length, steps.length);
});

test("the long ships are offered, and the address keeps the place", () => {
  for (const variant of ["ariake", "hanabusa", "fleet-kaminari", "fleet-emiake", "fleet-emiake-deployed", "fleet-romaryu"]) assert.ok(buildOf(variant), variant);
  assert.equal(PLAY_RATES[0], 1);
  assert.equal(PLAY_RATES[PLAY_RATES.length - 1], 100_000);
  assert.ok(PLAY_RATES.includes(86_400));
  assert.ok(BUILD_DAYS / (100_000 / 86_400) < 3_600);
  assert.deepEqual(playFrom(new URLSearchParams("build=on&at=0.25")), { on: true, at: 0.25 });
  assert.deepEqual(playFrom(new URLSearchParams("at=no")), { on: false, at: 0 });
  const frames = stills(buildOf("miyamoto") ?? [], 4);
  assert.equal(frames.length, 4);
  assert.equal(frames[0].day, 0);
  assert.equal(frames[3].done.length, buildOf("miyamoto")?.length);
});

test("watch a flight finishes the flight underway in about 30 seconds, and 1× does not", () => {
  const steps = [
    { slot: "keel", start: 0, days: 100 },
    { slot: "hull", start: 100, days: 300 },
  ];
  const watched = steppedPlace(steps, 0, WATCH_FLIGHT_S, 1, true);
  assert.ok(Math.abs(watched - 0.25) < 1e-9);
  assert.ok(playFrame(steps, watched).done.includes("keel"));
  const slow = steppedPlace(steps, 0, WATCH_FLIGHT_S, 1, false);
  assert.ok(slow < 0.001);
  assert.equal(playFrame(steps, slow).done.length, 0);
});

test("the build row is offered for every variant of those ships, and for no other variant in the catalogue", () => {
  const on: string[] = [];
  const off: string[] = [];
  for (const rocket of Object.values(ROCKETS)) {
    for (const variant of rocket.variants) {
      (builderOn(variant.id) ? on : off).push(variant.id);
      if (builderOn(variant.id)) assert.ok(buildOf(variant.id), variant.id);
      else assert.equal(buildOf(variant.id), undefined, variant.id);
    }
  }
  for (const id of ["miyamoto", "ariake", "hanabusa", "fleet-kaminari", "fleet-emiake", "fleet-romaryu", "fleet-02", "kyotori", "parasol", "hauler"]) assert.ok(on.includes(id), id);
  for (const id of ["v3", "repair-drone", "engine-fusion-1"]) assert.ok(off.includes(id), id);
});
