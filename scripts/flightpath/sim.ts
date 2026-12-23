// Flies a craft as a point with a direction: the Earth's pull, the air on a long body at any angle to it, and the engines pushing along the nose. For the flight path scripts only.
// The axial and cross-flow coefficients, and the belly-first entry attitude (nose raised from the airflow by an angle of attack and rolled by a bank), are adapted from
// William Jacobs's Starship-Simulator (https://github.com/wjacobs20301/Starship-Simulator, src/sim/aero.ts and src/sim/shipReentry.ts), MIT licence, Copyright (c) 2026 William Jacobs (LICENSES/Starship-Simulator-MIT.txt).
// Changed: the body's forces are one sum for any angle, in accelerations, and the control moments, the flaps and the fins as separate surfaces are left out.
import { atmosphereAt, EARTH_ATMOSPHERE } from "../../src/physics/atmosphere.ts";
import { gravityAt } from "../../src/physics/gravity.ts";
import { step, type State } from "../../src/physics/propagate.ts";
import { add, addScaled, cross, dot, length, scale, sub, type Vec3 } from "../../src/physics/vector.ts";
import { EARTH, metresToPlace, placeToMetres, RAD, SPIN } from "../../src/flightpath/earth.ts";
import { lines } from "./solve.ts";

export const unit = (a: Vec3): Vec3 => {
  const l = length(a);
  return l > 0 ? scale(a, 1 / l) : [0, 0, 1];
};
export const clamp = (x: number, low: number, high: number): number => Math.min(high, Math.max(low, x));

/** Turn about the Earth's axis: from the frame that turns with the Earth to the still one, at a time. */
export const still = (p: Vec3, t: number): Vec3 => {
  const c = Math.cos(SPIN * t);
  const s = Math.sin(SPIN * t);
  return [c * p[0] - s * p[1], s * p[0] + c * p[1], p[2]];
};
export const turning = (p: Vec3, t: number): Vec3 => still(p, -t);

/** East, north and up at a place, in the frame that turns with the Earth. */
export function axes(latitude: number, longitude: number): { east: Vec3; north: Vec3; up: Vec3 } {
  const [cl, sl, co, so] = [Math.cos(latitude), Math.sin(latitude), Math.cos(longitude), Math.sin(longitude)];
  return { east: [-so, co, 0], north: [-sl * co, -sl * so, cl], up: [cl * co, cl * so, sl] };
}

/** What a craft's controls see. Vectors are in the still frame. */
export interface Here {
  t: number;
  height: number;
  latitude: number;
  longitude: number;
  east: Vec3;
  north: Vec3;
  up: Vec3;
  /** Speed against the turning air, which is the speed over the ground. */
  airspeed: number;
  /** Which way it moves against the air. */
  along: Vec3;
  velocity: Vec3;
  q: number;
  mach: number;
}

export function hereAt(state: State): Here {
  const { t, position, velocity } = state;
  const fixed = turning(position, t);
  const [latitude, longitude, height] = metresToPlace(fixed);
  const a = axes(latitude, longitude);
  const air = sub(velocity, cross([0, 0, SPIN], position));
  const airspeed = length(air);
  const up = still(a.up, t);
  const sky = height < 150e3 ? atmosphereAt(EARTH_ATMOSPHERE, Math.max(0, height)) : undefined;
  return {
    t,
    height,
    latitude,
    longitude,
    east: still(a.east, t),
    north: still(a.north, t),
    up,
    airspeed,
    along: airspeed > 0.01 ? scale(air, 1 / airspeed) : up,
    velocity: air,
    q: sky ? 0.5 * sky.density * airspeed * airspeed : 0,
    mach: sky ? airspeed / sky.speedOfSound : 25,
  };
}

/** How the air takes hold of a body, each an area over the mass, m^2/kg. */
export interface Body {
  /** Along the axis: the base's area over the mass, times the coefficient of the speed. */
  axial: number;
  /** Across the axis, growing with the sine of the angle: a slender body's lift, and fins. */
  side: number;
  /** Across the axis, growing with the square of the sine: the flat of the body, broadside. */
  flat: number;
}

const NOSE_FIRST = lines([0, 0.6, 0.85, 1, 1.2, 1.5, 2, 3, 5, 10, 25], [0.32, 0.34, 0.42, 0.72, 0.82, 0.74, 0.6, 0.46, 0.36, 0.3, 0.28]);
/** Engines first. Its fall below Mach 3 is read off how Super Heavy slowed on flights 11 to 16. */
const BASE_FIRST = lines([0, 0.8, 1, 1.5, 2, 2.5, 3, 3.6, 6, 25], [0.8, 0.9, 1.05, 1.1, 1.17, 1.26, 1.38, 1.5, 1.4, 1.3]);

export interface Control {
  /** Where the nose points, a unit vector in the still frame. */
  nose: (here: Here) => Vec3;
  /** The engines' push over the mass, m/s^2, along the nose. */
  thrust: (t: number) => number;
  body: (here: Here) => Body;
}

export function pushOf(here: Here, control: Control): Vec3 {
  const nose = control.nose(here);
  let push = scale(nose, control.thrust(here.t));
  if (here.q > 0) {
    const body = control.body(here);
    const c = dot(here.along, nose);
    const across = sub(scale(nose, c), here.along);
    push = addScaled(push, across, here.q * (body.side * Math.abs(c) + body.flat * length(across)));
    push = addScaled(push, nose, -here.q * body.axial * c * (c > 0 ? NOSE_FIRST(here.mach) : BASE_FIRST(here.mach)));
  }
  return push;
}

/** Flies from a state to a time, in even steps, and hands over every state it passes. */
export function fly(start: State, until: number, longest: number, control: Control, seen?: (state: State) => void): State {
  const count = Math.max(1, Math.round((until - start.t) / longest));
  const h = (until - start.t) / count;
  let state = start;
  for (let i = 0; i < count; i++) {
    state = step(state, h, (t, position, velocity) => add(gravityAt(position, EARTH), pushOf(hereAt({ t, position, velocity }), control)), "rk4");
    seen?.(state);
  }
  return state;
}

/** Standing on the ground at a place (degrees and metres), turning with it. */
export function standing(latitude: number, longitude: number, height: number, t: number): State {
  const position = still(placeToMetres(latitude * RAD, longitude * RAD, height), t);
  return { t, position, velocity: cross([0, 0, SPIN], position) };
}

/** A direction from a compass heading and an angle above the horizon, radians. */
export const pointing = (here: Here, heading: number, elevation: number): Vec3 =>
  add(add(scale(here.east, Math.sin(heading) * Math.cos(elevation)), scale(here.north, Math.cos(heading) * Math.cos(elevation))), scale(here.up, Math.sin(elevation)));

/** Between two directions, along the great circle. */
export function between(a: Vec3, b: Vec3, s: number): Vec3 {
  if (s <= 0) return a;
  if (s >= 1) return b;
  const angle = Math.acos(clamp(dot(a, b), -1, 1));
  if (angle < 1e-6) return b;
  const k = Math.sin(angle);
  return unit(addScaled(scale(a, Math.sin((1 - s) * angle) / k), b, Math.sin(s * angle) / k));
}

/** Belly first: the nose raised from the way it moves by the angle of attack, and rolled about it by the bank (positive to the right). */
export function bellyFirst(here: Here, attack: number, bank: number): Vec3 {
  const lift = unit(addScaled(here.up, here.along, -dot(here.up, here.along)));
  const right = cross(here.along, lift);
  const side = addScaled(scale(lift, Math.cos(bank)), right, Math.sin(bank));
  return unit(addScaled(scale(here.along, Math.cos(attack)), side, Math.sin(attack)));
}
