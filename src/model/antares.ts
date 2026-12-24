// The Antares 230 from a table of numbers: the whole, the first stage, the fairing and the widths are sourced, and the fairing's outline is the guide's drawing. The cylinder that hides the second stage is what the whole leaves. The engines and the second stage's small parts are judged from the guide's figures.
import { ANTARES_SECOND_DIAMETER } from "../data/antares.ts";
import { merlin } from "./falcon.ts";
import { shell } from "./h2a.ts";
import { floor, raceway, skirt, tube } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const WHOLE = 42.5;
const R = 3.9 / 2;
const FIRST = 27.6;
const FAIRING = 8.3;
const RING = Math.round((WHOLE - FIRST - FAIRING) * 1000) / 1000;
const SECOND = 6.2;
const MOTOR_R = 2.3 / 2;

const first = (): Piece[] => [
  tube("white", R, 2.6, FIRST, { rings: [2.62, 5.4, 11.2, 13, 25.4, FIRST - 0.02], welds: [18.6] }),
  ...skirt("white", R, 1.1, 2.6, { rings: [1.12] }),
  { kind: "lathe", material: "soot", segs: 32, under: true, profile: [[0, 2.2], [R * 0.97, 2.2]] },
  ...merlin([-0.95, 0], 0, 0.72, 2.6),
  ...merlin([0.95, 0], 0, 0.72, 2.6),
  raceway("white", R, 2.8, 25.2, 60, 0.3, 0.14),
  raceway("white", R, 2.8, 25.2, 240, 0.3, 0.14),
];

const ring = (): Piece[] => [tube("white", R, 0, RING, { rings: [0.02, 1.1, 2.5, 4.4, RING - 0.02] }), floor(R, 0)];

const second = (): Piece[] => [
  { kind: "lathe", material: "dark", segs: 32, body: true, outline: true, profile: [[0.42, 1.5], [0.86, 1.75], [MOTOR_R, 2.3], [MOTOR_R, 5], [0.98, 5.3]], rings: [2.3, 5] },
  { kind: "lathe", material: "engine-pale", segs: 32, body: true, outline: true, profile: [[1.3, 5.2], [1.3, 5.8], [0.8, SECOND]], rings: [5.22, 5.8] },
  { kind: "lathe", material: "engine-pale", segs: 32, under: true, profile: [[0.98, 5.2], [1.3, 5.2]] },
  ...merlin([0, 0], 0, 0.8, 1.9),
];

/** The guide's drawing of the fairing, read by its scale. */
export const ANTARES_FAIRING: [number, number][] = [[R, 0], [R, 4.5], [1.466, 6.34], [0.88, 7.3], [0.74, 7.7], [0.5, 8.06], [0.24, 8.25], [0.001, FAIRING]];

const painted = (part: string) => ({ file: `antares-${part}.glb`, credit: null });
export const ANTARES_BUILDS: readonly StackBuild[] = [
  {
    rocket: "antares",
    variant: "230",
    drawnFrom: "This package's code, from the sourced whole, first stage, fairing and widths and the outline on the guide's fairing drawing; the cylinder under the fairing is what the whole leaves, and the second stage's length and small parts, the engines' size, the paint and the small parts of the painted look's own models are judged from the guide's figures and photographs. No licensed model is used, and no name, flag or mark is drawn.",
    parts: [
      { slot: "first-stage", kind: "first-stage", name: "First stage, Antares", height: FIRST, diameter: R * 2, top: [FIRST, R * 2], painted: painted("first-stage"), pieces: first },
      { slot: "adapter", kind: "adapter", name: "Cylinder over the second stage, Antares", height: RING, diameter: R * 2, bottom: [0, R * 2], top: [RING, R * 2], painted: painted("cylinder"), pieces: ring },
      { slot: "second-stage", kind: "second-stage", name: "CASTOR 30XL second stage, Antares", height: SECOND, diameter: 2.6, bottom: [SECOND, R * 2], top: [SECOND, R * 2], sourcedDiameter: ANTARES_SECOND_DIAMETER, painted: painted("second-stage"), pieces: () => second().map((piece) => ({ ...piece, under: true }) as Piece) },
      { slot: "fairing", kind: "fairing", name: "Fairing, Antares", height: FAIRING, diameter: R * 2, bottom: [0, R * 2], painted: painted("fairing"), pieces: () => shell(ANTARES_FAIRING, [0.02, 4.5, 6.34, 7.3]) },
    ],
  },
];
