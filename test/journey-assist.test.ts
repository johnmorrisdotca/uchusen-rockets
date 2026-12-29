// A swing past Jupiter: it is offered on the way out, the path meets Jupiter and comes near the destination, and the Moon's own help is left as it was.
import assert from "node:assert/strict";
import { test } from "vitest";
import { WAKUSEI_SOURCE as S } from "../demo/journey-bodies.ts";
import { passingPlanets, passAt } from "../demo/journey-passes.ts";
import { assistApplies, assistWindows, routeAt, routePeakSpeed, routePoint, swingPoint } from "../src/journey/assist.ts";
import { AU_KM, type BodySource, craftOf, GM_KM3_S2, planTrip, playSeconds, stateAt, windows } from "../src/journey/index.ts";
import { conicPoint } from "../src/journey/lunar.ts";
import { planRoute, positionKm } from "../src/journey/trip.ts";

const NOW = Date.UTC(2026, 10, 4);
const falcon = craftOf("falcon-heavy")!;
const saturn = craftOf("saturn-v")!;
const ship = craftOf("kaminari")!;

const gap = (at: { x: number; y: number }, place: readonly [number, number, number]): number => Math.hypot(at.x - place[0], at.y - place[1]);

// Circular orbits with the longitudes for turns of 1.7 and 1.6 radians at Jupiter and Saturn.
const aligned: BodySource = {
  ...S,
  positionAu(id, ms) {
    const orbits: Record<string, [number, number]> = {
      earth: [1, 0],
      jupiter: [5.2, 1.6955290412503046],
      saturn: [9.5, 2.8772184602717177],
      uranus: [19, 4.547021122677907],
    };
    const [r, start] = orbits[id]!;
    const angle = start + ((ms - NOW) / 1000) * Math.sqrt(GM_KM3_S2.sun! / (r * AU_KM) ** 3);
    return [r * Math.cos(angle), r * Math.sin(angle), id === "jupiter" ? 1 : 0];
  },
};

test("two unpowered turns meet the moving planets and preserve speed relative to each one", () => {
  const route = routeAt(aligned, "uranus", ["jupiter", "saturn"], NOW);
  assert.ok(route);
  assert.deepEqual(route.encounters.map((one) => one.id), ["jupiter", "saturn"]);
  const sun = GM_KM3_S2.sun!;
  for (const [index, encounter] of route.encounters.entries()) {
    const { id, seconds, radiusKm, changeMs } = encounter;
    const before = routePoint(route, seconds);
    const after = conicPoint(sun, route.legs[index + 1]!.orbit, 0);
    const body = positionKm(aligned, id, NOW + seconds * 1000, "sun");
    assert.ok(gap(before, body) < before.r * 0.00001);
    assert.ok(radiusKm >= 5 * S.stops.find((stop) => stop.id === id)!.radiusKm);
    assert.ok(Math.abs(changeMs - (after.v - before.v) * 1000) < 0.01);
    const relative = (leg: number) => {
      const { a, e } = route.legs[leg]!.orbit;
      const tangent = Math.sqrt(sun * a * (1 - e * e)) / before.r;
      const speed = leg === index ? before.v : after.v;
      return Math.sqrt(speed ** 2 + sun / before.r - 2 * tangent * Math.sqrt(sun / before.r));
    };
    assert.ok(Math.abs(relative(index) - relative(index + 1)) < 0.0001);
  }
  const end = route.legs.at(-1)!.endS;
  assert.ok(gap(routePoint(route, end), positionKm(aligned, "uranus", NOW + end * 1000, "sun")) < 0.00001 * 19 * AU_KM);
  assert.equal(falcon.drive, "ballistic");
  const trip = planRoute(aligned, falcon, "uranus", NOW, route);
  assert.equal(trip.ballistic?.transitS, end);
  assert.equal(trip.dv.arrival, 0);
  assert.ok(trip.verdict.playable);
  assert.equal(trip.peakSpeed, routePoint(route, 0).v * 1000);
  let screen = 0;
  let passes = 0;
  for (const phase of trip.phases) {
    if (phase.id === "coast" && phase.screenS === 4) {
      passes += 1;
      const state = stateAt(trip, aligned, screen + 2);
      const encounter: (typeof route.encounters)[number] | undefined = route.encounters.find((one) => Math.abs(state.dateMs - NOW - one.seconds * 1000) < 1);
      assert.ok(encounter);
      assert.ok(gap({ x: state.positionKm[0], y: state.positionKm[1] }, positionKm(aligned, encounter.id, state.dateMs, "sun")) < 0.00001 * 19 * AU_KM);
      const planet = passingPlanets(aligned, trip).find((one) => one.stop.id === encounter.id)!;
      const pass = passAt(aligned, trip, state, planet, false);
      assert.ok(pass?.projected);
      assert.equal(pass.distanceKm, encounter.radiusKm);
    }
    screen += phase.screenS;
  }
  assert.equal(passes, 2);
  assert.equal(screen, playSeconds(trip));
});

test("a leg that crosses perihelion reaches its peak between the endpoints", () => {
  const a = AU_KM;
  const e = 0.5;
  const sun = GM_KM3_S2.sun!;
  const orbit = { a, e, nu0: -Math.PI / 2, periLon: 0, dir: 1 as const };
  const leg = { orbit, endS: Math.PI * Math.sqrt(a ** 3 / sun) };
  const route = { legs: [leg], encounters: [], departure: 0, arrival: 0 };
  const peak = Math.sqrt(sun * (2 / (a * (1 - e)) - 1 / a)) * 1000;
  assert.ok(Math.abs(routePeakSpeed(route) - peak) < 0.001);
  leg.endS /= 10;
  assert.equal(routePeakSpeed(route), conicPoint(sun, orbit, leg.endS).v * 1000);
});

test("a direct planner window is the start of the coast", () => {
  assert.equal(falcon.drive, "ballistic");
  const windowMs = windows(S, "earth", "mars", NOW, 1)[0]!.dateMs;
  const trip = planRoute(S, falcon, "mars", windowMs, "direct");
  assert.equal(trip.departMs, windowMs - trip.ballistic!.burnS * 1000);
  const coastIndex = trip.phases.findIndex((phase) => phase.id === "coast");
  const start = trip.phases.slice(0, coastIndex).reduce((sum, phase) => sum + phase.screenS, 0);
  const coast = stateAt(trip, S, start);
  assert.equal(coast.phase.id, "coast");
  assert.ok(Math.abs(coast.dateMs - windowMs) < 1);
  assert.equal(planTrip(S, falcon, "earth", "mars", windowMs).departMs, windowMs);
});

test("a missed first planet leaves the plan grounded", () => {
  const date = NOW + 30 * 86_400_000;
  const route = routeAt(aligned, "uranus", ["jupiter", "saturn"], date);
  assert.equal(route, null);
  assert.equal(falcon.drive, "ballistic");
  const trip = planRoute(aligned, falcon, "uranus", date, route);
  assert.equal(trip.verdict.playable, false);
  assert.equal(trip.phases.length, 0);
});

test("a swing is offered from the Earth to a planet beyond Jupiter, and nowhere else", () => {
  assert.equal(assistApplies("earth", "saturn", "ballistic"), true);
  assert.equal(assistApplies("earth", "neptune", "ballistic"), true);
  assert.equal(assistApplies("earth", "mars", "ballistic"), false);
  assert.equal(assistApplies("moon", "saturn", "ballistic"), false);
  assert.equal(assistApplies("earth", "saturn", "continuous"), false);
});

test("the Moon's departure is unchanged when a swing is asked for, and so is a ship that burns all the way", () => {
  const home = planTrip(S, saturn, "moon", "earth", NOW);
  const asked = planTrip(S, saturn, "moon", "earth", NOW, undefined, "jupiter");
  assert.equal(asked.dv.total, home.dv.total);
  assert.equal(asked.assist, undefined);
  assert.match(home.verdict.line, /Apollo 11/);
  const flown = planTrip(S, ship, "earth", "saturn", NOW);
  const ignored = planTrip(S, ship, "earth", "saturn", NOW, undefined, "jupiter");
  assert.equal(ignored.frameS, flown.frameS);
  assert.equal(ignored.assist, undefined);
});

test("Earth to Saturn can swing past Jupiter, the path meets Jupiter, and a flyby saves speed change against the direct trip", () => {
  const dates = assistWindows(S, "saturn", NOW, 1);
  assert.ok(dates.length === 1, `no swing lined up (miss gate). dates=${dates.length}`);
  const trip = planTrip(S, falcon, "earth", "saturn", dates[0]!.dateMs, undefined, "jupiter");
  const swing = trip.ballistic?.swing;
  assert.ok(trip.assist, trip.verdict.line);
  assert.ok(swing, "no swing on the plan");
  assert.equal(trip.assist.by, "jupiter");
  assert.equal(trip.verdict.level, "flyby");
  const depart = trip.departMs;
  const atJupiter = swingPoint(trip.ballistic!.mu, swing, swing.leg1S);
  const jupiter = positionKm(S, "jupiter", depart + swing.leg1S * 1000, "sun");
  const jupiterGap = gap(atJupiter, jupiter);
  assert.ok(jupiterGap < atJupiter.r * 0.03, `Jupiter is ${jupiterGap} km off a radius of ${atJupiter.r}`);
  const atEnd = swingPoint(trip.ballistic!.mu, swing, swing.leg1S + swing.leg2S);
  const dest = positionKm(S, "saturn", depart + (swing.leg1S + swing.leg2S) * 1000, "sun");
  const destGap = gap(atEnd, dest);
  assert.ok(Math.abs(swing.miss) < 0.05, `miss ${(swing.miss * 180) / Math.PI} degrees`);
  assert.ok(destGap < atEnd.r * 0.05, `Saturn is ${destGap} km off a radius of ${atEnd.r}`);
  assert.ok(trip.assist.savedMs > 500, `saved ${trip.assist.savedMs} m/s`);
  const directDate = windows(S, "earth", "saturn", NOW, 1)[0]!.dateMs;
  const direct = planTrip(S, falcon, "earth", "saturn", directDate);
  assert.equal(direct.assist, undefined);
  assert.ok(!direct.ballistic?.swing);
});
