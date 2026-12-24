// What is said on the way up, what went wrong, and the score of an orbit: a hundred points from four things that can be measured. Pure.

import { massFlow } from "../physics/rocket.ts";
import { dot } from "../physics/vector.ts";
import { countOf, type End, type Fly, type Help, heightOf, type Launch, type Loss, leftNow, orbitOf, secondsOf, stageAt, stageOf, type Wish, waysAt } from "./fly.ts";
import { roundAt, secondsToGo } from "./guide.ts";
import { liftOf, NEEDS, speedsOf, WILD } from "./plan.ts";

export type Advice = "power" | "over" | "back" | "bend" | "less" | "drop" | "coast" | "off" | "nearly" | "up" | "lean" | "first" | "second" | "dry" | "falls" | "engine";

/** Seconds from the start in which it first leans over. */
const LEANS = [9, 20] as const;
/** Radians off the mark before it is worth saying. */
const OFF_MARK = 0.09;
/** So near to breaking, the air comes before everything else. */
const NEAR = 0.75;

/** Seconds for which it is said that an engine has stopped. */
const TOLD = 9;
const stopping = ({ stops }: Launch, fly: Fly): boolean => Boolean(stops && fly.stage === 1 && secondsOf(fly) >= stops.at && secondsOf(fly) < stops.at + TOLD);

/** The one thing to say now, the most urgent first. */
export function adviceAt(launch: Launch, fly: Fly, wish: Wish): Advice {
  const { rocket } = launch;
  if (fly.held) return "power";
  if (fly.strain > NEAR) return fly.push / rocket.limits.push < fly.strain ? "bend" : "less";
  const last = countOf(rocket);
  if (fly.stage < last && leftNow(fly) <= 0) return "drop";
  if (stopping(launch, fly)) return "engine";
  const { low, high } = orbitOf(fly);
  if (low >= rocket.orbit.least) return "off";
  if (leftNow(fly) <= 0) return "dry";
  if (fly.stage > 1 && fly.power === 0) return secondsOf(fly) - fly.parted! < rocket.coasts.value! ? "coast" : "power";
  const { up } = waysAt(launch, fly.position);
  if (fly.stage === last && dot(fly.velocity, up) < -40 && heightOf(fly) < rocket.orbit.least) return "falls";
  const t = secondsOf(fly);
  if (t < LEANS[0]) return "up";
  if (wish.tilt - fly.tilt > OFF_MARK) return "over";
  if (fly.tilt - wish.tilt > OFF_MARK) return "back";
  if (low > -1_500_000 && high > rocket.orbit.least) return "nearly";
  return t < LEANS[1] ? "lean" : fly.stage < last ? "first" : "second";
}

/** Seconds before a thing to do that the clock comes back to 1x. */
const SOON = 8;

/** Whether the reader has something to do now or very soon: the first lean, the empty stage, or the engine that must stop in orbit. An engine that fails is one too. */
export function busyAt(launch: Launch, fly: Fly): boolean {
  const t = secondsOf(fly);
  if (fly.end) return false;
  if (t > LEANS[0] && t < LEANS[1]) return true;
  const { engine } = stageOf(launch, fly);
  if (stopping(launch, fly)) return true;
  if (fly.stage < countOf(launch.rocket) && leftNow(fly) < SOON * massFlow(engine)) return true;
  if (fly.stage === 1) return false;
  if (t - fly.parted! < launch.rocket.coasts.value! + 2) return true;
  return fly.power > 0 && fly.stage === countOf(launch.rocket) && (orbitOf(fly).low >= launch.rocket.orbit.least || secondsToGo(launch, fly) < SOON);
}

export type Measure = "round" | "left" | "strain" | "low";
export const MEASURES: readonly Measure[] = ["low", "round", "left", "strain"];

/** What each thing counts, where it has all of its points and where it has none left: metres, metres, kilograms, and parts of what breaks the rocket. This package's own choice. */
export const POINTS: Readonly<Record<Measure, { most: number; best: number; none: number }>> = {
  low: { most: 30, best: 180_000, none: 120_000 },
  round: { most: 30, best: 40_000, none: 1_500_000 },
  left: { most: 25, best: 6_000, none: 0 },
  strain: { most: 15, best: 0.62, none: 1 },
};

/** Of a rocket from parts, the part of its last stage's propellant that counts as much as the 6,000 kg of the Falcon 9. */
const SPARED = 0.065;

export interface Score {
  end: End;
  total: number;
  points: Readonly<Record<Measure, number>>;
  values: Readonly<Record<Measure, number>>;
  /** The part of the speed of an orbit that it reached. */
  reached: number;
}

export function scoreOf(launch: Launch, fly: Fly): Score {
  const { low, high } = orbitOf(fly);
  const { rocket } = launch;
  const last = countOf(rocket);
  const values = { low, round: high - low, left: fly.left[last - 1]!, strain: fly.worst.strain };
  const points = Object.fromEntries(MEASURES.map((key) => {
    const { most, none } = POINTS[key];
    const best = key === "left" && rocket.own ? SPARED * stageAt(rocket, last).propellant.value! : POINTS[key].best;
    // the highest point is good to a power of ten more than to a kilometre: its root counts
    const [at, b, n] = key === "round" ? [values.round, best, none].map(Math.sqrt) as [number, number, number] : [values[key], best, none];
    const part = Number.isFinite(at) ? Math.min(1, Math.max(0, (at - n) / (b - n))) : 0;
    return [key, fly.end === "orbit" ? Math.round(most * part) : 0];
  })) as Record<Measure, number>;
  const { along } = waysAt(launch, fly.position);
  return { end: fly.end!, total: MEASURES.reduce((sum, key) => sum + points[key], 0), points, values, reached: Math.min(1, Math.max(0, dot(fly.velocity, along) / roundAt(heightOf(fly)))) };
}

/** Why it was lost, and so what to try. */
export type Reason = "bent" | "pushed" | "steep" | "flat" | "kept" | "short" | "slow" | "stopped" | "weak" | "heavy" | "wild" | "small" | "feeble";

/** Seconds that the first stage burns at full power, and some more. */
const BRISK = 175;

export function reasonOf(launch: Launch, fly: Fly, help: Help): Reason {
  const loss = fly.end as Loss;
  if (launch.rocket.own) return ownReason(launch, fly, help, loss);
  if (loss === "broke") return fly.worst.bent ? "bent" : "pushed";
  if (fly.stage === 1) return fly.left[0] <= 0 ? "kept" : loss === "fell" ? "weak" : "stopped";
  if (loss === "back" && fly.left[1] > 500) return "stopped";
  if (fly.left[0] > 20_000) return "short";
  if (fly.top > 2 * launch.rocket.orbit.aims) return "steep";
  if (!help.power && fly.parted! > BRISK) return "slow";
  return fly.top < launch.rocket.orbit.least ? "flat" : "steep";
}

/** Less speed than this in all its stages never made an orbit here, metres a second. */
const NEVER = NEEDS - 500;
/** A stage that pushes with less than this part of its weight as it lights cannot hold itself up. */
const FEEBLE = 0.5;

/** A rocket from parts can be lost by how it is built, and then no hand saves it: that is said first. */
function ownReason({ rocket }: Launch, fly: Fly, help: Help, loss: Loss): Reason {
  if (loss === "heavy") return "heavy";
  // one that has come down into the air again was lost before the air broke it
  if (loss === "broke" && heightOf(fly) > fly.top - 5_000) return fly.worst.bent ? "bent" : rocket.first.least.value === 1 && liftOf(rocket) > WILD ? "wild" : "pushed";
  const last = countOf(rocket);
  const speeds = speedsOf(rocket);
  const top = stageAt(rocket, last);
  const feeble = top.engine.thrust < FEEBLE * 9.8 * (top.empty.value! + top.propellant.value! + rocket.payload.value!);
  if (speeds.reduce((sum, one) => sum + one, 0) < NEVER) return "small";
  if (help.tilt && help.power && fly.power > 0 === leftNow(fly) > 0) return feeble ? "feeble" : "small";
  if (fly.stage < last) return leftNow(fly) <= 0 ? "kept" : loss === "fell" ? "weak" : "stopped";
  if (loss === "back" && fly.power === 0 && leftNow(fly) > 0) return "stopped";
  if (fly.left.some((left, k) => k < last - 1 && left > 0.08 * stageAt(rocket, k + 1).propellant.value!)) return "short";
  return fly.top > 2 * rocket.orbit.aims ? "steep" : fly.top < rocket.orbit.least ? "flat" : "steep";
}
