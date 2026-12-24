// What decides a flight before it begins: how hard the engines push against the weight, how much speed each stage can add and how much an orbit needs, and the loads that make sense. Pure.
import { deltaV, massFlow, thrustAt } from "../physics/rocket.ts";
import { stagesOf } from "./fly.ts";
import type { LaunchRocket } from "./rockets.ts";

/** What a flight from this pad to 200 km has to add in all, metres a second: 7,800 for the orbit, less what the turning Earth gives, and the rest against the pull and the air. The computer's own flights with this package's rockets take from 8,800 to 10,000: more where the last stage is weak. */
export const NEEDS = 9_300;
/** With so much more it gets there whatever its stages are like. */
export const SPARE = 700;

/** What each stage can add to the speed in empty space, metres a second. The boosters beside it count with the first. */
export function speedsOf(rocket: LaunchRocket): number[] {
  const stages = stagesOf(rocket);
  const sides = rocket.sides ?? [];
  let above = rocket.payload.value!;
  const out: number[] = [];
  for (let k = stages.length - 1; k >= 0; k--) {
    // the fairing is let go early on the second stage's way
    if (!k) above += rocket.fairing.value!;
    const { empty, propellant, engine } = stages[k]!;
    const mass = above + empty.value! + propellant.value!;
    out.unshift(k || !sides.length ? deltaV(engine.exhaustSpeed, mass, mass - propellant.value!) : together(rocket, above));
    above = mass;
  }
  return out;
}

/** The first stage with boosters beside it, second by second: they burn at the same time, and leave when they are empty. */
function together({ first, sides = [] }: LaunchRocket, above: number): number {
  const all = [{ stage: first, count: 1, lights: first.lights ?? 0 }, ...sides].map((one) => ({ ...one, left: one.stage.propellant.value! }));
  let speed = 0;
  for (let t = 0; all.some(({ left }) => left > 0) && t < 3_000; t++) {
    const mass = all.reduce((sum, { stage, count, left }, i) => sum + (left > 0 || i === 0 ? count * (stage.empty.value! + left) : 0), above);
    let [force, burned] = [0, 0];
    for (const one of all) {
      if (t < one.lights || one.left <= 0) continue;
      const use = Math.min(one.left, massFlow(one.stage.engine));
      one.left -= use;
      burned += one.count * use;
      force += one.count * use * one.stage.engine.exhaustSpeed;
    }
    if (burned) speed += (force / burned) * Math.log(mass / (mass - burned));
  }
  return speed;
}

/** How many times its own weight the engines push with as it stands on the pad. */
export function liftOf(rocket: LaunchRocket): number {
  const at = 101_325;
  const sides = rocket.sides ?? [];
  const mass = stagesOf(rocket).reduce((sum, { empty, propellant }) => sum + empty.value! + propellant.value!, rocket.payload.value! + rocket.fairing.value!) + sides.reduce((sum, { stage, count }) => sum + count * (stage.empty.value! + stage.propellant.value!), 0);
  const force = (rocket.first.lights ? 0 : thrustAt(rocket.first.engine, at)) + sides.reduce((sum, { stage, count, lights }) => sum + (lights ? 0 : count * thrustAt(stage.engine, at)), 0);
  return force / (mass * 9.80665);
}

/** Loads that a reader can choose from, kilograms. */
const LOADS = [50, 100, 200, 500, 1_000, 2_000, 5_000, 10_000, 15_000, 20_000, 30_000, 50_000, 70_000, 100_000, 150_000, 200_000, 300_000, 500_000] as const;

/** The loads to offer: the most that leaves enough speed for an orbit, two lighter ones, and one that is far too heavy. */
export function loadsOf(rocket: LaunchRocket): { best: number | null; offered: readonly number[] } {
  const can = (load: number): boolean => {
    const one = { ...rocket, payload: { ...rocket.payload, value: rocket.payload.value! + load } };
    return liftOf(one) > 1.1 && speedsOf(one).reduce((a, b) => a + b, 0) > NEEDS + SPARE;
  };
  const k = LOADS.findLastIndex(can);
  return { best: LOADS[k] ?? null, offered: [k - 2, k - 1, k, k + 1, k + 3].flatMap((i) => LOADS[i] ?? []) };
}

/**
 * What decides a launch before it begins, worked out from the rocket's own figures.
 *
 * @example
 * ```ts no-run
 * import type { LaunchPlan, UchusenLaunch } from "@johnmorrisdotca/uchusen-rockets/launch";
 *
 * const plan: LaunchPlan | null = (document.querySelector("uchusen-launch") as UchusenLaunch).plan;
 * if (plan) console.log(plan.lift, plan.speeds, plan.needs, plan.warnings);
 * ```
 */
export interface LaunchPlan {
  /** The name of what was built from parts, or null for the package's own rocket. */
  label: string | null;
  /** How many times its own weight the engines push with on the pad. It leaves only over 1. */
  lift: number;
  /** The speed that each stage can add in empty space, metres a second, from the first. The boosters beside it count with the first. */
  speeds: readonly number[];
  /** What a flight to orbit takes in all, metres a second. */
  needs: number;
  /** What it carries over its own capsule, if it has one, and the loads that a page can offer for it, kilograms. */
  load: number;
  loads: readonly number[];
  /** All that is over the last stage, kilograms, but for the fairing. */
  carries: number;
  /** How many boosters stand beside it. */
  boosters: number;
  /** How the figures were worked out that nobody has published, in English. */
  estimates: readonly string[];
  /** Whether such a figure is behind what is said of the flight (`lift` and `speeds`), and behind what it carries. */
  about: { readonly flight: boolean; readonly load: boolean };
  /** Why it may fail: too heavy to leave, only just able to, with too little speed for an orbit, hardly enough, or too fast in the thick air with motors that cannot be turned down. */
  warnings: readonly ("heavy" | "barely" | "small" | "tight" | "wild")[];
}

/** How hard a first stage that always burns in full may push before the thick air is a danger to it, times its weight. */
export const WILD = 1.7;

/** `load` is the part of what it carries that the reader can choose. */
export function planOf(rocket: LaunchRocket, label: string | null = null, load = rocket.payload.value!): LaunchPlan {
  const [lift, speeds] = [liftOf(rocket), speedsOf(rocket)];
  const sum = speeds.reduce((a, b) => a + b, 0);
  const figures = [...stagesOf(rocket), ...(rocket.sides ?? []).map(({ stage }) => stage)].map(({ empty }) => empty).concat(rocket.fairing, rocket.payload);
  const warnings: LaunchPlan["warnings"] = [
    ...(lift <= 1 ? (["heavy"] as const) : lift < 1.15 ? (["barely"] as const) : []),
    ...(sum < NEEDS - 500 ? (["small"] as const) : sum < NEEDS ? (["tight"] as const) : []),
    ...(rocket.first.least.value === 1 && lift > WILD ? (["wild"] as const) : []),
  ];
  const own = rocket.payload.value! - load;
  const bare = { ...rocket, payload: { ...rocket.payload, value: own } };
  return {
    label,
    lift,
    speeds,
    needs: NEEDS,
    load,
    carries: rocket.payload.value!,
    loads: !rocket.own ? [load] : own > 0 ? [0, ...loadsOf(bare).offered.slice(1)] : loadsOf(bare).offered,
    boosters: (rocket.sides ?? []).reduce((all, { count }) => all + count, 0),
    about: { flight: figures.some(({ estimate }) => estimate), load: rocket.payload.estimate === true },
    estimates: [...new Set(figures.flatMap(({ estimate, derivation }) => (estimate ? [derivation ?? ""] : [])))],
    warnings,
  };
}
