import assert from "node:assert/strict";
import { test } from "vitest";
import { WAKUSEI_SOURCE as S } from "../demo/journey-bodies.ts";
import { passingPlanets, passAt } from "../demo/journey-passes.ts";
import { craftOf, planTrip, stateAt } from "../src/journey/index.ts";
import { positionKm } from "../src/journey/trip.ts";

const dateMs = Date.UTC(2026, 10, 4);
const trip = planTrip(S, craftOf("falcon-heavy")!, "earth", "mars", dateMs);
const planets = passingPlanets(S, trip);

test("a paused Moon trip checks the other planets in the Earth's frame", () => {
  const moon = planTrip(S, craftOf("saturn-v")!, "earth", "moon", dateMs);
  const state = stateAt(moon, S, 0);
  const earth = positionKm(S, "earth", state.dateMs, "sun");
  for (const planet of passingPlanets(S, moon)) {
    const sun = positionKm(S, planet.stop.id, state.dateMs, "sun");
    const local = positionKm(S, planet.stop.id, state.dateMs, "earth");
    assert.deepEqual(local, sun.map((value, i) => value - earth[i]!));
    assert.equal(passAt(S, moon, state, planet, false), null);
  }
});

test("real passes use the planet's position on the day, including its height above the plane", () => {
  const jupiter = planets.find((one) => one.stop.id === "jupiter")!;
  const [x, y, z] = positionKm(S, "jupiter", dateMs, "sun");
  const r = jupiter.stop.radiusKm;
  const far = passAt(S, trip, { dateMs, positionKm: [x, y, z + 30 * r], progress: 0.5 }, jupiter, false);
  const close = passAt(S, trip, { dateMs, positionKm: [x, y, z + 5 * r], progress: 0.5 }, jupiter, false);
  assert.ok(far && close);
  assert.equal(close.projected, false);
  assert.ok(Math.abs(close.distanceKm - 5 * r) < 0.01);
  assert.ok(close.span > far.span);
  const later = { dateMs: dateMs + 365 * 86_400_000, positionKm: [x, y, z] as const, progress: 0.5 };
  assert.equal(passAt(S, trip, later, jupiter, false), null);
});

test("the demo gives each other planet its own pass and leaves the trip alone", () => {
  assert.deepEqual(planets.map((one) => one.stop.id), ["mercury", "venus", "jupiter", "saturn", "uranus", "neptune"]);
  const state = stateAt(trip, S, 30);
  for (const planet of planets) {
    const passed = { ...state, progress: planet.at };
    const seen = planets.filter((one) => passAt(S, trip, passed, one, true));
    assert.deepEqual(seen, [planet]);
    const close = passAt(S, trip, passed, planet, true)!;
    const far = passAt(S, trip, { ...state, progress: planet.at - 0.04 }, planet, true)!;
    assert.ok(close.span > far.span);
  }
  assert.deepEqual(stateAt(trip, S, 30), state);
});
