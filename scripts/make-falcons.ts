// Builds the Falcon models in models/ from Stanley Creative's Falcon 9, and the Dragon 2s from KUBAHA's (both kept outside this repository), and this package's own shapes and paint. Run by hand, never by the build: `UCHUSEN_MODEL_SOURCES=<folder> node scripts/make-falcons.ts [part of a file's name]`. The results are committed.
//
// The source shows Block 5. Block 5's parts are that model, simplified, at the sourced sizes. The earlier versions keep only the parts that are true for them and take the rest from this package: v1.0's nine engines in rows, plain white
// interstages, white legs, the small lattice fins. Every file is one mesh with one picture, so a part is one draw. No mark, name or flag is taken: the pictures that carried them are not read.
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { Document, NodeIO } from "@gltf-transform/core";
import { KHRONOS_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, quantize } from "@gltf-transform/functions";
import type { V3 } from "./drone/math.ts";
import { readGlb, type Tri } from "./drone/sources.ts";
import { band, barrels, bolts, door, flown, hoop, PAINTS, together, WHITE } from "./falcon/coats.ts";
import { follow, type Hinge, hinged, type Strut } from "./hinges.ts";
import { apart, type HullPainter, hullNoise, hullU, hullV, lay, type Layout, type Paint, paintPictures, patchAt } from "./falcon/picture.ts";
import { packModel } from "./pack-models.ts";
import { bar, type Chunk, fromTris, lathe, packed, painted, reduced, reducedFlat, Shade, turned } from "./falcon/shape.ts";

const sources = process.env.UCHUSEN_MODEL_SOURCES ?? "";
if (!sources) throw new Error("UCHUSEN_MODEL_SOURCES must name the folder that holds the source models. They are kept outside this repository.");
const outDir = join(process.cwd(), "models");
mkdirSync(outDir, { recursive: true });
const only = process.argv[2] ?? "";
const io = new NodeIO().registerExtensions(KHRONOS_EXTENSIONS);

const R = 1.85;
const SEGS = 72;
const rad = (deg: number) => (deg * Math.PI) / 180;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

// ---------------------------------------------------------------------------------------------------------------------------------
// The source: 7,100 units from the engines to the fairing's tip, 366 across

const SOURCE = await readGlb(join(sources, "falcon-9-stanley-creative/falcon_9_-_spacex.glb"), "f9");
const TOP_OF_FIRST = 4865;
const FAIRING_BASE = 5794.25;
const ACROSS = 3.7 / 366;
const UP_FIRST = 47.7 / (TOP_OF_FIRST - 0.64);
const placer = (base: number, up: number) => (p: number[], n: number[]) => {
  p[0] *= ACROSS;
  p[1] = (p[1] - base) * up;
  p[2] *= ACROSS;
  n[0] /= ACROSS;
  n[1] /= up;
  n[2] /= ACROSS;
};
const inFirst = placer(0.64, UP_FIRST);
const take = (test: (node: string, material: string) => boolean): Tri[] => SOURCE.tris.filter((tri) => test(tri.node, tri.mat.slice(3)));

interface Cut {
  node: RegExp;
  material?: RegExp;
  paint: string;
  ratio: number;
  error: number;
  hull?: boolean;
  /** Made of flat faces. */
  flat?: boolean;
}
const cut = (list: readonly Cut[], place: (p: number[], n: number[]) => void, from: (test: (node: string, material: string) => boolean) => Tri[] = take): Chunk[] =>
  list.map(({ node, material, paint, ratio, error, hull, flat }) => {
    const tris = from((n, m) => node.test(n) && (material?.test(m) ?? true));
    if (tris.length === 0) throw new Error(`nothing in the source for ${node}`);
    return (flat ? reducedFlat : reduced)(fromTris(tris, paint, place, hull), ratio, error);
  });

const ENGINES: readonly Cut[] = [
  { node: /^Merlin 1D Engine (Outer|Center)_/, material: /Merlin_Engine_2/, paint: "metal", ratio: 0.1, error: 0.02 },
  { node: /^Merlin 1D Engine (Outer|Center)_/, material: /Merlin_Engine_1/, paint: "bell", ratio: 0.42, error: 0.006 },
  { node: /^Engine Cloth/, paint: "cloth", ratio: 0.25, error: 0.02 },
  { node: /^Engine Holder Detail/, paint: "dark", ratio: 0.3, error: 0.01 },
];
const LEG_BODY: Cut = { node: /^Landing Leg \d_/, material: /Black/, paint: "carbon", ratio: 0.75, error: 0.008 };
const LEG_INSIDE: Cut = { node: /^Landing Leg \d_/, material: /White/, paint: "white-inside", ratio: 1, error: 0 };
const LEG_FITTINGS: readonly Cut[] = [
  { node: /^Landing Leg Hydraulic Holder/, paint: "black", ratio: 0.6, error: 0.01 },
  { node: /^Landing Leg \d Hydraulic Attachment/, paint: "steel", ratio: 0.3, error: 0.01 },
];
const LEG_ROOTS: readonly Cut[] = [
  { node: /^Landing Leg Holders/, material: /Black/, paint: "black", ratio: 0.07, error: 0.02 },
  { node: /^Landing Leg Holders/, material: /Gold/, paint: "steel", ratio: 0.05, error: 0.02 },
  { node: /^Landing Leg Clamps/, paint: "black", ratio: 0.6, error: 0.01 },
  { node: /^First Stage Bottom Things/, paint: "black", ratio: 0.8, error: 0.01 },
];
const RACEWAYS: readonly Cut[] = [{ node: /^Raceway/, paint: "black", ratio: 0.2, error: 0.015, flat: true }];
const OCTAWEB: readonly Cut[] = [{ node: /^(Octaweb_|First Stage_F9 Octaweb)/, paint: "soot", ratio: 1, error: 0 }];
const INTERSTAGE: readonly Cut[] = [
  { node: /^Second Stage Detacher Interstage/, paint: "carbon", ratio: 0.8, error: 0.01 },
  { node: /^Cold Gas Thrusters/, paint: "black", ratio: 0.6, error: 0.01 },
  { node: /^Interstage Engine holder/, paint: "dark", ratio: 0.4, error: 0.02 },
];
const TITANIUM_FINS: readonly Cut[] = [
  { node: /^Grid Fins_/, material: /Fin/, paint: "titanium", ratio: 0.07, error: 0.02, flat: true },
  { node: /^Grid Fins_/, material: /Black/, paint: "black", ratio: 0.8, error: 0.01 },
  { node: /^Grid Fin Controllers/, material: /Black/, paint: "black", ratio: 0.5, error: 0.01 },
  { node: /^Grid Fin Controllers/, material: /Fin/, paint: "titanium", ratio: 0.8, error: 0.01 },
  { node: /^Grid Fin Controllers/, material: /Gold/, paint: "steel", ratio: 0.5, error: 0.01 },
  { node: /^Grid Fin Holders/, paint: "white", ratio: 0.7, error: 0.01 },
];

const OCTAWEB_TOP = 2.17;
const TANK_TOP = 40.86;
const TANK_LINE = 18.8;
const LEGS = [45, 135, 225, 315];

/** The stage's skin: a true circle, its picture laid round it, open at the top with a dark inside. */
const skin = (from: number, to: number, inside = "carbon"): Chunk[] => [
  lathe("white", [[R, from], [R, to]], SEGS, { hull: true }),
  lathe(inside, [[1.8, to - 6.8], [1.8, to]], 36, { flip: true }),
  lathe(inside, [[1.8, to - 6.8], [0.9, to - 6.3], [0.001, to - 6.1]], 24, { flip: false }),
];

// ---------------------------------------------------------------------------------------------------------------------------------
// Writing: one mesh, one picture

interface Model {
  file: string;
  part: string;
  chunks: Chunk[];
  hull: HullPainter;
  base?: Paint;
  /** The picture's height and the hull strip's width, in pixels. The patches take a quarter as much again beside it. */
  size: readonly [width: number, hull: number, height: number];
  quality?: number;
  changes: string;
  /** The hull is no body of revolution: its shade goes on its corners instead of into the picture. */
  uneven?: boolean;
  turns?: readonly Turning[];
  /** Whose model it came from; left out, Stanley Creative's. */
  extras?: Record<string, string>;
}

/** Shapes that turn, and the hinge they follow. */
interface Turning {
  hinge: Hinge | Strut;
  chunks: Chunk[];
}

const EXTRAS = SOURCE.doc.getRoot().getAsset().extras as Record<string, string>;

async function write(model: Model): Promise<void> {
  const turns = model.turns ?? [];
  const bodies = turns.filter((one) => "id" in one.hinge);
  /** What stands in the part's own metres as it is drawn: a telescope is in its own. */
  const chunks = [...model.chunks, ...bodies.flatMap((one) => one.chunks)];
  const all = [...model.chunks, ...turns.flatMap((one) => one.chunks)];
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const one of chunks) for (let i = 1; i < one.positions.length; i += 3) {
    y0 = Math.min(y0, one.positions[i]);
    y1 = Math.max(y1, one.positions[i]);
  }
  if (process.env.FALCON_PARTS) for (const one of chunks) console.log(`  ${one.paint.padEnd(14)} ${String(one.indices.length / 3).padStart(6)} triangles ${String(one.positions.length / 3).padStart(6)} corners`);
  const paints = [...new Set(all.filter((one) => !one.hull).map((one) => one.paint))].sort();
  const layout: Layout = { width: model.size[0], hull: model.size[1], height: model.size[2], y0, y1, paints: paints.length ? paints : ["white"] };
  // what folds away leaves half its shade behind on the hull, and takes half the hull's with it: neither place is wrong when it is open
  const whole = new Shade(chunks, 1.1);
  const apiece = (own: Shade): Pick<Shade, "at"> => (turns.length ? { at: (point, normal) => (whole.at(point, normal) + own.at(point, normal)) / 2 } : whole);
  const shade = apiece(turns.length ? new Shade(model.chunks, 1.1) : whole);
  const shades = new Map(bodies.flatMap((one) => { const own = apiece(new Shade(one.chunks, 1.1)); return one.chunks.map((each) => [each, own] as const); }));
  const bones = new Map(turns.flatMap((one, i) => one.chunks.map((each) => [each, i + 1] as const)));
  const followed: number[] = [];
  const soften = (open: number) => 0.34 + 0.66 * Math.min(1, open * 1.06) ** 0.9;

  // the hull's own shade goes into its picture, worked out on a coarse grid and read smoothly between
  const hullChunks = model.uneven ? [] : chunks.filter((one) => one.hull);
  const profile: [number, number][] = [];
  for (const one of hullChunks) for (let i = 0; i < one.positions.length; i += 3) if (one.normals[i] * one.positions[i] + one.normals[i + 2] * one.positions[i + 2] > 0) profile.push([one.positions[i + 1], Math.hypot(one.positions[i], one.positions[i + 2])]);
  profile.sort((a, b) => a[0] - b[0]);
  // points almost level with each other count as one ring, the widest
  for (let i = 1; i < profile.length; ) {
    if (profile[i][0] - profile[i - 1][0] > 0.03) i++;
    else {
      profile[i - 1][1] = Math.max(profile[i - 1][1], profile[i][1]);
      profile.splice(i, 1);
    }
  }
  const radiusAt = (y: number) => {
    let below: [number, number] | undefined;
    let above: [number, number] | undefined;
    for (const one of profile) {
      if (one[0] <= y) below = below && below[0] === one[0] ? [one[0], Math.max(one[1], below[1])] : one;
      else {
        above = one;
        break;
      }
    }
    if (!below || !above) return (below ?? above ?? [0, R])[1];
    return below[1] + ((above[1] - below[1]) * (y - below[0])) / (above[0] - below[0]);
  };
  const across = 180;
  const up = Math.max(16, Math.round((y1 - y0) * 16));
  const grid = new Float32Array(across * (up + 1));
  if (hullChunks.length)
    for (let j = 0; j <= up; j++) {
      const y = y0 + ((y1 - y0) * j) / up;
      const r = radiusAt(y);
      const step = 0.04;
      const slope = (radiusAt(y + step) - radiusAt(y - step)) / (2 * step);
      for (let i = 0; i < across; i++) {
        const a = (2 * Math.PI * (i + 0.5)) / across;
        grid[j * across + i] = soften(shade.at([(r + 0.02) * Math.sin(a), y, (r + 0.02) * Math.cos(a)], [Math.sin(a), Math.max(-1.5, Math.min(1.5, -slope)), Math.cos(a)]));
      }
    }
  const shadeAt = (azimuth: number, y: number) => {
    const fx = (azimuth / (2 * Math.PI)) * across - 0.5 + across;
    const fy = ((y - y0) / (y1 - y0)) * up;
    const ix = Math.floor(fx);
    const iy = Math.min(up - 1, Math.max(0, Math.floor(fy)));
    const tx = fx - ix;
    const ty = Math.min(1, Math.max(0, fy - iy));
    const g = (x: number, z: number) => grid[z * across + (x % across)];
    return (g(ix, iy) * (1 - tx) + g(ix + 1, iy) * tx) * (1 - ty) + (g(ix, iy + 1) * (1 - tx) + g(ix + 1, iy + 1) * tx) * ty;
  };

  const pictures = paintPictures(layout, PAINTS, model.hull, model.base ?? WHITE, model.uneven ? () => 1 : shadeAt, model.quality ?? 74);

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colours: number[] = [];
  const indices: number[] = [];
  for (const one of all) {
    const open: number[] = [];
    const bone = bones.get(one) ?? 0;
    const lit = bone ? shades.get(one) : shade;
    if (!one.hull || model.uneven)
      for (let i = 0; i < one.positions.length; i += 3) open.push(lit ? soften(lit.at(one.positions.slice(i, i + 3), one.normals.slice(i, i + 3))) : 1);
    const seen = new Map<string, number>();
    for (let t = 0; t < one.indices.length; t += 3) {
      const ids = one.indices.slice(t, t + 3);
      const angles = ids.map((v) => (Math.atan2(one.positions[v * 3], one.positions[v * 3 + 2]) + 2 * Math.PI) % (2 * Math.PI));
      // a triangle over the join reads on past it
      if (one.hull && Math.max(...angles) - Math.min(...angles) > Math.PI) for (let k = 0; k < 3; k++) if (angles[k] < Math.PI) angles[k] += 2 * Math.PI;
      const wrap = one.hull && Math.min(...angles) >= 2 * Math.PI;
      ids.forEach((v, k) => {
        const y = one.positions[v * 3 + 1];
        const a = wrap ? angles[k] - 2 * Math.PI : angles[k];
        const key = one.hull ? `${v}/${a > 2 * Math.PI - 1e-9 ? 1 : 0}` : String(v);
        let at = seen.get(key);
        if (at === undefined) {
          at = positions.length / 3;
          seen.set(key, at);
          followed.push(bone);
          positions.push(...one.positions.slice(v * 3, v * 3 + 3));
          normals.push(...one.normals.slice(v * 3, v * 3 + 3));
          if (one.hull) {
            uvs.push(clamp(hullU(layout, a)), clamp(hullV(layout, y)));
          } else uvs.push(...patchAt(layout, one.paint, a, (y - y0) / (y1 - y0)));
          // the corner colours multiply in linear light, the hull's picture in sRGB
          const s = one.hull && !model.uneven ? 1 : open[v] ** 2.2;
          colours.push(s, s, s);
        }
        indices.push(at);
      });
    }
  }

  const doc = new Document();
  const buffer = doc.createBuffer();
  const count = positions.length / 3;
  const material = doc
    .createMaterial("painted")
    .setMetallicFactor(1)
    .setRoughnessFactor(1)
    .setDoubleSided(true)
    .setBaseColorTexture(doc.createTexture("colour").setImage(new Uint8Array(pictures.colour)).setMimeType("image/jpeg"))
    .setMetallicRoughnessTexture(doc.createTexture("surface").setImage(new Uint8Array(pictures.surface)).setMimeType("image/jpeg"));
  const primitive = doc
    .createPrimitive()
    .setMaterial(material)
    .setAttribute("POSITION", doc.createAccessor().setType("VEC3").setArray(new Float32Array(positions)).setBuffer(buffer))
    .setAttribute("NORMAL", doc.createAccessor().setType("VEC3").setArray(new Float32Array(normals)).setBuffer(buffer))
    .setAttribute("TEXCOORD_0", doc.createAccessor().setType("VEC2").setArray(new Float32Array(uvs)).setBuffer(buffer))
    .setAttribute("COLOR_0", doc.createAccessor().setType("VEC3").setNormalized(true).setArray(Uint8Array.from(colours, (v) => Math.round(Math.min(1, v) * 255))).setBuffer(buffer))
    .setIndices(doc.createAccessor().setType("SCALAR").setArray(count < 65536 ? new Uint16Array(indices) : new Uint32Array(indices)).setBuffer(buffer));
  const mesh = doc.createMesh(model.part).addPrimitive(primitive);
  const node = doc.createNode(model.part).setMesh(mesh);
  const scene = doc.createScene(model.part).addChild(node);
  if (turns.length) {
    hinged(doc, node, scene, turns.map((one) => one.hinge));
    follow(doc, primitive, followed);
  }
  doc.getRoot().getAsset().extras = { ...(model.extras ?? EXTRAS), changes: model.changes, part: model.part };
  doc.getRoot().getAsset().generator = "uchusen-rockets";
  await doc.transform(dedup(), prune({ keepAttributes: true }), quantize({ quantizePosition: 16, quantizeNormal: 8, quantizeTexcoord: 14, pattern: /^(POSITION|NORMAL|TEXCOORD_0)$/ }));
  const file = join(outDir, model.file);
  writeFileSync(file, await packModel(await io.writeBinary(doc)));
  console.log(`${model.file}  ${(statSync(file).size / 1024).toFixed(0)} KB  ${indices.length / 3} triangles  ${count} corners  pictures ${(pictures.colour.length / 1024).toFixed(0)} + ${(pictures.surface.length / 1024).toFixed(0)} KB ${layout.width}x${layout.height}  y ${y0.toFixed(2)} to ${y1.toFixed(2)}`);
}

const models: (() => Model)[] = [];
const TURNS = "; its legs and grid fins made parts that turn, the legs' telescopes made by this package";

const CHANGES = "reduced; the wordmark, logos, flags and mission marks removed with the pictures that carried them; rescaled to sourced sizes; its materials made into one new picture drawn by this package, with contact shade";

// ---------------------------------------------------------------------------------------------------------------------------------
// First stages

const moved = (chunks: readonly Chunk[], move: V3): Chunk[] => chunks.map((one) => turned(one, 0, [0, 1, 0], [0, 0, 0], move));
/** The same parts in white paint: before Block 5 the legs, raceways and interstage were not black. */
const whitened = (chunks: readonly Chunk[]): Chunk[] => chunks.map((one) => (one.paint === "black" || one.paint === "carbon" ? painted(one, "white") : one));

/** The dark inside of a bell, which the source leaves open. */
const bellInside = (x: number, z: number, y: number, k = 1): Chunk => lathe("bell-inside", [[0.44 * k, y], [0.36 * k, y + 0.42 * k], [0.16 * k, y + 0.87 * k], [0.001, y + 0.89 * k]], 14, { at: [x, z], flip: true });
const RING: readonly (readonly [number, number])[] = Array.from({ length: 8 }, (_, i) => [1.27 * Math.sin(rad(i * 45)), 1.27 * Math.cos(rad(i * 45))]);
/** The same cuts, coarser: Falcon Heavy carries three of everything and stands farther off. */
const coarser = (list: readonly Cut[]): Cut[] => list.map((one) => (one.ratio === 1 ? one : { ...one, ratio: one.ratio * 0.55, error: one.error * 1.8 }));
const nineEngines = (engines = ENGINES): Chunk[] => [...cut(engines, inFirst), bellInside(0, 0, 0.03), ...RING.map(([x, z]) => bellInside(x, z, 0.13))];

/** How far a leg swings down, and where: its hinge, the telescope's holder on the hull and the point near its foot the telescope holds, as [out, up] when the leg is down. */
const LEG_OPEN = 113.5;
const LEG_HINGE = [1.98, 1.75] as const;
const LEG_HOLDER = [1.98, 5.75] as const;
const LEG_HELD = [9.55, -1.3] as const;
const LEG_AT: Readonly<Record<number, number>> = { 1: 315, 2: 45, 3: 135, 4: 225 };
/** The telescope as a shape one metre long, up its own Y: each length thinner than the last. */
const telescope = (): Chunk[] => ([["black", 0, 0.3, 0.34], ["dark", 0.28, 0.55, 0.27], ["metal", 0.53, 0.8, 0.2], ["metal", 0.78, 1, 0.14]] as const).map(([paint, from, to, wide]) => bar(paint, [0, from, 0], [0, to, 0], wide, wide, [1, 0, 0]));
/** The four legs, folded, each with its telescope under it. */
const legsFolded = (parts: readonly Cut[], paint = (chunks: Chunk[]) => chunks): Turning[] =>
  LEGS.flatMap((azimuth, i): Turning[] => {
    const leg = Object.keys(LEG_AT).find((one) => LEG_AT[Number(one)] === azimuth);
    const a = rad(azimuth);
    const side: V3 = [Math.cos(a), 0, -Math.sin(a)];
    const on = ([r, y]: readonly [number, number]): V3 => [r * Math.sin(a), y, r * Math.cos(a)];
    const own = parts.map((one) => ({ ...one, node: new RegExp(one.node.source.replace("\\d", String(leg))) }));
    // where the leg holds its telescope while it is folded
    const held = turned({ ...bar("dark", [0, 0, 0], [0, 1, 0], 1, 1, [1, 0, 0]), positions: on(LEG_HELD), normals: [0, 1, 0], indices: [] }, -LEG_OPEN, side, on(LEG_HINGE)).positions as unknown as V3;
    const id = `legs~${i}`;
    return [{ hinge: { group: "legs", id, pivot: on(LEG_HINGE), axis: side, range: [0, LEG_OPEN] }, chunks: paint(cut(own, inFirst)) }, { hinge: { strut: id, pivot: on(LEG_HOLDER), tip: held }, chunks: telescope() }];
  });
/** Grid fins that hang folded from a hinge at [out, up]: they swing out, and steer round the shaft that is straight down while they are folded. */
const finsFolded = (hinge: readonly [number, number], of: (azimuth: number) => Chunk[]): Turning[] =>
  LEGS.map((azimuth, i) => {
    const a = rad(azimuth);
    return { hinge: { group: "grid-fins", id: `grid-fins~${i}`, pivot: [hinge[0] * Math.sin(a), hinge[1], hinge[0] * Math.cos(a)], axis: [Math.cos(a), 0, -Math.sin(a)], range: [0, 90], rest: 90, shaft: [0, -1, 0] }, chunks: of(azimuth) };
  });
/** The source's own fins, the one at an azimuth. */
const finAt = (parts: readonly Cut[], up = 0) => (azimuth: number): Chunk[] => {
  const a = rad(azimuth);
  const here = (test: (node: string, material: string) => boolean) => take(test).filter((tri) => tri.p[0][0] * Math.sin(a) + tri.p[0][2] * Math.cos(a) > 0.75 * Math.hypot(tri.p[0][0], tri.p[0][2]));
  return moved(cut(parts, inFirst, here), [0, up, 0]);
};
const FIN_HINGE = [2.02, 41.42] as const;
const [FINS, FIN_MOUNTS] = [TITANIUM_FINS.filter((one) => one.node.source.startsWith("^Grid Fins_")), TITANIUM_FINS.filter((one) => !one.node.source.startsWith("^Grid Fins_"))];
const LEG_PARTS: readonly Cut[] = [LEG_BODY, LEG_INSIDE, LEG_FITTINGS[1]];

const block5Hull = together(
  barrels(OCTAWEB_TOP, TANK_TOP, 1.72, R),
  hoop(TANK_LINE, 0.05, [140, 141, 142], 0.5),
  band(TANK_TOP, 48, PAINTS.carbon),
  hoop(TANK_TOP + 0.02, 0.04, [70, 71, 74], 0.7),
  bolts(TANK_TOP + 0.14, 60, R, 0.028, 0.5),
  hoop(44.2, 0.025, [58, 59, 62], 0.6),
  bolts(OCTAWEB_TOP + 0.12, 72, R, 0.024, 0.5),
  door(20, 3.4, 0.5, 0.7, R, 0.5),
  door(200, 38.9, 0.5, 0.6, R, 0.5),
  door(100, 19.5, 0.4, 0.5, R, 0.45),
);

models.push(() => ({
  file: "falcon-9-block-5-first-stage.glb",
  part: "first-stage",
  chunks: [...skin(OCTAWEB_TOP, 47.7), ...cut([...OCTAWEB, ...LEG_ROOTS, LEG_FITTINGS[0], ...RACEWAYS, ...INTERSTAGE, ...FIN_MOUNTS], inFirst), ...nineEngines()],
  turns: [...legsFolded(LEG_PARTS), ...finsFolded(FIN_HINGE, finAt(FINS))],
  hull: block5Hull,
  size: [1024, 800, 2048],
  changes: `${CHANGES}${TURNS}`,
}));

// ---------------------------------------------------------------------------------------------------------------------------------
// Second stage and fairing

/** `joint`: how high its joint with the interstage stands over the end of its nozzle, which this package's code draws. `tall`: from the joint up. */
const upper = (joint: number, tall = 9): Chunk[] => {
  const scale = tall / (FAIRING_BASE - TOP_OF_FIRST);
  const top = joint + tall;
  return [
    lathe("white", [[R, joint], [R, top]], SEGS, { hull: true }),
    lathe("metal", [[0.3, joint - 0.85], [1.2, joint - 0.55], [1.84, joint]], 36),
    lathe("steel", [[1.84, top], [1.5, top + 0.12], [0.8, top + 0.95], [0.001, top + 0.95]], 36),
    ...cut([{ node: /^Second Stage Raceways/, paint: "white", ratio: 0.6, error: 0.01, flat: true }, { node: /^Second Stage Detacher Stage/, paint: "white", ratio: 1, error: 0 }], placer(TOP_OF_FIRST - joint / scale, scale)),
  ];
};
const upperHull = (from: number, to: number) => together(barrels(from + 0.55, to - 0.5, 1.95, R), hoop(from + 0.55, 0.03, [130, 131, 133], 0.6), hoop(to - 0.5, 0.03, [130, 131, 133], 0.6), bolts(from + 0.14, 60, R, 0.026, 0.45), bolts(to - 0.16, 72, R, 0.026, 0.45), door(60, from + 1.4, 0.5, 0.5, R, 0.5));

models.push(() => ({ file: "falcon-9-block-5-second-stage.glb", part: "second-stage", chunks: upper(4.8), hull: upperHull(4.8, 13.8), size: [1024, 800, 512], changes: CHANGES }));
models.push(() => ({ file: "falcon-9-v1.0-second-stage.glb", part: "second-stage", chunks: upper(3, 4), hull: upperHull(3, 7), size: [1024, 800, 512], changes: `${CHANGES}; shortened to this version's size` }));
models.push(() => ({ file: "falcon-9-v1.1-second-stage.glb", part: "second-stage", chunks: upper(4.5, 9.3), hull: upperHull(4.5, 13.8), size: [1024, 800, 512], changes: CHANGES }));

/** The fairing's outline, read off the source and turned into a true circle, with the source's own vent covers. */
const fairingAt = (base: number, tall = 13.1): Chunk[] => {
  const place = placer(FAIRING_BASE - (base * (7100 - FAIRING_BASE)) / tall, tall / (7100 - FAIRING_BASE));
  const rings = new Map<number, number>();
  for (const tri of take((node) => /^Fairing [12]_/.test(node)))
    tri.p.forEach((point, k) => {
      const p = [...point];
      if (p[0] * tri.n[k][0] + p[2] * tri.n[k][2] < 0) return;
      place(p, [0, 1, 0]);
      const y = Math.round(p[1] * 20) / 20;
      rings.set(y, Math.max(rings.get(y) ?? 0, Math.hypot(p[0], p[2])));
    });
  const all = [...rings].sort((a, b) => a[0] - b[0]).map(([y, r]) => [r, y] as [number, number]);
  // only what bulges out past the line between its neighbours is the outline
  const profile = all.filter(([r, y], i) => {
    const [a, b] = [all[i - 1], all[i + 1]];
    return !a || !b || r > a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) - 0.02;
  });
  profile[profile.length - 1] = [0.001, base + tall];
  return [lathe("white", profile, 64, { hull: true }), ...cut([{ node: /^Fairing [12] Detail/, paint: "white", ratio: 1, error: 0 }], place)];
};
/** Composite, so no welded rings: the seam where the halves part, the acoustic vents low down and the joint at its foot. */
const fairingHull = (y: number, tall: number, r: number): HullPainter => together(
  (azimuth, at, spot) => {
    if (at < y) return;
    const n = (hullNoise(azimuth, at, 7, 0.5, 23) - 0.5) * 9 + (hullNoise(azimuth, at, 50, 1.6, 27) - 0.5) * 4;
    spot.r += n;
    spot.g += n;
    spot.b += n;
    const seam = Math.min(apart(azimuth, 0), apart(azimuth, Math.PI)) * r;
    lay(spot, [96, 97, 99], 0.62 * Math.exp(-((seam / 0.028) ** 2)));
  },
  hoop(y + tall * 0.155, 0.035, [120, 121, 123], 0.6),
  hoop(y + tall * 0.47, 0.025, [140, 141, 143], 0.5),
  bolts(y + tall * 0.17, 80, r, 0.026, 0.45),
);
models.push(() => ({ file: "falcon-9-block-5-fairing.glb", part: "fairing", chunks: [...fairingAt(0), lathe("dark", [[1.8, 0.02], [0.001, 0.02]], 36, { flip: true })], hull: fairingHull(0, 13.1, 2.6), size: [1024, 800, 1024], changes: CHANGES }));

models.push(() => ({ file: "falcon-9-v1.0-fairing.glb", part: "fairing", chunks: [...fairingAt(0, 6.4), lathe("dark", [[1.8, 0.02], [0.001, 0.02]], 36, { flip: true })], hull: fairingHull(0, 6.4, 2.6), size: [1024, 800, 512], changes: `${CHANGES}; shortened to this version's size` }));

// ---------------------------------------------------------------------------------------------------------------------------------
// Falcon Heavy. The centre core of the flights photographed is white above a thin black ring, with black legs, fins and raceway; its boosters wear white cones

const CORE_RING = 41.2;
const HEAVY_FINS = CORE_RING - 41.95;
/** Black from the ring down to where the fins hinge. */
const heavyHull = (top: number): HullPainter => together(
  barrels(OCTAWEB_TOP, CORE_RING - 0.8, 1.72, R),
  hoop(TANK_LINE, 0.05, [140, 141, 142], 0.5),
  bolts(OCTAWEB_TOP + 0.12, 72, R, 0.024, 0.5),
  band(CORE_RING - 0.8, CORE_RING, PAINTS.carbon),
  bolts(CORE_RING - 0.68, 60, R, 0.028, 0.5),
  hoop(CORE_RING + 0.02, 0.05, [120, 121, 123], 0.8),
  barrels(CORE_RING, top, 1.95, R),
);
const heavyCore = (): Chunk[] => [
  ...cut(coarser([...OCTAWEB, ...LEG_ROOTS, LEG_FITTINGS[0]]), inFirst),
  ...cut(RACEWAYS, inFirst),
  ...nineEngines(coarser(ENGINES)),
  ...moved(cut(coarser(FIN_MOUNTS.filter((one) => one.paint !== "white")), inFirst), [0, HEAVY_FINS, 0]),
];
const heavyTurns = (): Turning[] => [...legsFolded(coarser(LEG_PARTS)), ...finsFolded([FIN_HINGE[0], FIN_HINGE[1] + HEAVY_FINS], finAt(coarser(FINS), HEAVY_FINS))];
/** What holds a booster to the core: a pair of thrust struts at the foot, a pair of links under the cones. */
const heavyStruts = (): Chunk[] => [-1, 1].flatMap((x) => [-1, 1].flatMap((z) => [
  bar("black", [x * 1.62, 1.75, z * 0.78], [x * 1.98, 1.75, z * 0.78], 0.42, 0.42, [0, 1, 0]),
  bar("dark", [x * 1.9, 1.75, z * 0.78], [x * 2.75, 1.75, z * 0.78], 0.2, 0.2, [0, 1, 0]),
  bar("black", [x * 1.66, CORE_RING - 0.35, z * 0.62], [x * 1.98, CORE_RING - 0.35, z * 0.62], 0.36, 0.3, [0, 1, 0]),
  bar("dark", [x * 1.9, CORE_RING - 0.35, z * 0.62], [x * 2.62, CORE_RING - 0.35, z * 0.62], 0.16, 0.16, [0, 1, 0]),
]));
const FH_FAIRING = 70 - 13.1;
models.push(() => ({
  file: "falcon-heavy-falcon-heavy-centre.glb",
  part: "centre",
  chunks: [
    lathe("white", [[R, OCTAWEB_TOP], [R, FH_FAIRING + 0.02]], SEGS, { hull: true }),
    ...heavyCore(),
    ...heavyStruts(),
    ...moved(cut([{ node: /^Second Stage Raceways/, paint: "white", ratio: 0.6, error: 0.01, flat: true }], placer(TOP_OF_FIRST, (FH_FAIRING - 47.7) / (FAIRING_BASE - TOP_OF_FIRST))), [0, 47.7, 0]),
    ...fairingAt(FH_FAIRING),
  ],
  turns: heavyTurns(),
  hull: together((a, y, spot) => {
    if (y < FH_FAIRING) heavyHull(FH_FAIRING)(a, y, spot);
  }, hoop(47.7, 0.045, [110, 111, 113], 0.7), bolts(47.85, 60, R, 0.028, 0.45), fairingHull(FH_FAIRING, 13.1, 2.6)),
  size: [1024, 800, 2048],
  changes: `${CHANGES}${TURNS}; its interstage made white and its fins, links and struts set as Falcon Heavy carries them`,
}));
const CONE = Array.from({ length: 13 }, (_, i) => {
  const t = Math.sin((Math.PI / 2) * (i / 12));
  return [i === 12 ? 0.001 : R * Math.sqrt(1 - t ** 2.1), CORE_RING + (45.57 - CORE_RING) * t] as const;
});
models.push(() => ({
  file: "falcon-heavy-falcon-heavy-side.glb",
  part: "side",
  chunks: [lathe("white", [[R, OCTAWEB_TOP], ...CONE], SEGS, { hull: true }), ...heavyCore()],
  turns: heavyTurns(),
  hull: together((a, y, spot) => {
    if (y < CORE_RING + 0.1) heavyHull(CORE_RING)(a, y, spot);
  }, hoop(CORE_RING + 1.6, 0.02, [150, 151, 153], 0.5)),
  size: [1024, 800, 2048],
  changes: `${CHANGES}${TURNS}; its interstage replaced by a nose cone made by this package`,
}));

// ---------------------------------------------------------------------------------------------------------------------------------
// The versions before Block 5: white legs, raceways and interstages

const EARLY_OCTAWEB: readonly Cut[] = [{ node: /^(Octaweb_|First Stage_F9 Octaweb)/, paint: "white-dusty", ratio: 1, error: 0 }];
/** Only the outside is painted; the plate the engines come through stays dark. */
const earlyOctaweb = (): Chunk[] => cut(EARLY_OCTAWEB, inFirst).flatMap((one) => {
  const out = { ...one, indices: [] as number[] };
  const under = { ...one, paint: "soot", indices: [] as number[] };
  for (let t = 0; t < one.indices.length; t += 3) {
    const ids = one.indices.slice(t, t + 3);
    const wall = ids.every((v) => Math.hypot(one.positions[v * 3], one.positions[v * 3 + 2]) > 1.74) && Math.abs(one.normals[ids[0] * 3 + 1]) < 0.6;
    (wall ? out : under).indices.push(...ids);
  }
  return [packed(out), packed(under)];
});
const earlyHull = (tank: number, top: number, line: number) => together(
  barrels(OCTAWEB_TOP, tank, 1.72, R, 0.13),
  hoop(line, 0.05, [132, 133, 135], 0.55),
  hoop(tank, 0.05, [112, 113, 115], 0.7),
  bolts(tank + 0.16, 60, R, 0.028, 0.5),
  hoop((tank + top) / 2, 0.02, [150, 151, 152], 0.5),
  bolts(top - 0.14, 60, R, 0.028, 0.45),
  bolts(OCTAWEB_TOP + 0.12, 72, R, 0.024, 0.5),
  ...[0, 90, 180, 270].flatMap((a) => [door(a - 14, 3.3, 0.46, 0.66, R, 0.5), door(a + 14, 3.3, 0.46, 0.66, R, 0.5)]),
);
const EARLY_ROOTS = LEG_ROOTS.map((one) => (one.node.source.includes("Bottom Things") ? { ...one, paint: "white" } : one));
const EARLY_LEGS = "; its legs, raceways and interstage made white as this version's were";

/** The aluminium grid fins, folded: a lattice set on its corner in a square frame, 1.1 m by 1.25 m, hanging from its hinge. */
const latticeFin = (azimuth: number, hinge: number): Chunk[] => {
  const a = rad(azimuth);
  const out: V3 = [Math.sin(a), 0, Math.cos(a)];
  const side: V3 = [Math.cos(a), 0, -Math.sin(a)];
  const at = (u: number, v: number, r = 2.12): V3 => [0, 1, 2].map((k) => out[k] * r + side[k] * u + (k === 1 ? hinge - v : 0)) as unknown as V3;
  const [w, top, bottom] = [0.55, 0.22, 1.47];
  const parts = [bar("fin-white", at(-w, top), at(-w, bottom), 0.05, 0.17, side), bar("fin-white", at(w, top), at(w, bottom), 0.05, 0.17, side), bar("fin-white", at(-w, top), at(w, top), 0.05, 0.17, [0, 1, 0]), bar("fin-white", at(-w, bottom), at(w, bottom), 0.05, 0.17, [0, 1, 0])];
  const step = 0.275;
  for (const lean of [1, -1])
    for (let c = top - w * 2; c < bottom + w * 2; c += step) {
      // the line v = c + lean * u, cut to the frame
      const ends = [Math.max(-w, lean > 0 ? top - c : c - bottom), Math.min(w, lean > 0 ? bottom - c : c - top)];
      if (ends[1] - ends[0] < 0.05) continue;
      parts.push(bar("fin-white", at(ends[0], c + lean * ends[0]), at(ends[1], c + lean * ends[1]), 0.026, 0.15, [side[0], -lean, side[2]]));
    }
  parts.push(bar("white", at(0, -0.1, 1.82), at(0, 0.62, 1.82), 0.5, 0.3, side), bar("white", at(-0.3, 0.1, 2.03), at(0.3, 0.1, 2.03), 0.24, 0.24, [0, 1, 0]), bar("steel", at(-0.42, 0.13, 2.1), at(0.42, 0.13, 2.1), 0.1, 0.1, [0, 1, 0]));
  return parts;
};

const earlyInterstage = (top: number): Chunk[] => whitened(moved(cut(INTERSTAGE.filter((one) => one.paint !== "dark"), inFirst), [0, top - 47.7, 0]));
const earlyRaceways = (tank: number): Chunk[] => whitened(cut(RACEWAYS, placer(0.64, UP_FIRST * (tank / TANK_TOP))));

models.push(() => ({
  file: "falcon-9-ft-first-stage.glb",
  part: "first-stage",
  chunks: [...skin(OCTAWEB_TOP, 47.7), ...earlyOctaweb(), ...cut(EARLY_ROOTS, inFirst), ...whitened(cut([LEG_FITTINGS[0]], inFirst)), ...nineEngines(), ...earlyRaceways(41.2), ...earlyInterstage(47.7), ...LEGS.flatMap((a) => latticeFin(a, 41.9).slice(-3))],
  turns: [...legsFolded(LEG_PARTS, whitened), ...finsFolded([2.1, 41.77], (a) => latticeFin(a, 41.9).slice(0, -3))],
  hull: earlyHull(41.2, 47.7, TANK_LINE),
  size: [1024, 800, 2048],
  changes: `${CHANGES}${TURNS}${EARLY_LEGS}; its grid fins replaced by the smaller aluminium ones, made by this package`,
}));
models.push(() => ({
  file: "falcon-9-v1.1-first-stage.glb",
  part: "first-stage",
  chunks: [...skin(OCTAWEB_TOP, 46), ...earlyOctaweb(), ...cut(EARLY_ROOTS, inFirst), ...whitened(cut([LEG_FITTINGS[0]], inFirst)), ...nineEngines(), ...earlyRaceways(41.2), ...earlyInterstage(46)],
  turns: legsFolded(LEG_PARTS, whitened),
  hull: earlyHull(41.2, 46, TANK_LINE),
  size: [1024, 800, 2048],
  changes: `${CHANGES}; its legs made parts that turn, their telescopes made by this package${EARLY_LEGS}; its grid fins left out`,
}));

const V10_TOP = 44.5;
const V10_TANK = 39.6;
const V10_FOOT = 1.15;
const nineInRows = (): Chunk[] => {
  const centre = cut([
    { node: /^Merlin 1D Engine Center_/, material: /Merlin_Engine_2/, paint: "metal", ratio: 0.1, error: 0.02 },
    { node: /^Merlin 1D Engine Center_/, material: /Merlin_Engine_1/, paint: "bell", ratio: 0.42, error: 0.006 },
  ], (p, n) => {
    placer(0.64, UP_FIRST * 0.95)(p, n);
    p[0] *= 0.88;
    p[2] *= 0.88;
  });
  return [-1.05, 0, 1.05].flatMap((x) => [-1.05, 0, 1.05].flatMap((z) => [...moved(centre, [x, 0, z]), bellInside(x, z, 0.03, 0.88)]));
};
models.push(() => ({
  file: "falcon-9-v1.0-first-stage.glb",
  part: "first-stage",
  chunks: [
    ...skin(V10_FOOT, V10_TOP),
    lathe("soot", [[1.84, V10_FOOT], [1.7, V10_FOOT - 0.02], [1.68, V10_FOOT + 0.1], [0.001, V10_FOOT + 0.1]], 48, { flip: true }),
    ...nineInRows(),
    ...whitened(cut(RACEWAYS, (p, n) => {
      placer(0.64, UP_FIRST * (V10_TANK / TANK_TOP))(p, n);
      p[1] -= 0.4;
    })),
  ],
  hull: together(
    barrels(V10_FOOT + 1.6, V10_TANK, 1.72, R, 0.13),
    hoop(V10_FOOT + 1.6, 0.045, [118, 119, 121], 0.7),
    bolts(V10_FOOT + 1.45, 72, R, 0.024, 0.5),
    hoop(17.6, 0.05, [132, 133, 135], 0.55),
    hoop(V10_TANK, 0.05, [112, 113, 115], 0.7),
    bolts(V10_TANK + 0.16, 60, R, 0.028, 0.5),
    bolts(V10_TOP - 0.14, 60, R, 0.028, 0.45),
    door(30, 42.6, 0.55, 0.7, R, 0.5),
  ),
  size: [1024, 800, 2048],
  changes: `${CHANGES}; only its engines and raceways kept, the engines set three by three; the stage round them made by this package`,
}));

// ---------------------------------------------------------------------------------------------------------------------------------
// A Block 5 first stage that has flown and landed: sooted, its legs down. Its feet stand on y = 0, so its engines clear the deck by LIFT

const LIFT = 2;
const legDown = (leg: number): Chunk[] => {
  const a = rad(LEG_AT[leg]);
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const hinge: V3 = [1.98 * s, 1.75, 1.98 * c];
  const node = new RegExp(`^Landing Leg ${leg}_`);
  const parts = cut([{ ...LEG_BODY, node, ratio: 0.6 }, { ...LEG_INSIDE, node }], inFirst).map((one) => turned(one, 113.5, [c, 0, -s], hinge));
  const on = (r: number, y: number): V3 => [r * s, y, r * c];
  // the telescope: from its holder on the hull to near the foot, each length thinner than the last
  const from = on(1.98, 5.75);
  const to = on(9.55, -1.3);
  const along = (t: number): V3 => from.map((v, k) => v + (to[k] - v) * t) as unknown as V3;
  const side: V3 = [c, 0, -s];
  return [...parts, bar("black", from, along(0.3), 0.34, 0.34, side), bar("dark", along(0.28), along(0.55), 0.27, 0.27, side), bar("metal", along(0.53), along(0.8), 0.2, 0.2, side), bar("metal", along(0.78), to, 0.14, 0.14, side), bar("dark", on(9.3, -1.5), on(9.8, -1.5), 0.5, 0.42, side)];
};
const flownHull = together(barrels(OCTAWEB_TOP, TANK_TOP, 1.72, R), band(TANK_TOP, 48, PAINTS.carbon), flown(TANK_LINE, TANK_TOP, R, LEGS), hoop(TANK_LINE, 0.05, [70, 66, 62], 0.6), hoop(TANK_TOP + 0.02, 0.04, [70, 71, 74], 0.7), bolts(TANK_TOP + 0.14, 60, R, 0.028, 0.5));
models.push(() => ({
  file: "falcon-9-block-5-landed.glb",
  part: "landed",
  chunks: moved(
    [
      ...skin(OCTAWEB_TOP, 47.7),
      ...cut([...OCTAWEB, ...LEG_ROOTS, ...RACEWAYS, ...INTERSTAGE, ...TITANIUM_FINS, ...LEG_FITTINGS.slice(0, 1)], inFirst),
      ...nineEngines().map((one) => (one.paint === "bell" ? painted(one, "bell-hot") : one)),
      ...[1, 2, 3, 4].flatMap(legDown),
    ],
    [0, LIFT, 0],
  ),
  hull: (a, y, spot) => flownHull(a, y - LIFT, spot),
  size: [1024, 800, 2048],
  quality: 78,
  changes: `${CHANGES}; its legs let down, and painted with the soot of a stage that has flown`,
}));

// ---------------------------------------------------------------------------------------------------------------------------------
// Dragon 2, from KUBAHA's model: Crew Dragon as it is, and the cargo version changed from it as photographs show it, with no windows, its four engine bays closed over, and two fins instead of four

const DRAGON = await readGlb(join(sources, "dragon-2-kubaha/spacex_-_dragon_2.glb"), "d2");
const DRAGON_EXTRAS = DRAGON.doc.getRoot().getAsset().extras as Record<string, string>;
const fromDragon = (test: (node: string, material: string) => boolean): Tri[] => DRAGON.tris.filter((tri) => test(tri.node, tri.mat.slice(3)));
const across = (base: number, up: number) => (p: number[], n: number[]) => {
  p[0] *= 10;
  p[1] = (p[1] - base) * up;
  p[2] *= 10;
  n[0] /= 10;
  n[1] /= up;
  n[2] /= 10;
};
const DRAGON_CHANGES = "reduced; rescaled to sourced sizes; separated into capsule and trunk; its materials made into one new picture drawn by this package, with contact shade";
const inCapsule = across(0.0031, 4.5 / (0.4883 - 0.0031));
const TRUNK_TALL = 3.942;
const inTrunk = across(-0.3201, TRUNK_TALL / (0.04 + 0.3201));

const capsuleHull: HullPainter = together(
  (azimuth, y, spot) => {
    const n = (hullNoise(azimuth, y, 9, 1.4, 33) - 0.5) * 7;
    spot.r += n;
    spot.g += n;
    spot.b += n;
  },
  hoop(0.72, 0.014, [120, 121, 123], 0.5),
  hoop(2.02, 0.012, [142, 143, 145], 0.4),
);
/** Lifted off the surface it lies on. */
const proud = (one: Chunk, by: number): Chunk => ({ ...one, positions: one.positions.map((v, i) => v + one.normals[i] * by) });
const capsuleParts = (cargo: boolean): Chunk[] => [
  ...cut(
    [
      { node: /^Object_(9|13|15|18)$/, material: /BIALY|plastic/, paint: "white", ratio: 0.32, error: 0.005, hull: true },
      { node: /^Object_1[0-9]$/, material: /czarny/, paint: "black", ratio: 0.28, error: 0.005 },
      { node: /^Object_12$/, paint: cargo ? "white" : "glass", ratio: 0.6, error: 0.003 },
      { node: /^Object_11$/, paint: cargo ? "ring-pale" : "ring", ratio: 0.25, error: 0.005 },
    ],
    inCapsule,
    fromDragon,
  ).map((one, i) => (cargo && i === 2 ? proud(one, 0.014) : one)),
  // the bays' covers
  ...(cargo ? [64.5, 115.5, 244.5, 295.5].map((a) => lathe("white", [[1.998, 0.6], [2.002, 1], [1.988, 1.79]], 6, { from: rad(a - 19.5), to: rad(a + 19.5), hull: true })) : []),
];
const TRUNK_R = 1.87;
/** Solar cells round one half and white radiator panels round the other. */
const trunkHull: HullPainter = (azimuth, y, spot) => {
  const lit = Math.cos(azimuth) > 0;
  const column = ((azimuth / (2 * Math.PI)) * 48) % 1;
  const seam = Math.min(column, 1 - column) * ((2 * Math.PI * TRUNK_R) / 48);
  if (lit) {
    const n = (hullNoise(azimuth, y, 12, 1, 37) - 0.5) * 7;
    lay(spot, [WHITE.colour[0] + n, WHITE.colour[1] + n, WHITE.colour[2] + n], 1);
    lay(spot, [112, 113, 116], 0.6 * Math.exp(-((seam / 0.012) ** 2)));
    return;
  }
  const rows = (y / 0.155) % 1;
  const cell = Math.floor(y / 0.155) * 53 + Math.floor((azimuth / (2 * Math.PI)) * 48);
  const own = Math.sin(cell * 12.9898) * 3;
  lay(spot, [15 + own, 19 + own, 42 + own * 1.6], 1, 0.24, 0.45);
  lay(spot, [74, 80, 98], 0.75 * Math.exp(-((seam / 0.01) ** 2)), 0.4, 0.6);
  lay(spot, [74, 80, 98], 0.55 * Math.exp(-(((Math.min(rows, 1 - rows) * 0.155) / 0.008) ** 2)), 0.4, 0.6);
};
const trunkParts = (cargo: boolean): Chunk[] => [
  lathe("white", [[TRUNK_R, 0], [TRUNK_R, TRUNK_TALL - 0.12]], 72, { hull: true }),
  lathe("dark", [[TRUNK_R - 0.03, 0], [TRUNK_R - 0.03, TRUNK_TALL - 0.1]], 48, { flip: true }),
  lathe("ring", [[TRUNK_R - 0.03, 0], [TRUNK_R, 0]], 48),
  ...cut(
    [
      { node: /^Object_4$/, paint: "white", ratio: 0.9, error: 0.002 },
      { node: /^Object_5$/, paint: "black", ratio: 0.3, error: 0.003 },
      { node: /^Object_6$/, paint: "solar", ratio: 1, error: 0 },
    ],
    inTrunk,
    fromDragon,
  ).map((one) => {
    // the skin is this package's own circle: from the source only what stands out from it, and for the cargo version not the fins over the middle of each half
    const kept: number[] = [];
    for (let t = 0; t < one.indices.length; t += 3) {
      const ids = one.indices.slice(t, t + 3);
      const out = Math.max(...ids.map((v) => Math.hypot(one.positions[v * 3], one.positions[v * 3 + 2])));
      const side = Math.min(...ids.map((v) => Math.abs(one.positions[v * 3])));
      const low = Math.min(...ids.map((v) => one.positions[v * 3 + 1]));
      if ((out > TRUNK_R + 0.02 || low > 3.5) && !(cargo && low < 3.4 && side < 0.8)) kept.push(...ids);
    }
    return packed({ ...one, indices: kept });
  }),
];
for (const cargo of [false, true]) {
  const id = cargo ? "cargo-dragon-2" : "dragon-2";
  const changes = cargo ? `${DRAGON_CHANGES}; changed into the cargo version: its windows and engine bays closed, two of its four fins left out` : DRAGON_CHANGES;
  models.push(() => ({ file: `dragon-${id}-capsule.glb`, part: "capsule", chunks: capsuleParts(cargo), hull: capsuleHull, size: [1024, 800, 512], quality: 82, uneven: true, extras: DRAGON_EXTRAS, changes }));
  models.push(() => ({ file: `dragon-${id}-trunk.glb`, part: "trunk", chunks: trunkParts(cargo), hull: trunkHull, size: [1024, 800, 512], quality: 72, extras: DRAGON_EXTRAS, changes }));
}

for (const make of models) {
  const model = make();
  if (model.file.includes(only)) await write(model);
}
