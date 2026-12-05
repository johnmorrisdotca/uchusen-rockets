// Vanguard 1 as this package's own sphere. The diameter is from NASA TN D-495. The sphere is shown alone. No name or mark is drawn.
import { VANGUARD_DIAMETER } from "../data/vanguard.ts";
import { nose } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const D = VANGUARD_DIAMETER;
const R = D / 2;

/** Two hemispheres, each a true semicircle (`blunt` 1), making one sphere of the sourced diameter. */
const craft = (): Piece[] => [
  nose("steel", R, R, 0, 1),
  nose("steel", R, R, D, 1),
];

export const VANGUARD_BUILDS: readonly StackBuild[] = [
  {
    rocket: "vanguard-1",
    variant: "vanguard-1",
    drawnFrom: "This package's own sphere for both looks. The diameter is 6.44 inches, from NASA TN D-495. The drawing shows the sphere alone. No name or mark is drawn.",
    parts: [{ slot: "craft", kind: "spacecraft", name: "Vanguard 1", height: D, diameter: D, pieces: craft }],
  },
];
