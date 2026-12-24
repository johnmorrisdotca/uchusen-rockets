// The ground of the landing on the Moon: the measured heights, the small craters and blocks between them, and where the low Sun leaves it dark. What is finer than the measured dots is made up, and is the same every time. Pure.
// Places are metres east and south of where Eagle stands, and heights metres over the ground there.
import { ease, RAD } from "../replay/place.ts";
import { SHEETS, type Sheet } from "./sheets.ts";

/** Metres from the Moon's middle to the sphere its maps are drawn on. */
export const MOON_RADIUS = 1_737_400;
/** Where the Sun stood when Eagle landed, degrees above the horizon and east of north, and how far across it is (alsj-earth-sun). */
export const SUN = { high: 10.65, from: 88.81, wide: 0.53 } as const;

/** How long and wide the made-up ground is before it comes again, metres, and how far apart its dots are. */
export const TILE = 128;
const DOTS = 512;

/** A sheet with, for each dot, its height, its slope to the east and to the south, and how high over the ground the shadow of what lies towards the Sun reaches: below 0 it is in the light. */
export interface Relief {
  sheet: Sheet;
  dots: Float32Array;
}

export interface Rock {
  east: number;
  south: number;
  /** Metres across. */
  wide: number;
  /** Which of the shapes, and how it is turned, 0 to 1. */
  turn: number;
}

export interface Ground {
  reliefs: readonly Relief[];
  fine: Float32Array;
  rocks: readonly Rock[];
}

/** How high a block stands over the ground, metres: as rocks.ts draws it. */
export const tallOf = ({ wide, turn }: Pick<Rock, "wide" | "turn">): number => wide * 0.5 * (0.67 + 0.3 * ((turn * 13) % 1));

/** The same row of numbers from 0 to 1 every time. */
function dice(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** The heights of the sheets, from the file that scripts/make-moon-ground.ts writes, once it is unpacked. */
export function heightsOf(bytes: Uint8Array): Float32Array[] {
  let from = 0;
  return SHEETS.map(({ across, down, unit }) => {
    const size = across * down;
    const all = new Int32Array(size);
    for (let i = 0; i < size; i++) {
      const kept = bytes[from + i]! | (bytes[from + size + i]! << 8);
      const [column, row] = [i % across, Math.floor(i / across)];
      const guess = row && column ? all[i - 1]! + all[i - across]! - all[i - across - 1]! : column ? all[i - 1]! : row ? all[i - across]! : 0;
      all[i] = guess + ((kept >>> 1) ^ -(kept & 1));
    }
    from += 2 * size;
    return Float32Array.from(all, (one) => one * unit);
  });
}

const [RISE, DRIFT] = [Math.tan(SUN.high * RAD) / Math.sin(SUN.from * RAD), 1 / Math.tan(SUN.from * RAD)];

/** Adds slopes and shadows to heights. `round` is for ground that comes again at its edges. */
function relieve(heights: Float32Array, across: number, down: number, step: number, round = false): Float32Array {
  const dots = new Float32Array(across * down * 4);
  const at = (i: number, j: number): number => (round ? heights[((j + down) % down) * across + ((i + across) % across)]! : heights[Math.min(down - 1, Math.max(0, j)) * across + Math.min(across - 1, Math.max(0, i))]!);
  for (let j = 0; j < down; j++)
    for (let i = 0; i < across; i++) {
      const k = (j * across + i) * 4;
      dots[k] = at(i, j);
      dots[k + 1] = (at(i + 1, j) - at(i - 1, j)) / (2 * step);
      dots[k + 2] = (at(i, j + 1) - at(i, j - 1)) / (2 * step);
      dots[k + 3] = -99;
    }
  // the Sun is almost due east: the edge of the shadow goes down along each row from there, a little to the south
  const edge = new Float32Array(down).fill(-1e4);
  for (let n = 0; n < across * (round ? 2 : 1); n++) {
    const i = across - 1 - (n % across);
    const last = edge.slice();
    for (let j = 0; j < down; j++) {
      const up = round ? (j + down - 1) % down : Math.max(0, j - 1);
      const line = last[j]! * (1 - DRIFT) + last[up]! * DRIFT - RISE * step;
      const here = at(i, j);
      dots[(j * across + i) * 4 + 3] = Math.max(-99, line - here);
      edge[j] = Math.max(line, here);
    }
  }
  return dots;
}

/** The small craters, most of them old: how many, how wide at least and at most, how much rarer the wide ones are, and how deep, as a part of their width, at least and at most. Only the last few are fresh enough to hold a shadow. All of it is this package's own choice, after the crew's photographs. */
const AGES = [
  { many: 2600, wide: [0.7, 1.6], rarer: 0.5, deep: [0.02, 0.05], soft: 1 },
  { many: 420, wide: [1.5, 7], rarer: 0.62, deep: [0.018, 0.042], soft: 1 },
  { many: 130, wide: [0.8, 3.6], rarer: 0.5, deep: [0.07, 0.13], soft: 0 },
] as const;

function small(): Float32Array {
  const heights = new Float32Array(DOTS * DOTS);
  const next = dice(11);
  const step = TILE / DOTS;
  // they stand closer in some places than in others, and leave smooth ground between
  const wave = (x: number, z: number) => Math.sin((2 * Math.PI * (2 * x + z)) / DOTS + 1) + Math.sin((2 * Math.PI * (x - 3 * z)) / DOTS + 4) + Math.sin((2 * Math.PI * (4 * x + 3 * z)) / DOTS);
  for (const { many, wide: [least, most], rarer, deep: [flat, steep], soft } of AGES)
    for (let n = 0; n < many; n++) {
      const [x, z] = [next() * DOTS, next() * DOTS];
      const wide = Math.min(most, least / (1 - next()) ** rarer);
      const deep = wide * (flat + (steep - flat) * next() ** 2);
      if (next() > ease(-1.6, 1.4, wave(x, z))) continue;
      const r = wide / 2 / step;
      for (let j = Math.floor(z - 1.8 * r); j <= z + 1.8 * r; j++)
        for (let i = Math.floor(x - 1.8 * r); i <= x + 1.8 * r; i++) {
          const d = Math.hypot(i - x, j - z) / r;
          if (d >= 1.8) continue;
          const bowl = soft ? -ease(1.25, 0, d) : d < 1 ? d * d - 1 : 0;
          const rim = Math.exp(-(((d - 1.1) / 0.34) ** 2)) * ease(1.8, 1.3, d);
          heights[((j + DOTS) % DOTS) * DOTS + ((i + DOTS) % DOTS)]! += deep * (bowl + (soft ? 0.08 : 0.2) * rim);
        }
    }
  return heights;
}

/** Stones too small to matter to a foot. The view strews them round the craft, and they come again after so many metres. */
export const STREWN = 72;
export function pebbles(): Rock[] {
  const next = dice(5);
  return Array.from({ length: 1800 }, () => ({ east: STREWN * next(), south: STREWN * next(), wide: Math.min(0.42, 0.07 / (1 - next()) ** 0.45), turn: next() }));
}

/** West Crater, which the crew flew past: metres to its middle, and to its rim from there. Read off the terrain model. */
export const WEST = { east: 545, south: 108, rim: 92 } as const;

/** The blocks that West Crater threw out, as the crew's pictures show them: up to 5 metres wide out to 150 metres from its rim, and an apron of them out to 250 (apollo-11-mission-report). Where each one lies is made up. */
function blocks(): Rock[] {
  const next = dice(1969);
  const rocks: Rock[] = [];
  const put = (east: number, south: number, wide: number): void => {
    rocks.push({ east, south, wide, turn: next() });
  };
  while (rocks.length < 900) {
    const out = -30 - 95 * Math.log(1 - next());
    if (out > 250) continue;
    const way = 2 * Math.PI * next();
    const wide = 0.5 / (1 - next()) ** 0.45;
    if (wide > (out < 150 ? 5 : 2)) continue;
    put(WEST.east + (WEST.rim + out) * Math.cos(way), WEST.south + (WEST.rim + out) * Math.sin(way), wide);
  }
  // rays of smaller ones go on to the west, and pass Eagle on both sides
  for (const [way, spread] of [[2.9, 0.09], [3.45, 0.08]] as const)
    for (let n = 0; n < 170; n++) {
      const far = 300 + 420 * next();
      const at = way + spread * (next() + next() - 1);
      put(WEST.east + far * Math.cos(at), WEST.south + far * Math.sin(at), Math.min(2, 0.4 / (1 - next()) ** 0.4));
    }
  for (let n = 0; n < 260; n++) put(-450 + 1300 * next(), -420 + 840 * next(), Math.min(0.9, 0.25 / (1 - next()) ** 0.4));
  return rocks.filter(({ east, south }) => Math.hypot(east, south) > 6);
}

export function groundOf(bytes: Uint8Array): Ground {
  const heights = heightsOf(bytes);
  return { reliefs: SHEETS.map((sheet, i) => ({ sheet, dots: relieve(heights[i]!, sheet.across, sheet.down, sheet.step) })), fine: relieve(small(), DOTS, DOTS, TILE / DOTS, true), rocks: blocks() };
}

/** How much of a sheet counts at a place: all of it in its middle and nothing at its edge. The last one goes on for ever. */
export function shareOf({ name, west, north, across, down, step }: Sheet, east: number, south: number): number {
  if (name === "wide") return 1;
  const inside = Math.min(east - west, west + (across - 1) * step - east, south + north, (down - 1) * step - north - south);
  return ease(0, 24 * step, inside);
}

function dotAt(dots: Float32Array, across: number, down: number, x: number, z: number, round: boolean): number {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [x - i, z - j];
  const put = (n: number, many: number): number => (round ? ((n % many) + many) % many : Math.min(many - 1, Math.max(0, n)));
  const [p, q, r, s] = [put(i, across), put(i + 1, across), put(j, down) * across, put(j + 1, down) * across];
  return (dots[(r + p) * 4]! * (1 - u) + dots[(r + q) * 4]! * u) * (1 - v) + (dots[(s + p) * 4]! * (1 - u) + dots[(s + q) * 4]! * u) * v;
}

/** How high the ground is at a place. */
export function heightAt({ reliefs, fine }: Ground, east: number, south: number): number {
  // from the finest sheet on, until nothing is left for the wider ones
  let [high, left] = [0, 1];
  for (let i = 0; left > 0; i++) {
    const { sheet, dots } = reliefs[i]!;
    const share = left * shareOf(sheet, east, south);
    if (share > 0) high += share * dotAt(dots, sheet.across, sheet.down, (east - sheet.west) / sheet.step, (south + sheet.north) / sheet.step, false);
    left -= share;
  }
  return high + dotAt(fine, DOTS, DOTS, (east / TILE) * DOTS, (south / TILE) * DOTS, true);
}
