// Roman in plain shapes, for the line looks: the bus, the instrument bay's struts, the telescope's barrel and hood, the solar array sun shield, the lower sun shade and the antenna, each where NASA's model has
// it at the sourced mirror width. The painted look is that model.
import { blank } from "../data/types.ts";
import { deg } from "../framing.ts";
import { tube } from "./kit.ts";
import { flat, type Piece, strut } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

/** Metres, measured from NASA's model at the sourced mirror: up from the dish's lowest point. */
const BUS = [1.83, 3.18] as const;
const BARREL = [4.83, 9.12] as const;
const TOP = 11.35;
const BUS_R = 2.26;
const BARREL_R = 1.76;
/** The array stands this far behind the axis, and reaches this far to each side; its corners are cut from `CUT` up to a middle strip at its top. */
const ARRAY_Z = -1.99;
const ARRAY_X = 3.41;
const ARRAY = [3.25, 7.17, 9.18] as const;
const ARRAY_MIDDLE = 1.14;

const array = (): Piece => ({
  kind: "plate",
  material: "solar",
  frame: { o: [0, 0, ARRAY_Z], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] },
  outline: [[-ARRAY_X, ARRAY[0]], [ARRAY_X, ARRAY[0]], [ARRAY_X, ARRAY[1]], [ARRAY_MIDDLE, ARRAY[2]], [-ARRAY_MIDDLE, ARRAY[2]], [-ARRAY_X, ARRAY[1]]],
  thickness: 0.06,
  ribs: [[[-ARRAY_MIDDLE, ARRAY[0]], [-ARRAY_MIDDLE, ARRAY[2]]], [[ARRAY_MIDDLE, ARRAY[0]], [ARRAY_MIDDLE, ARRAY[2]]], [[-ARRAY_X, 6.2], [ARRAY_X, 6.2]]],
});

const craft = (): Piece[] => [
  // the ring it stood on the rocket by
  tube("gold", 1.4, 1.15, BUS[0], { body: false }),
  { kind: "lathe", material: "blanket", segs: 6, body: true, outline: true, arc: () => [deg(30), deg(390)], profile: [[0.01, BUS[0]], [BUS_R, BUS[0]], [BUS_R, BUS[1]], [0.01, BUS[1]]] },
  ...[30, 90, 150, 210, 270, 330].map((az) => strut("dark", [1.9 * Math.sin(deg(az)), BUS[1], 1.9 * Math.cos(deg(az))], [BARREL_R * Math.sin(deg(az + 30)), BARREL[0], BARREL_R * Math.cos(deg(az + 30))], 0.09, 0.09, { plain: false })),
  tube("dark", 1.0, BUS[1], BARREL[0]),
  tube("blanket", BARREL_R, BARREL[0], BARREL[1], { rings: [5.9, 7.3] }),
  // the hood: NASA's model cuts it on a slant, drawn here square
  tube("blanket", BARREL_R, BARREL[1], TOP, { rings: [TOP - 1.4] }),
  { kind: "lathe", material: "dark", segs: 36, under: true, profile: [[0, BARREL[1] - 0.4], [BARREL_R * 0.96, BARREL[1] - 0.4]] },
  array(),
  { kind: "plate", material: "dark", frame: { o: [0, 7.5, 2.02], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, outline: Array.from({ length: 16 }, (_, i) => [1.45 * Math.cos(deg(i * 22.5)), 1.45 * Math.sin(deg(i * 22.5))] as const), thickness: 0.05 },
  strut("steel", [0, BUS[0], -1.2], [0, 0.5, -1.54], 0.1, 0.1),
  { kind: "plate", material: "white", frame: flat(0, 0.45), outline: Array.from({ length: 16 }, (_, i) => [-1.54 + 0.59 * Math.cos(deg(i * 22.5)), 0.59 * Math.sin(deg(i * 22.5))] as const), thickness: 0.08 },
];

export const ROMAN_BUILDS: readonly StackBuild[] = [
  {
    rocket: "roman",
    variant: "roman",
    drawnFrom: "NASA's 3D model (A) for the painted look, scaled so its primary mirror is the sourced 2.4 m. This package's plain shapes for the line looks, measured from that model at that scale. No mark is drawn.",
    parts: [{ slot: "craft", kind: "spacecraft", name: "Nancy Grace Roman Space Telescope", height: TOP, diameter: ARRAY_X * 2, sourcedDiameter: blank("Over 4.4 m, everything deployed. The solar array of NASA's model is 6.8 m across at the 2.4 m mirror."), painted: { file: "roman-craft.glb", credit: "nasa-roman" }, pieces: craft }],
  },
];
