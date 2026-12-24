// New Glenn from a table of numbers: the whole, the two stages and the width are sourced. The fairing is what the whole leaves; the flared aft section, the strakes and the paint are judged from photographs.
import { deg } from "../framing.ts";
import { shifted } from "./fleet/solids.ts";
import { brace, engineRing, fairingShell, fins, floor, skirt, tube } from "./kit.ts";
import { merlin } from "./falcon.ts";
import { type Piece, pointOf, radial } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const R = 3.5;
const FIRST = 57.5;
const SECOND = 23.4;
const FAIRING = 98 - FIRST - SECOND;

function firstStage(): Piece[] {
  const foot = 0.3;
  const aft = 10;
  const skirtFrom = FIRST - 8.8;
  return [
    { kind: "lathe", material: "black", segs: 40, body: true, outline: true, rings: [foot + 0.02, 4.5, aft], profile: [[4.3, foot], [4.3, 4.5], [R, aft]] },
    { kind: "lathe", material: "soot", segs: 32, under: true, only: "mesh", profile: [[4.15, 2.6], [4.15, foot]] },
    tube("white", R, aft, skirtFrom, { rings: [skirtFrom - 0.02], welds: [17, 24, 31, 38] }),
    floor(4.15, 2.6),
    ...skirt("black", R, skirtFrom, FIRST, { rings: [FIRST - 0.02] }),
    ...merlin([0, 0], 0, 0.95, 3.6),
    ...engineRing(6, 2.3, 0, 0.95, 3.6, 30),
    ...fins("black", R, [90, 270], [[0, 6.2], [1.25, 7.2], [1.75, 9.4], [1.75, 17.4], [1.35, 20], [0, 24.6]], 0.5),
    ...[45, 135, 225, 315].map((az): Piece => ({ kind: "plate", material: "fin-dark", frame: { o: [R * Math.sin(deg(az)), skirtFrom + 2, R * Math.cos(deg(az))], u: [Math.sin(deg(az)), 0, Math.cos(deg(az))], v: [0, 1, 0], w: [Math.cos(deg(az)), 0, -Math.sin(deg(az))] }, outline: [[0, 0], [1, 0], [1, 2.6], [0, 2.6]], thickness: 1.9, plain: false })),
  ];
}

/** How far out its feet stand and how high its engines are held over them, judged from pictures of its landings. */
export const NEW_GLENN_FOOT = 9.2;
export const NEW_GLENN_LIFT = 0.9;
export const NEW_GLENN_FIRST = FIRST;

/** How far a leg and the brace over it turn as they come down, degrees. */
const [LEG_TURNS, BRACE_TURNS] = [104.3, 137.5];

/** The first stage as it comes down: its six legs lie along the hull until they are needed. */
export function newGlennFlying(): Piece[] {
  const out = firstStage();
  // the same legs as below, turned up about their upper ends
  for (const [from, long, width, turns] of [[0.7, 5.06, 0.9, LEG_TURNS], [4.9, 7.26, 0.35, BRACE_TURNS]] as const)
    for (let i = 0; i < 6; i++) {
      const frame = radial(deg(i * 60 + 30));
      out.push({ ...brace("white", [4.4, from, i * 60 + 30], [4.4, from + long, i * 60 + 30], width), move: { name: "legs", pivot: pointOf(frame, 4.3, from), axis: frame.w, range: [0, turns] } });
    }
  return out;
}

/** The first stage on its six legs. */
export function newGlennLanded(): Piece[] {
  const out = shifted(firstStage(), 0, NEW_GLENN_LIFT, 0);
  for (let i = 0; i < 6; i++) {
    const az = i * 60 + 30;
    out.push(brace("white", [4.3, NEW_GLENN_LIFT + 0.7, az], [NEW_GLENN_FOOT, 0.35, az], 0.9), brace("white", [4.3, NEW_GLENN_LIFT + 4.9, az], [NEW_GLENN_FOOT, 0.45, az], 0.35));
  }
  return out;
}

function secondStage(): Piece[] {
  return [
    tube("white", R, 0, SECOND, { rings: [0.02, SECOND - 0.02], welds: [SECOND * 0.4, SECOND * 0.7] }),
    floor(R, 0),
    { kind: "lathe", material: "soot", segs: 30, under: true, only: "mesh", profile: [[0, 0.1], [R * 0.95, 0.1]] },
    ...merlin([1.5, 0], -0.05, 0.9, 2.6).map((piece) => ({ ...piece, only: "mesh" as const })),
    ...merlin([-1.5, 0], -0.05, 0.9, 2.6).map((piece) => ({ ...piece, only: "mesh" as const })),
  ];
}

const painted = (part: string) => ({ file: `new-glenn-${part}.glb`, credit: null });

export const NEW_GLENN_BUILDS: readonly StackBuild[] = [
  {
    rocket: "new-glenn",
    variant: "7x2",
    drawnFrom: "This package's code, from the sourced whole, stages and width; the fairing is what the whole leaves, and the flared aft section, the strakes, the paint and the small parts of the painted look's own model are judged from photographs. No licensed model is used, and no name or mark is drawn.",
    parts: [
      { slot: "first-stage", kind: "first-stage", name: "First stage, New Glenn", height: FIRST, diameter: R * 2, top: [FIRST, R * 2], painted: painted("first-stage"), pieces: firstStage },
      { slot: "second-stage", kind: "second-stage", name: "Second stage, New Glenn", height: SECOND, diameter: R * 2, bottom: [0, R * 2], top: [SECOND, R * 2], painted: painted("second-stage"), pieces: secondStage },
      { slot: "fairing", kind: "fairing", name: "Fairing, New Glenn", height: FAIRING, diameter: R * 2, bottom: [0, R * 2], painted: painted("fairing"), pieces: () => fairingShell("white", R, FAIRING, FAIRING * 0.5, 1.12) },
    ],
  },
];
