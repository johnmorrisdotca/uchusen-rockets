// The Long March 2F from a table of numbers: the whole, both stages, the boosters and the widths are sourced. The fairing's and the escape tower's outlines and their share of what the whole leaves are judged from photographs.
import { LONG_MARCH_2F_BOOSTER_DIAMETER, LONG_MARCH_2F_FAIRING_DIAMETER } from "../data/longmarch2f.ts";
import { blank } from "../data/types.ts";
import { deg } from "../framing.ts";
import { merlin } from "./falcon.ts";
import { engineRing, floor, nose, tube } from "./kit.ts";
import { type Piece, pointOf, radial, strut } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const WHOLE = 58.34;
const R = 3.35 / 2;
const FIRST = 23.7;
const SECOND = 15.52;
const BOOST = 15.33;
const BOOST_R = 2.25 / 2;
const FAIRING = 12.5;
const FAIRING_R = 3.8 / 2;
const TOWER = Math.round((WHOLE - FIRST - SECOND - FAIRING) * 1000) / 1000;
const NECK = 0.42;
const OFF = R + BOOST_R + 0.12;
const QUARTERS = [45, 135, 225, 315];

const firstStage = (): Piece[] => [
  tube("white", R, 1.4, FIRST, { rings: [1.42, 4.6, 13.4, 14.4, 20.4, FIRST - 0.02], welds: [9] }),
  floor(R, 1.4),
  ...engineRing(4, 0.95, 0, 0.55, 1.9, 0),
];

const booster = (): Piece[] => [
  tube("white", BOOST_R, 1.2, 12.55, { segs: 24, rings: [1.22, 2.35, 12.2, 12.53], welds: [7.2] }),
  nose("white", BOOST_R, 12.55, BOOST, 0.95, { segs: 24 }),
  { kind: "lathe", material: "soot", segs: 24, under: true, profile: [[0, 1.2], [BOOST_R, 1.2]] },
  ...merlin([0, 0], 0, 0.55, 1.9),
];

const second = (): Piece[] => [
  tube("white", R, 0, SECOND, { rings: [0.02, 2.2, 9.6, 9.9, SECOND - 0.32, SECOND - 0.02] }),
  floor(R, 0),
  ...merlin([0, 0], 0, 0.6, 1.7).map((piece) => ({ ...piece, only: "mesh" as const })),
];

/** A steadying panel folded against the fairing, its foot standing off the hull. */
function panel(az: number): Piece {
  const f = radial(deg(az));
  return strut("engine-pale", pointOf(f, FAIRING_R + 0.42, 5.1), pointOf(f, FAIRING_R + 0.16, 7.1), 1.7, 0.14, { plain: false });
}

function fairing(): Piece[] {
  const [wide, low, high] = [2.3, 9.4, FAIRING];
  return [
    { kind: "lathe", material: "white", segs: 40, body: true, outline: true, profile: [[R, 0], [R, 0.35], [FAIRING_R, wide], [FAIRING_R, low], [1.55, 10.5], [0.86, 11.9], [NECK, high]], rings: [0.35, wide, low - 0.3, low], welds: [7.6] },
    floor(R, 0),
    ...QUARTERS.map(panel),
    ...QUARTERS.map((az) => strut("dark", pointOf(radial(deg(az + 45)), FAIRING_R + 0.16, 8), pointOf(radial(deg(az + 45)), FAIRING_R + 0.12, 9.1), 0.26, 0.26)),
  ];
}

function tower(): Piece[] {
  const nozzle = (y: number, az: number, out: number, exit: number, long: number): Piece => {
    const f = radial(deg(az));
    return strut("dark", pointOf(f, 0.24, y + long * 0.7), pointOf(f, out, y), exit, exit);
  };
  return [
    { kind: "lathe", material: "white", segs: 24, body: true, outline: true, profile: [[NECK, 0], [0.34, 0.12], [0.34, 2.9], [0.27, 3], [0.27, 4.9], [0.2, 5.05], [0.2, 6.1], [0.001, TOWER]], rings: [0.12, 2.9, 4.9] },
    ...[0, 90, 180, 270].map((az) => nozzle(2, az, 0.72, 0.36, 0.7)),
    ...QUARTERS.map((az) => nozzle(3.6, az, 0.62, 0.3, 0.6)),
    ...[0, 60, 120, 180, 240, 300].map((az) => nozzle(4.9, az, 0.42, 0.14, 0.4)),
  ];
}

const painted = (part: string) => ({ file: `long-march-2f-${part}.glb`, credit: null });
export const LONG_MARCH_2F_BUILDS: readonly StackBuild[] = [
  {
    rocket: "long-march-2f",
    variant: "cz-2f",
    drawnFrom: "This package's code, from the sourced whole, stages, boosters and widths; the fairing's and the escape tower's outlines and their share of what the whole leaves, the boosters' place, the engines' size, the paint and the small parts of the painted look's own models are judged from photographs. No licensed model is used, and no name, flag or mark is drawn.",
    parts: [
      { slot: "first-stage", kind: "first-stage", name: "First stage, Long March 2F", height: FIRST, diameter: R * 2, top: [FIRST, R * 2], painted: painted("first-stage"), pieces: firstStage },
      ...QUARTERS.map((az, i) => ({ slot: `booster-${i + 1}`, kind: "liquid-booster" as const, name: `Booster ${i + 1}, Long March 2F`, height: BOOST, diameter: BOOST_R * 2, place: { x: OFF * Math.sin(deg(az)), z: OFF * Math.cos(deg(az)) }, sourcedDiameter: LONG_MARCH_2F_BOOSTER_DIAMETER, painted: painted("booster"), pieces: booster })),
      { slot: "second-stage", kind: "second-stage", name: "Second stage, Long March 2F", height: SECOND, diameter: R * 2, bottom: [0, R * 2], top: [SECOND, R * 2], painted: painted("second-stage"), pieces: second },
      { slot: "fairing", kind: "fairing", name: "Fairing over the Shenzhou, Long March 2F", height: FAIRING, diameter: FAIRING_R * 2, bottom: [0, R * 2], top: [FAIRING, NECK * 2], sourcedDiameter: LONG_MARCH_2F_FAIRING_DIAMETER, painted: painted("fairing"), pieces: fairing },
      { slot: "escape-tower", kind: "tower", name: "Escape tower, Long March 2F", height: TOWER, diameter: NECK * 2, bottom: [0, NECK * 2], sourcedDiameter: blank("No source read here gives it."), painted: painted("escape-tower"), pieces: tower },
    ],
  },
];
