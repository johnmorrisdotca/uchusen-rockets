// Shenzhou and Tianzhou, the ships that serve the Tiangong station, in plain shapes for the line looks, at the sourced sizes. The painted looks are this package's own models (scripts/detail/shenzhou.ts), which stand at the same places.
import { SHENZHOU_CABIN, SHENZHOU_LONG, SHENZHOU_SPAN, SHENZHOU_VARIANTS, SHENZHOU_WIDE } from "../data/shenzhou.ts";
import { TIANZHOU_LONG, TIANZHOU_SPAN, TIANZHOU_TAIL, TIANZHOU_VARIANTS, TIANZHOU_WIDE } from "../data/tianzhou.ts";
import type { Variant } from "../data/types.ts";
import { hull, one } from "./capsules.ts";
import { floor, taper, tube } from "./kit.ts";
import { type Frame, type Piece, strut } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

/** Heights on Shenzhou, measured on the agency's photograph of 2023 with the ship's whole length set to its sourced one: the skirt's edge and its top, the green band, the collar under the descent module, the start and end of its neck, the orbital module from there to its front shoulder, the docking ring and its face. `r` is the propulsion module's hull; `wing` is where the wings stand, `chord` their breadth and `root` where they start. */
export const SHENZHOU_AT = { foot: 0.23, skirt: 1.28, green: 2.48, collar: 2.85, seam: 3.52, top: 5.36, neck: 5.58, sill: 6.02, shoulder: 8.08, crown: 8.3, face: 8.76, r: 1.27, wing: 1.87, chord: 2.03, root: 2.1 } as const;
/** The descent module's outline up to its neck, from the same photograph. */
export const SHENZHOU_BELL: readonly (readonly [number, number])[] = [[1.22, SHENZHOU_AT.seam], [1.18, 3.86], [1.12, 4.28], [1.09, 4.61], [1.05, 4.82], [0.965, 4.99], [0.86, 5.12], [0.74, 5.24], [0.655, SHENZHOU_AT.top]];
/** The same for Tianzhou: the propulsion module's blanket, its white hull and its end, the cargo module from its foot to its front shoulder, the docking ring and its face. */
export const TIANZHOU_AT = { foot: 0.08, white: 1.48, blanket: 2.84, seam: 3.18, foothill: 4.4, belt: 6.43, shoulder: 8.42, neck: 9.62, face: 10.2, wing: 2.08, chord: 2.92, root: 2.32 } as const;

/** Two wings along X, facing the front, each on two rods from the hull. */
const wings = (span: number, at: { readonly wing: number; readonly chord: number; readonly root: number }, r: number, panels: number): Piece[] =>
  [1, -1].flatMap((side): Piece[] => {
    const long = span / 2 - at.root;
    const frame: Frame = { o: [side * at.root, at.wing, 0], u: [side, 0, 0], v: [0, 1, 0], w: [0, 0, side] };
    const half = at.chord / 2;
    return [
      { kind: "plate", material: "solar", frame, outline: [[0, -half], [long, -half], [long, half], [0, half]], thickness: 0.05, ribs: Array.from({ length: panels - 1 }, (_, i) => [[((i + 1) * long) / panels, -half], [((i + 1) * long) / panels, half]] as const) },
      ...[-1, 1].map((up) => strut("engine-metal", [side * (r - 0.03), at.wing, 0], [side * at.root, at.wing + up * half, 0], 0.05, 0.05)),
    ];
  });

const shenzhou = (): Piece[] => {
  const { foot, skirt, green, collar, seam, top, neck, sill, shoulder, crown, face, r } = SHENZHOU_AT;
  const [wide, cabin] = [SHENZHOU_WIDE / 2, SHENZHOU_CABIN / 2];
  return [
    ...[45, 135, 225, 315].map((az) => taper("engine-metal", 0.19, 0, 0.08, foot + 0.2, { at: [0.55 * Math.sin((az * Math.PI) / 180), 0.55 * Math.cos((az * Math.PI) / 180)], segs: 16 })),
    hull("white", [[wide, foot], [wide, foot + 0.07], [r, skirt]], [foot + 0.07, skirt]),
    floor(wide, foot),
    tube("white", r, skirt, seam, { rings: [green, collar] }),
    hull("steel", SHENZHOU_BELL, [seam]),
    tube("steel", 0.635, top, neck),
    hull("blanket", [[0.64, neck], [cabin, sill], [cabin, shoulder], [0.86, crown]], [sill, shoulder]),
    tube("blanket", 0.8, crown, face, { rings: [face] }),
    { kind: "lathe", material: "soot", segs: 32, profile: [[0.8, face], [0, face]] },
    taper("engine-metal", 0.6, face, 0.36, SHENZHOU_LONG),
    ...wings(SHENZHOU_SPAN, SHENZHOU_AT, r, 4),
  ];
};

const tianzhou = (): Piece[] => {
  const { foot, white, blanket, seam, foothill, belt, shoulder, neck, face } = TIANZHOU_AT;
  const [tail, wide] = [TIANZHOU_TAIL / 2, TIANZHOU_WIDE / 2];
  return [
    ...[45, 135, 225, 315].map((az) => taper("engine-metal", 0.17, 0, 0.08, foot + 0.2, { at: [0.6 * Math.sin((az * Math.PI) / 180), 0.6 * Math.cos((az * Math.PI) / 180)], segs: 16 })),
    tube("white", tail, foot, seam, { rings: [white, blanket] }),
    floor(tail, foot),
    hull("blanket", [[tail, seam], [wide, foothill], [wide, shoulder], [0.98, neck]], [seam, foothill, belt, shoulder]),
    tube("blanket", 0.84, neck, face, { rings: [face] }),
    { kind: "lathe", material: "soot", segs: 32, profile: [[0.84, face], [0, face]] },
    taper("engine-pale", 0.62, face, 0.4, TIANZHOU_LONG),
    // the dish in front, on its mast
    { kind: "lathe", material: "white", segs: 24, at: [0, tail + 0.62], profile: [[0.03, 2.34], [0.3, 2.4], [0.5, 2.52]] },
    ...wings(TIANZHOU_SPAN, TIANZHOU_AT, tail, 3),
  ];
};

export const SHENZHOU_BUILD_VARIANTS: readonly Variant[] = [...SHENZHOU_VARIANTS, ...TIANZHOU_VARIANTS];
export const SHENZHOU_BUILDS: readonly StackBuild[] = [
  one("shenzhou", "Shenzhou", SHENZHOU_LONG, SHENZHOU_WIDE, [-SHENZHOU_SPAN / 2, 0, -1.7], [SHENZHOU_SPAN / 2, SHENZHOU_LONG, 1.7], "This package's own shapes at the sourced length, width and span. The heights of the modules and the wings' place are measured on the agency's photograph of the Tiangong station of October 2023.", shenzhou),
  one("tianzhou", "Tianzhou", TIANZHOU_LONG, TIANZHOU_WIDE, [-TIANZHOU_SPAN / 2, 0, -1.9], [TIANZHOU_SPAN / 2, TIANZHOU_LONG, 2.5], "This package's own shapes at the sourced length, widths and span. Where the modules end and the wings' place are measured on the agency's photograph of the Tiangong station of October 2023.", tianzhou),
];
