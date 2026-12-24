// Return On Investment, Neutron's landing barge, as it was announced: no photograph of the finished ship was found. The hull's length is the maker's figure and its width is the barge's own from before; its depth and the rest are measured from the maker's one picture against that hull.
// No name, mark or logo is drawn, on the deck either. The middle of the landing ring is the part's axis, and +x is the bow.
import { beam, lattice, railing } from "./droneship.ts";
import { cyl, pipe, revolve, shifted, slab, span } from "./fleet/solids.ts";
import type { MaterialName } from "./materials.ts";
import { type Piece, strut, type Vec3 } from "./pieces.ts";

export const NEUTRON_BARGE = { length: 121.92, width: 32, depth: 7.62 };
const D = NEUTRON_BARGE.depth;
const L = NEUTRON_BARGE.length / 2;
const W = NEUTRON_BARGE.width / 2;
/** The landing ring lies this far forward of the hull's middle; every piece below is placed from the hull's middle. */
const RING = 7.3;
const WATER = 3.15;
const SIDES = [1, -1] as const;

type Point = readonly [number, number];

/** The hull seen from above, its stern square and its bow round at the corners; `by` draws it in all round. */
const plan = (by: number): Point[] => {
  const half: Point[] = [[-L + by, W - by], [50, W - by], [54.9, 15.85 - by], [57.3 - by * 0.4, 15 - by * 0.9], [59.3 - by * 0.7, 13.9 - by * 0.7], [60.4 - by * 0.9, 11.8 - by * 0.3], [L - by, 8.7]];
  return [...half, ...[...half].reverse().map(([x, z]): Point => [x, -z])];
};

/** A block with walls that lean along the ship: its outline seen from the side, and how far across it goes. */
const wedge = (material: MaterialName, outline: readonly Point[], z0: number, z1: number): Piece => ({ kind: "plate", material, frame: { o: [0, D, (z0 + z1) / 2], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, outline, thickness: z1 - z0 });
/** A line of paint on the deck. */
const line = ([a, b]: Point, [c, d]: Point): Piece => strut("mark-white", [a, D + 0.02, b], [c, D + 0.02, d], 0.3, 0.06, { only: "mesh" });
/** A white dome on a short post. */
const dome = (x: number, z: number, y: number, r: number): Piece[] => [cyl("hull-charcoal", [x, z], r * 0.3, y, y + r * 0.7, 10), revolve("house-white", [x, z], [[r * 0.8, y + r * 0.6], [r, y + r * 0.8], [r, y + r * 2], [r * 0.8, y + r * 2.6], [r * 0.4, y + r * 2.9], [0.001, y + r * 3]], 24)];

function hull(): Piece[] {
  const out: Piece[] = [
    slab("ship-red", plan(0.1), 0, WATER + 0.35, [0, 0], true),
    slab("hull-charcoal", plan(0), WATER + 0.35, D - 0.05, [0, 0], true),
    slab("deck-charcoal", plan(0.3), D - 0.05, D, [0, 0], true),
    { kind: "lathe", material: "hull-orange-red", at: [RING, 0], segs: 48, body: true, profile: [[1.4, D + 0.05], [1.16, D + 0.05]] },
  ];
  // the low wall round the bow, with its pale top
  const [outer, inner] = [plan(0.02), plan(0.3)];
  for (let i = 1; i + 2 < outer.length; i++) {
    const [[a, b], [c, d], [e, f], [g, h]] = [outer[i], outer[i + 1], inner[i], inner[i + 1]];
    out.push(slab("hull-charcoal", [[a, b], [c, d], [g, h], [e, f]], D - 0.05, D + 1.12, [0, 0], true), slab("house-white", [[a, b], [c, d], [g, h], [e, f]], D + 1.12, D + 1.18));
  }
  // two half figures on the deck, one on each side of the ring, with three bars and a line to each
  for (const way of SIDES) {
    const at = (x: number, z: number): Point => [RING + way * x, z];
    const half: Point[] = [at(12, 6.9), at(15.9, 6.9), at(21, 2.85), at(21, -2.85), at(15.9, -6.9), at(12, -6.9)];
    for (let i = 0; i + 1 < half.length; i++) out.push(line(half[i], half[i + 1]));
    for (const x of [14.6, 16.4, 18.2]) out.push(line(at(x, -1.6), at(x, 1.6)));
    out.push(line(at(21, 0), at(way > 0 ? 28.6 : 26.9, 0)));
  }
  for (const s of SIDES) for (const [x, z] of [[-59.6, 14.6], [-46, 15.1], [-35, 15.1], [54.6, 13.6], [58.4, 10.4]] as const) for (const dx of [-0.5, 0.5]) out.push(cyl("hull-charcoal", [x + dx, s * z], 0.3, D, D + 0.95, 10), cyl("hull-charcoal", [x + dx, s * z], 0.42, D + 0.95, D + 1.1, 10));
  return out;
}

/** The stern: one house from side to side, its front leaning back, and a taller one along the middle of its roof. */
function stern(): Piece[] {
  const roof = 6;
  const [mid, high] = [9.7, 11.75];
  const out: Piece[] = [
    wedge("hull-charcoal", [[-52.4, 0], [-31.6, 0], [-33.3, roof], [-52.4, roof]], -15, 13.7),
    wedge("hull-charcoal", [[-62.4 + 1.6, 0], [-36, 0], [-34.3, roof], [-36.9, mid], [-54.2, mid], [-54.9, high], [-60.8, high], [-60.8, 0]], -4.8, 3.3),
  ];
  for (const s of SIDES) {
    const z = s > 0 ? 13.7 : -15;
    // a stack at each corner, its pipe bent over towards the stern
    out.push(span("hull-charcoal", -52.4, -47.8, D, D + 10, s > 0 ? z - 3 : z, s > 0 ? z : z + 3, true));
    out.push(pipe("frame-steel", [-50, D + 9.8, z - s * 1.5], [-50.3, D + 11.2, z - s * 1.5], 0.4, 14, true), pipe("frame-steel", [-50.3, D + 11.1, z - s * 1.5], [-51.6, D + 11.8, z - s * 1.5], 0.4, 14));
    out.push(...railing([-47.6, D + roof, z - s * 0.15], [-33.6, D + roof, z - s * 0.15], 1.15, 1.6), ...railing([-33.6, D + roof, z - s * 0.15], [-33.6, D + roof, s > 0 ? 3.8 : -5.3], 1.15, 1.6), ...dome(-39.9, s > 0 ? 10.7 : -12, D + roof, 0.55));
  }
  // three pipes lean back out of the high roof, with a white dome beside them; the mast stands on the lower one
  for (const [x, z] of [[-57.5, 1.9], [-56.6, -1.7], [-59.4, -3.2]] as const) out.push(pipe("frame-steel", [x, D + high - 0.2, z], [x - 1.5, D + high + 2.6, z], 0.42, 14, true));
  out.push(...dome(-55.8, -4, D + high, 0.8), ...lattice(-45.5, -1, D + mid, D + mid + 6.6, 0.55), beam("pipe-steel", [-57.4, D + high, -4.2], [-57.4, D + high + 4, -4.2], 0.08));
  // the red post that leans forward to its foot, with the second dome on its top
  const [foot, top]: Vec3[] = [[-53.6, D + roof, 6.7], [-56.4, D + roof + 4.8, 6.7]];
  out.push(strut("ship-red", foot, top, 0.7, 1.3), span("ship-red", top[0] - 0.8, top[0] + 0.6, top[1], top[1] + 0.15, 6, 7.4), ...dome(top[0] - 0.1, 6.7, top[1] + 0.1, 0.85));
  out.push(span("hull-charcoal", -58, -52.4, D, D + roof, 5.6, 8, true));
  return out;
}

/** The bow: a house at each side, its after wall leaning over the deck, with a higher piece that closes in towards the bow. */
function bow(): Piece[] {
  const [roof, wall] = [3.35, 5];
  const out: Piece[] = [];
  for (const s of SIDES) {
    const [near, far] = [s * 7.6, s * 15.8];
    out.push(wedge("hull-charcoal", [[49.2, 0], [49.2, roof], [41.3, roof], [40.2, 1.15], [39.3, 0]], Math.min(near, far), Math.max(near, far)));
    // the higher piece, and under its front the opening that runs back below it
    out.push(slab("hull-charcoal", [[48.7, near], [49.7, far], [55.9, near]], D + 2.4, D + wall, [0, 0], true), slab("dark", [[48.7, near], [49.4, s * 14.4], [53.9, s * 8.6], [54.9, near]], D, D + 2.4, [0, 0], true));
    out.push(span("hull-charcoal", 49.2, 49.75, D, D + wall, Math.min(s * 15.3, far), Math.max(s * 15.3, far)));
    out.push(...railing([41.4, D + roof, far - s * 0.15], [49, D + roof, far - s * 0.15], 1.1, 1.25), ...railing([41.4, D + roof, far - s * 0.15], [41.4, D + roof, near + s * 0.15], 1.1, 1.4), ...railing([41.4, D + roof, near + s * 0.15], [48.4, D + roof, near + s * 0.15], 1.1, 1.25));
  }
  return out;
}

/** What the shared rails and the mast are made of here: fewer materials are fewer draws. */
const PAINTS: Partial<Record<MaterialName, MaterialName>> = { "pipe-steel": "frame-steel" };

export const neutronBarge = (): Piece[] => shifted([...hull(), ...stern(), ...bow()].map((piece) => ("material" in piece ? { ...piece, material: PAINTS[piece.material] ?? piece.material } : piece)), -RING, 0, 0);
