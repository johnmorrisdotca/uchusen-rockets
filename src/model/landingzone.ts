// The four landing zones. Each pad is as wide as its source says. What is painted on it, the ground round it and the road to it are drawn only as far as a photograph or the site's own plan shows them, and no mark or logo is drawn.
// The middle of the pad is the part's axis. At the Cape +x is east; at Vandenberg +x is the side the road comes in from.
import { cyl, slab, span } from "./fleet/solids.ts";
import type { MaterialName } from "./materials.ts";
import { type Piece, strut } from "./pieces.ts";

type Point = readonly [number, number];

const flat = (material: MaterialName, r1: number, r0: number, y: number): Piece => ({ kind: "lathe", material, segs: 96, body: true, profile: [[r1, y], [r0, y]] });
/** The concrete itself, its edge standing a little over the ground. */
const concrete = (r: number, y0: number, y1: number): Piece => ({ kind: "lathe", material: "pad-concrete", segs: 96, body: true, outline: true, profile: [[r, y0], [r, y1], [0.001, y1]], rings: [y1] });
/** A small camera on a stand, of the kind that rings a pad. */
const camera = (degrees: number, r: number, y: number): Piece[] => {
  const x = r * Math.sin((degrees * Math.PI) / 180);
  const z = r * Math.cos((degrees * Math.PI) / 180);
  return [span("dark", x - 0.55, x + 0.55, y, y + 0.35, z - 0.4, z + 0.4), cyl("dark", [x, z], 0.07, y + 0.35, y + 1.1, 8), span("dark", x - 0.2, x + 0.2, y + 1.1, y + 1.45, z - 0.35, z + 0.35)];
};

/** The Cape's two: level with sandy ground scraped bare all round. */
const bareGround = (r: number, top: number): Piece[] => [
  { kind: "lathe", material: "ground-pale", segs: 96, outline: true, profile: [[r + 20, 0], [r + 19, top - 0.08], [r, top - 0.08]] },
  ...[40, 125, 215, 310].flatMap((at) => camera(at, r + 9, top - 0.08)),
];

function lz1(): Piece[] {
  const [r, top] = [42.975, 0.4];
  return [
    concrete(r, 0, top),
    flat("pad-paint", r - 2.4, 0.001, top + 0.03),
    flat("mark-white", r - 0.1, r - 2.4, top + 0.03),
    flat("mark-yellow", r * 0.63, r * 0.63 - 0.9, top + 0.06),
    ...bareGround(r, top),
  ];
}

function lz2(): Piece[] {
  const [r, top] = [42.975, 0.4];
  return [concrete(r, 0, top), ...bareGround(r, top)];
}

function lz4(): Piece[] {
  const [r, top] = [45.72, 1.6];
  const ground = top - 0.35;
  return [
    concrete(r, 0, top),
    { kind: "lathe", material: "ground-earth", segs: 96, outline: true, profile: [[r + 17, 0], [r + 9, ground], [r, ground]] },
    strut("asphalt", [r + 0.4, ground, -5], [r + 9.4, ground, -6.4], 12.19, 0.12),
    strut("asphalt", [r + 9, ground, -6.3], [r + 26, 0.06, -9], 12.19, 0.12),
    ...[-20, 262].flatMap((at) => camera(at, r + 5, ground)),
  ];
}

function lz40(): Piece[] {
  const [r, apron, road] = [42.67, 60.96, -48];
  const cut = Math.acos(road / apron);
  const edge: Point[] = Array.from({ length: 73 }, (_, i) => {
    const a = -cut + (2 * cut * i) / 72;
    return [apron * Math.cos(a), apron * Math.sin(a)];
  });
  return [concrete(r, 0, 0.4), slab("gravel", edge, 0, 0.16, [0, 0], true), span("asphalt", road - 8, road, 0, 0.12, -apron, apron, true)];
}

/** Each zone: how wide its pad is, how high it stands over the ground round it, and its shapes. */
export const ZONES = {
  "lz-1": { diameter: 85.95, top: 0.4, pieces: lz1 },
  "lz-2": { diameter: 85.95, top: 0.4, pieces: lz2 },
  "lz-4": { diameter: 91.44, top: 1.6, pieces: lz4 },
  "lz-40": { diameter: 85.34, top: 0.4, pieces: lz40 },
} as const;
