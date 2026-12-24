// Neutron as it was announced, from a table of numbers: the whole, the widest, the second stage and the engine counts are sourced. Everything else, from where the fairing begins to the small wings and the folded legs, is judged from the maker's picture of July 2023.
import { NEUTRON_SECOND_DIAMETER } from "../data/neutron.ts";
import { blank } from "../data/types.ts";
import { shell } from "./h2a.ts";
import { merlin } from "./falcon.ts";
import { engineRing, fins, floor, skirt } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const WHOLE = 42.8;
const R = 7 / 2;
/** The hull's radius where the fairing begins. */
const NECK = 2.85;
const FAIRING = 6.7;
const FIRST = Math.round((WHOLE - FAIRING) * 1000) / 1000;
const SECOND = 11.5;
const SECOND_R = 4.9 / 2;
export const NEUTRON_SIDES = [0, 90, 180, 270];
/** The hull's radius at a height. */
export const hullAt = (y: number) => (y < 14 ? R : R + ((NECK - R) * (y - 14)) / (FIRST - 14));
/** The housing of a folded leg, [out from the axis, y]. */
export const HOUSING: readonly (readonly [number, number])[] = [[R - 0.3, 1.3], [R + 0.95, 1.3], [R + 0.9, 3.6], [R + 0.38, 13], [R - 0.1, 17.4]];
export const CANARD: readonly (readonly [number, number])[] = [[2.6, 32.9], [4.35, 33.3], [4.5, 33.9], [4.5, 34.7], [2.6, 35.4]];

const first = (): Piece[] => [
  { kind: "lathe", material: "dark", segs: 48, body: true, outline: true, profile: [[R, 2], [R, 14], [NECK, FIRST]], rings: [2.02, 14, 32.4, FIRST - 0.02], welds: [20, 26] },
  ...skirt("dark", R, 0.9, 2, { rings: [0.92], segs: 48 }),
  { kind: "lathe", material: "soot", segs: 40, under: true, profile: [[0, 1.8], [R * 0.97, 1.8]] },
  ...merlin([0, 0], 0, 0.6, 1.9),
  ...engineRing(8, 2.3, 0, 0.6, 1.9, 22.5),
  ...fins("dark", 0, NEUTRON_SIDES, HOUSING, 1.3),
  ...fins("dark", 0, NEUTRON_SIDES, CANARD, 0.3),
];

const second = (): Piece[] => [
  { kind: "lathe", material: "dark", segs: 40, body: true, outline: true, profile: [[0.9, 2.4], [1.8, 3], [SECOND_R, 4], [SECOND_R, 11], [SECOND_R, SECOND]], rings: [4, 7.2, 11] },
  ...merlin([0, 0], 0, 1.1, 2.8),
];

export const NEUTRON_OUTLINE: [number, number][] = [[NECK, 0], [NECK, 0.6], [2.73, 1.5], [2.5, 2.4], [2.14, 3.4], [1.62, 4.5], [1.02, 5.5], [0.52, 6.2], [0.2, 6.6], [0.001, FAIRING]];

const painted = (part: string) => ({ file: `neutron-${part}.glb`, credit: null });
export const NEUTRON_BUILDS: readonly StackBuild[] = [
  {
    rocket: "neutron",
    variant: "neutron",
    drawnFrom: "This package's code, from the sourced whole, widths and second stage of a rocket that has not flown; where the fairing begins, how the hull narrows, the four small wings, the housings of the folded legs, the engines' size, the paint and the small parts of the painted look's own models are judged from the maker's picture of July 2023. No licensed model is used, and no name, flag or mark is drawn.",
    parts: [
      { slot: "first-stage", kind: "first-stage", name: "First stage, Neutron", height: FIRST, diameter: R * 2, top: [FIRST, NECK * 2], reach: { min: [-4.5, 0, -4.5], max: [4.5, FIRST, 4.5] }, painted: painted("first-stage"), pieces: first },
      { slot: "second-stage", kind: "second-stage", name: "Second stage, Neutron", height: SECOND, diameter: SECOND_R * 2, bottom: [SECOND, NECK * 2], top: [SECOND, NECK * 2], sourcedDiameter: NEUTRON_SECOND_DIAMETER, painted: painted("second-stage"), pieces: () => second().map((piece) => ({ ...piece, under: true }) as Piece) },
      { slot: "fairing", kind: "fairing", name: "Fairing, Neutron", height: FAIRING, diameter: NECK * 2, bottom: [0, NECK * 2], sourcedDiameter: blank("No source read here gives it."), painted: painted("fairing"), pieces: () => shell(NEUTRON_OUTLINE, [0.02, 0.6]).map((piece) => (piece.kind === "lathe" && piece.body ? { ...piece, material: "dark" } : piece) as Piece) },
    ],
  },
];
