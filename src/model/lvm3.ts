// The LVM3 from a table of numbers: the whole, the stages, the boosters and the widths are ISRO's. How high the core hangs, how much of the upper stage shows, the fairing's length and outline and the engines' size are judged from ISRO's drawing and photographs.
import { LVM3_BOOSTER_DIAMETER, LVM3_FAIRING_DIAMETER } from "../data/lvm3.ts";
import { engineRing, floor, nose, raceway, tube, brace } from "./kit.ts";
import { merlin } from "./falcon.ts";
import { shell } from "./h2a.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const WHOLE = 43.5;
const R = 4 / 2;
const HANGS = 1.75;
const FIRST = 21.4 + HANGS;
const SECOND = 13.5;
const FAIRING = 10.9;
const SHOWS = Math.round((WHOLE - FIRST - FAIRING) * 1000) / 1000;
const JOINT = SECOND - SHOWS;
/** How tall the open frame at the upper stage's foot is. */
const OPEN = 3.1;
const SRB = 26.22;
const SRB_R = 3.2 / 2;
const OFF = R + SRB_R + 0.4;

const firstStage = (): Piece[] => [
  { kind: "lathe", material: "white", segs: 40, body: true, outline: true, profile: [[1.35, 3.9], [1.45, 5.3], [R, 7.2], [R, FIRST]], rings: [5.3, 7.2, 11.2, 14, 18.6, FIRST - 0.02] },
  floor(1.35, 3.9),
  ...engineRing(2, 0.72, HANGS, 0.62, 2.5, 0),
  raceway("white", R, 7.6, 22.6, 20, 0.3, 0.16),
  raceway("white", R, 7.6, 22.6, 200, 0.3, 0.16),
];

const booster = (side: number) => (): Piece[] => [
  { kind: "lathe", material: "white", segs: 32, body: true, outline: true, profile: [[1.82, 1.35], [SRB_R, 2.9], [SRB_R, 21.9], [0.62, 25.7]], rings: [2.9, 8.2, 14.4, 19.8, 21.9, 25.7] },
  nose("white", 0.62, 25.7, SRB, 1, { segs: 24 }),
  { kind: "lathe", material: "soot", segs: 32, under: true, profile: [[0, 1.35], [1.82, 1.35]] },
  ...merlin([0, 0], 0, 1.45, 1.6),
  // the tank that feeds the nozzle's steering, on the side away from the core
  { kind: "lathe", material: "white", segs: 14, at: [side * (SRB_R + 0.28), 0], body: true, outline: true, profile: [[0.26, 2], [0.26, 7.2], [0.001, 7.9]], rings: [7.2] },
];

const second = (): Piece[] => [
  ...merlin([0, 0], 0, 0.78, JOINT).map((piece) => ({ ...piece, under: true }) as Piece),
  tube("white", R, JOINT, JOINT + 0.3, { outline: false }),
  { kind: "lathe", material: "dark", segs: 32, profile: [[1.5, JOINT], [1.5, JOINT + OPEN]] },
  ...Array.from({ length: 14 }, (_, i) => (i * 360) / 14).flatMap((az) => [1, -1].map((way) => brace("white", [R * 0.97, JOINT + 0.2, az], [R * 0.97, JOINT + OPEN, az + (way * 180) / 14], 0.12))),
  tube("white", R, JOINT + OPEN, SECOND - 1.5, { rings: [JOINT + OPEN + 0.02] }),
  tube("dark", R, SECOND - 1.5, SECOND, { rings: [SECOND - 1.48, SECOND - 0.02] }),
  raceway("white", R, JOINT + OPEN + 0.1, SECOND - 1.6, 200, 0.3, 0.16),
];

/** The fairing's outline: the step out from the stage, the straight part and a long rounded nose. */
export const LVM3_FAIRING: [number, number][] = [[R, 0], [R, 0.15], [2.5, 1.35], [2.5, 4.9], [2.4, 6.2], [2.17, 7.5], [1.82, 8.7], [1.36, 9.75], [0.86, 10.45], [0.4, 10.8], [0.001, FAIRING]];

const painted = (part: string) => ({ file: `lvm3-${part}.glb`, credit: null });
export const LVM3_BUILDS: readonly StackBuild[] = [
  {
    rocket: "lvm3",
    variant: "lvm3",
    drawnFrom: "This package's code, from ISRO's whole, stages, boosters and widths; how high the core hangs, how much of the upper stage shows, the fairing's length and outline, the engines' size, the paint and the small parts of the painted look's own models are judged from ISRO's drawing of the 2014 rocket and photographs. No licensed model is used, and no name, flag or mark is drawn.",
    parts: [
      { slot: "first-stage", kind: "first-stage", name: "L110 core stage, LVM3", height: FIRST, diameter: R * 2, top: [FIRST, R * 2], painted: painted("first-stage"), pieces: firstStage },
      { slot: "srb-left", kind: "solid-booster", name: "S200, left, LVM3", height: SRB, diameter: SRB_R * 2, place: { x: -OFF, z: 0 }, sourcedDiameter: LVM3_BOOSTER_DIAMETER, painted: painted("srb-left"), pieces: booster(-1) },
      { slot: "srb-right", kind: "solid-booster", name: "S200, right, LVM3", height: SRB, diameter: SRB_R * 2, place: { x: OFF, z: 0 }, sourcedDiameter: LVM3_BOOSTER_DIAMETER, painted: painted("srb-right"), pieces: booster(1) },
      { slot: "second-stage", kind: "second-stage", name: "C25 upper stage, LVM3", height: SECOND, diameter: R * 2, bottom: [JOINT, R * 2], top: [SECOND, R * 2], painted: painted("second-stage"), pieces: second },
      { slot: "fairing", kind: "fairing", name: "Fairing, LVM3", height: FAIRING, diameter: 5, bottom: [0, R * 2], sourcedDiameter: LVM3_FAIRING_DIAMETER, painted: painted("fairing"), pieces: () => shell(LVM3_FAIRING, [0.15, 1.35, 4.9]) },
    ],
  },
];
