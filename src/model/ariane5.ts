// Ariane 5 ECA and ES from a table of numbers. The core, the boosters and the two upper stages have the lengths of the article's stage infoboxes. The fairing is an estimate: what the least of the whole's range leaves. The boosters' place and skirts, the engines' size and the paint are judged from photographs.
import { ARIANE_5_BOOSTER_DIAMETER, ARIANE_5_FAIRING_DIAMETER } from "../data/ariane5.ts";
import { FUTURE_STAGE_LENGTHS } from "../data/future-lengths.ts";
import { merlin } from "./falcon.ts";
import { fairingShell, floor, nose, tube } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const A5 = FUTURE_STAGE_LENGTHS["ariane-5"];
const R = (A5.diameters.epc.value ?? 0) / 2;
const WHOLE = A5.height.value ?? 0;
const CORE = A5.parts.epc.value ?? 0;
const EPS = A5.parts.eps.value ?? 0;
const ESC = A5.parts.esc.value ?? 0;
const SRB = A5.parts.eap.value ?? 0;
const SRB_R = (ARIANE_5_BOOSTER_DIAMETER.value ?? 0) / 2;
const SRB_X = R + SRB_R + 0.15;

function core(): Piece[] {
  return [
    tube("white", R, 2.1, CORE, { rings: [2.12, 10, 18, CORE - 0.02], welds: [6, 14] }),
    floor(R, 2.1),
    ...merlin([0, 0], 0, 1.1, 3),
  ];
}

/** A booster: a long rounded nose, and a skirt at its foot that bulges to the outside. */
function booster(out: 1 | -1): Piece[] {
  const [foot, flange, shoulder, wide] = [2.1, 8, SRB - 3.7, SRB_R * 1.18];
  const at = [(wide - SRB_R) * out, 0] as const;
  return [
    nose("white", SRB_R, shoulder, SRB, 0.8, { segs: 24 }),
    tube("white", SRB_R, flange, shoulder, { segs: 24, rings: [14.2, 24.5, shoulder - 0.02] }),
    { kind: "lathe", material: "white", segs: 24, outline: true, at, rings: [foot + 0.02, flange], profile: [[wide, foot], [wide, flange], [SRB_R * 0.9, flange + 0.2]] },
    { kind: "lathe", material: "soot", segs: 24, under: true, only: "mesh", at, profile: [[0, foot], [wide, foot]] },
    ...merlin([0, 0], 0, SRB_R * 0.95, 3.2).map((piece) => ({ ...piece, only: "mesh" as const })),
  ];
}

const upper = (height: number, exit: number, length: number) => (): Piece[] => [
  tube("steel", R, 0, height, { rings: [0.02, height - 0.02] }),
  floor(R, 0),
  ...merlin([0, 0], -0.05, exit, length).map((piece) => ({ ...piece, only: "mesh" as const })),
];

const painted = (part: string) => ({ file: `ariane-5-${part}.glb`, credit: null });

const parts = (id: "eca" | "es", second: { slot: string; kind: "second-stage"; name: string; height: number; pieces: () => Piece[] }) => {
  const fairing = Math.round((WHOLE - CORE - second.height) * 1000) / 1000;
  return [
    { slot: "first-stage", kind: "first-stage" as const, name: "Core stage (EPC), Ariane 5", height: CORE, diameter: R * 2, top: [CORE, R * 2] as [number, number], painted: painted("first-stage"), pieces: core },
    { slot: "srb-left", kind: "solid-booster" as const, name: "Solid booster (EAP), left, Ariane 5", height: SRB, diameter: SRB_R * 2, place: { x: -SRB_X, z: 0 }, sourcedDiameter: ARIANE_5_BOOSTER_DIAMETER, painted: painted("srb-left"), pieces: () => booster(-1) },
    { slot: "srb-right", kind: "solid-booster" as const, name: "Solid booster (EAP), right, Ariane 5", height: SRB, diameter: SRB_R * 2, place: { x: SRB_X, z: 0 }, sourcedDiameter: ARIANE_5_BOOSTER_DIAMETER, painted: painted("srb-right"), pieces: () => booster(1) },
    { ...second, painted: painted(`upper-${id}`), diameter: R * 2, bottom: [0, R * 2] as [number, number], top: [second.height, R * 2] as [number, number] },
    { slot: "fairing", kind: "fairing" as const, name: "Fairing, Ariane 5", height: fairing, diameter: R * 2, bottom: [0, R * 2] as [number, number], sourcedDiameter: ARIANE_5_FAIRING_DIAMETER, painted: painted(`fairing-${id}`), pieces: () => fairingShell("white", R, fairing, fairing * 0.5, 1.05) },
  ];
};

const drawnFrom = "This package's code, from the sourced boosters, core and upper stage. The fairing has no length in the source, so it is an estimate: what the least of the whole's range, 46 m, leaves, as wide as the vehicle and with a plain rounded nose. The boosters' place and skirts, the engines' size and the paint are judged from photographs. No licensed model is used, and no name or mark is drawn.";

export const ARIANE_5_BUILDS: readonly StackBuild[] = [
  { rocket: "ariane-5", variant: "eca", drawnFrom, parts: parts("eca", { slot: "second-stage", kind: "second-stage", name: "Upper stage (ESC), Ariane 5", height: ESC, pieces: upper(ESC, 0.5, 1.4) }) },
  { rocket: "ariane-5", variant: "es", drawnFrom, parts: parts("es", { slot: "second-stage", kind: "second-stage", name: "Upper stage (EPS), Ariane 5", height: EPS, pieces: upper(EPS, 0.4, 1.1) }) },
];
