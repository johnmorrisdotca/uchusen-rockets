import { EARTH, metresToPlace, RAD, SPIN } from "../src/flightpath/earth.ts";
import { advance, begin, type Fly, groundSpeed, type Launch, type Loss, leftNow, orbitOf, secondsOf, type Wish } from "../src/launch/fly.ts";
import { wishAt } from "../src/launch/guide.ts";
import { airVelocity, atmosphereAt, dragAcceleration, dynamicPressure, EARTH_ATMOSPHERE } from "../src/physics/atmosphere.ts";
import { type Elements, elementsOf, stateOf } from "../src/physics/elements.ts";
import { gravityAt } from "../src/physics/gravity.ts";
import { type Acceleration, type State, step } from "../src/physics/propagate.ts";
import { add, addScaled, length, type Vec3 } from "../src/physics/vector.ts";

export type Phase = "launch" | "drop" | "orbit" | "lap" | "ready" | "brake" | "entry" | "chute" | "landed" | "hot" | "steep" | "miss" | "early" | "fast" | Loss;
export interface Trip {
  phase: Phase;
  fly: Fly;
  wish: Wish;
  body: State;
  orbit: Elements | null;
  lap: number;
  fuel: number;
  angle: number;
}

export interface Hand {
  guide: boolean;
  power: number;
  tilt: number;
}

// Game settings. The return has its own budget in m/s, independent of the discarded stage.
const BRAKES = 250;
const MASS = 15_600;
const SHIELD = 25;
const CHUTES = 3_500;
export const height = (trip: Trip): number => metresToPlace(trip.body.position)[2];
export const canOpen = (trip: Trip): boolean => height(trip) <= 3_000 && groundSpeed(trip.body) <= 200;
export const moving = (phase: Phase): boolean => phase === "launch" || phase === "lap" || phase === "brake" || phase === "entry" || phase === "chute";

export function start(launch: Launch): Trip {
  const fly = begin(launch);
  return { phase: "launch", fly, wish: wishAt(launch, fly), body: { position: fly.position, velocity: fly.velocity, t: 0 }, orbit: null, lap: 0, fuel: BRAKES, angle: 0 };
}

function climb(launch: Launch, trip: Trip, hand: Hand, drop: boolean): Trip {
  const fly = advance(launch, trip.fly, { ...hand, drop }, { tilt: hand.guide, power: hand.guide }, trip.wish);
  // Stop before the guide drops the stage so the reader still has to release it.
  if (!drop && fly.stage !== trip.fly.stage) return { ...trip, phase: "drop" };
  const wish = fly.n % 6 === 0 ? wishAt(launch, fly) : trip.wish;
  const phase = fly.end ?? (!hand.guide && fly.stage === 1 && leftNow(fly) === 0 ? "drop" : "launch");
  return { ...trip, phase, fly, wish, body: { position: fly.position, velocity: fly.velocity, t: secondsOf(fly) } };
}

export function act(launch: Launch, trip: Trip, hand: Hand): Trip {
  switch (trip.phase) {
    case "drop":
      return climb(launch, trip, hand, true);
    case "orbit": {
      const { position, velocity } = trip.body;
      const orbit = elementsOf(EARTH[0]!.gm, position, velocity);
      return { ...trip, phase: "lap", orbit, lap: orbit.period };
    }
    case "ready":
      return { ...trip, phase: "brake" };
    case "brake":
      return checkBrake(trip, true);
    case "entry":
      return { ...trip, phase: canOpen(trip) ? "chute" : "early" };
    default:
      return trip;
  }
}

function checkBrake(trip: Trip, stopped: boolean): Trip {
  const { low } = orbitOf(trip.body);
  if (low < -40_000) return { ...trip, phase: "steep" };
  if (!stopped) return trip;
  return { ...trip, phase: low > 20_000 ? "miss" : "entry", angle: 45 };
}

function brake(trip: Trip, power: number): Trip {
  const dt = 0.125;
  const burn = Math.min(trip.fuel, 2 * power * dt);
  const body = step(trip.body, dt, (_, p, v) => addScaled(gravityAt(p, EARTH), v, -burn / (dt * length(v))), "rk4");
  const fuel = trip.fuel - burn;
  return checkBrake({ ...trip, body, fuel }, fuel === 0);
}

const wind = (p: Vec3, v: Vec3): Vec3 => airVelocity(p, v, [0, 0, SPIN]);
const density = (p: Vec3): number => atmosphereAt(EARTH_ATMOSPHERE, Math.max(0, metresToPlace(p)[2])).density;

function descend(trip: Trip, tilt: number): Trip {
  const open = trip.phase === "chute";
  const high = height(trip);
  const dt = high > 120_000 ? 8 : high > 5_000 ? 0.5 : 0.25;
  const angle = open ? 0 : 90 * tilt;
  const area = open ? CHUTES : SHIELD * Math.cos(angle * RAD);
  const pull: Acceleration = (_, p, v) => add(gravityAt(p, EARTH), dragAcceleration(density(p), wind(p, v), area, MASS));
  // At opening speed the chutes can reverse the velocity in a single quarter-second step.
  const count = open && groundSpeed(trip.body) > 20 ? 16 : 1;
  let body = trip.body;
  for (let i = 0; i < count; i++) body = step(body, dt / count, pull, "rk4");
  const next = { ...trip, body, angle };
  if (Math.abs(angle) > 25 && dynamicPressure(density(body.position), groundSpeed(body)) > 1_000) return { ...next, phase: "hot" };
  if (height(next) > 0) return next;
  return { ...next, phase: open && groundSpeed(body) <= 12 ? "landed" : "fast" };
}

export function tick(launch: Launch, trip: Trip, hand: Hand): Trip {
  switch (trip.phase) {
    case "launch":
      return climb(launch, trip, hand, false);
    case "lap": {
      const dt = Math.min(8, trip.lap);
      const lap = trip.lap - dt;
      const orbit = trip.orbit!;
      const body = { ...stateOf(orbit, orbit.period - lap), t: trip.body.t + dt };
      return { ...trip, body, lap, phase: lap > 0 ? "lap" : "ready" };
    }
    case "brake":
      return brake(trip, hand.power);
    case "entry":
    case "chute":
      return descend(trip, hand.tilt);
    default:
      return trip;
  }
}
