// HTV, HTV-X, ATV and Cygnus in plain shapes for the line looks, at the sourced sizes. The painted looks are this package's own models (scripts/detail/cargo.ts), which stand at the same places.
import { ATV_LONG, ATV_OUT, ATV_SPAN, ATV_VARIANTS, ATV_WIDE } from "../data/atv.ts";
import { CYGNUS_LONG, CYGNUS_VARIANTS, CYGNUS_WIDE } from "../data/cygnus.ts";
import { HTV_LONG, HTV_VARIANTS, HTV_WIDE } from "../data/htv.ts";
import { HTV_X_LONG, HTV_X_SPAN, HTV_X_VARIANTS, HTV_X_WIDE } from "../data/htvx.ts";
import type { Variant } from "../data/types.ts";
import { deg } from "../framing.ts";
import { hull, one } from "./capsules.ts";
import { floor, taper, tube } from "./kit.ts";
import { type Frame, type Piece, strut, type Vec3 } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const out = (az: number): Vec3 => [Math.sin(deg(az)), 0, Math.cos(deg(az))];
/** A flat solar wing that starts `from` metres out along `u`, its breadth along `v`, in panels end to end. */
function wing(o: Vec3, u: Vec3, v: Vec3, from: number, long: number, chord: number, panels: number): Piece {
  const w: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const at: Vec3 = [o[0] + u[0] * from, o[1] + u[1] * from, o[2] + u[2] * from];
  const ribs = Array.from({ length: panels - 1 }, (_, i) => [[((i + 1) * long) / panels, -chord / 2], [((i + 1) * long) / panels, chord / 2]] as const);
  return { kind: "plate", material: "solar", frame: { o: at, u, v, w }, outline: [[0, -chord / 2], [long, -chord / 2], [long, chord / 2], [0, chord / 2]], thickness: 0.05, ribs };
}

/** HTV's modules from the foot up, JAXA's lengths: the thrusters' ends, the propulsion module's foot, and where the next three begin; the shoulder and the collar are judged from photographs. */
export const HTV_AT = { foot: 0.64, avionics: 1.91, bay: 3.16, cabin: 6.66, shoulder: 9.1, collar: 9.44, low: 3.5, high: 5.95, half: 41 } as const;

function htv(): Piece[] {
  const R = HTV_WIDE / 2;
  const { foot, avionics, bay, cabin, shoulder, collar } = HTV_AT;
  return [
    ...[0, 90, 180, 270].map((az): Piece => taper("engine-metal", 0.17, 0, 0.06, foot, { at: [out(az)[0] * 1.17, out(az)[2] * 1.17] })),
    hull("white", [[1.6, foot], [1.68, foot + 0.1], [2.14, avionics]], [avionics]),
    floor(1.6, foot),
    tube("white", 2.16, avionics, bay, { rings: [bay] }),
    tube("solar", R, bay, cabin, { rings: [cabin] }),
    tube("solar", R, cabin, shoulder, { rings: [cabin + 1.12] }),
    hull("dark", [[R, shoulder], [1.2, collar], [1.06, collar + 0.04]], [shoulder]),
    tube("dark", 1.06, collar + 0.04, HTV_LONG, { rings: [HTV_LONG] }),
    { kind: "lathe", material: "soot", segs: 32, profile: [[1.06, HTV_LONG], [0, HTV_LONG]] },
  ];
}

/** HTV-X's heights, fitted to JAXA's 8 m: the hatch's ring, the cabin, the cone, the eight-sided module, its flange, and where the wings stand. */
export const HTV_X_AT = { ring: 0.4, cabin: 3.05, waist: 3.68, flange: 6.42, deck: 6.72, neck: 1.72, wing: 4.97, chord: 2.4, yoke: 1.62 } as const;
/** The way each solar wing reaches: 30 degrees back from the side, as JAXA gives. */
export const htvXWing = (side: number): Vec3 => [side * Math.cos(deg(30)), 0, -Math.sin(deg(30))];

function htvX(): Piece[] {
  const R = HTV_X_WIDE / 2;
  const { ring, cabin, waist, flange, deck, neck, wing: y, chord, yoke } = HTV_X_AT;
  const reach = HTV_X_SPAN / 2 / Math.cos(deg(30));
  return [
    tube("engine-pale", 1.08, 0, ring, { rings: [0] }),
    floor(1.08, 0.02),
    floor(R, ring),
    tube("dark", R, ring, cabin, { rings: [ring] }),
    hull("dark", [[R, cabin], [neck + 0.1, waist]], [cabin]),
    tube("dark", neck + 0.1, waist, flange, { segs: 8, rings: [waist] }),
    tube("dark", 2.12, flange, deck, { rings: [flange, deck] }),
    { kind: "lathe", material: "dark", segs: 32, profile: [[2.12, deck], [0, deck]] },
    ...[1, -1].flatMap((side): Piece[] => {
      const u = htvXWing(side);
      const o: Vec3 = [0, y, 0];
      const root = neck + 0.1;
      return [
        ...[-1, 1].map((up) => strut("engine-metal", [u[0] * root, y + (up * chord) / 2.6, u[2] * root], [u[0] * (root + yoke), y + (up * chord) / 2.6, u[2] * (root + yoke)], 0.3, 0.05)),
        wing(o, u, [0, 1, 0], root + yoke, reach - root - yoke, chord, 4),
      ];
    }),
    ...[45, -45].map((az): Piece => {
      const n = out(az);
      const frame: Frame = { o: [n[0] * 2.02, deck, n[2] * 2.02], u: [n[2], 0, -n[0]], v: [0, 1, 0], w: n };
      return { kind: "plate", material: "soot", frame, outline: [[-0.68, 0.05], [0.68, 0.05], [0.68, HTV_X_LONG - deck], [-0.68, HTV_X_LONG - deck]], thickness: 0.06 };
    }),
  ];
}

/** ATV's bands from the foot up, judged from photographs of its side: the engines' ring, the smooth panels, the cargo carrier, the cone and the docking neck; and its wings. */
export const ATV_AT = { foot: 0.42, bus: 0.95, belt: 2.78, carrier: 3.85, shoulder: 7.55, neck: 9.05, wing: 2.35, chord: 1.15, boom: 3.55 } as const;
export const ATV_WINGS = [68, 112, 248, 292] as const;
/** The way the breadth of an ATV wing runs: the cells face halfway between the front and the side the antenna stands on. */
export function atvBreadth(az: number): Vec3 {
  const s = Math.SQRT1_2;
  const u = out(az);
  const side = Math.sign(u[0]);
  return [u[2] * side * s, s, u[0] * side * -s];
}

/** How far a wing reaches from the axis, so that its outer corners stand at ESA's span. */
export const ATV_TIP = (ATV_SPAN / 2 - (Math.abs(atvBreadth(68)[0]) * ATV_AT.chord) / 2) / Math.sin(deg(68));

function atv(): Piece[] {
  const R = ATV_WIDE / 2;
  const { foot, bus, belt, carrier, shoulder, neck, wing: y, chord, boom } = ATV_AT;
  return [
    ...[45, 135, 225, 315].map((az): Piece => taper("engine-metal", 0.15, 0, 0.07, foot + 0.1, { at: [out(az)[0] * 1.25, out(az)[2] * 1.25] })),
    hull("white", [[1.85, foot], [R - 0.06, bus], [R - 0.06, belt]], [bus]),
    floor(1.85, foot),
    tube("white", R - 0.03, belt, carrier, { rings: [belt, carrier] }),
    hull("white", [[R, carrier], [R, shoulder], [1.98, 8.2], [1.45, 8.72], [0.98, neck]], [shoulder]),
    tube("dark", 0.8, neck, ATV_LONG, { rings: [ATV_LONG] }),
    { kind: "lathe", material: "soot", segs: 32, profile: [[0.8, ATV_LONG], [0, ATV_LONG]] },
    taper("engine-pale", 0.3, ATV_LONG, 0.05, ATV_OUT),
    strut("engine-pale", [0, 5.3, R], [0, 5.3, R + 2.1], 0.05, 0.05),
    ...ATV_WINGS.flatMap((az): Piece[] => {
      const u = out(az);
      return [strut("engine-metal", [u[0] * (R - 0.1), y, u[2] * (R - 0.1)], [u[0] * boom, y, u[2] * boom], 0.08, 0.08), wing([0, y, 0], u, atvBreadth(az), boom, ATV_TIP - boom, chord, 4)];
    }),
  ];
}

/** Cygnus: the engine's end, the aft disc, the join, the shoulder and the hatch's ring; and its two arrays' radius and middle. All measured against the hull on photographs. */
export const CYGNUS_AT = { disc: 0.24, join: 1.55, shoulder: 5.62, ring: 5.96, aft: 1.27, array: 1.85, middle: 3.5, arrayY: 0.36 } as const;

function cygnus(): Piece[] {
  const R = CYGNUS_WIDE / 2;
  const { disc, join, shoulder, ring, aft, array, middle, arrayY } = CYGNUS_AT;
  const third = (shoulder - join) / 3;
  return [
    taper("engine-metal", 0.15, 0, 0.05, disc),
    floor(aft, disc),
    tube("dark", aft, disc, disc + 0.14, { rings: [disc] }),
    tube("dark", 1.06, disc + 0.14, join - 0.35),
    taper("dark", 1.06, join - 0.35, R - 0.04, join),
    tube("engine-pale", R, join, shoulder, { rings: [join, join + third, join + 2 * third, shoulder] }),
    hull("engine-pale", [[R, shoulder], [1.12, ring], [1.05, ring + 0.02]], [shoulder]),
    tube("engine-pale", 1.05, ring + 0.02, CYGNUS_LONG, { rings: [CYGNUS_LONG] }),
    { kind: "lathe", material: "soot", segs: 32, profile: [[1.05, CYGNUS_LONG], [0, CYGNUS_LONG]] },
    ...[1, -1].flatMap((side): Piece[] => {
      const frame: Frame = { o: [side * middle, arrayY, 0], u: [side, 0, 0], v: [0, 0, side], w: [0, -1, 0] };
      const corner = (i: number): readonly [number, number] => [Math.cos(deg(i * 36)) * array, Math.sin(deg(i * 36)) * array];
      return [
        strut("engine-metal", [side * (aft - 0.05), arrayY, 0], [side * (middle - array), arrayY, 0], 0.26, 0.05),
        { kind: "plate", material: "solar", frame, outline: Array.from({ length: 10 }, (_, i) => corner(i)), thickness: 0.03, ribs: Array.from({ length: 5 }, (_, i) => [corner(i), corner(i + 5)] as const) },
      ];
    }),
  ];
}

export const CARGO_VARIANTS: readonly Variant[] = [...HTV_VARIANTS, ...HTV_X_VARIANTS, ...ATV_VARIANTS, ...CYGNUS_VARIANTS];
export const CARGO_BUILDS: readonly StackBuild[] = [
  one("htv", "HTV", HTV_LONG, HTV_WIDE, [-2.43, 0, -2.43], [2.43, HTV_LONG, 2.43], "This package's own shapes: JAXA's length, width and four modules. The slope of the propulsion module, the shoulder and the hatch's collar are judged from NASA's photographs.", htv),
  one("htv-x", "HTV-X", HTV_X_LONG, HTV_X_WIDE, [-HTV_X_SPAN / 2, 0, -5.25], [HTV_X_SPAN / 2, HTV_X_LONG, 2.22], "This package's own shapes: JAXA's length, width, span and the wings' 30 degrees. The heights of the modules are measured on JAXA's drawing and on photographs and fitted to that length.", htvX),
  one("atv", "ATV", ATV_LONG, ATV_WIDE, [-ATV_SPAN / 2, 0, -4.82], [ATV_SPAN / 2, ATV_OUT, 4.82], "This package's own shapes: ESA's length, width and span, and NASA's length for the probe. The heights of the bands, the wings' places and the antenna are judged from photographs.", atv),
  one("cygnus", "Cygnus", CYGNUS_LONG, CYGNUS_WIDE, [-5.36, 0, -1.77], [5.36, CYGNUS_LONG, 1.77], "This package's own shapes: Northrop Grumman's height and NASA's width. The join of the modules and the round arrays are measured against the hull on photographs.", cygnus),
];
