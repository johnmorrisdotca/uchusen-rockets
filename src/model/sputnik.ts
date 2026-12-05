// Sputnik 1 as this package's own sphere. The diameter is from the original launch announcement. No name or mark is drawn.
import { SPUTNIK_DIAMETER } from "../data/sputnik.ts";
import { nose } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const D = SPUTNIK_DIAMETER;
const R = D / 2;

/** Two hemispheres, each a true semicircle (`blunt` 1), making one sphere of the sourced diameter. */
const craft = (): Piece[] => [
  nose("white", R, R, 0, 1),
  nose("white", R, R, D, 1),
];

export const SPUTNIK_BUILDS: readonly StackBuild[] = [
  {
    rocket: "sputnik-1",
    variant: "sputnik-1",
    drawnFrom: "This package's own sphere, 58 cm across in the original launch announcement. The drawing shows the sphere alone. No name or mark is drawn.",
    parts: [{ slot: "craft", kind: "spacecraft", name: "Sputnik 1", height: D, diameter: D, pieces: craft }],
  },
];
