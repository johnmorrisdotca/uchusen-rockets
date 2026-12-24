// LAGEOS-1 as this package's own sphere. The diameter is 0.60 m, from the International Laser Ranging Service. The line looks show the sphere alone; the painted look's own model (scripts/detail/satellites.ts) has the 426 reflectors. No name or mark is drawn.
import { nose } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const D = 0.6;
const R = D / 2;

/** Two hemispheres, each a true semicircle (`blunt` 1), making one sphere of the sourced diameter. */
const craft = (): Piece[] => [
  nose("white", R, R, 0, 1),
  nose("white", R, R, D, 1),
];

export const LAGEOS_BUILDS: readonly StackBuild[] = [
  {
    rocket: "lageos",
    variant: "lageos-1",
    drawnFrom: "This package's own sphere. The International Laser Ranging Service gives the diameter as 0.60 m and counts 426 reflectors. The line looks show the sphere alone. The painted look is this package's own model, its 426 reflectors 1.5 inches across and in the rows NASA TP-3400 gives for LAGEOS-2, its twin. No name or mark is drawn.",
    parts: [{ slot: "craft", kind: "spacecraft", name: "LAGEOS-1", height: D, diameter: D, painted: { file: "lageos-craft.glb", credit: null }, pieces: craft }],
  },
];
