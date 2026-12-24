// The one picture a Falcon model wears: a strip for the hull, laid out by where a point stands round it and up it, and beside it a patch for each other paint. Made by arithmetic from a seed, so the same rocket gives the same picture. No mark, name or flag is in it.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

export interface Paint {
  /** sRGB, 0 to 255. */
  colour: readonly [number, number, number];
  metal: number;
  rough: number;
  /** How much its tone wanders, 0 to 255. */
  mottle?: number;
}

/** One point of the hull: its colour, how rough it is and how much it is metal. */
export interface Spot {
  r: number;
  g: number;
  b: number;
  rough: number;
  metal: number;
}

export type HullPainter = (azimuth: number, y: number, spot: Spot) => void;

/** The hull strip runs this much past a full turn on each side, so a triangle over the join finds its picture. */
export const OVERLAP = (9 * Math.PI) / 180;
const TURN = 2 * Math.PI;

const lattice = (x: number, y: number, seed: number): number => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

/** Smooth noise from 0 to 1. `wrap`: the count of cells across after which it repeats, so it meets itself round a hull. */
export function noise(x: number, y: number, seed: number, wrap = 0): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const w = (v: number) => (wrap ? ((v % wrap) + wrap) % wrap : v);
  const a = lattice(w(ix), iy, seed);
  const b = lattice(w(ix + 1), iy, seed);
  const c = lattice(w(ix), iy + 1, seed);
  const d = lattice(w(ix + 1), iy + 1, seed);
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
}

/** Noise round a hull: `round` cells in a turn and `up` cells a metre, over three octaves. */
export const hullNoise = (azimuth: number, y: number, round: number, up: number, seed: number): number => {
  let sum = 0;
  let share = 0.57;
  for (let k = 0; k < 3; k++) {
    const n = round * 2 ** k;
    sum += share * noise((azimuth / TURN) * n, y * up * 2 ** k, seed + k, n);
    share /= 2;
  }
  return Math.min(1, sum);
};

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ramp = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Lays a colour over a spot. */
export function lay(spot: Spot, colour: readonly [number, number, number], cover: number, rough?: number, metal?: number): void {
  const t = Math.min(1, Math.max(0, cover));
  spot.r = mix(spot.r, colour[0], t);
  spot.g = mix(spot.g, colour[1], t);
  spot.b = mix(spot.b, colour[2], t);
  if (rough !== undefined) spot.rough = mix(spot.rough, rough, t);
  if (metal !== undefined) spot.metal = mix(spot.metal, metal, t);
}
/** The shorter way round between two azimuths. */
export const apart = (a: number, b: number) => {
  const d = Math.abs(a - b) % TURN;
  return Math.min(d, TURN - d);
};

export interface Layout {
  width: number;
  height: number;
  /** How many pixels of the width the hull strip takes; the patches stand beside it. */
  hull: number;
  /** The heights the strip runs between, in metres. */
  y0: number;
  y1: number;
  paints: readonly string[];
}

const PATCH_MARGIN = 5;

export const hullU = (l: Layout, azimuth: number) => (((azimuth + OVERLAP) / (TURN + 2 * OVERLAP)) * l.hull) / l.width;
export const hullV = (l: Layout, y: number) => 1 - (y - l.y0) / (l.y1 - l.y0);

/** A paint's patch: a point's place in it is how far it is round to the back, folded so there is no join, and how high it stands. */
export function patchAt(l: Layout, paint: string, azimuth: number, high: number): [number, number] {
  const k = l.paints.indexOf(paint);
  if (k < 0) throw new Error(`no patch for the paint "${paint}"`);
  const tall = l.height / l.paints.length;
  const wide = l.width - l.hull;
  const fold = apart(azimuth, 0) / Math.PI;
  return [(l.hull + PATCH_MARGIN + fold * (wide - 2 * PATCH_MARGIN)) / l.width, (k * tall + PATCH_MARGIN + (1 - Math.min(1, Math.max(0, high))) * (tall - 2 * PATCH_MARGIN)) / l.height];
}

export interface Pictures {
  colour: Uint8Array;
  surface: Uint8Array;
}

/** Paints both pictures: the colours, and the roughness (green) and metal (blue) at half the size. */
export function paintPictures(l: Layout, paints: Readonly<Record<string, Paint>>, hull: HullPainter, base: Paint, shade: (azimuth: number, y: number) => number, quality: number): Pictures {
  const colour = new Uint8Array(l.width * l.height * 3);
  const surface = new Uint8Array((l.width / 2) * (l.height / 2) * 3);
  const tall = l.height / l.paints.length;
  const spot: Spot = { r: 0, g: 0, b: 0, rough: 0, metal: 0 };
  for (let j = 0; j < l.height; j++)
    for (let i = 0; i < l.width; i++) {
      if (i < l.hull) {
        const azimuth = ((i + 0.5) / l.hull) * (TURN + 2 * OVERLAP) - OVERLAP;
        const round = (azimuth + TURN) % TURN;
        const y = l.y0 + (1 - (j + 0.5) / l.height) * (l.y1 - l.y0);
        [spot.r, spot.g, spot.b] = base.colour;
        spot.rough = base.rough;
        spot.metal = base.metal;
        hull(round, y, spot);
        const s = shade(round, y);
        spot.r *= s;
        spot.g *= s;
        spot.b *= s;
      } else {
        const paint = paints[l.paints[Math.min(l.paints.length - 1, Math.floor(j / tall))]];
        const n = (noise(i / 9, j / 9, 5) - 0.5) * 2 * (paint.mottle ?? 3) + (noise(i / 2.3, j / 2.3, 6) - 0.5) * (paint.mottle ?? 3);
        [spot.r, spot.g, spot.b] = paint.colour.map((v) => v + n);
        spot.rough = paint.rough;
        spot.metal = paint.metal;
      }
      const at = (j * l.width + i) * 3;
      colour[at] = byte(spot.r);
      colour[at + 1] = byte(spot.g);
      colour[at + 2] = byte(spot.b);
      if (i % 2 === 0 && j % 2 === 0) {
        const small = ((j / 2) * (l.width / 2) + i / 2) * 3;
        surface[small] = 255;
        surface[small + 1] = byte(spot.rough * 255);
        surface[small + 2] = byte(spot.metal * 255);
      }
    }
  return { colour: jpeg(colour, l.width, l.height, quality), surface: jpeg(surface, l.width / 2, l.height / 2, quality) };
}

const byte = (v: number) => Math.min(255, Math.max(0, Math.round(v)));

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function png(rgb: Uint8Array, w: number, h: number): Uint8Array {
  const raw = new Uint8Array((w * 3 + 1) * h);
  for (let j = 0; j < h; j++) raw.set(rgb.subarray(j * w * 3, (j + 1) * w * 3), j * (w * 3 + 1) + 1);
  const block = (type: string, data: Uint8Array) => {
    const out = new Uint8Array(12 + data.length);
    const view = new DataView(out.buffer);
    view.setUint32(0, data.length);
    out.set([...type].map((c) => c.charCodeAt(0)), 4);
    out.set(data, 8);
    let c = 0xffffffff;
    for (let i = 4; i < 8 + data.length; i++) c = CRC[(c ^ out[i]) & 255] ^ (c >>> 8);
    view.setUint32(8 + data.length, (c ^ 0xffffffff) >>> 0);
    return out;
  };
  const head = new Uint8Array(13);
  const view = new DataView(head.buffer);
  view.setUint32(0, w);
  view.setUint32(4, h);
  head.set([8, 2, 0, 0, 0], 8);
  const blocks = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), block("IHDR", head), block("IDAT", deflateSync(raw)), block("IEND", new Uint8Array(0))];
  const all = new Uint8Array(blocks.reduce((n, b) => n + b.length, 0));
  let at = 0;
  for (const b of blocks) {
    all.set(b, at);
    at += b.length;
  }
  return all;
}

/** A JPEG through the Mac's own sips: this runs by hand on a Mac, like the other model scripts. */
function jpeg(rgb: Uint8Array, w: number, h: number, quality: number): Uint8Array {
  const scratch = mkdtempSync(join(tmpdir(), "uchusen-falcon-"));
  writeFileSync(join(scratch, "a.png"), png(rgb, w, h));
  execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", String(quality), join(scratch, "a.png"), "--out", join(scratch, "a.jpg")], { stdio: "ignore" });
  return new Uint8Array(readFileSync(join(scratch, "a.jpg")));
}
