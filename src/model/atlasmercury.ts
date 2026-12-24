// The Atlas LV-3B from a table of numbers. The whole and the two widths are sourced; where the booster section ends, the cone, the side pods and the engines' size are judged from photographs. The capsule and the escape tower are the existing Mercury parts, which the registry adds.
import { merlin } from "./falcon.ts";
import { floor, raceway, taper, tube } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const R = 3.05 / 2;
const ACROSS = 4.88 / 2;
const ATLAS = 29.06 - 7.9;
const SECTION = 4.3;
/** How far the middle engine hangs below the body's joint, inside the booster section. */
const NEST = 3.95;
const BODY = ATLAS - SECTION + NEST;
const TOP = 1.78 / 2;
const OFF = 1.32;

function section(): Piece[] {
  const out: Piece[] = [tube("steel", R, 0.6, SECTION, { rings: [0.62, 2.5, SECTION - 0.02] }), floor(R, 0.95)];
  const round = ACROSS - OFF;
  for (const side of [-1, 1]) {
    out.push({ kind: "lathe", material: "steel", at: [side * (OFF + 0.036), 0], lean: [-side * 0.06, 0], segs: 28, body: true, outline: true, profile: [[round, 0.6], [round, 1.2], [0.5, 4.2], [0.001, SECTION]], rings: [0.62, 1.2] });
    out.push({ kind: "lathe", material: "soot", at: [side * OFF, 0], segs: 24, under: true, profile: [[0, 0.9], [round, 0.85]] });
    out.push(...merlin([side * OFF, 0], 0, 0.58, 1.9));
  }
  return out;
}

function body(): Piece[] {
  const [cone, ring] = [16.05, 19.65];
  return [
    tube("steel", R, NEST, cone, { rings: [NEST + 0.02], welds: [7, 10, 13] }),
    taper("steel", R, cone, TOP, ring, { rings: [cone, ring], welds: [18] }),
    taper("dark", TOP, ring, 0.95, BODY + 0.52),
    { kind: "lathe", material: "soot", segs: 28, under: true, profile: [[0.34, 1.7], [0.55, 2.6], [1.3, NEST - 0.05], [R, NEST]] },
    raceway("steel", R, NEST + 0.05, NEST + 4.1, 90, 0.55, 0.4),
    raceway("steel", R, NEST + 0.05, NEST + 6.6, 270, 0.55, 0.4),
    raceway("steel", R, NEST - 0.1, NEST + 0.95, 0, 0.42, 0.32),
    raceway("steel", R, NEST - 0.1, NEST + 0.95, 180, 0.42, 0.32),
    ...merlin([0, 0], 0, 0.6, 2.3),
  ];
}

export const ATLAS_LV_3B_BUILDS: readonly StackBuild[] = [
  {
    rocket: "atlas-lv-3b",
    variant: "mercury",
    drawnFrom: "This package's code for the Atlas, from the sourced whole and widths and the spacecraft's two lengths. The capsule and the escape tower are the existing Mercury parts: NASA's model of the capsule and this package's own tower in the painted look. The booster section's length, the cone, the pods, the engines' size and the bare steel are judged from photographs. No name or mark is drawn.",
    parts: [
      { slot: "booster-section", kind: "booster", name: "Booster section, Atlas LV-3B", height: SECTION, diameter: ACROSS * 2, top: [SECTION, R * 2], sourcedDiameter: { value: 4.88, source: "wikipedia-atlas-lv-3b", note: "16 feet over the fairings." }, painted: { file: "atlas-lv-3b-booster-section.glb", credit: null }, pieces: section },
      { slot: "first-stage", kind: "first-stage", name: "Atlas LV-3B, with the engine that burns all the way", height: BODY, diameter: R * 2, bottom: [NEST, R * 2], top: [BODY, 1.78], reach: { min: [-2, 0, -2], max: [2, BODY + 0.52, 2] }, painted: { file: "atlas-lv-3b-first-stage.glb", credit: null }, pieces: body },
    ],
  },
];
