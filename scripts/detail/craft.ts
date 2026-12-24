// What the crew and cargo craft's models share: paint laid on a curved hull, lines that follow it, round fittings, dishes and solar wings.
import { radiusAt } from "../../src/model/pieces.ts";
import { along, chance, type Finish, linear, type Part, polar, shade, type V3 } from "./kit.ts";

/** A hull's outside as [radius, y] points going up. */
export type Hull = readonly (readonly [number, number])[];

const RAD = Math.PI / 180;
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** The way out of a hull at a height: how far across and how far up. */
function slope(hull: Hull, y: number): readonly [number, number] {
  const i = Math.max(0, hull.findIndex(([, top], k) => k > 0 && y <= top) - 1);
  const [[r0, y0], [r1, y1]] = [hull[i], hull[i + 1]];
  const long = Math.hypot(r1 - r0, y1 - y0) || 1;
  return [(y1 - y0) / long, (r0 - r1) / long];
}

/** A point on a hull, `lift` metres proud of it, and the way out there. */
export function onHull(hull: Hull, az: number, y: number, lift = 0): { p: V3; n: V3 } {
  const [out, up] = slope(hull, y);
  const n = polar(out, up, az);
  return { p: along(polar(radiusAt(hull, y), y, az), n, lift), n };
}

export interface Decal {
  az: number;
  /** The height of its middle. */
  y: number;
  /** Metres round the hull and metres up. */
  wide: number;
  tall: number;
  colour: string;
  /** How much of each half is rounded off: 0 is square, 1 an ellipse. */
  round?: number;
  /** How far its top leans round the hull, in metres. */
  skew?: number;
  lift?: number;
  cols?: number;
}

/** A patch of paint, a cover or a window laid on a hull and bent with it. */
export function decal(part: Part, finish: Finish, hull: Hull, o: Decal): void {
  const round = o.round ?? 0;
  const steps = round ? [-1, -1 + round * 0.13, -1 + round * 0.5, 0, 1 - round * 0.5, 1 - round * 0.13, 1] : [-1, 0, 1];
  const cols = o.cols ?? 4;
  const c = linear(o.colour);
  const half = (t: number) => (o.wide / 2) * (1 - round * (1 - Math.sqrt(Math.max(0, 1 - Math.max(0, (Math.abs(t) - 1 + round) / (round || 1)) ** 2))));
  const at = (t: number, k: number) => {
    const y = o.y + (o.tall / 2) * t;
    const u = ((2 * k) / cols - 1) * half(t) + ((o.skew ?? 0) * t) / 2;
    const { p, n } = onHull(hull, o.az + u / radiusAt(hull, y) / RAD, y, o.lift ?? 0.01);
    return { p, n, c };
  };
  for (let j = 0; j + 1 < steps.length; j++)
    for (let k = 0; k < cols; k++) {
      part.tri(finish, at(steps[j], k), at(steps[j], k + 1), at(steps[j + 1], k + 1));
      part.tri(finish, at(steps[j], k), at(steps[j + 1], k + 1), at(steps[j + 1], k));
    }
}

/** A cable or a rail that follows a hull through [angle, y] points. */
export function cable(part: Part, finish: Finish, hull: Hull, points: readonly (readonly [number, number])[], r: number, colour: string, lift = r * 0.6, sides = 5): void {
  const path: V3[] = [];
  points.forEach(([az, y], i) => {
    if (!i) {
      path.push(onHull(hull, az, y, lift).p);
      return;
    }
    const [a, b] = points[i - 1];
    const count = Math.max(1, Math.ceil(Math.max(Math.abs(az - a) / 9, Math.abs(y - b) / 0.35)));
    for (let k = 1; k <= count; k++) path.push(onHull(hull, a + ((az - a) * k) / count, b + ((y - b) * k) / count, lift).p);
  });
  part.pipe(finish, path, r, colour, sides);
}

/** A thin line round a hull, where two sheets or blankets meet. */
export function ring(part: Part, finish: Finish, hull: Hull, y: number, wide: number, colour: string, segs = 72, lift = 0.006): void {
  const [low, high] = [onHull(hull, 0, y - wide / 2, lift).p, onHull(hull, 0, y + wide / 2, lift).p];
  part.turn(finish, { profile: [[low[2], low[1]], [high[2], high[1]]], colour, segs });
}

/** A thin line up a hull. It is straight between two heights, so a curved hull needs it in pieces. */
export function upright(part: Part, finish: Finish, hull: Hull, az: number, y0: number, y1: number, wide: number, colour: string, lift = 0.006): void {
  decal(part, finish, hull, { az, y: (y0 + y1) / 2, wide, tall: y1 - y0, colour, cols: 1, lift });
}

/** Small round heads on a hull: bolts, vents and pads. */
export function dots(part: Part, finish: Finish, hull: Hull, azs: readonly number[], y: number, r: number, colour: string, sides = 5, lift = 0.012): void {
  for (const az of azs) {
    const { p, n } = onHull(hull, az, y, lift);
    part.disc(finish, p, n, r, colour, { sides });
  }
}

/** Angles spread evenly round a hull. */
export const round = (count: number, from = 0, arc = 360): number[] => Array.from({ length: count }, (_, i) => from + (i * arc) / count);

/** A small thruster: a cone opening along `out`, dark inside. */
export function thruster(part: Part, at: V3, out: V3, r: number, long: number, colour = "#8d9096", finish: Finish = "engine-metal"): void {
  const way = unit(out);
  part.pipe(finish, [at, along(at, way, long)], r * 0.45, colour, 8, r);
  part.disc("soot", along(at, way, long + 0.002), way, r * 0.86, "#141416", { sides: 8 });
}

/** A round dish open along `facing`, its rim `deep` metres in front of its middle. */
export function bowl(part: Part, finish: Finish, centre: V3, facing: V3, r: number, deep: number, colour: string, back = colour): void {
  const n = unit(facing);
  const u = unit(cross(n, Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const v = cross(n, u);
  const at = (ring: number, a: number, off: number): V3 => along(along(along(centre, u, Math.cos(a) * r * ring), v, Math.sin(a) * r * ring), n, deep * ring * ring + off);
  const rings = [0, 0.4, 0.75, 1];
  for (let i = 0; i < 20; i++) {
    const [a, b] = [(i * Math.PI) / 10, ((i + 1) * Math.PI) / 10];
    for (let k = 0; k < 3; k++)
      for (const face of [1, -1]) {
        const points = [at(rings[k], a, face * 0.004), at(rings[k + 1], a, face * 0.004), at(rings[k + 1], b, face * 0.004), at(rings[k], b, face * 0.004)];
        part.flat(finish, k ? points : points.slice(0, 3), face > 0 ? colour : back, [n[0] * face, n[1] * face, n[2] * face]);
      }
  }
}

export interface Wing {
  /** The middle of its inner edge. */
  root: V3;
  /** The way it reaches and the way its breadth runs. */
  out: V3;
  up: V3;
  /** The way its cells face. */
  lit: V3;
  long: number;
  chord: number;
  panels: number;
  /** Cells in each panel, along the wing and across it. */
  cells: readonly [number, number];
  cell: string;
  line: string;
  back: string;
  /** Room between two panels, a line's width and the panel's own thickness. */
  gap?: number;
  rule?: number;
  thick?: number;
}

/** A solar wing of flat panels end to end: cells on the lit side, a plain back and edges. */
export function wing(part: Part, o: Wing): void {
  const [out, up, lit] = [unit(o.out), unit(o.up), unit(o.lit)];
  const [gap, thick] = [o.gap ?? 0.04, o.thick ?? 0.04];
  const pitch = o.long / o.panels;
  for (let i = 0; i < o.panels; i++) {
    const [a, b] = [along(o.root, out, i * pitch + gap / 2), along(o.root, out, (i + 1) * pitch - gap / 2)];
    part.beam("engine-metal", a, b, o.chord, thick, up, o.back);
    const [run, rule] = [pitch - gap, o.rule ?? 0.02];
    // a point on the lit face: along the panel, across it and `lift` proud, so the lines clear the cells from any distance
    const at = (u: number, v: number, lift: number) => along(along(along(a, out, u), up, v - o.chord / 2), lit, thick / 2 + lift);
    const box = (finish: Finish, u0: number, u1: number, v0: number, v1: number, lift: number, colour: string) => part.flat(finish, [at(u0, v0, lift), at(u1, v0, lift), at(u1, v1, lift), at(u0, v1, lift)], colour, lit);
    box("solar", 0, run, 0, o.chord, 0.004, o.cell);
    for (let k = 0; k <= o.cells[0]; k++) box("engine-metal", (k * (run - rule)) / o.cells[0], (k * (run - rule)) / o.cells[0] + rule, 0, o.chord, 0.013, o.line);
    for (let k = 0; k <= o.cells[1]; k++) box("engine-metal", 0, run, (k * (o.chord - rule)) / o.cells[1], (k * (o.chord - rule)) / o.cells[1] + rule, 0.014, o.line);
  }
}

/** The hull's colour in tiles, each a little lighter or darker: `rows` are the heights where a tile ends. */
export const tiles = (colour: string, wide: number, rows: readonly number[], amount: number, seed: (col: number, row: number) => number) => (az: number, y: number) => shade(colour, 1 - amount / 2 + amount * seed(Math.floor((((az % 360) + 360) % 360) / wide), rows.filter((v) => v < y).length));

/** A skin over rows of points, each row as long as the next: `paint` gives a cell its finish and colour, or nothing for a hole. It is smooth, but an edge of more than about 50 degrees stays sharp. It faces away from `inside`, a point for each row. */
export function skin(part: Part, rows: readonly (readonly V3[])[], inside: (row: number) => V3, paint: (row: number, col: number, mid: V3) => readonly [Finish, string] | null, closed = false): void {
  const [high, wide] = [rows.length - 1, rows[0].length - 1];
  const less = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const middle = (j: number, i: number): V3 => [0, 1, 2].map((k) => (rows[j][i][k] + rows[j][i + 1][k] + rows[j + 1][i][k] + rows[j + 1][i + 1][k]) / 4) as unknown as V3;
  const faces = Array.from({ length: high }, (_, j) =>
    Array.from({ length: wide }, (_, i) => {
      const n = cross(less(rows[j + 1][i + 1], rows[j][i]), less(rows[j + 1][i], rows[j][i + 1]));
      return dot(n, less(middle(j, i), inside(j))) < 0 ? ([-n[0], -n[1], -n[2]] as V3) : n;
    }),
  );
  const normal = (j: number, i: number, own: V3): V3 => {
    const sum = [0, 0, 0];
    for (const a of [j - 1, j]) for (const b of [i - 1, i]) {
      const n = faces[a]?.[closed ? (b + wide) % wide : b];
      if (n && dot(unit(n), own) > 0.64) for (let k = 0; k < 3; k++) sum[k] += n[k];
    }
    return unit(sum as unknown as V3);
  };
  for (let j = 0; j < high; j++)
    for (let i = 0; i < wide; i++) {
      const fill = paint(j, i, middle(j, i));
      if (!fill) continue;
      const [own, c] = [unit(faces[j][i]), linear(fill[1])];
      const at = (a: number, b: number) => ({ p: rows[a][b], n: normal(a, b, own), c });
      const [p, q, r, s] = [at(j, i), at(j, i + 1), at(j + 1, i + 1), at(j + 1, i)];
      part.tri(fill[0], p, q, r);
      part.tri(fill[0], p, r, s);
    }
}

/** Cloth over a hull: a plain finish whose light is broken by soft folds. */
export function blanket(part: Part, finish: Finish, hull: Hull, colour: (az: number, y: number) => string, segs: number, step: number, fold: number, seed: number, [x, z]: readonly [number, number] = [0, 0]): void {
  const heights = hull.flatMap(([, y], i) => {
    const next = hull[i + 1]?.[1];
    const count = next === undefined ? 1 : Math.max(1, Math.round((next - y) / step));
    return Array.from({ length: count }, (_, k) => (next === undefined ? y : y + ((next - y) * k) / count));
  });
  const corner = (i: number, j: number, c: V3) => {
    const at = (k: number) => chance(i % segs, j, seed + k) - 0.5;
    const { p, n } = onHull(hull, (i * 360) / segs, heights[j]);
    return { p: [p[0] + x, p[1], p[2] + z] as V3, n: unit(along(along(n, polar(1, 0, (i * 360) / segs + 90), at(0) * fold), [0, 1, 0], at(1) * fold)), c };
  };
  for (let j = 0; j + 1 < heights.length; j++)
    for (let i = 0; i < segs; i++) {
      const c = linear(colour(((i + 0.5) * 360) / segs, (heights[j] + heights[j + 1]) / 2));
      const [p, q, r, s] = [corner(i, j, c), corner(i + 1, j, c), corner(i + 1, j + 1, c), corner(i, j + 1, c)];
      if ((i + j) % 2) {
        part.tri(finish, p, q, r);
        part.tri(finish, p, r, s);
      } else {
        part.tri(finish, p, q, s);
        part.tri(finish, q, r, s);
      }
    }
}
