// The cameras on a craft's hull: which of them it has at a time, and where one of them is, on the craft or on a shell that has left it. Pure.
import type { HullCamera } from "../data/hullCameras.ts";
import type { FlightPath } from "../flightpath/types.ts";
import type { Vec3 } from "../physics/vector.ts";
import type { CraftDraw } from "./vehicles.ts";

/** A camera on the hull, with where it stands, what it looks at and what is up in its picture, in the craft's own metres. */
export interface OnHull {
  camera: HullCamera;
  from: Vec3;
  to: Vec3;
  up: Vec3;
}

/** For how many seconds the shells that have left a craft are drawn. */
export const SHELLS = 30;

/** When a craft sheds its shells. */
export const shedAt = (path: FlightPath, { sheds }: CraftDraw): number => path.events.find(({ id }) => id === sheds?.event)?.t ?? Number.POSITIVE_INFINITY;

/** How a shell moves, so many seconds after it left: pushed apart sideways, and left behind as the engine goes on pushing the craft. */
export const leaving = (s: number, side: 1 | -1): { y: number; z: number; turn: number } => ({ y: -4 * s * s, z: side * 1.8 * s, turn: side * 0.12 * s });

/** The cameras on a craft's hull at a time. One on a shell is gone with it. */
export const hullsAt = (path: FlightPath, draw: CraftDraw, t: number): readonly OnHull[] => draw.cameras.filter(({ camera }) => camera.slot !== "fairing" || t < shedAt(path, draw) + SHELLS);

/** The camera with this id, or else the craft's first, where it is at a time: with its shell, once that has left. */
export function hullAt(path: FlightPath, draw: CraftDraw, t: number, id: string | null): OnHull | undefined {
  const all = hullsAt(path, draw, t);
  const one = all.find(({ camera }) => camera.id === id) ?? all[0];
  const s = t - shedAt(path, draw);
  if (one?.camera.slot !== "fairing" || s <= 0) return one;
  const { y, z, turn } = leaving(s, 1);
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  const tip = ([a, b, c]: Vec3): Vec3 => [a, b * cos - c * sin, b * sin + c * cos];
  const at = (p: Vec3): Vec3 => {
    const [a, b, c] = tip(p);
    return [a, b + y, c + z];
  };
  return { ...one, from: at(one.from), to: at(one.to), up: tip(one.up) };
}
