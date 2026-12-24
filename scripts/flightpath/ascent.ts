// The climb: the stack from the pad to staging, and the ship on from there to its engines' cutoff, fitted to the readings, the event times and the orbit reached. For the flight path scripts only.
import { elementsOf } from "../../src/physics/elements.ts";
import type { State } from "../../src/physics/propagate.ts";
import { addScaled, dot, type Vec3 } from "../../src/physics/vector.ts";
import { EARTH, EQUATOR_M, metresToPlace, RAD } from "../../src/flightpath/earth.ts";
import { between, type Control, fly, hereAt, pointing, standing, turning } from "./sim.ts";
import { bends, curve, ease, type Knob, solve, type Values } from "./solve.ts";

export type Reading = readonly [t: number, kmh: number | null, km: number | null];

export interface Craft {
  /** The tracked point above the engine end, metres. */
  pivot: number;
  length: number;
}

export interface ClimbFacts {
  pad: { latitude: number; longitude: number; base: number };
  booster: Craft;
  ship: Craft;
  liftoff: number;
  /** Most of the booster's engines stop. */
  cutoff: number;
  staging: number;
  /** Some of the ship's engines stop early, where the readings show the step. */
  shipFew?: number;
  /** The ship's engines stop. Left out, the upper stage is not followed. */
  shipCutoff?: number;
  /** The orbit the ship is on at cutoff, kilometres above the equator's radius, and degrees. `within` is how closely it is known. */
  orbit?: { apogee: number; perigee: number; inclination: number; within: number };
  /** Its height at cutoff, km, where nothing was read there: left out, 150. */
  cutoffHeight?: number;
  /** Degrees over the ground, where no orbit gives it. */
  heading?: number;
  /** The readings are another flight's: follow them only this many times more loosely. */
  guided?: number;
  /** The share of its push the stack keeps from the cutoff to staging: 0 when every engine stops. */
  kept?: number;
  /** Where the booster should coast to on its own after staging: seconds, km up and km from the pad, and how closely. */
  coastTo?: { t: number; km: number; far: number; within: number };
  /** The stages never parted: from `staging`, when it lost control, the whole stack falls until it is lost at `t`. Its height then and at the top, km, and its speed over the ground at the top, m/s. */
  fall?: { t: number; km: number; top: number; speed: number };
  /** Two side boosters: when their engines stop, and when they leave the core, which flies on to `staging`. */
  sides?: { cutoff: number; parted: number };
  /** Its push for its weight at liftoff, m/s^2, where that can be told from the engines that lit. */
  push?: number;
  stack: readonly Reading[];
  shipReadings: readonly Reading[];
  /** How far a reading may be off, for the weights: km/h and km. */
  loose?: { kmh: number; km: number };
  /** Starts for the knobs, from a flight already fitted. */
  from?: Values;
  log?: string;
}

export interface Flown {
  states: State[];
  control: Control;
}

/** Seconds after liftoff the controls have a point at, for a climb of 140 s to staging: a longer one is stretched. */
const STACK_AT = [6, 14, 25, 38, 55, 75, 100, 122, 145];
const LEAN = [0, 1.5, 5, 12, 25, 39, 50, 58, 62];
const PUSH_AT = [0, 10, 20, 32, 45, 60, 80, 110, 140];

export const stackKnobs = (from: Values = {}, sides = false): Knob[] => [
  { key: "push", start: from.push ?? 14, spread: 1.5 },
  { key: "burn", start: from.burn ?? 205, spread: 20 },
  ...PUSH_AT.slice(1).map((at) => ({ key: `throttle${at}`, start: from[`throttle${at}`] ?? 1, spread: 0.08 })),
  // nearly straight up until it is past the tower, and slowly over from there, whatever the first readings seem to ask
  { key: "lean14", start: 1.5, spread: 0.2 },
  { key: "lean25", start: 5, spread: 1.5 },
  ...STACK_AT.slice(3).map((at, i) => ({ key: `lean${at}`, start: from[`lean${at}`] ?? LEAN[i + 3]!, spread: 6 })),
  { key: "heading", start: from.heading ?? 98, spread: 2 },
  // the core's push for its weight when its side boosters leave it, m/s^2, and the seconds that would burn all of that weight
  ...(sides ? [{ key: "core", start: from.core ?? 26, spread: 2 }, { key: "coreBurn", start: from.coreBurn ?? 125, spread: 10 }] : []),
];

export const stackHeading = (values: Values) => values.heading! * RAD;

/** The stack from the pad to staging. */
export function flyStack(facts: ClimbFacts, values: Values, longest: number, seen?: (state: State) => void): { state: State; control: Control; leanEnd: number } {
  const stretch = (facts.staging - facts.liftoff) / 140;
  const lean = curve(STACK_AT.map((at) => at * stretch), [0, ...STACK_AT.slice(1).map((at) => values[`lean${at}`]!)]);
  const { liftoff, cutoff, sides } = facts;
  const throttle = curve(PUSH_AT.map((at) => at * (sides ? (sides.cutoff - liftoff) / 140 : stretch)), [1, ...PUSH_AT.slice(1).map((at) => values[`throttle${at}`]!)]);
  const heading = stackHeading(values);
  const left = (t: number) => 1 - Math.min(t - liftoff, cutoff - liftoff) / values.burn!;
  // with the empty side boosters still on, the core has their weight to push as well
  const whole = (t: number) => (values.push! * throttle(t - liftoff) * (1 - (1 - (facts.kept ?? 0.09)) * ease(t, cutoff - 1.5, cutoff + 1))) / left(t);
  const alone = (t: number, { parted }: NonNullable<ClimbFacts["sides"]>) => ((values.core! * (0.65 + 0.35 * ease(t, parted, parted + 5))) / (1 - Math.max(0, t - parted) / values.coreBurn!)) * (1 - ease(t, cutoff - 1.5, cutoff + 1));
  const control: Control = {
    nose: (here) => pointing(here, heading, (90 - lean(here.t - liftoff + 2)) * RAD),
    thrust: (t) => {
      if (!sides || t < sides.cutoff - 1.5) return whole(t);
      const before = whole(sides.cutoff - 1.5);
      return before + (alone(t, sides) - before) * ease(t, sides.cutoff - 1.5, sides.cutoff + 1);
    },
    body: ({ t }) => ({ axial: 1.22e-5 / left(t), side: 3e-5 / left(t), flat: 0 }),
  };
  const start = standing(facts.pad.latitude, facts.pad.longitude, facts.pad.base + facts.booster.pivot, liftoff);
  seen?.(start);
  const state = fly(fly(sides ? fly(start, sides.parted, longest, control, seen) : start, cutoff - 2, longest, control, seen), facts.staging, 0.25, control, seen);
  return { state, control, leanEnd: lean(facts.staging - liftoff + 2) };
}

/** A stack out of control: its nose the way it moves, and no push that counts, since it turned over and over with its engines lit. */
export function flyFall(facts: ClimbFacts, start: State, before: Control, longest: number, seen?: (state: State) => void): { state: State; control: Control } {
  const control: Control = {
    nose: (here) => between(before.nose(here), here.along, ease(here.t, start.t, start.t + 20)),
    thrust: () => 0,
    body: () => ({ axial: 3e-5, side: 1e-4, flat: 0 }),
  };
  return { state: fly(start, facts.fall!.t, longest, control, seen), control };
}

/** The heading over the ground, in degrees, that leads east and south from a place into an orbit of an inclination. */
export function headingTo(inclination: number, latitude: number): number {
  const across = Math.cos(inclination * RAD) / Math.cos(latitude * RAD);
  return Math.atan2(7600 * across - 465 * Math.cos(latitude * RAD), -7600 * Math.sqrt(1 - across * across)) / RAD;
}

const SHIP_AT = [0, 0.1, 0.22, 0.36, 0.5, 0.64, 0.78, 0.9, 1];
const SHIP_PUSH_AT = [0, 0.15, 0.3, 0.45, 0.6, 0.72, 0.82, 0.9, 0.96, 1];
export const shipKnobs = (from: Values = {}): Knob[] => [
  { key: "shipPush", start: from.shipPush ?? 9, spread: 1.5 },
  { key: "shipLight", start: from.shipLight ?? 8, spread: 3 },
  { key: "shipBurn", start: from.shipBurn ?? 480, spread: 40 },
  ...SHIP_PUSH_AT.slice(1).map((at) => ({ key: `shipThrottle${at}`, start: from[`shipThrottle${at}`] ?? 1, spread: 0.08 })),
  ...SHIP_AT.slice(1).map((at, i) => ({ key: `raise${at}`, start: from[`raise${at}`] ?? [30, 26, 20, 16, 12, 8, 4, 0][i]!, spread: 8 })),
  { key: "yaw", start: from.yaw ?? 1, spread: 3 },
  { key: "yawEnd", start: from.yawEnd ?? 5, spread: 6 },
  { key: "shipFew", start: from.shipFew ?? 0.5, spread: 0.1 },
];

/** Where the ship's own tracked point is when the stack's is at `state`. */
export function shipOnStack(facts: Pick<ClimbFacts, "booster" | "ship">, state: State, nose: Vec3): State {
  return { ...state, position: addScaled(state.position, nose, facts.booster.length - facts.booster.pivot + facts.ship.pivot) };
}

export function flyShip(facts: ClimbFacts, values: Values, start: State, stackLean: number, longest: number, seen?: (state: State) => void): { state: State; control: Control } {
  const { staging, shipFew } = facts;
  const shipCutoff = facts.shipCutoff!;
  const span = shipCutoff - staging;
  const raise = curve(SHIP_AT, [90 - stackLean, ...SHIP_AT.slice(1).map((at) => values[`raise${at}`]!)]);
  const throttle = curve(SHIP_PUSH_AT, [1, ...SHIP_PUSH_AT.slice(1).map((at) => values[`shipThrottle${at}`]!)]);
  const heading = stackHeading(values);
  const part = (t: number) => (t - staging) / span;
  const control: Control = {
    nose: (here) => {
      const s = part(here.t);
      return pointing(here, heading + (values.yaw! * ease(s, 0, 0.3) + (values.yawEnd! - values.yaw!) * ease(s, 0.1, 1)) * RAD, raise(s) * RAD);
    },
    thrust: (t) => (values.shipPush! * throttle(part(t)) * ease(t, staging - 1, staging + values.shipLight!) * (1 - ease(t, shipCutoff - 1.5, shipCutoff + 0.5)) * (shipFew === undefined ? 1 : 1 - (1 - values.shipFew!) * ease(t, shipFew - 1, shipFew + 1))) / Math.max(0.03, 1 - (t - staging) / values.shipBurn!),
    body: () => ({ axial: 4e-5, side: 1e-4, flat: 0 }),
  };
  return { state: fly(fly(start, shipCutoff - 2, longest, control, seen), shipCutoff + 1, 0.25, control, seen), control };
}

/** The lowest and highest points of the path a state is on, kilometres above the equator's radius, its inclination in degrees and the time round in seconds: read off the path itself for one turn, so the flattening is in it. */
export function orbitOf(state: State): { apogee: number; perigee: number; inclination: number } {
  const e = elementsOf(EARTH[0]!.gm, state.position, state.velocity);
  return { apogee: (e.apoapsis - EQUATOR_M) / 1000, perigee: (e.periapsis - EQUATOR_M) / 1000, inclination: e.i / RAD };
}

export function missesOf(readings: readonly Reading[], states: readonly State[], loose: { kmh: number; km: number }, down: number, slack = 1, sure = 0.05): number[] {
  const out: number[] = [];
  let i = 0;
  const share = 1 / Math.sqrt(Math.max(1, readings.length / 60));
  for (const [t, kmh, km] of readings) {
    while (i < states.length - 1 && states[i + 1]!.t < t) i++;
    const a = states[i]!;
    const b = states[i + 1];
    if (!b || t < a.t) continue;
    const s = (t - a.t) / (b.t - a.t);
    const [ha, hb] = [hereAt(a), hereAt(b)];
    const here = { airspeed: ha.airspeed + s * (hb.airspeed - ha.airspeed), height: ha.height + s * (hb.height - ha.height) };
    if (kmh !== null) out.push(((here.airspeed * 3.6 - kmh) / loose.kmh) * share);
    if (km !== null) out.push((((here.height - down) / 1000 - km) / Math.min(loose.km, slack * (sure + 0.015 * km))) * share);
  }
  return out;
}

/** Fits the climb: the stack alone, then the ship alone, loosely at first and then closely, and then both together. With the stack's part kept as it is, only the ship's. */
export function fitClimb(facts: ClimbFacts, kept = false): Values {
  const close = facts.loose ?? { kmh: 40, km: 0.4 };
  const down = facts.pad.base + facts.booster.pivot;
  const last = Math.max(0, ...facts.shipReadings.map((one) => one[0]));
  const round = (from: Values | undefined, slack: number, which: "stack" | "ship" | "all", pull: number, rounds: number): Values => {
    const withShip = which !== "stack";
    const loose = { kmh: close.kmh * slack, km: close.km * slack };
    const parts: string[] = [];
    let marked = 0;
    const { values } = solve(
      [...(which === "ship" ? [] : stackKnobs(from, facts.sides !== undefined)), ...(withShip ? shipKnobs(from) : [])],
      (some) => {
        const v = { ...from, ...some };
        const misses: number[] = [];
        parts.length = marked = 0;
        const mark = (name: string) => {
          parts.push(`${name} ${misses.slice(marked).reduce((sum, one) => sum + one * one, 0).toFixed(1)}`);
          marked = misses.length;
        };
        const states: State[] = [];
        const { state, control, leanEnd } = flyStack(facts, v, 1, (one) => states.push(one));
        misses.push(...missesOf(facts.stack, states, loose, down, slack, 0.15));
        mark("stack");
        for (const one of states)
          if (one.t % 5 === 0) {
            const here = hereAt(one);
            misses.push(here.q > 3000 ? (Math.sqrt(Math.max(0, 1 - dot(here.along, control.nose(here)) ** 2)) * here.q) / 40e3 / (7 * RAD) : 0);
          }
        mark("attack");
        misses.push(...bends(STACK_AT, [0, ...STACK_AT.slice(1).map((at) => v[`lean${at}`]!)], 1.5), ...bends(PUSH_AT, [1, ...PUSH_AT.slice(1).map((at) => v[`throttle${at}`]!)], 0.05));
        // nine engines burn off so much of the weight in a second, and no more
        if (facts.sides) misses.push((v.core! - 26) / 2, (v.coreBurn! - 125) / 10);
        misses.push(...STACK_AT.slice(2).map((at, i) => Math.max(0, v[`lean${STACK_AT[i + 1]}`]! - v[`lean${at}`]!) / 0.5));
        mark("stack bends");
        if (facts.coastTo) {
          const { height, latitude, longitude } = hereAt(fly(state, facts.coastTo.t, 5, { ...control, thrust: () => 0, body: () => ({ axial: 0, side: 0, flat: 0 }) }));
          const { pad, coastTo } = facts;
          const far = Math.acos(Math.sin(latitude) * Math.sin(pad.latitude * RAD) + Math.cos(latitude) * Math.cos(pad.latitude * RAD) * Math.cos(longitude - pad.longitude * RAD)) * 6371;
          misses.push((height / 1000 - coastTo.km) / coastTo.within, (far - coastTo.far) / coastTo.within);
        }
        if (facts.push) misses.push((v.push! - facts.push) / 0.1);
        if (facts.fall) {
          const falling: State[] = [state];
          const { state: end } = flyFall(facts, state, control, 1, (one) => falling.push(one));
          const top = falling.map(hereAt).reduce((best, one) => (one.height > best.height ? one : best));
          misses.push((hereAt(end).height - down) / 1000 / 0.2 - facts.fall.km / 0.2, ((top.height - down) / 1000 - facts.fall.top) / 0.2, (top.airspeed - facts.fall.speed) / 20);
        }
        mark("coast");
        if (!withShip) return misses;
        const start = shipOnStack(facts, state, control.nose(hereAt(state)));
        const ship: State[] = [start];
        const end = flyShip(facts, v, start, leanEnd, 2, (one) => ship.push(one));
        if (last > end.state.t) fly(end.state, last + 2, 5, { ...end.control, thrust: () => 0 }, (one) => ship.push(one));
        misses.push(...missesOf(facts.shipReadings, ship, loose, 0, slack));
        mark("ship");
        misses.push(...bends(SHIP_AT, [90 - leanEnd, ...SHIP_AT.slice(1).map((at) => v[`raise${at}`]!)], 200), ...bends(SHIP_PUSH_AT, [1, ...SHIP_PUSH_AT.slice(1).map((at) => v[`shipThrottle${at}`]!)], 5));
        // a part of the engines is about half of them, and the nose never points far off the way it is going
        misses.push(Math.max(0, Math.abs(v.shipFew! - 0.5) - 0.25) / 0.02, ...SHIP_AT.slice(1).map((at) => Math.max(0, Math.abs(v[`raise${at}`]!) - 45) / 3));
        mark("ship bends");
        if (facts.orbit) {
          const got = orbitOf(end.state);
          const w = facts.orbit.within * slack;
          misses.push((got.apogee - facts.orbit.apogee) / (0.3 * w), (got.perigee - facts.orbit.perigee) / (0.6 * w), (got.inclination - facts.orbit.inclination) / (0.03 * slack));
        }
        mark("orbit");
        if (!facts.shipReadings.some(([t]) => Math.abs(t - facts.shipCutoff!) < 60)) {
          // with nothing read off there, it cuts off still climbing and at the height the webcasts of the others show
          const here = hereAt(end.state);
          misses.push((here.height / 1000 - (facts.cutoffHeight ?? 150)) / (facts.cutoffHeight ? 0.5 : 5), Math.min(0, dot(here.velocity, here.up) - 60) / 10);
        }
        // nor does it sink on the way when only a point or two is known
        if (facts.shipReadings.length < 10) for (const [i, one] of ship.entries()) if (i % 5 === 0) misses.push(Math.min(0, dot(hereAt(one).velocity, hereAt(one).up)) / 10);
        mark("cutoff");
        return misses;
      },
      { log: facts.log && `${facts.log} ${which}, ${slack} times looser`, pull, rounds },
    );
    if (facts.log) console.log(parts.join(", "));
    return { ...from, ...values };
  };
  let values = facts.from;
  if (kept) values = { ...values };
  else if (facts.heading !== undefined) values = { ...values, heading: facts.heading };
  else if (facts.orbit) values = { ...values, heading: headingTo(facts.orbit.inclination, facts.pad.latitude) };
  if (facts.stack.length && !kept) {
    values = round(values, 8, "stack", 1, 12);
    values = round(values, facts.guided ?? 1, "stack", 0.5, 12);
  }
  if (facts.fall && !kept) values = round(values, 1, "stack", 0.3, 40);
  if (facts.shipCutoff === undefined) return values!;
  values = round(values, 20, "ship", 1, 12);
  values = round(values, 4, "ship", 0.5, 15);
  // the orbit of this flight must not bend a climb that was read off another
  if (facts.guided !== undefined || kept) return round(values, 1, "ship", 0.3, 30);
  values = round(values, 4, "all", 0.5, 15);
  return round(values, 1, "all", 0.3, 30);
}

export const placeOf = (state: State) => {
  const [latitude, longitude, height] = metresToPlace(turning(state.position, state.t));
  return { latitude: latitude / RAD, longitude: longitude / RAD, height };
};
