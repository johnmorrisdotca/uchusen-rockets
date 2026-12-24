// The H-IIA 202 from a table of numbers: the whole, the stages, the boosters, the fairing and the widths are JAXA's. Where the boosters stand, the engines' size and the bands are judged from photographs and drawings.
import { H2A_FAIRING_DIAMETER, SRB_A_DIAMETER } from "../data/h2a.ts";
import { deg } from "../framing.ts";
import { merlin } from "./falcon.ts";
import { brace, floor, raceway, tube } from "./kit.ts";
import type { Lathe, Piece, Vec3 } from "./pieces.ts";
import type { StackBuild, StackPart } from "./stacks.ts";

const WHOLE = 53;
const R = 4 / 2;
const FIRST = 37.2;
const SECOND = 9.2;
const FAIRING = 12;
const SRB = 15.1;
export const SRB_R = 2.5 / 2;
/** How much of the second stage stands above the first. */
const SHOWS = WHOLE - FIRST - FAIRING;
const OFF = R + SRB_R + 0.3;

/** The struts that hold one booster at `az`: two long ones from the core's foot, and a short pair at the top. */
export const struts = (r: number, off: number, az: number): Piece[] =>
  [-1, 1].flatMap((side) => {
    const half = side * (Math.atan2(SRB_R * 0.9, off) * 180) / Math.PI;
    const out = Math.hypot(off, SRB_R * 0.9);
    return [brace("white", [r, 4.8, az + half * 1.35], [out, 13.3, az + half], 0.2), brace("white", [r, 13.6, az + half * 1.2], [out, 13.4, az + half], 0.16)];
  });

export const booster = (): Piece[] => [
  { kind: "lathe", material: "white", segs: 24, body: true, outline: true, profile: [[SRB_R, 1.7], [SRB_R, 13.4], [0.5, 14.8], [0.32, 15], [0.001, SRB]], rings: [1.72, 2.9, 13.4, 14.8], welds: [6.4, 10] },
  { kind: "lathe", material: "soot", segs: 24, under: true, profile: [[0, 1.7], [SRB_R, 1.7]] },
  ...merlin([0, 0], 0, 0.95, 1.9),
];

/** A fairing's shell from its outline, with the seam where its halves meet. `waist` is the point where a narrow foot ends, so that a drawing keeps the step. */
export function shell(profile: [number, number][], rings: number[], waist = 0): Piece[] {
  const seam = (a: number): Vec3[] => profile.map(([r, y]) => [r * 1.005 * Math.sin(a), y, r * 1.005 * Math.cos(a)] as Vec3);
  return [
    ...(waist ? [profile.slice(0, waist + 1), profile.slice(waist)] : [profile]).map((part): Lathe => ({ kind: "lathe", material: "white", segs: 40, body: true, outline: true, profile: part, rings })),
    floor(profile[0][0], 0),
    { kind: "lines", weight: "feature", paths: [seam(deg(90)), seam(deg(-90))] },
  ];
}

const firstStage = (): Piece[] => [
  tube("foam", R, 4, 31.4, { rings: [4.02, 6, 13.7, 23.5, 25.7, 30.8] }),
  tube("dark", R, 31.4, FIRST, { rings: [31.42, FIRST - 0.02] }),
  { kind: "lathe", material: "engine-pale", segs: 28, body: true, outline: true, profile: [[1.15, 2.3], [1.3, 2.7], [1.3, 4]], rings: [2.7] },
  floor(1.15, 2.3),
  { kind: "lathe", material: "soot", segs: 32, under: true, profile: [[1.3, 4], [R, 4]] },
  ...merlin([0, 0], 0.3, 0.88, 2.2),
  raceway("white", R, 4.4, 31, 38, 0.34, 0.3),
  raceway("white", R, 4.4, 31, 218, 0.34, 0.3),
  ...struts(R, OFF, 90),
  ...struts(R, OFF, 270),
];

/** The second stage: its engine and lower tank hang below `joint` and are seen only when the first stage has gone. */
export function second(height: number, shows: number): Piece[] {
  const joint = height - shows;
  const hidden: Piece[] = [
    { kind: "lathe", material: "foam", segs: 32, profile: [[0.6, joint - 3.2], [1.45, joint - 2.7], [1.6, joint - 1.9], [1.45, joint - 1], [1.4, joint]] },
    ...merlin([0, 0], 0, 0.85, height - shows - 3),
  ].map((piece) => ({ ...piece, under: true }) as Piece);
  return [
    ...hidden,
    tube("foam", R, joint, height, { rings: [joint + 0.02, joint + 0.55, height - 0.6, height - 0.02] }),
    floor(R, joint),
    raceway("white", R, joint + 0.2, height - 0.2, 38, 0.34, 0.2),
  ];
}

const painted = (part: string) => ({ file: `h2a-${part}.glb`, credit: null });
export const boosterPart = (rocket: string, slot: string, side: string, off: number, az: number): StackPart => ({ slot, kind: "solid-booster", name: `SRB-A, ${side}, ${rocket}`, height: SRB, diameter: SRB_R * 2, place: { x: off * Math.sin(deg(az)), z: off * Math.cos(deg(az)) }, sourcedDiameter: SRB_A_DIAMETER, painted: painted("srb"), pieces: booster });

export const H2A_BUILDS: readonly StackBuild[] = [
  {
    rocket: "h2a",
    variant: "202",
    drawnFrom: "This package's code, from JAXA's whole, stages, boosters, fairing and widths; the boosters' place and struts, the engines' size, the fairing's outline, the bands, the paint and the small parts of the painted look's own models are judged from photographs and drawings. No licensed model is used, and no name, flag or mark is drawn.",
    parts: [
      { slot: "first-stage", kind: "first-stage", name: "First stage, H-IIA", height: FIRST, diameter: R * 2, top: [FIRST, R * 2], painted: painted("first-stage"), pieces: firstStage },
      boosterPart("H-IIA", "srb-left", "left", OFF, 270),
      boosterPart("H-IIA", "srb-right", "right", OFF, 90),
      { slot: "second-stage", kind: "second-stage", name: "Second stage, H-IIA", height: SECOND, diameter: R * 2, bottom: [SECOND - SHOWS, R * 2], top: [SECOND, R * 2], painted: painted("second-stage"), pieces: () => second(SECOND, SHOWS) },
      { slot: "fairing", kind: "fairing", name: "4S fairing, H-IIA", height: FAIRING, diameter: 4.07, bottom: [0, R * 2], sourcedDiameter: H2A_FAIRING_DIAMETER, painted: painted("fairing"), pieces: () => shell([[R, 0], [4.07 / 2, 0.2], [4.07 / 2, 7.7], [0.72, 11.3], [0.45, 11.8], [0.001, FAIRING]], [0.2, 3.9, 7.7, 11.3]) },
    ],
  },
];
