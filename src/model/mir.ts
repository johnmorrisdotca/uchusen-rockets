// Mir as this package's own two tubes for the line looks: the base block and Kvant, end to end, at the lengths and diameters in NASA SP-4225. The painted look is NASA's model, with the side modules and the solar arrays. No name or mark is drawn.
import { tube } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const BASE = 13.13;
const KVANT = 5.8;
const H = BASE + KVANT;

const craft = (): Piece[] => [
  tube("white", 4.15 / 2, 0, BASE),
  tube("steel", 4.15 / 2, BASE, H),
];

/** The box the painted model fills, measured from the file: Kristall hangs below the base block's node, at 0. */
const REACH = { min: [-10.66, -13.94, -15.46], max: [11.25, 23.48, 15.5] } as const;

export const MIR_BUILDS: readonly StackBuild[] = [
  {
    rocket: "mir",
    variant: "mir",
    drawnFrom: "NASA's model for the painted look, scaled so the base block is the sourced 4.15 m across: the station as it stood from 10 June to 17 July 1995, with Kvant, Kristall on the front port, Kvant 2 and Spektr at its sides and a Soyuz (NASA's Mir Mission Chronicle, TP-98-207890, https://www.nasa.gov/wp-content/uploads/2023/07/mirfinal.pdf, read 2026-12-23). Priroda came in April 1996 and is not on it. This package's own two tubes for the line looks, at the lengths and diameters in NASA SP-4225, Mir Hardware Heritage (NTRS 19950016829, read 2026-11-19): the base block 13.13 m by 4.15 m (section 2.9.1) and Kvant 5.8 m by 4.15 m on the aft port (section 3.5.1). The line looks leave out the side modules and the solar arrays. No name or mark is drawn.",
    parts: [{ slot: "craft", kind: "spacecraft", name: "Mir", height: H, diameter: 4.15, reach: REACH, painted: { file: "mir-craft.glb", credit: "nasa-mir" }, pieces: craft }],
  },
];
