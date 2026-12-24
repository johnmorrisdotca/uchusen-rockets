// Dream Chaser in plain shapes for the line looks, and the rounded slices a spaceplane's body is made of. The painted look is this package's own model (scripts/detail/spaceplanes.ts), which uses the same slices.
import { DREAM_CHASER_HIGH, DREAM_CHASER_VARIANTS, DREAM_CHASER_WIDE, SHOOTING_STAR_LONG } from "../data/dreamchaser.ts";
import type { Variant } from "../data/types.ts";
import { deg } from "../framing.ts";
import { hull, one } from "./capsules.ts";
import { floor } from "./kit.ts";
import type { MaterialName } from "./materials.ts";
import type { Frame, Piece, Plate, Vec3 } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

/**
 * A slice across a spaceplane's body: metres back from the nose, half its breadth, then the belly, the widest line and the back as distances towards the belly's side, and how square its lower and upper corners are
 * (2 is an ellipse, more is squarer). `lean` is how much narrower the belly is than the widest line, as a share of it.
 */
export type Slice = readonly [at: number, half: number, belly: number, side: number, back: number, low: number, high: number, lean?: number];

/** A slice between two in a table, eased so the skin stays smooth. */
export function sliceAt(table: readonly Slice[], at: number): Slice {
  const next = table.findIndex((s) => s[0] > at);
  const i = next < 0 ? table.length - 2 : Math.max(0, next - 1);
  const [p, a, b, q] = [table[Math.max(0, i - 1)], table[i], table[i + 1], table[Math.min(table.length - 1, i + 2)]];
  const t = Math.min(1, Math.max(0, (at - a[0]) / (b[0] - a[0])));
  const [t2, t3] = [t * t, t * t * t];
  const wide = b[0] - a[0];
  const value = (k: number) => {
    const v = (m: Slice) => m[k] ?? 0;
    const slope = (l: Slice, m: Slice, r: Slice) => (l === m || m === r ? (v(r) - v(l)) / (r[0] - l[0]) : (v(m) - v(l)) * (v(r) - v(m)) <= 0 ? 0 : (v(r) - v(l)) / (r[0] - l[0]));
    return (2 * t3 - 3 * t2 + 1) * v(a) + (t3 - 2 * t2 + t) * wide * slope(p, a, b) + (3 * t2 - 2 * t3) * v(b) + (t3 - t2) * wide * slope(a, b, q);
  };
  return [at, value(1), value(2), value(3), value(4), value(5), value(6), value(7)];
}

/** A point on a slice, [across, towards the belly], at an angle from the belly's middle (0) round the side (90) to the back's middle (180). */
export function onSlice([, half, belly, side, back, low, high, lean = 0]: Slice, angle: number): readonly [number, number] {
  const n = 2 / (angle <= 90 ? low : high);
  const share = Math.abs(Math.cos(deg(angle))) ** n;
  return [half * Math.abs(Math.sin(deg(angle))) ** n * (angle <= 90 ? 1 - lean * share : 1), side + (angle <= 90 ? belly - side : back - side) * share];
}
/** The angle on the back where the skin is `x` across. */
export const angleAcross = ([, half, , , , , high]: Slice, x: number): number => 180 - Math.asin(Math.min(1, Math.max(0, x / half)) ** (high / 2)) / deg(1);
/** The angle on the belly where the skin is `x` across. */
export const angleUnder = ([, half, , , , low]: Slice, x: number): number => Math.asin(Math.min(1, Math.max(0, x / half)) ** (low / 2)) / deg(1);
/** The angle on the back where the skin is at `z`. */
export const angleUp = ([, , , side, back, , high]: Slice, z: number): number => 90 + (90 - Math.acos(Math.min(1, Math.max(0, (side - z) / (side - back))) ** (high / 2)) / deg(1));

/** The angle where the skin is at `z`, on the belly's side of the widest line or on the back. */
export const angleAt = (slice: Slice, z: number): number => (z < slice[3] ? angleUp(slice, z) : Math.acos(Math.min(1, (z - slice[3]) / (slice[2] - slice[3])) ** (slice[5] / 2)) / deg(1));

/** The spaceplane's body, measured on NASA's photographs against its sourced length. */
export const DREAM_CHASER_BODY: readonly Slice[] = [
  [0, 0.04, 0.02, 0, -0.03, 2.2, 2],
  [0.05, 0.36, 0.13, 0.01, -0.15, 2.4, 2],
  [0.2, 0.68, 0.22, 0.02, -0.3, 2.6, 2],
  [0.5, 0.83, 0.37, 0.05, -0.5, 2.9, 2.1],
  [0.8, 0.9, 0.46, 0.08, -0.61, 3, 2.1],
  [1.25, 1.01, 0.56, 0.12, -0.75, 3.2, 2.1],
  [1.8, 1.12, 0.63, 0.16, -1.04, 3.4, 2.05],
  [2.3, 1.2, 0.67, 0.18, -1.17, 3.6, 2.05],
  [3.2, 1.41, 0.7, 0.2, -1.2, 3.8, 2.1],
  [4.2, 1.66, 0.72, 0.18, -1.1, 4, 2.3],
  [5.3, 1.88, 0.71, 0.12, -0.98, 4.4, 2.7],
  [6.6, 2.04, 0.6, 0.02, -0.95, 4.8, 3.2],
  [7.6, 2.15, 0.47, -0.08, -0.95, 5, 3.6],
  [8.9, 2.285, 0.15, -0.2, -0.95, 5, 4],
];
/** Where things stand on Dream Chaser: the end of the body, half the breadth of the dark tiles on its back, and the folded wing's four corners as [back from the nose, across, towards the belly]. */
export const DREAM_CHASER_AT = {
  end: 8.9,
  stripe: [[0.6, 0.001], [0.62, 0.22], [0.72, 0.44], [0.9, 0.62], [1.2, 0.82], [1.6, 0.98], [2.1, 1.03], [2.6, 0.99], [3, 0.92], [3.4, 0.86], [8.9, 0.85]] as readonly (readonly [number, number])[],
  wing: { rootFront: [5.45, 2.12, -0.72], rootBack: [8, 2.2, -0.74], tipBack: [9.3, 0.16, -1.64], tipFront: [8.4, 0.2, -1.66] } as const,
  fin: [[6.4, 0.96], [8.35, 1.66], [9.22, 1.76], [8.9, 0.9]] as const,
} as const;
/** Shooting Star's outside, [radius, y], measured on the same photographs. */
export const SHOOTING_STAR: readonly (readonly [number, number])[] = [[1.86, 0], [1.86, 0.16], [1.78, 0.22], [1.74, 0.9], [1.05, 3.86], [0.96, 3.98], [0.95, SHOOTING_STAR_LONG]];

/** A body of slices as loose triangles for the line looks. `y` turns metres back from the nose into a height. */
export function sliceBody(material: MaterialName, table: readonly Slice[], ats: readonly number[], angles: readonly number[], y: (at: number) => number): Plate {
  const rows = ats.map((at): Vec3[] => {
    const slice = sliceAt(table, at);
    const half = angles.map((a): Vec3 => [onSlice(slice, a)[0], y(at), onSlice(slice, a)[1]]);
    return [...half, ...half.slice(1, -1).reverse().map(([x, up, z]): Vec3 => [-x, up, z])];
  });
  const facets: [Vec3, Vec3, Vec3][] = [];
  for (let j = 0; j + 1 < rows.length; j++)
    for (let i = 0; i < rows[j].length; i++) {
      const k = (i + 1) % rows[j].length;
      facets.push([rows[j][i], rows[j + 1][k], rows[j][k]], [rows[j][i], rows[j + 1][i], rows[j + 1][k]]);
    }
  const last = rows[rows.length - 1];
  for (let i = 1; i + 1 < last.length; i++) facets.push([last[0], last[i], last[i + 1]]);
  const [wide, low, high] = [Math.max(...table.map((s) => s[1])), y(ats[ats.length - 1]), y(ats[0])];
  return { kind: "plate", material, only: "mesh", plain: true, frame: { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, outline: [[-wide, low], [wide, low], [wide, high], [-wide, high]], thickness: 1, facets };
}

export const AHEAD: Frame = { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] };
const ACROSS: Frame = { o: [0, 0, 0], u: [0, 0, 1], v: [0, 1, 0], w: [-1, 0, 0] };
/** The two flat outlines a drawing uses for a body of slices: from the side, then from the front, which stands `at` metres towards the belly so that it covers the first from the back. */
export function sliceOutlines(material: MaterialName, table: readonly Slice[], ats: readonly number[], y: (at: number) => number, at: number): [Plate, Plate] {
  const slices = ats.map((back) => sliceAt(table, back));
  const plate = (frame: Frame, outline: [number, number][]): Plate => ({ kind: "plate", material, only: "drawing", frame, outline, thickness: 0.02 });
  return [
    plate(ACROSS, [...slices.map((s): [number, number] => [s[2], y(s[0])]), ...[...slices].reverse().map((s): [number, number] => [s[4], y(s[0])])]),
    plate({ ...AHEAD, o: [0, 0, at] }, [...slices.map((s): [number, number] => [s[1], y(s[0])]), ...[...slices].reverse().map((s): [number, number] => [-s[1], y(s[0])])]),
  ];
}

const about = ([x, y, z]: Vec3): Vec3 => [-x, y, -z];
/** Shapes turned half round, so a spaceplane that stands alone shows its back first and not its dark belly. */
export const turned = (pieces: readonly Piece[]): Piece[] =>
  pieces.map((piece) => {
    if (piece.kind === "plate") return { ...piece, frame: { o: about(piece.frame.o), u: about(piece.frame.u), v: about(piece.frame.v), w: about(piece.frame.w) } };
    return piece.kind === "lines" ? { ...piece, paths: piece.paths.map((path) => path.map(about)) } : piece;
  });

function dreamChaser(): Piece[] {
  const y = (at: number) => DREAM_CHASER_HIGH - at;
  const { end, stripe, wing, fin } = DREAM_CHASER_AT;
  const ats = [0, 0.05, 0.2, 0.5, 1.25, 2, 2.8, 3.8, 5, 6.2, 7.6, end];
  const on = (at: number, angle: number, side = 1): Vec3 => {
    const [x, z] = onSlice(sliceAt(DREAM_CHASER_BODY, at), angle);
    return [x * side, y(at), z];
  };
  const edge = [...stripe.slice(1, -1), [4.4, 0.86], [5.6, 0.86], [6.8, 0.86], [7.9, 0.85], stripe[stripe.length - 1]].map(([at, half]) => [at, angleAcross(sliceAt(DREAM_CHASER_BODY, at), half)] as const);
  const chine = ats.slice(2).map((at) => [at, angleUp(sliceAt(DREAM_CHASER_BODY, at), at < 1 ? 0 : -0.06)] as const);
  const corner = ([at, x, z]: readonly [number, number, number], side: number): Vec3 => [x * side, y(at), z];
  const wings = [1, -1].map((side): Plate => {
    const [a, b, c, d] = [wing.rootFront, wing.rootBack, wing.tipBack, wing.tipFront].map((p) => corner(p, side));
    const u: Vec3 = [side * Math.cos(deg(155)), 0, -Math.sin(deg(155))];
    const w: Vec3 = [side * u[2], 0, -side * u[0]];
    const flat = (p: Vec3): [number, number] => [(p[0] - a[0]) * u[0] + (p[2] - a[2]) * u[2], p[1] - a[1]];
    return { kind: "plate", material: "black", frame: { o: a, u, v: [0, 1, 0], w }, outline: [a, b, c, d].map(flat), thickness: 0.16 };
  });
  return turned([
    hull("white", SHOOTING_STAR, [0.9, 3.86]),
    floor(1.86, 0),
    ...[1, -1].map((side): Plate => {
      const tilt = Math.hypot(1.74 - 1.05, 3.86 - 0.9);
      const v: Vec3 = [(-side * 0.69) / tilt, 2.96 / tilt, 0];
      return { kind: "plate", material: "solar", frame: { o: [side * 1.98, 0.55, 0], u: [0, 0, side], v, w: [side * v[1], -side * v[0], 0] }, outline: [[-0.62, 0], [0.62, 0], [0.62, 2.1], [0.36, 2.6], [-0.36, 2.6], [-0.62, 2.1]], thickness: 0.16 };
    }),
    sliceBody("white", DREAM_CHASER_BODY, ats, [0, 40, 62, 90, 122, 145, 163, 180], y),
    ...sliceOutlines("white", DREAM_CHASER_BODY, ats, y, -0.35),
    { kind: "lines", weight: "feature", paths: [1, -1].flatMap((side) => [edge.map(([at, a]) => on(at, a, side)), chine.map(([at, a]) => on(at, a, side))]) },
    { kind: "lines", weight: "weld", paths: [2.6, 5.3, 7.6].map((at) => [...Array.from({ length: 11 }, (_, i) => on(at, i * 18)), ...Array.from({ length: 11 }, (_, i) => on(at, 180 - i * 18, -1))]) },
    ...wings,
    { kind: "plate", material: "black", frame: { o: [0, 0, 0], u: [0, 0, -1], v: [0, 1, 0], w: [1, 0, 0] }, outline: fin.map(([at, out]) => [out, y(at)] as const), thickness: 0.18 },
    ...[1, -1].map((side): Plate => ({ kind: "plate", material: "black", frame: { o: [side * 1.22, SHOOTING_STAR_LONG, 0.2], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, outline: [[-0.66, 0], [0.66, 0], [0.66, 1.15], [-0.66, 1.15]], thickness: 0.12 })),
  ]);
}

export const SPACEPLANE_VARIANTS: readonly Variant[] = [...DREAM_CHASER_VARIANTS];
export const SPACEPLANE_BUILDS: readonly StackBuild[] = [
  one("dream-chaser", "Dream Chaser", DREAM_CHASER_HIGH, DREAM_CHASER_WIDE, [-DREAM_CHASER_WIDE / 2, 0, -1.88], [DREAM_CHASER_WIDE / 2, DREAM_CHASER_HIGH, 1.86], "This package's own shapes: NASA's two lengths and width. The outline of the body, the folded wings and the cargo module's cone are measured against those lengths on NASA's photographs.", dreamChaser),
];
