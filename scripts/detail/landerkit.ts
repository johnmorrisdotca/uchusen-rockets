// Shapes that the robot landers' painted models share: boxes with leaning sides, boards that face any way, and foil that is not quite flat.
import { facingFrame } from "../../src/model/landerkit.ts";
import { pointOf } from "../../src/model/pieces.ts";
import { cross, unit } from "./craft.ts";
import { along, chance, type Finish, linear, type Part, shade, type V3 } from "./kit.ts";

export const between = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** A box with leaning sides: its four lower corners and its four upper ones, going round the same way. */
export function crate(part: Part, finish: Finish, low: readonly V3[], high: readonly V3[], colour: string, top = colour): void {
  const middle = [0, 1, 2].map((k) => [...low, ...high].reduce((sum, p) => sum + p[k], 0) / 8);
  const face = (points: readonly V3[], paint: string) => {
    const c = [0, 1, 2].map((k) => points.reduce((sum, p) => sum + p[k], 0) / 4);
    part.flat(finish, points, paint, [c[0] - middle[0], c[1] - middle[1], c[2] - middle[2]]);
  };
  for (let i = 0; i < 4; i++) face([low[i], low[(i + 1) % 4], high[(i + 1) % 4], high[i]], colour);
  face(low, colour);
  face(high, top);
}

/** A point on a board: metres along its breadth, up it and proud of its face. */
export type On = (u: number, v: number, w?: number) => V3;
export const onBoard = (at: V3, facing: V3): On => {
  const frame = facingFrame(at, facing);
  return (u, v, w = 0) => pointOf(frame, u, v, w);
};

/** A flat patch on a board, `w` metres proud of its face. Below 0 it looks the other way. */
export function patch(part: Part, finish: Finish, on: On, points: readonly (readonly [number, number])[], colour: string, w: number): void {
  const [o, up] = [on(0, 0), on(0, 0, w < 0 ? -1 : 1)];
  part.flat(finish, points.map(([u, v]) => on(u, v, w)), colour, [up[0] - o[0], up[1] - o[1], up[2] - o[2]]);
}
export const oblong = (u: number, v: number, wide: number, tall: number): [number, number][] => [[u - wide / 2, v - tall / 2], [u + wide / 2, v - tall / 2], [u + wide / 2, v + tall / 2], [u - wide / 2, v + tall / 2]];

/** A slab with any outline, from one depth to another. */
export function slab(part: Part, finish: Finish, on: On, outline: readonly (readonly [number, number])[], from: number, to: number, colour: string): void {
  const mean = (k: 0 | 1) => outline.reduce((sum, p) => sum + p[k], 0) / outline.length;
  const mid = on(mean(0), mean(1), (from + to) / 2);
  const face = (points: V3[]) => {
    const c = [0, 1, 2].map((k) => points.reduce((sum, p) => sum + p[k], 0) / points.length);
    part.flat(finish, points, colour, [c[0] - mid[0], c[1] - mid[1], c[2] - mid[2]]);
  };
  for (const w of [from, to]) face(outline.map(([u, v]) => on(u, v, w)));
  outline.forEach(([u, v], i) => {
    const [s, t] = outline[(i + 1) % outline.length];
    face([on(u, v, from), on(s, t, from), on(s, t, to), on(u, v, to)]);
  });
}

/** Foil over a four-cornered face, creased into small flat pieces. `out` is the way it faces. */
export function crumple(part: Part, finish: Finish, corners: readonly [V3, V3, V3, V3], out: V3, colour: string, across: number, up: number, fold: number, seed: number): void {
  const at = (i: number, j: number): V3 => {
    const inside = i > 0 && i < across && j > 0 && j < up;
    const slip = (k: number, cells: number) => (inside ? (chance(i, j, seed + k) - 0.5) / cells / 1.6 : 0);
    const [s, t] = [i / across + slip(1, across), j / up + slip(2, up)];
    const p = between(between(corners[0], corners[1], s), between(corners[3], corners[2], s), t);
    const by = inside ? (chance(i, j, seed) - 0.3) * fold : 0;
    return [p[0] + out[0] * by, p[1] + out[1] * by, p[2] + out[2] * by];
  };
  for (let i = 0; i < across; i++)
    for (let j = 0; j < up; j++) {
      const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const tone = (k: number) => shade(colour, 0.93 + 0.14 * chance(i, j, seed + 3 + k));
      const halves = (i + j) % 2 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]];
      halves.forEach((points, k) => {
        part.flat(finish, points, tone(k), out);
      });
    }
}

/** A round landing pad: a dish with a flat rim, its foot at `y`. */
export function footpad(part: Part, [x, z]: readonly [number, number], y: number, r: number, tall: number, finish: Finish, colour: string, top = colour, segs = 24): void {
  part.turn(finish, { at: [x, z], segs, profile: [[0.001, y], [r * 0.66, y], [r * 0.94, y + tall * 0.45], [r, y + tall * 0.5], [r, y + tall]], colour });
  part.turn(finish, { at: [x, z], segs, profile: [[r, y + tall], [0.001, y + tall]], colour: top });
}

/** Zigzag bracing from one rod to another and back, each rod given by its two ends. */
export function lattice(part: Part, finish: Finish, a: readonly [V3, V3], b: readonly [V3, V3], cells: number, r: number, colour: string, sides = 4): void {
  strut(part, finish, Array.from({ length: cells + 1 }, (_, i) => between(...(i % 2 ? a : b), i / cells)), r, colour, sides);
}

/** A thin rod or hoop: a pipe whose bends share their corners and whose ends are left open, for the many struts whose ends lie inside something. */
export function strut(part: Part, finish: Finish, points: readonly V3[], r: number, colour: string, sides = 6, r1 = r): void {
  const c = linear(colour);
  const last = points.length - 1;
  const way = (i: number) => unit(along(points[i + 1], points[i], -1));
  const loop = Math.hypot(...along(points[last], points[0], -1)) < 1e-6;
  let v: V3 = [0, 0, 0];
  const rings = points.map((point, i) => {
    const t = unit(along(way(i ? i - 1 : loop ? last - 1 : 0), way(i < last ? i : loop ? 0 : last - 1), 1));
    const from: V3 = i ? v : Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    v = unit(along(from, t, -(from[0] * t[0] + from[1] * t[1] + from[2] * t[2])));
    const w = cross(t, v);
    return Array.from({ length: sides }, (_, k) => {
      const a = (k / sides) * 2 * Math.PI;
      const n = along(along([0, 0, 0], v, Math.cos(a)), w, Math.sin(a));
      return { p: along(point, n, r + ((r1 - r) * i) / last), n, c };
    });
  });
  for (let i = 0; i < last; i++)
    for (let k = 0; k < sides; k++) {
      const m = (k + 1) % sides;
      part.tri(finish, rings[i][k], rings[i][m], rings[i + 1][m]);
      part.tri(finish, rings[i][k], rings[i + 1][m], rings[i + 1][k]);
    }
}

/** A small thruster: a cone that opens along `out`, with a dark mouth. */
export function jet(part: Part, at: V3, out: V3, r: number, long: number, colour = "#8d9096", finish: Finish = "engine-metal"): void {
  const way = unit(out);
  strut(part, finish, [at, along(at, way, long)], r * 0.45, colour, 7, r);
  part.disc("soot", along(at, way, long - 0.004), way, r * 0.98, "#141416", { sides: 7 });
}

/** An engine bell that hangs from `top` to `exit`: its outside, its dark inside and a short neck above. */
export function nozzle(part: Part, [x, z]: readonly [number, number], exit: number, r: number, top: number, colour: string, segs = 16): void {
  const throat = exit + (top - exit) * 0.7;
  const wall = [0, 0.25, 0.55, 1].map((t): [number, number] => [r * (0.3 + 0.7 * (1 - t) ** 0.68), exit + (throat - exit) * t]);
  part.turn("bell", { at: [x, z], segs, profile: [...wall, [r * 0.4, throat + 0.01], [r * 0.4, top]], colour });
  part.turn("bell", { at: [x, z], segs, profile: [[0.001, throat], ...wall.map(([w, y]): [number, number] => [w * 0.97, y]).reverse()], colour: "#241f1d", tone: (_, y) => 1.25 - (0.9 * (y - exit)) / (throat - exit) });
}

/** A round dish open along `facing`, its rim `deep` metres in front of its middle. */
export function dish(part: Part, finish: Finish, centre: V3, facing: V3, r: number, deep: number, colour: string, back = colour, segs = 16): void {
  const n = unit(facing);
  const u = unit(cross(n, Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const v = cross(n, u);
  for (const face of [1, -1]) {
    const c = linear(face > 0 ? colour : back);
    const at = (t: number, i: number) => {
      const a = (i * 2 * Math.PI) / segs;
      const way = along(along([0, 0, 0], u, Math.cos(a)), v, Math.sin(a));
      const lean = (2 * deep * t) / r;
      return { p: along(along(centre, way, r * t), n, deep * t * t + face * 0.003), n: unit(along(along([0, 0, 0], n, face), way, -face * lean)), c };
    };
    for (let i = 0; i < segs; i++) {
      part.tri(finish, at(0, 0), at(0.55, i), at(0.55, (i + 1) % segs));
      part.tri(finish, at(0.55, i), at(1, i), at(1, (i + 1) % segs));
      part.tri(finish, at(0.55, i), at(1, (i + 1) % segs), at(0.55, (i + 1) % segs));
    }
  }
}
