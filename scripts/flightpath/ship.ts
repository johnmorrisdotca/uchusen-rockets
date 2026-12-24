// The ship from its engines' cutoff on: coasting, the burns that raise and lower its orbit, the entry belly first, and the flip and landing burn. For the flight path scripts only.
// The entry's attitude, steering by banking the lift, and the order flip, burn, touch down follow William Jacobs's Starship-Simulator (src/sim/shipReentry.ts and src/sim/shipReturn.ts), MIT licence, Copyright (c) 2026 William Jacobs (LICENSES/Starship-Simulator-MIT.txt).
import type { State } from "../../src/physics/propagate.ts";
import { add, dot, scale, type Vec3 } from "../../src/physics/vector.ts";
import { coast } from "../../src/flightpath/coast.ts";
import { EQUATOR_M, RAD, SPIN } from "../../src/flightpath/earth.ts";
import { missesOf, orbitOf, type Reading } from "./ascent.ts";
import { missBy } from "./booster.ts";
import { bellyFirst, between, type Control, fly, hereAt, pointing, unit } from "./sim.ts";
import { bends, curve, ease, type Knob, lines, solve, type Values } from "./solve.ts";

export interface PushFacts {
  key: string;
  start: number;
  end: number;
  /** Change of speed along the way it moves (negative against it), m/s: a start for the fit, and how far off it may be. */
  change: number;
  spread: number;
}

export interface DescentFacts {
  /** The state after the ascent. */
  start: State;
  pushes: readonly PushFacts[];
  /** Where the air is first let in (above it only gravity counts), and where the entry controls start. */
  air: number;
  entry: number;
  landing?: { flip: number; burn: number; end: number };
  /** Which way the nose points when it flips, radians from north by east: the heat shield faces that way once it stands. Left out, it falls as it came. */
  facing?: number;
  /** Ends here instead: lost on the way down. */
  lost?: number;
  /** It had lost its attitude control: it comes in broadside to the air, with no lift, and only its drag is fitted. */
  adrift?: boolean;
  /** `within` is how closely the place is known, kilometres: left out, the ship comes down exactly there. */
  goal: { latitude?: number; longitude?: number; height: number; within?: number };
  /** The path round the Earth after a burn, where it is known: kilometres above the equator's radius. */
  after?: readonly { push: string; apogee: number; perigee: number; within: number }[];
  readings: readonly Reading[];
  loose?: { kmh: number; km: number };
  from?: Values;
  bank?: readonly number[];
  /** Where the entry was read off all the way: more points for its controls, as parts of the way down. */
  down?: readonly number[];
  bankSpread?: number;
  /** Points on the way it should pass: seconds, km, and how closely. */
  heights?: readonly { t: number; km: number; within: number }[];
  log?: string;
}

const DOWN = [0, 0.18, 0.34, 0.48, 0.6, 0.7, 0.8, 0.88, 0.95, 1];
/** Degrees between the nose and the airflow to start from. */
const attackAt = lines([0.8, 0.88, 0.95, 1], [65, 68, 76, 84]);
/** Seconds before its flip that the ship lies flat and falls, steering by where its nose points. */
const FLAT = 110;
const LYING = [0.3, 0.65, 1];
const BURN = [0, 0.15, 0.35, 0.55, 0.75, 0.9, 1];

export const descentKnobs = (facts: DescentFacts): Knob[] => {
  const from = facts.from ?? {};
  return [
    ...facts.pushes.map((push) => ({ key: push.key, start: from[push.key] ?? push.change, spread: push.spread })),
    { key: "flat", start: from.flat ?? 3.4, spread: 0.5 },
    { key: "slow", start: from.slow ?? 1.8, spread: 0.12 },
    ...(facts.down ? [{ key: "sonic", start: from.sonic ?? 2.6, spread: 0.5 }] : []),
    ...(facts.down ?? DOWN).map((at) => ({ key: `attack${at}`, start: facts.adrift ? 90 : (from[`attack${at}`] ?? attackAt(at)), spread: at > 0.9 ? 4 : 6 })),
    ...(facts.down ?? DOWN).map((at, i) => ({ key: `bank${at}`, start: facts.adrift ? 0 : (from[`bank${at}`] ?? facts.bank?.[i] ?? 0), spread: facts.bankSpread ?? 25 })),
    ...(facts.landing
      ? [
          ...LYING.flatMap((at) => [
            { key: `veer${at}`, start: from[`veer${at}`] ?? 0, spread: 20 },
            { key: `raise${at}`, start: from[`raise${at}`] ?? 0, spread: 5 },
          ]),
          ...BURN.slice(1).map((at, i) => ({ key: `push${at}`, start: from[`push${at}`] ?? [8, 14, 18, 18, 16, 12][i]!, spread: 5 })),
          ...BURN.slice(1, -1).flatMap((at) => [
            { key: `tipEast${at}`, start: from[`tipEast${at}`] ?? 0, spread: 0.1 },
            { key: `tipNorth${at}`, start: from[`tipNorth${at}`] ?? 0, spread: 0.1 },
          ]),
        ]
      : []),
  ];
};

export function descentControl(facts: DescentFacts, v: Values): Control {
  const land = facts.landing;
  const last = land ? land.flip - FLAT : facts.lost!;
  const down = facts.down ?? DOWN;
  const at = down.map((s) => facts.entry + s * (last - facts.entry));
  const attack = curve(at, down.map((s) => v[`attack${s}`]!));
  const bank = curve(at, down.map((s) => v[`bank${s}`]!));
  const falling = (here: Parameters<Control["nose"]>[0]): Vec3 => bellyFirst(here, attack(here.t) * RAD, bank(here.t) * RAD);
  const flatness = v.sonic === undefined ? lines([0, 0.7, 1.3, 4], [v.slow! * 1e-3, v.slow! * 1e-3, ((v.slow! + v.flat!) / 2) * 1e-3, v.flat! * 1e-3]) : lines([0, 0.7, 1, 1.4, 4], [v.slow! * 1e-3, v.slow! * 1e-3, v.sonic * 1e-3, v.sonic * 1e-3, v.flat! * 1e-3]);
  const burnAt = land ? BURN.map((s) => land.burn + s * (land.end - land.burn)) : [];
  const push = land ? curve(burnAt, [v[`push${BURN[1]}`]!, ...BURN.slice(1).map((s) => v[`push${s}`]!)]) : () => 0;
  const tip = (key: string) => (land ? curve(burnAt, [0, ...BURN.slice(1, -1).map((s) => v[`${key}${s}`]!), 0]) : () => 0);
  const [east, north] = [tip("tipEast"), tip("tipNorth")];
  const lyingAt = [last, ...LYING.map((s) => last + s * FLAT)];
  const veer = curve(lyingAt, [0, ...LYING.map((s) => (s === 1 && facts.facing !== undefined ? 0 : (v[`veer${s}`] ?? 0)))]);
  const raised = curve(lyingAt, [0, ...LYING.map((s) => v[`raise${s}`] ?? 0)]);
  const flat = (here: Parameters<Control["nose"]>[0]): Vec3 => {
    if (lying?.key !== v) throw new Error("the ship has not come to its fall yet");
    const s = ease(here.t, last, last + 0.3 * FLAT);
    const round = facts.facing === undefined ? 0 : facts.facing - lying.heading;
    const turned = (round - 2 * Math.PI * Math.round(round / (2 * Math.PI))) * ease(here.t, last + 0.15 * FLAT, last + 0.95 * FLAT);
    return pointing(here, lying.heading + turned + veer(here.t) * RAD, lying.elevation * (1 - s) + raised(here.t) * RAD);
  };
  return {
    nose: (here) => {
      if (!land || here.t <= last + 1e-6) return falling(here);
      if (here.t <= land.flip) return flat(here);
      const up = unit(add(here.up, add(scale(here.east, east(here.t)), scale(here.north, north(here.t)))));
      return between(flat(here), up, ease(here.t, land.flip, land.flip + Math.min(7, 0.45 * (land.end - land.flip))));
    },
    thrust: (t) => (land && t >= land.burn ? push(t) * ease(t, land.burn, land.burn + 1.5) : 0),
    body: (here) => ({ axial: 1e-4, side: 0, flat: flatness(here.mach) }),
  };
}

/** How the ship lies when it begins to fall flat: a compass heading and an angle above the horizon. */
let lying: { key: Values; heading: number; elevation: number } | undefined;

/** Along the way it moves, against the still stars, as an orbit burn is flown. */
const along = (push: PushFacts, size: number): Control => ({
  nose: (here) => {
    const sign = size < 0 ? -1 : 1;
    return unit(scale(add(here.velocity, spinAt(here)), sign));
  },
  thrust: (t) => (t >= push.start && t <= push.end ? Math.abs(size) / (push.end - push.start) : 0),
  body: () => ({ axial: 0, side: 0, flat: 0 }),
});
const spinAt = (here: Parameters<Control["nose"]>[0]): Vec3 => scale(here.east, SPIN * (EQUATOR_M + here.height) * Math.cos(here.latitude));

export type Leg = { kind: "coast"; from: State; until: number } | { kind: "flown"; name: string; control: Control; states: State[] };

export function flyDescent(facts: DescentFacts, v: Values, longest: number, legs?: Leg[], stop?: "flat" | "flip"): State {
  let state = facts.start;
  const coastTo = (until: number) => {
    if (until <= state.t) return;
    legs?.push({ kind: "coast", from: state, until });
    state = coast(state, until);
  };
  const flown = (name: string, until: number, step: number, control: Control) => {
    if (until <= state.t) return;
    const states = [state];
    state = fly(state, until, step, control, legs && ((one) => states.push(one)));
    legs?.push({ kind: "flown", name, control, states });
  };
  for (const push of facts.pushes) {
    coastTo(push.start);
    flown(push.key, push.end, Math.min(longest, 1), along(push, v[push.key]!));
  }
  coastTo(facts.air);
  const control = descentControl(facts, v);
  const land = facts.landing;
  flown("entry", land ? land.flip - FLAT : facts.lost!, longest, control);
  if (land) {
    const here = hereAt(state);
    const nose = control.nose(here);
    lying = { key: v, heading: Math.atan2(dot(nose, here.east), dot(nose, here.north)), elevation: Math.asin(dot(nose, here.up)) };
    if (stop === "flat") return state;
    flown("fall", land.flip, Math.min(1, longest), control);
    if (stop === "flip") return state;
    flown("landing", land.end, Math.min(0.5, longest), control);
  }
  return state;
}

export function fitDescent(facts: DescentFacts, extra?: (legs: readonly Leg[]) => number[]): Values {
  const knobs = descentKnobs(facts);
  const loose = facts.loose ?? { kmh: 120, km: 0.6 };
  let held: Values = Object.fromEntries(knobs.map((knob) => [knob.key, knob.start]));
  const down = facts.down ?? DOWN;
  const landing = (key: string) => key.startsWith("push") || key.startsWith("tip");
  const located = facts.goal.latitude !== undefined;
  const round = (name: string, pick: (key: string) => boolean, whole: boolean, tight: number, rounds: number) => {
    let parts = "";
    const land = facts.landing;
    const { values } = solve(
      knobs.filter((knob) => pick(knob.key)).map((knob) => ({ ...knob, start: held[knob.key]! })),
      (some) => {
        const v = { ...held, ...some };
        const legs: Leg[] = [];
        const state = flyDescent(facts, v, 2, legs, whole ? undefined : "flip");
        const states = legs.flatMap((leg) => (leg.kind === "flown" ? leg.states : coastStates(leg)));
        const read = missesOf(facts.readings, states, loose, 0);
        const here = hereAt(state);
        const { place, speed } = missBy(state, facts.goal);
        const end: number[] = [];
        if (whole && land) {
          end.push(place[2] / (2 * tight), speed[0] / tight, speed[1] / tight, speed[2] / tight);
          const loosely = facts.goal.within ? facts.goal.within * 1000 : 2 * tight;
          if (located) end.push(place[0] / loosely, place[1] / loosely);
        } else if (land) {
          end.push((here.height - facts.goal.height - 85 * (land.burn + 2 - land.flip) - 5 * (land.end - land.burn)* 6) / 60);
          const loosely = facts.goal.within ? facts.goal.within * 1000 : 100;
          if (located) end.push(place[0] / loosely, place[1] / loosely);
        }
        // with no place known it banks one way as much as the other, and so comes down under its path
        if (!located) end.push(down.slice(1).reduce((sum, s, i) => sum + (s - down[i]!) * Math.sin(v[`bank${s}`]! * RAD), 0) / 0.02);
        else if (!land) end.push(place[0] / 1000 / (facts.goal.within ?? 20), place[1] / 1000 / (facts.goal.within ?? 20));
        const bend = [
          ...bends(down, down.map((s) => v[`attack${s}`]!), 250),
          ...bends(down, down.map((s) => v[`bank${s}`]!), 1200),
          ...(land ? bends([0, ...LYING], [0, ...LYING.map((s) => v[`veer${s}`]!)], 300) : []),
          ...(whole && land ? bends(BURN, [v[`push${BURN[1]}`]!, ...BURN.slice(1).map((s) => v[`push${s}`]!)], 120) : []),
        ];
        const upright = whole && land ? BURN.slice(1, -1).flatMap((s) => [v[`tipEast${s}`]! / 0.08, v[`tipNorth${s}`]! / 0.08]) : [];
        // it falls flat: the nose never far above or below the way it lies
        const lies = land ? LYING.map((s) => Math.max(0, Math.abs(v[`raise${s}`]!) - 12) / 3) : [];
        const drags = facts.adrift ? [Math.max(0, 2 - v.flat!) / 0.1] : [];
        const least = whole && land ? BURN.slice(1).map((s) => Math.min(0, v[`push${s}`]! - 5) / 0.5) : [];
        const climb: number[] = [];
        for (const leg of legs)
          if (leg.kind === "flown" && leg.name !== "entry" && leg.name !== "fall" && leg.name !== "landing") continue;
          else if (leg.kind === "flown") for (let i = 0; i < leg.states.length; i += leg.name === "entry" ? 15 : 4) {
            const one = hereAt(leg.states[i]!);
            climb.push(Math.max(0, dot(one.velocity, one.up) - (leg.name === "landing" ? -0.2 : leg.name === "fall" ? -40 : 30)) / (leg.name === "landing" ? 0.3 : 10));
          }
        const passed = (facts.heights ?? []).map((point) => {
          const near = states.reduce((best, one) => (Math.abs(one.t - point.t) < Math.abs(best.t - point.t) ? one : best));
          return (hereAt(near).height / 1000 - point.km) / point.within;
        });
        const more = extra?.(legs) ?? [];
        for (const after of facts.after ?? []) {
          const burnt = legs.find((leg) => leg.kind === "flown" && leg.name === after.push);
          if (burnt?.kind !== "flown") continue;
          const got = orbitOf(burnt.states.at(-1)!);
          more.push((got.apogee - after.apogee) / after.within, (got.perigee - after.perigee) / after.within);
        }
        parts = Object.entries({ read, end, bend, upright, lies, drags, least, climb, passed, more })
          .map(([key, list]) => `${key} ${list.reduce((sum, one) => sum + one * one, 0).toFixed(2)}`)
          .join(", ");
        return [...read, ...end, ...bend, ...upright, ...lies, ...drags, ...least, ...climb, ...passed, ...more];
      },
      { log: facts.log && `${facts.log} ${name}`, pull: 0.5, rounds },
    );
    held = { ...held, ...values };
    if (facts.log) console.log(parts);
  };
  // a day in orbit makes the place it comes down very sensitive to the first burn, so that is looked for before the rest is let go
  const first = facts.pushes[0];
  if (first && located && !facts.after && facts.pushes.length > 1) {
    const far = (change: number) => {
      const { place } = missBy(flyDescent(facts, { ...held, [first.key]: change }, 4, undefined, facts.landing ? "flip" : undefined), facts.goal);
      return Math.hypot(place[0], place[1]);
    };
    let best = held[first.key]!;
    for (const step of [0.5, 0.1, 0.02]) {
      const from = best;
      const reach = step === 0.5 ? 4 * first.spread : 6 * step;
      for (let change = from - reach; change <= from + reach; change += step) if (far(change) < far(best)) best = change;
    }
    held[first.key] = best;
    if (facts.log) console.log(`${facts.log}: ${first.key} ${best.toFixed(2)} comes down ${(far(best) / 1000).toFixed(1)} km from the goal`);
  }
  round("entry", (key) => !landing(key) && !(facts.adrift && (key.startsWith("attack") || key.startsWith("bank"))), false, 1, 40);
  if (facts.landing) {
    round("landing", landing, true, 1, 40);
    round("all", () => true, true, 1, 40);
    round("all, closer", () => true, true, 0.25, 30);
    round("all, close", () => true, true, 0.05, 40);
  }
  return held;
}

export function coastStates(leg: Extract<Leg, { kind: "coast" }>): State[] {
  const states: State[] = [];
  coast(leg.from, leg.until, (one) => states.push(one));
  return states;
}
