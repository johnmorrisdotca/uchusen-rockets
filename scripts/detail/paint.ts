// The paints and the shapes that several rockets share, and what each detailed model file is.
import type { Paint, Part } from "./kit.ts";
import { chance, near, polar, shade } from "./kit.ts";

export const WHITE = "#d3d3ce";
export const CREAM = "#c8c4b6";
export const BLACK = "#17181b";
export const GREY = "#8b8d90";
export const DARK = "#2b2c30";
export const LINE = "#8f8f8b";

/** One model file: `file` is its name in models/, without the ending. */
export interface Detail {
  file: string;
  title: string;
  changes: string;
  make: (part: Part) => void;
}

/** A paint in upright columns: `dark` within `half` degrees of each centre, `light` between. */
export const columns = (dark: string, light: string, centres: readonly number[], half: number): Paint => (az) => (near(az, centres, half) ? dark : light);
export const edges = (centres: readonly number[], half: number) => centres.flatMap((c) => [c - half, c + half]);

/** A dark floor closing a hull from below, and the hull's inside down to its lip. */
export function well(part: Part, r: number, lip: number, floor: number, r1 = r): void {
  part.turn("soot", { profile: [[r1 * 0.985, floor], [r * 0.985, lip]], colour: "#4a4b4e", tone: (_, y) => 1 - 0.75 * Math.min(1, Math.abs(y - lip) / (Math.abs(floor - lip) || 1)) });
  part.turn("soot", { profile: [[0.001, floor], [r1 * 0.985, floor]], colour: "#2a2a2c", segs: 32 });
}

/** The tank's dome inside the top of a stage, seen when the stage above has gone. */
export function crown(part: Part, r: number, y: number, colour = "#a9aaa4", deep = 1): void {
  part.turn("soot", { profile: [[r * 0.98, y], [r * 0.98, y - deep]], colour: "#6d6e6e", segs: 40 });
  part.turn("white", { profile: [[r * 0.98, y - deep], [r * 0.7, y - deep * 0.55], [r * 0.36, y - deep * 0.25], [0.001, y - deep * 0.15]], colour, segs: 40 });
}

/** A smooth nose from a radius to a point, as the package's own plain noses are shaped. */
export function noseProfile(r: number, y0: number, y1: number, blunt: number, steps = 18): [number, number][] {
  return Array.from({ length: steps + 1 }, (_, i): [number, number] => {
    const t = Math.sin((i / steps) * (Math.PI / 2));
    return i === steps ? [0.001, y1] : [r * Math.sqrt(Math.max(0, 1 - t ** (2 * blunt))), y0 + (y1 - y0) * t];
  });
}

/** A payload fairing: its shell, the seam where the halves meet, vents round its foot. */
export function fairing(part: Part, o: { r: number; joint?: number; height: number; straight: number; blunt?: number; colour?: string; seams?: readonly number[]; vents?: number; tip?: string; step?: number }): void {
  const colour = o.colour ?? WHITE;
  const nose = noseProfile(o.r, o.straight, o.height, o.blunt ?? 1.3);
  const foot: [number, number][] = o.joint && o.joint !== o.r ? [[o.joint, 0], [o.r, Math.abs(o.r - o.joint) * 2]] : [[o.r, 0]];
  const whole = [...foot, ...nose];
  part.turn("white", { profile: whole, segs: 64, colour: (_, y) => (o.tip && y > o.height - (o.height - o.straight) * 0.06 ? o.tip : colour), rows: [o.height - (o.height - o.straight) * 0.06], step: 3 });
  for (const az of o.seams ?? [90, 270])
    for (let i = 0; i + 1 < whole.length; i++) {
      const [a, b] = [whole[i], whole[i + 1]];
      if (b[0] < 0.05) continue;
      part.beam("white", polar(a[0] + 0.012, a[1], az), polar(b[0] + 0.012, b[1], az), 0.09, 0.05, polar(1, 0, az + 90), shade(colour, 0.82));
    }
  for (const y of [o.straight * 0.34, o.straight * 0.67, o.straight]) part.seam(o.r, y, shade(colour, 0.84), 0.04, { segs: 64 });
  part.band("white", foot[0][0], 0, 0.22, 0.03, shade(colour, 0.9), { segs: 64 });
  const vents = o.vents ?? 0;
  for (let i = 0; i < vents; i++) part.boxes("soot", o.r, o.straight * 0.12, [((i + 0.5) * 360) / vents], 0.16, 0.16, 0.035, "#303133");
  well(part, foot[0][0], 0, 0.5);
}

/** Soft patches of light and dark over a hull, for foam and bare metal: `amount` either side of 1, patches `wide` degrees by `tall` metres. */
export function mottle(seed: number, amount: number, wide = 15, tall = 2): (az: number, y: number) => number {
  const count = Math.round(360 / wide);
  const ease = (t: number) => t * t * (3 - 2 * t);
  return (az, y) => {
    const [u, v] = [(((az % 360) + 360) % 360) / wide, y / tall];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [s, t] = [ease(u - i), ease(v - j)];
    const at = (a: number, b: number) => chance((i + a) % count, j + b, seed);
    const mix = (at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t;
    return 1 + (mix - 0.5) * 2 * amount;
  };
}

/** A patch of paint laid on a hull, `wide` metres round it. */
export function patch(part: Part, r: number, y0: number, y1: number, az: number, wide: number, colour: string): void {
  const half = ((wide / 2 / r) * 180) / Math.PI;
  part.turn("white", { profile: [[r + 0.012, y0], [r + 0.012, y1]], arc: [az - half, az + half], segs: 2, colour });
}

/** An open frame between two rings: `bays` crossed pairs of rods. */
export function lattice(part: Part, r0: number, y0: number, r1: number, y1: number, bays: number, rod: number, colour: string, start = 0): void {
  const step = 360 / bays;
  for (let i = 0; i < bays; i++) for (const way of [0.5, -0.5]) part.pipe("white", [polar(r0, y0, start + i * step), polar(r1, y1, start + (i + way) * step)], rod, colour, 6);
}

/** A plain bell for a rocket with many of them: its outside, its dark inside and the block above it. `length` is from the lip to the top of the block. */
export function bell(part: Part, at: readonly [number, number], y: number, exit: number, length: number, colour: string, segs = 16): void {
  const neck = y + length * 0.66;
  const out: [number, number][] = [1, 0.95, 0.84, 0.68, 0.48, 0.3].map((r, i) => [exit * r, y + ((neck - y) * i) / 5]);
  part.turn("bell", { at, segs, profile: [...out, [exit * 0.42, neck + 0.02], [exit * 0.42, y + length]], colour, tone: (_, h) => 0.8 + 0.35 * Math.min(1, (h - y) / (neck - y)) });
  part.turn("bell", { at, segs, profile: [[0.001, y + (neck - y) * 0.7], [exit * 0.42, y + (neck - y) * 0.66], [exit * 0.8, y + (neck - y) * 0.3], [exit * 0.96, y + 0.005], [exit, y]], colour: "#1d1a19" });
}

/** A thin raised ring round a hull, as light as one can be: two sloping faces that meet at its middle. */
export function ridge(part: Part, r: number, y: number, half: number, out: number, colour: string, segs = 32): void {
  part.turn("white", { profile: [[r, y - half], [r + out, y], [r, y + half]], segs, colour });
}

/** A skin of stiffeners from one radius to another, light and dark by turns: `count` pairs, without a rib's own faces. */
export function flutes(part: Part, r0: number, y0: number, r1: number, y1: number, count: number, colour: string): void {
  const step = 180 / count;
  part.turn("white", { profile: [[r0, y0], [r1, y1]], segs: count * 2, colour: (az) => (Math.floor(((az % 360) + 360) / step) % 2 ? shade(colour, 1.05) : shade(colour, 0.9)) });
}
