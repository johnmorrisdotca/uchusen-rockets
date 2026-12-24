// New Shepard from a table of numbers: the whole and the width are sourced. Where the capsule begins, the ring fin, the fins, the legs and the windows are judged from photographs.
import { blank } from "../data/types.ts";
import { deg } from "../framing.ts";
import { merlin } from "./falcon.ts";
import { brace, fins, floor, raceway, skirt } from "./kit.ts";
import { type Piece, pointOf, radial, strut, type Vec3 } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const WHOLE = 19.2;
const CAPSULE = 3.4;
const BOOSTER = WHOLE - CAPSULE;
const R = 1.85;
const CAP_R = 3.81 / 2;
/** How far the hull's foot stands off the ground on its legs. */
const UP = 1.55;
const REACH = 2.62;
const OVER_FINS = blank("No source read here gives the width over its fins. The rocket is 3.81 m across.");

function booster(landed: boolean): Piece[] {
  const up = landed ? UP : 0;
  const [body, gap] = [13.45 + up, 14 + up];
  const out: Piece[] = [
    { kind: "lathe", material: "white", segs: 40, body: true, outline: true, profile: [[1, up + 0.28], [1.45, up + 0.42], [1.72, up + 0.75], [R, up + 1.5], [R, body]], rings: [up + 1.5, body - 0.02], welds: [up + 4.4, up + 7.6, up + 10.4] },
    floor(1, up + 0.28),
    { kind: "lathe", material: "dark", segs: 32, body: true, outline: true, profile: [[1.62, body], [1.62, gap + 0.5], [1.5, up + BOOSTER - 0.12], [0.001, up + BOOSTER - 0.12]] },
    ...skirt("white", 2.18, gap + 0.05, up + BOOSTER, { rings: [gap + 0.07, up + BOOSTER - 0.02] }),
    ...fins("white", R, [0, 90, 180, 270], [[0, up + 1], [0.7, up + 1.15], [0.7, up + 2.25], [0, up + 3.3]], 0.36),
    ...[0, 90, 180, 270].map((az) => raceway("white", R, up + 3.4, body - 0.1, az, 0.32, 0.14)),
    ...merlin([0, 0], up, 0.52, 1.2),
  ];
  for (let i = 0; i < 8; i++) {
    const az = i * 45 + 22.5;
    const f = radial(deg(az));
    out.push(strut("white", pointOf(f, 1.68, body + 0.12), pointOf(f, landed ? 2.63 : 1.74, landed ? body + 0.35 : gap - 0.05), 0.85, 0.07));
  }
  for (const az of [45, 135, 225, 315]) {
    const f = radial(deg(az));
    const at = (r: number, y: number): Vec3 => pointOf(f, r, y);
    if (landed) {
      out.push(strut("white", at(1.8, up + 1.55), at(2.95, up + 1.75), 0.32, 0.24), strut("white", at(2.95, up + 1.9), at(3.05, 0), 0.26, 0.24), brace("dark", [1.8, up + 3, az], [2.95, up + 1.75, az], 0.09));
    } else out.push(strut("white", at(R + 0.05, 1), at(R + 0.05, 4.9), 0.58, 0.18));
  }
  return out;
}

/** A window's outline on the skin, `half` metres either side of its middle. */
const SHAPE: readonly (readonly [number, number])[] = [[1.62, 0], [1.84, 0.12], [CAP_R, 0.32], [1.86, 0.75], [1.74, 1.3], [1.58, 1.8], [1.34, 2.3], [1.04, 2.72], [0.72, 3.02], [0.42, 3.2], [0.34, 3.23], [0.34, CAPSULE], [0.001, CAPSULE]];
const radius = (y: number) => {
  const i = Math.max(1, SHAPE.findIndex(([, h]) => h >= y));
  const [r0, y0] = SHAPE[i - 1] as readonly [number, number];
  const [r1, y1] = SHAPE[i] as readonly [number, number];
  return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
};

function capsule(): Piece[] {
  const out: Piece[] = [{ kind: "lathe", material: "white", segs: 48, body: true, outline: true, profile: SHAPE.map(([r, y]) => [r, y]), rings: [0.58, 3.23] }, floor(1.62, 0)];
  const corners = [[-0.32, 1.08], [0.32, 1.08], [0.52, 1.3], [0.45, 2.1], [0.26, 2.32], [-0.26, 2.32], [-0.45, 2.1], [-0.52, 1.3], [-0.32, 1.08]] as const;
  for (let i = 0; i < 6; i++) {
    const path = corners.map(([x, y]): Vec3 => {
      const r = radius(y) + 0.02;
      const a = deg(i * 60) + x / r;
      return [r * Math.sin(a), y, r * Math.cos(a)];
    });
    out.push({ kind: "lines", weight: "feature", paths: [path] });
  }
  return out;
}

const drawnFrom = "This package's code, from the sourced whole and width; where the capsule begins, the outline, the ring fin, the fins, the legs, the windows and the paint, in the line looks and in the painted look's own models, are judged from photographs. No licensed model is used, and no lettering, feather or emblem is drawn.";
export const NEW_SHEPARD_BUILDS: readonly StackBuild[] = [
  {
    rocket: "new-shepard",
    variant: "new-shepard",
    drawnFrom,
    parts: [
      { slot: "first-stage", kind: "first-stage", name: "New Shepard booster", height: BOOSTER, diameter: REACH * 2, sourcedDiameter: OVER_FINS, top: [BOOSTER, CAP_R * 2], painted: { file: "new-shepard-first-stage.glb", credit: null }, pieces: () => booster(false) },
      { slot: "capsule", kind: "capsule", name: "New Shepard crew capsule", height: CAPSULE, diameter: CAP_R * 2, bottom: [0, CAP_R * 2], painted: { file: "new-shepard-capsule.glb", credit: null }, pieces: capsule },
    ],
  },
  {
    rocket: "new-shepard",
    variant: "landed",
    drawnFrom,
    parts: [{ slot: "first-stage", kind: "first-stage", name: "New Shepard booster, landed", height: BOOSTER + UP, diameter: REACH * 2, sourcedDiameter: OVER_FINS, painted: { file: "new-shepard-landed.glb", credit: null }, pieces: () => booster(true) }],
  },
];
