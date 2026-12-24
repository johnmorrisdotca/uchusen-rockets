// Blue Moon Mark 1 in plain shapes for the line looks. The painted look is this package's own model (scripts/detail/bluemoon.ts), which stands on the same places. A tank looks along each axis, and a leg stands between each two.
import { BLUE_MOON_HIGH, BLUE_MOON_MARK_1_VARIANTS, BLUE_MOON_WIDE } from "../data/bluemoon.ts";
import { one } from "./capsules.ts";
import { tube } from "./kit.ts";
import { cutSquare, facingFrame, leaning, spot } from "./landerkit.ts";
import { type Lathe, type Piece, type Plate, strut, type Vec3 } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

/** Where things stand on the lander. */
export const BLUE_MOON_AT = {
  base: { r: BLUE_MOON_WIDE / 2, from: 0.7, to: 1.05 },
  tanks: [0, 90, 180, 270],
  tank: { out: 1.5, r: 0.72, from: 1.45, to: 3.72, round: 0.5 },
  legs: [45, 135, 225, 315],
  /** The foil wall behind a leg: out from the axis and half its breadth, at its foot and at its top. */
  corner: { low: [1.52, 0.52], high: [1.86, 0.62] },
  core: 1.2,
  waist: { r: 1.86, from: 3.8, to: 4.75 },
  barrel: { r: 1.74, from: 4.75, to: 6.55 },
  neck: { low: 1.78, high: 1.98, to: 7.2 },
  ring: { r: 2.15, from: 7.2, to: 7.9 },
  bottle: { out: 2.14, r: 0.29, from: 5.2, to: 7 },
  leg: { top: [1.92, 3.72], joint: [2.42, 2.25], low: [2.78, 0.62], foot: [2.9, 0.05] },
  pad: 0.2,
  /** A wing of solar cells on each side: how far out it stands, and its outline from its foot up as [half its breadth, y]. */
  wings: [90, 270],
  wing: { out: 2.25, half: [[0.8, 4.06], [1.93, 5.24], [1.93, 5.98]] },
  /** The rail round the waist's foot, and the tall white box that stands on it in front. */
  rail: { r: 1.93, y: 3.85 },
  box: { x: [0.33, 0.95], y: [4.53, 7.1], z: [1.93, 2.13], posts: [0.43, 0.76] },
};
const A = BLUE_MOON_AT;

/** The corners of an eight-sided ring, a flat side to the front, as [x, z] going round against the clock. */
export const eight = (r: number): [number, number][] => cutSquare(r * Math.cos(Math.PI / 8), r * (Math.cos(Math.PI / 8) - Math.sin(Math.PI / 8))).map(([x, v]) => [x, -v]);
/** The outline of a wing as [across, y], going round against the clock. */
export const wingEdge: [number, number][] = [...A.wing.half.map(([u, y]): [number, number] => [u, y]), ...A.wing.half.map(([u, y]): [number, number] => [-u, y]).reverse()];
/** Half a wing's breadth at a height. */
export const wingHalf = (y: number): number => {
  const [[u0, y0], [u1, y1]] = A.wing.half;
  return y >= y1 ? u1 : u0 + ((u1 - u0) * (y - y0)) / (y1 - y0);
};
/** A tank with round ends: [radius, y] from its foot to its top. */
export const capsule = (r: number, from: number, to: number, round: number, steps = 5): [number, number][] => [
  ...Array.from({ length: steps }, (_, i) => (i / steps) * 90).map((a): [number, number] => [Math.max(0.001, r * Math.sin((a * Math.PI) / 180)), from + round * (1 - Math.cos((a * Math.PI) / 180))]),
  [r, from + round],
  [r, to - round],
  ...Array.from({ length: steps }, (_, i) => ((i + 1) / steps) * 90).map((a): [number, number] => [Math.max(0.001, r * Math.cos((a * Math.PI) / 180)), to - round + round * Math.sin((a * Math.PI) / 180)]),
];

const pod = (az: number, out: number, r: number, from: number, to: number, round: number, material: Lathe["material"]): Lathe => {
  const [x, , z] = spot(az, out, 0, 0);
  return { kind: "lathe", material, at: [x, z], segs: 20, body: true, outline: true, profile: capsule(r, from, to, round) };
};
const lander = (): Piece[] => {
  const at = (ring: readonly (readonly [number, number])[], y: number) => ring.map(([x, z]) => [x, y, z] as Vec3);
  const top: Plate = { kind: "plate", material: "white", frame: { o: [0, (A.ring.from + A.ring.to) / 2, 0], u: [1, 0, 0], v: [0, 0, -1], w: [0, 1, 0] }, outline: eight(A.ring.r).map(([x, z]) => [x, -z] as const), thickness: A.ring.to - A.ring.from };
  const [low, high] = [A.corner.low, A.corner.high];
  return [
    tube("steel", A.base.r, A.base.from, A.base.to, { segs: 40 }),
    tube("foil", A.core, A.base.to, A.waist.from, { segs: 32, outline: false }),
    ...A.legs.map((az): Plate => {
      const [a, b, c, d] = [spot(az, low[0], -low[1], A.base.to), spot(az, low[0], low[1], A.base.to), spot(az, high[0], high[1], A.waist.from), spot(az, high[0], -high[1], A.waist.from)];
      return leaning("foil", "foil", [a, b], [d, c])[0];
    }),
    ...A.tanks.map((az) => pod(az, A.tank.out, A.tank.r, A.tank.from, A.tank.to, A.tank.round, "gold-foil")),
    tube("foil", A.waist.r, A.waist.from, A.waist.to, { segs: 40 }),
    tube("gold-foil", A.barrel.r, A.barrel.from, A.barrel.to, { segs: 40 }),
    ...leaning("foil", "foil", at(eight(A.neck.low), A.barrel.to), at(eight(A.neck.high), A.neck.to)),
    top,
    ...A.legs.map((az) => pod(az, A.bottle.out, A.bottle.r, A.bottle.from, A.bottle.to, A.bottle.r, "foil")),
    ...A.legs.flatMap((az): Piece[] => {
      const p = ([out, y]: readonly number[]) => spot(az, out, 0, y);
      const [x, , z] = spot(az, A.leg.foot[0], 0, 0);
      return [
        strut("dark", p(A.leg.top), p(A.leg.joint), 0.12, 0.12), strut("steel", p(A.leg.joint), p(A.leg.foot), 0.16, 0.16),
        ...[1, -1].flatMap((side) => [strut("dark", p(A.leg.joint), spot(az, 1.52, side * 0.5, 1.15), 0.07, 0.07), strut("dark", p(A.leg.low), spot(az, 1.2, side * 0.9, 0.95), 0.07, 0.07)]),
        tube("steel", A.pad, 0, 0.06, { at: [x, z], segs: 16 }),
      ];
    }),
    ...A.wings.map((az): Plate => ({ kind: "plate", material: "dark", top: "solar", frame: facingFrame(spot(az, A.wing.out - 0.05, 0, 0), spot(az, 1, 0, 0)), outline: wingEdge, thickness: 0.1, ribs: [4.67, 5.24, 5.6].map((y) => [[-wingHalf(y), y], [wingHalf(y), y]] as const) })),
    { kind: "plate", material: "white", frame: { o: [(A.box.x[0] + A.box.x[1]) / 2, 0, (A.box.z[0] + A.box.z[1]) / 2], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, outline: [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([u, v]) => [(u * (A.box.x[1] - A.box.x[0])) / 2, A.box.y[v]] as const), thickness: A.box.z[1] - A.box.z[0] },
    ...A.box.posts.map((x) => strut("steel", [x, A.rail.y, A.rail.r - 0.1], [x, A.box.y[0], 2.03], 0.05, 0.05)),
    { kind: "lines", weight: "feature", paths: [at([...eight(A.ring.r - 0.05), eight(A.ring.r - 0.05)[0]], BLUE_MOON_HIGH), ...eight(A.ring.r - 0.05).map(([x, z]): Vec3[] => [[x, A.ring.to, z], [x, BLUE_MOON_HIGH, z]])] },
  ];
};

export { BLUE_MOON_MARK_1_VARIANTS };
const REACH = A.leg.foot[0] * Math.SQRT1_2 + A.pad;
export const BLUE_MOON_MARK_1_BUILDS: readonly StackBuild[] = [
  one("blue-moon-mark-1", "Blue Moon Mark 1", BLUE_MOON_HIGH, BLUE_MOON_WIDE, [-REACH, 0, -REACH], [REACH, BLUE_MOON_HIGH, REACH], "This package's own shapes: the height and the diameter in the maker's filing with the US radio regulator. The rings, the tanks, the foils and the legs are judged from NASA's photographs of the real lander and measured on two of the maker's pictures. The solar wings and the tall white box in front are taken from one of those pictures, which shows a later lander.", lander),
];
