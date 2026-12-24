// The ships that work beside the landing barges: Bob and Doug, twins that tow them and lift fairings from the sea, and Shannon and Megan, twins that lift a Dragon capsule aboard. Lengths and widths are sourced;
// everything else is measured from photographs against them. No name, mark or logo is drawn. The part's axis is the middle of the ship, y = 0 is the keel, +x is the bow and +z the starboard side.
import { beam, door, railing } from "./droneship.ts";
import { cyl, pipe, revolve, slab, span } from "./fleet/solids.ts";
import type { MaterialName } from "./materials.ts";
import type { Frame, Piece, Plate, Vec3 } from "./pieces.ts";

type Point = readonly [number, number];
const SIDES = [1, -1] as const;
const SPACE: Frame = { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] };

export interface Hull {
  length: number;
  beam: number;
  /** Heights: the deck, the top of the dark paint, and the water it floats at. */
  deck: number;
  band: number;
  /** The top of the side at a place along the ship, and the places where that line breaks. */
  top: (x: number) => number;
  breaks: readonly number[];
  /** Where the side starts to round in to the bow, and how far the bow leans out over the water. */
  round: number;
  rake: number;
  /** The paint under the band and over it. */
  paint?: readonly [MaterialName, MaterialName];
  /** A bluff, round bow. */
  bluff?: boolean;
  /** How far the top of the dark paint stands over `band` at a place along the ship. */
  sheer?: (x: number) => number;
  /** How high the bottom rises at the stern, as a share of the deck's height. */
  tail?: number;
  /** The paint at the bottom, and how high it goes. */
  boot?: readonly [MaterialName, number];
  /** The most that half the hull's width may be at a place along the ship, for a stern that is drawn in. */
  quarter?: (x: number) => number;
}

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** The height of a broken line at a place along the ship. */
export const along = (line: readonly Point[], x: number): number => {
  const i = line.findIndex(([a]) => a >= x);
  if (i <= 0) return line[i < 0 ? line.length - 1 : 0][1];
  return mix(line[i - 1][1], line[i][1], (x - line[i - 1][0]) / (line[i][0] - line[i - 1][0]));
};

/** Where the bow's edge is at a height, and half the hull's width at a place along the ship and a height. `fore` is the tip of the bow and `high` its top. */
export function bow(h: Pick<Hull, "length" | "beam" | "round" | "rake" | "bluff">, fore: number, high: number): { stem: (y: number) => number; wide: (x: number, y: number) => number } {
  const stem = (y: number) => fore - h.rake * (1 - Math.min(1, y / high)) ** 1.25;
  const wide = (x: number, y: number) => {
    const up = Math.min(1, Math.max(0, (y - 1) / (high - 1)));
    const from = mix(h.round - h.length * 0.1, h.round, up);
    const t = Math.min(1, Math.max(0, (x - from) / (stem(y) - from)));
    return (h.beam / 2) * (1 - t ** (h.bluff ? 2.2 : mix(1.7, 2.3, up))) ** (h.bluff ? 0.5 : mix(1, 0.55, up));
  };
  return { stem, wide };
}

/** Skins in several paints, made of four-cornered faces. `outline` and `thickness` are the box that they fill. */
export function skins(outline: readonly Point[], thickness: number): { face: (material: MaterialName, a: Vec3, b: Vec3, c: Vec3, d: Vec3) => void; pieces: () => Plate[] } {
  const all = new Map<MaterialName, [Vec3, Vec3, Vec3][]>();
  return {
    face: (material, a, b, c, d) => {
      const list = all.get(material) ?? [];
      all.set(material, list);
      for (const [p, q, r] of [[a, b, c], [a, c, d]] as const) {
        if (Math.hypot(...[0, 1, 2].map((k) => { const [i, j] = [(k + 1) % 3, (k + 2) % 3]; return (q[i] - p[i]) * (r[j] - p[j]) - (q[j] - p[j]) * (r[i] - p[i]); })) > 1e-6) list.push([p, q, r]);
      }
    },
    pieces: () => [...all].map(([material, facets]): Plate => ({ kind: "plate", material, frame: SPACE, outline, thickness, sheet: true, plain: true, only: "mesh", facets })),
  };
}
export const over = ([x, y, z]: Vec3): Vec3 => [x, y, -z];

/** A band along both sides of a ship: its lower and its upper edge on the starboard side, from the stern to the bow, and how far it stands out. */
export function strip(material: MaterialName, line: readonly (readonly [Vec3, Vec3])[], out: number): Piece[] {
  const { face, pieces } = skins(line.map(([low]): Point => [low[0], low[1]]), 2 * Math.max(...line.map(([low]) => low[2])));
  const rings = line.map(([low, high], i) => {
    const [a, b] = [line[Math.max(0, i - 1)][0], line[Math.min(line.length - 1, i + 1)][0]];
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const at = ([x, y, z]: Vec3, by: number): Vec3 => [x + ((a[2] - b[2]) / l) * by, y, z + ((b[0] - a[0]) / l) * by];
    return [at(low, -0.1), at(low, out), at(high, out), at(high, -0.1)];
  });
  const both = (a: Vec3, b: Vec3, c: Vec3, d: Vec3) => { face(material, a, b, c, d); face(material, over(d), over(c), over(b), over(a)); };
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < 4; k++) both(rings[i][k], rings[i + 1][k], rings[i + 1][(k + 1) % 4], rings[i][(k + 1) % 4]);
  const [first, last] = [rings[0], rings[rings.length - 1]];
  both(first[0], first[1], first[2], first[3]);
  both(last[3], last[2], last[1], last[0]);
  return pieces();
}

/** A ship's hull as one skin: from the keel up the side, over the bulwark and across the deck. The bow is fine at the water and full at the rail. */
export function hull(h: Hull): Piece[] {
  const [aft, fore] = [-h.length / 2, h.length / 2];
  const high = h.top(fore);
  const [under, upper] = h.paint ?? ["hull-navy", "house-white"];
  const { stem, wide: full } = bow(h, fore, high);
  const wide = (x: number, y: number) => Math.min(full(x, y), h.quarter?.(x) ?? h.beam);
  const even = Array.from({ length: 7 }, (_, i) => aft + ((h.round - h.length * 0.1 - aft) * i) / 6);
  const front = Array.from({ length: 18 }, (_, i) => mix(h.round - h.length * 0.1, fore, Math.sin(((i + 1) / 18) * (Math.PI / 2))));
  const stations = [...even, ...front, ...h.breaks].sort((a, b) => a - b);
  // the flat of the bottom rises to the stern
  const floor = (x: number) => Math.max(0, (aft + h.length * 0.2 - x) / (h.length * 0.2)) * h.deck * (h.tail ?? 0.45);
  const column = (x: number): Vec3[] => {
    const at = (y: number, inside = 0): Vec3 => {
      const along = x <= h.round - h.length * 0.1 ? x : mix(h.round - h.length * 0.1, stem(y), (x - (h.round - h.length * 0.1)) / (fore - (h.round - h.length * 0.1)));
      return [along - (along > h.round ? inside : 0), y, Math.max(0, wide(along, y) - inside)];
    };
    const low = floor(x);
    const top = h.top(x);
    // where the bottom has risen over the dark paint, that paint stops
    const band = Math.max(low, h.band + (h.sheer?.(x) ?? 0));
    const keel = at(low);
    return [[keel[0], low, 0], [keel[0], low, keel[2] * 0.86], at(Math.min(band, low + 0.9)), at(Math.min(band, Math.max(h.boot?.[1] ?? h.band * 0.7, low + 1))), at(band), at(mix(band, top, 0.5)), at(top), at(top, 0.22), [at(h.deck, 0.22)[0], h.deck, at(h.deck, 0.22)[2]], [at(h.deck, 0.22)[0], h.deck, 0]];
  };
  const columns = stations.map(column);
  const { face, pieces } = skins([[aft, 0], [stem(0), 0], [fore, high], [aft, h.top(aft)]], h.beam);
  const paint = (row: number): MaterialName => (h.boot && row < 3 ? h.boot[0] : row < 4 || row === 8 ? under : upper);
  for (let i = 0; i + 1 < columns.length; i++)
    for (let row = 0; row < 9; row++) {
      const [a, b, c, d] = [columns[i][row], columns[i + 1][row], columns[i + 1][row + 1], columns[i][row + 1]];
      face(paint(row), a, b, c, d);
      face(paint(row), over(d), over(c), over(b), over(a));
    }
  for (let row = 0; row < 8; row++) if (row !== 6 && row !== 7) face(paint(row), columns[0][row], columns[0][row + 1], over(columns[0][row + 1]), over(columns[0][row]));
  face(upper, columns[0][6], columns[0][7], over(columns[0][7]), over(columns[0][6]));
  face(upper, columns[0][8], over(columns[0][8]), over(columns[0][7]), columns[0][7]);
  const out: Piece[] = pieces();
  // the drawing's own hull: two flat outlines
  const plan = (y: number): Point[] => {
    const side = stations.filter((x, i) => i % 2 === 0 || x === aft).map((x): Point => [Math.min(x, stem(y)), wide(Math.min(x, stem(y)), y)]);
    return [...side, [stem(y), 0], ...side.map(([x, z]): Point => [x, -z]).reverse()];
  };
  out.push({ ...slab(under, plan(h.band), 0, h.band), only: "drawing" }, { ...slab(upper, plan(h.deck), h.band, h.deck), only: "drawing" });
  return out;
}

export const radome = (x: number, z: number, y: number, r: number): Piece[] => [cyl("house-white", [x, z], r * 0.35, y - r * 2.1, y - r * 0.6, 10), revolve("house-white", [x, z], [[0.001, y - r * 0.95], [r * 0.8, y - r * 0.9], [r * 0.98, y - r * 0.5], [r, y], [r * 0.87, y + r * 0.5], [r * 0.5, y + r * 0.87], [0.001, y + r]], 24)];
export const ball = (x: number, z: number, y: number, r: number): Piece => revolve("house-white", [x, z], Array.from({ length: 11 }, (_, i): Point => [Math.max(0.001, r * Math.sin(0.5 + ((Math.PI - 0.5) * i) / 10)), y - r * Math.cos(0.5 + ((Math.PI - 0.5) * i) / 10)]), 32);
/** Rails round a level outline. */
export const fence = (outline: readonly Point[], y: number, tall = 1.1, step = 1.8, skip = -1): Piece[] => outline.flatMap(([x, z], i) => {
  const [a, b] = outline[(i + 1) % outline.length];
  return i === skip ? [] : railing([x, y, z], [a, y, b], tall, step);
});
/** A band of windows round a bridge: the glass, and the white bars between the panes. */
export const windows = (outline: readonly Point[], y0: number, y1: number, pane: number): Piece[] => [
  slab("glass", outline, y0, y1, [0, 0], true),
  ...outline.flatMap(([x, z], i) => {
    const [a, b] = outline[(i + 1) % outline.length];
    const count = Math.max(1, Math.round(Math.hypot(a - x, b - z) / pane));
    return Array.from({ length: count }, (_, k): Piece => beam("house-white", [mix(x, a, k / count), y0, mix(z, b, k / count)], [mix(x, a, k / count), y1, mix(z, b, k / count)], 0.2));
  }),
];
const PALE: Partial<Record<MaterialName, MaterialName>> = { "pipe-steel": "house-white", dark: "hull-navy" };
/** The shared rails and doors take the ship's own two paints: fewer materials are fewer draws. */
const painted = (pieces: readonly Piece[]): Piece[] => pieces.map((piece) => ("material" in piece ? { ...piece, material: PALE[piece.material] ?? piece.material } : piece));

export const TWINS = { length: 85, beam: 18, deck: 8, top: 34 };

/** Bob and Doug. They are alike; each is drawn with its crane laid as its own photographs show it, Bob's towards the bow and Doug's towards the stern. */
export function twin(crane: 1 | -1): Piece[] {
  const [half, wall] = [TWINS.beam / 2, 0.45];
  const [aft, fore, roof] = [-16, 2, 15.3];
  const deck = 17.3;
  const out: Piece[] = [
    ...hull({ length: TWINS.length, beam: TWINS.beam, deck: TWINS.deck, band: 6.8, round: 21, rake: 5.4, breaks: [fore, fore + 0.02, 24], top: (x) => (x <= fore ? 9.3 : x < 24 ? 12.6 : 12.6 + ((x - 24) / 18.5) * 1.1) }),
    // the raised fore deck, and the wall that closes it
    slab("hull-navy", [[fore, half - 0.3], [20, half - 0.3], [27, half - 1.2], [33, half - 3.4], [38, 2.9], [38, -2.9], [33, 3.4 - half], [27, 1.2 - half], [20, 0.3 - half], [fore, 0.3 - half]], 11.3, 11.6),
    span("house-white", fore - wall, fore, TWINS.deck, roof, -half, half, true),
    // the open side walls, six arches each, with a deck over them
    span("house-white", aft, fore, roof - 0.25, roof, -half, half, true),
    ...fence([[aft + 0.2, -half + 0.2], [fore, -half + 0.2], [fore, half - 0.2], [aft + 0.2, half - 0.2]], roof),
  ];
  const pitch = (fore - aft) / 6;
  for (const s of SIDES) {
    const [z0, z1] = s > 0 ? [half - wall, half] : [-half, wall - half];
    out.push(span("house-white", aft, fore, 9.2, 10.1, z0, z1, true), span("house-white", aft, fore, 14, roof - 0.2, z0, z1, true));
    for (let i = 0; i <= 6; i++) {
      const x = Math.min(fore - 0.36, Math.max(aft + 0.36, aft + i * pitch));
      out.push(span("house-white", x - 0.36, x + 0.36, 10, 14.1, z0, z1, true));
      // the arches' rounded corners
      for (const way of [1, -1]) for (const [y, up] of [[14, -1], [10.1, 1]] as const) if ((i > 0 || way > 0) && (i < 6 || way < 0)) out.push({ kind: "plate", material: "house-white", frame: { o: [0, 0, (z0 + z1) / 2], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, outline: [[x + way * 0.35, y], [x + way * 0.95, y], [x + way * 0.55, y + up * 0.25], [x + way * 0.35, y + up * 0.7]], thickness: wall, plain: true, only: "mesh" });
    }
    // hoops along the working deck
    for (let x = -39; x < aft - 1; x += 2.2) out.push(pipe("house-white", [x, 9.2, s * (half - 0.4)], [x, 10.6, s * (half - 0.4)], 0.11), pipe("house-white", [x, 10.6, s * (half - 0.4)], [x, 11, s * (half - 1)], 0.11), pipe("house-white", [x, 11, s * (half - 1)], [x, 11, s * (half - 1.9)], 0.11));
    out.push(pipe("house-white", [-39, 10.9, s * (half - 0.95)], [aft, 10.9, s * (half - 0.95)], 0.07));
    // the dark covers over them, and the two posts that stand down the side
    out.push(span("hull-navy", -38.4, aft - 0.6, 10.98, 11.1, s > 0 ? half - 1.9 : 1 - half, s > 0 ? half - 1 : 1.9 - half));
    for (const x of [-7.6, -5.4]) out.push(span("hull-navy", x - 0.11, x + 0.11, 4.6, roof, s > 0 ? half : -half - 0.2, s > 0 ? half + 0.2 : -half));
    // slanting ribs on the side, a rubbing strake, and the freeing ports
    for (let x = -40; x < 8; x += 3.6) out.push(beam("hull-navy", [x, 4.6, s * (half + 0.06)], [x + 1.1, 6.7, s * (half + 0.06)], 0.24));
    for (const x of [3.6, 7.6, 11.6]) out.push(beam("house-white", [x + 3.2, 6.9, s * (half + 0.02)], [x, 11.3, s * (half + 0.02)], 0.24));
    out.push(span("house-white", 2, 13, 11.3, 11.5, s > 0 ? half : -half - 0.15, s > 0 ? half + 0.15 : -half));
    out.push(span("hull-navy", -42.4, 13, 6.6, 6.9, s > 0 ? half : -half - 0.18, s > 0 ? half + 0.18 : -half));
    for (let i = 0; i < 9; i++) out.push(span("hull-navy", -39 + i * 2.6, -38 + i * 2.6, 8.05, 8.35, s * half - 0.05, s * half + 0.05));
    for (const x of [4.5, 6.4, 8.3, 13]) out.push(span("hull-navy", x, x + 1.1, 11.7, 12, s * half - 0.05, s * half + 0.05));
    // a funnel on each side, with its pipes
    out.push(span("hull-navy", 12.4, 18.8, 11.5, deck, s > 0 ? 5.6 : -8.8, s > 0 ? 8.8 : -5.6, true), span("house-white", 13.8, 17, deck, 23.4, s > 0 ? 5.9 : -8.8, s > 0 ? 8.8 : -5.9, true), span("hull-navy", 13.75, 17.05, 23.35, 23.5, s > 0 ? 5.85 : -8.85, s > 0 ? 8.85 : -5.85));
    for (let i = 0; i < 5; i++) out.push(span("hull-navy", 13.7, 13.8, 21.3 + i * 0.3, 21.45 + i * 0.3, s * 7.35 - 0.9, s * 7.35 + 0.9));
    for (const [x, z, r, tall] of [[15.6, 6.8, 0.42, 1.9], [15, 8, 0.3, 1.5], [16.3, 7.9, 0.26, 1.2]] as const) out.push(pipe("hull-navy", [x, 23.3, s * z], [x - 0.3, 23.3 + tall * 0.55, s * z], r, 12), pipe("hull-navy", [x - 0.3, 23.3 + tall * 0.55, s * z], [x - 1.3, 23.3 + tall, s * (z + 0.2)], r, 12));
    out.push(...door(16.5, 11.6, s * 8.85), cyl("hull-navy", [36.2, s * 3.4], 0.35, 11.5, 12.5, 12), cyl("hull-navy", [33, s * 4.6], 0.35, 11.5, 12.5, 12));
    // the anchors, in their pockets under the rail
    out.push(beam("hull-navy", [35.3, 9.6, s * 4.7], [36.3, 7.6, s * 3.3], 0.42), beam("hull-navy", [35.2, 7.4, s * 4.1], [37, 7.8, s * 2.7], 0.5));
    // the fire hoses, red, on the platform between the funnels
    out.push(cyl("red", [15.8, s * 2.9], 0.24, 22.7, 23.5, 10), pipe("red", [15.2, 23.6, s * 2.9], [17, 24.2, s * 3.1], 0.2, 10));
  }
  // the house, its front leaning back, and the deck the bridge stands on
  const front: Frame = { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] };
  out.push({ kind: "plate", material: "hull-navy", frame: front, outline: [[12.4, 11.4], [26.6, 11.4], [25, deck], [12.4, deck]], thickness: 12.4 });
  const wing: Point[] = [[11.4, -9.1], [19.5, -9.1], [25.4, -6.3], [25.4, 6.3], [19.5, 9.1], [11.4, 9.1]];
  out.push(slab("hull-navy", wing, deck, deck + 0.18, [0, 0], true), ...fence(wing, deck + 0.18));
  const bridge = (by: number): Point[] => [[13.2 - by, -5 - by], [20.6 + by, -5 - by], [23.4 + by, -2.8 - by * 0.5], [23.4 + by, 2.8 + by * 0.5], [20.6 + by, 5 + by], [13.2 - by, 5 + by]];
  out.push(slab("house-white", bridge(0), deck, 18.7, [0, 0], true), ...windows(bridge(0.12), 18.7, 20, 1.5), slab("house-white", bridge(0.35), 20, 20.8, [0, 0], true), ...fence(bridge(0.1), 20.8));
  out.push(span("hull-navy", 14.4, 17.2, 22.5, 22.68, -4.6, 4.6, true), ...fence([[14.4, -4.6], [17.2, -4.6], [17.2, 4.6], [14.4, 4.6]], 22.68, 1, 1.6));
  for (const x of [14.7, 16.9]) for (const z of [-4.3, 4.3]) out.push(cyl("hull-navy", [x, z], 0.1, 20.8, 22.5, 8));
  // the mast: a dark lattice with its platforms, arms and lamps
  const mast = 19.4;
  for (const [dx, dz] of [[-1, -1], [-1, 1], [1, 1], [1, -1]] as const) {
    const next: Vec3 = [mast + dz * 0.75, 0, dx * -0.75];
    out.push(beam("hull-navy", [mast + dx * 0.75, 20.8, dz * 0.75], [mast + dx * 0.3, 32, dz * 0.3], 0.16, true));
    for (let i = 0; i < 6; i++) {
      const [a, b] = [1 - i * 0.1, 1 - (i + 1) * 0.1];
      out.push(beam("hull-navy", [mast + dx * 0.75 * a, 20.8 + i * 1.87, dz * 0.75 * a], [mast + (next[0] - mast) * b, 20.8 + (i + 1) * 1.87, next[2] * b], 0.08));
    }
  }
  for (const [y, wide] of [[25.2, 1.5], [28.4, 1.2], [31.2, 0.9]] as const) out.push(cyl("hull-navy", [mast, 0], wide, y, y + 0.12, 14), revolve("hull-navy", [mast, 0], [[wide, y + 0.85], [wide + 0.04, y + 0.95], [wide - 0.04, y + 0.95], [wide, y + 0.85]], 14));
  out.push(beam("hull-navy", [mast, 30.2, -3.4], [mast, 30.2, 3.4], 0.14), beam("house-white", [mast + 0.9, 27.6, -1.3], [mast + 0.9, 27.6, 1.3], 0.22), beam("hull-navy", [mast, 31.6, 0], [mast, TWINS.top, 0], 0.14));
  for (const z of [-3.2, -1.6, 1.6, 3.2]) out.push(cyl("house-white", [mast, z], 0.11, 30.3, 30.7, 8));
  out.push(...radome(21.4, -3.1, 24.1, 1), ...radome(21.4, 3.1, 24.1, 1), ...radome(18, 4.2, 23.4, 0.95), span("hull-navy", 17.4, 19, 20.8, 21.8, -3.6, -1.6));
  // the crane that lifts fairings: a white post on the arches' deck, and its long box of a boom laid flat
  const post = -8;
  const boom = (reach: number): number => post + crane * reach;
  out.push(cyl("house-white", [post, 1.6], 1.7, roof, 18, 24), span("house-white", post - 2.4, post + 2.4, 17.4, 21.4, -0.1, 3.3, true));
  out.push({ kind: "plate", material: "house-white", frame: { ...front, o: [0, 0, 1.6] }, outline: [[boom(-2), 17.7], [boom(-2), 21.2], [boom(16.6), 21.2], [boom(19.4), 20.2], [boom(19.4), 18.9], [boom(16.6), 17.9]], thickness: 2.6 });
  out.push(beam("house-white", [boom(1.6), 16.4, 1.6], [boom(9), 17.9, 1.6], 0.7, true), beam("hull-navy", [boom(17.6), 18.4, 1.6], [boom(8.4), 16.7, 1.6], 0.6, true), span("hull-navy", Math.min(boom(-2.45), boom(-2.35)), Math.max(boom(-2.45), boom(-2.35)), 18.2, 20.4, 0.4, 2.8));
  for (const z of [0.4, 2.8]) out.push(...railing([Math.min(boom(-2), boom(16)), 21.2, z], [Math.max(boom(-2), boom(16)), 21.2, z], 1, 1.6));
  // the davit for a small boat, on the port side
  out.push(span("house-white", -1.6, 0.4, roof, roof + 2.8, -7.8, -6.2, true), beam("house-white", [-0.6, roof + 2.4, -7], [-2.6, roof + 6, -8.6], 0.75, true), beam("house-white", [0.2, roof + 0.4, -6.6], [-2.2, roof + 5, -8.2], 0.4), span("hull-navy", -3.1, -2.3, roof + 5.4, roof + 6.4, -9, -8.2));
  return painted(out);
}

export const CAPSULE_SHIPS = { shannon: { length: 49.85, beam: 10.97 }, megan: { length: 52, beam: 11 } };
export const CAPSULE_TOP = 20.8;
/** Where a capsule rests on the working deck: how far from the stern, and how high. */
export const NEST = { x: 7.4, y: 4.5 };

/** Shannon and Megan. The two are alike but for their length, which is taken up in the working deck. */
export function capsuleShip({ length, beam: width }: { length: number; beam: number }): Piece[] {
  const half = width / 2;
  const stern = -length / 2;
  // the fore part is placed from the bow and the lifting frame from the stern
  const b = length / 2 - 24.925;
  const out: Piece[] = hull({ length, beam: width, deck: 3.66, band: 3.7, round: 12 + b, rake: 1.9, breaks: [stern + 1.5, stern + 1.52, 5 + b, 8.7 + b], top: (x) => (x < stern + 1.5 ? 4.25 : x <= 5 + b ? 4.95 : x < 8.7 + b ? 4.95 + ((x - 5 - b) / 3.7) * 2.3 : 7.25 + ((x - 8.7 - b) / 16.2) * 0.8) });
  out.push(slab("hull-navy", [[8 + b, half - 0.3], [13 + b, half - 0.35], [18 + b, half - 1.6], [22 + b, 1.9], [22 + b, -1.9], [18 + b, 1.6 - half], [13 + b, 0.35 - half], [8 + b, 0.3 - half]], 6.2, 6.4), span("house-white", 7.8 + b, 8 + b, 3.66, 7, -half + 0.25, half - 0.25));
  // the landing deck for a helicopter, on its posts, with its net held out by rails
  const [x0, x1, y] = [-14.6 + b, 8.2 + b, 9.7];
  const pad = (by: number): Point[] => [[x0 - by, -2.6], [x0 + 3 - by * 0.4, -half - by], [x1 - 3 + by * 0.4, -half - by], [x1 + by, -3], [x1 + by, 3], [x1 - 3 + by * 0.4, half + by], [x0 + 3 - by * 0.4, half + by], [x0 - by, 2.6]];
  out.push(slab("hull-navy", pad(0), y - 0.35, y, [0, 0], true));
  const [inner, outer] = [pad(0), pad(0.75)];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    if (i === 3) continue;
    const count = Math.max(1, Math.round(Math.hypot(inner[j][0] - inner[i][0], inner[j][1] - inner[i][1]) / 0.95));
    const at = (ring: readonly Point[], k: number, up: number): Vec3 => [mix(ring[i][0], ring[j][0], k / count), y + up, mix(ring[i][1], ring[j][1], k / count)];
    for (let k = 0; k < count; k++) out.push(beam("house-white", at(inner, k, -0.1), at(outer, k, 1.5), 0.11));
    out.push(beam("house-white", at(outer, 0, 1.5), at(outer, count, 1.5), 0.12), beam("house-white", at(inner, 0, 0.1), at(inner, count, 0.1), 0.16), beam("house-white", at(inner, 0, 0.8).map((v, d) => mix(v, at(outer, 0, 0.8)[d], 0.5)) as unknown as Vec3, at(inner, count, 0.8).map((v, d) => mix(v, at(outer, count, 0.8)[d], 0.5)) as unknown as Vec3, 0.07));
  }
  for (const s of SIDES) {
    const z = s * (half - 0.5);
    for (const x of [-14 + b, -12.3 + b, -9.8 + b, -5.3 + b, 2.6 + b, 7.2 + b]) out.push(beam("hull-navy", [x, 3.66, z], [x, y - 0.3, z], 0.38, true));
    for (const [from, to] of [[-13, -9.9], [-1.6, 2.5], [-9.6, -6.2]] as const) out.push(beam("hull-navy", [from + b, 4, z], [to + b, y - 0.4, z], 0.26));
    out.push(beam("hull-navy", [x0 + 1, y - 0.5, z], [x1, y - 0.5, z], 0.32));
    // the rails and gates on the sides
    out.push(...railing([4.6 + b, 4.95, s * (half - 0.15)], [8 + b, 7, s * (half - 0.15)], 1, 1.2));
    for (let i = 0; i < 6; i++) out.push(span("hull-navy", -17 + i * 3.3 + b, -15.4 + i * 3.3 + b, 4, 4.12, s * half - 0.05, s * half + 0.05));
    out.push(span("hull-navy", -11 + b, -9.4 + b, 4.15, 4.9, s * half - 0.05, s * half + 0.05));
    // a funnel on each side, leaning aft, with its pipes, and a radome beside it
    out.push({ kind: "plate", material: "house-white", frame: { o: [0, 0, s * 4], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, outline: [[9.2 + b, 7.2], [11.9 + b, 7.2], [11.3 + b, 13.4], [10.1 + b, 13]], thickness: 1.15 });
    for (const dz of [-0.28, 0.28]) out.push(pipe("hull-navy", [10.8 + b, 13, s * 4 + dz], [10.4 + b, 14.2, s * 4 + dz], 0.19, 10));
    out.push(...radome(12.4 + b, s * 3.1, 14.2, 0.75), ...door(14.6 + b, 8.95, s * 3.75));
    out.push(beam("hull-navy", [21.3 + b, 5.6, s * 2.35], [21.9 + b, 4.3, s * 1.75], 0.3), beam("hull-navy", [21.1 + b, 4.2, s * 2.15], [22.3 + b, 4.4, s * 1.4], 0.34));
    out.push(...railing([9.4 + b, 9, s * 4.4], [17 + b, 9, s * 4.4], 1, 1.5));
  }
  for (const x of [-14 + b, -9.8 + b, -5.3 + b, 2.6 + b, 7.2 + b]) out.push(beam("hull-navy", [x, y - 0.55, -half + 0.5], [x, y - 0.55, half - 0.5], 0.32));
  // the white room under it where the crew are looked after, on its dark base
  out.push(span("hull-navy", -4.8 + b, 5.6 + b, 3.66, 6, -4, 4, true), span("house-white", -4.8 + b, 2.6 + b, 6, 9.2, -4.1, 4.1, true), span("house-white", 3.4 + b, 6.6 + b, 3.66, 9, -3, 3, true));
  // the house: a dark base, the bridge, and a rail round its roof
  out.push(slab("hull-navy", [[9.2 + b, -4.7], [16.5 + b, -4.5], [19.3 + b, -3], [19.3 + b, 3], [16.5 + b, 4.5], [9.2 + b, 4.7]], 6.4, 8.95, [0, 0], true));
  const bridge = (by: number): Point[] => [[9.4 + b - by, -3.6 - by], [15.8 + b + by, -3.6 - by], [17.7 + b + by, -2.2 - by * 0.5], [17.7 + b + by, 2.2 + by * 0.5], [15.8 + b + by, 3.6 + by], [9.4 + b - by, 3.6 + by]];
  out.push(slab("house-white", bridge(0), 8.95, 10.1, [0, 0], true), ...windows(bridge(0.03), 10.1, 10.95, 1.15), slab("house-white", bridge(0.12), 10.95, 11.8, [0, 0], true), ...fence(bridge(0), 11.8, 1, 1.5));
  // the great radome, the mast and a radar
  out.push(cyl("house-white", [14.2 + b, 0], 1.1, 11.8, 12.4, 20), ball(14.2 + b, 0, 13.9, 2.05), beam("hull-navy", [10.7 + b, 11.8, 0], [10.7 + b, CAPSULE_TOP, 0], 0.24, true));
  for (const [h, wide] of [[14.6, 0.5], [16.6, 0.5], [18.7, 0.5], [20, 1.4]] as const) out.push(beam("hull-navy", [10.7 + b, h, -wide], [10.7 + b, h, wide], 0.12));
  out.push(...radome(17.2 + b, 1.6, 13.4, 0.42), cyl("house-white", [17 + b, -1.4], 0.12, 11.8, 13.4, 8), beam("house-white", [17 + b, 13.45, -2.2], [17 + b, 13.45, -0.6], 0.2));
  // the frame at the stern that lifts a capsule from the water, leaning in over the deck, and the arms that push it
  const lean = (up: number): number => stern + 1.6 + up * 0.36;
  const arch: Point[] = [[-4.5, 0], [-4.5, 6.6], [-2.9, 9.2], [2.9, 9.2], [4.5, 6.6], [4.5, 0]];
  for (let i = 0; i + 1 < arch.length; i++) out.push(beam("hull-navy", [lean(arch[i][1]), 3.8 + arch[i][1], arch[i][0]], [lean(arch[i + 1][1]), 3.8 + arch[i + 1][1], arch[i + 1][0]], 0.85, true));
  for (const s of SIDES) out.push(beam("hull-navy", [stern + 4.4, 3.7, s * 3.7], [lean(5.4) + 1.5, 8.6, s * 3.7], 0.42), beam("hull-navy", [lean(5.4) + 1.5, 8.6, s * 3.7], [lean(5), 9.2, s * 4.4], 0.34), cyl("hull-navy", [stern + 1.6, s * 4.5], 0.5, 3.66, 4.6, 12), beam("hull-navy", [lean(9.2), 13.4, s * 1.8], [lean(9.2) + 0.1, 12.5, s * 1.8], 0.36));
  out.push(cyl("hull-navy", [stern + NEST.x, 0], 1.9, 3.66, NEST.y, 28), span("hull-navy", stern + 6.4, stern + 8, 3.66, 4.5, -1.4, 1.4));
  return painted(out).map((piece) => ("material" in piece && piece.material === "hull-navy" ? { ...piece, material: "hull-black" } : piece));
}
