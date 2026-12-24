// A drone ship's deck, a landing pad, and a Falcon 9 first stage standing on them with its legs out. The deck's and the pad's sizes are sourced where the data says so; hull, equipment and legs are judged from photographs.
import { blank } from "../data/types.ts";
import { deg } from "../framing.ts";
import { falconFirstStageBare, FALCON_DRAWS } from "./falcon.ts";
import { brace } from "./kit.ts";
import type { MaterialName } from "./materials.ts";
import { shifted } from "./fleet/solids.ts";
import { type Frame, type Piece, type Plate, strut, type Vec3 } from "./pieces.ts";
import type { StackBuild, StackPart } from "./stacks.ts";

const DECK_L = 91.44;
const DECK_W = 51.82;
const HULL_W = 30.5;
const HULL_H = 6;
const DECK_T = 0.8;
const DECK_TOP = HULL_H + DECK_T;
const PAD_R = 85.95 / 2;
const PAD_T = 0.4;
/** How far out the feet stand, and how high the engines are held over them. */
const FOOT = 10.2;
const LIFT = 2;
const STAGE_H = FALCON_DRAWS["block-5"].first.height;

const FLAT = (y: number): Frame => ({ o: [0, y, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, 1, 0] });
/** Seen from the side: x along the ship, y up. */
const SIDE = (z: number): Frame => ({ o: [0, 0, z], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] });
const box = (material: MaterialName, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, plain = true): Plate => ({ kind: "plate", material, frame: FLAT((y0 + y1) / 2), outline: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], thickness: y1 - y0, plain });
const disc = (material: MaterialName, r: number, r0: number, y: number): Piece => ({ kind: "lathe", material, segs: 72, body: true, profile: [[r, y], [r0, y]] });

/** The platform: as wide as the wings reach amidships, cut back to the hull towards each end. */
const WING = 21;
const TIP = 33;
const platform = (l: number, w: number, h: number, wing: number, tip: number): [number, number][] => [[-l, -h], [-tip, -h], [-wing, -w], [wing, -w], [tip, -h], [l, -h], [l, h], [tip, h], [wing, w], [-wing, w], [-tip, h], [-l, h]];

function deck(): Piece[] {
  const L = DECK_L / 2;
  const W = DECK_W / 2;
  const h = HULL_W / 2;
  const out: Piece[] = [
    // the barge, its ends raked up from the water
    { kind: "plate", material: "black", frame: SIDE(0), outline: [[-L + 6, 0], [L - 6, 0], [L, 3.6], [L, HULL_H], [-L, HULL_H], [-L, 3.6]], thickness: HULL_W },
    { kind: "plate", material: "soot", frame: FLAT(HULL_H + DECK_T / 2), outline: platform(L, W, h, WING, TIP), thickness: DECK_T },
    // the plain ring: no mark, no name
    disc("white", 18.5, 17.5, DECK_TOP + 0.03),
  ];
  for (const z of [1, -1]) {
    // the wings' yellow edge, and what holds them up
    const edge = (a: Vec3, b: Vec3): Plate => strut("yellow", a, b, 0.4, 0.16);
    const y = DECK_TOP + 0.06;
    out.push(edge([-WING, y, z * (W - 0.2)], [WING, y, z * (W - 0.2)]));
    for (const side of [1, -1]) out.push(edge([side * WING, y, z * (W - 0.2)], [side * TIP, y, z * (h - 0.1)]));
    for (const x of [-16, -8, 0, 8, 16]) out.push(strut("black", [x, 2.2, z * h], [x, HULL_H - 0.2, z * (W - 1.5)], 0.5, 0.5));
  }
  // at each end a blast wall leaning over, and behind it the containers, the generators and the dish under its dome; a thruster at every corner
  for (const side of [1, -1]) {
    out.push({ kind: "plate", material: "black", frame: SIDE(0), outline: [[side * (TIP + 0.4), DECK_TOP], [side * (TIP + 1), DECK_TOP], [side * (TIP + 3.2), DECK_TOP + 4], [side * (TIP + 2.6), DECK_TOP + 4]], thickness: 25 });
    const x = (from: number, to: number): [number, number] => (side > 0 ? [from, to] : [-to, -from]);
    const near = x(TIP + 4, TIP + 6.4);
    const far = x(TIP + 7.4, TIP + 9.8);
    out.push(box("white", ...near, -12, 0, DECK_TOP, DECK_TOP + 2.6), box("white", ...near, 1, 7, DECK_TOP, DECK_TOP + 2.6), box("yellow", ...near, 8.2, 11.4, DECK_TOP, DECK_TOP + 2.2));
    out.push(box("hull-orange-worn", ...far, -11, -5, DECK_TOP, DECK_TOP + 2.4), box("yellow", ...far, -4, -1.4, DECK_TOP, DECK_TOP + 2), box("hull-orange-worn", ...far, 0, 4.4, DECK_TOP, DECK_TOP + 2.4), box("blue", ...far, 5.4, 8, DECK_TOP, DECK_TOP + 2));
    out.push({ kind: "lathe", material: "white", at: [side * (TIP + 8.6), 10], segs: 16, profile: [[0.9, DECK_TOP], [0.9, DECK_TOP + 1.7], [0.78, DECK_TOP + 2.25], [0.45, DECK_TOP + 2.6], [0.001, DECK_TOP + 2.72]] });
    for (const z of [1, -1]) {
      const at = z * (h + 1.6);
      const end = side * (TIP + 6);
      out.push(box("dark", ...x(TIP + 2.4, TIP + 7), Math.min(z * h, z * (h + 3)), Math.max(z * h, z * (h + 3)), HULL_H - 0.6, HULL_H - 0.2));
      // drawn up out of the water, lying along the side
      out.push(strut("blue", [end, HULL_H + 0.8, at], [end + side * 5.4, HULL_H + 1.5, at], 1, 1));
      out.push({ kind: "lathe", material: "blue", at: [end, at], segs: 14, profile: [[0.9, HULL_H - 0.2], [0.9, HULL_H + 1.7], [0.5, HULL_H + 2.1], [0.001, HULL_H + 2.1]] });
      out.push({ kind: "plate", material: "blue", frame: { o: [end + side * 5.6, HULL_H + 1.5, at], u: [0, 0, 1], v: [0, 1, 0], w: [1, 0, 0] }, outline: Array.from({ length: 12 }, (_, i) => [1.3 * Math.cos(deg(i * 30)), 1.3 * Math.sin(deg(i * 30))] as const), thickness: 0.9 });
    }
  }
  return out;
}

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
const SHIP_FROM = "This package's code. Its deck's size is the first barge's, in its article; hull, wings, walls and equipment are judged from photographs. No name, mark or logo is drawn. The stage on it is Stanley Creative's Falcon 9 in the painted look, changed by this package: legs down, and the soot of a flight.";

export const DRONESHIP_BUILDS: readonly StackBuild[] = ["ocisly", "jrti", "asog"].map((variant) => ({
  rocket: "droneship",
  variant,
  drawnFrom: SHIP_FROM,
  parts: [{ slot: "deck", kind: "deck", name: "Deck and hull", height: DECK_TOP, diameter: DECK_L, sourcedDiameter: NONE, pieces: deck }, standing(DECK_TOP)],
}));

export const LANDING_ZONE_BUILDS: readonly StackBuild[] = ["lz-1", "lz-4"].map((variant) => ({
  rocket: "landing-zone",
  variant,
  drawnFrom: "This package's code, a plain round pad at the size the source gives for the Cape's; the stage's legs are judged from photographs. No mark is drawn. The stage is Stanley Creative's Falcon 9 in the painted look, changed by this package: legs down, and the soot of a flight.",
  parts: [{ slot: "pad", kind: "deck", name: "Landing pad", height: PAD_T, diameter: PAD_R * 2, ...(variant === "lz-4" ? { sourcedDiameter: NONE } : {}), pieces: pad }, standing(PAD_T)],
}));
