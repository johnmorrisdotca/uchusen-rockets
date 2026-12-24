// Chang'e 5's lander and ascender in plain shapes for the line looks. The painted look is this package's own models (scripts/detail/change5.ts), which stand on the same places. The front, with the arm and the ascender's three rods, looks along +Z, and the solar wings lie along X.
import { CHANGE_5_CLEAR, CHANGE_5_SPAN, CHANGE_5_VARIANTS } from "../data/change5.ts";
import { blank } from "../data/types.ts";
import { deg } from "../framing.ts";
import { taper, tube } from "./kit.ts";
import { ball, cutSquare, spot } from "./landerkit.ts";
import { type Piece, type Plate, strut, type Vec3 } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

/** Where things stand on the lander. */
export const LANDER_AT = {
  body: { half: 1.25, cut: 0.4, from: CHANGE_5_CLEAR, to: 2.03 },
  legs: [0, 90, 180, 270],
  knee: { out: 1.25, y: 1.42 },
  pad: { out: CHANGE_5_SPAN / 2 - 0.21, r: 0.21, tall: 0.09 },
  /** Where the two side struts of a leg meet it: how far down the leg. */
  meet: 0.62,
  root: { out: 1.2, side: 0.82, y: 0.87 },
  bell: { r: 0.3, from: 0.42, neck: 0.17 },
  tanks: [[1.16, 1.24, 0.95, 2.05], [0.88, -1.46, 1.0, 2.2]],
  drill: { x: 0.4, z: -1.44, r: 0.18, from: 1.2, to: 3.55 },
  wing: { from: 1.32, long: 1.98, z: -0.12, wide: 0.84, y: 1.9, tilt: 6 },
  arm: [[-0.92, 2.03, 0.95], [-0.92, 2.2, 0.95], [-1.62, 3.42, 1.3], [-2.3, 2.5, 1.72], [-2.34, 1.92, 1.75]] as Vec3[],
};
/** Where things stand on the ascender, metres above the lander's deck. */
export const ASCENDER_AT = {
  body: { half: 0.775, cut: 0.3, from: 0.33, to: 1.07 },
  tank: { r: 0.27, at: 0.42, y: 0.33 },
  bell: { r: 0.21, from: 0.05, neck: 0.12 },
  wing: { from: 0.86, panels: [0.92, 0.92, 0.5], tall: 0.7, y: 0.7, z: -0.1 },
  rods: [[-0.2, 0.83], [0.16, 0.92], [0.2, 0.57]],
  rod: 0.98,
};

const L = LANDER_AT;
const A = ASCENDER_AT;
const block = (half: number, cut: number, from: number, to: number, material: Plate["material"], top: Plate["material"] = material): Plate => ({ kind: "plate", material, top, frame: { o: [0, (from + to) / 2, 0], u: [1, 0, 0], v: [0, 0, -1], w: [0, 1, 0] }, outline: cutSquare(half, cut), thickness: to - from });
const panel = (o: Vec3, u: Vec3, v: Vec3, w: Vec3, wide: number, tall: number, folds: readonly number[]): Plate => ({ kind: "plate", material: "steel", top: "solar", frame: { o, u, v, w }, outline: [[0, -tall / 2], [wide, -tall / 2], [wide, tall / 2], [0, tall / 2]], thickness: 0.03, ribs: folds.map((x) => [[x, -tall / 2], [x, tall / 2]] as const) });

const lander = (): Piece[] => [
  block(L.body.half, L.body.cut, L.body.from, L.body.to, "gold-foil", "foil"),
  tube("engine-metal", 0.62, 0.74, L.body.from, { segs: 28 }),
  taper("engine-metal", L.bell.r, L.bell.from, L.bell.neck, 0.76, { segs: 24 }),
  ...L.legs.flatMap((az): Piece[] => {
    const [knee, foot] = [spot(az, L.knee.out, 0, L.knee.y), spot(az, L.pad.out, 0, L.pad.tall)];
    const meet = [0, 1, 2].map((k) => knee[k] + (foot[k] - knee[k]) * L.meet) as Vec3;
    return [strut("gold-foil", knee, foot, 0.11, 0.11), ...[1, -1].map((side) => strut("gold-foil", spot(az, L.root.out, side * L.root.side, L.root.y), meet, 0.07, 0.07)), tube("steel", L.pad.r, 0, L.pad.tall, { at: [foot[0], foot[2]], segs: 24 })];
  }),
  ...L.tanks.map(([x, z, from, to]) => tube("gold-foil", 0.21, from, to, { at: [x, z], segs: 20 })),
  tube("gold-foil", L.drill.r, L.drill.from, L.drill.to, { at: [L.drill.x, L.drill.z], segs: 20 }),
  ...[1, -1].map((side) => {
    const [c, s] = [Math.cos(deg(L.wing.tilt)), Math.sin(deg(L.wing.tilt))];
    return panel([side * L.wing.from, L.wing.y, L.wing.z], [side, 0, 0], [0, s, -side * c], [0, c, side * s], L.wing.long, L.wing.wide, [L.wing.long / 2]);
  }),
  ...L.arm.slice(1).map((p, i) => strut("white", L.arm[i], p, 0.07, 0.07)),
];
const ascender = (): Piece[] => [
  block(A.body.half, A.body.cut, A.body.from, A.body.to, "gold-foil", "white"),
  ...[1, -1].flatMap((x) => [1, -1].map((z) => ball("steel", [x * A.tank.at, A.tank.y, z * A.tank.at], A.tank.r, 20, 0, 90))),
  taper("engine-metal", A.bell.r, A.bell.from, A.bell.neck, A.body.from, { segs: 20 }),
  ...[0, 90, 180, 270].flatMap((az) => [1, -1].map((side) => strut("white", spot(az, 0.72, side * 0.5, 0), spot(az, 0.6, side * 0.06, A.body.from), 0.05, 0.05))),
  ...[1, -1].map((side) => {
    const long = A.wing.panels.reduce((sum, p) => sum + p, 0);
    return panel([side * A.wing.from, A.wing.y, A.wing.z], [side, 0, 0], [0, 1, 0], [0, 0, side], long, A.wing.tall, [A.wing.panels[2], A.wing.panels[2] + A.wing.panels[1]]);
  }),
  ...A.rods.map(([x, y]) => strut("white", [x, y, A.body.half], [x, y, A.body.half + A.rod], 0.07, 0.07)),
  tube("white", 0.09, A.body.to, 1.32, { at: [-0.1, -0.1], segs: 14 }),
];

export { CHANGE_5_VARIANTS };
export const CHANGE_5_BUILDS: readonly StackBuild[] = [
  {
    rocket: "change-5",
    variant: "change-5",
    drawnFrom: "This package's own shapes: the span of the legs and the body's height above the ground that eoPortal gives for Chang'e 3, the same lander in structure. All the rest is measured against them on photographs of two full-size models in museums. No licensed model is used, and no name, mark or flag is drawn.",
    parts: [
      { slot: "descent", kind: "spacecraft", name: "Lander, Chang'e 5", height: L.drill.to, diameter: CHANGE_5_SPAN, fitWidth: 6.7, painted: { file: "change-5-lander.glb", credit: null }, pieces: lander },
      { slot: "ascent", kind: "spacecraft", name: "Ascender, Chang'e 5", height: 1.32, diameter: A.body.half * 2, sourcedDiameter: blank("No page that was read gives its width."), fitWidth: 6.7, place: { x: 0, z: 0, y: L.body.to }, painted: { file: "change-5-ascender.glb", credit: null }, pieces: ascender },
    ],
  },
];
