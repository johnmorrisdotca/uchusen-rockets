// The X-37B in plain shapes for the line looks, at the Air Force's length and wingspan. The painted look is this package's own model (scripts/detail/x37b.ts), which uses the same outlines.
import { X_37B_LONG, X_37B_VARIANTS, X_37B_WIDE } from "../data/x37b.ts";
import { one } from "./capsules.ts";
import { taper } from "./kit.ts";
import type { Piece, Plate, Vec3 } from "./pieces.ts";
import { angleAt, AHEAD, onSlice, type Slice, sliceAt, sliceBody, sliceOutlines, turned } from "./spaceplanes.ts";
import type { StackBuild } from "./stacks.ts";

/** The body, measured on the Air Force's photographs of the landings: a round back and a flat belly in front, and sides that lean in below a sharp shoulder at the tail. */
export const X_37B_BODY: readonly Slice[] = [
  [0, 0.003, 0.17, 0.165, 0.16, 2.2, 2],
  [0.012, 0.12, 0.25, 0.165, 0.065, 2.2, 2],
  [0.045, 0.23, 0.34, 0.17, -0.03, 2.3, 2],
  [0.14, 0.41, 0.46, 0.18, -0.12, 2.6, 2],
  [0.36, 0.57, 0.56, 0.2, -0.21, 3, 2],
  [0.62, 0.68, 0.66, 0.22, -0.34, 3.4, 2.05],
  [0.95, 0.78, 0.72, 0.25, -0.48, 3.8, 2.1],
  [1.27, 0.85, 0.76, 0.28, -0.57, 4.2, 2.15],
  [1.6, 0.9, 0.775, 0.3, -0.65, 4.6, 2.2],
  [1.93, 0.94, 0.78, 0.32, -0.71, 5, 2.2],
  [2.53, 0.98, 0.78, 0.34, -0.755, 5, 2.2],
  [4, 0.99, 0.77, 0.34, -0.77, 5, 2.2],
  [5.3, 0.99, 0.76, 0.28, -0.775, 5, 2.1, 0.04],
  [6.6, 0.985, 0.75, 0, -0.78, 5.5, 1.6, 0.2],
  [7.4, 0.98, 0.74, -0.1, -0.78, 6, 1.45, 0.3],
  [8.28, 0.98, 0.71, -0.12, -0.78, 6, 1.42, 0.32],
];
/** Where things stand on the X-37B, as metres back from the nose, across and towards the belly: the end of the body, how far up the dark tiles go, the wing's front edge and its back, the tail fin's outline, the flap, and the engine's bell, which stands on the right. */
export const X_37B_AT = {
  end: 8.28,
  dark: [[0.36, -0.21], [0.5, -0.1], [0.62, 0.02], [1.35, 0.02], [1.35, -0.05], [1.63, -0.05], [1.63, 0.11], [1.91, 0.23], [1.91, 0.52], [5.4, 0.52], [5.4, 0.305], [6.17, 0.3], [6.7, -0.19], [8.28, -0.21]] as readonly (readonly [number, number])[],
  lead: [[2.41, 0.93], [3.5, 1.1], [4.25, 1.42], [5.25, 2.16], [5.42, X_37B_WIDE / 2]] as readonly (readonly [number, number])[],
  trail: 5.85,
  wing: [0.58, 0.53],
  fin: { foot: [0.88, -0.24], tip: [1.84, -1.36], outline: [[7.2, 0], [8.1, 0.93], [8.24, 0.985], [8.38, 1], [8.8, 1], [8.1, 0]] },
  flap: { half: 0.53, end: 8.85, foot: 0.7, tip: 0.55 },
  bell: { x: -0.21, z: 0.05, r: 0.2 },
  strip: { from: 2.3, to: 5.48, low: 0.105, high: -0.06 },
  doors: { from: 2.53, to: 7.0, z: -0.52 },
} as const;

function x37b(): Piece[] {
  const y = (at: number) => X_37B_LONG - at;
  const { end, dark, lead, trail, wing, fin, flap, bell, strip, doors } = X_37B_AT;
  const ats = [0, 0.012, 0.045, 0.14, 0.36, 0.62, 0.95, 1.6, 2.53, 4, 5.3, 5.95, 6.6, 7.4, end];
  const on = (at: number, z: number, side: number): Vec3 => {
    const slice = sliceAt(X_37B_BODY, at);
    const [x, deep] = onSlice(slice, angleAt(slice, z));
    return [x * side, y(at), deep];
  };
  const across = (at: number, z: number): Vec3[] => Array.from({ length: 13 }, (_, i) => {
    const slice = sliceAt(X_37B_BODY, at);
    const from = angleAt(slice, z);
    const angle = from + ((180 - from) * (i < 7 ? i : 12 - i)) / 6;
    const [x, deep] = onSlice(slice, angle);
    return [i < 7 ? x : -x, y(at), deep];
  });
  const sides = [1, -1] as const;
  const plate = (side: number, outline: readonly (readonly [number, number])[], z: number): Plate => ({ kind: "plate", material: "black", frame: { ...AHEAD, o: [0, 0, z], u: [side, 0, 0], w: [0, 0, side] }, outline: outline.map(([at, x]): [number, number] => [x, y(at)]), thickness: 0.12 });
  const [out, up] = [fin.tip[0] - fin.foot[0], fin.tip[1] - fin.foot[1]];
  const span = Math.hypot(out, up);
  return [
    ...turned([
      sliceBody("white", X_37B_BODY, ats, [0, 40, 62, 90, 118, 140, 160, 180], y),
      ...sliceOutlines("white", X_37B_BODY, ats, y, -0.2),
      { kind: "lines", weight: "feature", paths: sides.flatMap((side) => [
        dark.map(([at, z]) => on(at, z, side)),
        [[strip.from, strip.low], [strip.to, strip.low], [strip.to, strip.high], [strip.from, strip.high], [strip.from, strip.low]].map(([at, z]) => on(at, z, side)),
        [[doors.from, doors.z], [4, doors.z], [5.3, doors.z], [doors.to, doors.z]].map(([at, z]) => on(at, z, side)),
      ]) },
      { kind: "lines", weight: "weld", paths: [across(doors.from, doors.z), across(doors.to, doors.z), [[0, y(doors.from), -0.755], [0, y(4), -0.77], [0, y(doors.to), -0.78]]] },
      ...sides.flatMap((side): Plate[] => [
        plate(side, [...lead.slice(0, 3), [trail, lead[2][1]], [trail, 0.9]], wing[0]),
        plate(side, [...lead.slice(2), [trail, lead[4][1]], [trail, lead[2][1]]], (wing[0] + wing[1]) / 2),
        { kind: "plate", material: "black", frame: { o: [side * fin.foot[0], 0, fin.foot[1]], u: [(side * out) / span, 0, up / span], v: [0, 1, 0], w: [(-side * up) / span, 0, out / span] }, outline: fin.outline.map(([at, share]): [number, number] => [share * span, y(at)]), thickness: 0.08 },
      ]),
      { kind: "plate", material: "black", frame: { ...AHEAD, o: [0, 0, (flap.foot + flap.tip) / 2 - 0.06] }, outline: [[-flap.half, y(end)], [flap.half, y(end)], [flap.half, y(flap.end)], [-flap.half, y(flap.end)]], thickness: 0.12 },
    ]),
    taper("engine-metal", bell.r, 0, 0.09, y(end), { at: [-bell.x, -bell.z], segs: 24 }),
  ];
}

export { X_37B_VARIANTS };
export const X_37B_BUILDS: readonly StackBuild[] = [
  one("x-37b", "X-37B", X_37B_LONG, X_37B_WIDE, [-X_37B_WIDE / 2, 0, -0.79], [X_37B_WIDE / 2, X_37B_LONG, 1.4], "This package's own shapes: the Air Force's length and wingspan. The outline of the body, the wings, the tail fins and the flap are measured against them on the Air Force's photographs of the landings of 2017 and 2019.", x37b),
];
