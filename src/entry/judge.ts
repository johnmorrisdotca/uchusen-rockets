// What is said on the way back, when the clock has to be slow, and why a stage was lost. Pure.
import type { Pair } from "../land/places.ts";
import { type End, type Fly, type Help, heightOf, leftIn, timeOf, type Way } from "./fly.ts";

export type Side = "left" | "right" | "long" | "short";
export type Advice = { say: "turn" | "turns" | "wait" | "ready" | "light" | "burn" | "stop" | "dry" | "hot" | "push" | "bend" | "good"; metres?: undefined } | { say: `far-${Side}`; metres: number };

/** So near to its end, the air comes before everything else. */
const NEAR = 0.85;
/** Seconds before a thing to do that the clock comes back to 1x. */
const SOON = 8;
/** Metres off the mark before it is worth saying. */
const OFF_MARK = 250;
/** Radians from engines first at which the burn can begin. */
const TURNED = 0.3;

const fallsAt = ({ position, velocity }: Fly): number => -(position[0] * velocity[0] + position[1] * velocity[1] + position[2] * velocity[2]) / Math.hypot(...position);
/** Seconds until it comes down to a height, or null while it climbs or is under it. */
const secondsTo = (fly: Fly, height: number): number | null => {
  const [falls, over] = [fallsAt(fly), heightOf(fly) - height];
  return falls > 0 && over > 0 ? over / falls : null;
};

/** The bigger of the two ways that it comes down beside its place. */
export const sideOf = ([right, along]: Pair): Side => (Math.abs(right) > Math.abs(along) ? (right > 0 ? "right" : "left") : along > 0 ? "long" : "short");

/** The one thing to say now, the most urgent first. `miss` is how far it comes down beside its place at its present course: to the right of its way, and further along it. */
export function adviceAt(way: Way, fly: Fly, miss: Pair): Advice {
  const { stage } = way;
  if (!fly.turns) return { say: "turn" };
  if (fly.round > TURNED) return { say: "turns" };
  if (fly.power > 0) return { say: miss[1] > 0 ? "burn" : "stop" };
  if (leftIn(way, fly) <= 0) return { say: "dry" };
  if (fly.burned === 0) {
    const soon = secondsTo(fly, stage.below);
    if (soon !== null || fallsAt(fly) < 0) return { say: soon !== null && soon < SOON ? "ready" : "wait" };
    return { say: "light" };
  }
  if (fly.strain > NEAR) return { say: fly.heat / stage.limits.heat >= fly.strain ? "hot" : fly.push / stage.limits.push >= fly.strain ? "push" : "bend" };
  const metres = Math.hypot(...miss);
  return metres > OFF_MARK ? { say: `far-${sideOf(miss)}`, metres } : { say: "good" };
}

/** Whether the reader has something to do now or very soon: the turn, the burn from before it begins until it has ended, and the start of the landing. */
export function busyAt(way: Way, fly: Fly): boolean {
  if (fly.end) return false;
  if (!fly.turns) return timeOf(way, fly) - way.parted < 2 * SOON || heightOf(fly) < way.stage.below + 20_000;
  if (fly.power > 0) return true;
  const soon = secondsTo(fly, fly.burned === 0 ? way.stage.below : way.ends);
  return soon === null ? fly.burned === 0 && fallsAt(fly) > 0 : soon < SOON;
}

/** Why it was lost, and so what to try. */
export type Reason = "unturned" | "unburned" | "short-burn" | "leaned" | "steep";

export function reasonOf(way: Way, fly: Fly, end: End | null = fly.end): Reason | null {
  if (!end || end === "landing") return null;
  if (fly.round > TURNED) return "unturned";
  if (end === "bent") return "leaned";
  if (fly.burned === 0) return "unburned";
  return leftIn(way, fly) > 0 || fly.burned < (way.stage.burn[1] - way.stage.burn[0]) * 0.8 ? "short-burn" : "steep";
}

/** The computer turns the stage round, or burns, only where it has that. */
export const turnsItself = (help: Help): boolean => help.upright && help.power;
