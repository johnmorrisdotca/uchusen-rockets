// A drone ship's deck, a landing pad, and a Falcon 9 first stage standing on them with its legs out. The hulls' and the pads' sizes are sourced where the data says so; the legs are judged from photographs.
import { blank } from "../data/types.ts";
import { deg } from "../framing.ts";
import { DRONESHIPS, HULL, SHIP_DECK } from "./droneship.ts";
import { falconFirstStageBare, FALCON_DRAWS } from "./falcon.ts";
import { brace } from "./kit.ts";
import type { MaterialName } from "./materials.ts";
import { shifted } from "./fleet/solids.ts";
import type { Frame, Piece, Plate } from "./pieces.ts";
import type { StackBuild, StackPart } from "./stacks.ts";

const PAD_R = 85.95 / 2;
const PAD_T = 0.4;
/** How far out the feet stand, and how high the engines are held over them. */
const FOOT = 10.2;
const LIFT = 2;
const STAGE_H = FALCON_DRAWS["block-5"].first.height;

const FLAT = (y: number): Frame => ({ o: [0, y, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, 1, 0] });
const box = (material: MaterialName, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, plain = true): Plate => ({ kind: "plate", material, frame: FLAT((y0 + y1) / 2), outline: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], thickness: y1 - y0, plain });
const disc = (material: MaterialName, r: number, r0: number, y: number): Piece => ({ kind: "lathe", material, segs: 72, body: true, profile: [[r, y], [r0, y]] });

function pad(): Piece[] {
  return [
    { kind: "lathe", material: "concrete", segs: 72, body: true, outline: true, profile: [[PAD_R, 0], [PAD_R, PAD_T], [0.001, PAD_T]], rings: [PAD_T] },
    disc("white", PAD_R * 0.62, PAD_R * 0.6, PAD_T + 0.03),
  ];
}

function landed(): Piece[] {
  const r = FALCON_DRAWS["block-5"].first.radius;
  const out: Piece[] = shifted(falconFirstStageBare("block-5"), 0, LIFT, 0);
  for (const az of [45, 135, 225, 315]) {
    // a leg down from its hinge, a telescope from the hull to near the foot, and the foot
    out.push(brace("black", [r + 0.1, LIFT + 1.7, az], [FOOT - 0.3, 0.3, az], 0.55));
    out.push(brace("black", [r + 0.1, LIFT + 5.75, az], [FOOT - 0.7, 0.6, az], 0.28));
    const a = deg(az);
    out.push(box("dark", FOOT * Math.sin(a) - 0.5, FOOT * Math.sin(a) + 0.5, FOOT * Math.cos(a) - 0.5, FOOT * Math.cos(a) + 0.5, 0, 0.2));
  }
  return out;
}

const LANDED_NAME = "First stage, Falcon 9 Block 5, landed with its legs out";
const NONE = blank("No source read here gives it.");
const standing = (y: number): StackPart => ({ slot: "landed", kind: "first-stage", name: LANDED_NAME, height: STAGE_H + LIFT, diameter: FOOT * 2, place: { x: 0, z: 0, y }, sourcedDiameter: NONE, painted: { file: "falcon-9-block-5-landed.glb", credit: "stanley-falcon-9" }, pieces: landed });
const SHIP_FROM = "This package's code. Its hull is the size its owner gives; the deck, walls and equipment are this ship's own, measured from photographs against that hull. No name, mark or logo is drawn. The stage on it is Stanley Creative's Falcon 9 in the painted look, changed by this package: legs down, and the soot of a flight.";

export const DRONESHIP_BUILDS: readonly StackBuild[] = (["ocisly", "jrti", "asog"] as const).map((variant) => ({
  rocket: "droneship",
  variant,
  drawnFrom: SHIP_FROM,
  parts: [{ slot: "deck", kind: "deck", name: "Deck and hull", height: SHIP_DECK, diameter: HULL.length, sourcedDiameter: NONE, pieces: DRONESHIPS[variant] }, standing(SHIP_DECK)],
}));

export const LANDING_ZONE_BUILDS: readonly StackBuild[] = ["lz-1", "lz-4"].map((variant) => ({
  rocket: "landing-zone",
  variant,
  drawnFrom: "This package's code, a plain round pad at the size the source gives for the Cape's; the stage's legs are judged from photographs. No mark is drawn. The stage is Stanley Creative's Falcon 9 in the painted look, changed by this package: legs down, and the soot of a flight.",
  parts: [{ slot: "pad", kind: "deck", name: "Landing pad", height: PAD_T, diameter: PAD_R * 2, ...(variant === "lz-4" ? { sourcedDiameter: NONE } : {}), pieces: pad }, standing(PAD_T)],
}));
