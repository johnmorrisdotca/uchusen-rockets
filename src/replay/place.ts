// Where things are, for the flight view: metres from the Earth's centre, turning with the Earth, kept in double precision; and the frame of a place, with x to the east, y up and z to the south, in which the scene is drawn. Also where the Sun is. Pure.
import { curvature, placeToMetres, RAD } from "../flightpath/earth.ts";
import type { Vec3 } from "../physics/vector.ts";

export { RAD };

export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sizeOf = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: Vec3): Vec3 => {
  const size = sizeOf(a) || 1;
  return [a[0] / size, a[1] / size, a[2] / size];
};
export const mix = (a: number, b: number, s: number): number => a + (b - a) * s;
/** 0 below `from`, 1 above `to`, smooth between. The two may be either way round. */
export const ease = (from: number, to: number, at: number): number => {
  const s = Math.min(1, Math.max(0, (at - from) / (to - from)));
  return s * s * (3 - 2 * s);
};

/** A place's own axes, in the Earth's: a scene drawn there has x east, y up and z south. */
export interface Frame {
  at: Vec3;
  east: Vec3;
  up: Vec3;
  south: Vec3;
}

/** The frame of a place: degrees, and metres above the ellipsoid. */
export function frameAt(latitude: number, longitude: number, height: number): Frame {
  const [a, o] = [latitude * RAD, longitude * RAD];
  const [sa, ca, so, co] = [Math.sin(a), Math.cos(a), Math.sin(o), Math.cos(o)];
  return { at: placeToMetres(a, o, height), east: [-so, co, 0], up: [ca * co, ca * so, sa], south: [sa * co, sa * so, -ca] };
}

/** A direction of the Earth's axes, in a place's. */
export const turnInto = (frame: Frame, v: Vec3): Vec3 => [dot(v, frame.east), dot(v, frame.up), dot(v, frame.south)];
/** A point given from the Earth's centre, in metres from a place along its axes. */
export const into = (frame: Frame, p: Vec3): Vec3 => turnInto(frame, add(p, frame.at, -1));
/** The other way: a point in a place's axes, from the Earth's centre. */
export const outOf = (frame: Frame, p: Vec3): Vec3 => {
  const { at, east, up, south } = frame;
  return [at[0] + east[0] * p[0] + up[0] * p[1] + south[0] * p[2], at[1] + east[1] * p[0] + up[1] * p[1] + south[1] * p[2], at[2] + east[2] * p[0] + up[2] * p[1] + south[2] * p[2]];
};

/** Height above the ellipsoid of a point given from the Earth's centre, metres. Good to a metre up to a few hundred kilometres, and to a few parts in a thousand far out. */
export function heightOf(p: Vec3): number {
  const across = Math.hypot(p[0], p[1]);
  const latitude = Math.atan2(p[2] * 1.0067394967, across);
  const [, prime] = curvature(latitude);
  const [s, c] = [Math.sin(latitude), Math.cos(latitude)];
  return across * c + p[2] * s - prime * (1 - 0.00669437999014 * s * s);
}

/** A vector turned by a quaternion (x, y, z, w). */
export function turned(q: readonly [number, number, number, number], v: Vec3): Vec3 {
  const [x, y, z, w] = q;
  const [tx, ty, tz] = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])];
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
}

/** The way to the Sun in the Earth's axes, from the Astronomical Almanac's short formula (good to a hundredth of a degree), and how far the Earth has turned under the stars, radians. */
export function sunAt(when: number): { sun: Vec3; turn: number } {
  const days = when / 86_400_000 - 10957.5;
  const g = (357.528 + 0.9856003 * days) * RAD;
  const along = (280.46 + 0.9856474 * days + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const tilt = (23.439 - 4e-7 * days) * RAD;
  const turn = ((280.46062 + 360.98564737 * days) % 360) * RAD;
  const [x, y, z] = [Math.cos(along), Math.cos(tilt) * Math.sin(along), Math.sin(tilt) * Math.sin(along)];
  return { sun: [Math.cos(turn) * x + Math.sin(turn) * y, Math.cos(turn) * y - Math.sin(turn) * x, z], turn };
}
