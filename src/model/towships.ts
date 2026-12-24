// Harvey Stone, the ship that tows Blue Origin's landing barge. Her length, width and depth are her designer's; what stands where is from the designer's own drawing of her, and photographs give the rest: the widths of her houses, and the deck, the containers and the domes that were added for Blue Origin.
// No name, mark or logo is drawn. The part's axis is the middle of the ship, y = 0 is the keel, +x is the bow and +z the starboard side.
import { both, flat } from "./boosterships.ts";
import { bars, rails } from "./chinaships.ts";
import { beam, container } from "./droneship.ts";
import { cyl, pipe, revolve, roundedRun, slab, span } from "./fleet/solids.ts";
import type { MaterialName } from "./materials.ts";
import type { Piece, Vec3 } from "./pieces.ts";
import { along, ball, bow, hull, mix, radome, skins, strip } from "./recoveryship.ts";
import { boat } from "./tianju.ts";

type Point = readonly [number, number];
type Ring = readonly [readonly Point[], number];
const SIDES = [1, -1] as const;

/** A convex shape through level outlines, each at its height: walls that lean, and a flat top and bottom. */
function loft(material: MaterialName, rings: readonly Ring[]): Piece[] {
  const { face, pieces } = skins(rings[0][0], 1);
  const at = ([outline, y]: Ring, i: number): Vec3 => { const [x, z] = outline[i % outline.length]; return [x, y, z]; };
  const [low, high, count] = [rings[0], rings[rings.length - 1], rings[0][0].length];
  for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < count; i++) face(material, at(rings[r], i), at(rings[r], i + 1), at(rings[r + 1], i + 1), at(rings[r + 1], i));
  for (let i = 1; i + 1 < count; i++) {
    face(material, at(high, 0), at(high, i), at(high, i + 1), at(high, 0));
    face(material, at(low, 0), at(low, i + 1), at(low, i), at(low, 0));
  }
  return pieces();
}

/** A pane on a leaning wall between two outlines: which wall, and the part of it that the pane fills, along and up. */
function pane(low: Ring, high: Ring, wall: number, [s0, s1, t0, t1]: readonly number[], material: MaterialName = "glass"): Piece {
  const at = (s: number, t: number): Vec3 => {
    const [a, b, c, d] = [low[0][wall], low[0][(wall + 1) % low[0].length], high[0][(wall + 1) % high[0].length], high[0][wall]];
    return [mix(mix(a[0], b[0], s), mix(d[0], c[0], s), t), mix(low[1], high[1], t), mix(mix(a[1], b[1], s), mix(d[1], c[1], s), t)];
  };
  const corners = [at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)];
  const less = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a: Vec3): Vec3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
  const u = unit(less(corners[1], corners[0]));
  const w = unit(cross(u, less(corners[3], corners[0])));
  const v = cross(w, u);
  return { kind: "plate", material, frame: { o: corners[0], u, v, w }, outline: corners.map((corner): Point => [dot(less(corner, corners[0]), u), dot(less(corner, corners[0]), v)]), thickness: 0.2, plain: true };
}

const sky = (lines: readonly (readonly [Vec3, Vec3])[], material: MaterialName = "deck-sky"): Piece => ({ ...rails(lines), material } as Piece);
/** A line on both sides, over the middle of the ship. */
const twice = (points: readonly Point[], y: number): [Vec3, Vec3][] => points.slice(1).flatMap(([x, z], i) => SIDES.map((s): [Vec3, Vec3] => [[points[i][0], y, s * points[i][1]], [x, y, s * z]]));
/** An outline on one side, wound the same way on both. */
const sided = (points: readonly Point[], s: number): Point[] => (s > 0 ? [...points] : points.map(([x, z]): Point => [x, -z]).reverse());

const half = <T>(list: readonly T[]): T[] => list.filter((_, i) => i % 2 === 0);
/** Is this a pipe less than a metre across? Its corners are all as far from its middle. */
const thin = (piece: Piece): boolean => piece.kind === "plate" && piece.outline.length === 14 && piece.outline.every(([x, y]) => Math.abs(Math.hypot(x, y) - Math.hypot(...piece.outline[0])) < 1e-6) && Math.hypot(...piece.outline[0]) < 0.5;
/** The same pieces, the thin pipes with half the sides. */
const slim = (pieces: readonly Piece[]): Piece[] => pieces.map((piece) => (piece.kind === "plate" && thin(piece) ? { ...piece, outline: half(piece.outline) } : piece));
/** A thin bent pipe. The balls in its bends are all but hidden. */
const bent = (points: readonly Vec3[], r: number, material: MaterialName): Piece[] => slim(roundedRun(points, r, material)).map((piece) => (piece.kind === "lathe" ? { ...piece, segs: 7, profile: half(piece.profile) } : piece));
/** A dome less than a metre across. */
const dome = (...at: Parameters<typeof radome>): Piece[] => radome(...at).map((piece) => (piece.kind === "lathe" ? { ...piece, segs: 10 } : piece));

export const HARVEY_STONE = { length: 64.8, beam: 18, depth: 7.8, top: 31.4 };
const [FORE, HALF, D] = [HARVEY_STONE.length / 2, HARVEY_STONE.beam / 2, HARVEY_STONE.depth];
/** The raised deck of the bow, the deck added over the winches, the walk round the bridge, and where the bridge's walls begin to lean, their eaves and the roof. */
const [UPPER, ADDED, WALK, SILL, EAVE, ROOF] = [10.7, 11.2, 16.6, 17.87, 20.1, 20.64];
const SHAPE = { length: HARVEY_STONE.length, beam: HARVEY_STONE.beam, round: 12.8, rake: 4.6 };
const TOP: readonly Point[] = [[-FORE, D + 0.06], [-30.9, 8.87], [2.9, 8.87], [4.2, UPPER], [18.2, UPPER], [31.6, 12.24], [FORE, 12.3]];
/** The middle of the black strake, which rises to the bow: the paint changes under it. */
const STRAKE: readonly Point[] = [[3.4, 7.55], [9.5, 7.56], [12.6, 7.66], [15.6, 7.87], [18.7, 8.15], [23.4, 8.74], [27.5, 9.34], [FORE, 10]];
/** The lower edge of the pale stripe under the strake: a point that widens to the bow. */
const STRIPE: readonly Point[] = [[12, 6.02], [14.7, 6.67], [17.5, 7.13], [20.5, 7.47], [23.4, 7.84], [26.4, 8.1], [29, 8.28], [FORE, 8.4]];
/** Half the hull's width where the stern is drawn in. */
const QUARTER: readonly Point[] = [[-FORE, 4.6], [-32, 6], [-31.4, 6.95], [-30.5, 7.75], [-29.5, 8.15], [-28.6, 8.35], [-23.7, 8.72], [-16.7, 8.94], [-12, HALF]];

const { stem, wide } = bow(SHAPE, FORE, 12.3);
/** A place on the hull's side. */
const side = (x: number, y: number): Vec3 => { const a = Math.min(x, stem(y)); return [a, y, Math.min(wide(a, y), along(QUARTER, a))]; };
const lines = (xs: readonly number[], low: (x: number) => number, high: (x: number) => number) => xs.map((x): readonly [Vec3, Vec3] => [side(x, low(x)), side(x, high(x))]);

export function harveyStone(): Piece[] {
  const out: Piece[] = [
    ...hull({ ...SHAPE, deck: D, band: 7.4, tail: 0.6, paint: ["hull-indigo", "ship-blue"], breaks: [...TOP.slice(1, -1), ...QUARTER.slice(1, -1), ...STRAKE.slice(0, -1)].map(([x]) => x), top: (x) => along(TOP, x), sheer: (x) => along(STRAKE, x) - 7.55, quarter: (x) => along(QUARTER, x) }),
    // the strake, the heavy fenders at the two ends, the pale stripe at the bow, the slots that let water off the deck, and the anchor's pocket
    ...strip("hull-black", lines([-28.6, -23.7, -16.7, -12, -0.4], () => 7.41, () => 7.69), 0.3),
    ...strip("hull-black", lines([3.4, 6.4, 9.5, 12.6, 15.6, 18.7, 21, 23.4, 25.5, 27.5], (x) => along(STRAKE, x) - 0.15, (x) => along(STRAKE, x) + 0.15), 0.3),
    ...strip("hull-black", ([[-FORE, 3.87], ...QUARTER.slice(0, 6)] as const).map(([x, z]): [Vec3, Vec3] => [[x, 6.95, z], [x, 7.78, z]]), 0.4),
    ...strip("hull-black", lines([27.5, 28.7, 29.7, 30.6, 31.3, 31.8, 32.15, FORE], (x) => mix(9.19, 9.75, (x - 27.5) / 4.9), (x) => mix(10.72, 10.97, (x - 27.5) / 4.9)), 0.5),
    ...strip("mark-white", lines([12, 13.3, 14.7, 16.4, 18.3, 20.5, 23.4, 26.4, 29, 30.3, 31.2, FORE], (x) => along(STRIPE, x), (x) => Math.min(along([[12, 6.1], [14.7, 6.95], [16.4, 7.35], [18.3, 7.76], [20.5, 8.2]], x) + Math.max(0, x - 20.5), along(STRAKE, x) - 0.15)), 0.12),
    ...strip("deck-sky", lines([-30.7, -28.6, -23.7, -16.7, -12, -0.4], () => 7.9, () => 8.02), 0.04),
    ...strip("hull-black", [[side(28.8, 7.4), side(29.3, 9.1)], [side(30.4, 7.4), side(31, 9.1)]], 0.14),
    // the decks: blue, with timber between the crash rails
    slab("deck-sky", both([[-32, 3.9], [-30.6, 7.4], [-28.6, 8.1], [-16.7, 8.7], [4.2, 8.75]]), D, D + 0.05),
    slab("deck-primer", both([[-30.4, 4], [-25.5, 6.8], [-8.7, 6.8]]), D + 0.05, D + 0.12),
    slab("deck-sky", both([4.2, 12.8, 17, 21, 24, 26.5, 28.5, 30, 31, 31.7].map((x): Point => [x, wide(x, UPPER) - 0.2])), UPPER - 0.15, UPPER),
    span("house-white", 4.25, 4.45, D, UPPER - 0.1, 0.3 - HALF, HALF - 0.3, true), span("deck-sky", 4.2, 4.5, D, 8.6, 0.4 - HALF, HALF - 0.4), span("glass", 4.18, 4.3, 7.9, 10.2, 0.4, 3.6),
    slab("mark-yellow", both([[-28.8, 0.9], [-28, 1.4], [-26.4, 0.7]]), D + 0.12, D + 0.16),
    // the wide roller at the stern, which the tow line runs over
    pipe("ship-blue", [-31.7, 7, -2.3], [-31.7, 7, 2.3], 1, 20, true),
  ];
  for (let i = 0; i < 5; i++) out.push(span("deck-sky", -24.6 + i * 3.1, -24.45 + i * 3.1, D + 0.1, D + 0.15, -6.7, 6.7));
  // the round fender over the bow's rail, in lengths with pale straps between them
  const round = [23.1, 25.3, 27.4, 29.2, 30.6, 31.6, 32.2, FORE].map((x): Vec3 => { const [a, , z] = side(x, 11.08); return [a + (x > 31 ? 0.25 : 0), 11.08 + (x - 23.1) * 0.046, z + (x > 32.3 ? 0 : 0.22)]; });
  for (const s of SIDES) {
    const turn = ([x, y, z]: Vec3): Vec3 => [x, y, s * z];
    for (let i = 0; i + 1 < round.length; i++) {
      const [a, b] = [round[i], round[i + 1]];
      const part = (t: number): Vec3 => turn([mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]);
      out.push(pipe("hull-black", part(-0.03), part(1.03), 0.45, 12));
      for (const t of i < 4 ? [0.05, 0.55] : [0.5]) out.push(pipe("mark-white", part(t), part(t + 0.04), 0.47, 12));
    }
    out.push(pipe("ship-blue", turn([22.2, 10.95, side(22.2, 11)[2]]), turn(round[0]), 0.34, 12));
  }
  return slim([...out, ...rail(), ...work(), ...added(), ...house(), ...bridge(), ...masts()]);
}

/** The crash rails on both sides of the working deck: posts and plates, a pipe along the top, and a second pipe outside it that comes in round the stern. */
function rail(): Piece[] {
  const out: Piece[] = [];
  for (const s of SIDES) {
    const turn = (points: readonly Vec3[]) => points.map(([x, y, z]): Vec3 => [x, y, s * z]);
    out.push(...bent(turn([[-9, 10.24, 6.95], [-25.6, 10.24, 6.95], [-28.2, 10.1, 5.5], [-30.9, 8.95, 3.95]]), 0.17, "ship-blue"), ...bent(turn([[-14.4, 10.2, 7], [-16.4, 9.85, 8.2], [-23.7, 9.85, 8.1], [-27.5, 9.8, 7.75], [-29.3, 9.4, 6.7], [-30.6, 8.9, 5]]), 0.14, "ship-blue"));
    out.push(slab("ship-blue", sided([[-26.2, 7], [-27.6, 7.7], [-21.7, 8.15], [-21.7, 7]], s), 9.9, 10));
    for (let i = 0; i < 7; i++) {
      const x = -9.2 - i * 2.42;
      const [y, z] = x < -14 ? [9.85, 8.15] : [9.6, 7.9];
      out.push(span("ship-blue", x - 1.8, x, D, 10.2, s * 6.95 - 0.08, s * 6.95 + 0.08, true), beam("ship-blue", [x - 2.1, 8.85, s * 8.6], [x - 2.1, y, s * z], 0.2), beam("ship-blue", [x - 2.1, y, s * z], [x - 2.1, 10.24, s * 6.95], 0.2));
    }
    // a bent yellow guide that keeps ropes off the rail, the holes for ropes in the bulwark, and small winches
    out.push(...bent(turn([[-22.2, 11.05, 6.95], [-20.9, 11.05, 6.95], [-19.6, 10.35, 6.95]]), 0.2, "mark-yellow"), cyl("mark-yellow", [-21.6, s * 6.95], 0.16, 10.2, 11, 8));
    for (const x of [-28, -19.5]) { const z = s * along(QUARTER, x); out.push(pipe("hull-indigo", [x, 8.4, z - 0.12], [x, 8.4, z + 0.12], 0.32, 16)); }
    out.push(cyl("ship-blue", [-28.6, s * 6.6], 0.35, D, 8.7, 12), pipe("deck-sky", [-2.6, 8.7, s * 6], [-2.6, 8.7, s * 7.3], 0.55, 14), pipe("deck-sky", [-2.6, 8.7, s * 6.9], [-2.6, 8.7, s * 7], 0.85, 16));
  }
  return out;
}

/** What works on the deck: the crane, the post that its arm rests on, and the winches for the tow line. */
function work(): Piece[] {
  const z = 6.41;
  const out: Piece[] = [
    cyl("deck-sky", [-7.94, z], 0.8, D, 8.6, 20), cyl("house-white", [-7.94, z], 0.76, 8.6, 13.85, 20), cyl("house-white", [-7.94, z], 0.95, 13.8, 14.05, 20),
    flat("house-white", [[-8.7, 14.05], [-7.1, 14.05], [-7.65, 16.75], [-8.6, 16.9]], z - 0.42, z + 0.42),
    flat("house-white", [[-16.9, 15.95], [-11, 15.95], [-8.1, 15.6], [-7.8, 16.7], [-16.9, 16.82]], z - 0.33, z + 0.33),
    span("house-white", -17.45, -16.85, 15.45, 17, z - 0.36, z + 0.36, true), pipe("hull-black", [-10.8, 15.85, z], [-8.6, 14.3, z], 0.17), pipe("hull-black", [-8.4, 17.1, z - 0.5], [-8.4, 17.1, z + 0.5], 0.3, 12),
    pipe("ship-blue", [-14.05, 8.8, 7.04], [-14.05, 16.5, 7.04], 0.18, 10, true), ...[-1.6, 1.6].map((d): Piece => pipe("ship-blue", [-14.05 + d, 8.8, 8.7], [-14.05, 12.2, 7.1], 0.12)),
  ];
  for (const [x, y, r] of [[-4.8, 9.25, 1.25], [-1.6, 9.4, 1.35]] as const) {
    out.push(pipe("deck-primer", [x, y, -1.9], [x, y, 1.9], r * 0.75, 20));
    for (const s of SIDES) out.push(pipe("deck-sky", [x, y, s * 1.9], [x, y, s * 2.05], r, 16), span("deck-sky", x - 1.2, x + 1.2, D, y, s * 2.3 - 0.2, s * 2.3 + 0.2));
  }
  return out;
}

/** What was added for Blue Origin: a deck over the winches on walls with openings, two containers, and the domes over the aerials. */
function added(): Piece[] {
  const [x0, x1] = [-8.4, 4.3];
  const out: Piece[] = [
    span("ship-blue", x0, x1, 10.75, ADDED, 0.05 - HALF, HALF - 0.05, true), span("deck-sky", x0 + 0.05, x1 - 0.05, ADDED, ADDED + 0.03, 0.1 - HALF, HALF - 0.1),
    ...container("house-white", -1.7, 6.3, 9, 4, 3.15, ADDED, false), ...container("house-white", -1.9, -4.75, 9.9, 2.9, 3.05, ADDED, false),
    // the second dome stands partly on a stand behind its container
    span("house-white", -10, -6.8, 14.05, 14.25, -7.4, -2.1, true), ...[-9.85, -6.95].flatMap((x) => [-7.25, -2.25].map((z): Piece => span("house-white", x - 0.1, x + 0.1, x < x0 ? D : ADDED, 14.05, z - 0.1, z + 0.1))),
    ...[-0.9, -7].map((x): Piece => ({ ...ball(x, -4.75, 16.6, 2.35), segs: 24 } as Piece)), ...radome(-0.8, 5.4, 17.6, 0.95).map((piece): Piece => (piece.kind === "lathe" ? { ...piece, segs: 16 } : piece)), cyl("ship-blue", [-0.8, 5.4], 0.16, 14.3, 16.3, 10),
    sky([[[-6.1, 14.35, 4.4], [2.7, 14.35, 4.4]], [[-6.1, 14.35, 8.2], [2.7, 14.35, 8.2]], [[-6.1, 14.35, 4.4], [-6.1, 14.35, 8.2]], [[2.7, 14.35, 4.4], [2.7, 14.35, 8.2]]], "mark-yellow"),
    sky([...twice([[x0, HALF - 0.2], [x1, HALF - 0.2]], ADDED), [[x0, ADDED, 7.6], [x0, ADDED, HALF - 0.2]], [[x0, ADDED, -1.8], [x0, ADDED, 5.2]]]),
  ];
  for (const y of [11.75, 12.95]) out.push(span("deck-grey", -6, -5.1, y, y + 1, 8.25, 8.5));
  for (const s of SIDES) for (const [a, b] of [[-8.3, -6.4], [-3.5, -2.8], [-1.05, -0.38], [3.7, 4.3]] as const) out.push(span("ship-blue", a, b, 8.8, 10.8, s * (HALF - 0.17) - 0.14, s * (HALF - 0.17) + 0.14, true));
  return out;
}

/** The white house under the bridge, with what stands round it: a box and an orange boat behind, life rafts at the sides, and the winch and the hoop at the bow. */
function house(): Piece[] {
  const plan = (by: number, from = 0): Point[] => both(([[9.1 - by, 4.2], [10.8, 5.9 + by], [22.2 + by, 5.9 + by], [23.67 + by, 5.2 + by / 2]] as const).slice(from));
  const [low, high]: Ring[] = [[plan(0), 14.58], [both([[9.1, 3.4], [9.8, 4.45], [20.3, 4.45], [21.4, 3.4]]), 16.42]];
  const out: Piece[] = [
    slab("house-white", plan(0), UPPER, 14.58, [0, 0], true), ...loft("house-white", [low, high]),
    slab("deck-sky", plan(0.04), UPPER, 11.5), slab("hull-indigo", plan(0.05), 11.62, 11.78), slab("hull-indigo", plan(0.05, 1), 13.7, 14.57),
    span("house-white", 5.4, 9.6, UPPER, 12.95, 5.3, 7.45, true), span("deck-sky", 5.37, 9.63, UPPER, 11.45, 5.27, 7.48), span("deck-grey", 4.7, 5.7, UPPER, 11.9, -4.6, -1.2),
    ...boat(7, 12.75, -7, 6.8, 2.5, 0.6), span("hull-orange-red", 4.3, 5.9, 12.8, 14, -7.8, -6.2), beam("hull-indigo", [6, UPPER, -5.2], [6, 11.9, -7], 0.4), beam("hull-indigo", [8.2, UPPER, -5.2], [8.2, 11.9, -7], 0.4),
    sky([...twice([[4.4, HALF - 0.2], [18.2, 8.5]], UPPER), [[4.4, UPPER, -8.6], [4.4, UPPER, -5]], [[4.4, UPPER, 3.8], [4.4, UPPER, 8.6]]]),
    ...[-0.92, 0.92].map((z): Piece => pipe("deck-sky", [26.6, 12.3, z - 0.08], [26.6, 12.3, z + 0.08], 1.25, 16)), pipe("mark-white", [26.6, 12.3, -0.85], [26.6, 12.3, 0.85], 0.85, 20), pipe("deck-sky", [26.6, 12.3, -2.6], [26.6, 12.3, 2.6], 0.35, 12), ...[-2, 2].map((z): Piece => span("deck-sky", 26, 27.2, UPPER, 12.4, z - 0.25, z + 0.25)),
    ...bent([[30.3, UPPER, -0.7], [30.3, 13.4, -0.7], [30.3, 13.4, 0.7], [30.3, UPPER, 0.7]], 0.28, "ship-blue"),
  ];
  for (const s of [0.34, 0.56, 0.73]) for (const [wall, a] of [[1, s], [5, 0.955 - s]] as const) out.push(pane(low, high, wall, [a, a + 0.045, 0.24, 0.6]));
  for (const s of SIDES) {
    const wall = (material: MaterialName, a: number, b: number, y0: number, y1: number): Piece => span(material, a, b, y0, y1, s * 5.94 - 0.05, s * 5.94 + 0.05);
    out.push(...[13.1, 16.7, 21.5].map((x) => wall("glass", x, x + 0.5, 11.95, 12.7)), wall("hull-indigo", 18.4, 19.2, 11, 12.75), wall("deck-grey", 11.05, 12.3, 11.55, 13.15), span("glass", 23.65, 23.75, 11.95, 12.7, s * 1.2 - 0.25, s * 1.2 + 0.25));
    for (const [z, y] of [[7.2, 11.4], [7.9, 11.4], [7.2, 12], [7.9, 12]] as const) out.push(pipe("house-white", [13.6, y, s * z], [14.9, y, s * z], 0.31, 12));
    out.push(span("ship-blue", 13.8, 14.7, UPPER, 11.15, s * 7.55 - 0.7, s * 7.55 + 0.7));
    for (const [x, z] of [[23.7, 6.4], [24.9, 5.9]] as const) out.push(cyl("ship-blue", [x, s * z], 0.24, UPPER, 11.9, 12));
  }
  return out;
}

/** The glass of a block's walls: which wall, and the panes in it. */
type Glass = readonly (readonly [number, readonly (readonly number[])[]])[];
const TALL = [[0.06, 0.94, 0.06, 0.9]];
const PAIR = [[0.05, 0.47, 0.06, 0.9], [0.53, 0.95, 0.06, 0.9]];
const FRONT = [[0.04, 0.36, 0.1, 0.9], [0.44, 0.66, 0.4, 0.9], [0.73, 0.95, 0.4, 0.9]];
/** The bridge in three blocks: across the ship, ahead of that, and a smaller one that looks aft. Each goes from its foot to its eaves and in to its roof; `over` are the walls with more glass over the eaves. */
const BLOCKS: readonly { foot: Point[]; eave: Point[]; roof: Point[]; top: number; paint: MaterialName; glass: Glass; over: readonly number[] }[] = [
  { foot: [[12.7, 7.5], [15, 7.55], [16.2, 2.95]], eave: [[12.7, 7.95], [15.9, 7.95], [17.1, 3.1]], roof: [[12.7, 7.2], [15.4, 7.2], [16.6, 2.6]], top: ROOF, paint: "ship-blue", glass: [[0, PAIR], [1, FRONT], [3, FRONT.map(([a, b, c, d]) => [1 - b, 1 - a, c, d])], [4, PAIR], [5, [[0.03, 0.15, 0.06, 0.9], [0.85, 0.97, 0.06, 0.9]]]], over: [] },
  { foot: [[14, 2.9], [17.9, 3.3], [18.7, 2.4], [19.4, 1]], eave: [[14, 3.2], [18.7, 3.75], [19.7, 2.8], [20.5, 1.15]], roof: [[14, 2.6], [17.4, 2.9], [18.3, 2.2], [19, 0.9]], top: 21.05, paint: "ship-blue", glass: [[0, [[0.7, 0.95, 0.38, 0.9]]], [1, TALL], [2, TALL], [3, TALL], [4, TALL], [5, TALL], [6, [[0.05, 0.3, 0.38, 0.9]]]], over: [1, 2, 3, 4, 5] },
  { foot: [[9.1, 1.6], [9.6, 2.75], [12.8, 2.75]], eave: [[8.5, 1.8], [9.15, 3.2], [12.8, 3.2]], roof: [[9.6, 1.4], [10.2, 2.5], [12.8, 2.5]], top: 21, paint: "house-white", glass: [[0, TALL], [1, [[0.06, 0.3, 0.38, 0.9]]], [3, [[0.7, 0.94, 0.38, 0.9]]], [4, TALL], [5, PAIR]], over: [0, 4, 5] },
];

/** The walk round the bridge, and the bridge, its walls leaning out under dark glass. */
function bridge(): Piece[] {
  const walk = (points: readonly Point[]): Piece[] => [slab("house-white", points, WALK - 0.28, WALK, [0, 0], true), slab("deck-sky", points, WALK, WALK + 0.03)];
  const out: Piece[] = [
    ...walk(both([[8.1, 5], [9.5, 7.2], [12.4, 7.6], [14.7, 7.6], [16.9, 3.9]])), ...walk(both([[14, 4.6], [20, 4.6], [21.4, 3.4]])),
    sky(twice([[8.2, 2.6], [6.3, 3.7], [6.3, 5.7], [9.5, 7.2], [12.4, 7.6], [14.7, 7.6], [16.5, 4.6], [20, 4.6], [21.4, 3.4], [21.4, 0]], WALK)),
  ];
  for (const { foot, eave, roof, top, paint, glass, over } of BLOCKS) {
    const [a, b, c]: Ring[] = [[both(foot), SILL], [both(eave), EAVE], [both(roof), top]];
    const middle = foot.reduce((sum, [x]) => sum + x, 0) / foot.length;
    out.push(slab("deck-sky", a[0], WALK, 17.5, [0, 0], true), slab("house-white", a[0], 17.5, SILL), slab("hull-indigo", a[0].map(([x, z]): Point => [x + Math.sign(x - middle) * 0.03, z + Math.sign(z) * 0.03]), 17.56, 17.72));
    out.push(...loft("house-white", [a, b]), ...loft(paint, [b, c]), slab("house-white", c[0], top, top + 0.03));
    for (const [wall, panes] of glass) for (const cut of panes) out.push(pane(a, b, wall, cut));
    for (const wall of over) out.push(pane(b, c, wall, [0.08, 0.92, 0.14, 0.86]));
  }
  for (const s of SIDES) {
    // the after corners of the walk, each with a red nozzle that throws water and the pipe that feeds it
    out.push(...walk(sided([[8.2, 2.6], [6.3, 3.7], [6.3, 5.7], [9.5, 7.2]].reverse() as unknown as Point[], s)));
    out.push(...bent([[7, WALK, s * 4.7], [7, 15.5, s * 4.7], [9.4, 15.4, s * 3.4]], 0.28, "house-white"), ...monitor(7, WALK, s * 4.7));
    // the casing of an exhaust, let in at the side between the blocks, and its pipe, which leans aft over the roof
    out.push(slab("house-white", sided([[10.9, 2.95], [12.75, 3.75], [12.75, 2.6], [10.9, 2.6]], s), WALK, 19.2, [0, 0], true), cyl("deck-primer", [11.9, s * 3.2], 0.38, 19.2, 21.2, 14), pipe("deck-primer", [11.9, 21.1, s * 3.2], [11.2, 23, s * 3.3], 0.36, 14), pipe("glass", [11.2, 22.98, s * 3.3], [11.18, 23.04, s * 3.3], 0.3, 14));
  }
  return out;
}
/** A red nozzle that throws water over the stern, on its white post. */
const monitor = (x: number, y: number, z: number): Piece[] => [cyl("house-white", [x, z], 0.24, y, y + 1.5, 12), span("red", x - 0.55, x + 0.55, y + 1.5, y + 2.15, z - 0.35, z + 0.35), pipe("red", [x - 0.4, y + 1.9, z], [x - 1.9, y + 2.5, z], 0.17, 10)];

/** What stands on the roof: the mast with its three galleries, the radars, grey boxes for the air, lamps, domes and long aerials. */
function masts(): Piece[] {
  const [x, foot, top] = [13.5, ROOF, 30.3];
  const thin: [Vec3, Vec3, number][] = [];
  for (const [y, long] of [[22.7, 2.3], [25.4, 1.9], [27.9, 1.8]] as const) {
    const corners: Point[] = [[x - 0.9, -1.45], [x + long - 0.9, -1.45], [x + long - 0.9, 1.45], [x - 0.9, 1.45]];
    corners.forEach(([a, b], i) => {
      const [c, d] = corners[(i + 1) % 4];
      for (const up of [0, 0.45, 1.15]) thin.push([[a, y + up, b], [c, y + up, d], up ? 0.07 : 0.14]);
      thin.push([[a, y, b], [a, y + 1.15, b], 0.09], [[(a + c) / 2, y, (b + d) / 2], [(a + c) / 2, y + 1.15, (b + d) / 2], 0.07]);
    });
    thin.push([[x - 0.9, y, 0], [x + long - 0.9, y, 0], 0.2], [[x, y - 0.9, 0], [x + long - 1, y, 0], 0.14]);
  }
  for (let y = foot + 0.6; y < 29.4; y += 0.7) thin.push([[x - 0.85, y, -0.35], [x - 0.85, y, 0.35], 0.06]);
  for (const s of SIDES) thin.push([[x - 0.85, foot, s * 0.35], [x - 0.85, 31.2, s * 0.35], 0.1], [[x - 0.1, 25.3, s * 0.2], [10.7, foot + 0.3, s * 1.6], 0.24]);
  const out: Piece[] = [
    pipe("hull-indigo", [x, foot, 0], [x, top, 0], 0.27, 12, true), bars("hull-indigo", thin),
    span("deck-grey", 14.4, 16.2, ROOF, 22, -1.7, 0.1, true), span("deck-grey", 14.4, 16.2, ROOF, 22, 0.4, 2, true),
    cyl("hull-indigo", [17.2, 0.4], 0.14, 21, 22.5, 8), span("house-white", 16.9, 17.5, 22.4, 22.9, 0.1, 0.7), span("house-white", 15.3, 19.1, 22.95, 23.15, 0.28, 0.52), span("house-white", x + 0.7, x + 1.1, 23.9, 24.5, -0.2, 0.2), span("house-white", x - 0.2, x + 2, 24.5, 24.66, -0.1, 0.1),
    ...dome(x + 0.6, 1, 26.6, 0.42), ...dome(x - 1.2, 0, 30.3, 0.4), ...dome(15.4, -3.3, 22.4, 0.62), ...dome(15.8, 3.6, 22.2, 0.5), ...monitor(10.6, 21, 0.4),
    sky([...twice([[12.8, 7], [15.3, 7], [16.5, 2.9], [17.3, 2.8], [18.2, 2.1], [18.9, 0]], ROOF + 0.05), ...twice([[9.7, 0], [9.7, 1.4], [10.3, 2.4], [12.6, 2.6], [12.8, 7]], ROOF + 0.05)]),
  ];
  for (const s of SIDES) {
    // the lamps that search the water, and the long aerials
    for (const [a, z, y] of [[13, 6.6, ROOF], [18, 1.6, 21]] as const) out.push(cyl("ship-blue", [a, s * z], 0.17, y, y + 1.2, 10), revolve("house-white", [a, s * z], [[0.001, y + 1.2], [0.3, y + 1.35], [0.34, y + 1.7], [0.26, y + 2], [0.001, y + 2.1]], 14));
    out.push(bars("house-white", [[[13.8, ROOF, s * 6.9], [13.8, 30, s * 6.9], 0.07]]));
  }
  return out;
}
