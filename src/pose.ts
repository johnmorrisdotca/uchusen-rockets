// How a ship's moving parts stand, in words a page can use: flaps, grid fins, legs and the steering engines. Pure: no three.js and no DOM.

/** One angle for both flaps of a pair, or the one towards +X and then the one towards -X. */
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
  /** Degrees the steering engines lean their open ends towards +X, and towards +Z (the tiled side). */
  gimbal?: readonly [number, number];
  /** The same for one part alone, by its slot, such as `{ legs: 1, parts: { centre: { legs: 0 } } }`. It goes before what is said for all. */
  parts?: Readonly<Record<string, Omit<RocketPose, "parts">>>;
}
