// The shapes a detailed rocket part is built from, for the painted look's own models: real ribs, seams, tunnels and engine bells, with the paint in each corner's colour. So a part needs no picture, and one part is one draw for each finish. Metres, Y up, angles in degrees round Y from +Z towards +X, as in src/model.
import { Document, Logger, NodeIO } from "@gltf-transform/core";
import { KHRMeshQuantization } from "@gltf-transform/extensions";
import { quantize } from "@gltf-transform/functions";

export type V3 = readonly [number, number, number];
/** A colour as "#rrggbb", or one worked out from the angle and the height of the middle of a face. */
export type Paint = string | ((az: number, y: number) => string);

/** Each finish: how metal and how rough, and the material's name in src/model/materials.ts, which the 3D view reads, where it is not the finish's own. */
export const FINISH: Readonly<Record<string, readonly [number, number, string?]>> = {
  white: [0, 0.5],
  foam: [0, 0.8],
  soot: [0.2, 0.85],
  steel: [1, 0.4],
  bell: [0.55, 0.42],
  "engine-metal": [0.85, 0.4],
  "gold-foil": [0.9, 0.35],
  polished: [1, 0.07, "engine-pale"],
  satin: [1, 0.36, "engine-pale"],
  blasted: [0.7, 0.52, "engine-metal"],
  crystal: [0.9, 0.1, "glass"],
  kapton: [0.9, 0.32],
  foil: [1, 0.3],
  "silver-blanket": [0.45, 0.4, "foil"],
  "dark-foil": [0.35, 0.42, "kapton"],
  solar: [0.4, 0.22],
};
export type Finish = "white" | "foam" | "soot" | "steel" | "bell" | "engine-metal" | "gold-foil" | "polished" | "satin" | "blasted" | "crystal" | "kapton" | "foil" | "silver-blanket" | "dark-foil" | "solar";

const RAD = Math.PI / 180;
/** `a` moved `by` times along `d`. */
export const along = (a: V3, d: V3, by: number): V3 => [a[0] + d[0] * by, a[1] + d[1] * by, a[2] + d[2] * by];
export const polar = (r: number, y: number, az: number): V3 => [r * Math.sin(az * RAD), y, r * Math.cos(az * RAD)];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const mixed = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const linear = (hex: string): V3 => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as unknown as V3;
/** A colour made lighter (above 1) or darker (below 1). */
export const shade = (hex: string, by: number) => `#${[1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * by))).toString(16).padStart(2, "0")).join("")}`;
/** A steady number from 0 to 1 for a cell, so a part is the same each time it is made. */
export const chance = (a: number, b = 0, c = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Whether an angle is within `half` degrees of one of `centres`. */
export const near = (az: number, centres: readonly number[], half: number) => centres.some((c) => Math.abs(((((az - c) % 360) + 540) % 360) - 180) < half);

interface Corner {
  p: V3;
  n: V3;
  c: V3;
}

export interface Turned {
  /** [radius, y] going up the outside; going down faces inward. */
  profile: readonly (readonly [number, number])[];
  colour: Paint;
  segs?: number;
  at?: readonly [number, number];
  /** It leans this far along x and z for each metre up. */
  lean?: readonly [number, number];
  /** Angles where the paint changes, so its edge is sharp. */
  cuts?: readonly number[];
  /** Heights where the paint changes. */
  rows?: readonly number[];
  /** The tallest a row may be. */
  step?: number;
  /** Lightens or darkens each corner. */
  tone?: (az: number, y: number) => number;
  arc?: readonly [number, number];
}

export class Part {
  private readonly faces = new Map<Finish, Corner[]>();

  /** One triangle, turned to face the way its corners' normals point. */
  tri(finish: Finish, a: Corner, b: Corner, c: Corner): void {
    const face = cross(sub(b.p, a.p), sub(c.p, a.p));
    if (Math.hypot(...face) < 1e-9) return;
    const list = this.faces.get(finish) ?? [];
    this.faces.set(finish, list);
    if (dot(face, a.n) + dot(face, b.n) + dot(face, c.n) >= 0) list.push(a, b, c);
    else list.push(a, c, b);
  }

  /** A flat face, its corners going round. */
  flat(finish: Finish, points: readonly V3[], colour: string, facing?: V3): void {
    let n = unit(cross(sub(points[1], points[0]), sub(points[2], points[0])));
    if (facing && dot(n, facing) < 0) n = [-n[0], -n[1], -n[2]];
    const c = linear(colour);
    for (let i = 1; i + 1 < points.length; i++) this.tri(finish, { p: points[0], n, c }, { p: points[i], n, c }, { p: points[i + 1], n, c });
  }

  /** A body of revolution. */
  turn(finish: Finish, o: Turned): void {
    const [from, to] = o.arc ?? [0, 360];
    const segs = o.segs ?? 48;
    const cuts = (o.cuts ?? []).map((a) => ((((a - from) % 360) + 360) % 360) + from).filter((a) => a > from + 0.01 && a < to - 0.01);
    const azs = [from, to, ...cuts];
    for (let i = 1; i < segs; i++) {
      const a = from + ((to - from) * i) / segs;
      if (!azs.some((b) => Math.abs(a - b) < ((to - from) / segs) * 0.3)) azs.push(a);
    }
    azs.sort((a, b) => a - b);
    // the rows: the profile's own points, the paint's edges and as many between as `step` asks for
    const rows: { r: number; y: number; n0: V3 | null; n1: V3 | null }[] = [];
    const normals = o.profile.slice(1).map(([r1, y1], i): V3 => unit([y1 - o.profile[i][1], -(r1 - o.profile[i][0]), 0]));
    for (let i = 0; i < o.profile.length; i++) {
      const before = normals[i - 1];
      const after = normals[i];
      const soft = before && after && dot(before, after) > 0.86 ? unit([before[0] + after[0], before[1] + after[1], 0]) : null;
      const [r, y] = o.profile[i];
      rows.push({ r, y, n0: soft ?? before ?? null, n1: soft ?? after ?? null });
      if (!after) continue;
      const [r1, y1] = o.profile[i + 1];
      const inner = (o.rows ?? []).filter((v) => (v - y) * (v - y1) < -1e-6).map((v) => (v - y) / (y1 - y));
      const long = Math.hypot(r1 - r, y1 - y);
      const count = o.step ? Math.ceil(long / o.step) : 1;
      for (let k = 1; k < count; k++) if (!inner.some((t) => Math.abs(t - k / count) < 0.3 / count)) inner.push(k / count);
      const next = normals[i + 1];
      const start = soft ?? after;
      const end = next && dot(after, next) > 0.86 ? unit([after[0] + next[0], after[1] + next[1], 0]) : after;
      for (const t of inner.sort((a, b) => a - b)) {
        const n = unit(mixed(start, end, t));
        rows.push({ r: r + (r1 - r) * t, y: y + (y1 - y) * t, n0: n, n1: n });
      }
    }
    const [ax, az0] = o.at ?? [0, 0];
    const [lx, lz] = o.lean ?? [0, 0];
    const corner = (row: { r: number; y: number }, n: V3, az: number, colour: V3): Corner => {
      const [x, , z] = polar(row.r, 0, az);
      const t = o.tone?.(az, row.y) ?? 1;
      const s = Math.sin(az * RAD);
      const c = Math.cos(az * RAD);
      return { p: [x + ax + lx * row.y, row.y, z + az0 + lz * row.y], n: unit([n[0] * s, n[1] - n[0] * (lx * s + lz * c), n[0] * c]), c: [colour[0] * t, colour[1] * t, colour[2] * t] };
    };
    for (let j = 0; j + 1 < rows.length; j++) {
      const [a, b] = [rows[j], rows[j + 1]];
      if (Math.hypot(a.r - b.r, a.y - b.y) < 1e-6 || !a.n1 || !b.n0) continue;
      for (let i = 0; i + 1 < azs.length; i++) {
        const [u, v] = [azs[i], azs[i + 1]];
        const colour = linear(typeof o.colour === "string" ? o.colour : o.colour((u + v) / 2, (a.y + b.y) / 2));
        const [p, q, r, s] = [corner(a, a.n1, u, colour), corner(a, a.n1, v, colour), corner(b, b.n0, v, colour), corner(b, b.n0, u, colour)];
        this.tri(finish, p, q, r);
        this.tri(finish, p, r, s);
      }
    }
  }

  /** Ribs up a skin that goes from one radius to another: `out` metres proud, each `share` of its pitch wide. */
  ribs(finish: Finish, r0: number, y0: number, r1: number, y1: number, count: number, out: number, colour: Paint, share = 0.5, arc: readonly [number, number] = [0, 360]): void {
    const pitch = (arc[1] - arc[0]) / count;
    for (let i = 0; i < count; i++) {
      const mid = arc[0] + (i + 0.5) * pitch;
      const foot = (pitch * share) / 2;
      const top = foot * 0.55;
      const paint = typeof colour === "string" ? colour : colour(mid, (y0 + y1) / 2);
      const p = (r: number, y: number, az: number) => polar(r, y, az);
      const lines = [[mid - foot, 0], [mid - top, out], [mid + top, out], [mid + foot, 0]] as const;
      for (let k = 0; k < 3; k++) {
        const [a, b] = [lines[k], lines[k + 1]];
        this.flat(finish, [p(r0 + a[1], y0, a[0]), p(r0 + b[1], y0, b[0]), p(r1 + b[1], y1, b[0]), p(r1 + a[1], y1, a[0])], paint, polar(1, 0, mid + (k - 1) * 40));
      }
      this.flat(finish, lines.map(([az, h]) => p(r1 + h, y1, az)), paint, [0, 1, 0]);
      this.flat(finish, lines.map(([az, h]) => p(r0 + h, y0, az)), paint, [0, -1, 0]);
    }
  }

  /** A raised ring round a hull. */
  band(finish: Finish, r: number, y0: number, y1: number, out: number, colour: Paint, extra: Partial<Turned> = {}): void {
    this.turn(finish, { profile: [[r, y0], [r + out, y0], [r + out, y1], [r, y1]], colour, ...extra });
  }

  /** A closed box between two points, `wide` across `side` and `deep` the other way. */
  beam(finish: Finish, a: V3, b: V3, wide: number, deep: number, side: V3, colour: string, taper = 1): void {
    const along = unit(sub(b, a));
    const v = unit(sub(side, [along[0] * dot(side, along), along[1] * dot(side, along), along[2] * dot(side, along)]));
    const w = cross(along, v);
    const at = (o: V3, i: number, j: number, s: number): V3 => [0, 1, 2].map((k) => o[k] + v[k] * i * wide * 0.5 * s + w[k] * j * deep * 0.5 * s) as unknown as V3;
    const ring = (o: V3, s: number) => [at(o, -1, -1, s), at(o, 1, -1, s), at(o, 1, 1, s), at(o, -1, 1, s)];
    const [p, q] = [ring(a, 1), ring(b, taper)];
    const mid = mixed(a, b, 0.5);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const face = [p[i], p[j], q[j], q[i]];
      this.flat(finish, face, colour, sub(mixed(mixed(p[i], q[i], 0.5), mixed(p[j], q[j], 0.5), 0.5), mid));
    }
    this.flat(finish, p, colour, sub(a, b));
    this.flat(finish, q, colour, sub(b, a));
  }

  /** A cable tunnel or a feed line's cover up a hull, with its ends sloped in. */
  tunnel(finish: Finish, r0: number, y0: number, r1: number, y1: number, az: number, wide: number, deep: number, colour: string, slope = deep): void {
    const half = (r: number) => (wide / 2 / r) / RAD;
    const at = (r: number, y: number, side: number, up: number, squeeze: number) => polar(r + (up ? deep : -0.03), y, az + side * half(r) * squeeze);
    const run = y1 - y0;
    const rAt = (y: number) => r0 + ((r1 - r0) * (y - y0)) / run;
    const [f, g] = [y0 + slope, y1 - slope];
    const low = [at(r0, y0, -1, 0, 1), at(r0, y0, 1, 0, 1), at(r1, y1, 1, 0, 1), at(r1, y1, -1, 0, 1)];
    const top = [at(rAt(f), f, -1, 1, 0.7), at(rAt(f), f, 1, 1, 0.7), at(rAt(g), g, 1, 1, 0.7), at(rAt(g), g, -1, 1, 0.7)];
    const out = polar(1, 0, az);
    this.flat(finish, top, colour, out);
    this.flat(finish, [low[0], low[1], top[1], top[0]], colour, [out[0] * 0.2, -1, out[2] * 0.2]);
    this.flat(finish, [low[2], low[3], top[3], top[2]], colour, [out[0] * 0.2, 1, out[2] * 0.2]);
    this.flat(finish, [low[1], low[2], top[2], top[1]], colour, polar(1, 0, az + 60));
    this.flat(finish, [low[3], low[0], top[0], top[3]], colour, polar(1, 0, az - 60));
  }

  /** A round rod or a pipe through some points. */
  pipe(finish: Finish, points: readonly V3[], r: number, colour: string, sides = 8, r1 = r): void {
    const c = linear(colour);
    for (let i = 0; i + 1 < points.length; i++) {
      const [a, b] = [points[i], points[i + 1]];
      const along = unit(sub(b, a));
      const v = unit(cross(along, Math.abs(along[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      const w = cross(along, v);
      const ring = (o: V3, rad: number) =>
        Array.from({ length: sides }, (_, k): Corner => {
          const t = (k / sides) * 2 * Math.PI;
          const n = [0, 1, 2].map((d) => v[d] * Math.cos(t) + w[d] * Math.sin(t)) as unknown as V3;
          return { p: [o[0] + n[0] * rad, o[1] + n[1] * rad, o[2] + n[2] * rad], n, c };
        });
      const radius = (k: number) => r + ((r1 - r) * k) / (points.length - 1);
      const [p, q] = [ring(a, radius(i)), ring(b, radius(i + 1))];
      for (let k = 0; k < sides; k++) {
        const m = (k + 1) % sides;
        this.tri(finish, p[k], p[m], q[m]);
        this.tri(finish, p[k], q[m], q[k]);
      }
      if (i === 0) this.flat(finish, p.map((x) => x.p), colour, sub(a, b));
      if (i + 2 === points.length) this.flat(finish, q.map((x) => x.p), colour, sub(b, a));
    }
  }

  /** A ball, smooth all round. */
  ball(finish: Finish, centre: V3, r: number, colour: Paint, segs = 64, extra: Partial<Turned> = {}): void {
    const half = segs / 2;
    this.turn(finish, { profile: Array.from({ length: half + 1 }, (_, i): [number, number] => [Math.max(0.0005, r * Math.sin((i / half) * Math.PI)), centre[1] - r * Math.cos((i / half) * Math.PI)]), at: [centre[0], centre[2]], segs, colour, ...extra });
  }

  /** A flat round plate standing across `facing`, or a ring when `inner` is given. Each of its wedges can lean its own way, so a cut glass catches the light in pieces: `lean` is how far, `turn` where the first begins. */
  disc(finish: Finish, centre: V3, facing: V3, r: number, colour: string | ((wedge: number) => string), o: { sides?: number; inner?: number; wedges?: number; lean?: number; turn?: number } = {}): void {
    const n = unit(facing);
    const v = unit(cross(n, Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const w = cross(n, v);
    const sides = o.sides ?? 12;
    const wedges = o.wedges ?? 1;
    const at = (a: number, by: number): V3 => along(along(centre, v, Math.cos(a) * by), w, Math.sin(a) * by);
    for (let i = 0; i < sides; i++) {
      const wedge = Math.floor((i * wedges) / sides);
      const start = (o.turn ?? 0) * RAD;
      const [a, b] = [start + (i / sides) * 2 * Math.PI, start + ((i + 1) / sides) * 2 * Math.PI];
      const mid = start + ((wedge + 0.5) / wedges) * 2 * Math.PI;
      const tilt = o.lean ?? 0;
      const normal = unit(along(along(n, v, Math.cos(mid) * tilt), w, Math.sin(mid) * tilt));
      const c = linear(typeof colour === "string" ? colour : colour(wedge));
      const corner = (p: V3): Corner => ({ p, n: normal, c });
      if (o.inner) {
        this.tri(finish, corner(at(a, o.inner)), corner(at(a, r)), corner(at(b, r)));
        this.tri(finish, corner(at(a, o.inner)), corner(at(b, r)), corner(at(b, o.inner)));
      } else this.tri(finish, corner(centre), corner(at(a, r)), corner(at(b, r)));
    }
  }

  /** An egg shape: a pump, a tank, a pod. */
  egg(finish: Finish, centre: V3, size: V3, colour: string, across = 10, up = 6): void {
    const c = linear(colour);
    const at = (i: number, j: number): Corner => {
      const [a, b] = [(i / across) * 2 * Math.PI, (j / up - 0.5) * Math.PI];
      const d: V3 = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
      return { p: [centre[0] + d[0] * size[0], centre[1] + d[1] * size[1], centre[2] + d[2] * size[2]], n: unit([d[0] / size[0], d[1] / size[1], d[2] / size[2]]), c };
    };
    for (let i = 0; i < across; i++)
      for (let j = 0; j < up; j++) {
        this.tri(finish, at(i, j), at(i + 1, j), at(i + 1, j + 1));
        this.tri(finish, at(i, j), at(i + 1, j + 1), at(i, j + 1));
      }
  }

  /** A fin or a plate standing out from the axis: its outline as [out from the axis, y], thin at `edge` and thick at the root. */
  fin(finish: Finish, az: number, outline: readonly (readonly [number, number])[], thick: number, colour: string, edge = 0.4): void {
    const side = polar(1, 0, az + 90);
    const far = Math.max(...outline.map(([r]) => r));
    const root = Math.min(...outline.map(([r]) => r));
    const at = ([r, y]: readonly [number, number], s: number): V3 => {
      const t = (thick / 2) * (1 + (edge - 1) * ((r - root) / (far - root || 1)));
      const p = polar(r, y, az);
      return [p[0] + side[0] * s * t, y, p[2] + side[2] * s * t];
    };
    for (const s of [1, -1]) this.flat(finish, outline.map((o) => at(o, s)), colour, [side[0] * s, 0, side[2] * s]);
    const [cr, cy] = [outline.reduce((sum, o) => sum + o[0], 0) / outline.length, outline.reduce((sum, o) => sum + o[1], 0) / outline.length];
    outline.forEach((o, i) => {
      const next = outline[(i + 1) % outline.length];
      const out = polar((o[0] + next[0]) / 2 - cr, 0, az);
      this.flat(finish, [at(o, 1), at(next, 1), at(next, -1), at(o, -1)], colour, [out[0], (o[1] + next[1]) / 2 - cy, out[2]]);
    });
  }

  /** An engine: a curved bell with a lip and hoops, its hot inside, the chamber, a pump and its pipes. `length` is from the lip to the top of the engine. */
  engine(o: { at: readonly [number, number]; y: number; exit: number; length: number; colour?: string; hoops?: number; collar?: number; neck?: number; segs?: number; pump?: boolean; inside?: string; face?: number; metal?: string }): void {
    const { at, y, exit, length } = o;
    const colour = o.colour ?? "#3a3b40";
    const metal = o.metal ?? "#8d9096";
    const segs = o.segs ?? 28;
    const neck = y + length * (o.neck ?? 0.62);
    const throat = exit * 0.3;
    const steps = 8;
    const curve = (inset: number) =>
      Array.from({ length: steps + 1 }, (_, i): [number, number] => {
        const t = 1 - i / steps;
        return [throat + (exit - throat) * t ** 0.68 - inset, y + (neck - y) * (1 - t)];
      });
    const inside = o.inside ?? "#241f1d";
    this.turn("bell", { at, segs, profile: curve(0), colour, tone: (_, h) => 0.8 + 0.35 * ((h - y) / (neck - y)) });
    this.turn("bell", { at, segs, profile: [...curve(exit * 0.03)].reverse(), colour: inside, tone: (_, h) => 1.25 - 0.95 * ((h - y) / (neck - y)) });
    this.turn("bell", { at, segs, profile: [[exit * 0.97, y], [exit, y]], colour });
    this.turn("bell", { at, segs: 12, profile: [[0.001, neck - 0.02], [throat, neck - 0.02]], colour: "#0c0b0b" });
    const radius = (h: number) => throat + (exit - throat) * (1 - (h - y) / (neck - y)) ** 0.68;
    for (let i = 0; i < (o.hoops ?? 3); i++) {
      const h = y + (neck - y) * (0.02 + 0.2 * i);
      this.turn("bell", { at, segs, profile: [[radius(h) - 0.004, h], [radius(h) + exit * 0.035, h + exit * 0.02], [radius(h + exit * 0.07) - 0.004, h + exit * 0.07]], colour: shade(colour, 1.25) });
    }
    if (o.collar) {
      const h = y + (neck - y) * o.collar;
      const [r, w] = [radius(h), exit * 0.13];
      this.turn("engine-metal", { at, segs, profile: [[radius(h - w) * 0.995, h - w], [r + w * 0.9, h - w * 0.6], [r + w * 1.1, h], [r + w * 0.7, h + w * 0.7], [radius(h + w) * 0.995, h + w]], colour: metal });
    }
    const top = y + length;
    const chamber = exit * 0.42;
    this.turn("engine-metal", { at, segs: 16, profile: [[throat, neck], [chamber, neck + (top - neck) * 0.35], [chamber, neck + (top - neck) * 0.72], [chamber * 1.18, neck + (top - neck) * 0.74], [chamber * 1.18, neck + (top - neck) * 0.86], [chamber * 0.5, top]], colour: metal });
    if (o.pump === false) return;
    const face = o.face ?? 0;
    const place = (r: number, h: number, az: number): V3 => {
      const p = polar(r, h, az);
      return [p[0] + at[0], h, p[2] + at[1]];
    };
    const mid = neck + (top - neck) * 0.4;
    this.pipe("engine-metal", [place(exit * 0.72, mid - exit * 0.4, face), place(exit * 0.72, top - exit * 0.05, face)], exit * 0.2, shade(metal, 0.8), 10);
    this.pipe("engine-metal", [place(exit * 0.72, mid - exit * 0.3, face), place(radius(neck - exit * 0.55) + exit * 0.12, neck - exit * 0.55, face + 25)], exit * 0.09, shade(metal, 0.7), 6);
    this.pipe("engine-metal", [place(exit * 0.72, top - exit * 0.12, face), place(chamber, top - exit * 0.12, face + 40)], exit * 0.08, metal, 6);
    this.pipe("engine-metal", [place(exit * 0.62, top - exit * 0.1, face + 180), place(exit * 0.62, neck - exit * 0.1, face + 180), place(throat * 1.2, neck - exit * 0.2, face + 180)], exit * 0.06, shade(metal, 0.9), 6);
  }

  /** A thin dark line round a hull, where two sections meet. */
  seam(r: number, y: number, colour: string, wide = 0.05, extra: Partial<Turned> = {}): void {
    this.turn("white", { profile: [[r + 0.006, y - wide / 2], [r + 0.006, y + wide / 2]], colour, ...extra });
  }

  /** Small raised boxes round a hull: covers, vents, brackets. */
  boxes(finish: Finish, r: number, y: number, azs: readonly number[], wide: number, tall: number, deep: number, colour: string): void {
    for (const az of azs) this.beam(finish, polar(r + deep / 2 - 0.02, y - tall / 2, az), polar(r + deep / 2 - 0.02, y + tall / 2, az), wide, deep, polar(1, 0, az + 90), colour);
  }

  /** Moves everything made so far up. */
  lift(by: number): void {
    for (const [finish, list] of this.faces) this.faces.set(finish, list.map((corner) => ({ ...corner, p: [corner.p[0], corner.p[1] + by, corner.p[2]] })));
  }

  get triangles(): number {
    return [...this.faces.values()].reduce((sum, list) => sum + list.length / 3, 0);
  }

  /** Its lowest and highest point, and how far it reaches from the axis along x or z. */
  get size(): { from: number; to: number; reach: number } {
    const points = [...this.faces.values()].flatMap((list) => list.map(({ p }) => p));
    return points.reduce((box, p) => ({ from: Math.min(box.from, p[1]), to: Math.max(box.to, p[1]), reach: Math.max(box.reach, Math.abs(p[0]), Math.abs(p[2])) }), { from: Infinity, to: -Infinity, reach: 0 });
  }

  /** The bytes of its .glb. */
  async glb(title: string, changes: string): Promise<Uint8Array> {
    const document = new Document().setLogger(new Logger(Logger.Verbosity.WARN));
    document.createExtension(KHRMeshQuantization).setRequired(true);
    const buffer = document.createBuffer();
    const mesh = document.createMesh("part");
    for (const [finish, corners] of this.faces) {
      const found = new Map<string, number>();
      const [position, normal, colour, index]: number[][] = [[], [], [], []];
      for (const { p, n, c } of corners) {
        const key = [...p.map((v) => Math.round(v * 5000)), ...n.map((v) => Math.round(v * 100)), ...c.map((v) => Math.round(v * 255))].join();
        let i = found.get(key);
        if (i === undefined) {
          i = found.size;
          found.set(key, i);
          position.push(...p);
          normal.push(...n);
          colour.push(...c.map((v) => Math.max(0, Math.min(1, v))));
        }
        index.push(i);
      }
      const [metal, rough, name] = FINISH[finish];
      const material = document.createMaterial(name ?? finish).setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(metal).setRoughnessFactor(rough);
      const accessor = (type: "VEC3" | "SCALAR", array: Float32Array<ArrayBuffer> | Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>) => document.createAccessor().setType(type).setArray(array).setBuffer(buffer);
      mesh.addPrimitive(
        document
          .createPrimitive()
          .setMaterial(material)
          .setIndices(accessor("SCALAR", found.size > 65535 ? new Uint32Array(index) : new Uint16Array(index)))
          .setAttribute("POSITION", accessor("VEC3", new Float32Array(position)))
          .setAttribute("NORMAL", accessor("VEC3", new Float32Array(normal)))
          .setAttribute("COLOR_0", accessor("VEC3", new Float32Array(colour))),
      );
    }
    document.createScene().addChild(document.createNode("part").setMesh(mesh));
    const asset = document.getRoot().getAsset();
    asset.generator = "uchusen-rockets";
    asset.extras = { title, author: "uchusen-rockets", license: "MIT", source: "https://github.com/johnmorrisdotca/uchusen-rockets", changes };
    await document.transform(quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8 }));
    return new NodeIO().registerExtensions([KHRMeshQuantization]).writeBinary(document);
  }
}
