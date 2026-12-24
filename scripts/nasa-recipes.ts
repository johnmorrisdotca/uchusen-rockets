// What is taken from each of NASA's models, and how: where each part begins, how its triangles reach this package's convention, which marks are painted out and which materials are left out. Scales come from the sourced sizes.
// Every mark was found by looking: at the file's pictures, then at the result from every side. These models are NASA's; no logo, insignia, flag or lettering is shipped.
import type { Finish } from "./detail/kit.ts";

type V3 = readonly [number, number, number];
import { placer } from "./model-recipes.ts";
import { starlinkPlaces } from "./starlink-wings.ts";
import { SPECK_FLOOR } from "./trim-specks.ts";

/** [x, y, width, height] as fractions of a picture, from its top left. */
export type Rect = readonly [number, number, number, number];
export interface Patch {
  to: Rect;
  /** Painted over from this clean part of the same picture. */
  from?: Rect;
  /** Or with this colour. */
  fill?: string;
}
export interface NasaPart {
  id: string;
  place: (p: number[], n: number[]) => void;
  /** At most this many triangles. */
  triangles: number;
  /** Metres the surface may move. */
  error?: number;
  /** True where the model may not draw this part at all: nothing falling in it is then no file and this package's own paint shows for it. Without it, a part nothing falls in stops the run, so a typo cannot drop a file unseen. */
  optional?: boolean;
  /** For a part of many separate small pieces, which the simplifier cannot join: when it is still over its size after simplifying, it is brought down by position alone, with this share of the part's size as the most it may move. */
  sloppy?: number;
  /** A flat panel the model draws as thousands of separate cells, a simplifier cannot merge them: its cells are drawn into pictures, one flat quad for each rectangle of them (`scripts/sheets.ts`), and what stands outside those rectangles is simplified as usual. */
  sheets?: {
    /** The materials whose cells make the panel. */
    blanket: RegExp;
    /** Pixels a unit of the file's space, on each picture. */
    perUnit: number;
    /** The axis, in the file's space, the cells lie across. */
    across: number;
    /** How far a triangle may stand off the cells and still be drawn into the picture, in the file's units. */
    reach: number;
  };
}
/** A connected piece of a file's mesh: the triangles that touch, welded, with the box they fill in the file's own space. */
export interface PieceBox {
  min: readonly number[];
  max: readonly number[];
  triangles: number;
}
export interface NasaRecipe {
  id: string;
  /** Under the sources folder. Its first file's material names go bare; another's carry its file's name. */
  files: readonly string[];
  title: string;
  /** The dataset's page. */
  source: string;
  changes: string;
  /** Whose the model is when it is not NASA's: the author and the licence line written into each part's file. */
  credit?: { author: string; license: string };
  parts: readonly NasaPart[];
  /** Every place a node stands, when a file holds one of what the craft has many of: each a change to a point and its normal in the file's space, after which the part's own `place` runs. */
  places?: (node: string) => readonly ((point: number[], normal: number[]) => void)[];
  /** A file used more than once, each copy moved by this much in the first file's space. */
  copies?: readonly { file: string; at: readonly [number, number, number] }[];
  /** A binary STL, turned in the file's own space before it is scaled: degrees about X, then Y, then Z, then this shift. */
  moves?: Readonly<Record<string, { spin?: readonly [number, number, number]; at?: readonly [number, number, number] }>>;
  /** Which part a triangle belongs to, by its middle in the file's own space, its material, its node and the connected piece it is part of; null leaves it out. */
  partOf: (centre: readonly number[], material: string, node: string, file: string, piece: PieceBox) => NasaPart | null;
  patches?: Readonly<Record<string, readonly Patch[]>>;
  /** A material's plain colour in place of its own or its picture, in linear values. */
  colours?: Readonly<Record<string, readonly [number, number, number]>>;
  /** For a model of plain colours: the finish and the colour ("#rrggbb") each material takes. The part then has no picture, only a draw for each finish, so its foil and paint wear the skins of src/element/surface.ts. Every material needs one. */
  finishes?: Readonly<Record<string, readonly [Finish, string]>>;
  /** Sorts a source's one material into several, by the triangle's middle in the file's own space, its node and the piece it is part of: the name to use in place of the material's own. */
  sort?: (material: string, centre: readonly number[], node: string, piece: PieceBox) => string;
  /** Flat panels the file has as plain boxes, square to its axes, to be drawn as cells with lines between them: the materials (after `sort`) that are panels, how long about a cell is and how wide a line, in metres. Their faces take the materials "cell" and "line". */
  panels?: { of: RegExp; cell: readonly [number, number]; line: number };
  /** Solar panels drawn from their corners, where the file has one plate for many: each runs from `from` along `u` and `v`, in metres where the part stands, `across` cells each way, in a border `edge` wide with lines `line` wide. What lies beyond a `cut` (a point on it and the direction away from the panel) is left out. Their faces take the materials "cell" and "line", which need a colour. */
  plates?: { panels: readonly { from: V3; u: V3; v: V3 }[]; across: readonly [number, number]; edge: number; line: number; facing: V3; cuts: readonly { at: V3; out: V3 }[] };
  /** A material's picture at this share of its size. */
  pictureScale?: Readonly<Record<string, number>>;
  /** The largest picture a part may have, in pixels on a side. */
  atlas?: number;
  quality?: number;
  metal?: number;
  rough?: number;
  /** Let free edges move: for a model whose pieces can take it. */
  freeBorders?: boolean;
  /** Weld a place's vertices even when each face stored its own normal, so a flat-shaded file can be simplified. Picture seams stay split. */
  looseWeld?: boolean;
  /** Leave out every loose piece of the finished part whose longest side is under this many metres (`scripts/trim-specks.ts`): the specks a reduced model floats round itself. */
  trimBelow?: number;
  /** A triangle with a side of its box over this many of the file's units is cut up first, so a facet that runs the length of a hull falls where each piece of it stands. */
  maxTriangle?: number;
}

const FOLDER = "nasa-3d-resources";
const page = (slug: string) => `https://data.nasa.gov/dataset/${slug}`;

// The orbiter: nose towards +x, its top towards +z, its span along y. 1,471 units from the tail's tip to the nose, scaled to the sourced 37.24 m, which gives a span of 23.7 m against the sourced 23.79 m. Stood on its tail with its belly
// towards +Z and its back towards the tank's far side, as the code-made orbiter stands.
const ORBITER_SCALE = 37.24 / 1471.07;
const ORBITER: NasaPart = {
  id: "orbiter",
  triangles: 30_000,
  error: 0.012,
  place: (p, n) => {
    const [x, y, z] = p;
    p[0] = y * ORBITER_SCALE;
    p[1] = (x + 706.07) * ORBITER_SCALE;
    p[2] = -(z + 30) * ORBITER_SCALE;
    const [nx, ny, nz] = n;
    n[0] = ny;
    n[1] = nx;
    n[2] = -nz;
  },
};
const ET_SCALE = 46.88 / 1879.7;
const EXTERNAL_TANK: NasaPart = {
  id: "external-tank",
  triangles: 20_000,
  error: 0.012,
  // nose towards +x, the orbiter's side towards +y. The hull's axis is 23 units below the file's
  place: (p, n) => {
    const [x, y, z] = p;
    p[0] = -z * ET_SCALE;
    p[1] = (x + 939.85) * ET_SCALE;
    p[2] = -(y + 23) * ET_SCALE;
    const [nx, ny, nz] = n;
    n[0] = -nz;
    n[1] = nx;
    n[2] = -ny;
  },
};
const SRB_SCALE = 45.46 / 1781.16;
const SRB: NasaPart = {
  id: "srb",
  triangles: 20_000,
  error: 0.012,
  place: (p, n) => {
    const [x, y, z] = p;
    p[0] = y * SRB_SCALE;
    p[1] = (x + 890.58) * SRB_SCALE;
    p[2] = -z * SRB_SCALE;
    const [nx, ny, nz] = n;
    n[0] = ny;
    n[1] = nx;
    n[2] = -nz;
  },
};

// The lunar module, file up +y, 5.02 units from the footpads to the top antenna: scaled to the sourced 7.04 m. Its descent stage is what is under y 2.1 in the file, which then stands 3.25 m against the sourced 3.231 m.
const LM_SCALE = 7.04 / 5.02;
const LM_CUT = 2.1;
const LM_DESCENT: NasaPart = { id: "descent", triangles: 34_000, error: 0.006, place: placer([0, 0.1, 0], LM_SCALE, LM_SCALE, 0) };
const LM_ASCENT: NasaPart = { id: "ascent", triangles: 26_000, error: 0.006, place: placer([0, LM_CUT, 0], LM_SCALE, LM_SCALE, 0) };

// Apollo docked to Soyuz, lying along x: Apollo's engine at -12.26, its nose at -0.42, the docking module to 1.78, Soyuz's docking end at 1.58 and its tail at 9.39. Each stood on end and scaled to its own sourced length and width.
const AS_ALONG = (from: number, along: number, radial: number, axisY: number, axisZ: number): NasaPart["place"] => (p, n) => {
  const [x, y, z] = p;
  p[0] = (y - axisY) * radial;
  p[1] = (x - from) * along;
  p[2] = -(z - axisZ) * radial;
  const [nx, ny, nz] = n;
  n[0] = ny / radial;
  n[1] = nx / along;
  n[2] = -nz / radial;
};
const AS_ALONG_CSM = 11 / (-0.42 + 12.26);
const AS_CSM: NasaPart = { id: "csm", triangles: 16_000, error: 0.004, place: AS_ALONG(-12.26, AS_ALONG_CSM, 3.9 / 5.12, 0.23, -0.03) };
const AS_DOCK: NasaPart = { id: "docking-module", triangles: 7_000, error: 0.003, place: AS_ALONG(-0.74, AS_ALONG_CSM, 3.9 / 5.12, -0.07, -0.11) };
const AS_SOYUZ: NasaPart = { id: "soyuz", triangles: 13_000, error: 0.004, place: AS_ALONG(1.58, 7.48 / (9.39 - 1.58), 2.72 / 3.3, 0.08, -0.03) };

// Gemini, up +y, 13.67 units tall: scaled to the sourced 5.61 m, which gives 2.96 m across against the sourced 3 m wide. The adapter is what stands under y 5.95.
const GEMINI_SCALE = 5.61 / 13.67;
const GEMINI_CUT = 5.95;
const GEMINI_ADAPTER: NasaPart = { id: "adapter", triangles: 24_000, error: 0.004, place: placer([0.09, 0.14, 0], GEMINI_SCALE, GEMINI_SCALE, 0) };
const GEMINI_CAPSULE: NasaPart = { id: "capsule", triangles: 14_000, error: 0.004, place: placer([0.09, GEMINI_CUT, 0], GEMINI_SCALE, GEMINI_SCALE, 0) };

// Friendship 7, up +y from 0.86 to 10.09, 5.99 units across: scaled to the sourced 3.3 m long and 1.8 m wide. Those are two scales, 19% apart: the file is stouter than its sources.
const MERCURY: NasaPart = { id: "capsule", triangles: 40_000, error: 0.002, place: placer([-0.085, 0.86, 0.655], 3.3 / 9.23, 1.8 / 5.99, 0) };

// Jupiter-C, up +y, 17.47 units: scaled to the sourced 21.3 m, which gives 1.83 m across against the sourced 1.8 m.
// Its 23 named objects fall into four stages: the tail unit with its fins (y 1.36 to 3.9), the Redstone body with four small fittings (3.9 to 16.23), the spinning tub with its clustered motors (16.085 to 17.27) and the top
// stage with Explorer 1 (17.25 to 18.83). Each stands in a frame of its own at its base.
const JUPITER_SCALE = 21.3 / 17.47;
const jupiterPart = (id: string, base: number, triangles: number): NasaPart => ({ id, triangles, error: 0.01, place: placer([-0.135, base, 0], JUPITER_SCALE, JUPITER_SCALE, 0) });
const JC_TAIL = jupiterPart("tail", 1.362, 3_000);
const JC_BODY = jupiterPart("first-stage", 3.901, 5_000);
const JC_TUB = jupiterPart("tub", 16.085, 2_500);
const JC_TOP = jupiterPart("fourth-stage", 17.25, 1_500);
const JC_TAIL_NODES = /^(jupiterc_[2578]|jupiterc_6|jupiterc_9|jupiterc10|pCube3)/;
const JC_TUB_NODES = /^(pCylinder2|jupiterc1[1-6]|pCube5)/;

// The station, its truss along z, 45.54 units with its arrays: scaled to the sourced 109 m. Turned so the truss runs across the front, and its module run put on the axis. A ball of stray pieces far above it, at y 40
// and over, is left out. Then every part is cut out by where it stands in that frame, each in a frame of its own at its base, or at its root for one that lies out from the run: the module run stacks up the axis from
// Zvezda's aft, the laboratories lie out along ±X from Harmony, the airlock and the visiting craft lie out along ±Z, and the truss, its arrays and its radiators stand where the model has them.
const ISS_SCALE = 109 / 45.54;
const issWhole = placer([0, -4.17, -0.006], ISS_SCALE, ISS_SCALE, 90);
/** A part of the station in a frame of its own: the whole station's frame, moved so that `origin` is at its origin. */
const issPart = (id: string, origin: readonly [number, number, number], triangles: number): NasaPart => ({
  id,
  triangles,
  error: 0.03,
  place: (p, n) => {
    issWhole(p, n);
    p[0] -= origin[0];
    p[1] -= origin[1];
    p[2] -= origin[2];
  },
});
const ISS_AFT = 8.7;
const ISS_ZARYA = 20.6;
const ISS_UNITY = 31.4;
const ISS_DESTINY = 36.1;
const ISS_HARMONY = 42.4;
const ISS_LAB_Y = 45;
const ISS_LAB_ROOT = 1.85;
const ISS_SIDE = 2;
const ISS_PARTS: Readonly<Record<string, NasaPart>> = {
  "soyuz-aft": issPart("soyuz-aft", [0, 3.2, 0], 1_600),
  zvezda: issPart("zvezda", [0, ISS_AFT, 0], 4_500),
  zarya: issPart("zarya", [0, ISS_ZARYA, 0], 3_500),
  unity: issPart("unity", [0, ISS_UNITY, 0], 3_500),
  destiny: issPart("destiny", [0, ISS_DESTINY, 0], 2_500),
  harmony: issPart("harmony", [0, ISS_HARMONY, 0], 3_000),
  columbus: issPart("columbus", [ISS_LAB_ROOT, ISS_LAB_Y, 0], 2_000),
  kibo: issPart("kibo", [-ISS_LAB_ROOT, ISS_LAB_Y, 0], 3_500),
  airlock: issPart("airlock", [0, 33.9, -1.3], 2_500),
  "soyuz-zvezda-nadir": issPart("soyuz-zvezda-nadir", [0, 15.7, -ISS_SIDE], 1_800),
  "soyuz-zvezda-zenith": issPart("soyuz-zvezda-zenith", [0, 19, ISS_SIDE], 1_800),
  "soyuz-zarya-nadir": issPart("soyuz-zarya-nadir", [0, 25.7, -ISS_SIDE], 1_800),
  "truss-s0": issPart("truss-s0", [0, 33, 2.5], 1_500),
  "truss-s1": issPart("truss-s1", [7, 33, 2.5], 3_500),
  "truss-p1": issPart("truss-p1", [-7, 33, 2.5], 3_500),
  "truss-s3-s4": issPart("truss-s3-s4", [19, 33, 2.5], 3_000),
  "truss-p3-p4": issPart("truss-p3-p4", [-19, 33, 2.5], 3_000),
  "truss-s5": issPart("truss-s5", [33, 33, 2.5], 800),
  "truss-p5": issPart("truss-p5", [-33, 33, 2.5], 800),
  "truss-s6": issPart("truss-s6", [38, 33, 2.5], 1_200),
  "truss-p6": issPart("truss-p6", [-38, 33, 2.5], 1_200),
  "arrays-s4": issPart("arrays-s4", [35.5, 34.5, 2.5], 800),
  "arrays-p4": issPart("arrays-p4", [-35.5, 34.5, 2.5], 800),
  "arrays-s6": issPart("arrays-s6", [50.5, 34.5, 2.5], 800),
  "arrays-p6": issPart("arrays-p6", [-50.5, 34.5, 2.5], 800),
  "radiators-starboard": issPart("radiators-starboard", [19, 33, 2.5], 700),
  "radiators-port": issPart("radiators-port", [-19, 33, 2.5], 700),
};
/** Which part a triangle of the station is, by its middle in the station's frame and the piece it belongs to. */
function issPartOf(centre: readonly number[], piece: PieceBox): NasaPart | null {
  const at = [...centre];
  const n = [0, 1, 0];
  issWhole(at, n);
  const [x, y, z] = at;
  const box = { min: [...piece.min], max: [...piece.max] };
  issWhole(box.min, [0, 1, 0]);
  issWhole(box.max, [0, 1, 0]);
  // the turn swaps and flips the box's sides: read them back in order
  const lo = [0, 1, 2].map((k) => Math.min(box.min[k], box.max[k]));
  const hi = [0, 1, 2].map((k) => Math.max(box.min[k], box.max[k]));
  const side = x < 0 ? "p" : "s";
  // a ball of stray pieces far above the station
  if (y > 80) return null;
  const ax = Math.abs(x);
  const segment = ISS_PARTS[ax <= 7 ? "truss-s0" : ax <= 19 ? `truss-${side}1` : ax <= 33 ? `truss-${side}3-${side}4` : ax <= 38 ? `truss-${side}5` : `truss-${side}6`];
  // the one rail the model runs the length of the truss, cut up, falls into the segments by where each piece of it stands
  if (hi[0] - lo[0] > 60) return segment;
  // the solar array wings, in two pairs each side, with their masts' feet on the truss
  if ((ax >= 30 && ax <= 40) || (ax >= 45 && ax <= 56)) return ISS_PARTS[`arrays-${side}${ax < 42 ? "4" : "6"}`];
  // the three radiators each side, hanging from the truss
  if (ax >= 13 && ax <= 25 && hi[1] - lo[1] > 15) return ISS_PARTS[`radiators-${side === "p" ? "port" : "starboard"}`];
  // the truss, a lattice nine metres deep, clear of the module run, by its segments
  if (y >= 32.5 && y <= 37.6 && ax > 2.5) return segment;
  // the two laboratories across Harmony, Kibo with its logistics module and exposed facility, and the visiting craft lying out from the run
  if (y > 41 && x >= ISS_SIDE) return ISS_PARTS.columbus;
  if (y > 41 && x <= -ISS_SIDE) return ISS_PARTS.kibo;
  if (y >= ISS_UNITY && y < 36.5 && z <= -1.2) return ISS_PARTS.airlock;
  if (y >= 13.5 && y < 18 && z < -1.9) return ISS_PARTS["soyuz-zvezda-nadir"];
  if (y >= 17.5 && y < 21 && z > 1.9) return ISS_PARTS["soyuz-zvezda-zenith"];
  if (y >= 23.5 && y < 28 && z < -1.9) return ISS_PARTS["soyuz-zarya-nadir"];
  // the module run, from the Soyuz at the aft up to Harmony's cone
  if (y < ISS_AFT) return ISS_PARTS["soyuz-aft"];
  if (y < ISS_ZARYA) return ISS_PARTS.zvezda;
  if (y < ISS_UNITY) return ISS_PARTS.zarya;
  if (y < ISS_DESTINY) return ISS_PARTS.unity;
  if (y < ISS_HARMONY) return ISS_PARTS.destiny;
  return ISS_PARTS.harmony;
}

// Voyager Probe (A), file up +y. The high-gain antenna is a disc of 0.100 in x and z: scaled to the sourced 3.7 m. The record's marked face is its own material and is left out. One model serves Voyager 1 and Voyager 2.
// Turned so the long boom, which runs to +z in the file, lies across +x.
const VOYAGER_SCALE = 3.7 / 0.1;
const VOYAGER: NasaPart = { id: "craft", triangles: 14_000, error: 0.006, place: placer([0, -0.04972575, 0], VOYAGER_SCALE, VOYAGER_SCALE, 90) };

// Juno (B), one mesh and no picture. The two farthest array tips are 25.3437 apart: scaled to the sourced 20 m span. It carries no mark.
const JUNO_SCALE = 20 / 25.3437;
const JUNO: NasaPart = { id: "craft", triangles: 16_000, error: 0.01, place: placer([0, -2.475, 0], JUNO_SCALE, JUNO_SCALE, 0) };

// James Webb (B). The sunshield runs 20.996 of the file's units on its long side: scaled to the sourced 21.197 m. No picture.
const JWST_SCALE = 21.197 / 20.996;
const JWST: NasaPart = { id: "craft", triangles: 5_000, error: 0.12, place: placer([0, -3.161, 0], JWST_SCALE, JWST_SCALE, 0) };

// Roman (A). The primary mirror is 72.8 of the file's units across: scaled to the sourced 2.4 m. The file lies on its side, the aperture at -x and the solar array sun shield on +y: stood on the bus with the
// array towards -Z. The thousands of cells drawn flat on the array's own plate, at its very height, are left out, and the plate shows.
const ROMAN_SCALE = 2.4 / 72.8;
const ROMAN_AFT = 166.5;
const ROMAN: NasaPart = {
  id: "craft",
  triangles: 20_000,
  error: 0.06,
  place: (p, n) => {
    [p[0], p[1], p[2]] = [p[2] * ROMAN_SCALE, (ROMAN_AFT - p[0]) * ROMAN_SCALE, -p[1] * ROMAN_SCALE];
    [n[0], n[1], n[2]] = [n[2], -n[0], -n[1]];
  },
};
// The array's plate, from the file's corners: three columns, 68.3 and 69.6 of the file's units wide, each joined at -22.1, which makes six panels of about 2.3 by 3 m. NASA's press kit gives six of about 2 by 3 m. Two corners are cut. They stand 2 cm off the plate's own back, which the file has in the same plane.
const romanAt = (x: number, z: number): V3 => [z * ROMAN_SCALE, (ROMAN_AFT - x) * ROMAN_SCALE, -60.84 * ROMAN_SCALE];
const ROMAN_ARRAY: NonNullable<NasaRecipe["plates"]> = {
  panels: [68.01, -22.1].flatMap((x) => [-103.51, -34.8, 34.8].map((z, i) => ({ from: romanAt(x, z), u: [([68.71, 69.6, 68.71][i] as number) * ROMAN_SCALE, 0, 0] as V3, v: [0, 90.1 * ROMAN_SCALE, 0] as V3 }))),
  across: [8, 11],
  edge: 0.03,
  line: 0.014,
  facing: [0, 0, -1],
  cuts: [-1, 1].map((side) => ({ at: romanAt(-112.2, side * 43.11), out: [side * 61.1, 60.4, 0] as V3 })),
};

// Starlink V3, from the MIT model named in NOTICE.md: the bus, one panel and one yoke, its two wings built by `starlink-wings.ts`. Its metres are kept; it is stood on the thruster's end of the bus, its back towards +Z.
const STARLINK_V3: NasaPart = {
  id: "craft",
  triangles: 8_000,
  error: 0.02,
  place: (p, n) => {
    [p[0], p[1], p[2]] = [p[2], p[0] + 3.815, p[1]];
    [n[0], n[1], n[2]] = [n[2], n[0], n[1]];
  },
};
const starlinkV3 = (id: string, folded: boolean): NasaRecipe => ({
  id,
  files: ["starlink/starlink_v3.glb"],
  title: "Starlink V3 (starlink_v3.glb, from Starship-Simulator)",
  source: "https://github.com/wjacobs20301/Starship-Simulator/blob/10bff7dccde445422650967d142f5a93706a6ce5/public/models/starlink_v3.glb",
  changes: `its one panel and one yoke built into two wings of ten panels, ${folded ? "folded on the bus's back" : "open"}, by this package's own code; its normal and roughness pictures left out; its pictures shrunk and made into one. It carried no logo or lettering to remove.`,
  credit: { author: "William Jacobs", license: "MIT, Copyright (c) 2026 William Jacobs" },
  parts: [STARLINK_V3],
  places: (node) => starlinkPlaces(node, folded),
  partOf: () => STARLINK_V3,
  looseWeld: true,
  atlas: 1024,
  pictureScale: { SL_Hull: 0.25, SL_PhasedArray: 0.25, SL_Radiator: 0.25, SL_PanelBack: 0.25, SL_SolarCells: 0.5 },
});

// Parker. The heat shield spans 5.748 of the file's units: scaled to the sourced 2.4 m. Its pictures are replaced with plain colours.
const PARKER_SCALE = 2.4 / 5.748;
const PARKER: NasaPart = { id: "craft", triangles: 5_000, error: 0.02, place: placer([0, -2.6316, 0], PARKER_SCALE, PARKER_SCALE, 0) };

// Cassini (A). The high-gain antenna is 4.009 of the file's units across: scaled to the sourced 4 m.
const CASSINI_SCALE = 4 / 4.009;
const CASSINI: NasaPart = { id: "craft", triangles: 14_000, error: 0.01, place: placer([0, -8.2711, 0], CASSINI_SCALE, CASSINI_SCALE, 0) };

// Mir. The base block's wide section is 187 of the file's units across: scaled to NASA SP-4225's 4.15 m. The file has the base block down its y, its node and Kristall towards +y: turned over, so the base block stands on its node at y 0 with Kvant above it, as this package's plain shape does, and Kristall hangs below. The arrangement, Kristall on the front port with its arrays drawn in and Kvant 2 and Spektr at the sides, is that of 10 June to 17 July 1995 (NASA TP-98-207890).
const MIR_SCALE = 4.15 / 187.3;
const MIR: NasaPart = {
  id: "craft",
  triangles: 60_000,
  place: (p, n) => {
    [p[0], p[1], p[2]] = [(p[0] - 460.5) * MIR_SCALE, (512.5 - p[1]) * MIR_SCALE, -(p[2] + 937) * MIR_SCALE];
    [n[1], n[2]] = [-n[1], -n[2]];
  },
};
const wide = ({ min, max }: PieceBox) => max.map((v, k) => v - min[k]);
/** What each piece of Mir is, by its shape: the file has one material. The arrays are the flat boxes; the colours are from photographs of STS-71 to STS-91. */
function mirPiece(piece: PieceBox): string {
  const [x, y, z] = wide(piece);
  const [least, , most] = [x, y, z].sort((a, b) => a - b);
  if (piece.triangles === 12 && least < 12 && most > 100) return "array";
  if (most < 24) return "engine";
  if (piece.triangles === 24) return "radiator";
  if (piece.triangles === 32) return "fitting";
  if (piece.min[1] < -365) return "soyuz";
  return most > 150 || Math.max(x, y, z) / least < 1.25 ? "hull" : "blanket";
}

// Galileo. Its longest side is 232.1289 of the file's units: scaled to the sourced 11 m magnetometer boom.
const GALILEO_SCALE = 11 / 232.1289;
const GALILEO: NasaPart = { id: "craft", triangles: 13_000, error: 0.004, place: placer([0, -45.4269, 0], GALILEO_SCALE, GALILEO_SCALE, 0) };

// Pioneer. The high-gain antenna is already 2.74 of the file's units across, the sourced diameter, so the scale is 1.
const PIONEER: NasaPart = { id: "craft", triangles: 9_000, error: 0.004, place: placer([0, -6.7781, 0], 1, 1, 0) };

// New Horizons, file up +y, the dish on top. The high-gain antenna is 1.888 of the file's units across: scaled to the sourced 2.1 m. The file's clear cube (a box of 1 unit round the origin) is left out.
const NEW_HORIZONS_SCALE = 2.1 / 1.888;
const NEW_HORIZONS: NasaPart = { id: "craft", triangles: 9_000, error: 0.004, place: placer([0, -0.404, 0], NEW_HORIZONS_SCALE, NEW_HORIZONS_SCALE, 0) };
// Europa Clipper. The solar arrays already span 30.5004 of the file's units: scaled to the mission page's about 30 m. The lowest point is y -9.0107.
const EUROPA_SPAN = 30.5004;
const EUROPA_SCALE = 30 / EUROPA_SPAN;
const EUROPA: NasaPart = { id: "craft", triangles: 8_000, error: 0.2, place: placer([0, -9.0107, 0], EUROPA_SCALE, EUROPA_SCALE, 0) };

// Viking Lander. Its nodes flip Y and Z, so in the file's own space the three footpads sit at y 0.408 and the antenna points up. The pad centres are 10.642, 11.097 and 10.938 of the file's units apart: scaled to the sourced 2.21 m triangle. The axis is that centre in X and Z, and y 0.211, the bottom of the pads, so they sit on y = 0.
const VIKING_SIDE = (10.642 + 11.097 + 10.938) / 3;
const VIKING_SCALE = 2.21 / VIKING_SIDE;
const VIKING: NasaPart = { id: "craft", triangles: 14_000, error: 0.008, place: placer([0.159, 0.211, 0.113], VIKING_SCALE, VIKING_SCALE, 0) };

// Skylab lies along the file's X, from the telescope mount at x -21.5 to the workshop's far end at x 17.2, and its round body is 8.25 of the file's units across (blinn5, and the round slices). Stood on that end, scaled so the round body is the sourced 6.70 m. The file's Y, 29.45 to 41.23, and Z, -13.45 to 16.41, are centred.
const SKYLAB_SCALE = 6.7 / 8.25;
const SKYLAB_X1 = 17.196;
const SKYLAB_YC = (29.452 + 41.234) / 2;
const SKYLAB_ZC = (-13.445 + 16.407) / 2;
// The crawler-transporter, after its node's own turn, is 8.772 long in X, 7.195 wide in Z and 1.698 tall in Y, and its tracks sit 0.224 below the file's origin. Scaled so the length is the fact sheet's 131 feet. At that scale the width is about 32.75 m against the sheet's 114 feet, and the height is about 7.73 m, inside the sheet's 20 to 26 feet.
const CRAWLER_X0 = -4.14489750398144;
const CRAWLER_X1 = 4.627540399892894;
const CRAWLER_Y0 = -0.22400565749598206;
const CRAWLER_ZC = (-3.652694869714934 + 3.5422587824831955) / 2;
const CRAWLER_SCALE = (131 * 0.3048) / (CRAWLER_X1 - CRAWLER_X0);
const CRAWLER: NasaPart = {
  id: "craft",
  triangles: 40_000,
  error: 0.25,
  place: (p, n) => {
    const [x, y, z] = p;
    p[0] = (z - CRAWLER_ZC) * CRAWLER_SCALE;
    p[1] = (y - CRAWLER_Y0) * CRAWLER_SCALE;
    p[2] = ((x - CRAWLER_X0) - (CRAWLER_X1 - CRAWLER_X0) / 2) * CRAWLER_SCALE;
    const [nx, ny, nz] = n;
    n[0] = nz;
    n[1] = ny;
    n[2] = nx;
  },
};

// The Agena lies along the file's Z, engine at z -13.175 and the docking end at z 14.075. Its round body is 5.233 of the file's units across, centred at x 0.857, y 2.740, and a boom stands off that body. The file is shorter for its width than the summary, so the length and the width are scaled on their own: the length to 9.75 m, the round body to 1.5 m. Stood on the engine.
const AGENA_Z0 = -13.175089836120605;
const AGENA_Z1 = 14.07512378692627;
const AGENA_CX = 0.857;
const AGENA_CY = 2.74;
const AGENA_DIAM = 5.2333;
const AGENA_ALONG = 9.75 / (AGENA_Z1 - AGENA_Z0);
const AGENA_ACROSS = 1.5 / AGENA_DIAM;
const AGENA: NasaPart = {
  id: "craft",
  triangles: 18_000,
  error: 0.01,
  place: (p, n) => {
    const [x, y, z] = p;
    p[0] = (x - AGENA_CX) * AGENA_ACROSS;
    p[1] = (z - AGENA_Z0) * AGENA_ALONG;
    p[2] = (y - AGENA_CY) * AGENA_ACROSS;
    const [nx, ny, nz] = n;
    n[0] = nx;
    n[1] = nz;
    n[2] = ny;
  },
};

// Freedom 7 stands on the file's Y, heat shield at y 0.859 and the antenna cap at y 10.094. The round body is 5.934 of the file's units across, centred at x -0.327, z 0.656. The file is a little taller for its width than the early-years table, so the length and the width are scaled on their own: the length to 2.9 m, the width to 1.9 m. Those are the table's figures, not Friendship 7's 3.3 m by 1.8 m, which are the spacecraft article's. Stood on the heat shield.
const FREEDOM_Y0 = 0.8594599962234497;
const FREEDOM_CX = -0.32659149169921875;
const FREEDOM_CZ = 0.6564104557037354;
const FREEDOM_TALL = 9.234652400016785;
const FREEDOM_WIDE = 5.933751106262207;
const FREEDOM: NasaPart = {
  id: "capsule",
  triangles: 24_000,
  error: 0.002,
  place: placer([FREEDOM_CX, FREEDOM_Y0, FREEDOM_CZ], 2.9 / FREEDOM_TALL, 1.9 / FREEDOM_WIDE, 0),
};

const SKYLAB: NasaPart = {
  id: "craft",
  triangles: 16_000,
  error: 0.03,
  place: (p, n) => {
    const [x, y, z] = p;
    p[0] = (y - SKYLAB_YC) * SKYLAB_SCALE;
    p[1] = (SKYLAB_X1 - x) * SKYLAB_SCALE;
    p[2] = (z - SKYLAB_ZC) * SKYLAB_SCALE;
    const [nx, ny, nz] = n;
    n[0] = ny;
    n[1] = -nx;
    n[2] = nz;
  },
};

export const NASA_RECIPES: readonly NasaRecipe[] = [
  {
    id: "space-shuttle-stack",
    files: [`${FOLDER}/shuttle-d.glb`, `${FOLDER}/shuttle-d-door-prt.glb`, `${FOLDER}/shuttle-d-door-stb.glb`],
    title: "Shuttle (Hi-Res)",
    source: page("nasa-3d-models-shuttle-hi-res"),
    changes: "the agency mark, the flag, the country's name and the rest of the lettering painted out of its pictures; its open bay closed with its own doors and what was inside it left out; its engines put in place; reduced; rescaled to the sourced length; stood upright; its materials made into one picture",
    parts: [ORBITER],
    // its engines come in files of their own, one engine each with its origin at the gimbal: three main engines where the aft picture draws them, two on the pods
    copies: [
      { file: `${FOLDER}/shuttle-d-eng.glb`, at: [-490, 0, 64] },
      { file: `${FOLDER}/shuttle-d-eng.glb`, at: [-523, 53, -28] },
      { file: `${FOLDER}/shuttle-d-eng.glb`, at: [-523, -53, -28] },
      { file: `${FOLDER}/shuttle-d-rcs.glb`, at: [-516, 80, 78] },
      { file: `${FOLDER}/shuttle-d-rcs.glb`, at: [-516, -80, 78] },
    ],
    // the bay is shut by its own doors, so what is inside it goes
    partOf: (_centre, material) => (/^(shut-bay|shut-handrails|shut-cam|bay )/.test(material) ? null : ORBITER),
    patches: {
      wingtop: [
        { to: [0.05, 0.205, 0.115, 0.12], from: [0.07, 0.335, 0.05, 0.012] },
        { to: [0.095, 0.645, 0.08, 0.115], from: [0.19, 0.645, 0.08, 0.115] },
      ],
      "side stb": [{ to: [0.133, 0.37, 0.28, 0.28], from: [0.42, 0.37, 0.14, 0.28] }],
      "side prt": [{ to: [0.133, 0.4, 0.28, 0.28], from: [0.42, 0.4, 0.14, 0.28] }],
    },
    // the file leaves these pale, and on the real one they are as black as the belly
    colours: { "belly flap": [0.015, 0.015, 0.017], "fusolage aft fla": [0.015, 0.015, 0.017] },
    atlas: 2048,
    quality: 0.78,
  },
  {
    id: "space-shuttle-stack",
    files: [`${FOLDER}/parts-et.glb`, `${FOLDER}/parts-srb.glb`],
    title: "Shuttle Parts (Hi-Res)",
    source: page("nasa-3d-models-shuttle-parts-hi-res"),
    changes: "reduced; rescaled to the sourced lengths; stood upright; the tank's nose cap made dark and its spike bare metal, as in photographs; its materials made into one picture; its pictures shrunk",
    parts: [EXTERNAL_TANK, SRB],
    partOf: (_centre, _material, _node, file) => (file.endsWith("parts-et.glb") ? EXTERNAL_TANK : SRB),
    // photographs of the tank's nose show a dark cap with a bare metal spike, where the file has cream
    colours: { et_top_nose: [0.035, 0.026, 0.02], et_top_nose2: [0.035, 0.026, 0.02], et_top_tip: [0.55, 0.55, 0.56] },
    pictureScale: { [`${FOLDER}/parts-srb.glb/srb all`]: 0.4 },
    atlas: 1536,
    quality: 0.78,
  },
  {
    id: "lunar-module",
    files: [`${FOLDER}/lm.glb`],
    title: "Apollo Lunar Module",
    source: page("nasa-3d-models-apollo-lunar-module"),
    changes: "the flag and the country's name removed with the two plates that carried them; reduced from 97,588 triangles; rescaled to the sourced height; separated into its two stages; its materials made into one picture",
    parts: [LM_DESCENT, LM_ASCENT],
    partOf: (centre, material, node) => {
      if (material === "blinn8SG.001" || material === "blinn12SG.001") return null;
      // the legs' struts and the frames the ascent stage stands on run above the cut
      return centre[1] < 2.47 || node === "pCylinder1" || (centre[1] < 2.95 && /^group7[345]/.test(node)) || (centre[1] < 2.5 && node.startsWith("group31")) || (centre[1] < 3.1 && material === "blinn7SG.002") ? LM_DESCENT : LM_ASCENT;
    },
    atlas: 512,
  },
  {
    id: "apollo-soyuz",
    files: [`${FOLDER}/apollo-soyuz.glb`],
    title: "Apollo Soyuz",
    source: page("nasa-3d-models-apollo-soyuz"),
    changes: "the flags and the countries' names painted out of its pictures; reduced from 32,996 triangles; rescaled to the sourced lengths and widths; stood on end; separated into its three craft; its materials made into one picture",
    parts: [AS_CSM, AS_DOCK, AS_SOYUZ],
    partOf: (centre, material) => (material === "blinn2SG" || material === "blinn7SG" ? AS_SOYUZ : centre[0] < -0.5 ? AS_CSM : centre[0] < 1.74 ? AS_DOCK : AS_SOYUZ),
    colours: { lambert5SG: [0.53, 0.71, 0.61] },
    patches: { blinn11SG: [{ to: [0.36, 0.08, 0.27, 0.2], from: [0.36, 0.36, 0.27, 0.2] }] },
    atlas: 1024,
  },
  {
    id: "gemini",
    files: [`${FOLDER}/gemini.glb`],
    title: "Gemini",
    source: page("nasa-3d-models-gemini"),
    changes: "the flag and the country's name painted out of its picture; rescaled to the sourced length; separated into adapter and capsule; its materials made into one picture",
    parts: [GEMINI_ADAPTER, GEMINI_CAPSULE],
    partOf: (centre) => (centre[1] < GEMINI_CUT ? GEMINI_ADAPTER : GEMINI_CAPSULE),
    patches: { blinn3SG: [{ to: [0.28, 0.58, 0.44, 0.38], from: [0.28, 0.1, 0.44, 0.38] }] },
    pictureScale: { blinn3SG: 0.6, lambert2SG: 0.7, blinn6SG: 0.7, blinn5SG: 0.8, blinn7SG: 0.6 },
    atlas: 1536,
  },
  {
    id: "mercury",
    files: [`${FOLDER}/friendship7.glb`],
    title: "Friendship 7",
    source: page("nasa-3d-models-friendship-7"),
    changes: "reduced from 164,622 triangles; rescaled to the sourced length and width; its materials, which NASA's copy leaves all one grey, given plain colours judged from photographs",
    parts: [MERCURY],
    partOf: () => MERCURY,
    colours: { "blinn2SG.002": [0.03, 0.03, 0.035], "lambert6SG.001": [0.09, 0.09, 0.1], "blinn1SG.002": [0.05, 0.05, 0.06], "lambert3SG.001": [0.45, 0.45, 0.45], "lambert2SG.001": [0.2, 0.2, 0.2], "blinn6SG.002": [0.5, 0.5, 0.5], "blinn5SG.002": [0.5, 0.5, 0.5], "blinn3SG.002": [0.1, 0.1, 0.1], "anisotropic1SG.001": [0.02, 0.03, 0.04] },
    atlas: 256,
  },
  {
    id: "jupiter-c",
    files: [`${FOLDER}/jupiter-c.glb`],
    title: "Jupiter-C",
    source: page("nasa-3d-models-jupiter-c"),
    changes: "the lettering removed with the two pictures that carried it, which are plain white here; rescaled to the sourced height; separated into its tail unit, Redstone body, spinning tub and top stage by its own named objects; its materials made into one picture a part",
    parts: [JC_TAIL, JC_BODY, JC_TUB, JC_TOP],
    partOf: (_centre, _material, node) => (JC_TAIL_NODES.test(node) ? JC_TAIL : JC_TUB_NODES.test(node) ? JC_TUB : node.startsWith("pCylinder3") ? JC_TOP : JC_BODY),
    // its two pictures are lettering and stray lines on white: plain white is what is left once the marks are gone. The file's blue band above the tail is on no photograph of the vehicle, so it is the body's white
    colours: { jupiterc_blinn6S: [1, 1, 1], jupiterc_blinn7S: [1, 1, 1], jupiterc_blinn2S: [1, 1, 1] },
    atlas: 256,
  },
  {
    id: "iss",
    files: [`${FOLDER}/iss-b.glb`],
    title: "ISS",
    source: page("nasa-3d-models-iss"),
    changes: "reduced from 174,440 triangles; a ball of stray pieces far above it left out; rescaled to the sourced length; separated into its modules, truss segments, arrays, radiators and visiting craft by where each stands; its materials, which NASA's copy leaves all one grey, given plain colours judged from photographs; one picture a part",
    parts: Object.values(ISS_PARTS),
    partOf: (centre, _material, _node, _file, piece) => issPartOf(centre, piece),
    colours: { "lambert7SG.001": [0.28, 0.16, 0.05], "bendedtruss_blin.001": [0.5, 0.5, 0.5], "blinn1SG.001": [0.62, 0.62, 0.6], "blinn3SG.001": [0.55, 0.55, 0.53], "lambert3SG.001": [0.7, 0.7, 0.68], "anisotropic1SG.001": [0.45, 0.45, 0.46], "soyuz_blinn4SG.001": [0.5, 0.5, 0.48] },
    maxTriangle: 2,
    atlas: 256,
  },
  {
    id: "voyager",
    files: [`${FOLDER}/voyager-a.glb`],
    title: "Voyager Probe (A)",
    source: "https://science.nasa.gov/3d-resources/voyager-probe-a/",
    changes: "the record is a plain gold disc with no mark; reduced from 29,911 triangles; rescaled so the high-gain antenna is the sourced 3.7 m; its bronze blankets and struts changed to the black of NASA's photographs of the flight craft",
    parts: [VOYAGER],
    partOf: () => VOYAGER,
    // black blankets and struts, a white dish and pale louvres (NASA's PIA21736 and PIA21740)
    finishes: {
      VoyagerDish: ["white", "#dcdad3"],
      VoyagerDishRods: ["white", "#c9c7c0"],
      VoyagerDishGold: ["gold-foil", "#c79a45"],
      VoyagerDiskEmblem: ["satin", "#d6a53d"],
      VoyagerBase: ["dark-foil", "#1b1b1d"],
      VoyagerRing: ["dark-foil", "#202022"],
      VoyagerMidTriangle: ["dark-foil", "#1b1b1d"],
      VoyagerBronzeDetail: ["dark-foil", "#1e1e20"],
      "VoyagerBronzeDetail-sm": ["dark-foil", "#1e1e20"],
      VoyagerDetailGold: ["white", "#a8946a"],
      VoyagerGreyDetail: ["engine-metal", "#55575a"],
      "VoyagerGreyDetail-sm": ["engine-metal", "#6b6d70"],
      VoyagerSilverDetail: ["engine-metal", "#c9cacb"],
      "VoyagerSilverDetail-sm": ["engine-metal", "#8d8f92"],
      "VoyagerWhiteDetail-sm": ["white", "#d2d0c9"],
      "Default.003": ["engine-metal", "#8d8f92"],
    },
    looseWeld: true,
    freeBorders: true,
  },
  {
    id: "juno",
    files: [`${FOLDER}/juno-b.glb`],
    title: "Juno (B)",
    source: "https://science.nasa.gov/3d-resources/juno-b/",
    changes: "reduced from 29,856 triangles; rescaled so the arrays' tip-to-tip is the sourced 20 m; its yellow body and blue arrays changed to the silver-grey blankets and dark cells of NASA's photographs. It carried no mark to remove.",
    parts: [JUNO],
    partOf: () => JUNO,
    // silver-grey blankets, the dish's cover too, and brown-black cells (NASA's KSC-2011-3270)
    finishes: {
      "GPMcore-SolarFaces1": ["solar", "#291e21"],
      "GPMcore-SolarFaces2": ["solar", "#201718"],
      "GPMcore-SolarFaces3": ["solar", "#261b1e"],
      "GPMcore-SolarFaces4": ["solar", "#22191a"],
      "GPMcore-SolarFaces5": ["solar", "#23191c"],
      "GPMcore-SolarFaces6": ["solar", "#281d20"],
      "GPMcore-SolarFaces7": ["solar", "#251b1d"],
      "GPMcore-SolarFaces8": ["solar", "#22191b"],
      "JUNO-solar-face": ["solar", "#221a1a"],
      "JUNO-solar-edge": ["engine-metal", "#6d6a66"],
      "JUNO-Main-gold-sm": ["silver-blanket", "#d2cfc7"],
      "JUNO-bronze-sm": ["silver-blanket", "#b9b2a3"],
      "JUNO-white-sm": ["white", "#cfcdc6"],
      "JUNO-black-bottom-sm": ["dark-foil", "#1c1c1e"],
      "JUNO-black-fl": ["dark-foil", "#1f1f21"],
      "JUNO-black-sm": ["dark-foil", "#1f1f21"],
      "Main Dish": ["silver-blanket", "#d2cfc7"],
      "Main Dish-black": ["soot", "#1c1c1e"],
      "Stereo-Detail1-bronze": ["kapton", "#8f7347"],
      "Stereo-Detail2-dkgrey": ["engine-metal", "#5a5c5f"],
      "Stereo-Detail3-white": ["white", "#d2d0c9"],
      "Stereo-Detail4-silver": ["engine-metal", "#96989b"],
      "Stereo-Detail6-gold": ["kapton", "#b58a45"],
      Default: ["engine-metal", "#8d8f92"],
    },
    looseWeld: true,
    freeBorders: true,
  },
  {
    id: "jwst",
    files: [`${FOLDER}/jwst-b.glb`],
    title: "James Webb Space Telescope (B)",
    source: "https://science.nasa.gov/3d-resources/james-webb-space-telescope-b/",
    changes: "reduced from 99,239 triangles; rescaled so the sunshield's long side is the sourced 21.197 m; plain colours kept. It carried no mark to remove.",
    parts: [JWST],
    partOf: () => JWST,
    looseWeld: true,
    freeBorders: true,
    atlas: 128,
    quality: 0.62,
  },
  {
    id: "roman",
    files: [`${FOLDER}/roman-a.glb`],
    title: "Nancy Grace Roman Space Telescope 3D Model (A)",
    source: "https://science.nasa.gov/3d-resources/nancy-grace-roman-space-telescope-a/",
    changes: "reduced from 301,586 triangles; rescaled so the primary mirror is the sourced 2.4 m; stood on its bus; its solar array's plate drawn as the six panels it stands for, with fewer and larger cells, in the copper brown of NASA's photographs; its other plain colours kept. The file has no pictures and no lettering: it carried no mark to remove.",
    parts: [ROMAN],
    partOf: (_centre, material) => (/^Afta-solar(\d+|top-base)$/.test(material) ? null : ROMAN),
    plates: ROMAN_ARRAY,
    // dark brown cells and copper lines (NASA's KSC-20260821-PH-SPX01_0004)
    colours: { cell: [0.047, 0.016, 0.01], line: [0.3, 0.162, 0.077] },
    trimBelow: SPECK_FLOOR,
    looseWeld: true,
    freeBorders: true,
    atlas: 128,
    quality: 0.62,
  },
  starlinkV3("starlink-v3", false),
  starlinkV3("starlink-v3-stowed", true),
  {
    id: "parker-solar-probe",
    files: [`${FOLDER}/parker.glb`],
    title: "Parker Solar Probe",
    source: "https://science.nasa.gov/3d-resources/parker-solar-probe/",
    changes: "its pictures left out and plain colours kept; reduced from 39,257 triangles; rescaled so the heat shield is the sourced 2.4 m; the loose pieces under 7 cm left out, which floated round it as specks. It carried no mark to remove.",
    parts: [PARKER],
    partOf: (_centre, material) => (material === "(none)" ? null : PARKER),
    colours: { foil_silver: [0.75, 0.75, 0.78], PSP: [0.82, 0.82, 0.84] },
    trimBelow: SPECK_FLOOR,
    looseWeld: true,
    freeBorders: true,
    atlas: 128,
    quality: 0.62,
  },
  {
    id: "cassini",
    files: [`${FOLDER}/cassini-a.glb`],
    title: "Cassini-Huygens (A)",
    source: "https://science.nasa.gov/3d-resources/cassini/",
    changes: "its pictures left out; reduced from 25,736 triangles; rescaled so the high-gain antenna is the sourced 4 m; its foil the amber of NASA's photographs. It carried no mark to remove.",
    parts: [CASSINI],
    partOf: (_centre, material) => (material === "(none)" ? null : CASSINI),
    // the amber foil of NASA's KSC-97PC1096, the dish's white and the boxes' black
    finishes: {
      dish_AO: ["white", "#dcdad3"],
      foil_gold: ["kapton", "#b8772d"],
      foil_gold_2: ["kapton", "#b8772d"],
      black_krinkle: ["dark-foil", "#1f1e20"],
      plastic_dark: ["soot", "#2b2c2e"],
      plastic_white: ["white", "#d6d4cd"],
      aluminum: ["engine-metal", "#a2a4a7"],
      tex_01: ["engine-metal", "#8b8d90"],
    },
    looseWeld: true,
    freeBorders: true,
  },
  {
    id: "mir",
    files: [`${FOLDER}/mir.glb`],
    title: "Mir",
    source: "https://science.nasa.gov/3d-resources/mir/",
    changes: "its one grey changed to the white, blanket and metal colours of NASA's photographs, and its plain solar arrays drawn with cells; rescaled so the base block is the sourced 4.15 m across, and turned to stand on its node. The file has no pictures and no lettering: it carried no mark to remove.",
    parts: [MIR],
    partOf: () => MIR,
    sort: (_material, _centre, _node, piece) => mirPiece(piece),
    panels: { of: /^array$/, cell: [0.62, 0.55], line: 0.045 },
    finishes: {
      hull: ["white", "#d9d7d0"],
      blanket: ["white", "#b9b2a2"],
      soyuz: ["white", "#8f9288"],
      radiator: ["white", "#e6e5e0"],
      fitting: ["engine-metal", "#8b8d90"],
      engine: ["engine-metal", "#5d5f63"],
      array: ["engine-metal", "#a39d8e"],
      cell: ["solar", "#1a2140"],
      line: ["engine-metal", "#cfc8b6"],
    },
    looseWeld: true,
    freeBorders: true,
  },
  {
    id: "galileo",
    files: [`${FOLDER}/galileo.glb`],
    title: "Galileo",
    source: "https://science.nasa.gov/3d-resources/galileo/",
    changes: "reduced from 13,414 triangles; rescaled so its longest side is the sourced 11 m magnetometer boom; the flat plate across the high-gain antenna's mouth left out; its violet and orange working colours changed to the black and gold blankets of NASA's photographs. It carried no mark to remove.",
    parts: [GALILEO],
    partOf: (_centre, _material, node) => (node === "IndexedF46" ? null : GALILEO),
    finishes: { "bus:black": ["dark-foil", "#1d1c1e"], "rtga_top:gold_fo": ["kapton", "#a8762c"], "nozzles:silver": ["engine-metal", "#9a9ca0"], "ribs:gold_mesh": ["gold-foil", "#8f6a3a"] },
    looseWeld: true,
    freeBorders: true,
  },
  {
    id: "pioneer",
    files: [`${FOLDER}/pioneer.glb`],
    title: "Pioneer 10",
    source: "https://science.nasa.gov/3d-resources/pioneer/",
    changes: "its pictures left out; the high-gain antenna is already the sourced 2.74 m; its foils and metals coloured from NASA's photographs. One model for Pioneer 10 and 11. It carried no mark to remove.",
    parts: [PIONEER],
    partOf: (_centre, material) => (material === "(none)" ? null : PIONEER),
    // bare aluminium behind the dish, silver and yellow foil round the body (NASA's ARC-1972-AC72-2135)
    finishes: {
      dish_AO: ["blasted", "#b9b9b6"],
      norm_trans: ["foil", "#b4b4b2"],
      Tex_black: ["soot", "#242426"],
      other_AO: ["white", "#c9c7bd"],
      Pioneer_silver_01: ["engine-metal", "#9b9da0"],
      Pioneer_silver_02: ["engine-metal", "#9b9da0"],
      Pioneer_tex_01: ["engine-metal", "#a9abad"],
      pioneer_tex_02: ["engine-metal", "#5c5e61"],
      foil_gold: ["gold-foil", "#cfa035"],
      foil_silver: ["foil", "#c2c3c4"],
      RTG_AO_new: ["soot", "#3a3a3c"],
    },
    looseWeld: true,
    freeBorders: true,
  },
  {
    id: "new-horizons",
    files: [`${FOLDER}/new-horizons.glb`],
    title: "New Horizons",
    source: "https://science.nasa.gov/resource/new-horizons-3d-model/",
    changes: "its pictures left out, so the flag one carried is removed; its clear box left out; reduced from 8,268 triangles; rescaled so the high-gain antenna is the sourced 2.1 m; the loose pieces under 7 cm left out; its foil and its black generator coloured from NASA's photographs. No lettering or logo is drawn.",
    parts: [NEW_HORIZONS],
    partOf: (_centre, material) => (material === "transparent" ? null : NEW_HORIZONS),
    // yellow-gold foil and a black generator, the drum that reaches out past z 0.95 (NASA's KSC-05pd2460 and KSC-05pd2462)
    sort: (material, centre) => ((material === "tex_01" || material === "AO_1") && centre[2] > 0.95 ? "generator" : material),
    finishes: {
      foil_gold: ["gold-foil", "#e2b838"],
      AO_dish: ["white", "#dcdad3"],
      AO_1: ["soot", "#232325"],
      generator: ["soot", "#262628"],
      tex_01: ["white", "#cbc9c2"],
      tex_02: ["engine-metal", "#54565a"],
    },
    trimBelow: SPECK_FLOOR,
    looseWeld: true,
    freeBorders: true,
  },
  {
    id: "europa-clipper",
    files: [`${FOLDER}/clipper_spacecraft.glb`],
    title: "Europa Clipper",
    source: "https://science.nasa.gov/resource/europa-clipper-3d-model/",
    changes: "its pictures left out and plain colours kept, so no wordmark, logo or flag remains; reduced from 203,662 triangles; rescaled so the solar arrays span the sourced about 30 m; the loose pieces under 7 cm left out. It carried no mark to remove.",
    parts: [EUROPA],
    partOf: () => EUROPA,
    colours: {
      clipper_telecom: [0.72, 0.72, 0.74],
      clipper_blanket_hard: [0.78, 0.78, 0.8],
      clipper_blanket_hidable: [0.74, 0.74, 0.76],
      clipper_blanket_soft: [0.7, 0.7, 0.72],
      clipper_bus_exposed: [0.55, 0.55, 0.58],
      clipper_e_themis: [0.42, 0.42, 0.44],
      clipper_eis: [0.36, 0.36, 0.38],
      clipper_europa_uvs: [0.48, 0.48, 0.5],
      clipper_magnetometer: [0.62, 0.62, 0.64],
      clipper_maspex: [0.4, 0.42, 0.45],
      clipper_mise: [0.44, 0.44, 0.46],
      clipper_pims: [0.5, 0.5, 0.52],
      clipper_reason: [0.32, 0.32, 0.34],
      clipper_solar_cells_chassis: [0.46, 0.46, 0.48],
      clipper_solar_cells: [0.05, 0.08, 0.16],
      clipper_suda: [0.5, 0.5, 0.52],
    },
    trimBelow: SPECK_FLOOR,
    looseWeld: true,
    freeBorders: true,
    atlas: 128,
    quality: 0.62,
  },
  {
    id: "viking-lander",
    files: [`${FOLDER}/viking-lander.glb`],
    title: "Viking Lander",
    source: "https://science.nasa.gov/3d-resources/viking-lander/",
    changes: "Reduced from 99,526 triangles; rescaled so the footpad triangle is the sourced 2.21 m and set so the pads sit on the ground; plain colours kept. Looked at from three sides of the source and four sides of the result: the file has no pictures and no lettering. One model for both landers. It carried no mark to remove.",
    parts: [VIKING],
    partOf: () => VIKING,
    looseWeld: true,
    freeBorders: true,
    atlas: 128,
    quality: 0.62,
  },
  {
    id: "skylab",
    files: [`${FOLDER}/skylab.glb`],
    title: "Skylab",
    source: "https://data.nasa.gov/dataset/nasa-3d-models-skylab",
    changes: "Reduced from 25,292 triangles; rescaled so the round body is the sourced 6.70 m and stood on the workshop's far end; coloured as in NASA's photographs from orbit, the workshop's middle the gold that showed after its shield tore off, the docked Apollo silver, and the solar arrays drawn with cells. The file has no pictures and no lettering. It carried no mark to remove.",
    parts: [SKYLAB],
    partOf: () => SKYLAB,
    // gold where the shield was lost, black paint, and Apollo's silver (NASA's sl4-143-4706, sl2-04-248 and S74-17457)
    sort: (material, [x, y, z]) => {
      const out = Math.hypot(y - 33.57, z - 1.49);
      if (!/^(lambert3SG|blinn5SG)$/.test(material) || x < 2.42 || x > 11.35 || out < 3.5 || out > 4.5) return material;
      return x > 4.62 ? "bare" : "blinn5SG";
    },
    panels: { of: /^(lambert4SG|blinn17SG)$/, cell: [0.93, 0.93], line: 0.05 },
    finishes: {
      bare: ["satin", "#dba458"],
      cell: ["solar", "#211b26"],
      line: ["engine-metal", "#8a7a5c"],
      lambert4SG: ["solar", "#211b26"],
      blinn17SG: ["solar", "#211b26"],
      lambert3SG: ["white", "#cdc9bd"],
      lambert7SG: ["white", "#232325"],
      blinn5SG: ["white", "#232325"],
      blinn7SG: ["white", "#d6d3ca"],
      blinn4SG: ["white", "#cdc9bd"],
      initialShadingGr: ["white", "#bdb8aa"],
      anisotropic1SG: ["engine-metal", "#a2a4a7"],
      blinn11SG: ["blasted", "#b6b8ba"],
      blinn14SG: ["satin", "#b6b8ba"],
      blinn13SG: ["engine-metal", "#6f6b62"],
      apollohorns_blin: ["engine-metal", "#8b8579"],
      apollohorns_bli1: ["engine-metal", "#4a4a4c"],
      blinn15SG: ["engine-metal", "#6f7174"],
      blinn16SG: ["engine-metal", "#a2a4a7"],
    },
    looseWeld: true,
    freeBorders: true,
    trimBelow: SPECK_FLOOR,
  },
  {
    id: "crawler",
    files: [`${FOLDER}/crawler.glb`],
    title: "Crawler",
    source: "https://science.nasa.gov/3d-resources/crawler/",
    changes: "Reduced from 279,800 triangles; rescaled so the length is the fact sheet's 131 feet and set so the tracks sit on the ground. Looked at from three sides of the source: the file has no pictures and no lettering. The blue is the windows. It carried no mark to remove.",
    parts: [CRAWLER],
    partOf: () => CRAWLER,
    looseWeld: true,
    freeBorders: true,
    trimBelow: SPECK_FLOOR,
    atlas: 128,
    quality: 0.62,
  },
  {
    id: "agena",
    files: [`${FOLDER}/agena-target-vehicle.glb`],
    title: "Agena Target Vehicle",
    source: "https://science.nasa.gov/3d-resources/agena-target-vehicle/",
    changes: "The flag painted out of its picture; reduced from 31,290 triangles; rescaled so the length is the sourced 9.75 m and the round body is the sourced 1.5 m, and stood on the engine. Looked at from three sides of the source and of the result: no lettering. The flag is gone.",
    parts: [AGENA],
    partOf: () => AGENA,
    patches: { anisotropic1SG: [{ to: [0.45, 0.3, 0.1, 0.25], fill: "#ffffff" }] },
    looseWeld: true,
    freeBorders: true,
    trimBelow: SPECK_FLOOR,
    atlas: 512,
    quality: 0.62,
  },
  {
    id: "freedom-7",
    files: [`${FOLDER}/redstone-3-freedom-7.glb`],
    title: "Freedom 7",
    source: "https://science.nasa.gov/3d-resources/redstone-3-freedom-7/",
    changes: "Reduced from 163,880 triangles; rescaled so the length is the early-years table's 2.9 m and the width is its 1.9 m, and stood on the heat shield. Looked at from NASA's picture and from the result: the file has no pictures and no lettering. It carried no mark to remove. NASA's copy leaves its materials all one grey, so they are given plain dark colours judged from photographs. The trapezoid in its side is the hatch, as NASA's photograph S61-02727 shows it open; this capsule had two round portholes and no large window.",
    parts: [FREEDOM],
    partOf: () => FREEDOM,
    looseWeld: true,
    freeBorders: true,
    trimBelow: SPECK_FLOOR,
    colours: { Freedom7_blinn2S: [0.03, 0.03, 0.035], Freedom7_lambert: [0.2, 0.2, 0.2], Freedom7_lamber1: [0.09, 0.09, 0.1], Freedom7_blinn5S: [0.09, 0.09, 0.1], blinn3SG: [0.1, 0.1, 0.1], Freedom7_anisotr: [0.03, 0.03, 0.035], Freedom7_lamber2: [0.02, 0.03, 0.04], Freedom7_blinn6S: [0.09, 0.09, 0.1] },
    atlas: 128,
    quality: 0.62,
  },
];
