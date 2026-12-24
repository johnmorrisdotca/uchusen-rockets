// The Delta II 7925-9.5 from a table of numbers: the lengths and widths are sourced, and the fairing's outline is the planner's guide's drawing. The interstage is what the whole leaves. Where the motors stand and the engines' size are judged from the guide's figures.
import { DELTA_II_FAIRING_DIAMETER, DELTA_II_KICK_DIAMETER, DELTA_II_MOTOR_DIAMETER } from "../data/deltaii.ts";
import { blank } from "../data/types.ts";
import { deg } from "../framing.ts";
import { merlin } from "./falcon.ts";
import { shell } from "./h2a.ts";
import { floor, raceway, tube } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const WHOLE = 38.9;
const R = 2.44 / 2;
const FIRST = 26.1;
const SECOND = 6;
const KICK = 2.032;
const FAIRING = 8.488;
const INTERSTAGE = Math.round((WHOLE - FIRST - FAIRING) * 1000) / 1000;
const MOTOR = 13;
const MOTOR_R = 1.016 / 2;
const OFF = R + MOTOR_R + 0.13;

const firstStage = (): Piece[] => [
  tube("steel", R, 1.55, FIRST, { rings: [1.57, 2.6, 17.6, 18.5, 24.2, FIRST - 0.02], welds: [9.6, 14] }),
  floor(R, 1.55),
  ...merlin([0, 0], 0, 0.72, 2),
  raceway("white", R, 2.8, 25.6, 20, 0.22, 0.14),
  raceway("white", R, 2.8, 25.6, 200, 0.22, 0.14),
];

const motor = (): Piece[] => [
  { kind: "lathe", material: "white", segs: 20, body: true, outline: true, profile: [[MOTOR_R, 0.95], [MOTOR_R, 11.35], [0.1, 12.9], [0.001, MOTOR]], rings: [0.97, 11.35], welds: [6.2] },
  { kind: "lathe", material: "soot", segs: 20, under: true, profile: [[0, 0.95], [MOTOR_R, 0.95]] },
  ...merlin([0, 0], 0, 0.36, 1.2),
];

const second = (): Piece[] => [
  { kind: "lathe", material: "steel", segs: 32, under: true, outline: true, profile: [[0.45, 2.2], [0.86, 2.6], [0.86, 4], [0.7, 4.15]], rings: [2.6, 4] },
  tube("engine-pale", 1.18, 4.15, INTERSTAGE, { segs: 32, under: true }),
  { kind: "lathe", material: "engine-pale", segs: 32, body: true, outline: true, profile: [[1.18, INTERSTAGE], [0.62, 5.4], [0.62, SECOND]], rings: [5.4, SECOND - 0.02] },
  ...merlin([0, 0], 0.15, 0.84, 2.3).map((piece) => ({ ...piece, under: true }) as Piece),
];

const kick = (): Piece[] => [
  { kind: "lathe", material: "white", segs: 28, body: true, outline: true, profile: [[0.3, 0.52], [0.5, 0.62], [1.245 / 2, 0.95], [1.245 / 2, 1.45], [0.48, 1.85], [0.25, KICK - 0.02], [0.001, KICK]], rings: [0.95, 1.45] },
  ...merlin([0, 0], 0, 0.36, 0.7),
];

const interstage = (): Piece[] => [tube("white", R, 0, INTERSTAGE, { rings: [0.02, 0.5, 2.4, INTERSTAGE - 0.02] }), floor(R, 0)];

/** The guide's profile drawing, turned from its station numbers in inches: a round nose, cones of 20 and 15 degrees, the middle and the 30 degree step to the foot. */
export const FAIRING_OUTLINE: [number, number][] = [
  [R - 0.001, 0],
  [R - 0.001, 3.157],
  [1.448, 3.553],
  [1.448, 5.585],
  [1.22, 6.438],
  [0.635, 8.044],
  [0.52, 8.25],
  [0.3, 8.42],
  [0.001, FAIRING],
];

const painted = (part: string) => ({ file: `delta-ii-${part}.glb`, credit: null });
export const DELTA_II_BUILDS: readonly StackBuild[] = [
  {
    rocket: "delta-ii",
    variant: "7925-95",
    drawnFrom: "This package's code, from the sourced whole, stages, motors and widths and the outline on the planner's guide's fairing drawing; the interstage is what the whole leaves, and the motors' place, the engines' size, the paint and the small parts of the painted look's own models are judged from the guide's figures and photographs. No licensed model is used, and no name, flag or mark is drawn.",
    parts: [
      { slot: "first-stage", kind: "first-stage", name: "First stage, Delta II", height: FIRST, diameter: R * 2, top: [FIRST, R * 2], painted: painted("first-stage"), pieces: firstStage },
      ...Array.from({ length: 9 }, (_, i) => ({ slot: `booster-${i + 1}`, kind: "solid-booster" as const, name: `GEM-40 motor ${i + 1}, Delta II`, height: MOTOR, diameter: MOTOR_R * 2, place: { x: OFF * Math.sin(deg(i * 40)), z: OFF * Math.cos(deg(i * 40)), y: 0.6 }, sourcedDiameter: DELTA_II_MOTOR_DIAMETER, painted: painted("motor"), pieces: motor })),
      { slot: "adapter", kind: "adapter", name: "Interstage, Delta II", height: INTERSTAGE, diameter: R * 2, bottom: [0, R * 2], top: [INTERSTAGE, R * 2], painted: painted("interstage"), pieces: interstage },
      { slot: "second-stage", kind: "second-stage", name: "Second stage, Delta II", height: SECOND, diameter: 2.36, bottom: [INTERSTAGE, R * 2], top: [SECOND, 1.24], sourcedDiameter: blank("No source read here gives the width of the ring it hangs from. Its fairing and its interstage are 2.44 m."), painted: painted("second-stage"), pieces: second },
      { slot: "third-stage", kind: "third-stage", name: "Star-48B third stage, Delta II", height: KICK, diameter: 1.245, bottom: [0, 1.24], top: [KICK, R * 2], sourcedDiameter: DELTA_II_KICK_DIAMETER, painted: painted("third-stage"), pieces: kick },
      { slot: "fairing", kind: "fairing", name: "9.5-foot fairing, Delta II", height: FAIRING, diameter: 2.896, bottom: [SECOND - INTERSTAGE + KICK, R * 2], sourcedDiameter: DELTA_II_FAIRING_DIAMETER, painted: painted("fairing"), pieces: () => shell(FAIRING_OUTLINE, [0.02, 3.157, 3.553, 5.585, 6.438], 1) },
    ],
  },
];
