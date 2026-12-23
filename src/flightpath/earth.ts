// The Earth a flight path is flown over: its pull (with the flattening), its turning and its shape (the WGS 84 ellipsoid), and the way from a latitude, a longitude and a height to metres and back. Pure.
import type { GravityBody } from "../physics/gravity.ts";
import type { Vec3 } from "../physics/vector.ts";

/** The equator's radius, metres (WGS 84). Orbit heights are given from it, as catalogues do. */
export const EQUATOR_M = 6_378_137;
const FLATTENING = 1 / 298.257223563;
const E2 = FLATTENING * (2 - FLATTENING);

/** The Earth's turning, radians a second (WGS 84). */
export const SPIN = 7.292115e-5;
export const RAD = Math.PI / 180;

/** The Earth's pull with its flattening, for `gravityAt`. */
export const EARTH: readonly GravityBody[] = [{ gm: 3.986004418e14, position: [0, 0, 0], zonal: { radius: EQUATOR_M, pole: [0, 0, 1], j: [0.00108262982] } }];

/** The ellipsoid's radii of curvature at a latitude (radians), metres: along the meridian, and across it. */
export function curvature(latitude: number): readonly [meridian: number, prime: number] {
  const s = Math.sin(latitude);
  const w = 1 - E2 * s * s;
  const prime = EQUATOR_M / Math.sqrt(w);
  return [(prime * (1 - E2)) / w, prime];
}

/** Metres from the Earth's centre, turning with the Earth, of a place (radians, and metres above the ellipsoid). */
export function placeToMetres(latitude: number, longitude: number, height: number): Vec3 {
  const n = curvature(latitude)[1];
  const c = (n + height) * Math.cos(latitude);
  return [c * Math.cos(longitude), c * Math.sin(longitude), (n * (1 - E2) + height) * Math.sin(latitude)];
}

/** The place under a point given in metres from the Earth's centre: latitude and longitude in radians, and the height above the ellipsoid in metres. */
export function metresToPlace(p: Vec3): readonly [latitude: number, longitude: number, height: number] {
  const across = Math.hypot(p[0], p[1]);
  let latitude = Math.atan2(p[2], across * (1 - E2));
  for (let i = 0; i < 4; i++) latitude = Math.atan2(p[2] + E2 * curvature(latitude)[1] * Math.sin(latitude), across);
  const n = curvature(latitude)[1];
  const s = Math.sin(latitude);
  return [latitude, Math.atan2(p[1], p[0]), across * Math.cos(latitude) + p[2] * s - n * (1 - E2 * s * s)];
}
