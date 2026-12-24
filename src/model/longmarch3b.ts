// The Long March 3B/E from a table of numbers: the whole, the stages, the boosters and their widths are sourced. How far each upper stage sits in the one below, the fairing, and the boosters' place and fins are judged from a drawing and photographs.
import { LONG_MARCH_3B_BOOSTER_DIAMETER, LONG_MARCH_3B_FAIRING_DIAMETER } from "../data/longmarch3b.ts";
import { deg } from "../framing.ts";
import { merlin } from "./falcon.ts";
import { shell } from "./h2a.ts";
import { brace, engineRing, fins, floor, tube } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const WHOLE = 56.3;
const R = 3.35 / 2;
const R3 = 3 / 2;
const FIRST = 24.76;
const SECOND = 12.92;
const THIRD = 12.38;
const BOOST = 16.1;
const BOOST_R = 2.25 / 2;
const FAIRING = 9.6;
/** How much of the second and the third stage is inside the stage below. */
const SECOND_IN = 2.6;
const THIRD_IN = Math.round((FIRST + SECOND - SECOND_IN + THIRD + FAIRING - WHOLE) * 1000) / 1000;
const OFF = R + BOOST_R + 0.12;
const PLACES = [0, 90, 180, 270];
const TRUSS = 23.5;
export const LM3B_FIN: readonly (readonly [number, number])[] = [[0, 1.3], [1.37, 1.2], [1.37, 1.95], [0, 3.3]];

const first = (): Piece[] => [
  tube("white", R, 1.4, TRUSS, { rings: [1.42, 4.6, 12.6, 13.6, TRUSS - 0.3, TRUSS - 0.02], welds: [18.4] }),
  floor(R, 1.4),
  { kind: "lathe", material: "engine-pale", segs: 32, profile: [[R * 0.98, TRUSS - 0.01], [0.001, TRUSS + 0.25]] },
  tube("white", R, FIRST - 0.16, FIRST, { rings: [FIRST - 0.14] }),
  ...Array.from({ length: 12 }, (_, i) => [-15, 15].map((lean) => brace("white", [R - 0.05, TRUSS, i * 30], [R - 0.05, FIRST - 0.1, i * 30 + lean], 0.09))).flat(),
  ...engineRing(4, 0.95, 0, 0.55, 1.9, 45),
];

const booster = (az: number) => (): Piece[] => [
  tube("white", BOOST_R, 1.1, 13.3, { segs: 24, rings: [1.12, 2, 12.95, 13.28], welds: [7.6] }),
  { kind: "lathe", material: "white", segs: 24, body: true, outline: true, profile: [[BOOST_R, 13.3], [0.92, 14.2], [0.42, 15.72], [0.26, 16], [0.001, BOOST]], rings: [15.72] },
  { kind: "lathe", material: "soot", segs: 24, under: true, profile: [[0, 1.1], [BOOST_R, 1.1]] },
  ...merlin([0, 0], 0, 0.55, 1.9),
  ...fins("white", BOOST_R - 0.05, [az], LM3B_FIN, 0.14),
];

const second = (): Piece[] => [
  tube("white", R, SECOND_IN, SECOND, { rings: [SECOND_IN + 0.02, 5.6, 8.3, SECOND - 0.32, SECOND - 0.02] }),
  ...[{ kind: "lathe", material: "engine-pale", segs: 32, outline: true, profile: [[0.5, 1.7], [1.2, 1.95], [R, SECOND_IN]] } as Piece, ...merlin([0, 0], 0, 0.62, 1.9)].map((piece) => ({ ...piece, under: true }) as Piece),
];

const third = (): Piece[] => [
  { kind: "lathe", material: "white", segs: 40, body: true, outline: true, profile: [[R, THIRD_IN], [R3, 4.7]], rings: [THIRD_IN + 0.02, 4.7] },
  tube("white", R3, 4.7, THIRD, { rings: [5, 8.6, THIRD - 0.3, THIRD - 0.02] }),
  { kind: "lathe", material: "soot", segs: 32, under: true, profile: [[0, 1.9], [R * 0.96, 1.9]] },
  ...[-0.62, 0.62].flatMap((x) => merlin([x, 0], 0, 0.48, 2)),
];

export const LM3B_OUTLINE: [number, number][] = [[R3, 0], [R3, 0.12], [2, 1.55], [2, 6.1], [1.86, 6.75], [1.2, 8.5], [0.92, 9.1], [0.6, 9.43], [0.28, 9.57], [0.001, FAIRING]];

const painted = (part: string) => ({ file: `long-march-3b-${part}.glb`, credit: null });
const SIDES = ["front", "right", "back", "left"];
export const LONG_MARCH_3B_BUILDS: readonly StackBuild[] = [
  {
    rocket: "long-march-3b",
    variant: "3b-e",
    drawnFrom: "This package's code, from the sourced whole, stages, boosters and their widths; how far the upper stages sit in those below, the fairing's size and outline, the boosters' place and fins, the engines' size, the paint and the small parts of the painted look's own models are judged from a drawing and photographs. No licensed model is used, and no name, flag or mark is drawn.",
    parts: [
      { slot: "first-stage", kind: "first-stage", name: "First stage, Long March 3B", height: FIRST, diameter: R * 2, top: [FIRST, R * 2], painted: painted("first-stage"), pieces: first },
      ...PLACES.map((az, i) => ({ slot: `booster-${i + 1}`, kind: "liquid-booster" as const, name: `Booster ${i + 1}, Long March 3B`, height: BOOST, diameter: BOOST_R * 2, place: { x: Math.round(OFF * Math.sin(deg(az)) * 1000) / 1000, z: Math.round(OFF * Math.cos(deg(az)) * 1000) / 1000 }, sourcedDiameter: LONG_MARCH_3B_BOOSTER_DIAMETER, painted: painted(`booster-${SIDES[i]}`), pieces: booster(az) })),
      { slot: "second-stage", kind: "second-stage", name: "Second stage, Long March 3B", height: SECOND, diameter: R * 2, bottom: [SECOND_IN, R * 2], top: [SECOND, R * 2], painted: painted("second-stage"), pieces: second },
      { slot: "third-stage", kind: "third-stage", name: "Third stage, Long March 3B", height: THIRD, diameter: R * 2, bottom: [THIRD_IN, R * 2], top: [THIRD, R3 * 2], painted: painted("third-stage"), pieces: third },
      { slot: "fairing", kind: "fairing", name: "Fairing, Long March 3B", height: FAIRING, diameter: 4, bottom: [0, R3 * 2], sourcedDiameter: LONG_MARCH_3B_FAIRING_DIAMETER, painted: painted("fairing"), pieces: () => shell(LM3B_OUTLINE, [0.12, 1.55, 6.1], 1) },
    ],
  },
];
