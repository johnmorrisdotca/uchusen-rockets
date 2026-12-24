// SLIM in plain shapes for the line looks. The painted look is this package's own model (scripts/detail/slim.ts), which stands on the same places. It stands as it flew: the engines down, the solar cells to the front (+Z) and the five feet behind.
import { SLIM_HIGH, SLIM_VARIANTS, SLIM_WIDE } from "../data/slim.ts";
import { one } from "./capsules.ts";
import { taper, tube } from "./kit.ts";
import { ball, facingFrame, leaning } from "./landerkit.ts";
import { type Piece, type Plate, strut, type Vec3 } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

/** Where things stand on the lander. */
export const SLIM_AT = {
  bell: { x: 0.23, r: 0.175, y: 0, top: 0.5, lean: 0.05 },
  /** The lower body, seen from above as [x, z], going round against the clock. */
  hat: { from: 0.5, to: 0.93, plan: [[0.8, 0.15], [0.55, 0.5], [0.3, 0.56], [-0.3, 0.56], [-0.55, 0.5], [-0.8, 0.15], [-0.7, -0.4], [-0.3, -0.62], [0.3, -0.62], [0.7, -0.4]] as [number, number][] },
  shelf: { y: 0.96, plan: [[1.12, -0.3], [1.12, 0.32], [0.72, 0.56], [-0.72, 0.56], [-1.12, 0.32], [-1.12, -0.3], [-0.9, -0.78], [-0.3, -0.66], [0.3, -0.66], [0.9, -0.78]] as [number, number][] },
  tank: { r: 0.45, ring: 0.48, from: 1, ringAt: 2.13 },
  side: { x: 1.0, back: -0.34, front: 0.5, from: 1, to: 2.08 },
  cells: { from: 1.05, middle: 1.62, to: 2.13, x: [-0.98, 0.42, 1.1] },
  small: { at: [0.02, 0.88, 0.71] as Vec3, wide: 0.64, tall: 0.3 },
  feet: [[0.72, 1.92, -0.88], [-0.72, 1.92, -0.88], [1.02, 0.94, -0.88], [-1.02, 0.94, -0.88], [0, 0.42, -0.88]] as Vec3[],
  foot: 0.1,
  radars: [[0.6, 0.8, 0.56], [-0.6, 0.8, 0.56]] as Vec3[],
  cones: [[-1.17, 0.94, 0.12, -1], [1.17, 1.02, 0.12, 1]] as [number, number, number, number][],
};
const A = SLIM_AT;
/** How far the sheet of cells stands out at `x`: it waves round the tank. */
export const wave = (x: number): number => 0.52 + 0.17 * Math.exp(-((x / 0.36) ** 2)) - 0.03 * Math.cos(x * 9);

const flatPlate = (plan: readonly (readonly [number, number])[], y: number, thickness: number, material: Plate["material"], top = material): Plate => ({ kind: "plate", material, top, frame: { o: [0, y, 0], u: [1, 0, 0], v: [0, 0, -1], w: [0, 1, 0] }, outline: plan.map(([x, z]) => [x, -z] as const), thickness });
const slim = (): Piece[] => {
  const ring = A.hat.plan;
  const xs = [-0.98, -0.63, -0.28, 0.07, 0.42, 0.76, 1.1];
  return [
    ...[1, -1].map((side) => taper("engine-metal", A.bell.r, A.bell.y, 0.05, A.bell.top, { at: [side * A.bell.x, 0], segs: 20 })),
    ...leaning("gold-foil", "gold-foil", ring.map(([x, z]) => [x, A.hat.from, z] as Vec3), ring.map(([x, z]) => [x, A.hat.to, z] as Vec3)),
    flatPlate(ring, A.hat.from, 0.02, "foil"),
    flatPlate(A.shelf.plan, A.shelf.y, 0.06, "gold-foil"),
    tube("gold-foil", A.tank.r, A.tank.from, A.tank.ringAt, { segs: 28 }),
    tube("steel", A.tank.ring, A.tank.ringAt, A.tank.ringAt + 0.05, { segs: 28 }),
    ball("gold-foil", [0, SLIM_HIGH - 0.44, 0], 0.44, 28, 112, 180),
    ...[1, -1].map((side): Plate => ({ kind: "plate", material: side < 0 ? "foil" : "gold-foil", frame: { o: [side * A.side.x, A.side.from, 0], u: [0, 0, 1], v: [0, 1, 0], w: [-1, 0, 0] }, outline: [[A.side.back, 0], [A.side.front, 0], [A.side.front, A.side.to - A.side.from], [A.side.back, A.side.to - A.side.from]], thickness: 0.02 })),
    ...xs.slice(0, -1).flatMap((x, i): Plate[] => {
      const next = xs[i + 1];
      const [z0, z1] = [wave(x), wave(next)];
      const long = Math.hypot(next - x, z1 - z0);
      const high = i < 4 ? A.cells.to : A.cells.middle;
      const u: Vec3 = [(next - x) / long, 0, (z1 - z0) / long];
      const rows = Math.round((high - A.cells.from) / 0.27);
      return [{ kind: "plate", material: "steel", top: "solar", frame: { o: [x, A.cells.from, z0], u, v: [0, 1, 0], w: [-u[2], 0, u[0]] }, outline: [[0, 0], [long, 0], [long, high - A.cells.from], [0, high - A.cells.from]], thickness: 0.02, ribs: Array.from({ length: rows - 1 }, (_, k) => ((high - A.cells.from) * (k + 1)) / rows).map((y) => [[0, y], [long, y]] as const) }];
    }),
    { kind: "plate", material: "white", frame: { o: [0.77, (A.cells.middle + A.cells.to) / 2, 0.52], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, outline: [[-0.33, -0.25], [0.33, -0.25], [0.33, 0.25], [-0.33, 0.25]], thickness: 0.02 },
    { kind: "plate", material: "steel", top: "solar", frame: facingFrame(A.small.at, [0, -0.1, 1]), outline: [[-A.small.wide / 2, -A.small.tall / 2], [A.small.wide / 2, -A.small.tall / 2], [A.small.wide / 2, A.small.tall / 2], [-A.small.wide / 2, A.small.tall / 2]], thickness: 0.02, ribs: [[[0, -A.small.tall / 2], [0, A.small.tall / 2]]] },
    ...A.feet.map((foot) => ball("gold-foil", foot, A.foot, 14)),
    ...[1, -1].flatMap((side): Piece[] => {
      const [high, low]: Vec3[] = [[side * 0.72, 1.92, -0.85], [side * 1.02, 0.94, -0.85]];
      return [strut("gold-foil", high, low, 0.05, 0.05), strut("gold-foil", high, [side * 0.04, 1.02, -0.64], 0.05, 0.05), strut("gold-foil", high, [side * 0.5, 2.04, -0.3], 0.06, 0.06), strut("gold-foil", low, [side * 0.9, 0.96, -0.6], 0.06, 0.06)];
    }),
    strut("gold-foil", [0, 0.62, -0.6], [0, 0.44, -0.84], 0.2, 0.14, { plain: false }),
    ...A.cones.map(([x, y, z, way]) => strut("steel", [x, y, z], [x + way * 0.18, y, z], 0.09, 0.09)),
  ];
};

export { SLIM_VARIANTS };
export const SLIM_BUILDS: readonly StackBuild[] = [
  one("slim", "SLIM", SLIM_HIGH, SLIM_WIDE, [-SLIM_WIDE / 2, 0, -0.98], [SLIM_WIDE / 2, SLIM_HIGH, 0.73], "This package's own shapes: the height, the width and the depth on JAXA's page of the project. The body, the tank, the cells, the legs and the feet are measured on the drawings in JAXA's press kit and judged from its photographs of the real craft.", slim),
];
