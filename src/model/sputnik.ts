// Sputnik 1 as this package's own sphere, its diameter from the original launch announcement. The painted look's own model (scripts/detail/satellites.ts) adds the four swept rods. No name or mark is drawn.
import { SPUTNIK_DIAMETER } from "../data/sputnik.ts";
import { nose } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const D = SPUTNIK_DIAMETER;
const R = D / 2;
/** How high the sphere stands, metres, so that the tips of the long rods, swept back under it, are at 0. */
export const SPUTNIK_FOOT = 1.911;

/** Two hemispheres, each a true semicircle (`blunt` 1), making one sphere of the sourced diameter. */
const craft = (): Piece[] => [
  nose("white", R, SPUTNIK_FOOT + R, SPUTNIK_FOOT, 1),
  nose("white", R, SPUTNIK_FOOT + R, SPUTNIK_FOOT + D, 1),
];

/** The box the painted model fills with its rods, measured from the file. */
const REACH = { min: [-1.93, 0, -1.65], max: [1.93, 2.491, 1.65] } as const;

export const SPUTNIK_BUILDS: readonly StackBuild[] = [
  {
    rocket: "sputnik-1",
    variant: "sputnik-1",
    drawnFrom: "This package's own sphere, 58 cm across in the original launch announcement. The line looks show the sphere alone. The painted look is this package's own model: two 2.4 m and two 2.9 m rods swept back at the sourced 35 degrees, with their holders, thickness and the joint round the sphere judged from photographs. No name or mark is drawn.",
    parts: [{ slot: "craft", kind: "spacecraft", name: "Sputnik 1", height: D, diameter: D, reach: REACH, painted: { file: "sputnik-1-craft.glb", credit: null }, pieces: craft }],
  },
];
