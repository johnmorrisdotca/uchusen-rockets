// How a ship's moving parts stand, in words a page can use: flaps, grid fins and legs. Pure: no three.js and no DOM.
import type { Move } from "./model/pieces.ts";

/**
 * One angle for both flaps of a pair, or the one towards +X and then the one towards -X.
 *
 * @example
 * ```ts
 * import type { FlapAngle } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const rolling: FlapAngle = [10, 40];
 * console.log(rolling);
 * ```
 */
export type FlapAngle = number | readonly [number, number];

/**
 * How a ship's moving parts stand. What is left out stays as the ship is drawn, or as its flight has it, and a part the ship does not have is passed over. Angles past what a part can reach stop there (`POSE_LIMITS`).
 *
 * @example
 * ```ts
 * import type { RocketPose } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const bellyFirst: RocketPose = { flaps: { fore: 30, aft: [20, 25] } };
 * const landing: RocketPose = { legs: 1, finsOut: 1, fins: 8 };
 * console.log(bellyFirst, landing);
 * ```
 */
export interface RocketPose {
  /** Degrees each flap is folded back towards the steel side: 0 stands straight out. */
  flaps?: { fore?: FlapAngle; aft?: FlapAngle };
  /** Degrees the grid fins are turned on their own shafts: one angle for all, or one for each in the order of the part's `grid-fins` groups. */
  fins?: number | readonly number[];
  /** How far fins that fold are out: 0 lies along the hull, 1 stands out. Super Heavy's do not fold. */
  finsOut?: number;
  /** How far the legs are out: 0 is folded along the hull, 1 is down and ready to stand on. */
  legs?: number;
  /** The same for one part alone, by its slot, such as `{ legs: 1, parts: { centre: { legs: 0 } } }`. It goes before what is said for all. */
  parts?: Readonly<Record<string, Omit<RocketPose, "parts">>>;
}

/**
 * The furthest a pose turns a part, in degrees. No page read here gives these. A flap's is measured on a photograph of a Starship prototype seen from its steel side, all four flaps strapped back;
 * a fin's is a picture, wide enough for what a landing's film shows.
 *
 * @example
 * ```ts
 * import { POSE_LIMITS } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(POSE_LIMITS.flaps, POSE_LIMITS.fins);
 * ```
 */
export const POSE_LIMITS = { flaps: 60, fins: 45 } as const;

const part01 = (value: number): number => Math.min(1, Math.max(0, value));

/** Degrees for each moving group a pose names, by the group's id, as `moved` and the 3D view take them. `groups` are the part's own. Nothing for a group the pose leaves out. */
export function anglesOf(pose: RocketPose | null, slot: string, groups: readonly (Pick<Move, "name" | "range" | "shaft"> & { id: string })[]): Record<string, number> {
  const out: Record<string, number> = {};
  if (!pose) return out;
  const own = pose.parts?.[slot];
  const { fins, finsOut, legs } = { ...pose, ...own };
  const flaps = { ...pose.flaps, ...own?.flaps };
  const set = (id: string, angle: number | undefined) => {
    if (angle !== undefined && Number.isFinite(angle)) out[id] = angle;
  };
  for (const { id, name, range, shaft } of groups) {
    const n = Number(id.split("~")[1] ?? 0);
    const one = (value: number | readonly number[] | undefined) => (typeof value === "object" ? value[n] : value);
    if (name === "forward-flaps") set(id, one(flaps.fore));
    else if (name === "aft-flaps") set(id, one(flaps.aft));
    else if (name === "legs" && legs !== undefined && range) set(id, part01(legs) * range[1]);
    else if (name === "grid-fins") {
      const turn = one(fins);
      const held = turn === undefined ? undefined : Math.min(POSE_LIMITS.fins, Math.max(-POSE_LIMITS.fins, turn));
      if (shaft) {
        set(`${id}/turn`, held);
        if (finsOut !== undefined && range) set(id, (1 - part01(finsOut)) * range[1]);
      } else set(id, held);
    }
  }
  return out;
}
