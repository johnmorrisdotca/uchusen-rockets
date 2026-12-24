// Buran in plain shapes for the line looks, at its sourced length and wingspan, and Energia with Buran on its back. It stands as the Shuttle's orbiter does: nose up, belly towards +z, tail fin towards -z. The painted look is this package's own model (scripts/detail/buran.ts), which uses the same outlines.
import { BURAN_LONG, BURAN_SPAN, BURAN_VARIANTS, BURAN_WIDE, ENERGIA_BURAN } from "../data/buran.ts";
import { taper } from "./kit.ts";
import type { Piece, Plate, Vec3 } from "./pieces.ts";
import { AHEAD, angleAcross, angleAt, onSlice, type Slice, sliceAt, sliceBody, sliceOutlines } from "./spaceplanes.ts";
import type { StackBuild, StackPart } from "./stacks.ts";

/** The body, measured on photographs of the roll-out, the pad and the landing: a blunt nose that droops, a windscreen, a round back and a flat belly that turns up at the tail. */
export const BURAN_BODY: readonly Slice[] = [
  [0, 0.01, 1.21, 1.2, 1.19, 2, 2],
  [0.04, 0.3, 1.52, 1.21, 0.96, 2.2, 2],
  [0.16, 0.58, 1.8, 1.24, 0.75, 2.4, 2],
  [0.45, 0.84, 2.08, 1.34, 0.52, 2.6, 2],
  [1.1, 1.14, 2.35, 1.5, 0.24, 2.8, 2],
  [2, 1.48, 2.57, 1.58, -0.18, 3, 2],
  [3, 1.77, 2.7, 1.58, -0.6, 3.4, 2],
  [4.2, 2.03, 2.8, 1.5, -1.12, 3.8, 2],
  [5.1, 2.2, 2.85, 1.38, -1.58, 4, 2],
  [5.8, 2.33, 2.89, 1.22, -2.12, 4.2, 2],
  [6.4, 2.45, 2.92, 1.05, -2.5, 4.4, 2],
  [7.1, 2.58, 2.95, 0.8, -2.7, 4.7, 2],
  [8.5, 2.74, 3.01, 0.35, -2.76, 5, 2],
  [10.5, 2.75, 3.08, 0.05, -2.76, 5, 2],
  [18, 2.75, 3.35, 0, -2.76, 5, 2],
  [24.8, 2.75, 3.45, 0, -2.76, 5, 2],
  [27.5, 2.75, 3.22, 0, -2.75, 5, 2],
  [30.6, 2.72, 2.55, 0, -2.6, 5, 2],
];
/** Where things stand on Buran, as metres back from the nose, across and towards the belly: the end of the body, how far up the dark tiles go, the bay's doors and their hinges, the wing's front edge from the body to the tip, its hinge and back edge, the tail fin's front and back edges from the foot to the tip, the engines, the pods and the flap. */
export const BURAN_AT = {
  end: 30.6,
  dark: [[0.85, -9], [0.95, 0.31], [1.2, 0.46], [1.6, 0.72], [2.6, 0.64], [4.2, 0.42], [5.6, 0.18], [6.75, 0.03], [6.75, 1.79], [8, 1.86], [8, 2.12], [16, 2.18], [25, 2.23], [30.6, 2.1]] as readonly (readonly [number, number])[],
  doors: { joints: [8.3, 12.9, 17.5, 22.1, 26.85], z: -0.57 },
  lead: [[7.4, 2], [8.4, 2.75], [11.15, 3.3], [14.15, 3.9], [17.4, 4.55], [18.55, 5.64], [20.4, 7.4], [22.4, 9.3], [24.3, 11.1], [24.9, 11.62], [25.55, BURAN_WIDE / 2]] as readonly (readonly [number, number])[],
  hinge: 26.1,
  trail: [[2.5, 29.55], [BURAN_WIDE / 2, 27.97]] as readonly (readonly [number, number])[],
  wing: [2.7, 2.1],
  fin: { lead: [[27.3, -2.3], [27.3, -4], [34.05, -10.68], [34.35, -10.7]], trail: [[30.4, -2.3], [30.6, -2.7], [33.1, -3.9], [33.4, -4.24], [36.3, -10.5], [BURAN_LONG, -10.7]] } as { readonly lead: readonly (readonly [number, number])[]; readonly trail: readonly (readonly [number, number])[] },
  engines: { x: 1.3, z: 0.6, r: 0.62, end: 33.1 },
  pod: { from: 27.2, out: 32.4, end: 33.15, section: [[1.6, -1.7], [2.35, -1.78], [2.8, -1.05], [2.74, -0.24], [1.75, -0.24]] },
  flap: { half: 2.6, end: 33.5, foot: 2.5, tip: 1.62 },
} as const;
/** Where Buran's own origin stands on Energia, measured on the same photographs. */
export const BURAN_ON_ENERGIA = { x: 0, z: -8.05, y: 0.3 } as const;

const y = (at: number) => BURAN_LONG - at;
const on = (at: number, z: number, side: number): Vec3 => {
  const slice = sliceAt(BURAN_BODY, at);
  const [x, deep] = onSlice(slice, angleAt(slice, z));
  return [x * side, y(at), deep];
};
/** The four corners of each pane, as metres back from the nose and across. */
export const BURAN_PANES = [
  [[5.2, 0.1], [5.31, 0.86], [5.83, 0.74], [5.76, 0.1]],
  [[5.34, 0.96], [5.58, 1.4], [6.14, 1.16], [5.88, 0.84]],
  [[5.63, 1.46], [6.42, 1.82], [6.55, 1.38], [6.2, 1.25]],
  [[7.75, 0.14], [7.75, 0.74], [8.3, 0.74], [8.3, 0.14]],
] as const;

function buran(): Piece[] {
  const { end, dark, doors, lead, trail, wing, fin, engines, pod, flap } = BURAN_AT;
  const sides = [1, -1] as const;
  const ats = [0, 0.04, 0.16, 0.45, 1.1, 2, 3, 4.2, 5.1, 5.8, 6.4, 7.1, 8.5, 13, 18, 24.8, 27.5, end];
  const across = (at: number): Vec3[] => Array.from({ length: 15 }, (_, i) => {
    const slice = sliceAt(BURAN_BODY, at);
    const from = angleAt(slice, doors.z);
    const [x, z] = onSlice(slice, from + ((180 - from) * (i < 8 ? i : 14 - i)) / 7);
    return [i < 8 ? x : -x, y(at), z];
  });
  const pane = (corners: (typeof BURAN_PANES)[number], side: number): Vec3[] => [...corners, corners[0]].map(([at, x]) => {
    const slice = sliceAt(BURAN_BODY, at);
    const [w, z] = onSlice(slice, angleAcross(slice, x));
    return [w * side, y(at), z];
  });
  const plate = (side: number, outline: readonly (readonly [number, number])[], z: number, thickness: number): Plate => ({ kind: "plate", material: "white", top: "black", frame: { ...AHEAD, o: [0, 0, z], u: [side, 0, 0], w: [0, 0, side] }, outline: outline.map(([at, x]): [number, number] => [x, y(at)]), thickness });
  const [kink, tip] = [lead[4], trail[1]];
  // the outline from the front leans, so that its top meets the nose, which stands towards the belly
  const [profile, plan] = sliceOutlines("white", BURAN_BODY, ats, y, 0);
  return [
    sliceBody("white", BURAN_BODY, ats, [0, 40, 62, 90, 112, 135, 158, 180], y),
    profile,
    { ...plan, frame: { ...AHEAD, o: [0, 0, -0.11], v: [0, 1, 0.036] } },
    { kind: "lines", weight: "feature", paths: sides.flatMap((side) => [
      dark.slice(1).map(([at, z]) => on(at, z, side)),
      [8.3, 13, 18, 22, doors.joints[4]].map((at) => on(at, doors.z, side)),
      ...BURAN_PANES.map((corners) => pane(corners, side)),
    ]) },
    { kind: "lines", weight: "weld", paths: [...doors.joints.map(across), [[0, y(8.3), -2.76], [0, y(18), -2.77], [0, y(doors.joints[4]), -2.76]]] },
    ...sides.flatMap((side): Piece[] => [
      plate(side, [[8.4, 2], lead[1], lead[2], lead[3], kink, [trail[0][1], kink[1]], [29.55, 2]], wing[0], 0.7),
      plate(side, [...lead.slice(4), [tip[1], tip[0]], [29.2, kink[1]]], (wing[0] + wing[1]) / 2, 0.5),
      { kind: "plate", material: "white", frame: { ...AHEAD, o: [0, 0, -1], u: [side, 0, 0], w: [0, 0, side] }, outline: [[1.6, y(pod.end)], [2.8, y(pod.out)], [2.8, y(28.4)], [2.2, y(pod.from)], [1.6, y(pod.from)]], thickness: 1.4 },
      taper("engine-metal", engines.r, y(engines.end), engines.r * 0.9, y(end), { at: [side * engines.x, engines.z], segs: 24 }),
    ]),
    { kind: "plate", material: "white", frame: { o: [0, 0, 0], u: [0, 0, -1], v: [0, 1, 0], w: [1, 0, 0] }, outline: [...fin.lead, ...[...fin.trail].reverse()].map(([at, z]): [number, number] => [-z, y(at)]), thickness: 0.4 },
    { kind: "lines", weight: "feature", paths: sides.map((side) => [[33.3, -4.6], [31.5, -4.6], [31.1, -5.1], [34.45, -9.9], [36, -9.9]].map(([at, z]): Vec3 => [side * 0.21, y(at), z])) },
    { kind: "plate", material: "black", frame: { ...AHEAD, o: [0, 0, (flap.foot + flap.tip) / 2 - 0.2] }, outline: [[-flap.half, y(end)], [flap.half, y(end)], [flap.half, y(flap.end)], [-flap.half, y(flap.end)]], thickness: 0.4 },
  ];
}

const OWN = "This package's own shapes: the length, the wingspan and the body's length and width that two pages give alike. The outlines are measured against them on photographs of the roll-out, the launch pad and the landing.";
const orbiter: StackPart = { slot: "orbiter", kind: "orbiter", name: "Buran", height: BURAN_LONG, diameter: BURAN_WIDE, sourcedDiameter: BURAN_SPAN, painted: { file: "buran-orbiter.glb", credit: null }, pieces: buran };
export const BURAN_BUILD_VARIANTS = [...BURAN_VARIANTS, ENERGIA_BURAN];
export const BURAN_BUILDS: readonly StackBuild[] = [
  { rocket: "buran", variant: "buran", drawnFrom: `${OWN} No licensed model is used, and no name or mark is drawn.`, parts: [orbiter] },
  { rocket: "energia", variant: "buran", drawnFrom: `${OWN} Where it stands on Energia is measured on the same photographs. No licensed model is used, and no name or mark is drawn.`, parts: [{ ...orbiter, place: BURAN_ON_ENERGIA }] },
];
