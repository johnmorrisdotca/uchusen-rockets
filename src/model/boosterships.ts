// Liberty Star and Freedom Star, the twins that brought back the Space Shuttle's boosters. Length, width and depth are NASA's; what stands where is from NASA's deck plans, and the heights are measured from five NASA photographs that agree with one another.
// No name, mark or logo is drawn. The part's axis is the middle of the ship, y = 0 is the keel, +x is the bow and +z the starboard side.
import { bars, rails } from "./chinaships.ts";
import { beam } from "./droneship.ts";
import { cyl, pipe, slab, span } from "./fleet/solids.ts";
import type { MaterialName } from "./materials.ts";
import type { Piece, Vec3 } from "./pieces.ts";
import { bow, hull, mix, radome, skins, windows } from "./recoveryship.ts";
import { boat } from "./tianju.ts";

type Point = readonly [number, number];
const SIDES = [1, -1] as const;

export const BOOSTER_SHIPS = { length: 53.6, beam: 11.3, depth: 4.6, top: 22.2 };
const [FORE, HALF, D] = [BOOSTER_SHIPS.length / 2, BOOSTER_SHIPS.beam / 2, BOOSTER_SHIPS.depth];
const SHAPE = { length: BOOSTER_SHIPS.length, beam: BOOSTER_SHIPS.beam, round: 7.9, rake: 4.2 };
const HIGH = 10;
/** The top of the blue paint, the deck over the after half of the house, the one that the bridge stands on, and the bridge's roof. */
const BAND = 3.7;
const DECK = 7.2;
const BRIDGE = 9.8;
const ROOF = 12.4;
/** The top of the side along the ship: open at the stern, a low wall along the working deck, a raised deck, and a wall that rises to the bow. */
const RAIL: readonly Point[] = [[-21, D + 0.1], [-20.98, 5.75], [-7.4, 5.75], [-6.8, 7.25], [9.1, 7.45], [10.6, 8.6], [15, 8.95], [19, 9.3], [FORE, HIGH]];
const rail = (x: number): number => {
  const i = RAIL.findIndex(([a]) => a >= x);
  if (i <= 0) return RAIL[i < 0 ? RAIL.length - 1 : 0][1];
  return mix(RAIL[i - 1][1], RAIL[i][1], (x - RAIL[i - 1][0]) / (RAIL[i][0] - RAIL[i - 1][0]));
};
const both = (line: readonly Point[]): Point[] => [...line, ...[...line].reverse().map(([x, z]): Point => [x, -z])];
const loop = (outline: readonly Point[], y: number, skip = -1): Piece => rails(outline.flatMap(([x, z], i): [Vec3, Vec3][] => { const [a, b] = outline[(i + 1) % outline.length]; return i === skip ? [] : [[[x, y, z], [a, y, b]]]; }));
const flat = (material: MaterialName, outline: readonly Point[], z0: number, z1: number): Piece => ({ kind: "plate", material, frame: { o: [0, 0, (z0 + z1) / 2], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, outline, thickness: z1 - z0, plain: true });

/** `crane`: how each ship's own photographs show it, laid over the deck or standing up. */
export function boosterShip(crane: "laid" | "raised"): Piece[] {
  const { wide } = bow(SHAPE, FORE, HIGH);
  const out: Piece[] = [
    ...hull({ ...SHAPE, deck: D, band: BAND, tail: 0.85, paint: ["hull-indigo", "house-white"], breaks: RAIL.slice(0, -1).map(([x]) => x), top: rail }),
    slab("hull-white-worn", [[-26.6, -HALF + 0.3], [-1.5, -HALF + 0.3], [-1.5, HALF - 0.3], [-26.6, HALF - 0.3]], D, D + 0.05),
    slab("hull-white-worn", both([-6.9, 5, 9, 12, 15, 18, 20.5, 22.5, 24, 25, 25.6].map((x): Point => [x, wide(x, DECK) - 0.2])), DECK - 0.15, DECK),
    // the wall under the raised deck
    span("house-white", -1.7, -1.5, D, DECK - 0.1, -HALF + 0.1, HALF - 0.1, true),
    ...band(wide),
    ...house(),
    ...masts(),
    ...stern(crane),
  ];
  // the funnel on the port side, its top sloping aft under a blue cap
  out.push(flat("house-white", [[-5.95, DECK], [-1.3, DECK], [-1.55, 11.85], [-4.95, 10.95]], -HALF + 0.02, -3.65), flat("roof-blue", [[-4.95, 10.95], [-1.55, 11.85], [-1.6, 12.45], [-5, 11.55]], -HALF, -3.63));
  for (let i = 0; i < 4; i++) out.push(pipe("hull-black", [-2.4 - i * 0.7, 11.9 - i * 0.18, -4.6], [-2.8 - i * 0.7, 12.6 - i * 0.18, -4.6], 0.16));
  // the orange boat in its cradle on the starboard side, with the small crane that lowers it
  out.push(...boat(-2.3, 8.95, 3.9, 7.2, 2.4, 0.68), span("hull-black", -3.6, -1.6, 8.9, 9.9, 3.4, 4.4), span("deck-grey", -4.6, 0.4, DECK, 7.4, 2.8, 5), pipe("deck-grey", [-0.6, DECK, 2.3], [-0.6, 10, 2.3], 0.24), pipe("deck-grey", [-0.6, 9.9, 2.3], [-2.1, 11.8, 3.2], 0.2), pipe("deck-grey", [-2.1, 11.8, 3.2], [-2.4, 10.6, 3.8], 0.12));
  for (const x of [-4.4, -2.3, -0.2]) out.push(span("deck-grey", x - 0.12, x + 0.12, 7.4, 8.2, 2.9, 4.9));
  for (const s of SIDES) {
    for (const x of [0.9, 2.6]) out.push(pipe("house-white", [x, DECK + 0.55, s * 4.9], [x + 1.4, DECK + 0.55, s * 4.9], 0.38, 14));
    for (const x of [7.66, 4.63, 2.22]) out.push(pipe("hull-black", [x, 6.2, s * (HALF - 0.05)], [x, 6.2, s * (HALF + 0.03)], 0.2));
    for (const x of [12.2, 8.2, 5.8]) out.push(pipe("hull-black", [x, 9, s * 3.9], [x, 9, s * 3.98], 0.2));
    // the openings for ropes, the anchor, and the pale edge of the deck along the side
    for (const [x, y] of [[24.6, 8.8], [14.9, 8.05], [-11.8, 5.2], [-20.2, 5.2]] as const) out.push(span("glass", x - 0.3, x + 0.3, y - 0.14, y + 0.14, s * wide(x, y) - 0.12, s * wide(x, y) + 0.06));
    const z = s * (wide(22.8, 6.5) + 0.12);
    out.push(pipe("hull-black", [22.4, 5.95, z], [23.2, 5.95, z], 0.2), ...[-0.45, 0.45].map((d): Piece => beam("hull-black", [22.8 + d * 0.8, 5.95, z], [22.8 + d * 1.2, 6.95, z + s * 0.12], 0.3)));
    out.push(span("house-white", -26.7, 6, D - 0.12, D + 0.02, s * (HALF + 0.04) - 0.06, s * (HALF + 0.04) + 0.06));
  }
  return out;
}

/** The blue band that slants down each side at the bow. */
function band(wide: (x: number, y: number) => number): Piece[] {
  const { face, pieces } = skins([[15.3, BAND], [17.75, BAND], [19.25, 9.3], [16.8, 9.1]], BOOSTER_SHIPS.beam);
  const at = (i: number, k: number, s: 1 | -1, out = 0.08): Vec3 => {
    const top = rail(mix(16.8, 19.25, i / 6)) - 0.02;
    // the same heights as the hull's own rows, so the band lies flat on it
    const y = k < 2 ? mix(BAND, mix(BAND, top, 0.5), k) : top;
    const x = mix(mix(15.3, 17.75, i / 6), mix(16.8, 19.25, i / 6), (y - BAND) / (top - BAND));
    return [x + 0.03, y, s * (wide(x, y) + out)];
  };
  for (const s of SIDES) {
    const flip = (a: Vec3, b: Vec3, c: Vec3, d: Vec3) => (s > 0 ? face("hull-indigo", a, b, c, d) : face("hull-indigo", d, c, b, a));
    for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) {
      flip(at(i, k, s), at(i + 1, k, s), at(i + 1, k + 1, s), at(i, k + 1, s));
      flip(at(i, k + 1, s, -0.1), at(i + 1, k + 1, s, -0.1), at(i + 1, k, s, -0.1), at(i, k, s, -0.1));
    }
    for (let i = 0; i < 6; i++) for (const [k, p, q] of [[0, i + 1, i], [2, i, i + 1]] as const) flip(at(p, k, s), at(q, k, s), at(q, k, s, -0.1), at(p, k, s, -0.1));
    for (let k = 0; k < 2; k++) for (const [i, p, q] of [[0, k, k + 1], [6, k + 1, k]] as const) flip(at(i, p, s), at(i, q, s), at(i, q, s, -0.1), at(i, p, s, -0.1));
  }
  return pieces();
}

/** The house under the bridge, the walk round the bridge, and the bridge with its blue roof. */
function house(): Piece[] {
  const low = both([[2.6, 3.95], [10.6, 3.95], [12.8, 3.7], [14, 2.6], [14.6, 1.1]]);
  const walk: Point[] = [[8.75, 4.9], [12.4, 4.9], [13.8, 3.9], [14.6, 2.2], [14.85, 0.8]];
  const bridge = both([[3.8, 1.25], [5.6, 2.7], [10, 2.7], [10, 3.9], [12.2, 3.9], [13.1, 3], [13.6, 1.7], [13.85, 0.6]]);
  const roof = both([[3.1, 1.7], [5.3, 3.3], [9.5, 3.4], [9.5, 4.5], [12.5, 4.5], [13.6, 3.5], [14.2, 2], [14.45, 0.7]]);
  const out: Piece[] = [
    slab("house-white", low, DECK, BRIDGE - 0.1, [0, 0], true),
    slab("house-white", [[2.6, -3.95], [8.75, -3.95], [8.75, 3.95], [2.6, 3.95]], BRIDGE - 0.1, BRIDGE),
    slab("house-white", both(walk), BRIDGE - 0.1, BRIDGE, [0, 0], true),
    slab("house-white", bridge, BRIDGE, 11.1, [0, 0], true),
    ...windows(bridge, 11.1, 11.95, 1.15),
    slab("house-white", bridge, 11.95, ROOF - 0.35),
    slab("roof-blue", roof, ROOF - 0.35, ROOF, [0, 0], true),
    loop(roof, ROOF),
    rails([[[8.7, BRIDGE, 3.85], [2.7, BRIDGE, 3.85]], [[2.7, BRIDGE, 3.85], [2.7, BRIDGE, -3.85]], [[2.7, BRIDGE, -3.85], [8.7, BRIDGE, -3.85]]]),
    rails(SIDES.map((s): [Vec3, Vec3] => [[1.8, DECK, s * (HALF - 0.2)], [9, DECK, s * (HALF - 0.2)]])),
  ];
  // the solid wall round the front of the walk
  const wall = both(walk);
  for (let i = 0; i + 1 < wall.length; i++) {
    const [[a, b], [c, d]] = [wall[i], wall[i + 1]];
    out.push(beam("house-white", [a, 11, b], [c, 11, d], 0.16));
    const l = Math.hypot(c - a, d - b);
    out.push({ kind: "plate", material: "house-white", frame: { o: [(a + c) / 2, 10.45, (b + d) / 2], u: [(c - a) / l, 0, (d - b) / l], v: [0, 1, 0], w: [-(d - b) / l, 0, (c - a) / l] }, outline: [[-l / 2, -0.65], [l / 2, -0.65], [l / 2, 0.65], [-l / 2, 0.65]], thickness: 0.12, plain: true });
  }
  return out;
}

/** The tall mast with its platform and radar, the radar mast, the lamp mast at the bow, a dome and the long aerials. */
function masts(): Piece[] {
  const [low, high] = [ROOF, 19.05];
  const floor: Point[] = [[2.7, -2.3], [5.3, -2.3], [5.3, 2.3], [2.7, 2.3]];
  return [
    pipe("house-white", [4, low, 0], [4, 21.9, 0], 0.17, 8, true), pipe("house-white", [23.9, DECK, 0], [24.9, 17.3, 0], 0.13, 8, true),
    slab("house-white", floor, high, high + 0.1, [0, 0], true), loop(floor, high + 0.1),
    span("house-white", 2, 6.2, 21.95, 22.15, -0.14, 0.14), span("house-white", 3.4, 4.4, 20.6, 20.7, -1.3, 1.3),
    bars("house-white", [
      [[4.9, high, -0.9], [9.6, low, -1.1], 0.2], [[4.9, high, 0.9], [9.6, low, 1.1], 0.2], [[2.8, high, 0], [2.8, low, 0], 0.18], [[2.8, 15.4, 0], [7.2, 15.5, 0], 0.14],
      [[10.6, low, -1.1], [10.6, 15.85, -0.9], 0.16], [[10.6, low, 0.1], [10.6, 15.85, -0.1], 0.16], [[13.4, low, -0.5], [10.9, 15.85, -0.5], 0.16], [[10.6, 14.2, -1], [10.6, 14.2, 0], 0.1],
      [[13.2, low, -2.4], [13.2, 22.2, -2.4], 0.06], [[13, low, 2.4], [13, 19, 2.4], 0.05], [[3.2, high, 2.2], [3.2, 22.6, 2.2], 0.05], [[5.2, high, -2.2], [5.2, 21.6, -2.2], 0.05],
      [[24.8, 16.9, 0], [14.1, ROOF + 0.8, 0], 0.04], [[24.5, 13.6, 0], [18.6, 9.3, -4.1], 0.04], [[24.5, 13.6, 0], [18.6, 9.3, 4.1], 0.04],
    ]),
    slab("house-white", [[10.2, -1.1], [11.2, -1.1], [11.2, 0.1], [10.2, 0.1]], 15.85, 15.95), cyl("house-white", [10.7, -0.5], 0.28, 15.95, 16.8, 12), span("house-white", 9, 12.4, 16.8, 17.05, -0.62, -0.38),
    ...radome(7.85, -2.4, 14, 0.62), ...radome(6.6, 2.6, 13.4, 0.35), cyl("house-white", [7.85, -2.4], 0.2, low, 13, 10),
    ...[16.8, 15.2, 13.3].flatMap((y): Piece[] => [cyl("hull-black", [24.72 + (y - 15) * 0.1, 0.32], 0.14, y - 0.2, y + 0.25, 8), span("house-white", 24.4 + (y - 15) * 0.1, 24.9 + (y - 15) * 0.1, y - 0.28, y - 0.2, -0.1, 0.5)]),
    ...([[12.6, 3.6], [12.6, -3.6]] as const).map(([x, z]): Piece => pipe("hull-black", [x, ROOF + 0.9, z], [x + 0.35, ROOF + 0.9, z], 0.24, 12)),
    // the windlass and the posts on the bow
    pipe("deck-grey", [20.4, DECK + 0.6, -1.4], [20.4, DECK + 0.6, 1.4], 0.42, 12), ...SIDES.map((s): Piece => cyl("house-white", [17.6, s * 1.9], 0.24, DECK, DECK + 0.8, 10)),
  ];
}

/** The working deck: four reels for the parachutes, the towing winch, a second boat, and the crane at the stern. */
function stern(crane: "laid" | "raised"): Piece[] {
  const out: Piece[] = [];
  for (const x of [-16.3, -13.2, -10.2, -7.2]) {
    out.push(pipe("deck-grey", [x, 5.95, 2.2], [x, 5.95, 4.4], 0.45, 14), span("deck-grey", x - 0.9, x + 0.9, D, 4.85, 2, 4.6));
    for (const z of [2.1, 4.5]) out.push(pipe("deck-grey", [x, 5.95, z - 0.05], [x, 5.95, z + 0.05], 1.15, 20));
  }
  out.push(pipe("deck-grey", [-6.2, 5.7, -1], [-6.2, 5.7, 1.1], 0.85, 16), span("deck-grey", -8.5, -5, D, 5, -1.1, 1.2), ...boat(-15, 5.75, -3.3, 5.6, 2.1, 0.66), span("hull-black", -15.9, -14.2, 5.8, 6.7, -3.6, -3));
  // the crane: a post, a grey house that turns on it, and an arm in two lengths that folds
  const z = -1.07;
  out.push(cyl("deck-grey", [-23.9, z], 0.6, D, 6.5, 16), span("deck-grey", -25.9, -22.9, 6.5, 7.6, z - 1, z + 1, true), span("glass", -23.6, -22.5, 7.1, 8.4, z + 0.5, z + 1.4));
  const [a, b, c]: Vec3[] = crane === "laid" ? [[-23.2, 7.9, z], [-17.4, 9.2, z], [-20.5, 5.9, z]] : [[-22.8, 7.6, z], [-21.3, 13.7, z], [-19.6, 8.9, z]];
  out.push({ ...beam("deck-grey", a, b, 0.55, true) }, beam("deck-grey", b, c, 0.4, true), pipe("hull-black", [b[0] - 0.4, b[1], z], [b[0] + 0.4, b[1], z], 0.3, 10));
  // rails round the open end, and the frame that the tow line runs through
  out.push(rails([[[-21, D, HALF - 0.2], [-26.6, D, HALF - 0.2]], [[-26.6, D, HALF - 0.2], [-26.6, D, 0.8]], [[-26.6, D, -0.8], [-26.6, D, 0.2 - HALF]], [[-26.6, D, 0.2 - HALF], [-21, D, 0.2 - HALF]], [[-7, DECK, -3.4], [-7, DECK, HALF - 0.3]]]));
  for (const s of SIDES) out.push(cyl("deck-grey", [-20, s * 0.8], 0.22, D, 6, 10), cyl("hull-black", [-25.6, s * 4.4], 0.25, D, D + 0.7, 10));
  out.push(beam("deck-grey", [-20, 5.5, -1.3], [-20, 5.5, 1.3], 0.3));
  return out;
}
