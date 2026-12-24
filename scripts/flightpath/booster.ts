// The booster's way back: the turn, the boostback burn, the fall engines first, and the landing burn to the tower, the sea or a drone ship. For the flight path scripts only.
// The order of the phases, and steering by leaning the body into the airflow, follow William Jacobs's Starship-Simulator (src/sim/boosterReturn.ts), MIT licence, Copyright (c) 2026 William Jacobs (LICENSES/Starship-Simulator-MIT.txt). No code of it is used here.
import type { State } from "../../src/physics/propagate.ts";
import { add, dot, scale, sub, type Vec3 } from "../../src/physics/vector.ts";
import { RAD } from "../../src/flightpath/earth.ts";
import { craftAt } from "../../src/flightpath/state.ts";
import type { FlightPath } from "../../src/flightpath/types.ts";
import { missesOf, type Reading } from "./ascent.ts";
import { between, type Control, fly, type Here, hereAt, pointing, standing, unit } from "./sim.ts";
import { bends, curve, ease, type Knob, solve, type Values } from "./solve.ts";

export interface ReturnFacts {
  /** Where it starts: the stack at staging, and how its nose points. */
  start: State;
  heading: number;
  elevation: number;
  /** The boostback burn: most engines lit, most of them out again, and the last out. Left out when it makes none. */
  back?: { start: number; most: number; end: number; /** The part of its push that it keeps from the parting to the burn: left out, 0.12. */ idle?: number; /** Starts for its push at the first and the last, m/s^2. */ push?: readonly [number, number]; /** Starts for the way its nose points in the turn, degrees from level ahead. */ turn?: readonly number[] };
  /** A burn to slow down on the way into the air, engines first. */
  brake?: { start: number; end: number };
  /** The landing burn, when only the last engines are left, and the end. */
  landing: { start: number; few?: number; end: number; /** Speed when only the last are left, m/s, where the readings say it is not the usual. */ left?: number; /** Starts for the burn's push, m/s^2. */ burn?: readonly number[]; /** The least push its engines can give then. */ least?: number; /** It never stopped, and went into the water engines first and still fast: the most that the engines that lit can have pushed, m/s^2. */ hard?: number };
  /** Where it ends: degrees, and metres of the tracked point. Left out, only the height matters. */
  goal: { latitude?: number; longitude?: number; height: number; speed?: number; /** How closely the place is known, km: left out, it lands exactly there. */ within?: number };
  /** How high it climbed, km, where a source says so but not when. */
  top?: { km: number; within: number };
  /** Lost on the way: the rest is only flown for the fit. `falls` is where what was left of it came down, degrees, and how closely that is known, km. */
  lost?: { t: number; falls?: { latitude: number; longitude: number; within: number } };
  readings: readonly Reading[];
  /** An earlier path that it keeps to once its burn back is over. */
  held?: FlightPath;
  loose?: { kmh: number; km: number };
  from?: Values;
  pull?: number;
  mass: number;
  /** Area of its end, square metres, and of its side. */
  base: number;
  flank: number;
  log?: string;
}

/** Seconds after staging, and then parts of the rest of the burn. */
const TURN = [4, 8, 13, 24, 100];
const FALL = [0, 0.35, 0.65, 0.85, 1];
const BURN = [0, 0.12, 0.3, 0.5, 0.7, 0.85, 1];
/** How far it may lean at each of the burn's inner points. */
const UPRIGHT = [0.1, 0.08, 0.06, 0.035, 0.015];

export const returnKnobs = (from: Values = {}, back = true, burn: readonly number[] = [34, 34, 31, 27, 21, 13]): Knob[] => [
  ...(back
    ? [
        ...TURN.map((at, i) => ({ key: `turn${at}`, start: from[`turn${at}`] ?? [90, 165, 184, 184, 184][i]!, spread: [8, 6, 5, 5, 5][i]! })),
        { key: "back", start: from.back ?? 66, spread: 3 },
        { key: "backEnd", start: from.backEnd ?? 50, spread: 10 },
        { key: "aside", start: from.aside ?? 0, spread: 4 },
      ]
    : []),
  { key: "brake", start: from.brake ?? 38, spread: 5 },
  { key: "drag", start: from.drag ?? 1.6, spread: 0.3 },
  ...FALL.slice(1).flatMap((at) => [
    { key: `east${at}`, start: from[`east${at}`] ?? 0, spread: 0.08 },
    { key: `north${at}`, start: from[`north${at}`] ?? 0, spread: 0.08 },
  ]),
  ...BURN.slice(1).map((at, i) => ({ key: `burn${at}`, start: from[`burn${at}`] ?? burn[i]!, spread: 4 })),
  ...BURN.slice(1, -1).flatMap((at) => [
    { key: `leanEast${at}`, start: from[`leanEast${at}`] ?? 0, spread: 0.12 },
    { key: `leanNorth${at}`, start: from[`leanNorth${at}`] ?? 0, spread: 0.12 },
  ]),
];

const leaning = (here: Here, from: Vec3, east: number, north: number): Vec3 => unit(add(from, add(scale(here.east, east), scale(here.north, north))));

export function returnControl(facts: ReturnFacts, v: Values): Control {
  const { start, back, brake, landing } = facts;
  const t0 = start.t;
  const quiet = back?.end ?? brake?.end ?? t0;
  const turnAt = back ? [t0, t0 + 1, ...TURN.map((s) => Math.min(t0 + s, back.end))] : [];
  const turn = back ? curve(turnAt, [facts.elevation / RAD, facts.elevation / RAD, ...TURN.map((s) => v[`turn${s}`]!)]) : undefined;
  const hold = back ? 40 : 5;
  const fallAt = FALL.map((s) => quiet + hold + s * (landing.start - quiet - hold));
  const east = curve(fallAt, [0, ...FALL.slice(1).map((s) => v[`east${s}`]!)]);
  const north = curve(fallAt, [0, ...FALL.slice(1).map((s) => v[`north${s}`]!)]);
  const burnAt = BURN.map((s) => landing.start + s * (landing.end - landing.start));
  const burn = curve(burnAt, [v[`burn${BURN[1]}`]!, ...BURN.slice(1).map((s) => v[`burn${s}`]!)]);
  const lean = (key: string) => curve(burnAt, [0, ...BURN.slice(1, -1).map((s) => v[`${key}${s}`]!), 0]);
  const [leanEast, leanNorth] = [lean("leanEast"), lean("leanNorth")];
  const kilos = facts.mass;
  return {
    nose: (here) => {
      const { t } = here;
      // upright at the top of its path, and engines into the airflow once it falls fast
      const down = back ? ease(-dot(here.velocity, here.up), 0, 300) : 1;
      const falling = leaning(here, unit(add(scale(here.up, 1 - down), scale(here.along, -down))), east(t), north(t));
      if (t >= landing.start && landing.hard !== undefined) return falling;
      if (t >= landing.start) return between(falling, leaning(here, here.up, leanEast(t), leanNorth(t)), ease(t, landing.start, landing.start + 0.25 * (landing.end - landing.start)));
      if (!turn) {
        // up over the top to come down engines first, held there, and into the airflow before the air is felt
        const round = pointing(here, facts.heading, facts.elevation + (150 * RAD - facts.elevation) * ease(t, t0 + 6, t0 + 60));
        return between(round, falling, ease(t, (brake?.start ?? landing.start) - 80, (brake?.start ?? landing.start) - 20));
      }
      if (t >= quiet + 90) return falling;
      const a = turn(t) * RAD;
      const h = facts.heading + ease(t, t0 + 1, t0 + 12) * v.aside! * RAD;
      const burning = pointing(here, h, a);
      return t <= quiet ? burning : between(burning, falling, ease(t, quiet, quiet + 90));
    },
    thrust: (t) => {
      if (t >= landing.start) return burn(t) * ease(t, landing.start, landing.start + 1.5);
      if (brake && t >= brake.start - 1 && t <= brake.end + 1) return v.brake! * ease(t, brake.start - 1, brake.start + 1) * (1 - ease(t, brake.end - 1, brake.end + 1));
      if (!back || t > back.end + 1) return 0;
      const strength = Math.max(0, v.back! + ((v.backEnd! - v.back!) * (t - back.start)) / (back.end - back.start));
      const idle = back.idle ?? 0.12;
      return strength * (idle * ease(t, t0 + 2, t0 + 5) + (1 - idle) * ease(t, back.start - 1, back.start + 1.5) * (1 - ease(t, back.most, back.most + 5))) * (1 - ease(t, back.end - 1, back.end + 1));
    },
    body: () => ({ axial: (v.drag! * facts.base) / kilos, side: (2.5 * facts.base + 50) / kilos, flat: (0.72 * facts.flank) / kilos }),
  };
}

export function flyReturn(facts: ReturnFacts, v: Values, longest: number, seen?: (state: State) => void, stop = facts.lost?.t ?? facts.landing.end): { state: State; control: Control } {
  const control = returnControl(facts, v);
  let state = facts.start;
  for (const until of [facts.back?.end, facts.brake && facts.brake.start - 1, facts.brake && facts.brake.end + 1, facts.landing.start, facts.landing.end]) if (until !== undefined && Math.min(until, stop) > state.t) state = fly(state, Math.min(until, stop), until === facts.landing.start ? longest : Math.min(longest, 0.5), control, seen);
  return { state, control };
}

/** How far a state is from standing at a goal: east, north, up in metres, then the speed the same way, over the ground. A goal with no place is right below. */
export function missBy(state: State, goal: { latitude?: number; longitude?: number; height: number }): { place: Vec3; speed: Vec3 } {
  const own = hereAt(state);
  const want = standing(goal.latitude ?? own.latitude / RAD, goal.longitude ?? own.longitude / RAD, goal.height, state.t);
  const here = hereAt(want);
  const off = sub(state.position, want.position);
  const speed = own.velocity;
  return { place: [dot(off, here.east), dot(off, here.north), own.height - goal.height], speed: [dot(speed, here.east), dot(speed, here.north), dot(speed, here.up)] };
}

/** How far it is from the path it keeps to, in steps of 20 m: from the end of its burn back, or over its last 15 seconds if it was lost before that. */
function strays({ held, back, lost, landing }: ReturnFacts, states: readonly State[]): number[] {
  if (!held) return [];
  const end = lost?.t ?? landing.end;
  const from = Math.min(back?.end ?? 0, end - 15);
  return states.filter((one, i) => i % 4 === 0 && one.t > from && one.t < end).flatMap((one) => missBy(one, craftAt(held, "booster", one.t)).place.map((metres) => metres / 20));
}

/** Metres to the left of the launch heading from where it parted. */
function aside(facts: ReturnFacts, state: State): number {
  const [a, b] = [hereAt(facts.start), hereAt(state)];
  const [east, north] = [(b.longitude - a.longitude) * Math.cos(a.latitude) * 6378e3, (b.latitude - a.latitude) * 6378e3];
  return north * Math.sin(facts.heading) - east * Math.cos(facts.heading);
}

/** Fits the way back in three rounds: the burn and the fall to the readings, then the landing burn on its own, then all of it together. */
export function fitReturn(facts: ReturnFacts): Values {
  const loose = facts.loose ?? { kmh: 40, km: 0.4 };
  const at = facts.goal;
  const knobs = returnKnobs({ ...(facts.back?.turn ? Object.fromEntries(TURN.map((s, i) => [`turn${s}`, facts.back!.turn![i]!])) : {}), ...(facts.back?.push ? { back: facts.back.push[0], backEnd: facts.back.push[1] } : {}), ...facts.from }, facts.back !== undefined, facts.landing.burn).filter((knob) => facts.brake || knob.key !== "brake");
  let held: Values = Object.fromEntries(knobs.map((knob) => [knob.key, knob.start]));
  const landing = (key: string) => key.startsWith("burn") || key.startsWith("lean");
  const swings = (v: Values) => {
    const turns = facts.back ? [facts.elevation / RAD, ...TURN.map((s) => v[`turn${s}`]!)] : [];
    return turns.slice(1).map((one, i) => Math.max(0, (one - turns[i]!) / (TURN[i]! - (i ? TURN[i - 1]! : 1)) - 19) / 0.5);
  };
  const { lost } = facts;
  if (lost && lost.t < facts.landing.start) {
    // it never came to its fall: only the turn and the burn are fitted
    let parts = "";
    const { values } = solve(
      knobs.filter((knob) => knob.key.startsWith("turn") || knob.key.startsWith("back") || knob.key === "aside"),
      (some) => {
        const v = { ...held, ...some };
        const states: State[] = [facts.start];
        const { state, control } = flyReturn(facts, v, 1, (one) => states.push(one));
        const out = [...missesOf(facts.readings, states, loose, 0), ...strays(facts, states), ...swings(v), ...TURN.map((s) => Math.max(0, v[`turn${s}`]! - 190) / 2)];
        if (lost.falls) {
          let left = state;
          while (hereAt(left).height > 30e3) left = fly(left, left.t + 2, 2, { ...control, thrust: () => 0, body: () => ({ axial: 0, side: 0, flat: 0 }) });
          const { place } = missBy(left, { ...lost.falls, height: 0 });
          out.push(place[0] / 1000 / lost.falls.within, place[1] / 1000 / lost.falls.within);
          parts = `falls ${(place[0] / 1000).toFixed(1)} km east and ${(place[1] / 1000).toFixed(1)} km north of where its debris was seen`;
        }
        return out;
      },
      { log: facts.log && `${facts.log} until it is lost`, pull: 0.3, rounds: 60 },
    );
    if (facts.log) console.log(parts);
    return { ...held, ...values };
  }
  const round = (name: string, pick: (key: string) => boolean, tight: number, whole: boolean, pull: number) => {
    let parts = "";
    const { values } = solve(
      knobs.filter((knob) => pick(knob.key)).map((knob) => ({ ...knob, start: held[knob.key]! })),
      (some) => {
        const v = { ...held, ...some };
        const states: State[] = [facts.start];
        const { state } = flyReturn(facts, v, 1, (one) => states.push(one), whole ? facts.landing.end : facts.landing.start);
        const read = [...missesOf(facts.readings, states, loose, 0), ...strays(facts, states)];
        const { place, speed } = missBy(state, at);
        const { hard } = facts.landing;
        const end = whole && hard !== undefined ? [place[2] / (2 * tight)] : whole ? [place[2] / (2 * tight), speed[0] / tight, speed[1] / tight, (speed[2] + (at.speed ?? 0)) / tight] : [];
        // with no place to go back to, it stays near the plane it left in
        if (at.latitude === undefined && facts.back) end.push(aside(facts, state) / 1000);
        if (at.within) end.push(place[0] / 1000 / at.within, place[1] / 1000 / at.within);
        else if (at.latitude !== undefined) end.push(...(whole ? [place[0] / (2 * tight), place[1] / (2 * tight)] : [(place[0] + speed[0] * 6) / 200, (place[1] + speed[1] * 6) / 200]));
        if (!whole && hard === undefined) end.push((place[2] + speed[2] * 0.4 * (facts.landing.end - facts.landing.start)) / 100);
        const push = BURN.slice(1).map((s) => v[`burn${s}`]!);
        const least = whole ? push.map((one) => (Math.min(0, one - (hard === undefined ? (facts.landing.least ?? 6) : 0)) + Math.max(0, one - (hard ?? 1e3))) / 0.5) : [];
        const smooth = whole ? [...bends(BURN, [push[0]!, ...push], 80), ...push.slice(1).map((one, i) => Math.max(0, one - push[i]!) / 1.5)] : [];
        const upright = whole && hard === undefined ? BURN.slice(1, -1).flatMap((s, i) => [v[`leanEast${s}`]! / UPRIGHT[i]!, v[`leanNorth${s}`]! / UPRIGHT[i]!]) : [];
        const down = whole && hard === undefined ? states.filter((one) => one.t > facts.landing.start).map((one) => Math.max(0, dot(hereAt(one).velocity, hereAt(one).up) + Math.min(1.5, (facts.landing.end - one.t) * 0.5)) / 0.5) : [];
        const few = facts.landing.few;
        const near = whole && few !== undefined ? hereAt(states.reduce((best, one) => (Math.abs(one.t - few) < Math.abs(best.t - few) ? one : best))) : undefined;
        const left = near ? [(near.airspeed - (facts.landing.left ?? 7 * (facts.landing.end - few!))) / 6] : [];
        // on its last engines it only gets slower
        const speeds = whole && few !== undefined ? states.filter((one) => one.t >= few).map((one) => hereAt(one).airspeed) : [];
        const slower = speeds.slice(1).map((one, i) => Math.max(0, one - speeds[i]!) / 0.2);
        const swing = swings(v);
        const top = facts.top ? [(Math.max(...states.map((one) => hereAt(one).height)) / 1000 - facts.top.km) / facts.top.within] : [];
        const steer = FALL.slice(1).flatMap((s) => [v[`east${s}`]! / 0.15, v[`north${s}`]! / 0.15]);
        parts = Object.entries({ read, top, end, smooth, least, left, slower, upright, steer, swing, down })
          .map(([key, list]) => `${key} ${list.reduce((sum, one) => sum + one * one, 0).toFixed(2)}`)
          .join(", ");
        return [...read, ...top, ...end, ...smooth, ...least, ...left, ...slower, ...upright, ...steer, ...swing, ...down];
      },
      { log: facts.log && `${facts.log} ${name}`, pull, rounds: 60 },
    );
    held = { ...held, ...values };
    if (facts.log) console.log(parts);
  };
  round("burn back", (key) => !landing(key), 1, false, 1);
  round("landing", landing, 1, true, 0.3);
  round("all", () => true, 1, true, 1);
  round("all, close", () => true, 0.05, true, 1);
  return held;
}
