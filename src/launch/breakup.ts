// What becomes of a rocket that breaks up in the air or falls back: its hull in three parts, and the fire of the propellant that it still had. No source gives how one comes apart: the size of the fire is measured (nasa-fireballs), the rest is this package's own choice. Pure.
import { metresToPlace, RAD, SPIN } from "../flightpath/earth.ts";
import { fireballOf } from "../land/crash.ts";
import { cross, dot, length, scale, sub, type Vec3 } from "../physics/vector.ts";
import { quatFromAxisAngle } from "../physics/attitude.ts";
import type { CraftState } from "../flightpath/types.ts";
import { add, ease, type Frame, frameAt, into, mix, outOf, turned, turnInto } from "../replay/place.ts";
import type { Lost } from "../replay/wreck.ts";
import { type Fly, turnBack } from "./fly.ts";
import { type Falling, fallOn, product, type Turn } from "./live.ts";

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
  /** Where its tracked point was as it broke, in the axes of `home`, and how far the parts have fallen from there since, every `EVERY` seconds of the fall. */
  from: Vec3;
  falls: readonly { by: Vec3; height: number; speed: number }[];
  /** How many times faster than real the middle of a long fall is shown. */
  hurry: number;
  /** When each part is down, and when there is nothing more to see, seconds as shown. */
  hits: readonly number[];
  rests: number;
  /** It comes down in the sea. */
  sea: boolean;
}

const BREAKS = [0, 0.3, 0.64, 1] as const;
/** How fast the parts leave each other along the hull and across it, metres a second, and how they turn, radians a second. */
const APART = [[-14, 5, 0.9], [2, -4, -0.6], [17, 6, 0.8]] as const;
/** How the air takes hold of an empty part that tumbles, square metres for each kilogram: it comes down at about 70 m/s. */
const AREA = 0.0035;
/** Seconds between two places of the fall, and the longest that is followed. */
const [EVERY, LONGEST] = [0.1, 1_500];
/** A fall is shown in so many seconds: at its own pace as the parts leave the fire and as they come down, and faster between. */
const SHOWN = 14;
const [FASTER, SLOWER] = [[2.5, 5], [SHOWN - 4, SHOWN - 1.5]] as const;
/** The fire stays where it is after so many seconds, and the parts fall out of it. */
const STAYS = 3;
/** Seconds of the end that are shown once the last part is down, and after a fall to the pad. */
const [QUIET, AFTER] = [6, 9];
/** So far from the middle of its craft a part can be, metres. */
const REACH = 60;
/** The camera draws back until so many times the width of the fire are in the picture, and then comes near until so many metres are. */
const [BACK, CLOSE] = [1.5, 130];
/** How high a part throws the water up, metres. */
const SPLASH = 45;
/** How far round the pad its own island reaches, and how far east of the pad the beach is, metres. */
const [ISLAND, BEACH] = [6_000, 900];
/** How fast the air takes the fire back from the parts, metres a second for each one of their speed, and how far it gets, as a part of its width. */
const [LAGS, BEHIND] = [0.35, 0.95];
/** Only what mixes burns at once: the rest is lost as spray. */
const BURNS = 0.1;

/** How long a pace that rises from 0 to 1 between two moments has been kept up. */
export const kept = (s: number, [from, to]: readonly [number, number]): number => {
  const x = Math.min(1, Math.max(0, (s - from) / (to - from)));
  return (to - from) * (x ** 3 - x ** 4 / 2) + Math.max(0, s - to);
};
/** Seconds of the real fall after so many seconds on the screen. */
export const hurried = (hurry: number, s: number, faster: readonly [number, number], slower: readonly [number, number]): number => s + hurry * (kept(s, faster) - kept(s, slower));
const real = (hurry: number, s: number): number => hurried(hurry, s, FASTER, SLOWER);

export function breakupOf(fly: Fly, t: number, home: Frame, { tall, radius, pivot, turn }: Pick<Breakup, "tall" | "radius" | "turn"> & { pivot: number }): Breakup {
  const placed = (body: Falling, at: number): Vec3 => into(home, turnBack(body.position, at));
  const over = (body: Falling, at: number): Vec3 => turnInto(home, turnBack(sub(body.velocity, cross([0, 0, SPIN], body.position)), at));
  const from = placed(fly, t);
  const down = fly.end === "fell";
  const falls: Breakup["falls"][number][] = [];
  if (!down) {
    let body: Falling = fly;
    for (let n = 0; n * EVERY < LONGEST && (falls.at(-1)?.height ?? 0) > -REACH; n++) {
      const at = t + n * EVERY;
      falls.push({ by: sub(placed(body, at), from), height: metresToPlace(body.position)[2], speed: length(over(body, at)) });
      body = fallOn(body, AREA, EVERY);
    }
  }
  const first = Math.max(0, falls.findIndex(({ height }) => height < REACH / 2)) * EVERY;
  const all = kept(1e3, FASTER) - kept(1e3, SLOWER);
  const breakup: Breakup = { home, tall, radius, turn, at: add(from, turned(turn, [0, 1, 0]), -pivot), speed: over(fly, t), ...fireballOf(BURNS * (fly.left[0] * (fly.stage === 1 ? 1 : 0) + fly.left[1]) + 200), down, from, falls, hurry: Math.max(0, first - SHOWN) / all, hits: [], rests: AFTER, sea: true };
  if (down) return breakup;
  const floor = floorOf(breakup);
  const hits = APART.map((_, i) => {
    let s = 0;
    while (s < 2 * SHOWN && partAt(breakup, i, s)[1] > floor + radius) s += 0.05;
    return s;
  });
  return { ...breakup, hits, rests: Math.max(...hits) + QUIET };
}

/** How high the ground or the sea is where it comes down, in the axes of `home`: the Earth curves away under a long fall. */
const floorOf = ({ from, falls }: Breakup): number => (falls.length ? from[1] + falls.at(-1)!.by[1] - falls.at(-1)!.height : 0);

/** The fall after so many seconds on the screen. */
function fallAt({ falls, hurry }: Breakup, s: number): Breakup["falls"][number] {
  if (!falls.length) return { by: [0, 0, 0], height: 0, speed: 0 };
  const n = Math.min(falls.length - 1.001, real(hurry, s) / EVERY);
  const [a, b, part] = [falls[Math.floor(n)]!, falls[Math.ceil(n)]!, n % 1];
  return { by: add(a.by, sub(b.by, a.by), part), height: mix(a.height, b.height, part), speed: mix(a.speed, b.speed, part) };
}

/** How far the middle of it all has gone after so many seconds. */
export const drift = (breakup: Breakup, s: number): Vec3 => fallAt(breakup, s).by;

/** How far the fire is behind the parts: they fly on, and the air stops what burns. */
export function trail({ speed, wide, down }: Breakup, s: number): Vec3 {
  const fast = length(speed);
  if (down || fast < 1) return [0, 0, 0];
  const far = BEHIND * wide * (1 - Math.exp((-LAGS * fast * s) / (BEHIND * wide)));
  return scale(speed, -far / fast);
}

/** Where the middle of a part is while it is in the air. */
function partAt(breakup: Breakup, i: number, s: number): Vec3 {
  const { at, tall, turn, down } = breakup;
  const [along, across] = APART[i]!;
  const slow = (1 - Math.exp(-0.5 * s)) / 0.5;
  const mid = ((BREAKS[i]! + BREAKS[i + 1]!) / 2) * tall;
  return add(add(add(at, drift(breakup, s)), turned(turn, [0, 1, 0]), mid + (down ? Math.abs(along) : along) * slow), turned(turn, [1, 0, 0]), across * slow);
}

/** The camera stays with the parts, and draws back for the fire: where that is, how fast it falls, how long it has fallen, how many times faster than real that is shown, and how many metres have to be in the picture. */
export function fallingAt(breakup: Breakup, s: number): Pick<CraftState, "latitude" | "longitude" | "height" | "speed"> & { after: number; pace: number; tall: number } {
  const { home, from, wide, hurry, down } = breakup;
  const until = down ? s : Math.min(s, breakup.hits[1]!);
  const { by, height, speed } = fallAt(breakup, until);
  const close = down ? 0 : ease(STAYS, STAYS + 3, s);
  const [latitude, longitude, high] = metresToPlace(outOf(home, add(add(from, by), trail(breakup, Math.min(s, STAYS)), 0.5 * (1 - close))));
  const after = real(hurry, until);
  return { latitude: latitude / RAD, longitude: longitude / RAD, height: Math.max(4, high), speed: s > until || height <= 0 ? 0 : speed, after, pace: Math.max(1, Math.round((after - real(hurry, until - 0.1)) / 0.1)), tall: mix(BACK * wide * ease(0, 1.2, s), CLOSE, close) };
}

/** What is left of it, so many seconds after it broke. */
export function lostAt(breakup: Breakup, s: number): Lost {
  const { home, tall, radius, turn, wide, lasts, down, hits, sea } = breakup;
  const nose = turned(turn, [0, 1, 0]);
  const floor = floorOf(breakup);
  const chunks = APART.map(([, , spin], i) => {
    const [from, to] = [BREAKS[i]! * tall, BREAKS[i + 1]! * tall];
    const hit = down ? s : Math.min(s, hits[i]!);
    // it tumbles end over end, all the way down
    const half = (spin * ((1 - Math.exp(-0.5 * hit)) / 0.5 + (down ? 0 : 0.5 * Math.max(0, hit - 2)))) / 2;
    const [sin, cos] = [Math.sin(half), Math.cos(half)];
    const [x, y, z, w] = turn;
    let now: Turn = [w * sin + x * cos, y * cos + z * sin, z * cos - y * sin, w * cos - x * sin];
    const at = partAt(breakup, i, hit);
    // on the ground nothing goes under it: a part falls over and lies, and in the sea it goes down
    const lies = ease(0, 0.7, s - hit);
    if (!down && lies && !sea) {
      const stands = turned(now, [0, 1, 0]);
      const axis = cross([0, 1, 0], stands);
      const [a, b, c, d] = quatFromAxisAngle(length(axis) > 0.01 ? axis : [1, 0, 0], lies * (stands[1] < 0 ? -1 : 1) * (Math.PI / 2 - Math.acos(Math.min(1, Math.abs(dot(stands, [0, 1, 0]))))));
      now = product([b, c, d, a], now);
    }
    const least = down ? radius : floor + radius;
    return { from, to, mid: (from + to) / 2, at: [at[0], (down || s >= hit ? Math.max(least, at[1]) : at[1]) - (!down && sea ? 5 * Math.max(0, s - hit) : 0), at[2]] as Vec3, turn: now };
  });
  const still = Math.min(s, STAYS);
  const heart = add(add(add(breakup.at, drift(breakup, still)), trail(breakup, still)), nose, tall * (down ? 0.1 : 0.45));
  const bursts: Lost["bursts"][number][] = [{ kind: "fire", at: heart, t: 0, wide, lasts }];
  if (down) return { home, t: s, tall, radius, chunks, bursts, fire: { at: [heart[0], 1, heart[2]], t: 0.5, wide: wide * 0.2 }, scar: null };
  const spots = hits.map((hit, i): Vec3 => {
    const [x, , z] = partAt(breakup, i, hit);
    return [x, floor, z];
  });
  if (sea) bursts.push(...spots.map((at, i) => ({ kind: "water" as const, at, t: hits[i]!, wide: SPLASH, lasts: 3 })));
  else bursts.push({ kind: "fire", at: spots[1]!, t: hits[1]!, wide: SPLASH / 2, lasts: 1.2 });
  const burns = !sea && s > hits[1]!;
  return { home, t: s, tall, radius, chunks, bursts, fire: burns ? { at: add(spots[1]!, [0, 1, 0]), t: hits[1]!, wide: SPLASH / 8 } : null, scar: burns ? { at: spots[1]!, wide: SPLASH / 2, deck: null } : null, sea: sea ? frameOver(breakup) : null };
}

/** The sea where it comes down. */
function frameOver({ home, from, falls }: Breakup): Frame {
  const [latitude, longitude] = metresToPlace(outOf(home, add(from, falls.at(-1)!.by)));
  return frameAt(latitude / RAD, longitude / RAD, 0);
}

/** Whether a place is on land, by the world's outline. That leaves out the narrow island that the pad stands on: near it, all that is not east of the beach is land. */
export function onLand(world: readonly (readonly number[])[], latitude: number, longitude: number, pad: { latitude: number; longitude: number }): boolean {
  const [east, north] = [(longitude - pad.longitude) * 111_000 * Math.cos(latitude * RAD), (latitude - pad.latitude) * 111_000];
  if (Math.hypot(east, north) < ISLAND) return east < BEACH;
  let within = false;
  for (const ring of world) {
    let [x, y] = [0, 0];
    const points: [number, number][] = [];
    for (let i = 0; i < ring.length; i += 2) {
      [x, y] = [x + ring[i]!, y + ring[i + 1]!];
      points.push([x / 20, y / 20]);
    }
    for (const [i, [a, b]] of points.entries()) {
      const [c, d] = points.at(i - 1)!;
      if (b > latitude !== d > latitude && longitude < ((c - a) * (latitude - b)) / (d - b) + a) within = !within;
    }
  }
  return within;
}

/** The same, once it is known whether it comes down on land. The outline of the world is asked for only then, long before the parts are down. */
export async function comingDown(breakup: Breakup, pad: { latitude: number; longitude: number }): Promise<Breakup> {
  if (breakup.down) return breakup;
  const { WORLD } = await import("../replay/world.ts");
  const { latitude, longitude } = fallingAt(breakup, breakup.rests);
  return { ...breakup, sea: !onLand(WORLD, latitude, longitude, pad) };
}
