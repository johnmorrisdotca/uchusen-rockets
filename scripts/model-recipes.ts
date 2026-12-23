// What is taken from each licensed model, and how. Each recipe says which material of the model becomes which of ours (null: never used), where each part begins and how its triangles reach the
// package's convention: metres, Y up, base of the part on the axis at y = 0, the windward (tiled) side towards +Z. Scales come from the sourced sizes, never the other way round.

import type { Material } from "@gltf-transform/core";
import type { Piece as MadePiece } from "../src/model/pieces.ts";
import { payloadSlot, STARSHIP_DRAWS, ventedRing } from "../src/model/starship.ts";
import { lightningRod, padGround, TOWER_X } from "../src/model/tower.ts";

export interface RecipePart {
  id: string;
  place: (p: number[], n: number[]) => void;
}
/** A merged mesh's connected piece. */
export interface Piece {
  triangles: number[];
  min: number[];
  max: number[];
}
/** Paint this rectangle of a 1024 square picture over with that one. */
export interface Patch {
  to: readonly [number, number, number, number];
  from: readonly [number, number, number, number];
}
export interface MaterialSpecEntry {
  base: [number, number, number];
  metal: number;
  rough: number;
}
export interface ModelRecipe {
  id: string;
  /** Empty where every shape comes from print files. */
  file: string;
  changes: string;
  materials: Record<string, string | null> | ((name: string, material: Material, node: string) => string | null);
  materialSpec: Record<string, MaterialSpecEntry>;
  textures?: Record<string, { from: string; maps: ("base" | "metalRough" | "normal" | "emissive")[]; size?: number; patches?: readonly Patch[] }>;
  /** Null leaves the node out. */
  partAt: (y: number, nodeName: string) => RecipePart | null;
  /** For one merged mesh: which part each of its connected pieces belongs to. */
  pieces?: (piece: Piece) => RecipePart;
  budgets: Record<string, Record<string, { ratio: number; error: number }>>;
  /** Keep each island of a cut-up picture whole: a free edge may not move, or it would sample its neighbour. */
  lockBorder?: boolean;
  /** Or let free edges move, but only along what the picture shows. */
  holdPicture?: boolean;
  /** For a model of many small meshes: the part by each primitive's own box, in the file's units. */
  wholeNodes?: (lo: number[], hi: number[]) => RecipePart;
  /** One of our materials split into two by place: the triangle's middle and its facing, in the file's own units; returns the material it becomes, or null to leave it out. */
  split?: (material: string, middle: number[], facing: number[], nodeName: string) => string | null;
  /** More models whose pieces join the same parts. */
  also?: readonly Pick<ModelRecipe, "file" | "materials" | "partAt" | "split">[];
  /** Print files that join the parts: each triangle's material from its corners in the file's millimetres (null: left out), and every place the print stands. */
  prints?: readonly { file: string; material: (corners: number[][]) => string | null; places: readonly (RecipePart & { mirrored?: boolean })[] }[];
  /** Our materials that go out under the name of a skin the scene draws, by the name they have here. */
  skins?: Record<string, string>;
  /** Pieces this package makes in code that join a part, by the part's id. */
  made?: Record<string, () => readonly MadePiece[]>;
  /** Materials that stand this many metres out from the axis, so the skin under them, simplified apart from them, never shows through. */
  proud?: Record<string, number>;
  /** The file's own record, where this package words it otherwise. */
  extras?: Record<string, string>;
  /** Something no outside view reaches, by its box: left out. */
  hidden?: (material: string, lo: number[], hi: number[]) => boolean;
}

/** Scales and turns a model's point to our convention: `turn` degrees about Y, the axis moved to the origin, `height` and `radial` the two scales. */
export function placer(axis: [number, number, number], height: number, radial: number, turnDeg: number) {
  const a = (turnDeg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return (p: number[], n: number[]) => {
    const x = (p[0] - axis[0]) * radial;
    const z = (p[2] - axis[2]) * radial;
    p[0] = x * c + z * s;
    p[2] = -x * s + z * c;
    p[1] = (p[1] - axis[1]) * height;
    // a normal takes the inverse scale, then the same turn
    const nx = n[0] / radial;
    const nz = n[2] / radial;
    n[0] = nx * c + nz * s;
    n[2] = -nx * s + nz * c;
    n[1] = n[1] / height;
  };
}

/** Moves heights after `place`, straight between the [from, to] pairs, so length can go into plain hull and not into what stands on it. */
export function bent(place: RecipePart["place"], heights: readonly (readonly [number, number])[]): RecipePart["place"] {
  return (p, n) => {
    place(p, n);
    let i = 0;
    while (i < heights.length - 2 && p[1] > heights[i + 1][0]) i++;
    const [[a, x], [b, y]] = [heights[i], heights[i + 1]];
    p[1] = x + ((p[1] - a) * (y - x)) / (b - a);
  };
}

// Block 3: the file is 25.149 units from the lowest bell to the nose, its hull 1.83 units across with its axis at x 0.045, z 0.03. Parts are scaled apart to the sourced 72.3 m, 52.1 m and 9 m.
const B3_AXIS_XZ = [0.045, 0.03] as const;
const B3_INTERFACE = 14.54;
const B3_BOOSTER_TOP = 14.55;
const B3_BOTTOM = -0.005;
const B3_NOSE = 25.144;
const B3_DIAMETER = 1.83;
// Ship 24 and Booster 7: 9.48 units of ship and 12.84 of booster, scaled apart to the sourced 50.3 m and 69 m; its hull is about 1.83 across, as in Block 3.
const S24_INTERFACE = 12.33;
const S24_BOTTOM = -0.6;
const S24_SHIP_BASE = 12.32;
const S24_NOSE = 21.81;
const S24_AXIS_XZ = [0.045, 0.03] as const;
const S24_ACROSS = 9 / 1.83;
const S24_BOOSTER = placer([S24_AXIS_XZ[0], S24_BOTTOM, S24_AXIS_XZ[1]], 69 / (S24_INTERFACE - S24_BOTTOM), S24_ACROSS, 90);
const S24_PARTS = {
  booster: { id: "booster", place: S24_BOOSTER },
  // its chines reach 32.4 m; photographs of Boosters 7 and 13 show their tops about 26.5 m up
  chines: { id: "booster", place: bent(S24_BOOSTER, [[0, 0], [4.4, 4.4], [32.45, 26.5], [69, 69]]) },
  // the ship is drawn 3.6 m short of its sourced height for its width: that length goes into the plain hull between its flaps, not into the flaps and the nose
  ship: { id: "ship", place: bent(placer([S24_AXIS_XZ[0], S24_SHIP_BASE, S24_AXIS_XZ[1]], S24_ACROSS, S24_ACROSS, 90), [[0, 0], [12.5, 12.5], [31, 31 + 50.3 - (S24_NOSE - S24_SHIP_BASE) * S24_ACROSS], [(S24_NOSE - S24_SHIP_BASE) * S24_ACROSS, 50.3]]) },
};
const S24_CHINES = new Set(["Object_157", "Object_158"]);
const s24Booster = (y: number, node: string): RecipePart | null => (y >= S24_INTERFACE ? null : S24_CHINES.has(node) ? S24_PARTS.chines : S24_PARTS.booster);
/** Sorts its many materials by what they are, since most are numbered. */
function s24Material(name: string, material: Material): string | null {
  // a logo, a serial number, the decals on the engines; the payload bay's inside, which no outside view reaches
  if (name === "Logo" || name === "Serial_Number") return null;
  if (material.getBaseColorTexture() && name !== "Heatshield_Tiles") return null;
  if (name === "Material.004" || name === "Material.039") return null;
  if (name === "Heatshield_Tiles") return "tile";
  const [r] = material.getBaseColorFactor();
  const metal = material.getMetallicFactor();
  if (name === "Heat_Tiles2" || name === "Material.055") return "soot";
  if (name === "Material.023" || name === "Material.056") return "tile-plain";
  if (r > 0.5 && metal > 0.9) return "steel";
  if (r > 0.6) return "engine-pale";
  if (r > 0.28 && metal > 0.8) return "engine-metal";
  if (r > 0.1) return "engine-metal";
  if (r > 0.02 && metal < 0.35) return "bell";
  if (metal > 0.2) return "bell";
  return "dark";
}
// steel with its ring welds and hexagonal tiles are drawn by the scene, so a model needs no pictures of them
const STARSHIP_SKINS = { steel: "steel-seamed", tile: "tile-hex", "tile-plain": "tile-hex" };
const numbered = (node: string): number => Number(node.replace("Object_", ""));
// Block 3's engines are nodes 37 to 96 of its ship, Ship 24's are 51 to 133
const isB3Engine = (node: string): boolean => numbered(node) >= 37 && numbered(node) <= 96;
const S24_ENGINES = { id: "ship", place: placer([S24_AXIS_XZ[0], S24_SHIP_BASE, S24_AXIS_XZ[1]], S24_ACROSS, S24_ACROSS, 90) };
/** What only Block 3 wears, taken off a Block 2 ship: four docking cones, the dark squares beside its payload bay windows and the second dark band under its nose. Heights and radii in the file's units. */
function block2Skin(material: string, [x, y, z]: number[]): string | null {
  const out = Math.hypot(x - B3_AXIS_XZ[0], z - B3_AXIS_XZ[1]);
  const across = Math.abs(z - B3_AXIS_XZ[1]);
  const cone = x > 0.6 && across > 0.355 && across < 0.64 && (Math.abs(y - 21.38) < 0.2 || Math.abs(y - 15.25) < 0.11);
  if (cone && (out > 0.9165 || material === "dark")) return null;
  if (material === "dark" && x > 0.45 && across < 0.75 && y > 22.4 && y < 23) return null;
  // its plain black faces are tiles too, but for the band
  if (material === "soot") return y > 23.7 && y < 24.3 ? "steel" : "tile";
  return material === "tile-plain" ? "tile" : material;
}
const STEEL: MaterialSpecEntry = { base: [0.56, 0.57, 0.58], metal: 0.96, rough: 1 };

const B3_MATERIALS: Record<string, string | null> = {
  Cryo_Section1: "steel",
  Cryo_Section3: "steel",
  "Material.003": "steel",
  "Material.244": "steel",
  "Material.464": "steel",
  "Material.461": "steel",
  "Material.008": "steel",
  "Material.007": "steel",
  "Material.033": "steel",
  Heatshield_Tiles: "tile",
  "Material.023": "tile-plain",
  "Material.055": "soot",
  Booster_Heatshield: "soot",
  "Material.497": "soot",
  "Material.053": "dark",
  "Material.056": "dark",
  "Material.206": "dark",
  "Material.504": "dark",
  "Material.204": "bell",
  "Material.512": "engine-metal",
  "Material.498": "engine-metal",
  "Material.499": "engine-metal",
  "Material.202": "engine-metal",
  Material: "engine-metal",
  "Material.506": "engine-pale",
  "Material.005": "fin",
  "Material.001": "fin-dark",
  // the payload bay's inside: no outside view reaches it
  "Material.463": null,
  "Material.462": null,
  // these carry a logo, a serial number or a wordmark
  Logo: null,
  Serial_Number: null,
  "Material.511": null,
};

const PAINT: Record<string, MaterialSpecEntry> = {
  white: { base: [0.62, 0.62, 0.6], metal: 0, rough: 0.5 },
  black: { base: [0.012, 0.012, 0.014], metal: 0, rough: 0.45 },
  gold: { base: [0.58, 0.36, 0.08], metal: 1, rough: 0.28 },
  solar: { base: [0.006, 0.009, 0.045], metal: 0.4, rough: 0.22 },
  glass: { base: [0.012, 0.02, 0.03], metal: 0.1, rough: 0.08 },
  blue: { base: [0.012, 0.08, 0.3], metal: 0.25, rough: 0.5 },  steel: STEEL,
  tile: { base: [1, 1, 1], metal: 0, rough: 1 },
  "tile-plain": { base: [0.016, 0.016, 0.016], metal: 0, rough: 0.6 },
  soot: { base: [0.008, 0.008, 0.008], metal: 0.17, rough: 0.9 },
  dark: { base: [0.016, 0.016, 0.016], metal: 0.4, rough: 0.55 },
  bell: { base: [0.03, 0.03, 0.03], metal: 0.2, rough: 0.5 },
  "engine-metal": { base: [0.17, 0.17, 0.18], metal: 0.75, rough: 0.42 },
  "engine-pale": { base: [0.7, 0.7, 0.7], metal: 0.57, rough: 0.5 },
  fin: { base: [0.29, 0.29, 0.29], metal: 0.89, rough: 0.5 },
  "fin-dark": { base: [0.03, 0.03, 0.03], metal: 0.3, rough: 0.5 },
};

// MikeNotBrick's printed tower, 1:144. Its base, seven main segments and top stand 1,021.9 mm tall, scaled to the sourced 146.3 m. A corner of the tower faces the pad, as in photographs: the print's (1, -1)
// becomes +x, towards the vehicle, and its z becomes up. The carriage is printed on its side; its four-cornered grip on the side columns puts the tower's middle at z -72.
const LT = 146.3 / 1021.9;
const LT_FOLDER = "launch-tower-mikenotbrick/";
const LT_GROUND = 13;
const LT_BASE = 89.4;
const LT_MAIN = 123.3;
const towerPlace = (z0: number): RecipePart["place"] => (p) => {
  const [x, y, z] = p;
  p[0] = ((x - y) / Math.SQRT2) * LT;
  p[1] = (z + z0) * LT;
  p[2] = (-(x + y) / Math.SQRT2) * LT;
};
/** The pins and sockets the print goes together with, inside its columns. */
const isPin = ([x, y]: number[]): boolean => Math.hypot(Math.abs(x) - 36, Math.abs(y) - 36) < 4.3;
const isColumn = ([x, y]: number[]): boolean => Math.abs(Math.abs(x) - 36) + Math.abs(Math.abs(y) - 36) < 14;
const middleOf = (corners: number[][]): number[] => [0, 1, 2].map((k) => (corners[0][k] + corners[1][k] + corners[2][k]) / 3);
const lattice = (corners: number[][]): string | null => (corners.every(isPin) ? null : corners.every(isColumn) ? "hull-grey" : "fin");
const mainSegments = Array.from({ length: 7 }, (_, i) => ({ id: "tower", place: towerPlace(LT_BASE + i * LT_MAIN) }));
const topSegment = [{ id: "tower", place: towerPlace(LT_BASE + 7 * LT_MAIN) }];
/** The arm that feeds the Ship: hinged beside a side column, and made a fifth shorter, so its plate meets the Ship where this package stands it. */
const QD = { scale: 0.79 * LT, tip: [175, -122, 54], hinge: [1.1, 9.4], reach: [23.2, 100.2, 0] } as const;
const feedArm: RecipePart["place"] = (p) => {
  const turn = Math.atan2(QD.reach[2] - QD.hinge[1], QD.reach[0] - QD.hinge[0]) - Math.atan2(-QD.tip[1], QD.tip[0]);
  const [along, across] = [p[0] * QD.scale, -p[1] * QD.scale];
  p[1] = QD.reach[1] + (p[2] - QD.tip[2]) * QD.scale;
  p[0] = QD.hinge[0] + along * Math.cos(turn) - across * Math.sin(turn);
  p[2] = QD.hinge[1] + along * Math.sin(turn) + across * Math.cos(turn);
};
// the arms: their part's own height 0 stands 3.15 m under the rails' tops, and x is measured from the vehicle
const LT_RAIL = 3.15 - 3 * LT;
const carriage =
  (up: number): RecipePart["place"] =>
  (p) => {
    const [x, y, z] = p;
    p[0] = TOWER_X + (z + 72) * LT;
    p[1] = LT_RAIL + (x + up - 139.8) * LT;
    p[2] = y * LT;
  };
/** One arm, turned out about its own hinge pin by `open` degrees. */
const chopstick =
  (side: 1 | -1, open: number): RecipePart["place"] =>
  (p) => {
    const a = (open * Math.PI) / 180;
    const along = (241.8 - p[1]) * LT;
    const across = (p[0] + 34.7) * LT;
    p[1] = LT_RAIL + p[2] * LT;
    p[0] = TOWER_X + 86.5 * LT + along * Math.cos(a) - across * Math.sin(a);
    p[2] = side * (4 * LT + along * Math.sin(a) + across * Math.cos(a));
  };
const LT_ARMS = [["arms-open", 14], ["arms-closed", 0]] as const;
const PAD_LIFT = 0.5;
const padPlace: RecipePart["place"] = (p) => {
  const [x, y, z] = p;
  p[0] = x * LT;
  p[1] = PAD_LIFT + z * LT;
  p[2] = -y * LT;
};
const PAD = [{ id: "mount", place: padPlace }];

export const MODEL_RECIPES: ModelRecipe[] = [
  {
    id: "launch-tower",
    file: "",
    changes: "assembled from its print files and scaled to the sourced height; pins, sockets, wheels, spools, print stands and the print's own foot left out; the Ship's feeding arm made shorter; the lightning rod and the concrete under the mount added in code; reduced; materials added, since the files have none",
    extras: {
      title: "Starship Launch Tower & Launch Pad with Functional Chopsticks (1:144 scale)",
      author: "MikeNotBrick (https://www.thingiverse.com/mikenotbrick)",
      source: "https://www.thingiverse.com/thing:5908857",
      license: "CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)",
    },
    materials: {},
    materialSpec: { ...PAINT, "hull-grey": { base: [0.3, 0.31, 0.32], metal: 0.5, rough: 0.55 }, "hull-grey-dark": { base: [0.09, 0.09, 0.1], metal: 0.5, rough: 0.6 }, concrete: { base: [0.26, 0.27, 0.25], metal: 0, rough: 0.9 } },
    partAt: () => null,
    prints: [
      { file: `${LT_FOLDER}Launch tower/BaseBottom.stl`, material: (c) => (c.some(([x, y, z]) => Math.abs(x) > 51 || Math.abs(y) > 51 || z > 2.1) ? null : "hull-grey"), places: [{ id: "tower", place: towerPlace(LT_GROUND) }] },
      { file: `${LT_FOLDER}Launch tower/BaseTop.stl`, material: (c) => (c.every(isPin) ? null : c.every(isColumn) ? "hull-grey" : "hull-grey-dark"), places: [{ id: "tower", place: towerPlace(LT_GROUND) }] },
      { file: `${LT_FOLDER}Launch tower/MainSegmentBottom.stl`, material: lattice, places: mainSegments },
      { file: `${LT_FOLDER}Launch tower/MainSegmentTop.stl`, material: lattice, places: mainSegments },
      { file: `${LT_FOLDER}Launch tower/TopSegmentBottom.stl`, material: lattice, places: topSegment },
      { file: `${LT_FOLDER}Launch tower/TopSegmentTop.stl`, material: lattice, places: topSegment },
      { file: `${LT_FOLDER}QD Arm/QD Arm.stl`, material: () => "hull-grey-dark", places: [{ id: "tower", place: feedArm }] },
      { file: `${LT_FOLDER}Chopsticks/CarriageBottom.stl`, material: () => "dark", places: LT_ARMS.map(([id]) => ({ id, place: carriage(0) })) },
      { file: `${LT_FOLDER}Chopsticks/CarriageTop.stl`, material: () => "dark", places: LT_ARMS.map(([id]) => ({ id, place: carriage(150) })) },
      { file: `${LT_FOLDER}Chopsticks/Chopstick.stl`, material: () => "dark", places: LT_ARMS.flatMap(([id, open]) => [{ id, place: chopstick(1, open), mirrored: true }, { id, place: chopstick(-1, open) }]) },
      // the print's slab is its stand, and what stands over the legs is pins
      { file: `${LT_FOLDER}Launch pad/LaunchPad_Base.stl`, material: (c) => (middleOf(c)[2] < 0.05 || middleOf(c)[2] > 92.9 ? null : "hull-grey-dark"), places: PAD },
      { file: `${LT_FOLDER}Launch pad/LaunchPad_PlatformBottom.stl`, material: (c) => (middleOf(c)[2] < 128.9 ? "hull-grey-dark" : "hull-grey"), places: PAD },
      { file: `${LT_FOLDER}Launch pad/LaunchPad_PlatformTop.stl`, material: () => "hull-grey", places: PAD },
    ],
    // the legs stand closer in than the plain look draws them, so the plate between them is smaller
    made: { tower: () => [lightningRod()], mount: () => padGround(7) },
    budgets: { tower: { "*": { ratio: 0.5, error: 0.02 } }, mount: { "*": { ratio: 0.4, error: 0.02 } }, "arms-open": { "*": { ratio: 0.5, error: 0.012 } }, "arms-closed": { "*": { ratio: 0.5, error: 0.012 } } },
  },
  {
    id: "starship-v3",
    file: "starship-block-3-clarence365/spacex_starship_block_3.glb",
    changes: "reduced, logos and serial number removed, rescaled to sourced sizes, separated into booster and ship, unseen interior removed, materials merged",
    materials: B3_MATERIALS,
    materialSpec: PAINT,
    textures: {
      steel: { from: "Cryo_Section1", maps: ["metalRough"], size: 512 },
      tile: { from: "Heatshield_Tiles", maps: ["base", "metalRough"], size: 512 },
    },
    partAt: (y) => (y < B3_INTERFACE ? B3_PARTS.booster : B3_PARTS.ship),
    proud: { tile: 0.025, "tile-plain": 0.025 },
    budgets: {
      booster: { steel: { ratio: 0.25, error: 0.03 }, soot: { ratio: 0.3, error: 0.03 }, "engine-metal": { ratio: 0.04, error: 0.03 }, bell: { ratio: 0.05, error: 0.02 }, dark: { ratio: 0.3, error: 0.03 }, "*": { ratio: 0.5, error: 0.02 } },
      ship: { steel: { ratio: 0.4, error: 0.02 }, tile: { ratio: 0.8, error: 0.01 }, "engine-metal": { ratio: 0.05, error: 0.02 }, bell: { ratio: 0.08, error: 0.01 }, "*": { ratio: 0.6, error: 0.02 } },
    },
  },
  {
    id: "starship-v1-flight1",
    file: "starship-ship-24-booster-7-clarence365/spacex_starship_ship_24__booster_7_v4 (1).glb",
    changes: "reduced, logo, serial number and engine decals removed, rescaled to sourced sizes, separated into booster and ship, unseen interior removed, materials merged",
    materials: s24Material,
    materialSpec: PAINT,
    textures: {
      steel: { from: "Material.002", maps: ["metalRough"], size: 512 },
      tile: { from: "Heatshield_Tiles", maps: ["base", "metalRough"], size: 512 },
    },
    partAt: (y, node) => s24Booster(y, node) ?? S24_PARTS.ship,
    budgets: {
      booster: { steel: { ratio: 0.25, error: 0.03 }, soot: { ratio: 0.3, error: 0.03 }, "engine-metal": { ratio: 0.03, error: 0.03 }, bell: { ratio: 0.03, error: 0.02 }, "engine-pale": { ratio: 0.08, error: 0.02 }, dark: { ratio: 0.08, error: 0.03 }, "*": { ratio: 0.5, error: 0.02 } },
      ship: { steel: { ratio: 0.4, error: 0.02 }, tile: { ratio: 0.8, error: 0.01 }, "engine-metal": { ratio: 0.05, error: 0.02 }, bell: { ratio: 0.06, error: 0.01 }, dark: { ratio: 0.2, error: 0.02 }, "*": { ratio: 0.6, error: 0.02 } },
    },
  },
  {
    id: "starship-v1",
    file: "starship-ship-24-booster-7-clarence365/spacex_starship_ship_24__booster_7_v4 (1).glb",
    changes: "Booster 7 without its ship, with the vented hot-staging ring that later Block 1 boosters flew added in code, chines shortened after photographs, reduced, serial number and engine decals removed, rescaled to sourced sizes, materials merged",
    materials: s24Material,
    skins: STARSHIP_SKINS,
    materialSpec: PAINT,
    partAt: s24Booster,
    made: { booster: () => ventedRing(STARSHIP_DRAWS.v1) },
    budgets: {
      booster: { steel: { ratio: 0.25, error: 0.03 }, soot: { ratio: 0.3, error: 0.03 }, "engine-metal": { ratio: 0.02, error: 0.04 }, bell: { ratio: 0.022, error: 0.03 }, "engine-pale": { ratio: 0.05, error: 0.03 }, dark: { ratio: 0.08, error: 0.03 }, "*": { ratio: 0.5, error: 0.02 } },
    },
  },
  {
    id: "starship-v2",
    file: "starship-block-3-clarence365/spacex_starship_block_3.glb",
    extras: { engines: "Spacex Starship Ship 24 & Booster 7 V4 by clarence365 (CC-BY-4.0): https://sketchfab.com/3d-models/spacex-starship-ship-24-booster-7-v4-97875d14b63e4b9ca9ed425ef4253306" },
    changes: "the Block 3 ship made into a Block 2 ship: docking cones, dark payload bay panels and lower nose band taken off, the payload slot added in code, its engines replaced by those of the same maker's Ship 24; reduced, logos and serial number removed, rescaled to sourced sizes, unseen interior removed, materials merged",
    materials: (name) => B3_MATERIALS[name],
    skins: STARSHIP_SKINS,
    materialSpec: { ...PAINT, tile: PAINT["tile-plain"] },
    partAt: (y, node) => (y < B3_INTERFACE || isB3Engine(node) ? null : B3_PARTS.ship),
    split: block2Skin,
    also: [
      {
        file: "starship-ship-24-booster-7-clarence365/spacex_starship_ship_24__booster_7_v4 (1).glb",
        materials: s24Material,
        partAt: (y, node) => (y >= S24_INTERFACE && numbered(node) >= 51 && numbered(node) <= 133 ? S24_ENGINES : null),
      },
    ],
    // and steel over the windows into its payload bay
    made: { ship: () => [...payloadSlot(STARSHIP_DRAWS.v2), { kind: "lathe", material: "steel", segs: 96, arc: () => [2.7, 3.58], profile: [[4.5, 38.9], [4.5, 39.6], [4.42, 41.1]] }] },
    proud: { tile: 0.025 },
    budgets: {
      ship: { steel: { ratio: 0.4, error: 0.02 }, tile: { ratio: 0.8, error: 0.01 }, "engine-metal": { ratio: 0.05, error: 0.02 }, bell: { ratio: 0.05, error: 0.01 }, "engine-pale": { ratio: 0.05, error: 0.02 }, dark: { ratio: 0.2, error: 0.02 }, "*": { ratio: 0.6, error: 0.02 } },
    },
  },
  {
    id: "starship-v4",
    file: "starship-block-3-clarence365/spacex_starship_block_3.glb",
    changes: "Block 3 lengthened to Block 4's announced heights: all the added length is in plain hull between its fittings, and its three vacuum engines are repeated to the six announced; reduced, logos, wordmark and serial number removed, rescaled, separated into booster and ship, unseen interior removed, materials merged",
    materials: b4Material,
    skins: STARSHIP_SKINS,
    materialSpec: { ...PAINT, tile: PAINT["tile-plain"] },
    partAt: (y) => (y < B3_INTERFACE ? B4_PARTS.booster : B4_PARTS.ship),
    // the ship's plain black faces are tiles, but for the band under its nose
    split: (material, [, y]) => (material === "soot" && y > B3_INTERFACE && (y < 23.7 || y > 24.3) ? "tile" : material),
    also: [{ file: "starship-block-3-clarence365/spacex_starship_block_3.glb", materials: b4Material, partAt: (_y, node) => (numbered(node) >= 47 && numbered(node) <= 78 ? B4_PARTS.moreVacuum : null) }],
    proud: { tile: 0.025 },
    budgets: {
      booster: { steel: { ratio: 0.25, error: 0.03 }, soot: { ratio: 0.3, error: 0.03 }, "engine-metal": { ratio: 0.034, error: 0.03 }, bell: { ratio: 0.042, error: 0.02 }, dark: { ratio: 0.3, error: 0.03 }, "*": { ratio: 0.5, error: 0.02 } },
      ship: { steel: { ratio: 0.4, error: 0.02 }, tile: { ratio: 0.7, error: 0.01 }, "engine-metal": { ratio: 0.04, error: 0.02 }, bell: { ratio: 0.06, error: 0.01 }, "*": { ratio: 0.6, error: 0.02 } },
    },
  },
  {
    id: "falcon-9-block-5",
    file: "falcon-9-stanley-creative/falcon_9_-_spacex.glb",
    changes: "reduced, wordmark, logos, flags and mission marks removed with the textures that carried them, rescaled to sourced sizes, separated into first stage, second stage and fairing, materials merged",
    materials: f9Material,
    materialSpec: PAINT,
    partAt: f9Part,
    budgets: { "first-stage": { fin: { ratio: 0.12, error: 0.01 }, gold: { ratio: 0.12, error: 0.01 }, black: { ratio: 0.2, error: 0.01 }, bell: { ratio: 0.3, error: 0.005 }, "engine-metal": { ratio: 0.2, error: 0.008 }, "*": { ratio: 0.8, error: 0.005 } }, "second-stage": { "*": { ratio: 0.7, error: 0.005 } }, fairing: { "*": { ratio: 1, error: 0 } } },
  },
  {
    id: "dragon-dragon-2",
    file: "dragon-2-kubaha/spacex_-_dragon_2.glb",
    changes: "reduced, rescaled to sourced sizes, separated into capsule and trunk, materials merged",
    materials: (name) => D2_MATERIALS[name] ?? null,
    materialSpec: PAINT,
    partAt: (y) => (y < D2_MEET ? D2_TRUNK : D2_CAPSULE),
    budgets: { trunk: { "*": { ratio: 0.6, error: 0.003 } }, capsule: { white: { ratio: 0.55, error: 0.003 }, "*": { ratio: 0.6, error: 0.003 } } },
  },
  {
    id: "dragon-dragon-1",
    file: "cargo-dragon-progressth/spacex_cargo_dragon.glb",
    changes: "merged, logo decal and hidden pressure vessel removed, rescaled to sourced sizes, stood upright, separated into capsule and trunk, materials merged",
    materials: cdMaterial,
    // its solar cells are a picture, which a dark colour would blacken
    materialSpec: { ...PAINT, solar: { base: [1, 1, 1], metal: 0.3, rough: 0.3 } },
    textures: { solar: { from: "SolarPanel", maps: ["base"], size: 512 } },
    partAt: () => CD_CAPSULE,
    wholeNodes: (_lo, hi) => (hi[2] <= CD_MEET + 1 ? CD_TRUNK : CD_CAPSULE),
    hidden: (material, lo, hi) => material === "Metal_Silver" && lo[0] > -374 && hi[0] < -252 && lo[1] > 29 && hi[1] < 151 && lo[2] > -136 && hi[2] < -13,
    budgets: { trunk: { gold: { ratio: 0.25, error: 0.005 }, "*": { ratio: 0.7, error: 0.005 } }, capsule: { "*": { ratio: 0.75, error: 0.004 } } },
  },
  {
    id: "falcon-heavy-falcon-heavy",
    file: "falcon-heavy-low-poly-antonio-adams/spacex_falcon_heavylow_poly (1).glb",
    changes: "wordmark and logos painted out of its colour, roughness and normal maps, which were resized, rescaled to sourced sizes, separated into centre core and side boosters by its own connected pieces",
    materials: { Material__26: "painted" },
    materialSpec: { painted: { base: [1, 1, 1], metal: 1, rough: 1 } },
    textures: {
      painted: {
        from: "Material__26",
        maps: ["base", "metalRough", "normal"],
        size: 1024,
        patches: [
          // the wordmark and its mark, stretched over from clean hull beneath them
          { to: [40, 172, 150, 306], from: [40, 480, 150, 14] },
          // a small mark on the fairing
          { to: [300, 790, 120, 92], from: [300, 884, 120, 76] },
        ],
      },
    },
    partAt: () => FH_PARTS.centre,
    pieces: ({ min, max }) => {
      const x = (min[0] + max[0]) / 2;
      return x < -126.5 ? FH_PARTS.left : x > -106.8 ? FH_PARTS.right : FH_PARTS.centre;
    },
    budgets: { centre: { "*": { ratio: 1, error: 0 } }, "side-left": { "*": { ratio: 1, error: 0 } }, "side-right": { "*": { ratio: 1, error: 0 } } },
  },
  {
    id: "grasshopper-grasshopper",
    file: "grasshopper-echo-3/spacex_grasshopper (1).glb",
    changes: "wordmark and logo removed with the texture that carried them, rescaled to the sourced height, reduced, materials merged",
    materials: ghMaterial,
    materialSpec: PAINT,
    partAt: () => GH,
    budgets: { vehicle: { "*": { ratio: 0.55, error: 0.008 } } },
  },
  {
    id: "space-shuttle-discovery",
    // its marks are painted out first, by scripts/paint-discovery.ts
    file: "shuttle-discovery-smithsonian/discovery-marks-painted-out.glb",
    changes: "the agency mark, the flags, the country's name and the orbiter's name painted out of its picture; reduced from 150,000 triangles; its pictures shrunk from 4096 to 1024; stood upright and scaled to the sourced length; materials renamed",
    materials: { default: "atlas" },
    materialSpec: { atlas: { base: [1, 1, 1], metal: 0, rough: 0.7 } },
    textures: { atlas: { from: "default", maps: ["base"], size: 1024 } },
    partAt: () => DISCOVERY,
    holdPicture: true,
    budgets: { orbiter: { "*": { ratio: 0.31, error: 0.04 } } },
  },
  {
    id: "starship-2019",
    file: "starship-2019-martiandays/spacex_starship.glb",
    changes: "rescaled to the sourced height, turned to this package's axes, materials renamed",
    materials: { Starship: "atlas" },
    materialSpec: { atlas: { base: [1, 1, 1], metal: 1, rough: 1 } },
    textures: { atlas: { from: "Starship", maps: ["base", "metalRough", "normal", "emissive"] } },
    partAt: () => MD_SHIP,
    budgets: { ship: { "*": { ratio: 1, error: 0 } } },
  },
];

// The three Roadsters. One set of materials for all three, so they read as one family under the same light: the paint, the carbon, the black trim, the tyres and the interior, the glass, the bright
// metal, the discs and the lamps. The nose points towards +Z, the car stands on its tyres at y = 0 and its middle is on the axis. No badge, lettering or wheel cap that carries a mark gets through.
const ROADSTER_PAINT: Record<string, MaterialSpecEntry> = {
  red: { base: [0.33, 0.015, 0.02], metal: 0.35, rough: 0.22 },
  soot: { base: [0.025, 0.025, 0.028], metal: 0.3, rough: 0.32 },
  black: { base: [0.015, 0.015, 0.017], metal: 0.1, rough: 0.5 },
  dark: { base: [0.03, 0.03, 0.03], metal: 0, rough: 0.8 },
  "fin-dark": { base: [0.03, 0.03, 0.032], metal: 0.6, rough: 0.35 },
  glass: { base: [0.01, 0.015, 0.02], metal: 0.2, rough: 0.05 },
  "engine-pale": { base: [0.8, 0.8, 0.82], metal: 1, rough: 0.15 },
  "engine-metal": { base: [0.35, 0.35, 0.36], metal: 0.9, rough: 0.35 },
  "lamp-amber": { base: [0.8, 0.3, 0.02], metal: 0, rough: 0.3 },
  "lamp-red": { base: [0.6, 0.02, 0.02], metal: 0, rough: 0.3 },
  white: { base: [0.7, 0.7, 0.7], metal: 0, rough: 0.4 },
  // the second model's body is one baked picture of white paint and black trim: its white becomes the same red
  atlas: { base: [0.33, 0.015, 0.02], metal: 0.35, rough: 0.22 },
};
const ROADSTER_BUDGET = { red: { ratio: 0.15, error: 0.004 }, black: { ratio: 0.05, error: 0.006 }, dark: { ratio: 0.05, error: 0.01 }, "engine-metal": { ratio: 0.02, error: 0.02 }, "engine-pale": { ratio: 0.1, error: 0.006 }, "fin-dark": { ratio: 0.08, error: 0.008 }, glass: { ratio: 0.15, error: 0.006 }, soot: { ratio: 0.15, error: 0.006 }, "*": { ratio: 0.2, error: 0.01 } };

// The first generation, by the 86 guy: 3.932 units from nose to tail, already in metres. Scaled to the sourced 3,946 mm. Its roof panel is left off, as the car flew.
const R1_SCALE = 3.946 / 3.932;
const R1: RecipePart = { id: "car", place: placer([0, -0.002, -0.002], R1_SCALE, R1_SCALE, 0) };
const R1_MATERIALS: Record<string, string | null> = {
  Paint: "red",
  Trim: "black",
  Grill: "dark",
  Glass: "glass",
  Headllight_case: "glass",
  Taillight_glass: "glass",
  Cluster_gauge_glass: "glass",
  Light_glass: "glass",
  "3rd_taillight": "lamp-red",
  Fender_lights_red: "lamp-red",
  Rear_lights: "lamp-red",
  Reflector: "lamp-red",
  Fender_lights_orange: "lamp-amber",
  Signal_lights: "lamp-amber",
  Light_glass_orange: "lamp-amber",
  Emissive_lights_orange: "lamp-amber",
  Fender_lights_LED: "white",
  Reverse_lights: "white",
  Emissive_lights: "white",
  Projector_lights: "white",
  Mirrors: "engine-pale",
  light_reflector_bowl: "engine-pale",
  Light_metal: "engine-pale",
  Interior_trim: "engine-pale",
  Interior: "dark",
  Seat: "dark",
  Leather_pattern: "dark",
  Leather: "dark",
  Screen: "dark",
  Brake_pads: "dark",
  Light_cork: "dark",
  Tread: "dark",
  Tire: "dark",
  Carbon_fiber: "soot",
  Rims: "fin-dark",
  Disk: "engine-metal",
  Caliper: "engine-metal",
  // inside the headlamps, where no view reaches; the dial needles; the wheel nuts, thousands of triangles each too small to see
  Wheel_bolts: null,
  Tungsten: null,
  Coil: null,
  Needle: null,
  // these carry the maker's badge, lettering or symbols
  Tesla_logo: null,
  Tesla_text: null,
  Tesla_logo_rims: null,
  Symbol: null,
  Radio_buttons: null,
  Cluster_gauge: null,
};

// The second generation, by metarex.4d: its wheels' middles 2.921 units apart. Scaled to the sourced wheelbase of 2,825 mm.
const R2_SCALE = 2.825 / (1.534 + 1.387);
const R2: RecipePart = { id: "car", place: placer([0, -0.012, 0.0685], R2_SCALE, R2_SCALE, 0) };
const R2_MATERIALS: Record<string, string | null> = {
  car_main_paint: "red",
  carbon_fibre: "soot",
  "Metal_-_Black_rough": "black",
  Rims: "fin-dark",
  mirror: "engine-pale",
  chrome: "engine-pale",
  Brake_Disc: "engine-metal",
  calipers: "engine-metal",
  Thread: "dark",
  Sidewall: "dark",
  grill: "dark",
  interior: "dark",
  seats: "dark",
  non_lustrous_metal: "dark",
  Glass_mid_tint: "glass",
  Glass_Clear: "glass",
  Glass_Tint_max: "glass",
  Glass_Amber: "lamp-amber",
  indicator_left: "lamp-amber",
  indicator_right: "lamp-amber",
  headlights_AHO: "white",
  headlights_main: "white",
  licence_plate_light: "white",
  Glass_rear_lights_main: "lamp-red",
  ior_1: "lamp-red",
  Glass_rear_lights_DHO: "lamp-red",
};

// The second generation, by Michael, its wheels by minchou19: in the file's own units, its wheels' middles 117.4 apart and its axis at x 211.35. Scaled to the sourced wheelbase of 2,825 mm.
const R3_SCALE = 2.825 / (58.127 + 59.329);
const R3: RecipePart = { id: "car", place: placer([211.35, -0.516, 0.051], R3_SCALE, R3_SCALE, 0) };
/** The body is one picture; each wheel is its own model_N, its parts numbered alike. */
function r3Material(name: string): string | null {
  if (name === "model_1_asset_0") return "atlas";
  const asset = /^model_[0234]_asset_(\d+)$/.exec(name);
  if (!asset) return null;
  const n = Number(asset[1]);
  // the tyre; the rim, its spokes and its brake; the middle caps carry a mark
  if (n === 2) return "dark";
  if (n === 0 || n === 1) return null;
  return n === 3 || n === 10 || n === 11 ? "fin-dark" : "engine-metal";
}

export const ROADSTER_RECIPES: ModelRecipe[] = [
  {
    id: "roadster-first-generation",
    file: "roadster-first-generation-the86guy/model.glb",
    changes: "Reduced from 502,492 triangles; the badges, lettering and dial faces removed with the materials that carried them; the roof panel, the lamps' insides and the wheel nuts left out; rescaled to the sourced length; the bonnet made bare carbon; materials merged and renamed.",
    extras: { title: "2008 Roadster" },
    materials: (name, _material, node) => (/^Roof/.test(node) ? null : R1_MATERIALS[name]),
    materialSpec: ROADSTER_PAINT,
    partAt: () => R1,
    // the bonnet, between the front wings and ahead of the windscreen, is bare carbon on the car that flew
    split: (material, [x, y, z], facing) => (material === "red" && z > 0.98 && y > 0.6 && Math.abs(x) < 0.55 && Math.abs(facing[1]) > 0.5 ? "soot" : material),
    budgets: { car: ROADSTER_BUDGET },
  },
  {
    id: "roadster-second-generation",
    file: "roadster-second-generation-metarex4d/model.glb",
    changes: "Reduced from 608,850 triangles; the badge on the nose, the lettering on the tail and the marks on the wheels and the steering wheel removed; its textures left out; rescaled to the sourced wheelbase; repainted in the first generation's red; materials merged and renamed.",
    extras: { title: "Roadster 2020" },
    materials: (name) => R2_MATERIALS[name],
    materialSpec: ROADSTER_PAINT,
    partAt: () => R2,
    hidden: (material, lo, hi) => {
      const size = [0, 1, 2].map((k) => hi[k] - lo[k]);
      // the badge on the nose, the lettering across the tail, the marks in the middle of each wheel and of the steering wheel
      if (material === "chrome" && size[0] < 0.1 && lo[2] > 2) return true;
      if (material === "chrome" && size[1] < 0.03 && hi[2] < -2) return true;
      return material === "mirror" && size[0] < 0.01;
    },
    budgets: { car: { ...ROADSTER_BUDGET, red: { ratio: 0.1, error: 0.008 }, "lamp-red": { ratio: 0.05, error: 0.03 }, glass: { ratio: 0.1, error: 0.01 }, soot: { ratio: 0.1, error: 0.01 }, "fin-dark": { ratio: 0.05, error: 0.01 }, black: { ratio: 0.05, error: 0.01 } } },
  },
  {
    id: "roadster-second-generation-2",
    file: "roadster-second-generation-gmmichaelonearth/model.glb",
    changes: "Reduced from 552,876 triangles; the wheels' middle caps, which carry a mark, removed; its body's picture shrunk and its white made the first generation's red; rescaled to the sourced wheelbase; materials merged and renamed.",
    extras: {
      title: "Roadster 2.0 (Will be enchanced soon)",
      author: "Michael (https://sketchfab.com/gmmichaelonearth); its wheels minchou19 (https://sketchfab.com/minchou19)",
      wheels: "Roadster fly wheels (https://sketchfab.com/3d-models/tesla-roadster-fly-wheels-31a0476f5fd14fc282e799b8ae4ae4f3) by minchou19 (https://sketchfab.com/minchou19), licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)",
    },
    materials: r3Material,
    materialSpec: ROADSTER_PAINT,
    textures: { atlas: { from: "model_1_asset_0", maps: ["base"], size: 1024 } },
    partAt: () => R3,
    holdPicture: true,
    budgets: { car: { atlas: { ratio: 0.05, error: 0.01 }, dark: { ratio: 0.1, error: 0.01 }, "*": { ratio: 0.2, error: 0.01 } } },
  },
];

// The scan: nose towards +z, top towards +y, 37.6 units long. Stood on its tail with its belly towards +Z, as this package's rule has it, scaled to the sourced 37.24 m.
const DISCOVERY_SCALE = 37.24 / 37.6;
const DISCOVERY: RecipePart = {
  id: "orbiter",
  place: (p, n) => {
    const [x, y, z] = p;
    p[0] = x * DISCOVERY_SCALE;
    p[1] = (z + 18.8) * DISCOVERY_SCALE;
    p[2] = -(y + 1.45) * DISCOVERY_SCALE;
    const [nx, ny, nz] = n;
    n[0] = nx;
    n[1] = nz;
    n[2] = -ny;
  },
};

const B3_RADIAL_BOOSTER = 9 / B3_DIAMETER;
const B3_RADIAL_SHIP = 9 / B3_DIAMETER;
const B3_PARTS = {
  booster: { id: "booster", place: placer([B3_AXIS_XZ[0], B3_BOTTOM, B3_AXIS_XZ[1]], 72.3 / (B3_BOOSTER_TOP - B3_BOTTOM), B3_RADIAL_BOOSTER, 90) },
  ship: { id: "ship", place: placer([B3_AXIS_XZ[0], B3_INTERFACE, B3_AXIS_XZ[1]], 52.1 / (B3_NOSE - B3_INTERFACE), B3_RADIAL_SHIP, 90) },
};
// Block 4 is announced at 81 m and 61 m: Block 3 with the difference put into the hull where nothing stands on it
const B4_PARTS = {
  booster: { id: "booster", place: bent(B3_PARTS.booster.place, [[0, 0], [36.5, 36.5], [43.5, 47.85], [52.5, 56.85], [62.5, 71.2], [72.3, 81]]) },
  ship: { id: "ship", place: bent(B3_PARTS.ship.place, [[0, 0], [14, 14], [20.5, 26.5], [25.6, 31.6], [29, 37.9], [52.1, 61]]) },
  // the three vacuum engines again, a sixth of a turn on
  moreVacuum: { id: "ship", place: placer([B3_AXIS_XZ[0], B3_INTERFACE, B3_AXIS_XZ[1]], 52.1 / (B3_NOSE - B3_INTERFACE), B3_RADIAL_SHIP, 150) },
};
function b4Material(name: string): string | null {
  return B3_MATERIALS[name] === "tile-plain" ? "tile" : B3_MATERIALS[name];
}

// MartianDays' file is 5,317.9 units tall; sourced height 50 m. Nothing about its width is sourced, so it keeps the file's own proportion.
const MD_SCALE = 50 / 5317.86;
// Falcon 9 Block 5, by Stanley Creative. 7,100 units from the engines to the fairing's tip: first stage with interstage to 4,865, then the second stage, then the fairing from 5,794. Its diameter is 366 units. The second stage's nozzle
// nests in the interstage. It shows Block 5: black interstage, black legs, grid fins.
const F9_TOP_OF_FIRST = 4865;
const F9_FAIRING_BASE = 5794.25;
const F9_R = 3.7 / 366;
const F9_FIRST: RecipePart = { id: "first-stage", place: placer([0, 0.64, 0], 47.7 / (F9_TOP_OF_FIRST - 0.64), F9_R, 0) };
const F9_JOINT_SCALE = 9 / (F9_FAIRING_BASE - F9_TOP_OF_FIRST);
// its origin is where the nozzle would end, 4.8 m under its joint with the interstage, the same as this package's own second stage. The model has no nozzle: it hides in the interstage.
const F9_SECOND_BOTTOM = F9_TOP_OF_FIRST - 4.8 / F9_JOINT_SCALE;
const F9_SECOND: RecipePart = { id: "second-stage", place: placer([0, F9_SECOND_BOTTOM, 0], F9_JOINT_SCALE, F9_R, 0) };
const F9_FAIRING: RecipePart = { id: "fairing", place: placer([0, F9_FAIRING_BASE, 0], 13.1 / (7100 - F9_FAIRING_BASE), F9_R, 0) };
/** Which part of the Falcon 9 a node belongs to: the second stage's nodes run down inside the interstage. */
function f9Part(y: number, name: string): RecipePart {
  if (/^Fairing/.test(name)) return F9_FAIRING;
  if (/Second Stage|MVac|Merlin Vac|Vacuum/i.test(name) && !/Detacher|Interstage/.test(name)) return F9_SECOND;
  if (y > F9_TOP_OF_FIRST) return F9_SECOND;
  return F9_FIRST;
}
function f9Material(name: string): string | null {
  const map: Record<string, string> = { F9_Second_Stage: "white", F9_First_Stage: "white", F9_Fairing: "white", Landing_Leg_White: "white", F9_Black: "black", Landing_Leg_Black: "black", Landing_Leg_Gray: "dark", F9_Octaweb_Black: "soot", Engine_Cloth_Black: "soot", F9_Grid_Fin: "fin", Metal_White_Gold: "gold", Merlin_Engine_1: "bell", Merlin_Engine_2: "engine-metal", Merlin_Engine_3: "engine-metal" };
  return map[name] ?? null;
}

// Dragon 2, by KUBAHA: its capsule and trunk meet at y = 0.04 in its own units, 0.808 from end to end and 0.4 across the capsule.
const D2_MEET = 0.04;
const D2_R = 4 / 0.4;
const D2_CAPSULE_BASE = 0.0031;
const D2_CAPSULE_SCALE = 4.5 / (0.4883 - D2_CAPSULE_BASE);
const D2_TRUNK: RecipePart = { id: "trunk", place: placer([0, -0.3201, 0], 3.942 / (D2_MEET + 0.3201), D2_R, 0) };
const D2_CAPSULE: RecipePart = { id: "capsule", place: placer([0, D2_CAPSULE_BASE, 0], D2_CAPSULE_SCALE, D2_R, 0) };
const D2_MATERIALS: Record<string, string | null> = { "BIALY.001": "white", czarny: "black", radon_solar: "solar", pasek: "dark", METAL: "engine-metal", okno: "glass", plastic: "white" };

// Dragon 1, by ProgressTH: it lies along z, from the trunk's end at -237.9 to the nose at about -12, its capsule's heat shield at -113 to -139. Its pressure vessel is hidden inside the shell.
const CD_AXIS: [number, number] = [-313.2, 89.64];
const CD_MEET = -147.38;
const CD_NOSE = 0;
const CD_END = -237.93;
const CD_R = 3.7 / 154.85;
const cdPlace = (from: number, scale: number) => (p: number[], n: number[]) => {
  // z is up in the file: stand it on its end, with a proper turn
  const x = (p[0] - CD_AXIS[0]) * CD_R;
  const z = -(p[1] - CD_AXIS[1]) * CD_R;
  const y = (p[2] - from) * scale;
  p[0] = x;
  p[1] = y;
  p[2] = z;
  const nx = n[0] / CD_R;
  const ny = n[2] / scale;
  const nz = -n[1] / CD_R;
  n[0] = nx;
  n[1] = ny;
  n[2] = nz;
};
const CD_TRUNK: RecipePart = { id: "trunk", place: cdPlace(CD_END, 2.3 / (CD_MEET - CD_END)) };
const CD_CAPSULE: RecipePart = { id: "capsule", place: cdPlace(CD_MEET, 3.8 / (CD_NOSE - CD_MEET)) };
function cdMaterial(name: string, _m: Material, node: string): string | null {
  void node;
  if (name === "Dragon_Logo") return null;
  if (name === "Metal_Silver") return "engine-metal";
  const map: Record<string, string> = { Metal_Gold: "gold", White_Hull: "white", HeatShield: "soot", SolarPanel: "solar", black: "black", Glass: "glass", material: "white", edge_color000255: "black", edge_color525252255: "dark", edge_color898989255: "dark", edge_color1351105255: "gold", edge_color181181181255: "engine-pale", edge_color200200200255: "engine-pale", edge_color255255255255: "white" };
  return map[name] ?? null;
}

// Falcon Heavy, by Antonio_Adams: 242.3 units tall, 49.7 across its three cores; one mesh, whose side boosters are their own connected pieces, and whose centre core, upper stage and fairing are one shell. Engines are their own pieces too.
const FH_BOTTOM = -6.21;
const FH_CENTRE: [number, number] = [-116.6, -2.1];
const FH_LEFT: [number, number] = [-134.1, -2.1];
const FH_RIGHT: [number, number] = [-99.1, -1.6];
const FH_H = 70 / (236.12 - FH_BOTTOM);
const FH_R = 12.2 / 49.7;
const fhPart = (id: string, at: [number, number]): RecipePart => ({ id, place: placer([at[0], FH_BOTTOM, at[1]], FH_H, FH_R, 0) });
const FH_PARTS = { centre: fhPart("centre", FH_CENTRE), left: fhPart("side-left", FH_LEFT), right: fhPart("side-right", FH_RIGHT) };

// Grasshopper, by Echo_3: 27.75 units from the feet to its tip. Sourced height 32 m; its width is not sourced, so it keeps the file's proportion. Its blue frame is true to photographs. Material.093 carries the wordmark and logo.
const GH_BOTTOM = -15.18;
const GH_SCALE = 32 / (12.57 - GH_BOTTOM);
const GH: RecipePart = { id: "vehicle", place: placer([0, GH_BOTTOM, 0], GH_SCALE, GH_SCALE, 0) };
function ghMaterial(name: string, material: Material): string | null {
  if (name === "Material.093") return "white";
  const [r, g, b] = material.getBaseColorFactor();
  const metal = material.getMetallicFactor();
  if (b > 0.3 && r < 0.05) return "blue";
  if (r > 0.2 && g < 0.08) return "dark";
  if (r > 0.75) return metal > 0.5 ? "engine-pale" : "white";
  if (r > 0.35 && g > 0.3 && b < 0.2) return "gold";
  if (r > 0.3) return "engine-pale";
  if (r > 0.12) return "engine-metal";
  return "dark";
}

const MD_SHIP: RecipePart = { id: "ship", place: placer([0, -5305.51, -23], MD_SCALE, MD_SCALE, 180) };
