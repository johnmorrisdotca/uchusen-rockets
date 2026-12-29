import { strict as assert } from "node:assert";
import { describe, test } from "vitest";
import { act, canOpen, type Hand, height, start, tick, type Trip } from "../demo/return-flight.ts";
import { RETURN } from "../demo/return-words.ts";
import { loadFlightPath } from "../src/flightpath/catalogue.ts";
import { EARTH, EQUATOR_M, SPIN } from "../src/flightpath/earth.ts";
import { craftAt } from "../src/flightpath/state.ts";
import { groundSpeed, launchOf, orbitOf, secondsOf } from "../src/launch/fly.ts";
import { LAUNCH_ROCKETS } from "../src/launch/rockets.ts";
import { length, sub } from "../src/physics/vector.ts";

const rocket = LAUNCH_ROCKETS[0];
const path = await loadFlightPath(rocket.flight);
const launch = launchOf(rocket, craftAt(path, "stack", 0), path.shipOnStack);
const hand: Hand = { guide: true, power: 1, tilt: 0 };
const press = (trip: Trip) => act(launch, trip, hand);
function until(trip: Trip, done: (trip: Trip) => boolean, input = hand): Trip {
  const phase = trip.phase;
  for (let i = 0; i < 20_000 && trip.phase === phase && !done(trip); i++) trip = tick(launch, trip, input);
  assert.ok(trip.phase !== phase || done(trip), `still in ${phase} at ${trip.body.t} s`);
  return trip;
}

describe("from the pad to the sea", () => {
  const empty = until(start(launch), () => false);
  const orbit = until(press(empty), () => false);
  const released = press(orbit);
  const ready = until(released, () => false);
  const braking = press(ready);
  const aim = until(braking, (trip) => orbitOf(trip.body).low <= 0);
  const entry = press(aim);

  test("the empty stage waits for the reader and the second carries on from there", () => {
    assert.equal(empty.phase, "drop");
    assert.equal(empty.fly.left[0], 0);
    assert.equal(tick(launch, empty, hand), empty);
    assert.equal(press(empty).fly.stage, 2);
    assert.equal(orbit.phase, "orbit");
    assert.ok(orbitOf(orbit.body).low >= rocket.orbit.least);
    assert.equal(orbit.fly.power, 0);
    assert.equal(orbit.body.t, secondsOf(orbit.fly));
    assert.equal(tick(launch, orbit, hand), orbit);
  });

  test("the capsule keeps the reader's orbit for one lap", () => {
    assert.equal(released.phase, "lap");
    assert.deepEqual(released.body, orbit.body);
    assert.ok(released.lap > 5_000 && released.lap < 6_000);
    assert.equal(ready.phase, "ready");
    assert.ok(Math.abs(ready.body.t - orbit.body.t - released.lap) < 1e-6);
    assert.ok(length(sub(ready.body.position, orbit.body.position)) < 1);
    assert.ok(length(sub(ready.body.velocity, orbit.body.velocity)) < 0.01);
  });

  test("braking uses the lever and the capsule's own supply", () => {
    const half = tick(launch, braking, { ...hand, power: 0.5 });
    const full = tick(launch, braking, hand);
    assert.equal(braking.fuel - half.fuel, (braking.fuel - full.fuel) / 2);
    assert.ok(orbitOf(full.body).low < orbitOf(half.body).low);
    assert.equal(press(braking).phase, "miss");
    assert.equal(until(braking, () => false).phase, "steep");
    assert.equal(entry.phase, "entry");
    assert.deepEqual(entry.body, aim.body);
  });

  test("the last bit of fuel ends the burn just like stopping by hand", () => {
    const radius = EQUATOR_M + 200_000;
    const speed = Math.sqrt((2 * EARTH[0]!.gm * EQUATOR_M) / (radius * (radius + EQUATOR_M)));
    const last: Trip = { ...braking, fuel: 0.25, body: { t: 0, position: [radius, 0, 0], velocity: [0, speed, 0] } };
    assert.ok(Math.abs(orbitOf(last.body).low) < 1);
    const spent = tick(launch, last, hand);
    assert.equal(spent.fuel, 0);
    assert.equal(spent.phase, "entry");
    assert.equal(spent.angle, 45);
    assert.equal(tick(launch, { ...braking, fuel: 0.25 }, hand).phase, "miss");
  });

  test("steer the shield, open the chutes and touch the water slowly", () => {
    const low = until(entry, canOpen);
    assert.equal(low.phase, "entry");
    assert.ok(height(low) > 0 && height(low) <= 3_000);
    const open = press(low);
    assert.equal(open.phase, "chute");
    const down = until(open, () => false);
    assert.equal(down.phase, "landed");
    assert.ok(groundSpeed(down.body) <= 12);
    assert.ok(height(down) <= 0);
    assert.equal(tick(launch, down, hand), down);
    assert.equal(press(down), down);
  });

  test("opening at 199 m/s slows the capsule without sending it back up", () => {
    const radius = EQUATOR_M + 2_900;
    const falling: Trip = { ...entry, body: { t: 0, position: [radius, 0, 0], velocity: [-199, SPIN * radius, 0] } };
    assert.ok(canOpen(falling));
    const next = tick(launch, press(falling), hand);
    assert.equal(next.phase, "chute");
    assert.equal(next.body.t, 0.25);
    assert.ok(height(next) < 2_900 && height(next) > 2_900 - 199 * 0.25);
    assert.ok(next.body.velocity[0] < 0 && groundSpeed(next.body) < 199);
  });

  test("the shield, the time of opening and the speed at the water each matter", () => {
    assert.equal(press(entry).phase, "early");
    assert.equal(until(entry, () => false, { ...hand, tilt: 0.5 }).phase, "hot");
    assert.equal(until(entry, () => false).phase, "fast");
  });
});

test("without help the reader can hold it on the pad, lift off and steer", () => {
  const manual = { ...hand, guide: false };
  const pad = tick(launch, start(launch), { ...manual, power: 0 });
  assert.ok(pad.fly.held);
  assert.equal(press(pad), pad);
  const up = until(pad, (trip) => height(trip) > 100, manual);
  assert.equal(up.fly.held, false);
  assert.ok(tick(launch, up, { ...manual, tilt: 1 }).fly.tilt > up.fly.tilt);
});

test("the return has the same words in both languages", () => {
  assert.deepEqual(Object.keys(RETURN.ja), Object.keys(RETURN.en));
});
