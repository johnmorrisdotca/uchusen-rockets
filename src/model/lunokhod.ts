// Lunokhod 1 and Luna 17's stage in plain shapes for the line looks. The painted look is this package's own models (scripts/detail/lunokhod.ts), which stand on the same places. The rover faces +Z, and the stage's ramps lie to the front and to the rear.
import { LUNA_17_DECK, LUNOKHOD_HIGH, LUNOKHOD_TRACK, LUNOKHOD_TREAD, LUNOKHOD_1_VARIANTS, LUNOKHOD_WHEEL, LUNOKHOD_WIDE } from "../data/lunokhod.ts";
import { deg } from "../framing.ts";
import { hull } from "./capsules.ts";
import { taper, tube } from "./kit.ts";
import { ball } from "./landerkit.ts";
import { type Piece, type Plate, strut, type Vec3 } from "./pieces.ts";
import type { StackBuild, StackPart } from "./stacks.ts";

const RIM = LUNOKHOD_WIDE / 2;
/** Where things stand on the rover. */
export const ROVER_AT = {
  wheel: { r: LUNOKHOD_WHEEL / 2, wide: LUNOKHOD_TREAD, x: (LUNOKHOD_TRACK - LUNOKHOD_TREAD) / 2, z: [0.85, 0.283, -0.283, -0.85] },
  frame: { r: 0.6, from: 0.43, to: 0.56 },
  tub: [[0.58, 0.56], [0.66, 0.6], [0.7, 0.66], [0.765, 0.9], [0.82, 1.1], [0.835, 1.2]] as [number, number][],
  top: [[RIM, 1.222], [RIM - 0.006, 1.24], [0.76, 1.285], [0.74, 1.3], [0.4, 1.335], [0.001, 1.35]] as [number, number][],
  eyes: [[0.2, 0.93, 0.98], [-0.17, 0.93, 0.98]] as Vec3[],
  mirror: { at: [-0.58, 1.1, 1.07] as Vec3, wide: 0.45, deep: 0.2 },
  drive: { at: [0.3, 0, 1.02] as Vec3, from: 1.02, to: 1.6 },
  helix: { from: [0.24, 1.6, 1.04] as Vec3, to: [-0.42, 1.872, 1.1] as Vec3, r: 0.075 },
  cone: { foot: [-0.86, 1.18, 0.5] as Vec3, at: [-0.98, 1.5, 0.62] as Vec3, r: 0.075, tall: 0.36 },
  whips: [[[0.83, 1.06, 0.2], [0.98, 0.62, 0]], [[-0.83, 1.06, 0.2], [-0.98, 0.62, 0]], [[0.62, 1.06, -0.62], [0.95, 0.9, -1.15]], [[-0.62, 1.06, -0.62], [-0.95, 0.9, -1.15]]] as [Vec3, Vec3][],
};
/** The lid's hinge, its radius and how far above level it lies when it is open. Heights on the lid are counted from `foot`, which is a height on the rover. */
export const LID_AT = { foot: 1.2, y: 0.05, z: -1.13, r: RIM, up: 10 };
/** A point on the open lid: metres to its side, metres back from the hinge and metres above its cells. */
export const lidPoint = (side: number, out: number, lift = 0): Vec3 => {
  const [c, s] = [Math.cos(deg(LID_AT.up)), Math.sin(deg(LID_AT.up))];
  return [side, LID_AT.y + out * s + lift * c, LID_AT.z - out * c + lift * s];
};
/** The lid shut over the radiator, its convex back up: [radius, y], from its rim, which lies 1.25 m up the rover. */
export const SHUT_AT: [number, number][] = [[RIM, 0], [RIM, 0.05], [1.02, 0.085], [0.8, 0.13], [0.45, 0.165], [0.001, 0.18]];

const A = ROVER_AT;
const round = (count: number, r: number): [number, number][] => Array.from({ length: count }, (_, i) => [r * Math.cos((2 * Math.PI * i) / count), r * Math.sin((2 * Math.PI * i) / count)]);
const wheel = (x: number, z: number): Plate => ({ kind: "plate", material: "ink-worn", frame: { o: [x, A.wheel.r, z], u: [0, 0, -1], v: [0, 1, 0], w: [1, 0, 0] }, outline: round(20, A.wheel.r), thickness: A.wheel.wide, ribs: round(8, A.wheel.r).map((p) => [[0, 0], p] as const) });
const body = (): Piece[] => [
  ...[1, -1].flatMap((side) => A.wheel.z.flatMap((z): Piece[] => [wheel(side * A.wheel.x, z), strut("white", [side * 0.5, 0.5, z * 0.8], [side * 0.6, A.wheel.r, z], 0.05, 0.05)])),
  tube("steel", A.frame.r, A.frame.from, A.frame.to, { segs: 24 }),
  hull("steel", A.tub),
  hull("white", A.top),
  ...A.eyes.map(([x, y, z]) => strut("white", [x, y, 0.7], [x, y, z], 0.15, 0.15, { plain: false })),
  strut("white", [A.mirror.at[0] - A.mirror.wide / 2, A.mirror.at[1], A.mirror.at[2]], [A.mirror.at[0] + A.mirror.wide / 2, A.mirror.at[1], A.mirror.at[2]], 0.09, A.mirror.deep, { plain: false }),
  tube("dark", 0.075, A.drive.from, A.drive.to, { at: [A.drive.at[0], A.drive.at[2]], segs: 16 }),
  strut("white", A.helix.from, A.helix.to, 0.13, 0.13, { plain: false }),
  strut("white", A.cone.foot, A.cone.at, 0.03, 0.03),
  taper("white", A.cone.r, A.cone.at[1], 0.02, A.cone.at[1] + A.cone.tall, { at: [A.cone.at[0], A.cone.at[2]], segs: 14 }),
  ...A.whips.map(([from, to]) => strut("steel", from, to, 0.02, 0.02)),
];
const lid = (): Piece[] => {
  const [c, s] = [Math.cos(deg(LID_AT.up)), Math.sin(deg(LID_AT.up))];
  const rows = [-0.6, -0.2, 0.2, 0.6].map((t) => [t * RIM, Math.sqrt(1 - t * t) * RIM]);
  return [{ kind: "plate", material: "steel", top: "solar", frame: { o: lidPoint(0, RIM), u: [1, 0, 0], v: [0, s, -c], w: [0, c, s] }, outline: round(36, RIM), thickness: 0.05, ribs: rows.map(([v, half]) => [[-half, v], [half, v]] as const) }];
};

/** Where things stand on Luna 17's stage: four ball tanks with a drum between each pair, four legs, two rails and the ramps at both ends. */
export const STAGE_AT = {
  tank: { r: 0.38, x: 0.4, y: 0.72, z: 0.92 },
  drum: 0.34,
  foot: { x: 1.2, z: 1.67, r: 0.21 },
  rail: { x: A.wheel.x, half: 1.08, wide: 0.24, y: LUNA_17_DECK },
  ramp: 2.63,
  gas: [[0, 0.9, 1.42, 0.15], [0.02, 0.5, 1.38, 0.14], [0.26, 0.7, 1.4, 0.14], [0, 0.88, -1.42, 0.15], [-0.05, 0.52, -1.38, 0.15]],
  bell: { r: 0.17, from: 0.29, to: 0.62 },
};
const S = STAGE_AT;
const stage = (): Piece[] => [
  ...[1, -1].flatMap((x): Piece[] => [
    ...[1, -1].map((z) => ball("steel", [x * S.tank.x, S.tank.y, z * S.tank.z], S.tank.r, 24)),
    strut("steel", [x * S.tank.x, S.tank.y, -S.tank.z], [x * S.tank.x, S.tank.y, S.tank.z], S.drum * 1.9, S.drum * 1.9),
    strut("steel", [x * S.rail.x, S.rail.y - 0.04, -S.rail.half], [x * S.rail.x, S.rail.y - 0.04, S.rail.half], S.rail.wide, 0.08, { plain: false }),
    ...[1, -1].flatMap((z): Piece[] => {
      const foot: Vec3 = [x * S.foot.x, 0.1, z * S.foot.z];
      return [
        strut("steel", [x * S.rail.x, S.rail.y - 0.04, z * S.rail.half], [x * S.rail.x, 0.03, z * S.ramp], S.rail.wide, 0.06, { plain: false }),
        strut("steel", foot, [x * 0.7, S.rail.y - 0.07, z * 1.02], 0.07, 0.07),
        strut("steel", foot, [x * 0.64, 0.46, z * 0.62], 0.05, 0.05),
        strut("steel", foot, [x * 0.2, 0.46, z * 1.08], 0.05, 0.05),
        tube("steel", S.foot.r, 0, 0.1, { at: [foot[0], foot[2]], segs: 20 }),
      ];
    }),
  ]),
  ...S.gas.map(([x, y, z, r]) => ball("steel", [x, y, z], r, 16)),
  taper("engine-metal", S.bell.r, S.bell.from, 0.07, S.bell.to, { segs: 20 }),
];

const MIDDLE = 1.13;
const rover: StackPart = { slot: "craft", kind: "spacecraft", name: "Lunokhod 1", height: LUNOKHOD_HIGH, diameter: LUNOKHOD_WIDE, painted: { file: "lunokhod-1-craft.glb", credit: null }, pieces: body };
const OWN = "No licensed model is used, and no name or mark is drawn.";
const HOW = "This package's own shapes: the height, the widths, the length and the wheels that Rossiyskaya Gazeta prints. The body, the cameras and the antennas are judged from photographs of Lunokhod 1 and Lunokhod 3 in museums.";
export { LUNOKHOD_1_VARIANTS };
export const LUNOKHOD_1_BUILDS: readonly StackBuild[] = [
  {
    rocket: "lunokhod-1",
    variant: "lunokhod-1",
    drawnFrom: `${HOW} ${OWN}`,
    parts: [
      { ...rover, place: { x: 0, z: MIDDLE } },
      { slot: "lid", kind: "spacecraft", name: "Lid with the solar cells, Lunokhod 1", height: 0.44, diameter: LUNOKHOD_WIDE, reach: { min: [-RIM, -0.1, -3.32], max: [RIM, 0.445, -1.1] }, painted: { file: "lunokhod-1-lid.glb", credit: null }, place: { x: 0, z: MIDDLE, y: LID_AT.foot }, pieces: lid },
    ],
  },
  {
    rocket: "lunokhod-1",
    variant: "luna-17",
    drawnFrom: `${HOW} The stage under it is measured on a Soviet drawing against the rover's wheels, and its fittings are judged from a photograph of a stage of the same kind. ${OWN}`,
    parts: [
      { slot: "descent", kind: "spacecraft", name: "Luna 17's landing stage", height: LUNA_17_DECK, diameter: 2 * (S.foot.x + S.foot.r), reach: { min: [-1.42, 0, -2.75], max: [1.42, LUNA_17_DECK, 2.75] }, painted: { file: "lunokhod-1-stage.glb", credit: null }, pieces: stage },
      { ...rover, place: { x: 0, z: 0, y: LUNA_17_DECK } },
      { slot: "lid", kind: "spacecraft", name: "Lid, shut, Lunokhod 1", height: 0.18, diameter: LUNOKHOD_WIDE, painted: { file: "lunokhod-1-lid-shut.glb", credit: null }, place: { x: 0, z: 0, y: LUNA_17_DECK + 1.25 }, pieces: () => [hull("steel", SHUT_AT)] },
    ],
  },
];
