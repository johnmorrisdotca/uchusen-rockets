// Plain shapes that the robot landers share: places round the axis, balls and flat boards that face any way.
import { deg } from "../framing.ts";
import type { MaterialName } from "./materials.ts";
import type { Frame, Lathe, Plate, Vec3 } from "./pieces.ts";

/** A place given from the axis: metres out at an angle, metres to its side and metres up. */
export const spot = (az: number, out: number, side: number, y: number): Vec3 => {
  const [s, c] = [Math.sin(deg(az)), Math.cos(deg(az))];
  return [s * out + c * side, y, c * out - s * side];
};

/** A ball, or the part of it between two angles up from its foot (0 is its foot, 180 its top). */
export const ball = (material: MaterialName, [x, y, z]: Vec3, r: number, segs = 20, from = 0, to = 180, extra: Partial<Lathe> = {}): Lathe => ({
  kind: "lathe", material, at: [x, z], segs, body: true, outline: true,
  profile: Array.from({ length: 11 }, (_, i) => deg(from + ((to - from) * i) / 10)).map((a) => [Math.max(0.001, r * Math.sin(a)), y - r * Math.cos(a)] as const),
  ...extra,
});

/** A frame whose face looks along `facing`, its u level. */
export function facingFrame(o: Readonly<Vec3>, facing: Readonly<Vec3>): Frame {
  const long = Math.hypot(...facing);
  const w: Vec3 = [facing[0] / long, facing[1] / long, facing[2] / long];
  const l = Math.hypot(w[0], w[2]);
  const u: Vec3 = l < 1e-6 ? [1, 0, 0] : [w[2] / l, 0, -w[0] / l];
  return { o: [...o], u, v: [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]], w };
}

export interface Board {
  /** Its middle, the way it faces, its breadth and its height. */
  at: Vec3;
  facing: Vec3;
  wide: number;
  tall: number;
}

/** A flat board with a face of another material and level lines across it. */
export function board(material: MaterialName, top: MaterialName, { at, facing, wide, tall }: Board, thickness: number, lines = 0): Plate {
  const [a, b] = [wide / 2, tall / 2];
  const rows = Array.from({ length: lines }, (_, i) => -b + (tall * (i + 1)) / (lines + 1));
  return { kind: "plate", material, top, frame: facingFrame(at, facing), outline: [[-a, -b], [a, -b], [a, b], [-a, b]], thickness, ribs: rows.map((y) => [[-a, y], [a, y]] as const) };
}

/** An eight-sided outline: a square with its corners cut, going round against the clock. */
export const cutSquare = (half: number, cut: number): [number, number][] => [[half, half - cut], [half - cut, half], [cut - half, half], [-half, half - cut], [-half, cut - half], [cut - half, -half], [half - cut, -half], [half, cut - half]];

/** A box with leaning sides: a plate for each side between its lower and its upper corners, and one for its top. */
export function leaning(material: MaterialName, top: MaterialName, low: readonly Vec3[], high: readonly Vec3[]): Plate[] {
  const less = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a: Vec3): Vec3 => [a[0] / Math.hypot(...a), a[1] / Math.hypot(...a), a[2] / Math.hypot(...a)];
  const sides = low.map((a, i): Plate => {
    const [b, c, d] = [low[(i + 1) % low.length], high[(i + 1) % low.length], high[i]];
    const u = unit(less(b, a));
    const w = unit(cross(u, less(d, a)));
    const v = cross(w, u);
    return { kind: "plate", material, frame: { o: [...a], u, v, w }, outline: [a, b, c, d].map((p) => [dot(less(p, a), u), dot(less(p, a), v)] as const), thickness: 0.01 };
  });
  return [...sides, { kind: "plate", material, top, frame: { o: [0, high[0][1], 0], u: [1, 0, 0], v: [0, 0, -1], w: [0, 1, 0] }, outline: high.map(([x, , z]) => [x, -z] as const), thickness: 0.01 }];
}
