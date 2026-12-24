// Explorer 1 as this package's own tube and cone. The length and diameter are NASA's fast-facts page; the cone's 0.3 m is judged from photographs, because no source read gives the sections' lengths. The line looks leave out the whip antennas: no source gives their length. The painted look's own model (scripts/detail/satellites.ts) has them, judged from photographs. No name or mark is drawn.
import { nose, tube } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const H = 2.03;
const R = 0.159 / 2;
const CONE = 0.3;

/** A tube topped by a cone, the whole satellite at its sourced length. */
const craft = (): Piece[] => [
  tube("steel", R, 0, H - CONE),
  nose("white", R, H - CONE, H, 0.8),
];

/** The box the painted model fills with its whips, measured from the file. */
const REACH = { min: [-0.59, 0, -0.59], max: [0.59, 2.03, 0.59] } as const;

export const EXPLORER_BUILDS: readonly StackBuild[] = [
  {
    rocket: "explorer-1",
    variant: "explorer-1",
    drawnFrom: "This package's own tube and cone for the line looks. The length and diameter are NASA's Explorer 1 fast-facts page, read 2026-11-17. The cone's 0.3 m is judged from photographs: no source read gives the sections' lengths. The painted look is this package's own model: the 37.25-inch instrument section of NASA's page on the empty rocket case, and the eight aluminium oxide stripes of JPL's Technical Release 34-12. Its four whip antennas, nozzle and rings are judged from photographs: no source read gives their sizes. No name or mark is drawn.",
    parts: [{ slot: "craft", kind: "spacecraft", name: "Explorer 1", height: H, diameter: R * 2, reach: REACH, painted: { file: "explorer-1-craft.glb", credit: null }, pieces: craft }],
  },
];
