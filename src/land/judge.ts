// What is said on the way down, and the score at the end: a hundred points from four things that can be measured. Pure.
import { type Fly, type Help, needed, STANDS, standsUp, wanted } from "./fly.ts";
import { type Landing, type Measure, wayTo } from "./landings.ts";
import { clearance, type Field, type Touch, tiltOf } from "./places.ts";

/** The reader's own left, right, away and near, as the camera looks: unit vectors, east and south. */
export interface Sides {
  right: readonly [number, number];
  away: readonly [number, number];
}

export type Side = "left" | "right" | "away" | "near";
export type Advice = { say: "fast" | "light" | "more" | "up" | "lean" | "flip" | "good"; metres?: undefined } | { say: `far-${Side}`; metres: number } | { say: `drift-${Side}`; metres?: undefined };

/** The bigger of the two ways something is off, in the reader's own directions. */
function sideOf({ right, away }: Sides, [east, south]: readonly [number, number]): Side {
  const [x, y] = [east * right[0] + south * right[1], east * away[0] + south * away[1]];
  if (Math.abs(x) >= Math.abs(y)) return x > 0 ? "right" : "left";
  return y > 0 ? "away" : "near";
}

/** How much sooner than the computer would the reader is told to stand a ship up: a part of the height. */
const SOONER = 1.18;

/** The one thing to say now, the most urgent first. `lands` is where it comes down at its present course. */
export function adviceAt(field: Field, fly: Fly, lands: readonly [number, number], sides: Sides, help: Help): Advice {
  const { landing } = field;
  const gap = clearance(field, fly);
  const [east, climb, south] = fly.velocity;
  const { flip } = landing;
  const falls = Boolean(fly.lie && !fly.flips);
  if (falls && !standsUp(help) && gap < flip!.at * SOONER) return { say: "flip" };
  if (climb > 0.5) return { say: "up" };
  if (!falls && !help.power && gap > 3) {
    if (fly.lie <= STANDS && needed(field, fly) > 1) return { say: "fast" };
    const want = wanted(field, fly);
    if ((want > landing.brakes.lights - 0.02 || fly.lie) && fly.power === 0) return { say: "light" };
    if (fly.power > 0 && wayTo(landing, want) > wayTo(landing, fly.power) + 0.17) return { say: "more" };
  }
  if (gap < 120 && !falls) {
    // a computer that takes the sideways speed off leans it for that
    if ((gap < 15 || !help.upright || !landing.brakes.steadies) && tiltOf(field, fly) > landing.limits.tilt * 0.8) return { say: "lean" };
    if (Math.hypot(east, south) > landing.limits.speed / 1.5) return { say: `drift-${sideOf(sides, [east, south])}` };
  }
  const metres = Math.hypot(...lands);
  return metres > landing.near ? { say: `far-${sideOf(sides, lands)}`, metres } : { say: "good" };
}

export const MEASURES = ["speed", "distance", "tilt", "left"] as const satisfies readonly Measure[];

export type Result = "landed" | "too-fast" | "tipped" | "edge" | "struck" | "missed";

export interface Score {
  result: Result;
  total: number;
  points: Readonly<Record<Measure, number>>;
  touch: Touch;
}

/** The score of a landing. A craft that is lost gets nothing for standing straight or for saving propellant, and nothing at all if it missed the place or struck the tower. */
export function scoreOf(touch: Touch, { limits, points: counts }: Landing): Score {
  const { on, speed, tilt } = touch;
  const result: Result = on === "sea" || on === "ground" ? "missed" : on === "struck" ? "struck" : speed > limits.speed ? "too-fast" : tilt > limits.tilt ? "tipped" : on === "edge" ? "edge" : "landed";
  const points = { speed: 0, distance: 0, tilt: 0, left: 0 };
  for (const key of MEASURES) {
    if (result === "missed" || result === "struck" || (result !== "landed" && (key === "tilt" || key === "left"))) continue;
    const { most, best, none } = counts[key];
    points[key] = Math.round(most * Math.min(1, Math.max(0, (touch[key] - none) / (best - none))));
  }
  return { result, points, touch, total: points.speed + points.distance + points.tilt + points.left };
}
