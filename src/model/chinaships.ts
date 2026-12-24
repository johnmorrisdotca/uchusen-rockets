// China's two recovery ships: Xingji Guihang, a barge with a clear deck between two blast walls, and Linghangzhe, which has a tall frame that catches a stage on wires.
// Lengths and widths are sourced; the rest is measured from photographs against them. No name, mark or logo is drawn. The part's axis is the middle of the ship, y = 0 is the keel, +x is the bow and +z the starboard side.
import { beam, container } from "./droneship.ts";
import { cyl, pipe, ring, slab, span } from "./fleet/solids.ts";
import type { MaterialName } from "./materials.ts";
import type { Frame, Piece, Vec3 } from "./pieces.ts";
import { ball, hull, mix, windows } from "./recoveryship.ts";

type Point = readonly [number, number];
const SIDES = [1, -1] as const;
const SIDE: Frame = { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] };
const PAINTS: Partial<Record<MaterialName, MaterialName>> = { "pipe-steel": "house-white", dark: "hull-black" };
/** The shared rails and boxes take the ship's own paints: fewer materials are fewer draws. */
const painted = (pieces: readonly Piece[]): Piece[] => pieces.map((piece) => ("material" in piece ? { ...piece, material: PAINTS[piece.material] ?? piece.material } : piece));

/** Thin bars as one piece: three-sided and open at the ends, half the triangles of a square bar each. */
export function bars(material: MaterialName, list: readonly (readonly [Vec3, Vec3, number])[]): Piece {
  const facets: [Vec3, Vec3, Vec3][] = [];
  for (const [a, b, width] of list) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const d = [0, 1, 2].map((k) => (b[k] - a[k]) / l);
    const s: Vec3 = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const n = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]];
    const long = Math.hypot(...n);
    const p = n.map((v) => v / long);
    const q = [d[1] * p[2] - d[2] * p[1], d[2] * p[0] - d[0] * p[2], d[0] * p[1] - d[1] * p[0]];
    const at = (end: Vec3, corner: number): Vec3 => {
      const [c, e] = [Math.cos((corner * 2 * Math.PI) / 3), Math.sin((corner * 2 * Math.PI) / 3)];
      return [0, 1, 2].map((k) => end[k] + (p[k] * c + q[k] * e) * width * 0.6) as unknown as Vec3;
    };
    for (let k = 0; k < 3; k++) facets.push([at(a, k), at(a, k + 1), at(b, k + 1)], [at(a, k), at(b, k + 1), at(b, k)]);
  }
  return { kind: "plate", material, frame: SIDE, outline: [[0, 0], [1, 0], [1, 1]], thickness: 1, sheet: true, plain: true, only: "mesh", facets };
}

/** Posts and two rails along each of some lines, as one piece. */
export const rails = (lines: readonly (readonly [Vec3, Vec3])[]): Piece => bars("house-white", lines.flatMap(([a, b]) => {
  const count = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 2.4));
  const at = (i: number, up: number): Vec3 => [mix(a[0], b[0], i / count), a[1] + up, mix(a[2], b[2], i / count)];
  return [[at(0, 1.1), at(count, 1.1), 0.09] as const, [at(0, 0.55), at(count, 0.55), 0.07] as const, ...Array.from({ length: count + 1 }, (_, i) => [at(i, 0), at(i, 1.1), 0.09] as const)];
}));
const railing = (a: Vec3, b: Vec3): Piece[] => [rails([[a, b]])];
const fence = (outline: readonly Point[], y: number, skip = -1): Piece[] => [rails(outline.flatMap(([x, z], i) => {
  const [a, b] = outline[(i + 1) % outline.length];
  return i === skip ? [] : [[[x, y, z], [a, y, b]] as const];
}))];

export const XINGJI = { length: 100, width: 42, depth: 6.5, top: 21 };

export function xingjiGuihang(): Piece[] {
  const [half, D] = [XINGJI.width / 2, XINGJI.depth];
  const out: Piece[] = hull({ length: XINGJI.length, beam: XINGJI.width, deck: D, band: 4.7, round: 41, rake: 3.6, bluff: true, paint: ["ship-red", "house-white"], breaks: [38, 42], top: (x) => D + 0.15 + (x < 38 ? 0 : x < 42 ? (x - 38) * 0.22 : 0.88) });
  out.push(slab("deck-pale", [[-49.6, -20.7], [41, -20.7], [45, -18.4], [48, -12.8], [49.3, -6], [49.3, 6], [48, 12.8], [45, 18.4], [41, 20.7], [-49.6, 20.7]], D, D + 0.05));
  // the wall that shields the bow: it stands across the ship and its ends are swept back, with a house behind it
  const wall: Point[] = [[27.4, -17], [31, -12.4], [31, 12.4], [27.4, 17]];
  const roof = 11.5;
  for (let i = 0; i + 1 < wall.length; i++) out.push({ kind: "plate", material: "house-white", frame: { o: [(wall[i][0] + wall[i + 1][0]) / 2, (D + roof + 0.9) / 2, (wall[i][1] + wall[i + 1][1]) / 2], ...along(wall[i], wall[i + 1]) }, outline: flat(Math.hypot(wall[i + 1][0] - wall[i][0], wall[i + 1][1] - wall[i][1]) + 0.2, roof + 0.9 - D), thickness: 0.5 });
  const house: Point[] = [[31, -12.4], [38.4, -12.4], [39.6, -10.4], [39.6, 10.4], [38.4, 12.4], [31, 12.4]];
  out.push(slab("house-white", house, D, roof), slab("ship-blue", house.map(([x, z]): Point => [x === 31 ? x : x - 0.2, z * 0.985]), roof, roof + 0.06), ...fence(house, roof, 5), ...windows([[39.7, -8], [39.72, 8]], 9.4, 10.4, 2));
  for (const s of SIDES) {
    // props at the back of the swept ends, the two casings with their exhausts, and the winches on the bow
    for (const x of [28.6, 30.4]) out.push(beam("house-white", [x, roof - 0.4, s * (x > 30 ? 13.6 : 15.8)], [x + 3.4, D, s * (x > 30 ? 13.6 : 15.8)], 0.32, true));
    out.push(span("house-white", 32, 35, roof, 14.3, s > 0 ? 7.4 : -10.4, s > 0 ? 10.4 : -7.4, true));
    for (const x of [32.9, 34.2]) out.push(pipe("hull-black", [x, 14.2, s * 8.9], [x, 15, s * 8.9], 0.32, 10), pipe("hull-black", [x, 15, s * 8.9], [x - 0.5, 15.4, s * 9.3], 0.32, 10));
    out.push(pipe("winch-green", [43, D + 1.2, s * 4], [43, D + 1.2, s * 7.4], 0.95, 14), span("winch-green", 42, 44, D, D + 0.8, s * 5.7 - 2, s * 5.7 + 2), cyl("hull-black", [46.3, s * 5], 0.4, D, D + 1, 12), cyl("hull-black", [44.6, s * 11], 0.4, D, D + 1, 12));
    // rails, red rings on them, and the rubbing strake with its ladder of dark bars at both ends
    const side = s * (half - 0.15);
    out.push(...railing([-49.8, D + 0.15, side], [40, D + 0.15, side]));
    for (const x of [-37, -20, -2, 16, 26]) for (const dx of [-0.9, 0, 0.9]) out.push(span("ship-red", x + dx - 0.35, x + dx + 0.35, D + 0.45, D + 1.05, side - 0.08, side + 0.08));
    const plank = (x0: number, x1: number, y0: number, y1: number): Piece => span("hull-black", x0, x1, y0, y1, s > 0 ? half - 0.02 : -half - 0.12, s > 0 ? half + 0.12 : -half + 0.02);
    out.push(plank(-50.05, 40, D - 0.35, D - 0.15));
    for (const [x0, x1] of [[-50.05, -26], [27, 39]] as const) {
      out.push(plank(x0, x1, D - 1.4, D - 1.25));
      for (let x = x0; x <= x1; x += 3) out.push(plank(x, x + 0.16, D - 1.4, D - 0.15));
    }
    // the store at each end of the after wall, open on its outer side
    const [z0, z1] = s > 0 ? [8.6, 16.4] : [-14.6, -5.4];
    const outer = s > 0 ? z1 : z0;
    out.push(span("house-white", -32.4, -24.6, D, roof, z0, z1, true), span("house-white", -32.6, -24.5, roof, roof + 0.15, z0 - 0.1, z1 + 0.1), span("hull-black", -30.6, -26.2, D + 0.05, roof - 0.7, outer - 0.03, outer + 0.03), ...fence([[-32.3, z0], [-24.8, z0], [-24.8, z1], [-32.3, z1]], roof + 0.15));
    out.push(span("hull-black", -32.45, -32.35, 8.6, 9.8, (z0 + z1) / 2 - 0.8, (z0 + z1) / 2 + 0.8));
    for (const x of [-48, -45.6]) out.push(pipe("house-white", [x, D + 1.1, s * 15.6], [x, D + 1.1, s * 17.4], 0.75, 12), span("house-white", x - 0.6, x + 0.6, D, D + 0.5, s * 16.5 - 1.1, s * 16.5 + 1.1));
  }
  out.push(span("hull-black", -50.12, -49.9, D - 0.35, D - 0.15, -half, half), ...railing([-49.8, D + 0.15, -half + 0.15], [-49.8, D + 0.15, half - 0.15]));
  for (const s of SIDES) {
    out.push(span("hull-black", -50.12, -49.9, D - 1.4, D - 1.25, s > 0 ? 11 : -half, s > 0 ? half : -11));
    for (let z = 11; z <= half; z += 2.5) out.push(span("hull-black", -50.12, -49.9, D - 1.4, D - 0.15, s * z - 0.08, s * z + 0.08));
  }
  // the after wall
  out.push(span("house-white", -25.1, -24.6, D, roof, -5.4, 8.6, true));
  for (let z = -4; z < 8; z += 2.6) out.push(beam("house-white", [-25.1, roof - 0.6, z], [-27, D, z], 0.2));
  // the mast
  for (const [dx, dz] of [[-0.6, -0.6], [-0.6, 0.6], [0.6, 0]] as const) out.push(beam("house-white", [36.4 + dx, roof, dz], [36.4 + dx * 0.4, 16, dz * 0.4], 0.16));
  out.push(beam("house-white", [36.4, 15.6, 0], [36.4, XINGJI.top, 0], 0.18), beam("house-white", [36.4, 20, -1.6], [36.4, 20, 1.6], 0.12), beam("house-white", [36.4, 17.6, -1.3], [36.4, 17.6, 1.3], 0.12), cyl("house-white", [36.4, 0], 1, 15.6, 15.75, 12), beam("house-white", [36.4, 18, 0], [32, roof, 3.4], 0.1));
  return painted(out);
}

/** A frame's axes along a line on the deck, standing upright. */
function along(a: Point, b: Point): { u: Vec3; v: Vec3; w: Vec3 } {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [x, z] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  return { u: [x, 0, z], v: [0, 1, 0], w: [-z, 0, x] };
}
const flat = (wide: number, tall: number): Point[] => [[-wide / 2, -tall / 2], [wide / 2, -tall / 2], [wide / 2, tall / 2], [-wide / 2, tall / 2]];

export const LINGHANGZHE = { length: 144, width: 50, deck: 8.8, top: 78 };
/** The catching frame: its legs' places, their thickness, and the top of its ring. */
const LEGS = { x: [-27, 31], z: 22, wide: 4.8, top: 76, under: 66.5 } as const;
const STEEL = "frame-steel";

/** An upright lattice leg, or a level lattice girder between two points: four chords with zigzags on every side. */
function truss(a: Vec3, b: Vec3, wide: number, tall: number, bays: number, chord: number): Piece[] {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const d: Vec3 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l];
  const up: Vec3 = Math.abs(d[1]) > 0.5 ? [1, 0, 0] : [0, 1, 0];
  const out3: Vec3 = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]];
  const at = (corner: number, t: number): Vec3 => {
    const [p, q] = [corner === 1 || corner === 2 ? tall / 2 : -tall / 2, corner > 1 ? wide / 2 : -wide / 2];
    return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t + up[k] * p + out3[k] * q) as unknown as Vec3;
  };
  const out: Piece[] = [];
  const thin: [Vec3, Vec3, number][] = [];
  const upright = Math.abs(d[1]) > 0.5;
  for (let c = 0; c < 4; c++) {
    out.push(beam(STEEL, at(c, 0), at(c, 1), chord, upright));
    for (let i = 0; i < bays; i++) {
      const [p, q] = i % 2 ? [c, (c + 1) % 4] : [(c + 1) % 4, c];
      thin.push([at(p, i / bays), at(q, (i + 1) / bays), chord * 0.45]);
      if (upright && i % 2) thin.push([at(c, i / bays), at((c + 1) % 4, i / bays), chord * 0.45]);
    }
  }
  return [...out, bars(STEEL, thin)];
}

export function linghangzhe(): Piece[] {
  const D = LINGHANGZHE.deck;
  const H = 18.9;
  const side = (material: MaterialName, outline: Point[], thickness: number, z = 0): Piece => ({ kind: "plate", material, frame: { ...SIDE, o: [0, 0, z] }, outline, thickness });
  const out: Piece[] = [
    // the hull: red below, blue above, its ends rising from the water, and split in two at the stern
    side("ship-red", [[-54, 0], [60, 0], [71.6, 5.4], [-54, 5.4]], H * 2 - 0.04),
    side("ship-blue", [[-66, 5.4], [71.6, 5.4], [72, D], [-72, D], [-72, 7]], H * 2),
    slab("deck-tan", [[-36.4, -H + 0.3], [71.8, -H + 0.3], [71.8, H - 0.3], [-36.4, H - 0.3]], D, D + 0.06),
  ];
  for (const s of SIDES) {
    out.push(side("ship-red", [[-54, 0], [-54, 5.4], [-70, 5.4], [-68, 2.4]], H - 4.5, s * (H + 4.5) / 2));
    // the orange boxes that widen it: the after one is longer to starboard
    for (const [x0, x1, cut] of [[-39.3, s > 0 ? 0.5 : -19.2, 3.3], [25, 72, 2.4]] as const) {
      const plan: Point[] = [[x0, s * (H - 0.1)], [x0 + cut, s * 25], [x1, s * 25], [x1, s * (H - 0.1)]];
      out.push(slab("hull-orange-red", s > 0 ? plan : [...plan].reverse(), 5.5, D + 0.1), slab("house-white", (s > 0 ? plan : [...plan].reverse()).map(([x, z]): Point => [mix(x, (x0 + x1) / 2, 0.02), z - s * 0.12]), D + 0.1, D + 0.14));
      out.push(...railing([x0 + cut, D + 0.1, s * 24.8], [x1 - 0.2, D + 0.1, s * 24.8]), ...railing([x1 - 0.2, D + 0.1, s * 24.8], [x1 - 0.2, D + 0.1, s * H]));
      const rack = x0 + cut + 2;
      out.push({ kind: "plate", material: "house-white", frame: { ...SIDE, o: [0, 0, s * 23.2] }, outline: [[rack, D], [rack + 11, D], [rack + 11, D + 1.2], [rack, D + 1.2]], thickness: 1.8 });
      for (let i = 0; i < 6; i++) out.push(span("hull-black", rack + 0.4 + i * 1.8, rack + 1.7 + i * 1.8, D + 1.2, D + 1.26, s * 23.2 - 0.7, s * 23.2 + 0.7));
    }
    out.push(...railing([0.5, D, s * (H - 0.2)], [25, D, s * (H - 0.2)]));
    // fan boxes on the deck beside them
    for (const x of [62, 65.4]) for (const z of [13.2, 16]) out.push(span("house-white", x, x + 2.4, D, D + 1, s * z - 0.7, s * z + 0.7));
  }
  out.push(...railing([71.8, D, -H], [71.8, D, H]));

  // the blue block at the stern with its two wings, and the low mooring decks outside them
  const block = 14.8;
  out.push(span("ship-blue", -62.6, -36.4, D, block, -H, H, true), span("ship-blue", -65.8, -62.6, D, block, -15.9, 15.9, true));
  for (const s of SIDES) {
    const [i0, i1] = s > 0 ? [3.8, 11.6] : [-11.6, -3.8];
    out.push(span("ship-blue", -72, -65.8, D, block, i0, i1, true), ...railing([-72, D, s * 11.8], [-72, D, s * (H - 0.2)]), ...railing([-72, D, s * (H - 0.2)], [-62.8, D, s * (H - 0.2)]));
    out.push(pipe("house-white", [-67.6, D + 1.5, s * 13.6], [-67.6, D + 1.5, s * 17], 1.15, 16), span("hull-black", -68.6, -66.6, D, D + 0.8, s * 15.3 - 2, s * 15.3 + 2), cyl("hull-black", [-70.8, s * 14], 0.35, D, D + 1, 10), cyl("hull-black", [-70.8, s * 16.4], 0.35, D, D + 1, 10));
    out.push(pipe("house-white", [-66.6, block + 1.5, s * 6.4], [-66.6, block + 1.5, s * 9], 1.3, 16), span("hull-black", -67.4, -65.8, block, block + 0.7, s * 7.7 - 1.7, s * 7.7 + 1.7));
    // openings in the side, and the towing frames that hang over the stern
    out.push(span("hull-black", -61.8, -57.6, D + 0.2, D + 2.6, s * H - 0.04, s * H + 0.04), span("hull-black", -52, -50, D - 1, D + 2.8, s * H - 0.04, s * H + 0.04));
    for (const z of [5.4, 9.8]) out.push(pipe("ship-blue", [-72, D + 3.6, s * z], [-74.4, D + 2.6, s * z], 0.35, 8), pipe("ship-blue", [-72, D + 0.8, s * z], [-74.4, D + 2.6, s * z], 0.35, 8));
    out.push(pipe("ship-blue", [-74.4, D + 2.6, s * 5], [-74.4, D + 2.6, s * 10.2], 0.4, 8));
    for (let x = -60; x < -38; x += 3) out.push(span("hull-black", x, x + 0.8, block + 0.9, block + 1.7, s * 16.9 - 0.04, s * 16.9 + 0.04));
  }
  const edge: Point[] = [[-62.6, H - 0.2], [-62.6, 15.7], [-65.8, 15.7], [-65.8, 11.4], [-71.8, 11.4], [-71.8, 4], [-65.8, 4], [-65.8, -4], [-71.8, -4], [-71.8, -11.4], [-65.8, -11.4], [-65.8, -15.7], [-62.6, -15.7], [-62.6, 0.2 - H], [-48.8, 0.2 - H]];
  out.push(...fence(edge, block, edge.length - 1), ...railing([-62.6, block, H - 0.2], [-48.8, block, H - 0.2]));
  // the house: orange, then white, then a blue tower
  const [w, white, roof, tower] = [16.9, 17.6, 20.9, 25];
  out.push(span("hull-orange-red", -63.2, -48.8, block, white, -w, w, true), span("hull-orange-red", -64, -48, white - 0.1, white + 0.2, -w - 0.8, w + 0.8), span("house-white", -63.2, -48.8, white, roof, -w, w, true), ...fence([[-63, -w], [-49, -w], [-49, w], [-63, w]], roof));
  for (let z = -14; z <= 14; z += 2.8) out.push(span("glass", -63.25, -63.15, 19.1, 20, z - 0.35, z + 0.35), span("glass", -48.85, -48.75, 19.1, 20, z - 0.35, z + 0.35));
  out.push(span("ship-blue", -55, -48.8, roof, tower, -14.9, w, true), ...fence([[-54.8, -14.7], [-49, -14.7], [-49, w - 0.2], [-54.8, w - 0.2]], tower), ...windows([[-48.7, -12], [-48.72, 14]], 23, 24.3, 2.2));
  for (const z of [-11, -9, -7]) out.push(pipe("hull-black", [-52, tower, z], [-52, tower + 1.2, z], 0.4, 10), pipe("hull-black", [-52, tower + 1.2, z], [-52.8, tower + 1.7, z], 0.4, 10));
  out.push(cyl("house-white", [-51, 13.6], 0.3, tower, tower + 1.2, 8), ball(-51, 13.6, tower + 1.9, 0.9), cyl("house-white", [-52.6, 6], 0.3, tower, tower + 1, 8), ball(-52.6, 6, tower + 1.6, 0.75), beam("house-white", [-51.6, tower, 9.6], [-51.6, tower + 8, 9.6], 0.3), beam("house-white", [-51.6, tower + 5, 8], [-51.6, tower + 5, 11.2], 0.14), beam("house-white", [-51.6, tower + 6.6, 8.6], [-51.6, tower + 6.6, 10.6], 0.12));
  for (const z of [-11, -7.8, -4.6]) out.push(...container("house-white", 66.5, z, 6.06, 2.44, 2.59, D + 0.06, false));

  out.push(...catcher(D));
  return painted(out);
}

/** The frame over the landing deck: a walled base, four lattice legs, a ring of girders with a walkway on it, the wires a stage hangs from, and the arm with a collar that steadies it. */
function catcher(D: number): Piece[] {
  const [ax, bx] = LEGS.x;
  const { z: Z, wide, top, under } = LEGS;
  const out: Piece[] = [];
  const base = 15.4;
  const corners: Point[] = [[ax, -Z], [bx, -Z], [bx, Z], [ax, Z]];
  for (const [x, z] of corners) {
    out.push(...truss([x, D, z], [x, under, z], wide, wide, 14, 0.95));
    for (const dx of [-1, 1]) out.push(span(STEEL, x + dx * wide / 2 - 0.35, x + dx * wide / 2 + 0.35, D, D + 1.2, z - wide / 2 - 0.3, z + wide / 2 + 0.3));
  }
  for (let i = 0; i < 4; i++) {
    const [p, q] = [corners[i], corners[(i + 1) % 4]];
    const inner = i % 2 ? 0 : 1;
    const dir: Point = [Math.sign(q[0] - p[0]), Math.sign(q[1] - p[1])];
    const o = wide / 2;
    // the base's wall and walkway, and the ring's two deep girders with a walkway on top
    const strip = (material: MaterialName, y0: number, y1: number, a: number, b: number): Piece => (inner ? span(material, ax - o, bx + o, y0, y1, p[1] + Math.min(a, b), p[1] + Math.max(a, b), true) : span(material, p[0] + Math.min(a, b), p[0] + Math.max(a, b), y0, y1, -Z - o, Z + o, true));
    out.push(...truss([p[0] + dir[0] * o, (D + base) / 2, p[1] + dir[1] * o], [q[0] - dir[0] * o, (D + base) / 2, q[1] - dir[1] * o], wide - 0.6, base - D - 0.6, 10, 0.55), strip("house-white", base, base + 0.25, -o, o));
    const inward = (i === 0 || i === 3 ? 1 : -1) * o;
    out.push(strip(STEEL, D, base, inward - Math.sign(inward) * 0.3, inward), strip(STEEL, 71, top - 0.3, -o, -o + 0.4), strip(STEEL, 71, top - 0.3, o - 0.4, o), strip("house-white", top - 0.3, top, -o - 0.2, o + 0.2));
    out.push(...truss([p[0] + dir[0] * o, (under + 71) / 2, p[1] + dir[1] * o], [q[0] - dir[0] * o, (under + 71) / 2, q[1] - dir[1] * o], wide - 0.6, 71 - under, 12, 0.5));
    // posts along the ring, knees at the legs, and the long crossed braces of each side
    const at = (t: number, y: number, off = 0): Vec3 => [mix(p[0], q[0], t) + (inner ? 0 : off), y, mix(p[1], q[1], t) + (inner ? off : 0)];
    out.push(bars(STEEL, Array.from({ length: 28 }, (_, k) => [at((k >> 1) / 14, top, k % 2 ? o - 0.3 : 0.3 - o), at((k >> 1) / 14, top + 1.5, k % 2 ? o - 0.3 : 0.3 - o), 0.3] as const)));
    for (const off of [-1.7, 1.7]) {
      out.push(beam(STEEL, at(0.05, under - 7, off), at(0.2, under + 0.3, off), 0.5, true), beam(STEEL, at(0.95, under - 7, off), at(0.8, under + 0.3, off), 0.5, true));
      out.push(beam(STEEL, at(0.04, under - 4, off), at(0.96, base + 2, off), 0.42), beam(STEEL, at(0.96, under - 4, off), at(0.04, base + 2, off), 0.42));
    }
  }
  // the wires, drawn together round the middle as they hold a stage
  const mid = (ax + bx) / 2;
  for (const s of SIDES) out.push(beam(STEEL, [mid + s * 3, 73.6, -Z + 2], [mid + s * 3, 73.6, Z - 2], 0.16), beam(STEEL, [ax + 2, 73.2, s * 3], [bx - 2, 73.2, s * 3], 0.16));
  // the arm with its collar, on a carriage that runs on the after starboard leg
  const [cx, cz, cy] = [ax + 16, Z - 2.4, 38];
  out.push(...truss([ax, 34, Z], [ax, 42, Z], wide + 1.8, wide + 1.8, 2, 0.6), span(STEEL, ax - 3.4, ax + 3.4, 41.6, 42, Z - 3.4, Z + 3.4), ...truss([ax + 3, cy, Z - 0.4], [cx - 4.4, cy, cz], 3.4, 4, 3, 0.5));
  out.push(ring(STEEL, [cx, cz], 3.5, 5.3, cy - 1.6, cy - 1, 28), ring(STEEL, [cx, cz], 3.5, 5.3, cy + 1.2, cy + 1.9, 28));
  for (let k = 0; k < 12; k++) {
    const [s, c] = [Math.sin((k * Math.PI) / 6), Math.cos((k * Math.PI) / 6)];
    out.push(beam(STEEL, [cx + s * 4.9, cy - 1.2, cz + c * 4.9], [cx + s * 4.9, cy + 1.4, cz + c * 4.9], 0.35), beam(STEEL, [cx + s * 5.1, cy + 1.9, cz + c * 5.1], [cx + s * 5.1, cy + 2.9, cz + c * 5.1], 0.14));
  }
  return out;
}
