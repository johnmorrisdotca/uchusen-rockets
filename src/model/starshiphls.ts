// Starship HLS in plain shapes for the line looks. The painted look is this package's own model (scripts/detail/starshiphls.ts), which stands on the same places. The door, the lift and the windows look to the front, along +Z.
import { HLS_HIGH, HLS_WIDE, STARSHIP_HLS_VARIANTS } from "../data/starshiphls.ts";
import { deg } from "../framing.ts";
import { one } from "./capsules.ts";
import { tube } from "./kit.ts";
import { spot } from "./landerkit.ts";
import { type Lathe, type Piece, strut, type Vec3 } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const R = HLS_WIDE / 2;
/** Where things stand on the lander. Angles are to either side of the front. */
export const HLS_AT = {
  r: R,
  foot: 0.6,
  skirt: 1.85,
  /** The hull from its foot to its tip, as [radius, y]. */
  hull: [[R, 0.6], [R, 35.7], [4.47, 37.8], [4.38, 40], [4.25, 41.5], [4.03, 42.9], [3.56, 45.1], [2.92, 47.2], [2.05, 49.3], [1.42, 50.6], [0.88, 51.45], [0.5, 51.8], [0.25, 51.95], [0.001, HLS_HIGH]] as [number, number][],
  windows: { count: 10, every: 8.2, y: 40, tall: 1.08, wide: 0.5 },
  door: { half: 19.3, from: 34, to: 36.4, out: 9 },
  band: { from: 31.1, to: 32.9, gap: 8.5, ports: [30, 90, 150, 210, 270, 330], apart: 11.4 },
  track: { half: 6.7, from: 1.9, to: 33.9 },
  legs: [45, 135, 225, 315],
  /** A leg's dark recess: heights with half its breadth in degrees. */
  bay: [[0.6, 22.5], [1.85, 21.6], [7.5, 14], [7.9, 12.6], [8.1, 10]] as [number, number][],
  leg: { top: [4.75, 6.75], foot: [8.34, 0.08], collar: 0.86, r: 0.24 },
  pad: { r: 0.97, tall: 0.1 },
  cage: { out: 6.75, wide: 2.6, deep: 2, from: 0.08, to: 2.4 },
  arm: { x: 1.15, y: 35.75 },
};
const A = HLS_AT;

/** The hull's radius at a height. */
export const hullAt = (y: number): number => {
  const i = Math.max(1, A.hull.findIndex(([, h]) => h >= y));
  const [[r0, y0], [r1, y1]] = [A.hull[i - 1], A.hull[i]];
  return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
};
/** A patch laid on the hull between two heights, `half` degrees to either side of `az`. */
const patch = (material: Lathe["material"], az: number, from: number, to: number, half: number, segs = 6): Lathe => ({ kind: "lathe", material, segs, profile: [[hullAt(from) + 0.02, from], [hullAt(to) + 0.02, to]], arc: () => [deg(az - half), deg(az + half)], outline: true });
const lander = (): Piece[] => {
  const { windows: w, door, band, cage, arm } = A;
  const middle = (cage.from + cage.to) / 2;
  const corners = [1, -1].flatMap((x) => [1, -1].map((z) => [(x * cage.wide) / 2, cage.out + (z * cage.deep) / 2]));
  return [
    { kind: "lathe", material: "white", segs: 64, body: true, outline: true, profile: A.hull, welds: [A.skirt, 12, 22] },
    tube("dark", R + 0.01, A.foot, A.skirt, { segs: 64 }),
    ...A.legs.map((az): Lathe => ({
      kind: "lathe", material: "dark", segs: 8, outline: true, profile: A.bay.map(([y]) => [R + 0.02, y] as const),
      arc: (y) => {
        const i = Math.max(1, A.bay.findIndex(([h]) => h >= y - 1e-6));
        const [[y0, a0], [y1, a1]] = [A.bay[i - 1], A.bay[i]];
        const half = a0 + ((a1 - a0) * (y - y0)) / (y1 - y0);
        return [deg(az - half), deg(az + half)];
      },
    })),
    patch("dark", 180, band.from, band.to, 180 - band.gap, 60),
    ...band.ports.flatMap((az) => [-1, 0, 1].map((k) => patch("ink-worn", az + k * band.apart, 31.25, 32.75, 3.6, 2))),
    ...Array.from({ length: w.count }, (_, i) => patch("glass", (i - (w.count - 1) / 2) * w.every, w.y - w.tall / 2, w.y + w.tall / 2, 3.2, 2)),
    patch("dark", 0, door.from, door.to, door.half),
    { kind: "lathe", material: "white", at: [0, door.out - R], segs: 6, profile: [[R, door.from], [R, door.to]], arc: () => [deg(-door.half), deg(door.half)], outline: true },
    ...[1, -1].map((side) => strut("steel", [side * arm.x, arm.y, R - 0.6], [side * arm.x, arm.y, door.out - 0.05], 0.22, 0.3)),
    { kind: "lines", weight: "feature", paths: [1, -1].map((side) => [spot(side * A.track.half, R + 0.01, 0, A.track.from), spot(side * A.track.half, R + 0.01, 0, A.track.to)]) },
    { kind: "lines", weight: "weld", paths: [1, -1].map((side): Vec3[] => [[side * arm.x, cage.to, cage.out], [side * arm.x, arm.y, cage.out]]) },
    { kind: "plate", material: "steel", frame: { o: [0, cage.from + 0.05, cage.out], u: [1, 0, 0], v: [0, 0, -1], w: [0, 1, 0] }, outline: [[-cage.wide / 2, -cage.deep / 2], [cage.wide / 2, -cage.deep / 2], [cage.wide / 2, cage.deep / 2], [-cage.wide / 2, cage.deep / 2]], thickness: 0.1 },
    ...corners.map(([x, z]) => strut("white", [x, cage.from, z], [x, cage.to, z], 0.08, 0.08)),
    ...[cage.to, middle].map((y): Piece => ({ kind: "lines", weight: "feature", paths: [[0, 1, 3, 2, 0].map((i): Vec3 => [corners[i][0], y, corners[i][1]])] })),
    ...A.legs.flatMap((az): Piece[] => {
      const p = ([out, y]: readonly number[]) => spot(az, out, 0, y);
      const [top, foot] = [p(A.leg.top), p(A.leg.foot)];
      const collar = [0, 1, 2].map((k) => top[k] + (foot[k] - top[k]) * A.leg.collar) as Vec3;
      return [
        strut("dark", p([R - 0.1, 7.4]), top, 0.6, 0.5),
        strut("dark", top, foot, A.leg.r * 2, A.leg.r * 2),
        ...[1, -1].map((side) => strut("dark", collar, spot(az + side * 30, R - 0.05, 0, 0.95), 0.24, 0.24)),
        tube("dark", A.pad.r, 0, A.pad.tall, { at: [foot[0], foot[2]], segs: 24 }),
      ];
    }),
  ];
};

export { STARSHIP_HLS_VARIANTS };
const REACH = A.leg.foot[0] * Math.SQRT1_2 + A.pad.r;
export const STARSHIP_HLS_BUILDS: readonly StackBuild[] = [
  one("starship-hls", "Starship HLS", HLS_HIGH, HLS_WIDE, [-REACH, 0, -REACH], [REACH, HLS_HIGH, A.door.out + 0.1], "This package's own shapes: NASA's height and Starship's width. The hull, the windows, the door, the lift, the band and the legs are measured on a picture that the maker made and NASA published. The width, the back and the fourth leg are estimates: the picture shows only the front and three legs.", lander),
];
