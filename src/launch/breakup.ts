// What becomes of a rocket that breaks up in the air or falls back: its hull in three parts, and the fire of the propellant that it still had. No source gives how one comes apart: the size of the fire is measured (nasa-fireballs), the rest is this package's own choice. Pure.
import { SPIN } from "../flightpath/earth.ts";
import { fireballOf } from "../land/crash.ts";
import { cross, length, scale, sub, type Vec3 } from "../physics/vector.ts";
import { add, type Frame, into, turned, turnInto } from "../replay/place.ts";
import type { Lost } from "../replay/wreck.ts";
import { type Fly, turnBack } from "./fly.ts";

export interface Breakup {
  home: Frame;
  tall: number;
  radius: number;
  /** Where its lower end was, how fast it flew over the ground and how it was turned, in the axes of `home`. */
  at: Vec3;
  speed: Vec3;
  turn: readonly [number, number, number, number];
  wide: number;
  lasts: number;
  /** It met the ground, so nothing goes on. */
  down: boolean;
}

const BREAKS = [0, 0.3, 0.64, 1] as const;
/** How fast the parts leave each other along the hull and across it, metres a second, and how they turn, radians a second. */
const APART = [[-14, 5, 0.9], [2, -4, -0.6], [17, 6, 0.8]] as const;
/** How soon the air slows what is left, a part of its speed each second, and the Earth's pull. */
const [SLOWS, PULL] = [0.16, 9.8];
/** How fast the air takes the fire back from the parts, metres a second for each one of their speed, and how far it gets, as a part of its width. */
const [LAGS, BEHIND] = [0.35, 0.95];
/** Only what mixes burns at once: the rest is lost as spray. */
const BURNS = 0.1;

export function breakupOf(fly: Fly, t: number, home: Frame, { tall, radius, pivot, turn }: Pick<Breakup, "tall" | "radius" | "turn"> & { pivot: number }): Breakup {
  const fixed = into(home, turnBack(fly.position, t));
  const speed = turnInto(home, turnBack(sub(fly.velocity, cross([0, 0, SPIN], fly.position)), t));
  return { home, tall, radius, turn, at: add(fixed, turned(turn, [0, 1, 0]), -pivot), speed, ...fireballOf(BURNS * (fly.left[0] * (fly.stage === 1 ? 1 : 0) + fly.left[1]) + 200), down: fly.end === "fell" };
}

/** How far the middle of it all has gone after so many seconds. */
export function drift({ speed, down }: Breakup, s: number): Vec3 {
  if (down) return [0, 0, 0];
  const far = (1 - Math.exp(-SLOWS * s)) / SLOWS;
  return [speed[0] * far, speed[1] * far - (PULL * (s - far)) / SLOWS, speed[2] * far];
}

/** How far the fire is behind the parts: they fly on, and the air stops what burns. */
export function trail({ speed, wide, down }: Breakup, s: number): Vec3 {
  const fast = length(speed);
  if (down || fast < 1) return [0, 0, 0];
  const far = BEHIND * wide * (1 - Math.exp((-LAGS * fast * s) / (BEHIND * wide)));
  return scale(speed, -far / fast);
}

/** What is left of it, so many seconds after it broke. */
export function lostAt(breakup: Breakup, s: number): Lost {
  const { home, tall, radius, turn, wide, lasts, down } = breakup;
  const gone = add(breakup.at, drift(breakup, s));
  const nose = turned(turn, [0, 1, 0]);
  const side = turned(turn, [1, 0, 0]);
  const slow = (1 - Math.exp(-0.5 * s)) / 0.5;
  const chunks = APART.map(([along, across, spin], i) => {
    const [from, to] = [BREAKS[i]! * tall, BREAKS[i + 1]! * tall];
    const mid = (from + to) / 2;
    const half = (spin * slow) / 2;
    const [sin, cos] = [Math.sin(half), Math.cos(half)];
    // it tumbles end over end
    const [x, y, z, w] = turn;
    const at = add(add(gone, nose, mid + (down ? Math.abs(along) : along) * slow), side, across * slow);
    // on the ground nothing goes under it
    return { from, to, mid, at: [at[0], down ? Math.max(radius, at[1]) : at[1], at[2]] as Vec3, turn: [w * sin + x * cos, y * cos + z * sin, z * cos - y * sin, w * cos - x * sin] as const };
  });
  const heart = add(add(gone, trail(breakup, s)), nose, tall * (down ? 0.1 : 0.45));
  return { home, t: s, tall, radius, chunks, bursts: [{ kind: "fire", at: heart, t: 0, wide, lasts }], fire: down ? { at: [heart[0], 1, heart[2]], t: 0.5, wide: wide * 0.2 } : null, scar: null };
}
