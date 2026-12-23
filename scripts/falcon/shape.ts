// Triangles for the Falcon models: small groups with one paint each, simplified, shaded where they crowd each other, and written as one mesh with one picture. Pure: no clock and no unseeded random number.
import { MeshoptSimplifier } from "meshoptimizer";
import type { V3 } from "../drone/math.ts";
import type { Tri } from "../drone/sources.ts";

await MeshoptSimplifier.ready;

/** A group of triangles with one paint. `hull`: its picture coordinates are where it stands round the hull and up it; otherwise it takes its paint's own patch of the picture. */
export interface Chunk {
  paint: string;
  hull: boolean;
  positions: number[];
  normals: number[];
  indices: number[];
}

export const chunk = (paint: string, hull = false): Chunk => ({ paint, hull, positions: [], normals: [], indices: [] });

/** Source triangles as a group, each point moved by `place`, wound to agree with its own normals, and joined where points and normals are the same. */
export function fromTris(tris: readonly Tri[], paint: string, place: (p: number[], n: number[]) => void, hull = false): Chunk {
  const out = chunk(paint, hull);
  const seen = new Map<string, number>();
  for (const tri of tris) {
    const corners = tri.p.map((point, k) => {
      const p = [...point];
      const n = [...tri.n[k]];
      place(p, n);
      const l = Math.hypot(n[0], n[1], n[2]) || 1;
      return { p, n: n.map((v) => v / l) };
    });
    const [a, b, c] = corners.map((one) => one.p);
    const g = cross(minus(b, a), minus(c, a));
    if (Math.hypot(g[0], g[1], g[2]) < 1e-12) continue;
    const mean = [0, 1, 2].map((k) => corners[0].n[k] + corners[1].n[k] + corners[2].n[k]);
    const ids = corners.map(({ p, n }) => {
      const key = `${p.map((v) => Math.round(v * 2000)).join()}|${n.map((v) => Math.round(v * 40)).join()}`;
      let at = seen.get(key);
      if (at === undefined) {
        at = out.positions.length / 3;
        seen.set(key, at);
        out.positions.push(...p);
        out.normals.push(...n);
      }
      return at;
    });
    if (g[0] * mean[0] + g[1] * mean[1] + g[2] * mean[2] < 0) out.indices.push(ids[0], ids[2], ids[1]);
    else out.indices.push(ids[0], ids[1], ids[2]);
  }
  return out;
}

const minus = (a: readonly number[], b: readonly number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: readonly number[], b: readonly number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Simplified to `ratio` of its triangles, moving no surface by more than `error` metres. */
export function reduced(from: Chunk, ratio: number, error: number): Chunk {
  if (ratio >= 1 || from.indices.length < 30) return from;
  const positions = new Float32Array(from.positions);
  const target = Math.max(3, Math.floor((from.indices.length * ratio) / 3) * 3);
  const [indices] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(from.indices), positions, 3, new Float32Array(from.normals), 3, [0.3, 0.3, 0.3], null, target, error, ["ErrorAbsolute"]);
  const out = chunk(from.paint, from.hull);
  const map = new Map<number, number>();
  for (const v of indices) {
    let at = map.get(v);
    if (at === undefined) {
      at = out.positions.length / 3;
      map.set(v, at);
      for (let c = 0; c < 3; c++) {
        out.positions.push(from.positions[v * 3 + c]);
        out.normals.push(from.normals[v * 3 + c]);
      }
    }
    out.indices.push(at);
  }
  return out;
}

/** The same for something made of flat faces, where every corner is an edge: simplified by its points alone, then shaded again, smooth only where faces meet within 30 degrees. */
export function reducedFlat(from: Chunk, ratio: number, error: number): Chunk {
  const points: number[] = [];
  const at = new Map<string, number>();
  const ids = from.indices.map((v) => {
    const p = from.positions.slice(v * 3, v * 3 + 3);
    const key = p.map((c) => Math.round(c * 1000)).join();
    let id = at.get(key);
    if (id === undefined) {
      id = points.length / 3;
      at.set(key, id);
      points.push(...p);
    }
    return id;
  });
  const target = Math.max(3, Math.floor((ids.length * ratio) / 3) * 3);
  const [kept] = MeshoptSimplifier.simplify(new Uint32Array(ids), new Float32Array(points), 3, target, error, ["ErrorAbsolute"]);
  const faces: { ids: number[]; n: number[]; area: number }[] = [];
  const round = new Map<number, number[]>();
  for (let t = 0; t < kept.length; t += 3) {
    const three = [kept[t], kept[t + 1], kept[t + 2]];
    const [a, b, c] = three.map((v) => points.slice(v * 3, v * 3 + 3));
    const g = cross(minus(b, a), minus(c, a));
    const area = Math.hypot(g[0], g[1], g[2]);
    if (area < 1e-9) continue;
    for (const v of three) round.set(v, [...(round.get(v) ?? []), faces.length]);
    faces.push({ ids: three, n: g.map((v) => v / area), area });
  }
  const out = chunk(from.paint, from.hull);
  const seen = new Map<string, number>();
  for (const face of faces)
    for (const v of face.ids) {
      const sum = [0, 0, 0];
      for (const f of round.get(v) ?? []) if (dot(faces[f].n, face.n) > 0.866) for (let k = 0; k < 3; k++) sum[k] += faces[f].n[k] * faces[f].area;
      const n = unit(sum);
      const key = `${v}|${n.map((c) => Math.round(c * 30)).join()}`;
      let id = seen.get(key);
      if (id === undefined) {
        id = out.positions.length / 3;
        seen.set(key, id);
        out.positions.push(...points.slice(v * 3, v * 3 + 3));
        out.normals.push(...n);
      }
      out.indices.push(id);
    }
  return out;
}

/** A body of revolution, `profile` as [radius, y] going up its outside. Points are shared where the profile runs smoothly and doubled where it turns sharply. */
export function lathe(paint: string, profile: readonly (readonly [number, number])[], segs: number, options: { hull?: boolean; at?: readonly [number, number]; from?: number; to?: number; crease?: number; flip?: boolean } = {}): Chunk {
  const out = chunk(paint, options.hull ?? false);
  const [cx, cz] = options.at ?? [0, 0];
  const a0 = options.from ?? 0;
  const a1 = options.to ?? 2 * Math.PI;
  const cos = Math.cos(((options.crease ?? 35) * Math.PI) / 180);
  const s = options.flip ? -1 : 1;
  const normal = (i: number): [number, number] => {
    const [r0, y0] = profile[i];
    const [r1, y1] = profile[i + 1];
    const l = Math.hypot(r1 - r0, y1 - y0) || 1;
    return [(s * (y1 - y0)) / l, (-s * (r1 - r0)) / l];
  };
  const smooth = (i: number, other: number): [number, number] => {
    const a = normal(i);
    if (other < 0 || other + 1 >= profile.length) return a;
    const b = normal(other);
    if (a[0] * b[0] + a[1] * b[1] < cos) return a;
    const l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1;
    return [(a[0] + b[0]) / l, (a[1] + b[1]) / l];
  };
  for (let i = 0; i + 1 < profile.length; i++) {
    const base = out.positions.length / 3;
    for (const [station, n] of [[i, smooth(i, i - 1)], [i + 1, smooth(i, i + 1)]] as const)
      for (let j = 0; j <= segs; j++) {
        const a = a0 + ((a1 - a0) * j) / segs;
        const [r, y] = profile[station];
        out.positions.push(cx + r * Math.sin(a), y, cz + r * Math.cos(a));
        out.normals.push(n[0] * Math.sin(a), n[1], n[0] * Math.cos(a));
      }
    const row = segs + 1;
    for (let j = 0; j < segs; j++) {
      const [a, b, c, d] = [base + j, base + j + 1, base + row + j, base + row + j + 1];
      if (options.flip) out.indices.push(a, d, b, a, c, d);
      else out.indices.push(a, b, d, a, d, c);
    }
  }
  return out;
}

/** A box between two points: `side` is the way its width runs, `wide` by `deep` metres across. */
export function bar(paint: string, a: V3, b: V3, wide: number, deep: number, side: V3): Chunk {
  const out = chunk(paint);
  const along = unit(minus(b, a));
  const w = unit(minus(side, along.map((v) => v * dot(side, along))));
  const d = cross(along, w);
  const corner = (end: V3, i: number, j: number) => [0, 1, 2].map((k) => end[k] + (w[k] * i * wide) / 2 + (d[k] * j * deep) / 2);
  const quad = (p: number[][]) => {
    const n = unit(cross(minus(p[1], p[0]), minus(p[2], p[0])));
    const base = out.positions.length / 3;
    for (const one of p) {
      out.positions.push(...one);
      out.normals.push(...n);
    }
    out.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const ring: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let k = 0; k < 4; k++) {
    const [p, q] = [ring[k], ring[(k + 1) % 4]];
    quad([corner(a, ...p), corner(a, ...q), corner(b, ...q), corner(b, ...p)]);
  }
  quad([corner(b, -1, -1), corner(b, 1, -1), corner(b, 1, 1), corner(b, -1, 1)]);
  quad([corner(a, -1, 1), corner(a, 1, 1), corner(a, 1, -1), corner(a, -1, -1)]);
  // the winding above is right for one hand of the frame; turn it where the other hand came out
  const middle = [0, 1, 2].map((k) => (a[k] + b[k]) / 2);
  for (let i = 0; i < out.indices.length; i += 6) {
    const v = out.indices[i] * 3;
    const p = out.positions.slice(v, v + 3);
    const q = out.positions.slice(out.indices[i + 2] * 3, out.indices[i + 2] * 3 + 3);
    const n = out.normals.slice(v, v + 3);
    const face = p.map((one, k) => (one + q[k]) / 2 - middle[k]);
    if (dot(face, n) < 0) {
      for (let c = 0; c < 4; c++) for (let k = 0; k < 3; k++) out.normals[v + c * 3 + k] *= -1;
      [out.indices[i + 1], out.indices[i + 2]] = [out.indices[i + 2], out.indices[i + 1]];
      [out.indices[i + 4], out.indices[i + 5]] = [out.indices[i + 5], out.indices[i + 4]];
    }
  }
  return out;
}

const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: readonly number[]) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return a.map((v) => v / l);
};

/** A group turned `deg` degrees round an axis through a point, then moved. */
export function turned(from: Chunk, deg: number, axis: V3 = [0, 1, 0], pivot: V3 = [0, 0, 0], move: V3 = [0, 0, 0]): Chunk {
  const a = (deg * Math.PI) / 180;
  const u = unit(axis);
  const spin = (p: number[]) => {
    const k = cross(u, p);
    const d = dot(u, p) * (1 - Math.cos(a));
    return p.map((v, i) => v * Math.cos(a) + k[i] * Math.sin(a) + u[i] * d);
  };
  const out: Chunk = { ...from, positions: [], normals: [], indices: [...from.indices] };
  for (let i = 0; i < from.positions.length; i += 3) {
    out.positions.push(...spin(minus(from.positions.slice(i, i + 3), pivot)).map((v, k) => v + pivot[k] + move[k]));
    out.normals.push(...spin(from.normals.slice(i, i + 3)));
  }
  return out;
}

/** Only the points its triangles use. */
export function packed(from: Chunk): Chunk {
  const out = chunk(from.paint, from.hull);
  const map = new Map<number, number>();
  for (const v of from.indices) {
    let at = map.get(v);
    if (at === undefined) {
      at = out.positions.length / 3;
      map.set(v, at);
      out.positions.push(...from.positions.slice(v * 3, v * 3 + 3));
      out.normals.push(...from.normals.slice(v * 3, v * 3 + 3));
    }
    out.indices.push(at);
  }
  return out;
}

export const painted = (from: Chunk, paint: string, hull = from.hull): Chunk => ({ ...from, paint, hull });
export const trianglesIn = (chunks: readonly Chunk[]) => chunks.reduce((sum, one) => sum + one.indices.length / 3, 0);

// ---------------------------------------------------------------------------------------------------------------------------------
// Contact shade: how much of the open sky a point sees, among what stands within `reach` metres of it

const LEAF = 6;

export class Shade {
  private tri: Float64Array;
  private order: Uint32Array;
  private boxes: number[] = [];
  private kids: number[] = [];
  private rays: V3[] = [];
  private reach: number;

  constructor(chunks: readonly Chunk[], reach: number, rays = 40) {
    this.reach = reach;
    const count = trianglesIn(chunks);
    this.tri = new Float64Array(count * 9);
    let at = 0;
    for (const one of chunks) for (const i of one.indices) for (let c = 0; c < 3; c++) this.tri[at++] = one.positions[i * 3 + c];
    this.order = Uint32Array.from({ length: count }, (_, i) => i);
    if (count) this.split(0, count);
    // even over the half sphere by its cosine, in a sunflower's spiral
    for (let i = 0; i < rays; i++) {
      const r = Math.sqrt((i + 0.5) / rays);
      const a = i * 2.399963;
      this.rays.push([r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]);
    }
  }

  private split(from: number, to: number): number {
    const id = this.kids.length / 4;
    this.kids.push(from, to, -1, -1);
    const box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (let i = from; i < to; i++)
      for (let k = 0; k < 9; k++) {
        const v = this.tri[this.order[i] * 9 + k];
        box[k % 3] = Math.min(box[k % 3], v);
        box[3 + (k % 3)] = Math.max(box[3 + (k % 3)], v);
      }
    this.boxes.push(...box);
    if (to - from > LEAF) {
      const wide = [0, 1, 2].map((k) => box[3 + k] - box[k]);
      const axis = wide.indexOf(Math.max(...wide));
      const middle = (t: number) => this.tri[t * 9 + axis] + this.tri[t * 9 + 3 + axis] + this.tri[t * 9 + 6 + axis];
      const part = Array.from(this.order.subarray(from, to)).sort((a, b) => middle(a) - middle(b));
      this.order.set(part, from);
      const half = (from + to) >> 1;
      this.kids[id * 4 + 2] = this.split(from, half);
      this.kids[id * 4 + 3] = this.split(half, to);
    }
    return id;
  }

  /** The distance to the first triangle along a ray, or the reach. */
  private hit(o: readonly number[], d: readonly number[]): number {
    let best = this.reach;
    const stack = [0];
    while (stack.length) {
      const id = stack.pop() as number;
      let near = 0;
      let far = best;
      for (let k = 0; k < 3 && near <= far; k++) {
        const inv = 1 / (d[k] || 1e-12);
        const a = (this.boxes[id * 6 + k] - o[k]) * inv;
        const b = (this.boxes[id * 6 + 3 + k] - o[k]) * inv;
        near = Math.max(near, Math.min(a, b));
        far = Math.min(far, Math.max(a, b));
      }
      if (near > far) continue;
      if (this.kids[id * 4 + 2] >= 0) {
        stack.push(this.kids[id * 4 + 2], this.kids[id * 4 + 3]);
        continue;
      }
      for (let i = this.kids[id * 4]; i < this.kids[id * 4 + 1]; i++) {
        const t = this.order[i] * 9;
        const T = this.tri;
        const e1 = [T[t + 3] - T[t], T[t + 4] - T[t + 1], T[t + 5] - T[t + 2]];
        const e2 = [T[t + 6] - T[t], T[t + 7] - T[t + 1], T[t + 8] - T[t + 2]];
        const p = cross(d, e2);
        const det = dot(e1, p);
        if (Math.abs(det) < 1e-12) continue;
        const s = [o[0] - T[t], o[1] - T[t + 1], o[2] - T[t + 2]];
        const u = dot(s, p) / det;
        if (u < 0 || u > 1) continue;
        const q = cross(s, e1);
        const v = dot(d, q) / det;
        if (v < 0 || u + v > 1) continue;
        const far = dot(e2, q) / det;
        if (far > 0.002 && far < best) best = far;
      }
    }
    return best;
  }

  /** 1 in the open, towards 0 in a corner. */
  at(point: readonly number[], normal: readonly number[]): number {
    const n = unit(normal);
    const u = unit(cross(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n));
    const v = cross(n, u);
    const o = point.map((p, k) => p + n[k] * 0.012);
    let open = 0;
    for (const r of this.rays) {
      const d = [0, 1, 2].map((k) => u[k] * r[0] + v[k] * r[1] + n[k] * r[2]);
      open += this.hit(o, d) / this.reach;
    }
    return open / this.rays.length;
  }
}
