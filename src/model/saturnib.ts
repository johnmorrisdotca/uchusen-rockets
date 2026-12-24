// Saturn IB from a table of numbers: the lengths are worked from the stations of NASA's flight manual, and the widths are its. The Apollo spacecraft and its adapter are the Saturn V entry's plain shapes. How the foot is arranged and where the paint runs are judged from photographs.
import { deg } from "../framing.ts";
import { merlin } from "./falcon.ts";
import { engineRing, fins, floor, stripes, taper, tube } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import { SATURN_V_BUILDS } from "./saturn.ts";
import type { StackBuild, StackPart } from "./stacks.ts";

const IN = 0.0254;
const JOINT = 962.304 * IN;
const FIRST = 1186.804 * IN;
const SECOND = (1662.859 - 1186.804) * IN;
/** How far the J-2 hangs below the second stage's joint, inside the interstage. */
const NEST = 5.6;
const R = 6.61 / 2;
const TANKS = 6.52 / 2;
const TAIL = (22.8 * 0.3048) / 2;
const SPAN = 12.41 / 2;
const SMALL = (70 * IN) / 2;
const EXIT = (45.62 * IN) / 2;

function firstStage(): Piece[] {
  const [foot, tail, tanks, beam] = [1.9, 5.2, 5.85, 23.45];
  const out: Piece[] = [
    tube("white", TAIL, foot, tail, { rings: [foot + 0.02, 2.9, tail - 0.02] }),
    taper("white", TAIL, tail, 2.9, tanks),
    floor(TAIL, foot),
    tube("white", 1.33, tanks, beam, { outline: false }),
    tube("white", R, beam, FIRST, { rings: [beam + 0.02, JOINT, FIRST - 0.02] }),
    { kind: "lathe", material: "soot", segs: 32, under: true, profile: [[1, beam], [R, beam]] },
  ];
  for (let i = 0; i < 8; i++) {
    const a = deg(i * 45 + 22.5);
    const at: [number, number] = [(TANKS - SMALL) * Math.sin(a), (TANKS - SMALL) * Math.cos(a)];
    out.push({ kind: "lathe", material: "white", at, segs: 20, body: true, outline: true, profile: [[0.3, tanks - 0.35], [0.66, tanks - 0.15], [SMALL, tanks + 0.35], [SMALL, beam]], rings: [8.2], welds: [14.2, 18.9] });
  }
  out.push(...fins("white", TAIL, [0, 45, 90, 135, 180, 225, 270, 315], [[0, 3], [SPAN - TAIL - 0.15, 1.75], [SPAN - TAIL, 1.8], [SPAN - TAIL, 2.6], [1.05, 5.1], [0, 6.4]], 0.24));
  out.push(...engineRing(4, 0.813, 0.35, EXIT, 2.188), ...engineRing(4, 2.413, 0, EXIT, 2.188, 45));
  return out;
}

function secondStage(): Piece[] {
  const top = NEST + SECOND;
  return [
    tube("white", R, NEST, top, { rings: [NEST + 0.02, NEST + 2.35, top - 3.1, top - 0.02], welds: [NEST + 5.35] }),
    ...stripes("black", R, NEST + 0.6, NEST + 2.35, [90, 270], 180),
    ...stripes("black", R, top - 1.3, top, [90, 270], 180),
    { kind: "lathe", material: "soot", segs: 32, under: true, only: "mesh", profile: [[1.05, 2.9], [1.9, NEST + 0.9], [R * 0.98, NEST + 1], [R * 0.98, NEST]] },
    ...merlin([0, 0], 0, 1.036, 3.383),
  ];
}

const APOLLO = ["adapter", "service-module", "capsule", "escape-tower"];
const apollo: readonly StackPart[] = (SATURN_V_BUILDS[0] as StackBuild).parts.filter((part) => APOLLO.includes(part.slot)).map((part) => ({ ...part, name: part.name.replace("Saturn V", "Saturn IB") }));

export const SATURN_IB_BUILDS: readonly StackBuild[] = [
  {
    rocket: "saturn-ib",
    variant: "skylab",
    drawnFrom: "This package's code, its lengths and widths from the stations of NASA's Skylab flight manual. The adapter, the Apollo spacecraft and the escape tower are the Saturn V entry's own parts. The arrangement of the foot, the paint and the small parts of the painted look's own models are judged from photographs. No licensed model shows it, and no flag or lettering is drawn.",
    parts: [
      { slot: "first-stage", kind: "first-stage", name: "S-IB, first stage with the interstage, Saturn IB", height: FIRST, diameter: SPAN * 2, top: [FIRST, R * 2], sourcedDiameter: { value: 12.41, source: "nasa-saturn-ib-manual", note: "40.7 feet across its fins; 21.4 feet across its tanks." }, painted: { file: "saturn-ib-first-stage.glb", credit: null }, pieces: firstStage },
      { slot: "second-stage", kind: "second-stage", name: "S-IVB, second stage, Saturn IB", height: NEST + SECOND, diameter: R * 2, bottom: [NEST, R * 2], top: [NEST + SECOND, R * 2], painted: { file: "saturn-ib-second-stage.glb", credit: null }, pieces: secondStage },
      ...apollo,
    ],
  },
];
