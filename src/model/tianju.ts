// Tianju, a Chinese ship for a rocket stage to land on: a wide clear deck between two rows of blast walls, and a tall house at the bow. Its lengths, widths and depth are sourced; everything else is measured from two photographs, one of each side.
// Its stern was not finished in the one photograph of it, and is drawn plain. No name, mark or logo is drawn. The part's axis is the middle of the ship, y = 0 is the keel, +x is the bow and +z the starboard side.
import { bars, rails } from "./chinaships.ts";
import { cyl, pipe, slab, span } from "./fleet/solids.ts";
import type { MaterialName } from "./materials.ts";
import type { Piece, Vec3 } from "./pieces.ts";
import { bow, mix, over, skins } from "./recoveryship.ts";

type Point = readonly [number, number];
type Line = readonly Point[];
const SIDES = [1, -1] as const;

export const TIANJU = { length: 140, beam: 40, deckWidth: 52, depth: 9.6, top: 44.7 };
const D = TIANJU.depth;
const FORE = TIANJU.length / 2;
/** Where the hull's square stern is, and the first place where the bow rounds in. */
const AFT = -66;
const ROUND = 53;
const START = ROUND - TIANJU.length * 0.1;
const HIGH = 18.5;
/** The upper deck round the house, and the one on the bow. */
const UPPER = 13;
const BOW_DECK = 17.2;

/** The height of a line at a place along the ship. */
const along = (line: Line, x: number): number => {
  const i = line.findIndex(([a]) => a >= x);
  if (i <= 0) return line[i < 0 ? line.length - 1 : 0][1];
  const [[a, b], [c, d]] = [line[i - 1], line[i]];
  return mix(b, d, (x - a) / (c - a));
};

const FLOOR: Line = [[AFT, 3.6], [-62, 2.9], [-58, 2.8], [-47, 0]];
const TOP: Line = [[42, D], [43.5, 9.9], [45, 10.6], [46.5, 11.6], [48, 12.6], [49, UPPER], [57, UPPER], [60, 18], [FORE, HIGH]];
// the lower edge of the blue band round the bow
const CROWN: Line = [[57, UPPER + 0.05], [60.3, 18.1], [60.6, 17.65], [63, 17], [66, 16.6], [68, 16.1], [69, 15.6]];
// two white stripes sweep up from the side to the bow: the edges of each, and the top of the blue over them
const LOW: readonly [Line, Line] = [[[-45, 5.3], [0, 5.3], [17, 5.45], [32, 5.8], [45, 6.3], [53, 7], [60, 8.2], [64, 9.9], [67, 11.6], [68.6, 12.7], [70, 13]], [[-45, 5.3], [0, 5.65], [32, 6.2], [45, 6.8], [54, 7.7], [58, 8.5], [62, 10.2], [64.5, 11.6], [66, 12.9]]];
const HIGHER: readonly [Line, Line] = [[[-45, 5.3], [0, 6.1], [17, 6.5], [32, 7.3], [42, 8.2], [49, 9.3], [54, 10.7], [57.5, 12.6], [57.51, 12.9]], [[-45, 5.3], [0, 6.4], [17, 6.9], [32, 7.7], [42, 8.8], [48, 9.9], [52, 11.6], [55, 12.7], [57.5, 12.9]]];
const SWEEP: Line = [[-45, 5.3], [0, 6.6], [11.6, 6.75], [21, 7.4], [32, 8.4], [40, 9.7], [45, 11], [48.5, 12.7], [57.5, 12.9]];

function hull(): Piece[] {
  const { stem, wide } = bow({ length: TIANJU.length, beam: TIANJU.beam, round: ROUND, rake: 4, bluff: true }, FORE, HIGH);
  const { face, pieces } = skins([[AFT, 0], [stem(0), 0], [FORE, HIGH], [AFT, D]], TIANJU.beam);
  // a place along the ship: straight as far as the bow, and then a share of the way to its edge
  const at = (x: number, y: number, inside = 0): Vec3 => {
    const to = x <= START ? x : mix(START, stem(y), (x - START) / (FORE - START));
    return [to - (to > ROUND ? inside : 0), y, Math.max(0, wide(to, y) - inside)];
  };
  const stations = [AFT, -62, -58, -47, -45, 0, 11.6, 17.5, 28, START, 42, 43.5, 45, 46.5, 48, 49, 49.02, 52, 54, 55.5, 57, 57.5, 58.7, 60, 60.02, 60.3, 60.6, 62, 63.5, 65, 66.6, 66.62, 67.6, 68.4, 69, 69.02, 69.5, 69.82, 69.84, 69.95, FORE];
  const column = (x: number): { points: Vec3[]; paints: MaterialName[] } => {
    const low = along(FLOOR, x);
    const level = (line: Line): number => {
      let y = 9;
      for (let i = 0; i < 8; i++) y = along(line, at(x, y)[0]);
      return y;
    };
    // near the edge of the bow the blue runs up on both sides of a white patch
    const patch = x >= 69.84;
    const [a, d, crown, top] = [level(LOW[0]), level(LOW[1]), level(CROWN), level(TOP)];
    const past = x >= 66.62;
    const [b, c, e, f] = past ? [crown, crown, crown, crown] : [d, level(HIGHER[0]), level(HIGHER[1]), level(SWEEP)];
    const blue = x >= 69.02 && !patch;
    const lines = [Math.min(a, 5.6), blue ? crown : a, b, Math.max(b, c), Math.max(b, c, e), Math.max(b, c, e, f), Math.max(crown, b), top].map((y, i) => Math.min(y, i < 6 ? top - 0.2 : top));
    const heights = [low + 0.4, low + 1.6, mix(low + 1.6, lines[0], 0.5), lines[0]];
    const paints: MaterialName[] = ["ship-red", "ship-red", "ship-red", "ship-red", "ship-red"];
    const bands: readonly (readonly [MaterialName, number])[] = [["hull-indigo", 3], ["house-white", 2], ["hull-indigo", 2], ["house-white", 1], ["hull-indigo", 2], ["house-white", 3], ["hull-indigo", 1]];
    bands.forEach(([paint, count], i) => {
      for (let k = 1; k <= count; k++) heights.push(mix(lines[i], lines[i + 1], k / count));
      for (let k = 0; k < count; k++) paints.push(paint);
    });
    const deck = x < 49.01 ? D : x < 60.01 ? UPPER : BOW_DECK;
    const keel = at(x, low);
    const inner = at(x, deck, 0.25);
    const floor: MaterialName = x < 17.4 ? "deck-plum" : "deck-primer";
    return { points: [[keel[0], low, 0], [keel[0], low, keel[2] * 0.93], ...heights.map((y) => at(x, y)), at(x, Math.max(top, deck), 0.25), inner, [inner[0], deck, 0]], paints: [...paints, "house-white", "house-white", floor] };
  };
  const columns = stations.map(column);
  for (let i = 0; i + 1 < columns.length; i++)
    for (let row = 0; row + 1 < columns[0].points.length; row++) {
      const [a, b] = [columns[i].points, columns[i + 1].points];
      const paint = columns[i].paints[row];
      face(paint, a[row], b[row], b[row + 1], a[row + 1]);
      face(paint, over(a[row + 1]), over(b[row + 1]), over(b[row]), over(a[row]));
    }
  const { points, paints } = columns[0];
  for (let row = 0; row + 1 < points.length; row++) face(paints[row], points[row], points[row + 1], over(points[row + 1]), over(points[row]));
  const plan = (y: number): Point[] => {
    const side = stations.filter((_, i) => i % 2 === 0).map((x): Point => { const [a, , c] = at(x, y); return [a, c]; });
    return [...side, ...side.map(([x, z]): Point => [x, -z]).reverse()];
  };
  return [...pieces(), { ...slab("ship-red", plan(5.6), 0, 5.6), only: "drawing" }, { ...slab("hull-indigo", plan(D), 5.6, D), only: "drawing" }, { ...slab("house-white", plan(HIGH).map(([x, z]): Point => [Math.max(60, x), z]), D, HIGH), only: "drawing" }];
}

/** A flat shape seen from the side of the ship, as thick across it as from z0 to z1. */
const wedge = (material: MaterialName, outline: Line, z0: number, z1: number, drawn = false): Piece => ({ kind: "plate", material, frame: { o: [0, 0, (z0 + z1) / 2], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, outline, thickness: z1 - z0, plain: true, ...(drawn ? {} : { only: "mesh" }) });

/** The deck: how far it stands out over both sides, the hull's longer starboard half at the stern, and what is on it. */
function deck(): Piece[] {
  const [half, wing] = [TIANJU.beam / 2, TIANJU.deckWidth / 2];
  const { face, pieces } = skins([[-31, 6.5], [17.5, 6.5], [17.5, D], [-31, D]], TIANJU.deckWidth);
  const out: Piece[] = [
    wedge("ship-red", [[-FORE, 4.4], [AFT, 3.6], [AFT, 5.3], [-FORE, 5.3]], -5, half - 0.01, true),
    wedge("house-white", [[-FORE, 5.3], [AFT, 5.3], [AFT, D - 0.02], [-FORE, D - 0.02]], -5, half - 0.01, true),
    slab("deck-plum", [[-FORE + 0.1, -4.9], [AFT, -4.9], [AFT, half - 0.25], [-FORE + 0.1, half - 0.25]], D - 0.02, D),
  ];
  for (const s of SIDES) {
    // the part over the side: a flat top, a blue edge and a sloping underside, cut back at its forward end
    const [a, b, c, d]: Vec3[] = [[-31, D, half - 0.25], [-31, D, wing], [6.5, D, wing], [17.5, D, half - 0.25]];
    const under: Vec3[] = [[-31, 6.5, half - 0.25], [-31, 7.9, wing], [6.5, 7.9, wing], [17.5, 6.5, half - 0.25]];
    const flip = (material: MaterialName, p: Vec3, q: Vec3, r: Vec3, t: Vec3) => (s > 0 ? face(material, p, q, r, t) : face(material, over(t), over(r), over(q), over(p)));
    flip("deck-plum", a, b, c, d);
    flip("hull-indigo", under[3], under[2], under[1], under[0]);
    for (const [p, q, r, t] of [[b, under[1], under[2], c], [c, under[2], under[3], d], [a, under[0], under[1], b], [d, under[3], under[0], a]]) flip("hull-indigo", p, q, r, t);
    out.push({ ...slab("hull-indigo", [[-31, s * half], [-31, s * wing], [6.5, s * wing], [17.5, s * half]], 7.9, D), only: "drawing" });
    out.push(rails([[[-FORE * (s > 0 ? 1 : 0.94) + 0.2, D, s * (half - 0.15)], [-31, D, s * (half - 0.15)]], [[-31, D, s * (half - 0.15)], [-31, D, s * (wing - 0.15)]], [[-31, D, s * (wing - 0.15)], [6.4, D, s * (wing - 0.15)]], [[6.4, D, s * (wing - 0.15)], [17.4, D, s * (half - 0.15)]], [[17.4, D, s * (half - 0.15)], [42, D, s * (half - 0.15)]], [[49.2, UPPER, s * (half - 0.4)], [51.5, UPPER, s * (half - 0.4)]]]));
    for (const x of [-60, -53, 23, 27]) for (const dx of [-0.5, 0.5]) out.push(cyl("house-white", [x + dx, s * (half - 1.4)], 0.3, D, D + 0.9, 10));
    // a propeller in a ring under each side of the stern, on its own post
    out.push(span("ship-red", -59, -55.6, 1.6, 3.4, s * 10 - 0.5, s * 10 + 0.5), pipe("ship-red", [-58.6, 1.5, s * 10], [-55.4, 1.5, s * 10], 0.6, 12), ...propeller(-59.2, 1.5, s * 10));
  }
  out.push(...pieces(), rails([[[-FORE + 0.2, D, -4.8], [-FORE + 0.2, D, half - 0.2]], [[AFT + 0.2, D, 0.2 - half], [AFT + 0.2, D, -5]]]));
  for (const [x, way, z0, z1] of [[16.5, 1, 9.8, 19.4], [16.5, 1, -0.6, 8.2], [16.5, 1, -20, -2.2], [-39.5, -1, 2, 19.8], [-39.5, -1, -20, -0.4]] as const) out.push(...blastWall(x, way, z0, z1));
  // a row of studs across the deck, and a post with a box at its port edge
  for (let z = -13; z <= 19; z += 1.6) out.push(span("house-white", -4.15, -3.85, D, D + 0.25, z - 0.15, z + 0.15));
  out.push(pipe("house-white", [8.8, D, -25.4], [8.8, D + 3.2, -25.4], 0.12), span("house-white", 8.3, 9.3, D + 2.2, D + 3.4, -25.8, -25));
  return out;
}

/** A wall against the blast: its sloping face is turned to the landing deck, and ribs hold it up behind. */
function blastWall(x: number, way: 1 | -1, z0: number, z1: number): Piece[] {
  const tall = 4.1;
  const at = (dx: number, dy: number): Point => [x + way * dx, D + dy];
  const out: Piece[] = [wedge("house-white", [at(-0.8, 0), at(-0.6, 0), at(0.8, tall), at(0.45, tall)], z0, z1, true), wedge("house-white", [at(0.4, 2.4), at(0.75, 2.4), at(0.75, 2.6), at(0.4, 2.6)], z0, z1), wedge("house-white", [at(0.4, tall), at(0.95, tall), at(0.95, tall + 0.12), at(0.4, tall + 0.12)], z0, z1)];
  const count = Math.round((z1 - z0) / 1.5);
  for (let i = 0; i <= count; i++) {
    const thick = i === 0 || i === count ? 0.2 : 0.1;
    const z = mix(z0 + 0.1, z1 - 0.1, i / count);
    out.push(wedge("house-white", [at(-0.7, 0), at(0.8, 0), at(0.8, tall), at(0.6, tall)], z - thick / 2, z + thick / 2));
  }
  return out;
}

/** Four blades in a ring that is open at both ends, its axis along the ship. */
function propeller(x: number, y: number, z: number): Piece[] {
  const n = 20;
  const { face, pieces } = skins([[x - 0.6, y - 1.5], [x + 0.6, y - 1.5], [x + 0.6, y + 1.5], [x - 0.6, y + 1.5]], 3);
  const at = (i: number, r: number, dx: number): Vec3 => [x + dx, y + r * Math.sin((i / n) * 2 * Math.PI), z + r * Math.cos((i / n) * 2 * Math.PI)];
  const section: Line = [[1.2, -0.6], [1.4, -0.6], [1.5, 0.5], [1.25, 0.6]];
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
    const [[r, a], [q, b]] = [section[k], section[(k + 1) % 4]];
    face("ship-red", at(i, r, a), at(i, q, b), at(i + 1, q, b), at(i + 1, r, a));
  }
  return [...pieces(), ...[0, 1, 2, 3].map((k): Piece => { const t = (k * Math.PI) / 2 + 0.4; return { kind: "plate", material: "yellow", frame: { o: [x, y, z], u: [0, Math.sin(t), Math.cos(t)], v: [0.6, 0.8 * Math.cos(t), -0.8 * Math.sin(t)], w: [0.8, -0.6 * Math.cos(t), 0.6 * Math.sin(t)] }, outline: [[0.2, -0.2], [0.95, -0.4], [1.15, 0], [0.95, 0.4], [0.2, 0.2]], thickness: 0.08, plain: true, only: "mesh" }; }), pipe("yellow", [x - 0.5, y, z], [x + 0.7, y, z], 0.28, 12)];
}

/** A closed boat, round in section and drawn in at both ends; `cut` leaves off what is over that share of its height. */
export function boat(x: number, y: number, z: number, long: number, wide: number, cut = 1): Piece[] {
  const { face, pieces } = skins([[x - long / 2, y - wide / 2], [x + long / 2, y - wide / 2], [x + long / 2, y + wide / 2], [x - long / 2, y + wide / 2]], wide);
  const n = 12;
  const at = (i: number, k: number): Vec3 => {
    const t = -1 + (2 * i) / 10;
    const r = Math.max(0.02, (1 - Math.abs(t) ** 3) ** 0.6) * (wide / 2);
    const a = (k / n) * 2 * Math.PI;
    return [x + (t * long) / 2, y + Math.min(r * Math.sin(a) * (Math.sin(a) > 0 ? 0.95 : 1), wide * (cut - 0.5)), z + r * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8];
  };
  for (let i = 0; i < 10; i++) for (let k = 0; k < n; k++) face("hull-orange-red", at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), at(i, k));
  return pieces();
}

/** The house at the bow, with its bridge, the open walkways out to both sides, the exhausts and the mast. */
function house(): Piece[] {
  const both = (line: Line): Point[] => [...line, ...[...line].reverse().map(([x, z]): Point => [x, -z])];
  const roof = 24.9;
  const out: Piece[] = [
    slab("house-white", both([[50.5, 12.4], [60.4, 12.4], [62, 10.6]]), UPPER, roof, [0, 0], true),
    // the bridge leans out over the house, with glass all round, and has a wide roof
    slab("glass", both([[52, 11.4], [59, 11.4], [61, 8.4]]), roof, 26.5, [0, 0], true),
    slab("house-white", both([[52, 11.7], [59.2, 11.7], [61.3, 8.6]]), roof, 25.4),
    slab("house-white", both([[50.6, 13.2], [59.4, 13.2], [62.2, 9.4]]), 26.5, 26.9, [0, 0], true),
    span("house-white", 52, 58, 26.9, 29.6, 1.8, 8.3, true),
    span("house-white", 52, 58, 26.9, 29.6, -8.8, -1.2, true),
    span("house-white", 51.6, 58.4, 29.6, 29.9, -9.2, 8.6, true),
    rails(both([[51, 12.8], [59.3, 12.8], [61.8, 9.2]]).map(([x, z], i, all): [Vec3, Vec3] => { const [a, b] = all[(i + 1) % all.length]; return [[x, 26.9, z], [a, 26.9, b]]; })),
  ];
  for (let i = 0; i <= 14; i++) out.push(span("house-white", 61, 61.12, 25.4, 26.5, -8.4 + i * 1.2 - 0.08, -8.4 + i * 1.2 + 0.08));
  const window = (x: number, y: number, z: number): Piece => span("glass", x - 0.02, x + 0.04, y - 0.55, y + 0.55, z - 0.35, z + 0.35);
  for (const z of [10.1, 4.7, 1.8, -1.8, -4.9, -9.8]) out.push(window(62, 22, z));
  for (const z of [9.6, -3.4, -5]) out.push(window(62, 18.9, z));
  for (const s of SIDES) {
    for (const [x, y] of [[58.5, 22], [54, 19], [58.5, 19]] as const) out.push(span("glass", x - 0.35, x + 0.35, y - 0.55, y + 0.55, s * 12.42 - 0.04, s * 12.42 + 0.04));
    // the walkway: a floor between four walls, on two curved arms from the house
    const [z0, z1] = s > 0 ? [12.4, 27] : [-27, -12.4];
    out.push(span("deck-primer", 50.6, 54.9, 22.9, 23.1, z0, z1), span("house-white", 50.5, 50.65, 22.9, 24.9, z0, z1, true), span("house-white", 54.85, 55, 22.9, 24.9, z0, z1, true), span("house-white", 50.5, 55, 22.9, 24.9, s * 26.92 - 0.08, s * 26.92 + 0.08, true));
    const arm: Line = [[23.4, 22.9], [20.2, 22], [17.6, 21], [15.4, 19.6], [13.8, 17.6], [13.2, 15.4], [13.2, UPPER]];
    for (const x of [51, 54.5]) {
      for (let i = 0; i + 1 < arm.length; i++) out.push(pipe("house-white", [x, arm[i][1], s * arm[i][0]], [x, arm[i + 1][1], s * arm[i + 1][0]], 0.28, 8, i % 2 === 0));
      out.push(pipe("house-white", [x, 21, s * 17.6], [x, 22.9, s * 17.6], 0.2), pipe("house-white", [x, UPPER, s * 16], [x, 20, s * 16], 0.2));
    }
    out.push(span("house-white", 50.6, 56, 19.8, 20, s > 0 ? 12.4 : -16.2, s > 0 ? 16.2 : -12.4));
    // the lifeboat, held out over the side by two bent arms
    out.push(...boat(57, 18.5, s * 22.4, 8, 3.7), wedge("house-white", [[53.6, 17], [60.4, 17], [60.4, 17.2], [53.6, 17.2]], s * 22.4 - 1.68, s * 22.4 + 1.68));
    for (const x of [53, 61]) {
      const path: Line = [[18.6, x > 60 ? 18 : UPPER], [19, 20.4], [20.2, 21.8], [22.4, 22.1]];
      for (let i = 0; i + 1 < path.length; i++) out.push(pipe("house-white", [x, path[i][1], s * path[i][0]], [x, path[i + 1][1], s * path[i + 1][0]], 0.26, 8, i === 0));
      out.push(pipe("house-white", [x, 22.1, s * 22.4], [mix(x, 57, 0.3), 19.6, s * 22.4], 0.06), pipe("house-white", [x, x > 60 ? 18 : 14, s * 18.7], [x, 16.9, s * 21.6], 0.18));
    }
  }
  for (const [x, z, y] of [[52.8, -5.4, 32.5], [54.6, -5.2, 32.9], [53, -7.4, 31.8], [54.8, -7.3, 32]] as const) out.push(pipe("house-white", [x, 29.9, z], [x, y - 0.6, z], 0.55, 14), pipe("house-white", [x, y - 0.8, z], [x, y, z - 1], 0.55, 14), pipe("glass", [x, y - 0.05, z - 0.94], [x, y + 0.01, z - 1.02], 0.46, 14));
  return [...out, ...mast()];
}

/** The lattice mast on the roof: a wide foot, a platform, a narrow tower with three yards, and a pole; and the small one on the bow. */
function mast(): Piece[] {
  const thin: [Vec3, Vec3, number][] = [];
  const tower = (x: number, z: number, y0: number, y1: number, w0: number, w1: number, bays: number, chord: number) => {
    const at = (c: number, t: number): Vec3 => [x + mix(w0, w1, t) * (c === 1 || c === 2 ? 1 : -1), mix(y0, y1, t), z + mix(w0, w1, t) * (c > 1 ? 1 : -1)];
    for (let c = 0; c < 4; c++) {
      thin.push([at(c, 0), at(c, 1), chord]);
      for (let i = 0; i < bays; i++) thin.push([at((c + i) % 2 ? c : (c + 1) % 4, i / bays), at((c + i) % 2 ? (c + 1) % 4 : c, (i + 1) / bays), chord * 0.6], [at(c, (i + 1) / bays), at((c + 1) % 4, (i + 1) / bays), chord * 0.6]);
    }
  };
  tower(53.6, -0.6, 29.9, 34.4, 2.4, 1.5, 4, 0.3);
  tower(53.6, -0.5, 34.4, 42, 0.95, 0.8, 7, 0.24);
  for (const y of [36.8, 39.2, 41.6]) thin.push([[53.6, y, -3.2], [53.6, y, 2.4], 0.26], [[53.6, y - 0.7, -1.4], [53.6, y, -3.1], 0.2], [[53.6, y - 0.7, 0.6], [53.6, y, 2.3], 0.2]);
  thin.push([[53.6, 42, -0.5], [53.6, 44.7, -0.5], 0.28]);
  tower(68.4, 0, BOW_DECK, 24.6, 0.75, 0.25, 6, 0.18);
  return [bars("house-white", thin), span("house-white", 51.4, 55.8, 34.35, 34.45, -3.6, 2.6), { ...pipe("house-white", [53.6, 29.9, -0.5], [53.6, 44.7, -0.5], 0.8, 8, true), only: "drawing" }];
}

/** What stands on the deck between the house and the walls, and the winches on the bow. */
function gear(): Piece[] {
  const out: Piece[] = [
    // a long low shed with ribs, and a small room with windows on its forward end
    span("deck-plum", 28, 42, D, 13.1, -13, -5, true), span("glass", 37.4, 42.2, 13.9, 15, -13.1, -8.4), span("deck-plum", 37.3, 42.3, 13.1, 13.9, -13.2, -8.3, true), span("deck-plum", 36.9, 42.7, 15, 15.2, -13.6, -7.9, true),
    pipe("house-white", [28, 13.3, -13.1], [37.4, 13.3, -13.1], 0.16), span("glass", 30, 31.6, D + 0.1, 12, -13.04, -12.9),
    ...boat(33.5, D + 1.5, -18, 7.4, 2.6, 0.55), ...boat(31.6, D + 2.2, -18, 2.4, 2.2),
    // the yellow crane: a post, a box that turns on it, and an arm bent over at its end
    cyl("yellow", [20, -15], 0.95, D, D + 2.6, 16), span("yellow", 19, 21.4, D + 2.6, D + 4.6, -16.1, -13.9, true), pipe("yellow", [20.2, D + 4.2, -15], [14.6, D + 7.4, -17.4], 0.5, 8, true), pipe("yellow", [20.4, D + 2.8, -15.2], [16.6, D + 5.8, -16.7], 0.25), pipe("yellow", [14.8, D + 7.4, -17.3], [12.2, D + 6.6, -18.4], 0.4, 8),
  ];
  for (let x = 28.4; x < 42; x += 0.9) for (const z of [-13.06, -4.94]) out.push(span("house-white", x - 0.06, x + 0.06, D, 13.1, z - 0.06, z + 0.06));
  for (const x of [37.5, 39.8, 42.1]) for (const z of [-13.05, -8.45]) out.push(span("deck-plum", x - 0.15, x + 0.15, 13.9, 15, z - 0.1, z + 0.1));
  // a white frame that lifts the small boat, and a winch beside it
  for (const x of [39.4, 42.6]) out.push(pipe("house-white", [x, D, -19], [x + (41 - x) * 0.4, D + 4, -17.6], 0.3), pipe("house-white", [x, D, -15.6], [x + (41 - x) * 0.4, D + 4, -17.6], 0.24));
  out.push(pipe("house-white", [40, D + 4, -17.6], [42, D + 4, -17.6], 0.4), pipe("house-white", [44.4, D + 0.9, -18.4], [44.4, D + 0.9, -16], 0.7, 12));
  for (const s of SIDES) out.push(pipe("deck-grey", [64.6, BOW_DECK + 1.3, s * 3.2], [64.6, BOW_DECK + 1.3, s * 7.4], 1.15, 16), span(s > 0 ? "yellow" : "deck-grey", 63.6, 65.8, BOW_DECK, BOW_DECK + 1.9, s * 5.4 - 0.7, s * 5.4 + 0.7), pipe("hull-indigo", [68.2, 15, s * 5.2], [70, 13.8, s * 5.5], 1.5, 16), cyl("house-white", [66.6, s * 6.6], 0.35, BOW_DECK, BOW_DECK + 1, 12));
  return out;
}

export const tianju = (): Piece[] => [...hull(), ...deck(), ...house(), ...gear()];
