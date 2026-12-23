// Delta IV Heavy from a table of numbers. The whole, the three cores and the second stage are sourced. The fairing is what the whole leaves. Where the cores stand, the engine sizes and the paint are judged from photographs.
import { merlin } from "./falcon.ts";
import { fairingShell, floor, nose, taper, tube } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const R = 5.1 / 2;
const CORE = 40.8;
const SECOND = 13.7;
const WHOLE = 70.7;
const FAIRING = WHOLE - CORE - SECOND;
/** Where the orange tanks begin and end: a white engine section under them, and the interstage or a side core's nose above. */
const TANKS = [4.6, 34.6] as const;

function core(engine: boolean): Piece[] {
  const [foot, top] = TANKS;
  return [
    tube("foam", R, foot, top, { rings: [foot, 24.9, 28.6, top], welds: [11, 18] }),
    taper("white", R * 0.72, 1.4, R, 2.4),
    tube("white", R, 2.4, foot),
    floor(R * 0.72, 1.4),
    engine ? tube("white", R, top, CORE, { rings: [CORE - 0.02] }) : nose("white", R, top, CORE, 0.76),
    ...(engine ? merlin([0, 0], 0, 1.15, 2.6) : merlin([0, 0], 0, 1.15, 2.6).map((piece) => ({ ...piece, only: "mesh" as const }))),
  ];
}

function second(): Piece[] {
  return [
    tube("white", R, 0, SECOND, { rings: [0.02, SECOND - 0.02], welds: [5, 10] }),
    floor(R, 0),
    ...merlin([0, 0], -0.05, 0.7, 2.2).map((piece) => ({ ...piece, only: "mesh" as const })),
  ];
}

const painted = (part: string) => ({ file: `delta-iv-heavy-${part}.glb`, credit: null });

export const DELTA_IV_HEAVY_BUILDS: readonly StackBuild[] = [
  {
    rocket: "delta-iv-heavy",
    variant: "heavy",
    drawnFrom: "This package's code, from the sourced whole, three cores and second stage. The fairing is what the whole leaves. The side cores stand against the centre so the three span the sourced 15.3 m, and each ends in a nose cone inside the core's sourced length. The nose cones, where the orange tanks begin and end, and the engine sizes are judged from photographs. No licensed model is used, and no name or mark is drawn.",
    parts: [
      { slot: "first-stage", kind: "first-stage", name: "Centre core, Delta IV Heavy", height: CORE, diameter: R * 2, top: [CORE, R * 2], painted: painted("first-stage"), pieces: () => core(true) },
      { slot: "side-left", kind: "liquid-booster", name: "Side core, left, Delta IV Heavy", height: CORE, diameter: R * 2, place: { x: -R * 2, z: 0 }, painted: painted("side"), pieces: () => core(false) },
      { slot: "side-right", kind: "liquid-booster", name: "Side core, right, Delta IV Heavy", height: CORE, diameter: R * 2, place: { x: R * 2, z: 0 }, painted: painted("side"), pieces: () => core(false) },
      { slot: "second-stage", kind: "second-stage", name: "DCSS, Delta IV Heavy", height: SECOND, diameter: R * 2, bottom: [0, R * 2], top: [SECOND, R * 2], painted: painted("second-stage"), pieces: second },
      { slot: "fairing", kind: "fairing", name: "Fairing, Delta IV Heavy", height: FAIRING, diameter: R * 2, bottom: [0, R * 2], painted: painted("fairing"), pieces: () => fairingShell("white", R, FAIRING, FAIRING * 0.5, 0.85) },
    ],
  },
];
