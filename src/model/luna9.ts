// Luna 9 in plain shapes for the line looks: the open station and the whole craft. The painted look is this package's own models (scripts/detail/luna9.ts), which stand on the same places.
import { LUNA_9_BALL, LUNA_9_FLIGHT_TALL, LUNA_9_TALL, LUNA_9_VARIANTS, LUNA_9_WIDE } from "../data/luna9.ts";
import { deg } from "../framing.ts";
import { hull, one } from "./capsules.ts";
import { taper, tube } from "./kit.ts";
import { ball, board, spot } from "./landerkit.ts";
import { type Piece, type Plate, strut, type Vec3 } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

/** Where things stand on the open station: the petals' angles, their hinge and how far their tips drop, and the rods between them. */
export const STATION_AT = {
  r: LUNA_9_BALL / 2,
  petals: [45, 135, 225, 315],
  hinge: 0.305,
  drop: 27.6,
  rods: [0, 90, 180, 270],
  rod: { from: [0.275, 0.33], to: [0.42, LUNA_9_TALL] },
  mirrors: [45, 160, 225],
  turret: { r: 0.045, from: 0.56, to: 0.72 },
} as const;

const S = STATION_AT;
const station = (): Piece[] => [
  ball("foil", [0, S.r, 0], S.r, 28),
  tube("steel", S.r + 0.008, S.r, S.r + 0.03, { segs: 28 }),
  tube("steel", S.turret.r, S.turret.from, S.turret.to, { segs: 16 }),
  ...S.petals.map((az): Plate => {
    const [c, s] = [Math.cos(deg(S.drop)), Math.sin(deg(S.drop))];
    const u = spot(az, c, 0, -s);
    return { kind: "plate", material: "white", frame: { o: spot(az, S.hinge, 0, S.hinge), u, v: spot(az, 0, -1, 0), w: spot(az, s, 0, c) }, outline: [[0, -0.21], [0.16, -0.18], [0.32, -0.1], [0.431, 0], [0.32, 0.1], [0.16, 0.18], [0, 0.21]], thickness: 0.02 };
  }),
  ...S.petals.map((az) => strut("steel", spot(az, S.hinge + 0.38, 0, 0.11), spot(az, LUNA_9_WIDE / 2, 0, 0.05), 0.025, 0.025)),
  ...S.rods.map((az) => strut("steel", spot(az, S.rod.from[0], 0, S.rod.from[1]), spot(az, S.rod.to[0], 0, S.rod.to[1]), 0.018, 0.008)),
];

/** The whole craft's outline, [radius, y] going up, and the boxes and fittings on it, measured on photographs against its height. */
export const FLIGHT_AT = {
  cone: [[0.185, 0.06], [0.41, 0.64]],
  belt: { r: 0.48, from: 0.64, to: 0.78 },
  tank: [[0.49, 0.78], [0.485, 0.84], [0.45, 0.9], [0.4, 0.94], [0.34, 0.98]],
  waist: [[0.34, 0.98], [0.3, 1.12], [0.3, 1.28], [0.29, 1.62]],
  drum: { r: 0.29, from: 1.62, to: 1.92 },
  collar: { r: 0.265, from: 1.92, to: 2.02 },
  cover: [[0.25, 2.02], [0.29, 2.08], [0.315, 2.18], [0.32, 2.28], [0.305, 2.4], [0.27, 2.51], [0.21, 2.61], [0.13, 2.675], [0.05, LUNA_9_FLIGHT_TALL - 0.004], [0.001, LUNA_9_FLIGHT_TALL]],
  /** Boxes as the middle of the face, its breadth and height, and the depth behind it. Three to the front, one to the rear. */
  boxes: [
    { at: [0.18, 1.335, 0.56] as Vec3, facing: [0, 0, 1] as Vec3, wide: 0.36, tall: 0.54, deep: 0.26 },
    { at: [-0.17, 1.505, 0.5] as Vec3, facing: [0, 0, 1] as Vec3, wide: 0.33, tall: 0.27, deep: 0.24 },
    { at: [-0.23, 1.155, 0.58] as Vec3, facing: [0, 0, 1] as Vec3, wide: 0.46, tall: 0.36, deep: 0.3 },
    { at: [0.08, 1.38, -0.54] as Vec3, facing: [0, 0, -1] as Vec3, wide: 0.46, tall: 0.42, deep: 0.24 },
  ],
  dish: { at: [0.08, 0.94, -0.52] as Vec3, r: 0.29 },
  verniers: [45, 135, 225, 315],
  vernier: { out: 0.6, y: 0.5 },
  bottles: [30, 90, 150, 210, 270, 330],
} as const;

const F = FLIGHT_AT;
const flight = (): Piece[] => [
  taper("engine-metal", 0.13, 0, 0.14, 0.06, { segs: 24 }),
  hull("white", F.cone),
  hull("dark", [[F.belt.r, F.belt.from], [F.belt.r, F.belt.to]]),
  hull("steel", F.tank),
  hull("white", F.waist),
  tube("steel", F.drum.r, F.drum.from, F.drum.to),
  tube("white", F.collar.r, F.collar.from, F.collar.to),
  hull("ink-worn", F.cover),
  ...F.boxes.map((box) => board("white", "white", { ...box, at: [box.at[0], box.at[1], box.at[2] - (box.facing[2] * box.deep) / 2] }, box.deep)),
  taper("white", F.dish.r, F.dish.at[1] - 0.09, 0.08, F.dish.at[1] + 0.03, { at: [F.dish.at[0], F.dish.at[2]], segs: 24 }),
  ...F.verniers.flatMap((az): Piece[] => {
    const [x, , z] = spot(az, F.vernier.out, 0, 0);
    return [taper("dark", 0.075, F.vernier.y, 0.035, F.vernier.y + 0.16, { at: [x, z], segs: 16 }), strut("dark", spot(az, F.belt.r, 0, 0.7), spot(az, F.vernier.out, 0, F.vernier.y + 0.14), 0.04, 0.04)];
  }),
  ...F.bottles.map((az) => ball("steel", spot(az, 0.31, 0, 1.76), 0.085, 14)),
];

export { LUNA_9_VARIANTS };
const onMoon = one("luna-9", "Luna 9", LUNA_9_TALL, LUNA_9_WIDE, [-0.58, 0, -0.58], [0.58, LUNA_9_TALL, 0.58], "This package's own shapes: Rostec's height and width, and NASA's size for the ball. The petals, the rods, the mirrors and the turret are judged from photographs of Luna 9 and Luna 13.", station);
const inFlight = one("luna-9", "Luna 9", LUNA_9_FLIGHT_TALL, 2 * (F.vernier.out + 0.075), [-0.66, 0, -0.82], [0.66, LUNA_9_FLIGHT_TALL, 0.66], "This package's own shapes: NASA's height. The outline, the boxes and the small engines are measured against it on photographs of the craft in the Memorial Museum of Cosmonautics.", flight);
export const LUNA_9_BUILDS: readonly StackBuild[] = [onMoon, { ...inFlight, variant: "flight", parts: [{ ...inFlight.parts[0], painted: { file: "luna-9-flight-craft.glb", credit: null } }] }];
