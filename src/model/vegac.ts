// The Vega-C from a table of numbers: the whole, the motors, the AVUM+ and the widths are sourced. The rings between the stages, how much of each stage shows and the outlines are judged from ESA's drawing and a photograph of a model on show.
import { VEGA_C_FAIRING_DIAMETER, VEGA_C_FOURTH_DIAMETER, VEGA_C_SECOND_DIAMETER, VEGA_C_THIRD_DIAMETER } from "../data/vegac.ts";
import { merlin } from "./falcon.ts";
import { shell } from "./h2a.ts";
import { brace, floor, raceway, tube } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const FIRST = 13.5;
const RING = 2.6;
const SECOND = 7.6;
const UPPER = 1.4;
const THIRD = 3.9;
const FOURTH = 2.04;
/** How much of the AVUM+ stands below the fairing. */
const SHOWS = 0.8;
const FAIRING = 9;
const R = 3.4 / 2;
const R2 = 2.3 / 2;
const R3 = 1.9 / 2;
const R4 = 1;
const under = (pieces: Piece[]): Piece[] => pieces.map((piece) => ({ ...piece, under: true }) as Piece);

const first = (): Piece[] => [
  tube("white", R, 0.9, FIRST, { rings: [0.92, 1.9, 12.3, FIRST - 0.02], welds: [7] }),
  floor(R, 0.9),
  ...merlin([0, 0], 0, 1.02, 1.6),
  raceway("white", R, 1.9, 12.8, 40, 0.3, 0.14),
];

const ring = (): Piece[] => [
  { kind: "lathe", material: "white", segs: 40, body: true, outline: true, profile: [[R, 0], [R, 0.4], [R2, RING]], rings: [0.4, 1.3, RING - 0.02] },
  floor(R, 0),
  ...Array.from({ length: 8 }, (_, i) => brace("white", [R - 0.02, 0.45, i * 45], [R - 0.12, 0.95, i * 45], 0.34)),
];

/** A solid stage whose nozzle hides below `joint`. */
const motor = (r: number, joint: number, height: number, exit: number): Piece[] => [
  ...under([{ kind: "lathe", material: "engine-pale", segs: 32, outline: true, profile: [[exit * 0.6, joint * 0.55], [r * 0.8, joint * 0.75], [r, joint]] }, ...merlin([0, 0], 0, exit, joint * 0.8)]),
  tube("white", r, joint, height, { segs: 36, rings: [joint + 0.02, joint + 0.35, height - 0.35, height - 0.02] }),
  raceway("white", r, joint + 0.1, height - 0.1, 40, 0.2, 0.1),
];

const upper = (): Piece[] => [{ kind: "lathe", material: "white", segs: 36, body: true, outline: true, profile: [[R2, 0], [R2, 0.15], [R3, UPPER - 0.1], [R3, UPPER]], rings: [0.15, UPPER - 0.1] }, floor(R2, 0)];

const fourth = (): Piece[] => [
  { kind: "lathe", material: "white", segs: 36, body: true, outline: true, profile: [[R3, 0], [R4, 0.12], [R4, SHOWS]], rings: [0.12, SHOWS - 0.02] },
  { kind: "lathe", material: "engine-pale", segs: 32, body: true, outline: true, profile: [[R4, SHOWS], [0.72, 1.1], [0.47, FOURTH]], rings: [1.1, FOURTH - 0.02] },
  { kind: "lathe", material: "soot", segs: 32, under: true, profile: [[0, 0.5], [R3, 0.5]] },
  ...merlin([0, 0], 0.02, 0.22, 0.6),
];

export const VEGA_C_OUTLINE: [number, number][] = [[R4, 0], [R4, 0.15], [1.65, 1.75], [1.65, 4.9], [1.57, 5.9], [1.36, 6.9], [1.02, 7.85], [0.62, 8.55], [0.3, 8.9], [0.001, FAIRING]];

const painted = (part: string) => ({ file: `vega-c-${part}.glb`, credit: null });
export const VEGA_C_BUILDS: readonly StackBuild[] = [
  {
    rocket: "vega-c",
    variant: "vega-c",
    drawnFrom: "This package's code, from the sourced whole, motors, AVUM+ and widths; the rings between the stages, how much of each stage shows, the fairing's length and outline, the engines' size, the paint and the small parts of the painted look's own models are judged from ESA's drawing and a photograph of a model on show. No licensed model is used, and no name, flag or mark is drawn.",
    parts: [
      { slot: "first-stage", kind: "first-stage", name: "P120C first stage, Vega-C", height: FIRST, diameter: R * 2, top: [FIRST, R * 2], painted: painted("first-stage"), pieces: first },
      { slot: "adapter", kind: "adapter", name: "Ring over the first stage, Vega-C", height: RING, diameter: R * 2, bottom: [0, R * 2], top: [RING, R2 * 2], painted: painted("ring"), pieces: ring },
      { slot: "second-stage", kind: "second-stage", name: "Zefiro 40 second stage, Vega-C", height: SECOND, diameter: R2 * 2, bottom: [RING, R2 * 2], top: [SECOND, R2 * 2], sourcedDiameter: VEGA_C_SECOND_DIAMETER, painted: painted("second-stage"), pieces: () => motor(R2, RING, SECOND, 0.72) },
      { slot: "upper-interstage", kind: "adapter", name: "Ring over the second stage, Vega-C", height: UPPER, diameter: R2 * 2, bottom: [0, R2 * 2], top: [UPPER, R3 * 2], sourcedDiameter: VEGA_C_SECOND_DIAMETER, painted: painted("upper-ring"), pieces: upper },
      { slot: "third-stage", kind: "third-stage", name: "Zefiro 9 third stage, Vega-C", height: THIRD, diameter: R3 * 2, bottom: [UPPER, R3 * 2], top: [THIRD, R3 * 2], sourcedDiameter: VEGA_C_THIRD_DIAMETER, painted: painted("third-stage"), pieces: () => motor(R3, UPPER, THIRD, 0.62) },
      { slot: "fourth-stage", kind: "fourth-stage", name: "AVUM+, Vega-C", height: FOURTH, diameter: R4 * 2, bottom: [0, R3 * 2], top: [FOURTH, R4 * 2], sourcedDiameter: VEGA_C_FOURTH_DIAMETER, painted: painted("fourth-stage"), pieces: fourth },
      { slot: "fairing", kind: "fairing", name: "Fairing, Vega-C", height: FAIRING, diameter: 3.3, bottom: [Math.round((FOURTH - SHOWS) * 1000) / 1000, R4 * 2], sourcedDiameter: VEGA_C_FAIRING_DIAMETER, painted: painted("fairing"), pieces: () => shell(VEGA_C_OUTLINE, [0.15, 1.75, 4.9, 7.85], 1) },
    ],
  },
];
