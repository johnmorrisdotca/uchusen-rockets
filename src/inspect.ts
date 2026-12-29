// Where the drones fly while they look over a finished ship. Nothing is built. The path stays outside the hull, the drones keep apart, and each one holds still for a moment with its light on one spot. Pure.
import { DRONE_SIZE } from "./model/fleet/drone/size.ts";
import type { HullBox } from "./swarm.ts";

/**
 * One drone at one moment: where it is, the spot it is looking at, and whether it is holding still.
 * @example
 * ```ts
 * import type { InspectPlace } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const place: InspectPlace = { where: [8, 1, 0], part: [2, 1, 0], paused: false };
 * console.log(place.paused);
 * ```
 */
export interface InspectPlace {
  where: readonly [number, number, number];
  part: readonly [number, number, number];
  /** True while the drone holds still and the light stays on the hull. */
  paused: boolean;
}

const LOOP = 14;
const HOLD = 3;
const radius = Math.hypot(...DRONE_SIZE.max.map((value, axis) => value - DRONE_SIZE.min[axis])) / 2;

export function inspectionLayout(hull: HullBox, count: number) {
  const tall = hull.max[1] - hull.min[1];
  const size = Math.max(0.001, hull.max[0] - hull.min[0], hull.max[2] - hull.min[2], tall);
  const rows = Math.max(1, Math.round((Math.sqrt(count) * tall) / size));
  const seats = Math.ceil(count / rows);
  // The narrowest space is between seats on a flat ship, or between rows on a tall one.
  const scale = size * Math.min(1 / 30, 0.2 / seats, 0.1 / Math.sqrt(count));
  return { tall, size, rows, seats, scale };
}

/**
 * One drone's place around a finished hull.
 * @param index Which drone, from 0.
 * @param count How many are flying, from 1 to 100.
 * @param age Seconds since the flight started.
 * @param hull The ship's box, in metres.
 * @param speed How fast the clock runs. 1 is the ordinary pace.
 * @returns The drone, the spot on the hull, and whether it is paused.
 * @example
 * ```ts
 * import { inspectAt } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const place = inspectAt(0, 4, 1, { min: [-2, 0, -2], max: [2, 10, 2] });
 * console.log(place.where[0] > 2 ? "out" : "in");
 * ```
 */
export function inspectAt(index: number, count: number, age: number, hull: HullBox, speed = 1): InspectPlace {
  const n = Math.max(1, Math.min(100, Math.floor(count) || 1));
  const i = ((Math.floor(index) % n) + n) % n;
  const elapsed = age * Math.max(0.25, speed) + ((i * 1.7) % HOLD);
  const local = elapsed - Math.floor(elapsed / LOOP) * LOOP;
  const paused = local >= LOOP - HOLD;
  const along = Math.min(1, local / (LOOP - HOLD));
  const progress = Math.floor(elapsed / LOOP) + along * along * (3 - 2 * along);
  const cx = (hull.min[0] + hull.max[0]) / 2;
  const cz = (hull.min[2] + hull.max[2]) / 2;
  const hx = (hull.max[0] - hull.min[0]) / 2;
  const hz = (hull.max[2] - hull.min[2]) / 2;
  const { tall, size, rows, seats, scale } = inspectionLayout(hull, n);
  const slot = (Math.PI * 2) / seats;
  const swing = Math.sin(progress * Math.PI * 2 + i);
  // The clocks differ by at most three seconds. Even at full speed the drift and sway together take less than half a slot.
  const spin = slot * ((i % seats) + progress * 0.6 + swing * 0.09);
  const gap = size * (0.12 + 0.16 * Math.sin(Math.PI * along) ** 2);
  const dx = Math.cos(spin);
  const dz = Math.sin(spin);
  const y = hull.min[1] + tall * ((Math.floor(i / seats) + 0.5 + 0.24 * swing) / rows);
  const face = Math.min(Math.abs(dx) < 1e-6 ? Infinity : hx / Math.abs(dx), Math.abs(dz) < 1e-6 ? Infinity : hz / Math.abs(dz));
  const part: [number, number, number] = [cx + dx * face, y, cz + dz * face];
  const out = face + gap;
  const where: [number, number, number] = [cx + dx * out, y, cz + dz * out];
  // A shallow pass can leave the lamp far from its target but the body close to a side.
  const nearX = Math.max(hull.min[0], Math.min(hull.max[0], where[0]));
  const nearZ = Math.max(hull.min[2], Math.min(hull.max[2], where[2]));
  const distance = Math.hypot(where[0] - nearX, where[2] - nearZ);
  const clearance = radius * scale;
  if (distance < clearance) {
    where[0] = nearX + ((where[0] - nearX) * clearance) / distance;
    where[2] = nearZ + ((where[2] - nearZ) * clearance) / distance;
  }
  return { where, part, paused };
}
