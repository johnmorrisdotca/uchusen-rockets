// The Firefly Alpha from a table of numbers: the lengths and widths are sourced. The outline of its fairing, its engines and the small parts are judged from the guide's figure and photographs.
import { FIREFLY_ALPHA_FAIRING_DIAMETER } from "../data/fireflyalpha.ts";
import { merlin } from "./falcon.ts";
import { shell } from "./h2a.ts";
import { engineRing, floor, raceway, skirt, tube } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const R = 1.82 / 2;
const FIRST = 18.9;
const SECOND = 5.37;
const FAIRING = 5.21;

const first = (): Piece[] => [
  tube("dark", R, 0.62, FIRST, { rings: [0.64, 1.7, 7.1, 7.9, FIRST - 0.02], welds: [12.6] }),
  floor(R, 0.62),
  ...engineRing(4, 0.56, 0, 0.3, 1.1, 45),
  raceway("dark", R, 1.8, 18.4, 90, 0.2, 0.1),
];

const second = (): Piece[] => [
  ...skirt("dark", R, 0, 1.7, { rings: [0.02] }),
  tube("dark", R, 1.7, SECOND, { rings: [1.72, 3.65, SECOND - 0.02] }),
  { kind: "lathe", material: "soot", segs: 32, under: true, profile: [[0, 1.75], [R * 0.97, 1.75]] },
  ...merlin([0, 0], 0.15, 0.52, 1.6),
];

export const ALPHA_OUTLINE: [number, number][] = [[R, 0], [R, 1.12], [1.1, 1.72], [1.1, 3.5], [1.03, 3.95], [0.86, 4.4], [0.62, 4.8], [0.36, 5.07], [0.16, 5.18], [0.001, FAIRING]];

const painted = (part: string) => ({ file: `firefly-alpha-${part}.glb`, credit: null });
export const FIREFLY_ALPHA_BUILDS: readonly StackBuild[] = [
  {
    rocket: "firefly-alpha",
    variant: "alpha",
    drawnFrom: "This package's code, from the sourced whole, stages and widths; the fairing's outline, the engines' size, the paint and the small parts of the painted look's own models are judged from the guide's figure and photographs. No licensed model is used, and no name, flag or mark is drawn.",
    parts: [
      { slot: "first-stage", kind: "first-stage", name: "First stage, Firefly Alpha", height: FIRST, diameter: R * 2, top: [FIRST, R * 2], painted: painted("first-stage"), pieces: first },
      { slot: "second-stage", kind: "second-stage", name: "Second stage, Firefly Alpha", height: SECOND, diameter: R * 2, bottom: [0, R * 2], top: [SECOND, R * 2], painted: painted("second-stage"), pieces: second },
      { slot: "fairing", kind: "fairing", name: "Fairing, Firefly Alpha", height: FAIRING, diameter: 2.2, bottom: [0, R * 2], sourcedDiameter: FIREFLY_ALPHA_FAIRING_DIAMETER, painted: painted("fairing"), pieces: () => shell(ALPHA_OUTLINE, [0.02, 1.12, 1.72, 3.5], 1) },
    ],
  },
];
