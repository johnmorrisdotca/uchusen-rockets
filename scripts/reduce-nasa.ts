// Turns NASA's 3D models, and the licensed models that are split into parts the same way (kept outside this repository), into the small parts in models/. Run by hand, never by the build:
// `UCHUSEN_MODEL_SOURCES=<folder> node scripts/reduce-nasa.ts [id,id…] [part,part…]`: a second list makes only those parts of the recipes named. The results are committed.
//
// A source's files are data from outside: they are only read. What it does to a model: every triangle is moved to this package's convention (metres, Y up, the part's base on the axis at y = 0, the windward side
// towards +Z) and scaled to a sourced size, sorted into parts (by where it is, what it is made of and which connected piece it belongs to), and simplified. Its many materials become one picture: each picture with
// its marks painted out first, each plain colour a small square, cropped to what the triangles use. So no picture and no name of the source's reaches a file unless a recipe let it, and a part is one draw.
import { Buffer } from "node:buffer";
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { Document, type Material as GMaterial, type Node as GNode, NodeIO, type Primitive } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, quantize } from "@gltf-transform/functions";
import { chromium } from "@playwright/test";
// @ts-expect-error the decoder has no types of its own
import draco3d from "draco3dgltf";
import { MeshoptDecoder, MeshoptSimplifier } from "meshoptimizer";
import { FINISH, linear } from "./detail/kit.ts";
import { faceNormals, onceEach } from "./face-normals.ts";
import { NASA_RECIPES, type NasaPart, type NasaRecipe, type PieceBox, type Rect } from "./nasa-recipes.ts";
import { PART_RECIPES } from "./part-recipes.ts";
import { piecesOf } from "./pieces.ts";
import { applyMove, readBinaryStl } from "./read-stl.ts";
import { skipsEmptyPart } from "./recipe-parts.ts";
import { bakeSheets } from "./sheets.ts";
import { packModel } from "./pack-models.ts";
import { solarTiles, type Tile } from "./solar-cells.ts";
import { trimSpecks } from "./trim-specks.ts";
import { weld } from "./weld.ts";
import { acquireBrowserLock } from "@johnmorrisdotca/kazoku-ui/testing";

const sources = process.env.UCHUSEN_MODEL_SOURCES ?? "";
if (!sources) throw new Error("UCHUSEN_MODEL_SOURCES must name the folder that holds the source models. They are kept outside this repository.");
const only = new Set((process.argv[2] ?? "").split(",").filter(Boolean));
const onlyParts = new Set((process.argv[3] ?? "").split(",").filter(Boolean));
const wanted = (part: { id: string }) => onlyParts.size === 0 || onlyParts.has(part.id);
const outDir = join(process.cwd(), "models");
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "draco3d.decoder": await (draco3d as { createDecoderModule(): Promise<unknown> }).createDecoderModule(), "meshopt.decoder": MeshoptDecoder });
await MeshoptSimplifier.ready;
await MeshoptDecoder.ready;

/** A triangle, as three corners: positions, normals and picture coordinates. */
interface Triangles {
  positions: number[];
  normals: number[];
  uvs: number[];
}
/** The triangles of a part that has flat panels, in the file's own space, until they are drawn. */
interface Held {
  name: string[];
  positions: number[];
  normals: number[];
  uvs: number[];
}
interface Paint {
  name: string;
  /** Linear colour. */
  colour: readonly [number, number, number];
  image: { bytes: Uint8Array; mime: string } | null;
}

const linearToByte = (v: number) => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(v, 1e-6) ** (1 / 2.4) - 0.055));

/** Calls back for each triangle of a primitive, in the file's own units and space. */
function eachTriangle(prim: Primitive, node: GNode, visit: (p: number[][], n: number[][], t: number[][]) => void): void {
  const pos = prim.getAttribute("POSITION");
  if (!pos) return;
  const nor = prim.getAttribute("NORMAL");
  const uv = prim.getAttribute("TEXCOORD_0");
  const idx = prim.getIndices();
  const m = node.getWorldMatrix();
  // a normal takes the inverse transpose; these files' nodes turn and scale evenly, so the matrix itself will do, normalised
  const at = (i: number) => {
    const a = pos.getElement(i, [0, 0, 0]);
    return [0, 1, 2].map((k) => m[k] * a[0] + m[4 + k] * a[1] + m[8 + k] * a[2] + m[12 + k]);
  };
  const normalAt = (i: number) => {
    const b = nor?.getElement(i, [0, 0, 0]) ?? [0, 0, 0];
    return [0, 1, 2].map((k) => m[k] * b[0] + m[4 + k] * b[1] + m[8 + k] * b[2]);
  };
  const count = Math.floor((idx ? idx.getCount() : pos.getCount()) / 3);
  for (let f = 0; f < count; f++) {
    const c = [0, 1, 2].map((k) => (idx ? idx.getScalar(f * 3 + k) : f * 3 + k));
    const p = c.map(at);
    let n = c.map(normalAt);
    if (!nor) {
      const u = [0, 1, 2].map((k) => p[1][k] - p[0][k]);
      const w = [0, 1, 2].map((k) => p[2][k] - p[0][k]);
      const flat = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      n = [flat, flat, flat];
    }
    visit(p, n, c.map((i) => (uv ? uv.getElement(i, [0, 0]) : [0, 0])));
  }
}

type Corners = [number[][], number[][], number[][]];
/** A triangle cut along its longest edge, again and again, until no side of its box is over `most` units: its corners' normals and picture coordinates are shared out along the cut. */
function cut(p: number[][], n: number[][], t: number[][], most: number): Corners[] {
  const size = Math.max(...[0, 1, 2].map((k) => Math.max(p[0][k], p[1][k], p[2][k]) - Math.min(p[0][k], p[1][k], p[2][k])));
  if (!(size > most)) return [[p, n, t]];
  const edge = (i: number, j: number) => Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1], p[i][2] - p[j][2]);
  const longest = [edge(0, 1), edge(1, 2), edge(2, 0)];
  const a = longest.indexOf(Math.max(...longest));
  const b = (a + 1) % 3;
  const c = (a + 2) % 3;
  const mid = (u: number[], v: number[]) => u.map((value, k) => (value + v[k]) / 2);
  const mp = mid(p[a], p[b]);
  const mn = mid(n[a], n[b]);
  const mt = mid(t[a], t[b]);
  return [...cut([p[a], mp, p[c]], [n[a], mn, n[c]], [t[a], mt, t[c]], most), ...cut([mp, p[b], p[c]], [mn, n[b], n[c]], [mt, t[b], t[c]], most)];
}

/** Each triangle turned to agree with its normals, since these files' materials are drawn from both sides and their windings are not to be trusted. */
function agree(t: Triangles): void {
  const { positions: P, normals: N, uvs: T } = t;
  for (let f = 0; f < P.length / 9; f++) {
    const [a, b, c] = [f * 3, f * 3 + 1, f * 3 + 2];
    const u = [0, 1, 2].map((k) => P[b * 3 + k] - P[a * 3 + k]);
    const v = [0, 1, 2].map((k) => P[c * 3 + k] - P[a * 3 + k]);
    const g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const mean = [0, 1, 2].map((k) => N[a * 3 + k] + N[b * 3 + k] + N[c * 3 + k]);
    if (g[0] * mean[0] + g[1] * mean[1] + g[2] * mean[2] >= 0) continue;
    for (let k = 0; k < 3; k++) [P[b * 3 + k], P[c * 3 + k]] = [P[c * 3 + k], P[b * 3 + k]];
    for (let k = 0; k < 3; k++) [N[b * 3 + k], N[c * 3 + k]] = [N[c * 3 + k], N[b * 3 + k]];
    for (let k = 0; k < 2; k++) [T[b * 2 + k], T[c * 2 + k]] = [T[c * 2 + k], T[b * 2 + k]];
  }
}

interface Cell {
  name: string;
  w: number;
  h: number;
  x: number;
  y: number;
  /** The part of the picture's coordinates this cell shows. */
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  image: { data: string; patches: readonly { to: Rect; from?: Rect; fill?: string }[] } | null;
  colour: string;
}

/** Lays cells in shelves, tallest first, in a square of `side` pixels, and says whether they fit. */
function pack(cells: Cell[], side: number, gap: number): boolean {
  let x = gap;
  let y = gap;
  let shelf = 0;
  for (const cell of [...cells].sort((a, b) => b.h - a.h)) {
    if (x + cell.w + gap > side) {
      x = gap;
      y += shelf + gap * 2;
      shelf = 0;
    }
    if (y + cell.h + gap > side || cell.w + gap * 2 > side) return false;
    cell.x = x;
    cell.y = y;
    x += cell.w + gap * 2;
    shelf = Math.max(shelf, cell.h);
  }
  return true;
}

await acquireBrowserLock();
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"], timeout: 60_000 });
const page = await browser.newPage();

/** One picture from a part's materials, its marks painted out, in a real browser's canvas. Moves the triangles' coordinates into it. */
async function atlas(buckets: Map<string, Triangles>, paints: Map<string, Paint>, recipe: NasaRecipe, part: NasaPart): Promise<Uint8Array> {
  const cells: Cell[] = [];
  for (const [name, t] of buckets) {
    const paint = paints.get(name) as Paint;
    const swap = recipe.colours?.[name];
    const useImage = paint.image && !swap;
    let [u0, v0, u1, v1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < t.uvs.length; i += 2) {
      u0 = Math.min(u0, t.uvs[i]);
      u1 = Math.max(u1, t.uvs[i]);
      v0 = Math.min(v0, t.uvs[i + 1]);
      v1 = Math.max(v1, t.uvs[i + 1]);
    }
    if (useImage && paint.image) {
      const data = `data:${paint.image.mime};base64,${Buffer.from(paint.image.bytes).toString("base64")}`;
      const size = await page.evaluate(async (src) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        return [img.naturalWidth, img.naturalHeight];
      }, data);
      const wide = Math.max(u1 - u0, 1e-4);
      const tall = Math.max(v1 - v0, 1e-4);
      const scale = recipe.pictureScale?.[name] ?? 1;
      cells.push({ name, w: Math.max(4, Math.round(wide * size[0] * scale)), h: Math.max(4, Math.round(tall * size[1] * scale)), x: 0, y: 0, u0, v0, u1, v1, image: { data, patches: recipe.patches?.[name] ?? [] }, colour: "" });
    } else {
      const c = swap ?? paint.colour;
      cells.push({ name, w: 4, h: 4, x: 0, y: 0, u0, v0, u1, v1, image: null, colour: `rgb(${c.map(linearToByte).join(",")})` });
    }
  }
  const gap = 2;
  const biggest = recipe.atlas ?? 2048;
  // the smallest square of a power of two that holds them at full size, else every picture is shrunk to fit the largest allowed
  let side = 64;
  while (side < biggest && !pack(cells, side, gap)) side *= 2;
  let shrink = 1;
  while (!pack(cells, side, gap)) {
    shrink *= 0.92;
    for (const cell of cells)
      if (cell.image) {
        cell.w = Math.max(4, Math.floor(cell.w * 0.92));
        cell.h = Math.max(4, Math.floor(cell.h * 0.92));
      }
  }
  const base64 = await page.evaluate(
    async ({ cells, side, gap, quality }) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = side;
      const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
      ctx.fillStyle = "#808080";
      ctx.fillRect(0, 0, side, side);
      for (const cell of cells) {
        if (!cell.image) {
          ctx.fillStyle = cell.colour;
          ctx.fillRect(cell.x - gap, cell.y - gap, cell.w + gap * 2, cell.h + gap * 2);
          continue;
        }
        const img = new Image();
        img.src = cell.image.data;
        await img.decode();
        const [W, H] = [img.naturalWidth, img.naturalHeight];
        // the marks go first, on a whole copy of the picture
        const clean = document.createElement("canvas");
        clean.width = W;
        clean.height = H;
        const c = clean.getContext("2d") as CanvasRenderingContext2D;
        // a picture's alpha means nothing on these opaque materials: it stands on white, not on the sheet's grey
        c.fillStyle = "#ffffff";
        c.fillRect(0, 0, W, H);
        c.drawImage(img, 0, 0);
        const source = document.createElement("canvas");
        source.width = W;
        source.height = H;
        (source.getContext("2d") as CanvasRenderingContext2D).drawImage(img, 0, 0);
        for (const patch of cell.image.patches) {
          const [x, y, w, h] = [patch.to[0] * W, patch.to[1] * H, patch.to[2] * W, patch.to[3] * H];
          if (patch.fill) {
            c.fillStyle = patch.fill;
            c.fillRect(x, y, w, h);
          } else if (patch.from) c.drawImage(source, patch.from[0] * W, patch.from[1] * H, patch.from[2] * W, patch.from[3] * H, x, y, w, h);
        }
        // the cell: what the triangles use, repeated where they run past the picture's edge, with its edge run out into the gap so a tile's filtering takes nothing from its neighbour
        const cell2 = document.createElement("canvas");
        cell2.width = cell.w;
        cell2.height = cell.h;
        const d = cell2.getContext("2d") as CanvasRenderingContext2D;
        const [su, sv] = [cell.w / (cell.u1 - cell.u0), cell.h / (cell.v1 - cell.v0)];
        for (let i = Math.floor(cell.u0); i < Math.ceil(cell.u1); i++) for (let j = Math.floor(cell.v0); j < Math.ceil(cell.v1); j++) d.drawImage(clean, (i - cell.u0) * su, (j - cell.v0) * sv, su, sv);
        ctx.drawImage(cell2, cell.x - gap, cell.y - gap, cell.w + gap * 2, cell.h + gap * 2);
        ctx.drawImage(cell2, cell.x, cell.y);
      }
      return canvas.toDataURL("image/jpeg", quality).split(",")[1];
    },
    { cells, side, gap, quality: recipe.quality ?? 0.8 },
  );
  for (const cell of cells) {
    const t = buckets.get(cell.name) as Triangles;
    const [du, dv] = [Math.max(cell.u1 - cell.u0, 1e-9), Math.max(cell.v1 - cell.v0, 1e-9)];
    for (let i = 0; i < t.uvs.length; i += 2) {
      // a plain colour's every corner is the middle of its square, so a seam between materials is the only seam it has
      t.uvs[i] = cell.image ? (cell.x + ((t.uvs[i] - cell.u0) / du) * cell.w) / side : (cell.x + cell.w / 2) / side;
      t.uvs[i + 1] = cell.image ? (cell.y + ((t.uvs[i + 1] - cell.v0) / dv) * cell.h) / side : (cell.y + cell.h / 2) / side;
    }
  }
  console.log(`  ${part.id}: picture ${side} px, ${cells.filter((cell) => cell.image).length} pictures and ${cells.filter((cell) => !cell.image).length} colours${shrink < 1 ? `, shrunk to ${shrink.toFixed(2)}` : ""}`);
  return new Uint8Array(Buffer.from(base64, "base64"));
}

/** A GLB with the pictures it names outside itself taken out, since NASA's copies do not hold them. */
function withoutOutsidePictures(bytes: Uint8Array): Uint8Array {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const size = view.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + size))) as { images?: { uri?: string }[]; textures?: unknown; materials?: { pbrMetallicRoughness?: { baseColorTexture?: unknown } }[] };
  if (!json.images?.some((image) => image.uri)) return bytes;
  delete json.images;
  delete json.textures;
  for (const material of json.materials ?? []) if (material.pbrMetallicRoughness) delete material.pbrMetallicRoughness.baseColorTexture;
  const text = new TextEncoder().encode(JSON.stringify(json));
  const pad = (4 - (text.length % 4)) % 4;
  const rest = bytes.subarray(20 + size);
  const out = new Uint8Array(20 + text.length + pad + rest.length);
  const head = new DataView(out.buffer);
  out.set(bytes.subarray(0, 12));
  head.setUint32(8, out.length, true);
  head.setUint32(12, text.length + pad, true);
  head.setUint32(16, 0x4e4f534a, true);
  out.set(text, 20);
  out.fill(0x20, 20 + text.length, 20 + text.length + pad);
  out.set(rest, 20 + text.length + pad);
  return out;
}

/** Takes the two broad faces of every flat box among the panels and draws them as cells and lines instead; the thin edges stay. In metres, where the part stands. */
function drawPanels(buckets: Map<string, Triangles>, { of, cell, line }: NonNullable<NasaRecipe["panels"]>): void {
  const blank = (): Triangles => ({ positions: [], normals: [], uvs: [] });
  const [cells, lines] = [blank(), blank()];
  const put = (tiles: readonly Tile[], facing: readonly number[]) => {
    for (const tile of tiles) {
      const to = tile.line ? lines : cells;
      for (const k of [0, 1, 2, 0, 2, 3]) {
        to.positions.push(...tile.corners[k]);
        to.normals.push(...facing);
        to.uvs.push(0, 0);
      }
    }
  };
  for (const [name, t] of [...buckets]) {
    if (!of.test(name)) continue;
    // the boxes, found by the corners their triangles share: the file stores them mixed together
    const boxes: number[][] = [];
    const holder = new Map<string, number[]>();
    for (let i = 0; i < t.positions.length / 3; i += 3) {
      const keys = [0, 1, 2].map((k) => t.positions.slice((i + k) * 3, (i + k) * 3 + 3).map((v) => v.toFixed(3)).join());
      const held = [...new Set(keys.map((key) => holder.get(key)).filter((one) => one !== undefined))];
      const box = held[0] ?? [];
      if (!held.length) boxes.push(box);
      for (const other of held.slice(1)) {
        box.push(...other.splice(0));
        for (const [key, one] of holder) if (one === other) holder.set(key, box);
      }
      box.push(i);
      for (const key of keys) holder.set(key, box);
    }
    for (const box of boxes) {
      if (!box.length) continue;
      const places = box.flatMap((i) => [i, i + 1, i + 2]);
      const corners = places.map((i) => t.positions.slice(i * 3, i * 3 + 3));
      // a single flat face, turned any way: its corner that is nearest square, and the two beside it
      const own = [...new Map(corners.map((c) => [c.map((v) => v.toFixed(3)).join(), c])).values()] as [number, number, number][];
      if (own.length === 4) {
        const from = own[0];
        const far = own.slice(1).sort((p, q) => Math.hypot(...p.map((v, k) => v - from[k])) - Math.hypot(...q.map((v, k) => v - from[k])));
        const sides = far.slice(0, 2).map((p) => p.map((v, k) => v - from[k]) as [number, number, number]);
        const [u, v] = Math.hypot(...sides[0]) > Math.hypot(...sides[1]) ? sides : [sides[1], sides[0]];
        const facing = t.normals.slice(places[0] * 3, places[0] * 3 + 3);
        put(solarTiles(from, u, v, [Math.max(1, Math.round(Math.hypot(...u) / cell[0])), Math.max(1, Math.round(Math.hypot(...v) / cell[1]))], line), facing);
        for (const i of places) for (let k = 0; k < 3; k++) t.positions[i * 3 + k] = corners[0][k];
        continue;
      }
      const min = [0, 1, 2].map((k) => Math.min(...corners.map((c) => c[k])));
      const max = [0, 1, 2].map((k) => Math.max(...corners.map((c) => c[k])));
      const [thin, short, long] = [0, 1, 2].sort((a, b) => max[a] - min[a] - (max[b] - min[b]));
      const along = (k: number) => [0, 1, 2].map((d) => (d === k ? max[k] - min[k] : 0)) as [number, number, number];
      const count = (k: number, size: number) => Math.max(1, Math.round((max[k] - min[k]) / size));
      for (const side of [min[thin], max[thin]]) {
        const from = min.map((v, k) => (k === thin ? side : v)) as [number, number, number];
        const facing = [0, 1, 2].map((k) => (k === thin ? (side === max[thin] ? 1 : -1) : 0));
        put(solarTiles(from, along(long), along(short), [count(long, cell[0]), count(short, cell[1])], line), facing);
      }
      // a broad face's own triangles are folded to a point, which leaves them out
      for (let f = 0; f < places.length; f += 3) {
        const at = corners.slice(f, f + 3).map((c) => c[thin]);
        if (Math.max(...at) - Math.min(...at) < (max[thin] - min[thin]) / 2) for (const i of places.slice(f, f + 3)) for (let k = 0; k < 3; k++) t.positions[i * 3 + k] = corners[f][k];
      }
    }
  }
  buckets.set("cell", cells);
  buckets.set("line", lines);
}

/** Draws solar panels from their corners: a border, then cells and lines inside it, each tile cut where the panel's own corner is. */
function drawPlates(buckets: Map<string, Triangles>, { panels, across, edge, line, facing, cuts }: NonNullable<NasaRecipe["plates"]>): void {
  const fresh = (name: string): Triangles => {
    const t: Triangles = { positions: [], normals: [], uvs: [] };
    buckets.set(name, t);
    return t;
  };
  const [cells, lines] = [fresh("cell"), fresh("line")];
  for (const { from, u, v } of panels) {
    const border = solarTiles(from, u, v, [1, 1], edge);
    const [a, b, , d] = (border.find((tile) => !tile.line) as Tile).corners;
    const side = (p: Tile["corners"][0]) => p.map((c, k) => c - a[k]) as [number, number, number];
    for (const tile of [...border.filter((one) => one.line), ...solarTiles(a, side(b), side(d), across, line)]) {
      let shape: (readonly number[])[] = [...tile.corners];
      for (const { at, out } of cuts) {
        const past = (p: readonly number[]) => p.reduce((sum, c, k) => sum + (c - at[k]) * out[k], 0);
        shape = shape.flatMap((p, i) => {
          const q = shape[(i + 1) % shape.length];
          const [x, y] = [past(p), past(q)];
          const kept = x <= 0 ? [p] : [];
          return x * y < 0 ? [...kept, p.map((c, k) => c + ((q[k] - c) * x) / (x - y))] : kept;
        });
      }
      const to = tile.line ? lines : cells;
      const turn = facing[2] * (u[0] * v[1] - u[1] * v[0]) + facing[0] * (u[1] * v[2] - u[2] * v[1]) + facing[1] * (u[2] * v[0] - u[0] * v[2]) < 0;
      for (let k = 1; k + 1 < shape.length; k++)
        for (const p of turn ? [shape[0], shape[k + 1], shape[k]] : [shape[0], shape[k], shape[k + 1]]) {
          to.positions.push(...p);
          to.normals.push(...facing);
          to.uvs.push(0, 0);
        }
    }
  }
}

async function runRecipe(recipe: NasaRecipe): Promise<void> {
  const parts = new Map<string, Map<string, Triangles>>();
  const paints = new Map<string, Paint>();
  const held = new Map<string, Held>();
  let inTris = 0;
  const dropped = new Map<string, number>();
  for (const file of [...recipe.files, ...(recipe.copies ?? []).map((copy) => copy.file)].filter((one, i, all) => all.indexOf(one) === i)) {
    if (file.endsWith(".stl")) {
      const read = readBinaryStl(new Uint8Array(readFileSync(join(sources, file))));
      const move = recipe.moves?.[file];
      const spin = move?.spin ?? [0, 0, 0];
      const at = move?.at ?? [0, 0, 0];
      const name = "stl";
      if (!paints.has(name)) paints.set(name, { name, colour: recipe.colours?.stl ?? [0.72, 0.72, 0.74], image: null });
      const count = read.positions.length / 9;
      console.log(`  ${file}: ${count} triangles, a binary STL`);
      for (let face = 0; face < count; face++) {
        inTris++;
        const p0 = [0, 1, 2].map((k) => [read.positions[face * 9 + k * 3], read.positions[face * 9 + k * 3 + 1], read.positions[face * 9 + k * 3 + 2]]);
        const n0 = [0, 1, 2].map((k) => [read.normals[face * 9 + k * 3], read.normals[face * 9 + k * 3 + 1], read.normals[face * 9 + k * 3 + 2]]);
        for (let k = 0; k < 3; k++) applyMove(p0[k], n0[k], spin, at);
        const piece: PieceBox = { min: [0, 1, 2].map((k) => (p0[0][k] + p0[1][k] + p0[2][k]) / 3), max: [0, 1, 2].map((k) => (p0[0][k] + p0[1][k] + p0[2][k]) / 3), triangles: 1 };
        for (const [p, n, t] of cut(p0, n0, [[0, 0], [0, 0], [0, 0]], recipe.maxTriangle ?? Infinity)) {
          const centre = [0, 1, 2].map((k) => (p[0][k] + p[1][k] + p[2][k]) / 3);
          const part = recipe.partOf(centre, name, "stl", file, piece);
          if (!part) {
            dropped.set(name, (dropped.get(name) ?? 0) + 1);
            continue;
          }
          if (!parts.has(part.id)) parts.set(part.id, new Map());
          const buckets = parts.get(part.id) as Map<string, Triangles>;
          if (!buckets.has(name)) buckets.set(name, { positions: [], normals: [], uvs: [] });
          const bucket = buckets.get(name) as Triangles;
          for (let k = 0; k < 3; k++) {
            const a = [p[k][0], p[k][1], p[k][2]];
            const b = [...n[k]];
            part.place(a, b);
            const l = Math.hypot(b[0], b[1], b[2]) || 1;
            bucket.positions.push(a[0], a[1], a[2]);
            bucket.normals.push(b[0] / l, b[1] / l, b[2] / l);
            bucket.uvs.push(t[k][0], t[k][1]);
          }
        }
      }
      continue;
    }
    // a binary read: a picture a file names outside itself, which NASA's copies do not hold, is left out
    const doc = await io.readBinary(withoutOutsidePictures(new Uint8Array(readFileSync(join(sources, file)))));
    const nodes: GNode[] = [];
    const walk = (node: GNode) => {
      nodes.push(node);
      node.listChildren().forEach(walk);
    };
    for (const scene of doc.getRoot().listScenes()) scene.listChildren().forEach(walk);
    const pieces = piecesOf(nodes);
    console.log(`  ${file}: ${pieces.boxes.length} connected pieces`);
    for (const node of nodes)
      for (const prim of node.getMesh()?.listPrimitives() ?? []) {
        const material: GMaterial | null = prim.getMaterial();
        const own = `${file === recipe.files[0] ? "" : `${file}/`}${material?.getName() ?? "(none)"}`;
        if (!paints.has(own)) {
          const texture = material?.getBaseColorTexture();
          const image = texture?.getImage();
          const factor = material?.getBaseColorFactor() ?? [0.8, 0.8, 0.8, 1];
          paints.set(own, { name: own, colour: [factor[0], factor[1], factor[2]], image: image && texture ? { bytes: image, mime: texture.getMimeType() } : null });
        }
        const pieceIds = pieces.pieceOf(node, prim);
        let f = 0;
        eachTriangle(prim, node, (p0, n0, t0) => {
          inTris++;
          const piece: PieceBox = pieces.boxes[pieceIds?.[f++] ?? -1] ?? { min: [0, 1, 2].map((k) => (p0[0][k] + p0[1][k] + p0[2][k]) / 3), max: [0, 1, 2].map((k) => (p0[0][k] + p0[1][k] + p0[2][k]) / 3), triangles: 1 };
          // a triangle longer than a part is cut, so a facet that runs the length of a hull falls where each piece of it stands
          for (const [p, n, t] of cut(p0, n0, t0, recipe.maxTriangle ?? Infinity)) {
          const centre = [0, 1, 2].map((k) => (p[0][k] + p[1][k] + p[2][k]) / 3);
          const name = recipe.sort?.(own, centre, node.getName(), piece) ?? own;
          const part = recipe.partOf(centre, name, node.getName(), file, piece);
          if (!part) {
            dropped.set(name, (dropped.get(name) ?? 0) + 1);
            continue;
          }
          const moved = recipe.copies?.filter((copy) => copy.file === file).map((copy) => copy.at) ?? [];
          const places = recipe.places?.(node.getName()) ?? [null];
          for (const at of moved.length ? moved : [[0, 0, 0]]) {
          if (part.sheets) {
            if (!held.has(part.id)) held.set(part.id, { name: [], positions: [], normals: [], uvs: [] });
            const keep = held.get(part.id) as Held;
            keep.name.push(name);
            for (let k = 0; k < 3; k++) {
              keep.positions.push(p[k][0] + at[0], p[k][1] + at[1], p[k][2] + at[2]);
              keep.normals.push(n[k][0], n[k][1], n[k][2]);
              keep.uvs.push(t[k][0], t[k][1]);
            }
            continue;
          }
          if (!parts.has(part.id)) parts.set(part.id, new Map());
          const buckets = parts.get(part.id) as Map<string, Triangles>;
          if (!buckets.has(name)) buckets.set(name, { positions: [], normals: [], uvs: [] });
          const bucket = buckets.get(name) as Triangles;
          for (const place of places)
          for (let k = 0; k < 3; k++) {
            const a = [p[k][0] + at[0], p[k][1] + at[1], p[k][2] + at[2]];
            const b = [...n[k]];
            place?.(a, b);
            part.place(a, b);
            const l = Math.hypot(b[0], b[1], b[2]) || 1;
            bucket.positions.push(a[0], a[1], a[2]);
            bucket.normals.push(b[0] / l, b[1] / l, b[2] / l);
            bucket.uvs.push(t[k][0], t[k][1]);
          }
          }
          }
        });
      }
  }
  // a part with flat panels: the cells are drawn into pictures, each rectangle of them becomes a quad, and the rest goes the usual way
  const sheetBuckets = new Map<string, string[]>();
  for (const part of recipe.parts.filter(wanted)) {
    const keep = held.get(part.id);
    if (!part.sheets || !keep) continue;
    const names = [...new Set(keep.name)];
    const count = keep.name.length;
    const colours = names.map((name) => ((paints.get(name) as Paint).colour as readonly number[]).map(linearToByte));
    const baked = bakeSheets(keep.positions, keep.normals, keep.name.map((name) => names.indexOf(name)), names, colours, part.sheets);
    const [a, b] = [0, 1, 2].filter((k) => k !== (part.sheets as { across: number }).across) as [number, number];
    const across = (part.sheets as { across: number }).across;
    if (!parts.has(part.id)) parts.set(part.id, new Map());
    const buckets = parts.get(part.id) as Map<string, Triangles>;
    const put = (name: string, p: number[][], n: number[][], t: number[][]) => {
      if (!buckets.has(name)) buckets.set(name, { positions: [], normals: [], uvs: [] });
      const bucket = buckets.get(name) as Triangles;
      for (let k = 0; k < 3; k++) {
        const at = [...(p[k] as number[])];
        const normal = [...(n[k] as number[])];
        part.place(at, normal);
        const l = Math.hypot(normal[0] as number, normal[1] as number, normal[2] as number) || 1;
        bucket.positions.push(at[0] as number, at[1] as number, at[2] as number);
        bucket.normals.push((normal[0] as number) / l, (normal[1] as number) / l, (normal[2] as number) / l);
        bucket.uvs.push((t[k] as number[])[0] as number, (t[k] as number[])[1] as number);
      }
    };
    let left = 0;
    for (let f = 0; f < count; f++) {
      if ((baked.sheetOf[f] as number) >= 0) continue;
      left++;
      const corners = [0, 1, 2].map((k) => k + f * 3);
      put(
        keep.name[f] as string,
        corners.map((c) => keep.positions.slice(c * 3, c * 3 + 3)),
        corners.map((c) => keep.normals.slice(c * 3, c * 3 + 3)),
        corners.map((c) => keep.uvs.slice(c * 2, c * 2 + 2)),
      );
    }
    const made: string[] = [];
    baked.sheets.forEach((sheet, i) => {
      for (const [side, face] of [[1, sheet.front], [-1, sheet.back]] as const) {
        const name = `\u0001${part.id} sheet ${i} ${side}`;
        made.push(name);
        paints.set(name, { name, colour: [1, 1, 1], image: { bytes: face.png, mime: "image/png" } });
        const corner = (x: number, y: number) => {
          const at = [0, 0, 0];
          at[a] = x ? sheet.box[2] : sheet.box[0];
          at[b] = y ? sheet.box[3] : sheet.box[1];
          at[across] = face.height;
          return at;
        };
        const facing = [0, 0, 0];
        facing[across] = side;
        const [c00, c10, c01, c11] = [corner(0, 0), corner(1, 0), corner(0, 1), corner(1, 1)];
        put(name, [c00, c01, c10], [facing, facing, facing], [[0, 0], [0, 1], [1, 0]]);
        put(name, [c10, c01, c11], [facing, facing, facing], [[1, 0], [0, 1], [1, 1]]);
      }
    });
    sheetBuckets.set(part.id, made);
    console.log(`  ${part.id}: ${baked.sheets.length * 2} pictures of ${baked.sheets.map((sheet) => `${sheet.width} by ${sheet.rows}`).join(", ")}, two to a panel, for ${count - left} triangles; ${left} left to simplify`);
  }
  for (const part of recipe.parts.filter(wanted)) {
    const buckets = parts.get(part.id);
    if (!buckets) {
      // a part nothing fell in is a mistake in the recipe unless it is marked optional; an optional one is a part the model does not draw: no file, and this package's own paint shows for it
      skipsEmptyPart(recipe.id, part, false);
      console.log(`${recipe.id}-${part.id}.glb  nothing fell in it: no file`);
      continue;
    }
    if (recipe.panels) drawPanels(buckets, recipe.panels);
    if (recipe.plates) {
      drawPlates(buckets, recipe.plates);
      for (const name of ["cell", "line"]) paints.set(name, { name, colour: recipe.colours?.[name] ?? [0.72, 0.72, 0.74], image: null });
    }
    for (const t of buckets.values()) agree(t);
    // with finishes there is no picture: each material's number stands in its corners' coordinates, which keeps the materials apart while the part is simplified
    const kinds = [...buckets.keys()];
    if (recipe.finishes) for (const [i, name] of kinds.entries()) (buckets.get(name) as Triangles).uvs.forEach((_, k, uvs) => { uvs[k] = k % 2 ? 0 : i; });
    const picture = recipe.finishes ? new Uint8Array() : await atlas(buckets, paints, recipe, part);
    // all its triangles as one
    const whole: Triangles = { positions: [], normals: [], uvs: [] };
    const panels = sheetBuckets.get(part.id) ?? [];
    for (const [name, t] of buckets) {
      if (panels.includes(name)) continue;
      for (const v of t.positions) whole.positions.push(v);
      for (const v of t.normals) whole.normals.push(v);
      for (const v of t.uvs) whole.uvs.push(v);
    }
    if (recipe.finishes) {
      const keep = onceEach(whole.positions);
      const pick = (list: number[], size: number) => keep.flatMap((f) => list.slice(f * size, (f + 1) * size));
      [whole.positions, whole.normals, whole.uvs] = [pick(whole.positions, 9), pick(whole.normals, 9), pick(whole.uvs, 6)];
    }
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < whole.positions.length; i += 3)
      for (let c = 0; c < 3; c++) {
        lo[c] = Math.min(lo[c], whole.positions[i + c]);
        hi[c] = Math.max(hi[c], whole.positions[i + c]);
      }
    const size = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
    const w = weld(whole.positions, whole.normals, whole.uvs, size, lo, recipe.looseWeld === true);
    const startTris = w.indices.length / 3;
    const target = Math.min(part.triangles, startTris) * 3;
    const ATTR = new Float32Array(w.normals.length + w.uvs.length);
    const vertexCount = w.positions.length / 3;
    for (let i = 0; i < vertexCount; i++) ATTR.set([w.normals[i * 3], w.normals[i * 3 + 1], w.normals[i * 3 + 2], w.uvs[i * 2], w.uvs[i * 2 + 1]], i * 5);
    let indices: Uint32Array = w.indices;
    if (target < w.indices.length) [indices] = MeshoptSimplifier.simplifyWithAttributes(w.indices, w.positions, 3, ATTR, 5, [0.3, 0.3, 0.3, 8, 8], null, target, part.error ?? 0.02, recipe.freeBorders ? ["ErrorAbsolute"] : ["ErrorAbsolute", "LockBorder"]);
    // a part of separate small pieces, which the simplifier cannot join, is brought down to its size by position alone
    if (part.sloppy && indices.length > target) [indices] = MeshoptSimplifier.simplifySloppy(indices, w.positions, 3, null, target, part.sloppy);
    // only the vertices still used
    const map = new Map<number, number>();
    const out = new Uint32Array(indices.length);
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    for (let i = 0; i < indices.length; i++) {
      const v = indices[i];
      let at = map.get(v);
      if (at === undefined) {
        at = positions.length / 3;
        map.set(v, at);
        positions.push(w.positions[v * 3], w.positions[v * 3 + 1], w.positions[v * 3 + 2]);
        normals.push(w.normals[v * 3], w.normals[v * 3 + 1], w.normals[v * 3 + 2]);
        uvs.push(w.uvs[v * 2], w.uvs[v * 2 + 1]);
      }
      out[i] = at;
    }
    // the panels' quads go in after the simplifying, which would otherwise be free to fold their corners in
    let outAll: Uint32Array<ArrayBuffer> = out;
    for (const name of panels) {
      const t = buckets.get(name) as Triangles;
      const first = positions.length / 3;
      positions.push(...t.positions);
      normals.push(...t.normals);
      uvs.push(...t.uvs);
      const more = new Uint32Array(outAll.length + t.positions.length / 3);
      more.set(outAll);
      for (let i = 0; i < t.positions.length / 3; i++) more[outAll.length + i] = first + i;
      outAll = more;
    }
    const doc = new Document();
    const buffer = doc.createBuffer();
    const scene = doc.createScene(part.id);
    const root = doc.createNode(part.id);
    scene.addChild(root);
    const mesh = doc.createMesh(part.id);
    root.setMesh(mesh);
    const vec = (type: "VEC2" | "VEC3", list: number[]) => doc.createAccessor().setType(type).setArray(new Float32Array(list)).setBuffer(buffer);
    if (recipe.finishes) {
      const finishOf = (vertex: number) => {
        const name = kinds[Math.round(uvs[vertex * 2])];
        const finish = recipe.finishes?.[name];
        if (!finish) throw new Error(`${recipe.id}: ${name} has no finish`);
        return finish;
      };
      const turned = faceNormals(positions, outAll);
      const faces = new Map<string, number[]>();
      for (let i = 0; i < turned.from.length; i++) {
        const [finish] = finishOf(turned.from[i - (i % 3)]);
        if (!faces.has(finish)) faces.set(finish, []);
        faces.get(finish)?.push(i);
      }
      for (const [finish, corners] of faces) {
        const [metal, rough, name] = FINISH[finish];
        const material = doc.createMaterial(name ?? finish).setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(metal).setRoughnessFactor(rough).setDoubleSided(true);
        const found = new Map<string, number>();
        const [place, facing, colour]: number[][] = [[], [], []];
        const index = corners.map((i) => {
          const v = turned.from[i];
          const normal = turned.normals.slice(i * 3, i * 3 + 3);
          const key = `${v} ${normal.map((n) => n.toFixed(2)).join()}`;
          let at = found.get(key);
          if (at === undefined) {
            at = found.size;
            found.set(key, at);
            place.push(...positions.slice(v * 3, v * 3 + 3));
            facing.push(...normal);
            colour.push(...linear(finishOf(v)[1]));
          }
          return at;
        });
        mesh.addPrimitive(doc.createPrimitive().setMaterial(material).setAttribute("POSITION", vec("VEC3", place)).setAttribute("NORMAL", vec("VEC3", facing)).setAttribute("COLOR_0", vec("VEC3", colour)).setIndices(doc.createAccessor().setType("SCALAR").setArray(new Uint32Array(index)).setBuffer(buffer)));
      }
    } else {
      const texture = doc.createTexture("atlas").setImage(picture).setMimeType("image/jpeg");
      const material = doc.createMaterial("atlas").setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(recipe.metal ?? 0.1).setRoughnessFactor(recipe.rough ?? 0.62).setDoubleSided(true).setBaseColorTexture(texture);
      mesh.addPrimitive(
        doc
          .createPrimitive()
          .setMaterial(material)
          .setAttribute("POSITION", vec("VEC3", positions))
          .setAttribute("NORMAL", vec("VEC3", normals))
          .setAttribute("TEXCOORD_0", vec("VEC2", uvs))
          .setIndices(doc.createAccessor().setType("SCALAR").setArray(outAll).setBuffer(buffer)),
      );
    }
    doc.getRoot().getAsset().generator = "uchusen-rockets";
    const credit = recipe.credit ?? { author: "NASA", license: "Public domain, NASA (https://www.nasa.gov/nasa-brand-center/images-and-media/)" };
    doc.getRoot().getAsset().extras = { title: recipe.title, author: credit.author, license: credit.license, source: recipe.source, changes: recipe.changes, part: part.id };
    await doc.transform(dedup(), prune({ keepAttributes: true }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12, quantizeColor: 8, pattern: /^(POSITION|NORMAL|TEXCOORD_0|COLOR_0)$/ }));
    if (recipe.trimBelow) {
      const trimmed = await trimSpecks(doc, recipe.trimBelow);
      console.log(`  ${trimmed.pieces} loose pieces under ${recipe.trimBelow * 100} cm left out (${trimmed.triangles} triangles)`);
    }
    const file = join(outDir, `${recipe.id}-${part.id}.glb`);
    writeFileSync(file, await packModel(await io.writeBinary(doc)));
    const sizes = hi.map((v, i) => (v - lo[i]).toFixed(2));
    console.log(`${recipe.id}-${part.id}.glb  ${(statSync(file).size / 1024).toFixed(0)} KB (picture ${(picture.length / 1024).toFixed(0)} KB)  ${startTris} to ${outAll.length / 3} triangles  x y z ${sizes.join(" ")} m  y ${lo[1].toFixed(2)} to ${hi[1].toFixed(2)}, x ${lo[0].toFixed(2)} to ${hi[0].toFixed(2)}, z ${lo[2].toFixed(2)} to ${hi[2].toFixed(2)}`);
  }
  console.log(`${recipe.id}: ${inTris} triangles in; dropped ${[...dropped].map(([k, v]) => `${k} (${v})`).join(", ") || "nothing"}`);
}

try {
  for (const recipe of [...NASA_RECIPES, ...PART_RECIPES]) if ((only.size === 0 || only.has(recipe.id)) && recipe.parts.some(wanted)) await runRecipe(recipe);
} finally {
  await browser.close();
}
