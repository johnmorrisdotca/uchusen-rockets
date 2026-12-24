// What is said on the way down, and the score at the end: a hundred points from four things that can be measured. Pure.
import { type Fly, type Help, needed, STANDS, standsUp, wanted } from "./fly.ts";
import { type Landing, type Measure, wayTo } from "./landings.ts";
import { blockAt, clearance, type Field, leftIn, standsAt, type Touch, tiltOf } from "./places.ts";

/** The reader's own left, right, away and near, as the camera looks: unit vectors, east and south. */
export interface Sides {
  right: readonly [number, number];
  away: readonly [number, number];
}

export type Side = "left" | "right" | "away" | "near";
export type Advice = { say: "fast" | "light" | "more" | "up" | "lean" | "flip" | "good" | "low" | "out" | "rough"; metres?: undefined } | { say: `far-${Side}`; metres: number } | { say: `drift-${Side}`; metres?: undefined };

/** The bigger of the two ways something is off, in the reader's own directions. */
export function sideOf({ right, away }: Sides, [east, south]: readonly [number, number]): Side {
  const [x, y] = [east * right[0] + south * right[1], east * away[0] + south * away[1]];
  if (Math.abs(x) >= Math.abs(y)) return x > 0 ? "right" : "left";
  return y > 0 ? "away" : "near";
}

/** How much sooner than the computer would the reader is told to stand a ship up: a part of the height. */
const SOONER = 1.18;

/** The propellant left is called low below so many times what the computer would still burn. A good landing never comes near it. */
export const SPARE = 1.2;

/** Whether open ground at a place is no ground to stand on: a block too high for the legs, or a slope near the most they can take. */
export const roughAt = (field: Field, [east, south]: readonly [number, number]): boolean => field.landing.stands.kind === "ground" && (Boolean(blockAt(field, east, south)) || standsAt(field, east, south).tilt > field.landing.limits.tilt * 0.75);
/** The most sideways that a craft can come down with at this speed downwards, metres a second. */
export const sideMost = ({ limits: { speed, side } }: Pick<Landing, "limits">, down: number): number => (side === undefined ? speed : Math.min(side, Math.max(0, (speed - down) * 4) / 3));

/** The one thing to say now, the most urgent first. `lands` is where it comes down at its present course, and `enough` the propellant left as a part of what the way down still needs. */
export function adviceAt(field: Field, fly: Fly, lands: readonly [number, number], sides: Sides, help: Help, enough = Number.POSITIVE_INFINITY): Advice {
  const { landing } = field;
  const gap = clearance(field, fly);
  const [east, climb, south] = fly.velocity;
  const { flip, limits, stands } = landing;
  const open = stands.kind === "ground";
  const falls = Boolean(fly.lie && !fly.flips);
  if (leftIn(landing, fly) <= 0) return { say: "out" };
  if (falls && !standsUp(help) && gap < flip!.at * SOONER) return { say: "flip" };
  if (climb > 0.5) return { say: "up" };
  const want = wanted(field, fly);
  const brakes = !falls && !help.power && gap > 3;
  if (brakes && fly.lie <= STANDS && needed(field, fly) > 1) return { say: "fast" };
  if (brakes && (want > landing.brakes.lights - 0.02 || fly.lie) && fly.power === 0) return { say: "light" };
  if (enough < SPARE && gap > 3) return { say: "low" };
  if (brakes && fly.power > 0 && wayTo(landing, want) > wayTo(landing, fly.power) + 0.17) return { say: "more" };
  if (open && gap < 70 && roughAt(field, lands)) return { say: "rough" };
  // over open ground it leans and slides for most of the way: only the end of that is wrong
  if (gap < (open ? 20 : 120) && !falls) {
    // a computer that takes the sideways speed off leans it for that
    if ((gap < (open ? 5 : 15) || !help.upright || !landing.brakes.steadies) && tiltOf(field, fly) > limits.tilt * 0.8) return { say: "lean" };
    if (Math.hypot(east, south) > (limits.side ?? limits.speed) / 1.5) return { say: `drift-${sideOf(sides, [east, south])}` };
  }
  const metres = Math.hypot(...lands);
  return metres > landing.near ? { say: `far-${sideOf(sides, lands)}`, metres } : { say: "good" };
}

export const MEASURES = ["speed", "distance", "tilt", "left"] as const satisfies readonly Measure[];

/** What happens to a craft that is lost. */
export type Loss = "too-fast" | "slid" | "tipped" | "edge" | "struck" | "missed";
/** A craft that ran out of propellant and was lost is told as that, whatever it met. */
export type Result = "landed" | "dry" | Loss;

export interface Score {
  result: Result;
  /** How it was lost, or null. */
  loss: Loss | null;
  total: number;
  points: Readonly<Record<Measure, number>>;
  touch: Touch;
}

/** Whether something counts in the score: for a craft that is lost not how straight it stood or what propellant it saved, and nothing at all if it missed the place or struck the tower. */
export const countsFor = (key: (typeof MEASURES)[number], loss: Loss | null): boolean => !loss || (loss !== "missed" && loss !== "struck" && key !== "tilt" && key !== "left");

/** The score of a landing. */
export function scoreOf(touch: Touch, landing: Landing): Score {
  const { limits, points: counts } = landing;
  const { on, speed, down, side, tilt, left } = touch;
  const fast = limits.side === undefined ? speed : down;
  const loss = on === "sea" || on === "ground" ? "missed" : on === "struck" ? "struck" : fast > limits.speed ? "too-fast" : side > sideMost(landing, down) ? "slid" : tilt > limits.tilt ? "tipped" : on === "edge" ? "edge" : null;
  const points = { speed: 0, distance: 0, tilt: 0, left: 0 };
  for (const key of MEASURES) {
    if (!countsFor(key, loss)) continue;
    const { most, best, none } = counts[key];
    points[key] = Math.round(most * Math.min(1, Math.max(0, (touch[key] - none) / (best - none))));
  }
  return { result: loss && left <= 0 ? "dry" : (loss ?? "landed"), loss, points, touch, total: points.speed + points.distance + points.tilt + points.left };
}
