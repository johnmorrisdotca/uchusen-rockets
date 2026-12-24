// Neutron as it was announced, from a table of numbers: the whole, the widest, the second stage and the engine counts are sourced. Everything else, from where the fairing begins to the small wings and the folded legs, is judged from the maker's picture of July 2023.
import { NEUTRON_SECOND_DIAMETER } from "../data/neutron.ts";
import { blank } from "../data/types.ts";
import { merlin } from "./falcon.ts";
import { shifted } from "./fleet/solids.ts";
import { shell } from "./h2a.ts";
import { brace, engineRing, fins, skirt } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const WHOLE = 42.8;
const R = 7 / 2;
/** The hull's radius where the fairing begins. */
const NECK = 2.975;
const FAIRING = 6.7;
const FIRST = Math.round((WHOLE - FAIRING) * 1000) / 1000;
const SECOND = 11.5;
const SECOND_R = 4.9 / 2;
export const NEUTRON_SIDES = [0, 90, 180, 270];
/** The hull's outline, [radius, y]: straight under the fairing, wider through its middle, and nearly straight again, as measured on the maker's picture of July 2023. Only the foot is opened out to the sourced 7 m. */
export const HULL: [number, number][] = [[R, 0.9], [3.42, 10], [3.27, 17], [3.08, 22.5], [NECK, 26.5], [NECK, FIRST]];
/** The hull's radius at a height. */
export const hullAt = (y: number): number => {
  const i = Math.max(1, HULL.findIndex(([, h]) => y <= h));
  const [[r0, y0], [r1, y1]] = [HULL[i - 1], HULL[i]];
  return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
};
/** A strake with the folded leg on it, [out from the axis, y]: it begins at 17.9 m. */
export const STRAKE: readonly (readonly [number, number])[] = [[3.2, 1.3], [4.44, 1.3], [4.3, 5.2], [3.85, 17], [3.2, 17.9]];
/** The strake once the leg on it is let down. */
const STRAKE_LANDED: readonly (readonly [number, number])[] = [[3.2, 1.3], [4.1, 1.3], [4.3, 5.2], [3.85, 17], [3.2, 17.9]];
export const CANARD: readonly (readonly [number, number])[] = [[2.8, 31.9], [4.6, 33.1], [4.7, 33.4], [4.7, 35.05], [2.8, 35.6]];

const first = (strake = STRAKE): Piece[] => [
  { kind: "lathe", material: "dark", segs: 48, body: true, outline: true, profile: [[hullAt(2), 2], ...HULL.slice(1)], rings: [2.02, 32.4, FIRST - 0.02], welds: [10, 17, 26.5] },
  ...skirt("dark", R, 0.9, 2, { rings: [0.92], segs: 48 }),
  { kind: "lathe", material: "soot", segs: 40, under: true, profile: [[0, 1.8], [R * 0.97, 1.8]] },
  ...merlin([0, 0], 0, 0.6, 1.9),
  ...engineRing(8, 2.3, 0, 0.6, 1.9, 22.5),
  ...fins("dark", 0, NEUTRON_SIDES, strake, 0.75),
  ...fins("dark", 0, NEUTRON_SIDES, CANARD, 0.3),
];

const fairing = (): Piece[] => shell(NEUTRON_OUTLINE, [0.02, 0.3]).map((piece) => (piece.kind === "lathe" && piece.body ? { ...piece, material: "dark" } : piece) as Piece);

/** How far out its feet stand, how high its engines are held over them and how tall it then is, with its fairing closed: judged from the maker's pictures of it standing and landing. */
export const NEUTRON_LANDED = { foot: 7.1, lift: 1.05, height: WHOLE + 1.05 };

/** The first stage on its four legs, its fairing closed again over the empty front. */
export const neutronLanded = (): Piece[] => [
  ...shifted(first(STRAKE_LANDED), 0, NEUTRON_LANDED.lift, 0),
  ...shifted(fairing(), 0, FIRST + NEUTRON_LANDED.lift, 0),
  ...NEUTRON_SIDES.flatMap((az) => [brace("dark", [3.45, 2.1, az], [NEUTRON_LANDED.foot, 0.3, az], 0.9), brace("dark", [3.6, 4.5, az], [NEUTRON_LANDED.foot - 0.3, 0.55, az], 0.42)]),
];

const second = (): Piece[] => [
  { kind: "lathe", material: "dark", segs: 40, body: true, outline: true, profile: [[0.9, 2.4], [1.8, 3], [SECOND_R, 4], [SECOND_R, 11], [SECOND_R, SECOND]], rings: [4, 7.2, 11] },
  ...merlin([0, 0], 0, 1.1, 2.8),
];

export const NEUTRON_OUTLINE: [number, number][] = [[NECK, 0], [NECK, 0.3], [2.86, 1], [2.64, 1.95], [2.36, 2.8], [2.07, 3.6], [1.7, 4.45], [1.32, 5.2], [0.88, 5.9], [0.48, 6.4], [0.2, 6.64], [0.001, FAIRING]];

const painted = (part: string) => ({ file: `neutron-${part}.glb`, credit: null });
export const NEUTRON_BUILDS: readonly StackBuild[] = [
  {
    rocket: "neutron",
    variant: "neutron",
    drawnFrom: "This package's code, from the sourced whole, widths and second stage of a rocket that has not flown; where the fairing begins, how the hull widens, the four small wings, the strakes that carry the folded legs, the engines' size, the paint and the small parts of the painted look's own models are judged from the maker's picture of July 2023. No licensed model is used, and no name, flag or mark is drawn.",
    parts: [
      { slot: "first-stage", kind: "first-stage", name: "First stage, Neutron", height: FIRST, diameter: R * 2, top: [FIRST, NECK * 2], reach: { min: [-4.7, 0, -4.7], max: [4.7, FIRST, 4.7] }, painted: painted("first-stage"), pieces: () => first() },
      { slot: "second-stage", kind: "second-stage", name: "Second stage, Neutron", height: SECOND, diameter: SECOND_R * 2, bottom: [SECOND, NECK * 2], top: [SECOND, NECK * 2], sourcedDiameter: NEUTRON_SECOND_DIAMETER, painted: painted("second-stage"), pieces: () => second().map((piece) => ({ ...piece, under: true }) as Piece) },
      { slot: "fairing", kind: "fairing", name: "Fairing, Neutron", height: FAIRING, diameter: NECK * 2, bottom: [0, NECK * 2], sourcedDiameter: blank("Wikidata gives 5 m, from papers of 2021 and 2022, before the shape changed in July 2023. On the maker's picture of that July it measures 5.95 m, which is drawn."), painted: painted("fairing"), pieces: fairing },
    ],
  },
];
