// Orion, Starliner, Soyuz MS and Progress MS in plain shapes for the line looks, at the sourced sizes. The painted looks are this package's own models (scripts/detail/capsules.ts), which stand at the same places.
import { ORION_CREW, ORION_LONG, ORION_VARIANTS, ORION_WIDE } from "../data/orion.ts";
import { PROGRESS_MS_CARGO, PROGRESS_MS_LONG, PROGRESS_MS_SPAN, PROGRESS_MS_VARIANTS, PROGRESS_MS_WIDE } from "../data/progressms.ts";
import { SOYUZ_MS_CABIN, SOYUZ_MS_LONG, SOYUZ_MS_SPAN, SOYUZ_MS_VARIANTS, SOYUZ_MS_WIDE } from "../data/soyuzms.ts";
import { STARLINER_HIGH, STARLINER_VARIANTS, STARLINER_WIDE } from "../data/starliner.ts";
import type { Variant } from "../data/types.ts";
import { deg } from "../framing.ts";
import { fins, floor, taper, tube } from "./kit.ts";
import type { MaterialName } from "./materials.ts";
import { type Frame, type Lathe, type Piece, strut, type Vec3 } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

type Profile = Lathe["profile"];
export const hull = (material: MaterialName, profile: Profile, rings: readonly number[] = []): Lathe => ({ kind: "lathe", material, segs: 40, body: true, outline: true, profile, rings });

/** Orion's body: where the engine section ends, where the white ring starts, where the crew module's cone starts, and the three widths there. The heights and the 4.1 m body are judged from photographs. */
export const ORION_AT = { foot: 1.2, collar: 4.18, seam: ORION_LONG - ORION_CREW + 0.65, body: 2.05, hip: 3.2, tip: 9.5, top: ORION_LONG - 0.16 } as const;
/** Where its wings stand, in degrees: two close pairs, as the photographs of the folded wings and the cameras on their tips show. */
export const ORION_WINGS = [0, 120, 180, 300] as const;
/** How fast the cone narrows: 32.5 degrees from the axis. */
export const ORION_SLOPE = Math.tan(deg(32.5));

/** The frame of one of Orion's wings, at `az` degrees. Each wing turns on its own line to face one sun, behind the craft and to one side of the front. */
export function orionWing(az: number): Frame {
  const u: Vec3 = [Math.sin(deg(az)), 0, Math.cos(deg(az))];
  const sun: Vec3 = [0.6, -0.55, 0.58];
  const dot = sun[0] * u[0] + sun[2] * u[2];
  const face: Vec3 = [sun[0] - u[0] * dot, sun[1], sun[2] - u[2] * dot];
  const long = Math.hypot(...face);
  const w: Vec3 = [face[0] / long, face[1] / long, face[2] / long];
  const v: Vec3 = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
  const y = ORION_AT.foot + 0.42;
  return { o: [u[0] * ORION_AT.hip, y, u[2] * ORION_AT.hip], u, v, w };
}

function orion(): Piece[] {
  const { foot, collar, seam, body, hip, tip, top } = ORION_AT;
  const R = ORION_WIDE / 2;
  const at = R - 0.02 - (top - seam) * ORION_SLOPE;
  const long = tip - hip;
  return [
    tube("white", body, foot, collar - 0.42),
    floor(body, foot, "blanket"),
    taper("white", body, collar - 0.42, R, collar),
    tube("white", R, collar, seam, { rings: [collar, seam] }),
    hull("steel", [[R, seam], [R - 0.02, seam], [at, top], [at - 0.09, top + 0.08], [at - 0.35, top + 0.13], [0.001, ORION_LONG]], [seam + 0.95, top]),
    // plain cones and not bells, so no flame is lit: no source read gives their size
    taper("engine-metal", 0.58, 0, 0.18, foot + 0.3),
    ...[1, 29].flatMap((start) => [0, 90, 180, 270].map((turn) => ((start + turn) * Math.PI) / 180)).map((a) => taper("engine-metal", 0.15, foot - 0.48, 0.05, foot, { at: [1.56 * Math.sin(a), 1.56 * Math.cos(a)], segs: 16 })),
    ...ORION_WINGS.flatMap((az): Piece[] => {
      const frame = orionWing(az);
      const from = (side: number): Vec3 => [frame.o[0] + frame.v[0] * side, frame.o[1] + frame.v[1] * side, frame.o[2] + frame.v[2] * side];
      const root: Vec3 = [frame.u[0] * body, frame.o[1], frame.u[2] * body];
      return [
        { kind: "plate", material: "solar", frame, outline: [[0, -1], [long, -1], [long, 1], [0, 1]], thickness: 0.05, ribs: [1, 2].map((i) => [[(i * long) / 3, -1], [(i * long) / 3, 1]] as const) },
        strut("engine-metal", root, from(-0.84), 0.07, 0.07),
        strut("engine-metal", root, from(0.84), 0.07, 0.07),
      ];
    }),
  ];
}

/** Starliner's join, the capsule's rim, and the shelf the docking ring stands on, judged from photographs. */
export const STARLINER_AT = { join: 2.42, rim: 2.72, wide: 2.15, neck: 0.96, shelf: 4.76 } as const;

function starliner(): Piece[] {
  const R = STARLINER_WIDE / 2;
  const { join, rim, wide, neck, shelf } = STARLINER_AT;
  return [
    tube("white", R, 0.1, join),
    floor(R, 0.1, "solar"),
    tube("dark", R + 0.16, 1.78, 2.06, { rings: [1.78, 2.06] }),
    taper("white", R, join, wide, rim, { rings: [join, rim] }),
    hull("white", [[wide, rim], [neck, shelf]], [rim + (shelf - rim) * 0.62]),
    tube("engine-pale", 0.82, shelf, STARLINER_HIGH, { rings: [STARLINER_HIGH] }),
    { kind: "lathe", material: "soot", segs: 32, profile: [[0.82, STARLINER_HIGH], [0, STARLINER_HIGH]] },
    ...fins("white", R - 0.05, [0, 90, 180, 270], [[0, 0], [0.35, 0], [0.38, 1.44], [0.43, 1.86], [0.38, 2.1], [0, 2.32]], 0.74),
    ...fins("white", R - 0.05, [56], [[0, 1.9], [0.31, 1.96], [0.35, join + 0.12], [0.13, join + 0.62], [-0.2, join + 0.86]], 0.46),
  ];
}

/** What Soyuz and Progress share: the skirt, the engine section and the two wings of four panels. */
function tail(wide: number, span: number, top: number): Piece[] {
  const [root, chord, y] = [1.32, 1.25, 1.1];
  const long = span / 2 - root;
  return [
    hull("white", [[wide, 0], [wide, 0.1], [1.095, 0.52], [1.095, 1.27]], [0.1, 0.52]),
    floor(wide, 0),
    tube("dark", 1.095, 1.27, top, { rings: [1.27] }),
    ...[1, -1].flatMap((side): Piece[] => {
      const frame: Frame = { o: [side * root, y, 0], u: [side, 0, 0], v: [0, 1, 0], w: [0, 0, side] };
      return [
        { kind: "plate", material: "solar", frame, outline: [[0, -chord / 2], [long, -chord / 2], [long, chord / 2], [0, chord / 2]], thickness: 0.05, ribs: [1, 2, 3].map((i) => [[(i * long) / 4, -chord / 2], [(i * long) / 4, chord / 2]] as const) },
        ...[-1, 1].map((up) => strut("engine-metal", [side * 1.08, y + up * 0.2, 0], [side * root, y + (up * chord) / 2, 0], 0.05, 0.05)),
      ];
    }),
  ];
}

/** The docking ring, and the probe that stands out past the length NASA gives. */
const docking = (top: number): Piece[] => [
  tube("engine-pale", 0.74, top - 0.27, top, { rings: [top] }),
  { kind: "lathe", material: "soot", segs: 32, profile: [[0.74, top], [0, top]] },
  taper("engine-pale", 0.34, top, 0.07, top + 0.26),
  tube("engine-pale", 0.034, top + 0.2, top + PROBE),
];
/** How far the probe reaches past the ring, measured on NASA's side drawing of Soyuz. */
export const PROBE = 0.97;

const soyuz = (): Piece[] => [
  ...tail(SOYUZ_MS_WIDE / 2, SOYUZ_MS_SPAN, 2.44),
  hull("dark", [[1.07, 2.44], [SOYUZ_MS_CABIN / 2, 2.56], [SOYUZ_MS_CABIN / 2, 2.74], [1.075, 3.1], [1.02, 3.5], [0.92, 3.86], [0.77, 4.15], [0.6, 4.33], [0.48, 4.41]], [2.56]),
  hull("dark", [[0.48, 4.41], [0.64, 4.48], [0.88, 4.69], [1.03, 5], [SOYUZ_MS_CABIN / 2, 5.34], [SOYUZ_MS_CABIN / 2, 5.86], [1.05, 6.2], [0.93, 6.52], [0.75, SOYUZ_MS_LONG - 0.27]], [5.34, 5.86]),
  ...docking(SOYUZ_MS_LONG),
];

const progress = (): Piece[] => [
  ...tail(PROGRESS_MS_WIDE / 2, PROGRESS_MS_SPAN, 2.64),
  hull("dark", [[1.08, 2.64], [1.11, 2.76], [1.11, 3.55], [1.06, 4.02], [0.96, 4.42], [0.94, 4.56], [0.94, 4.84]], [2.76, 4.56]),
  hull("dark", [[0.94, 4.84], [1.02, 4.95], [PROGRESS_MS_CARGO / 2 - 0.01, 5.2], [PROGRESS_MS_CARGO / 2, 5.5], [PROGRESS_MS_CARGO / 2, 6], [1.05, 6.42], [0.92, 6.82], [0.75, PROGRESS_MS_LONG - 0.27]], [4.95]),
  ...docking(PROGRESS_MS_LONG),
];

const OWN = "The painted look is this package's own model at the same sizes. No name, flag or mark is drawn.";
/** One craft in one part. `min` and `max` are the box its painted model fills, measured from the file. */
export const one = (rocket: string, name: string, height: number, diameter: number, min: Vec3, max: Vec3, drawnFrom: string, pieces: () => Piece[]): StackBuild => ({
  rocket,
  variant: rocket,
  drawnFrom: `${drawnFrom} ${OWN}`,
  parts: [{ slot: "craft", kind: "spacecraft", name, height, diameter, reach: { min, max }, painted: { file: `${rocket}-craft.glb`, credit: null }, pieces }],
});

export const CAPSULE_VARIANTS: readonly Variant[] = [...ORION_VARIANTS, ...STARLINER_VARIANTS, ...SOYUZ_MS_VARIANTS, ...PROGRESS_MS_VARIANTS];
export const CAPSULE_BUILDS: readonly StackBuild[] = [
  one("orion", "Orion", ORION_LONG, ORION_WIDE, [-8.49, 0, -9.47], [8.49, ORION_LONG, 9.47], "This package's own shapes: NASA's two lengths and width, and ESA's span for the wings. The cone, the ring and the engine section are judged from the photographs of Artemis I.", orion),
  one("starliner", "Starliner", STARLINER_HIGH, STARLINER_WIDE, [-2.69, 0, -2.69], [2.69, STARLINER_HIGH, 2.69], "This package's own shapes: Boeing's height and width. The join of the two modules, the pods and the cone are judged from NASA's photographs.", starliner),
  one("soyuz-ms", "Soyuz MS", SOYUZ_MS_LONG, SOYUZ_MS_WIDE, [-SOYUZ_MS_SPAN / 2, 0, -1.64], [SOYUZ_MS_SPAN / 2, SOYUZ_MS_LONG + 0.98, 1.64], "This package's own shapes: NASA's length, widths and span. The heights of the modules and the probe are measured on NASA's side drawing, and the wings' width is judged from photographs.", soyuz),
  one("progress-ms", "Progress MS", PROGRESS_MS_LONG, PROGRESS_MS_WIDE, [-PROGRESS_MS_SPAN / 2, 0, -1.64], [PROGRESS_MS_SPAN / 2, PROGRESS_MS_LONG + 0.98, 1.4], "This package's own shapes: NASA's length, widths and span. The heights of the modules and the wings' width are judged from photographs, and the probe is Soyuz's.", progress),
];
