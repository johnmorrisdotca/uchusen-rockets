// What is said on the way down, and the score at the end: a hundred points from four things that can be measured. Pure.
import { clearance, type Field, type Fly, needed, type Touch, tiltOf } from "./fly.ts";
import type { Measure } from "./landings.ts";

/** The reader's own left, right, away and near, as the camera looks: unit vectors, east and south. */
export interface Sides {
  right: readonly [number, number];
  away: readonly [number, number];
}

export type Side = "left" | "right" | "away" | "near";
export type Advice = { say: "fast" | "light" | "more" | "up" | "lean" | "good"; metres?: undefined } | { say: `far-${Side}`; metres: number } | { say: `drift-${Side}`; metres?: undefined };

/** The bigger of the two ways something is off, in the reader's own directions. */
function sideOf({ right, away }: Sides, [east, south]: readonly [number, number]): Side {
  const [x, y] = [east * right[0] + south * right[1], east * away[0] + south * away[1]];
  if (Math.abs(x) >= Math.abs(y)) return x > 0 ? "right" : "left";
  return y > 0 ? "away" : "near";
}

/** How far from the middle still counts as on course, metres. */
export const NEAR = 10;

/** The one thing to say now, the most urgent first. `lands` is where it comes down at its present course, and `alone` means that nobody helps with the power. */
export function adviceAt(field: Field, fly: Fly, lands: readonly [number, number], sides: Sides, alone: boolean): Advice {
  const gap = clearance(field, fly);
  const [east, climb, south] = fly.velocity;
  if (climb > 0.5) return { say: "up" };
  if (alone && gap > 3) {
    const want = needed(field, fly);
    if (want > 1) return { say: "fast" };
    if (want > 0.78 && fly.power === 0) return { say: "light" };
    if (want > fly.power + 0.12 && fly.power > 0) return { say: "more" };
  }
  if (gap < 120) {
    if (tiltOf(fly.lean) > 8) return { say: "lean" };
    if (Math.hypot(east, south) > 4) return { say: `drift-${sideOf(sides, [east, south])}` };
  }
  const metres = Math.hypot(...lands);
  return metres > NEAR ? { say: `far-${sideOf(sides, lands)}`, metres } : { say: "good" };
}

/** Faster than this when it meets the deck, metres a second, or leaning more than this, degrees, it is lost. No source gives the real limits: these are this package's own. */
export const LIMITS = { speed: 6, tilt: 10 } as const;

/** What counts, how much of the hundred it is, where it has them all and where it has none left. */
export const POINTS: Readonly<Record<Measure, { most: number; best: number; none: number }>> = {
  speed: { most: 40, best: 2, none: 10 },
  distance: { most: 25, best: 1, none: 26 },
  tilt: { most: 20, best: 0.5, none: LIMITS.tilt },
  left: { most: 15, best: 5_000, none: 0 },
};
export const MEASURES = ["speed", "distance", "tilt", "left"] as const satisfies readonly Measure[];

export type Result = "landed" | "too-fast" | "tipped" | "edge" | "missed";

export interface Score {
  result: Result;
  total: number;
  points: Readonly<Record<Measure, number>>;
  touch: Touch;
}

/** The score of a landing. A craft that is lost gets nothing for standing straight or for saving propellant, and nothing at all if it missed the deck. */
export function scoreOf(touch: Touch): Score {
  const result: Result = touch.on === "sea" ? "missed" : touch.speed > LIMITS.speed ? "too-fast" : touch.tilt > LIMITS.tilt ? "tipped" : touch.on === "edge" ? "edge" : "landed";
  const points = { speed: 0, distance: 0, tilt: 0, left: 0 };
  for (const key of MEASURES) {
    if (result === "missed" || (result !== "landed" && (key === "tilt" || key === "left"))) continue;
    const { most, best, none } = POINTS[key];
    points[key] = Math.round(most * Math.min(1, Math.max(0, (touch[key] - none) / (best - none))));
  }
  return { result, points, touch, total: points.speed + points.distance + points.tilt + points.left };
}

