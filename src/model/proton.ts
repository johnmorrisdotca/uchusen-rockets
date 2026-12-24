// The Proton-M from a table of numbers: every length and width is sourced, and the fairing's outline is the planner's guide's drawing. The outer tanks' noses, the open frame and the engines' size are judged from photographs.
import { PROTON_BREEZE, PROTON_CORE, PROTON_FAIRING } from "../data/proton.ts";
import { deg } from "../framing.ts";
import { brace, engineRing, floor, moved, raceway, slantNose, tube } from "./kit.ts";
import type { Piece, Vec3 } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";
import { merlin } from "./falcon.ts";

const FIRST = 21.18;
const SECOND = 17.05;
const THIRD = 4.11;
const BREEZE = 2.65;
const FAIRING = 15.255;
const R = 4.1 / 2;
const FAIRING_R = 4.35 / 2;
const TANK_R = 0.8;
const RING = 7.4 / 2 - TANK_R;
/** The ring under the Breeze M, up to the plane where the fairing parts. */
const SPACER = 0.583;
/** How tall the open frame at the second stage's foot is. */
const OPEN = 2.9;

function firstStage(): Piece[] {
  const [foot, shoulder] = [1.75, 15.4];
  const out: Piece[] = [tube("steel", R, foot + 0.6, FIRST, { rings: [FIRST - 0.02] }), floor(R, foot + 0.6)];
  for (let i = 0; i < 6; i++) {
    const a = deg(i * 60);
    const [x, z] = [RING * Math.sin(a), RING * Math.cos(a)];
    out.push(tube("steel", TANK_R, foot, shoulder, { at: [x, z], segs: 20, rings: [foot + 0.02, 5.6, 10.4, shoulder] }));
    out.push(...moved(slantNose("steel", TANK_R, shoulder, 0.1, 19.2, [-x, -z], { segs: 20 }), x, z));
    out.push({ kind: "lathe", material: "soot", at: [x, z], segs: 20, under: true, profile: [[0, foot], [TANK_R, foot]] });
  }
  out.push(...engineRing(6, RING, 0, 0.72, 2));
  return out;
}

const second = (): Piece[] => [
  tube("white", R, OPEN, SECOND, { rings: [OPEN + 0.02, OPEN + 2.5, 14.6, SECOND - 0.02] }),
  { kind: "lathe", material: "dark", segs: 28, under: true, profile: [[0, OPEN], [R, OPEN]] },
  ...Array.from({ length: 16 }, (_, i) => i * 22.5).flatMap((az) => [11.25, -11.25].map((way) => brace("white", [R * 0.97, 0, az], [R * 0.97, OPEN, az + way], 0.1))),
  tube("white", R, 0, 0.12, { outline: false }),
  ...engineRing(4, 1.05, 0.4, 0.55, 2.1, 45),
  raceway("white", R, OPEN + 0.3, SECOND - 0.6, 30, 0.35, 0.16),
  raceway("white", R, OPEN + 0.3, SECOND - 0.6, 210, 0.35, 0.16),
];

const third = (): Piece[] => [
  tube("white", R, 0, THIRD, { rings: [0.02, 1.4, THIRD - 0.02] }),
  floor(R, 0),
  ...merlin([0, 0], 0, 0.55, 1.6).map((piece) => ({ ...piece, only: "mesh" as const })),
];

const breeze = (): Piece[] => [
  { kind: "lathe", material: "white", segs: 40, body: true, outline: true, profile: [[R, 0], [R, 0.25], [FAIRING_R, SPACER]], rings: [0.02, 0.25] },
  floor(R, 0),
  tube("gold", 2, SPACER, 2.45, { rings: [SPACER + 0.05, 2.43] }),
  { kind: "lathe", material: "gold", segs: 40, profile: [[2, 2.45], [1.25, 2.47], [1.25, BREEZE], [0, BREEZE]] },
  ...merlin([0, 0], 0.02, 0.4, 1).map((piece) => ({ ...piece, only: "mesh" as const })),
];

function fairing(): Piece[] {
  // the guide's layout drawing: 3.7 m, 5.455 m, then a cone of 4.3 m to 1.82 m across, and a sharper one to the tip
  const [low, high, cone] = [3.7, 9.155, 13.455];
  const profile: [number, number][] = [[FAIRING_R, 0], [FAIRING_R, high], [0.91, cone], [0.12, FAIRING - 0.08], [0.001, FAIRING]];
  const seam = (a: number): Vec3[] => profile.map(([r, y]) => [r * 1.005 * Math.sin(a), y, r * 1.005 * Math.cos(a)] as Vec3);
  return [
    { kind: "lathe", material: "white", segs: 40, body: true, outline: true, profile, rings: [0.02, low, high, cone] },
    floor(FAIRING_R, 0),
    { kind: "lines", weight: "feature", paths: [seam(deg(90)), seam(deg(-90))] },
  ];
}

const painted = (part: string) => ({ file: `proton-${part}.glb`, credit: null });
export const PROTON_BUILDS: readonly StackBuild[] = [
  {
    rocket: "proton",
    variant: "breeze-m",
    drawnFrom: "This package's code, from the sourced lengths and widths and the outline on the planner's guide's fairing drawing; the outer tanks' noses, the open frame, the engines' size, the paint and the small parts of the painted look's own models are judged from photographs. No licensed model is used, and no name, flag or mark is drawn.",
    parts: [
      { slot: "first-stage", kind: "first-stage", name: "First stage, Proton-M", height: FIRST, diameter: 7.4, top: [FIRST, R * 2], painted: painted("first-stage"), pieces: firstStage },
      { slot: "second-stage", kind: "second-stage", name: "Second stage, Proton-M", height: SECOND, diameter: R * 2, bottom: [0, R * 2], top: [SECOND, R * 2], sourcedDiameter: PROTON_CORE, painted: painted("second-stage"), pieces: second },
      { slot: "third-stage", kind: "third-stage", name: "Third stage, Proton-M", height: THIRD, diameter: R * 2, bottom: [0, R * 2], top: [THIRD, R * 2], sourcedDiameter: PROTON_CORE, painted: painted("third-stage"), pieces: third },
      { slot: "fourth-stage", kind: "fourth-stage", name: "Breeze M upper stage, Proton-M", height: BREEZE, diameter: 4, bottom: [0, R * 2], top: [BREEZE, FAIRING_R * 2], sourcedDiameter: PROTON_BREEZE, painted: painted("fourth-stage"), pieces: breeze },
      { slot: "fairing", kind: "fairing", name: "Standard fairing, Proton-M", height: FAIRING, diameter: FAIRING_R * 2, bottom: [BREEZE - SPACER, FAIRING_R * 2], sourcedDiameter: PROTON_FAIRING, painted: painted("fairing"), pieces: fairing },
    ],
  },
];
