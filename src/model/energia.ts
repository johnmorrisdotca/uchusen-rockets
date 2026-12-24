// Energia from a table of numbers: the whole, the width over the boosters and both blocks are sourced. Where the boosters stand, their tops and covers and the core's nose are judged from photographs and drawings.
import { ENERGIA_BOOSTER_DIAMETER, ENERGIA_CORE_DIAMETER } from "../data/energia.ts";
import { engineRing, floor, slab, slantNose, taper, tube } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const CORE = 58.765;
const R = 7.75 / 2;
const BOOST = 39.46;
const BOOST_R = 3.92 / 2;
/** Where a booster stands: two each side, just clear of the core. */
const X = 5.35;
const Z = 2.55;
/** How far the covers over the parachutes stand out, which gives the sourced width. */
const OUT = 17.65 / 2 - X;
const SIDES = [[-X, Z], [-X, -Z], [X, Z], [X, -Z]] as const;

const core = (): Piece[] => [
  taper("engine-pale", 3.1, 4.5, R, 7.4),
  tube("white", R, 7.4, 48.2, { segs: 56, rings: [7.42, 8.6, 38.4, 42.8, 48.18], welds: [14, 20, 26, 32] }),
  { kind: "lathe", material: "engine-pale", segs: 56, body: true, outline: true, profile: Array.from({ length: 11 }, (_, i) => [i === 10 ? 0.001 : R * (1 - (i / 10) ** 1.75), 48.2 + ((CORE - 48.2) * i) / 10] as const) },
  floor(3.1, 4.5),
  ...engineRing(4, 1.95, 0, 1.21, 4.55, 45),
];

/** A booster on side `sx`: its top slants in to the core, and the covers stand out on the far side. */
function booster(sx: number): Piece[] {
  const [foot, shoulder] = [2.5, 32.6];
  const cover = (y0: number, y1: number, wide: number) => slab("engine-pale", (sx * (OUT + BOOST_R * 0.55)) / 2, 0, OUT - BOOST_R * 0.55, wide, 0, y0, y1, false);
  return [
    tube("white", BOOST_R, foot, shoulder, { segs: 28, rings: [foot + 0.02, 4.4, 16.5, 27.4, shoulder - 0.02] }),
    ...slantNose("engine-pale", BOOST_R, shoulder, 0.45, BOOST, [-sx, 0], { segs: 28 }),
    { kind: "lathe", material: "soot", segs: 28, under: true, profile: [[0, foot], [BOOST_R, foot]] },
    cover(3.2, 11, 2.9),
    cover(12.2, 16.2, 2.2),
    cover(27.2, 32.4, 3),
    ...engineRing(4, 0.98, 0, 0.72, 2.6, 45),
  ];
}

const painted = (part: string) => ({ file: `energia-${part}.glb`, credit: null });
export const ENERGIA_BUILDS: readonly StackBuild[] = [
  {
    rocket: "energia",
    variant: "energia",
    drawnFrom: "This package's code, from the sourced whole, core, boosters and width over them; where the boosters stand, their tops and covers, the core's nose, the engines' size, the paint and the small parts of the painted look's own models are judged from photographs and drawings. No licensed model is used, and no name or mark is drawn.",
    parts: [
      { slot: "first-stage", kind: "first-stage", name: "Block Ts, the core, Energia", height: CORE, diameter: R * 2, sourcedDiameter: ENERGIA_CORE_DIAMETER, alsoTrueTo: ["buran"], painted: painted("first-stage"), pieces: core },
      ...SIDES.map(([x, z], i) => ({ slot: `booster-${i + 1}`, kind: "liquid-booster" as const, name: `Block A ${i + 1}, booster, Energia`, height: BOOST, diameter: BOOST_R * 2, place: { x, z }, sourcedDiameter: ENERGIA_BOOSTER_DIAMETER, alsoTrueTo: ["buran"], painted: painted(x < 0 ? "booster-left" : "booster-right"), pieces: () => booster(Math.sign(x)) })),
    ],
  },
];
