// Mercury-Redstone from a table of numbers. The whole and the diameter are sourced. The booster and the escape tower are what the sourced wholes leave. The capsule is the existing Mercury part. The bands and the engine's size are judged from photographs. The fins are measured from figure 4-1 of NASA's report TM X-53107.
import { blank } from "../data/types.ts";
import { merlin } from "./falcon.ts";
import { brace, fins, floor, nose, stripes, tube } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const H = 17.51;
const R = 1.78 / 2;
const TOWER = 4.6;
/** From figure 4-1 of NASA's report: the tail unit is 9.27 feet long, and the section behind the spacecraft 139.64 inches. */
const TAIL = 2.825;
const AFT = H - 3.547;

function booster(): Piece[] {
  return [
    tube("white", R, 0.6, H, { rings: [0.62, TAIL, AFT, H - 0.02] }),
    floor(R, 0.6),
    ...stripes("black", R, AFT, H, [0, 45, 90, 135, 180, 225, 270, 315], 22.5),
    ...fins("white", R, [0, 90, 180, 270], [[0, 0.06], [0.34, 0.06], [0.5, 0.2], [1.06, 0.2], [1.06, 0.95], [0.5, 0.95], [0.5, 1.35], [0, TAIL]], 0.24),
    ...merlin([0, 0], 0, 0.32, 1.4),
  ];
}

function tower(): Piece[] {
  const out: Piece[] = [tube("white", 0.1, 1.3, TOWER - 0.7), nose("white", 0.12, TOWER - 0.7, TOWER, 1.2)];
  for (const az of [45, 135, 225, 315]) out.push(brace("white", [0.42, 0, az], [0.1, 1.3, az], 0.05));
  return out;
}

export const MERCURY_REDSTONE_BUILDS: readonly StackBuild[] = [
  {
    rocket: "mercury-redstone",
    variant: "redstone",
    drawnFrom: "This package's code for the booster and the escape tower, from the sourced whole and the spacecraft's two lengths. The capsule is the existing Mercury part, NASA's model in the painted look. The black and white bands and the engine's size are judged from photographs. The booster and the tower of the painted look are this package's own models. The four fins and their rudders are measured from figure 4-1 of NASA's report on the project, TM X-53107, which draws them and gives the tail unit's 9.27 feet but not their span. No name or mark is drawn.",
    parts: [
      { slot: "first-stage", kind: "first-stage", name: "Mercury-Redstone booster", height: H, diameter: R * 2, top: [H, R * 2], reach: { min: [-1.95, 0, -1.95], max: [1.95, H + 0.65, 1.95] }, painted: { file: "mercury-redstone-booster.glb", credit: null }, pieces: booster },
      { slot: "escape-tower", kind: "tower", name: "Mercury escape tower", height: TOWER, diameter: 0.84, bottom: [0, 1.8], sourcedDiameter: blank("No source read here gives the tower's width."), painted: { file: "mercury-redstone-tower.glb", credit: null }, pieces: tower },
    ],
  },
];
