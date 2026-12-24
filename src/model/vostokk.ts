// The Vostok-K from a table of numbers: the whole, the core, the boosters and the widths are sourced. The core and the boosters are the Soyuz entry's shapes at this rocket's lengths. The open frame, Block E and the fairing's outline are judged from photographs.
import { VOSTOK_BOOSTER_DIAMETER } from "../data/vostokk.ts";
import { blank } from "../data/types.ts";
import { deg } from "../framing.ts";
import { merlin } from "./falcon.ts";
import { floor, tube } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import { BOOST_R, booster, core, CORE_R, place, THIRD_R } from "./soyuz.ts";
import type { StackBuild } from "./stacks.ts";

const WHOLE = 38.36;
const CORE = 28.75;
const BOOST = 19.8;
const OPEN = 2.8;
/** Block E above the frame, and how far its engine hangs down into it. */
const BLOCK = 1.86;
const NEST = 1.7;
const FAIRING = WHOLE - CORE - BLOCK;
const BLOCK_R = 2.56 / 2;
const FAIRING_R = 2.7 / 2;

const blockE = (): Piece[] => [
  tube("white", BLOCK_R, NEST, NEST + BLOCK, { rings: [NEST + 0.02, NEST + 0.3, NEST + BLOCK - 0.02], welds: [NEST + 0.95] }),
  { kind: "lathe", material: "soot", segs: 28, under: true, profile: [[0, NEST - 0.35], [1, NEST - 0.08], [BLOCK_R, NEST]] },
  ...merlin([0, 0], 0, 0.46, 1.5),
];

function fairing(): Piece[] {
  const [low, high] = [4.45, 7.05];
  const at = 3.25;
  const ring = (r: number) => Array.from({ length: 25 }, (_, i): [number, number, number] => [r * Math.sin(deg(i * 15)), at + r * Math.cos(deg(i * 15)), Math.sqrt(FAIRING_R ** 2 - (r * Math.sin(deg(i * 15))) ** 2) + 0.03]);
  return [
    { kind: "lathe", material: "white", segs: 40, body: true, outline: true, profile: [[THIRD_R, 0], [FAIRING_R, 0.08], [FAIRING_R, low], [0.36, high], [0.33, high + 0.05], [0.2, FAIRING - 0.24], [0.001, FAIRING]], rings: [0.5, low], welds: [1.9] },
    floor(THIRD_R, 0),
    { kind: "lines", weight: "feature", paths: [ring(0.72), ring(0.58)] },
  ];
}

const painted = (part: string) => ({ file: `vostok-k-${part}.glb`, credit: null });
export const VOSTOK_K_BUILDS: readonly StackBuild[] = [
  {
    rocket: "vostok-k",
    variant: "vostok-k",
    drawnFrom: "This package's code, from the sourced whole, core, boosters and widths; the waist, the boosters' lean, the open frame, how Block E and the fairing share what is left, the paint and the small parts of the painted look's own models are judged from photographs. No licensed model is used, and no name or mark is drawn.",
    parts: [
      { slot: "first-stage", kind: "first-stage", name: "Block A, the core, Vostok-K", height: CORE, diameter: CORE_R * 2, top: [CORE, THIRD_R * 2], sourcedDiameter: { value: 2.95, source: "russianspaceweb-vostok" }, painted: painted("first-stage"), pieces: () => core(CORE, BOOST, OPEN) },
      ...[45, 135, 225, 315].map((az, i) => ({ slot: `booster-${i + 1}`, kind: "liquid-booster" as const, name: `Booster ${i + 1}, Vostok-K`, height: BOOST, diameter: BOOST_R * 2, place: place(az), sourcedDiameter: VOSTOK_BOOSTER_DIAMETER, painted: painted(`booster-${i + 1}`), pieces: () => booster(az, BOOST) })),
      { slot: "third-stage", kind: "third-stage", name: "Block E, third stage, Vostok-K", height: NEST + BLOCK, diameter: THIRD_R * 2, bottom: [NEST, THIRD_R * 2], top: [NEST + BLOCK, THIRD_R * 2], sourcedDiameter: blank("Not given by the page the other sizes are from."), painted: painted("third-stage"), pieces: blockE },
      { slot: "fairing", kind: "fairing", name: "Fairing, Vostok-K", height: FAIRING, diameter: FAIRING_R * 2, bottom: [0, THIRD_R * 2], sourcedDiameter: { value: 2.7, source: "russianspaceweb-vostok" }, painted: painted("fairing"), pieces: fairing },
    ],
  },
];
