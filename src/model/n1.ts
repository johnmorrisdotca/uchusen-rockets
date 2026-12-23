// The N1 from a table of numbers: the five blocks' lengths and widths and the whole are sourced, and so are the engine counts and the two rings of Block A's thirty. The lower three blocks narrow as one cone, each to the next one's width, with an open truss between them. The shroud stands on Block V and hides Blocks G and D; its width is sourced and its length is what the whole leaves. The truss heights, the shroud's cones and the escape tower are judged from photographs.
import { FUTURE_STAGE_LENGTHS } from "../data/future-lengths.ts";
import { N1_DIAMETERS, N1_PAYLOAD_DIAMETER } from "../data/n1.ts";
import { merlin } from "./falcon.ts";
import { brace, engineRing, floor, nose, taper, tube } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const N1 = FUTURE_STAGE_LENGTHS.n1;
const A = N1.parts["block-a"].value ?? 0;
const B = N1.parts["block-b"].value ?? 0;
const V = N1.parts["block-v"].value ?? 0;
const G = N1.parts["block-g"].value ?? 0;
const D = N1.parts["block-d"].value ?? 0;
const WHOLE = N1.height.value ?? 0;
/** The shroud's foot is on Block V, this far below its joint with Block D. */
const NEST = G + D;
const PAYLOAD = Math.round((WHOLE - A - B - V) * 1000) / 1000;
const RA = (N1_DIAMETERS["block-a"].value ?? 0) / 2;
const RB = (N1_DIAMETERS["block-b"].value ?? 0) / 2;
const RV = (N1_DIAMETERS["block-v"].value ?? 0) / 2;
const RG = (N1_DIAMETERS["block-g"].value ?? 0) / 2;
const RD = (N1_DIAMETERS["block-d"].value ?? 0) / 2;
const RS = (N1_PAYLOAD_DIAMETER.value ?? 0) / 2;

/** A block that narrows from its foot to the next block's width, its engines inside an open skirt, with an open truss `truss` metres tall at its top. */
function block(r: number, height: number, next: number, engines: number, truss: number, bays: number): Piece[] {
  const at = (y: number) => r + ((next - r) * y) / height;
  const deck = height - truss;
  const out: Piece[] = [
    taper("white", r, 0, at(deck), deck, { rings: [engines, deck - 0.02] }),
    { kind: "lathe", material: "soot", segs: 40, under: true, only: "mesh", profile: [[at(engines) * 0.98, engines], [r * 0.98, 0]] },
    floor(at(engines) * 0.98, engines),
  ];
  if (!truss) return out;
  out.push(nose("white", at(deck), deck, deck + truss * 0.35, 1), { kind: "lathe", material: "white", segs: 40, body: true, outline: true, profile: [[next * 0.93, height - 0.35], [next, height - 0.35], [next, height]] });
  const step = 360 / bays;
  for (let i = 0; i < bays; i++) for (const way of [1, -1]) out.push(brace("white", [at(deck) - 0.15, deck, i * step], [next - 0.15, height - 0.2, (i + way) * step], 0.22));
  return out;
}

const blockA = (): Piece[] => [...block(RA, A, RB, 3, 6.6, 24), ...engineRing(24, RA * 0.82, 0, 0.8, 2.6), ...engineRing(6, RA * 0.4, 0, 0.8, 2.6, 30)];
const blockB = (): Piece[] => [...block(RB, B, RV, 2.4, 4.4, 20), ...engineRing(8, RB * 0.7, 0, 0.75, 2.2)];
const blockV = (): Piece[] => [...block(RV, V, RS, 1.8, 0, 0), taper("white", RS, V, RG, V), ...engineRing(4, RV * 0.5, 0, 0.6, 1.6)];
const blockG = (): Piece[] => [tube("white", RG, 1.2, G, { rings: [1.22, G - 0.02] }), floor(RG, 1.2), taper("white", RG, G, RD, G), ...merlin([0, 0], 0, 0.45, 1.2)];
const blockD = (): Piece[] => [tube("steel", RD, 1, D, { rings: [1.02, D - 0.02] }), floor(RD, 1), ...merlin([0, 0], 0, 0.4, 1.2)];

/** The shroud and the escape tower, from the shroud's foot up. */
function payload(): Piece[] {
  const out: Piece[] = [
    tube("white", RS, 0, 19.2, { rings: [0.02, 9.6, 19.2] }),
    { kind: "lathe", material: "soot", segs: 40, under: true, only: "mesh", profile: [[RS * 0.98, 19.2], [RS * 0.98, 0]] },
    taper("white", RS, 19.2, 1.5, 27.2, { rings: [27.2] }),
    taper("white", 1.5, 27.2, 1.15, 32, { rings: [32] }),
    taper("white", 1.15, 32, 0.45, 33.4),
    tube("white", 0.45, 33.4, 36.8, { segs: 24 }),
    taper("white", 0.45, 36.8, 0.55, 37, { segs: 24 }),
    tube("white", 0.55, 37, 40.6, { segs: 24, rings: [37.02, 40.58] }),
    taper("white", 0.55, 40.6, 0.32, 41.2, { segs: 24 }),
    tube("white", 0.32, 41.2, 42.4, { segs: 24 }),
    { kind: "lathe", material: "white", segs: 24, body: true, outline: true, profile: [[0.32, 42.4], [0.42, 42.5], [0.42, PAYLOAD - 0.02], [0.001, PAYLOAD]] },
  ];
  // the escape motor's nozzles, a ring of eight round its foot
  for (let i = 0; i < 8; i++) out.push(brace("dark", [0.5, 37.1, i * 45 + 22.5], [0.85, 36.3, i * 45 + 22.5], 0.34));
  return out;
}

const painted = (part: string) => ({ file: `n1-${part}.glb`, credit: null });

const stage = (slot: string, kind: "first-stage" | "second-stage" | "third-stage" | "fourth-stage" | "fifth-stage", name: string, height: number, r: number, next: number, key: keyof typeof N1_DIAMETERS, pieces: () => Piece[]) => ({
  slot,
  kind,
  name,
  height,
  diameter: r * 2,
  ...(kind === "first-stage" ? {} : { bottom: [0, r * 2] as [number, number] }),
  top: [height, next * 2] as [number, number],
  sourcedDiameter: N1_DIAMETERS[key],
  painted: painted(slot),
  pieces,
});

export const N1_BUILDS: readonly StackBuild[] = [
  {
    rocket: "n1",
    variant: "n1",
    drawnFrom: "This package's code, from the sourced blocks' lengths and maximum widths and the sourced whole. The lower three blocks make one cone, as their sources say: each narrows evenly from its maximum width to the next block's, and Block V to the shroud's. An open truss joins Blocks A and B and Blocks B and V. The shroud is as wide as its page says, stands on Block V and covers Blocks G and D. The payload, its shroud and the escape tower are not given apart, so they are one part, an estimate, what the whole leaves above Block V. The truss heights, the shroud's cones and the tower are judged from photographs. Block A has thirty engines in two rings, twenty-four and six, as its page says; the engines' size is not sourced, and the paint and small parts of the painted look's own model are judged from photographs. No licensed model is used, and no name or mark is drawn.",
    parts: [
      stage("first-stage", "first-stage", "Block A, N1", A, RA, RB, "block-a", blockA),
      stage("second-stage", "second-stage", "Block B, N1", B, RB, RV, "block-b", blockB),
      stage("third-stage", "third-stage", "Block V, N1", V, RV, RG, "block-v", blockV),
      stage("fourth-stage", "fourth-stage", "Block G, N1", G, RG, RD, "block-g", blockG),
      stage("fifth-stage", "fifth-stage", "Block D, N1", D, RD, RD, "block-d", blockD),
      { slot: "payload", kind: "payload", name: "Payload, shroud and escape tower, not given apart, N1", height: PAYLOAD, diameter: RS * 2, bottom: [NEST, RD * 2], sourcedDiameter: N1_PAYLOAD_DIAMETER, painted: painted("payload"), pieces: payload },
    ],
  },
];
