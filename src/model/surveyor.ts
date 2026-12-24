// Surveyor in plain shapes for the line looks. The painted look is this package's own model (scripts/detail/surveyor.ts), which stands on the same places. Leg 1 is to the rear (-Z) and the camera and the sampler are to the front.
import { SURVEYOR_TALL, SURVEYOR_VARIANTS, SURVEYOR_WIDE } from "../data/surveyor.ts";
import { one } from "./capsules.ts";
import { taper, tube } from "./kit.ts";
import { ball, board, spot } from "./landerkit.ts";
import { type Piece, strut, type Vec3 } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

/** Where things stand on Surveyor, in metres, measured on Hughes Aircraft's general arrangement drawing. */
export const SURVEYOR_AT = {
  legs: [180, 60, -60],
  pad: { out: 2.1, r: 0.163, tall: 0.105 },
  /** The leg's hinges and the lower frame, the shock strut's joint and the upper corner. */
  hinge: { out: 1.05, side: 0.21, y: 0.44 },
  joint: { out: 1.28, y: 0.73 },
  corner: { out: 0.66, y: 1.2 },
  mast: { x: -0.08, z: 0.23, r: 0.05, from: 1.2, collar: 1.74, to: 2.9 },
  /** Each panel's middle, the way it faces, its breadth and its height. */
  solar: { at: [-0.06, 2.6, 0.44] as Vec3, facing: [0, 0.2, 0.98] as Vec3, wide: 1.07, tall: 0.8 },
  antenna: { at: [0.04, 2.45, -0.03] as Vec3, facing: [0, 0.05, -1] as Vec3, wide: 0.97, tall: 0.97 },
  boxes: [120, -120],
  camera: { foot: [-0.42, 1.12, 0.7] as Vec3, top: [-0.47, 1.72, 0.86] as Vec3, r: 0.09 },
  booms: [
    [[-0.38, 0.69, -1], [-0.25, 1, -1.42], [-0.11, 1.8, -1.9]],
    [[0.59, 0.86, 0.84], [1.1, 1.1, 1.9]],
  ] as readonly Vec3[][],
  helium: [0.37, 0.65, 0.96] as Vec3,
  engines: [[0.3, -0.93], [-0.957, 0.178], [0.68, 0.73]],
  sampler: [[-0.55, 0.65, 0.85], [-0.9, 0.16, 1.72]] as [Vec3, Vec3],
} as const;

const A = SURVEYOR_AT;
const craft = (): Piece[] => {
  const corner = (az: number) => spot(az, A.corner.out, 0, A.corner.y);
  const low = (az: number, side: number) => spot(az, A.hinge.out, side * A.hinge.side, A.hinge.y);
  const foot = (az: number) => spot(az, A.pad.out, 0, A.pad.tall);
  const [mx, mz] = [A.mast.x, A.mast.z];
  return [
    ...A.legs.flatMap((az, i): Piece[] => {
      const next = A.legs[(i + 1) % 3];
      const [x, , z] = foot(az);
      return [
        tube("steel", A.pad.r, 0, A.pad.tall, { at: [x, z], segs: 20 }),
        strut("white", low(az, 1), foot(az), 0.05, 0.05),
        strut("white", low(az, -1), foot(az), 0.05, 0.05),
        strut("steel", corner(az), foot(az), 0.055, 0.055),
        strut("white", low(az, 1), corner(az), 0.035, 0.035),
        strut("white", low(az, -1), corner(az), 0.035, 0.035),
        strut("white", low(az, 1), low(az, -1), 0.035, 0.035),
        strut("white", low(az, 1), low(next, -1), 0.035, 0.035),
        strut("white", corner(az), corner(next), 0.045, 0.045),
        strut("white", corner(az), [mx, A.mast.collar, mz], 0.035, 0.035),
      ];
    }),
    tube("white", A.mast.r, A.mast.from, A.mast.to, { at: [mx, mz], segs: 12 }),
    board("white", "solar", A.solar, 0.03, 5),
    board("dark", "white", A.antenna, 0.045),
    strut("dark", [mx - 0.12, SURVEYOR_TALL - 0.07, mz], [mx + 0.16, SURVEYOR_TALL - 0.07, mz], 0.14, 0.14),
    ...A.boxes.flatMap((az): Piece[] => [
      strut("white", spot(az, 0.745, 0, 0.72), spot(az, 0.745, 0, 1.13), 0.66, 0.6, { plain: false }),
      tube("steel", 0.27, 0.4, 0.6, { at: [spot(az, 0.99, 0, 0)[0], spot(az, 0.99, 0, 0)[2]], segs: 24 }),
    ]),
    strut("white", A.camera.foot, A.camera.top, 0.18, 0.18, { plain: false }),
    ...A.booms.flatMap((path) => path.slice(1).map((to, i) => strut("white", path[i], to, 0.03, 0.03))),
    ball("gold-foil", A.helium, 0.19),
    ...A.legs.flatMap((az) => [0.17, -0.17].map((side) => ball("steel", spot(az, 0.7, side, 0.65), 0.155, 16))),
    ...A.engines.map(([x, z]) => taper("dark", 0.07, 0.35, 0.03, 0.5, { at: [x, z], segs: 14 })),
    strut("steel", A.sampler[0], A.sampler[1], 0.09, 0.03),
  ];
};

export { SURVEYOR_VARIANTS };
export const SURVEYOR_BUILDS: readonly StackBuild[] = [
  one("surveyor", "Surveyor", SURVEYOR_TALL, SURVEYOR_WIDE, [-1.98, 0, -2.27], [1.98, SURVEYOR_TALL, 2.05], "This package's own shapes: the Smithsonian's height and width of the engineering model. The places of the legs, the frame, the mast and the boxes are measured on Hughes Aircraft's general arrangement drawing of 1964.", craft),
];
