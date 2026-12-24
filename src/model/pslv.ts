// The PSLV-XL from a table of numbers: the whole, the stages, the strap-on motors and the widths are ISRO's, and the fairing's size is its article's. The ring over the third stage is what the whole leaves. Where the motors stand, the engines' size and the fairing's outline are judged from photographs.
import { PSLV_FAIRING_DIAMETER, PSLV_FOURTH_DIAMETER, PSLV_STRAP_DIAMETER, PSLV_THIRD_DIAMETER } from "../data/pslv.ts";
import { deg } from "../framing.ts";
import { merlin } from "./falcon.ts";
import { shell } from "./h2a.ts";
import { floor, tube } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const WHOLE = 44.4;
const R = 2.8 / 2;
const FIRST = 20;
const SECOND = 12.8;
const THIRD = 3.6;
const FOURTH = 3;
const FAIRING = 8.3;
const RING = Math.round((WHOLE - FIRST - SECOND - FAIRING) * 1000) / 1000;
const STRAP = 12;
const STRAP_R = 0.5;
const OFF = R + STRAP_R + 0.1;
/** Three motors on each side; the steering tanks stand in the two gaps. */
const PLACES = [52, 90, 128, 232, 270, 308];

const firstStage = (): Piece[] => [
  tube("white", R, 1.7, FIRST, { rings: [1.72, 4.7, 7.4, 10.6, 13.8, 17, FIRST - 0.02] }),
  floor(R, 1.7),
  ...merlin([0, 0], 0, 1.05, 2.1),
  ...[1, -1].map((side): Piece => ({ kind: "lathe", material: "white", segs: 14, at: [0, side * (R + 0.34)], body: true, outline: true, profile: [[0.3, 2.6], [0.3, 7.6], [0.001, 8.6]], rings: [2.62, 7.6] })),
];

const strap = (): Piece[] => [
  { kind: "lathe", material: "white", segs: 20, body: true, outline: true, profile: [[STRAP_R, 0.9], [STRAP_R, 10.6], [0.07, 11.95], [0.001, STRAP]], rings: [0.92, 1.9, 4.6, 7.6, 10.6] },
  { kind: "lathe", material: "soot", segs: 20, under: true, profile: [[0, 0.9], [STRAP_R, 0.9]] },
  ...merlin([0, 0], 0, 0.42, 1.1),
];

const second = (): Piece[] => [
  tube("white", R, 0, SECOND, { rings: [0.02, 1.2, 5.4, 11.2, SECOND - 0.02], welds: [8.4] }),
  floor(R, 0),
  ...merlin([0, 0], 0, 0.7, 1.8).map((piece) => ({ ...piece, only: "mesh" as const })),
];

const third = (): Piece[] => [
  { kind: "lathe", material: "dark", segs: 32, under: true, outline: true, profile: [[0.5, 0.75], [0.8, 0.95], [1, 1.5], [1, 2.6], [0.94, 2.9], [0.94, THIRD]], rings: [1.5, 2.6, THIRD - 0.02] },
  ...merlin([0, 0], 0, 0.5, 0.95).map((piece) => ({ ...piece, under: true }) as Piece),
];

const ring = (): Piece[] => [tube("white", R, 0, RING, { rings: [0.02, 1.3, RING - 0.02] }), floor(R, 0)];

const fourth = (): Piece[] => [
  { kind: "lathe", material: "gold", segs: 28, body: true, outline: true, profile: [[0.4, 0.7], [0.67, 0.95], [0.67, 2.5], [0.5, 2.7], [0.5, FOURTH]], rings: [0.95, 2.5] },
  ...[-0.3, 0.3].flatMap((x) => merlin([x, 0], 0, 0.24, 0.9)),
];

const painted = (part: string) => ({ file: `pslv-${part}.glb`, credit: null });
export const PSLV_BUILDS: readonly StackBuild[] = [
  {
    rocket: "pslv",
    variant: "xl",
    drawnFrom: "This package's code, from the sourced whole, stages, strap-on motors, fairing and widths; the ring over the third stage is what the whole leaves, and the motors' place, the engines' size, the fairing's outline, the paint and the small parts of the painted look's own models are judged from photographs. No licensed model is used, and no name, flag or mark is drawn.",
    parts: [
      { slot: "first-stage", kind: "first-stage", name: "First stage, PSLV", height: FIRST, diameter: R * 2, top: [FIRST, R * 2], reach: { min: [-R, 0, -2.04], max: [R, FIRST, 2.04] }, painted: painted("first-stage"), pieces: firstStage },
      ...PLACES.map((az, i) => ({ slot: `booster-${i + 1}`, kind: "solid-booster" as const, name: `Strap-on motor ${i + 1}, PSLV`, height: STRAP, diameter: STRAP_R * 2, place: { x: OFF * Math.sin(deg(az)), z: OFF * Math.cos(deg(az)), y: 0.6 }, sourcedDiameter: PSLV_STRAP_DIAMETER, painted: painted("strap-on"), pieces: strap })),
      { slot: "second-stage", kind: "second-stage", name: "Second stage, PSLV", height: SECOND, diameter: R * 2, bottom: [0, R * 2], top: [SECOND, R * 2], painted: painted("second-stage"), pieces: second },
      { slot: "adapter", kind: "adapter", name: "Ring over the third stage, PSLV", height: RING, diameter: R * 2, bottom: [0, R * 2], top: [RING, R * 2], painted: painted("ring"), pieces: ring },
      { slot: "third-stage", kind: "third-stage", name: "Third stage, PSLV", height: THIRD, diameter: 2, bottom: [THIRD, R * 2], top: [THIRD, R * 2], sourcedDiameter: PSLV_THIRD_DIAMETER, painted: painted("third-stage"), pieces: third },
      { slot: "fourth-stage", kind: "fourth-stage", name: "Fourth stage, PSLV", height: FOURTH, diameter: 1.34, bottom: [0, R * 2], top: [FOURTH, R * 2], sourcedDiameter: PSLV_FOURTH_DIAMETER, painted: painted("fourth-stage"), pieces: fourth },
      { slot: "fairing", kind: "fairing", name: "Fairing, PSLV", height: FAIRING, diameter: 3.2, bottom: [FOURTH, R * 2], sourcedDiameter: PSLV_FAIRING_DIAMETER, painted: painted("fairing"), pieces: () => shell([[R, 0], [R, 0.2], [1.6, 0.95], [1.6, 5.4], [0.62, 7.75], [0.42, 8.1], [0.001, FAIRING]], [0.2, 0.95, 5.4, 7.75]) },
    ],
  },
];
