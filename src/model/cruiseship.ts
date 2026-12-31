// The three largest cruise ships of 2026: Icon, Star and Legend of the Seas, sisters built one after the other. Their lengths, their widths and their draughts are sourced. Everything else, from the height of a
// deck to the shape of a slide, is judged by eye from a photograph and the ships' published deck descriptions against that hull. No name, mark or logo is drawn. The part's axis is the middle of the ship, y = 0
// is the keel, +x is the bow and +z the starboard side.
import { cyl, revolve, rng, slab, span } from "./fleet/solids.ts";
import type { MaterialName } from "./materials.ts";
import type { Piece, Vec3 } from "./pieces.ts";
import { along, mix, skins } from "./recoveryship.ts";

type Point = readonly [number, number];
type Row = readonly Vec3[];

/** The pattern of lit cabins and the order of the slides' colours are the only things that set the sisters apart, with their few centimetres of length. */
export const CRUISE_SHIPS = {
  "icon-of-the-seas": { length: 364.75, beam: 48.47, draught: 9.25, seed: 7, slides: ["slide-green", "slide-purple", "boat-orange", "slide-teal", "slide-yellow", "slide-pink"] },
  "star-of-the-seas": { length: 364.83, beam: 48.48, draught: 9.4, seed: 21, slides: ["slide-teal", "boat-orange", "slide-pink", "slide-green", "slide-purple", "slide-yellow"] },
  "legend-of-the-seas": { length: 364.84, beam: 48.49, draught: 8.8, seed: 43, slides: ["boat-orange", "slide-teal", "slide-yellow", "slide-purple", "slide-green", "slide-pink"] },
} as const satisfies Readonly<Record<string, { length: number; beam: number; draught: number; seed: number; slides: readonly MaterialName[] }>>;
export type CruiseShipId = keyof typeof CRUISE_SHIPS;

/** How wide the ship is over the ends of its bridge, as its class's source gives it. */
export const CRUISE_WIDEST = 66;
/** The top of the mast over the keel. */
export const CRUISE_TOP = 84.8;

/** Each deck over the keel. There is no deck 13. */
const DECK = { 5: 21.4, 6: 25.6, 7: 29, 8: 32, 9: 35, 10: 38, 11: 41, 12: 44, 14: 47, 15: 50, 16: 54, 17: 57.6, 18: 60.8, 19: 64 } as const;
const CABINS = [7, 8, 9, 10, 11, 12, 14] as const;
const SIDES = [1, -1] as const;
const TAU = Math.PI * 2;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const steps = (n: number, a = 0, b = 1): number[] => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
const oval = (x: number, z: number, a: number, b: number, n = 24): Point[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * TAU) * a, z + Math.sin((i / n) * TAU) * b]);
/** A closed outline from its starboard half, stern to bow. */
const bothSides = (half: readonly Point[]): Point[] => [...half, ...half.map(([x, z]): Point => [x, -z]).reverse()];

/** One of the three ships, with its pools, its slides, its lifeboats and every balcony. */
export function cruiseShip(id: CruiseShipId): Piece[] {
  const { length, beam, draught, seed, slides } = CRUISE_SHIPS[id];
  const [aft, fore, half] = [-length / 2, length / 2, beam / 2];
  const random = rng(seed);
  const out: Piece[] = [];
  const { face, pieces } = skins([[aft, 0], [fore, 0], [fore, CRUISE_TOP], [aft, CRUISE_TOP]], CRUISE_WIDEST);

  /** A four-cornered face turned away from a point inside. */
  const quad = (material: MaterialName, a: Vec3, b: Vec3, c: Vec3, d: Vec3, from: Vec3) => {
    const [p, q] = [[c[0] - a[0], c[1] - a[1], c[2] - a[2]], [d[0] - b[0], d[1] - b[1], d[2] - b[2]]];
    const normal = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const away = [0, 1, 2].reduce((sum, k) => sum + normal[k] * ((a[k] + b[k] + c[k] + d[k]) / 4 - from[k]), 0);
    if (away >= 0) face(material, a, b, c, d);
    else face(material, d, c, b, a);
  };
  /** Rows of points joined into a skin, turned away from the point that `from` gives for each face. */
  const sheet = (material: MaterialName | ((row: number, i: number) => MaterialName), rows: readonly Row[], from: (at: Vec3) => Vec3) => {
    for (let r = 0; r + 1 < rows.length; r++)
      for (let i = 0; i + 1 < rows[r].length; i++) {
        const [a, b, c, d] = [rows[r][i], rows[r][i + 1], rows[r + 1][i + 1], rows[r + 1][i]];
        quad(typeof material === "string" ? material : material(r, i), a, b, c, d, from([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2]));
      }
  };
  /** One flat upright face of a wall, and nothing behind it: a ship has thousands. */
  const pane = (material: MaterialName, o: Vec3, u: Vec3, w: Vec3, long: number, tall: number) => out.push({ kind: "plate", material, frame: { o, u, v: [0, 1, 0], w }, outline: [[-long / 2, -tall / 2], [long / 2, -tall / 2], [long / 2, tall / 2], [-long / 2, tall / 2]], thickness: 0, sheet: true, plain: true, only: "mesh" });
  /** An upright face along the ship at `z`, looking out from the middle. */
  const side = (material: MaterialName, x0: number, x1: number, y0: number, y1: number, z: number, inward = false) => {
    const way = Math.sign(z) * (inward ? -1 : 1);
    pane(material, [(x0 + x1) / 2, (y0 + y1) / 2, z], [way, 0, 0], [0, 0, way], x1 - x0, y1 - y0);
  };
  /** An upright face across the ship at `x`. */
  const across = (material: MaterialName, x: number, y0: number, y1: number, z0: number, z1: number, way: 1 | -1) => pane(material, [x, (y0 + y1) / 2, (z0 + z1) / 2], [0, 0, -way], [way, 0, 0], Math.abs(z1 - z0), y1 - y0);
  /** A tube through points. */
  const tube = (material: MaterialName, path: Row, r: number, sides: number) => {
    const rings = path.map((p, i): Row => {
      const [a, b] = [path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1;
      const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l];
      const flat = Math.hypot(t[0], t[2]);
      const s = flat < 0.05 ? [1, 0, 0] : [-t[2] / flat, 0, t[0] / flat];
      const u = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]];
      return steps(sides, 0, TAU).map((q): Vec3 => [p[0] + (s[0] * Math.cos(q) + u[0] * Math.sin(q)) * r, p[1] + (s[1] * Math.cos(q) + u[1] * Math.sin(q)) * r, p[2] + (s[2] * Math.cos(q) + u[2] * Math.sin(q)) * r]);
    });
    for (let i = 0; i + 1 < rings.length; i++) sheet(material, [rings[i], rings[i + 1]], () => path[i].map((v, k) => (v + path[i + 1][k]) / 2) as unknown as Vec3);
  };

  // the hull: upright at the stern and along the side, then drawn in to an upright, rounded stem
  const wide = (x: number, y: number): number => {
    const up = Math.max(0, Math.min(1, (y - 6) / 28));
    const from = 66 + 34 * up;
    const bilge = y < 4 ? Math.sqrt(Math.max(0, 1 - ((4 - y) / 4) ** 2)) * 0.22 + 0.78 : 1;
    const t = Math.max(0, Math.min(1, (x - from) / (fore - from)));
    return half * Math.max(0, 1 - t ** (1.75 + 1.15 * up)) ** (0.62 + 0.1 * (1 - up)) * (1 - 0.06 * smooth(-150, aft, x)) * bilge;
  };
  // the blue rises towards the bow in a sweep, and a white cap follows it
  const blue = (x: number) => DECK[5] + 12.6 * smooth(84, 108, x) + 1.6 * smooth(120, 182, x);
  const rail = (x: number) => blue(x) + (x < 90 ? 0 : 0.2 + 2.4 * smooth(90, 125, x));
  const stations = [aft, -168, -150, -60, 30, 84, ...steps(24, 0, 1).slice(1).map((t) => 84 + (fore - 84) * (1 - (1 - t) ** 1.7))];
  const water = draught + 0.9;
  for (const s of SIDES) {
    const rows = stations.map((x): Row => [0, 1.6, 4, water, mix(water, blue(x), 0.33), mix(water, blue(x), 0.66), blue(x), rail(x)].map((y): Vec3 => [x, y, s * wide(x, y)]));
    sheet((_, i) => (i < 3 ? "hull-navy" : i < 6 ? "liner-blue" : "house-white"), rows, ([x, y]) => [Math.min(x, 60) - 1, y + 1, 0]);
    // the bottom
    for (let i = 0; i + 1 < stations.length; i++) quad("hull-navy", [stations[i], 0, 0], [stations[i + 1], 0, 0], [stations[i + 1], 0, s * wide(stations[i + 1], 0)], [stations[i], 0, s * wide(stations[i], 0)], [stations[i], 1, 0]);
    // the flat stern
    const levels = [0, 1.6, 4, water, DECK[5]];
    for (let i = 0; i + 1 < levels.length; i++) quad(i < 3 ? "hull-navy" : "liner-blue", [aft, levels[i], 0], [aft, levels[i + 1], 0], [aft, levels[i + 1], s * wide(aft, levels[i + 1])], [aft, levels[i], s * wide(aft, levels[i])], [0, 10, 0]);
    // two rows of portholes, and the two doors in the side
    for (let i = 0; i < 44; i++) for (const y of [12.8, 16.2]) side("glass", -146 + i * 4.8, -145 + i * 4.8, y - 0.5, y + 0.5, s * (half + 0.03));
    for (const x of [12, -96]) side("glass", x - 2.5, x + 2.5, 13.4, 15.4, s * (half + 0.05));
  }
  const plan = (y: number, x0: number, x1: number, inset: number): Point[] => bothSides(steps(14, x0, x1).map((x): Point => [x, Math.max(0.01, wide(x, y) - inset)]));
  out.push(slab("deck-sky", plan(DECK[8], 104, fore - 1.5, 0.4), DECK[8] + 0.9, DECK[8] + 1.2), slab("house-white", plan(DECK[5], aft + 0.4, 100, 0.05), DECK[5] - 0.3, DECK[5] + 0.05));
  // the foredeck has a round pad for a helicopter
  out.push(cyl("house-white", [150, 0], 9.5, DECK[8] + 1.2, DECK[8] + 1.3, 28), cyl("liner-blue", [150, 0], 8.6, DECK[8] + 1.3, DECK[8] + 1.38, 28));

  // the lifeboats, hung in a long recess under the cabins: nine to starboard and eight to port
  for (const s of SIDES) {
    side("house-white", -168, 92, DECK[5], DECK[7], s * 19.6);
    for (let i = 0; i < 29; i++) side("glass", -164 + i * 8.6, -157.5 + i * 8.6, DECK[5] + 1.9, DECK[5] + 5.3, s * 19.7);
    for (let i = 0; i < (s > 0 ? 9 : 8); i++) {
      const x = -144 + i * 26.4;
      const [low, high] = [DECK[5] + 1.4, DECK[5] + 5.6];
      const rows = steps(6, -1, 1).map((t): Row => {
        const taper = Math.max(0, 1 - Math.abs(t) ** 3.2) ** 0.5;
        return ([[0, 0.0], [0.2, 0.75], [0.45, 1], [0.7, 0.9], [1, 0.25]] as const).map(([v, w]): Vec3 => [x + t * 8.2, mix(low, high, v), s * (23.4 + w * taper * 2.2)]);
      });
      sheet((_, k) => (k < 2 ? "house-white" : "boat-orange"), rows, () => [x, (low + high) / 2, s * 22.6]);
      side("glass", x - 4.5, x + 4.5, DECK[5] + 3.7, DECK[5] + 4.3, s * 25.62);
      for (const e of [-1, 1]) out.push(span("liner-blue", x + e * 9.6 - 0.35, x + e * 9.6 + 0.35, DECK[5], DECK[7], Math.min(s * 23.2, s * 24), Math.max(s * 23.2, s * 24)));
    }
  }

  // the cabins: a floor for each deck, a wall between neighbours that stands through them all, and a door behind each balcony
  const [x0, x1, bays] = [-150, 72, 71];
  const step = (x1 - x0) / bays;
  /** The two tall windows in the side, where the lifts are. */
  const lifts = (x: number) => Math.abs(x + 96) < 5.5 || Math.abs(x - 12) < 5.5;
  for (const s of SIDES) {
    side("glass", x0, x1, DECK[7], DECK[15], s * (half - 1.95));
    for (const d of [...CABINS, 15] as const) {
      out.push(span("house-white", x0, x1, DECK[d] - 0.34, DECK[d], Math.min(s * (half - 2.1), s * half), Math.max(s * (half - 2.1), s * half)));
      if (d !== 15) side("house-white", x0, x1, DECK[d] + 0.92, DECK[d] + 1.08, s * (half - 0.05));
    }
    for (let i = 0; i <= bays; i++) {
      const x = x0 + i * step;
      if (lifts(x)) continue;
      const [z0, z1] = [s * (half - 2.05), s * (half - 0.1)];
      side("house-white", x - 0.09, x + 0.09, DECK[7], DECK[15], z1);
      for (const way of SIDES) across("house-white", x + way * 0.09, DECK[7], DECK[15], z0, z1, way);
      if (i < bays && !lifts(x + step / 2)) for (const d of CABINS) if (random.chance(0.4)) side("window", x + 0.45, x + step - 0.45, DECK[d] + 0.05, DECK[d] + 2.25, s * (half - 1.9));
    }
    for (const x of [-96, 12]) out.push(span("glass", x - 5.2, x + 5.2, DECK[7], DECK[15] - 0.4, Math.min(s * (half - 1), s * half), Math.max(s * (half - 1), s * half)));
  }

  // the front of the house: rounded, in white and glass by turns, under the bridge
  const front = (y: number): Point[] => {
    const nose = 141 - 7 * smooth(DECK[7], DECK[15], y);
    return [[72, -half], ...steps(16, -Math.PI / 2, Math.PI / 2).map((q): Point => [90 + (nose - 90) * Math.max(0, Math.cos(q)) ** 0.72, half * Math.sin(q)]), [72, half]];
  };
  const wall = (material: MaterialName, y0: number, y1: number, grow = 0) => sheet(material, [y0, y1].map((y): Row => front(y).map(([x, z]): Vec3 => [x + (x > 90 ? grow : 0), y, z])), ([, y]) => [80, y, 0]);
  for (const d of [7, 8, 9, 10, 11, 12] as const) {
    const next = DECK[d === 12 ? 14 : ((d + 1) as 8)];
    wall("house-white", DECK[d], DECK[d] + 1);
    wall("glass", DECK[d] + 1, DECK[d] + 2.1);
    wall("house-white", DECK[d] + 2.1, next);
  }
  const bridge = (grow: number): Point[] => front(DECK[14]).map(([x, z]): Point => [x + (x > 90 ? grow : 0), z]);
  out.push(slab("house-white", bridge(1.6), DECK[14] - 0.4, DECK[14] + 0.2), slab("glass", bridge(0.6), DECK[14] + 0.2, DECK[14] + 2.5), slab("house-white", bridge(2.2), DECK[14] + 2.5, DECK[14] + 3.1));
  // its two ends stand out over the water
  const wing = CRUISE_WIDEST / 2;
  for (const s of SIDES) for (const [material, a, b, c, d] of [["house-white", 103, 111, -0.5, 0.2], ["glass", 103.4, 110.6, 0.2, 2.5], ["house-white", 102.6, 111.4, 2.5, 3.1]] as const) out.push(span(material, a, b, DECK[14] + c, DECK[14] + d, Math.min(s * 22, s * (material === "glass" ? wing - 0.3 : wing)), Math.max(s * 22, s * (material === "glass" ? wing - 0.3 : wing))));

  // the glass dome over the theatre, in its white net, with a ribbed cap
  const dome = { x: 101, a: 38, b: 23.4, y: DECK[14] + 3.1, h: 21 };
  const [glazed, all, round] = [6, 10, 28];
  const domeAt = (i: number, j: number, r = 1): Vec3 => {
    const [a, e] = [(i / round) * TAU, (j / all) * (Math.PI / 2)];
    const c = Math.cos(e) ** 0.74;
    return [dome.x + Math.cos(a) * dome.a * c * r - 9 * (j / all) ** 1.5, dome.y + Math.sin(e) * dome.h * r, Math.sin(a) * dome.b * c * r];
  };
  const inside = ([, y]: Vec3): Vec3 => [dome.x - 4, Math.min(y, dome.y + 6), 0];
  sheet("glass-dome", steps(glazed, 0, glazed).map((j): Row => steps(round, 0, round).map((i) => domeAt(i, j))), inside);
  sheet((_, i) => (i % 2 ? "liner-pale" : "liner-blue"), steps(all - glazed, glazed, all - 0.02).map((j): Row => steps(round, 0, round).map((i) => domeAt(i, j, 1.01))), inside);
  for (let i = 0; i < round; i += 2) sheet("house-white", steps(glazed, 0, glazed).map((j): Row => [domeAt(i - 0.05, j, 1.006), domeAt(i + 0.05, j, 1.006)]), inside);
  for (let j = 0; j <= glazed; j++) sheet("house-white", [j - 0.04, j + (j === glazed ? 0.2 : 0.04)].map((q): Row => steps(round, 0, round).map((i) => domeAt(i, Math.max(0, q), j === glazed ? 1.014 : 1.006))), inside);
  out.push(revolve("house-white", [dome.x - 9, 0], [[4, dome.y + dome.h - 0.3], [3.4, dome.y + dome.h + 1.2], [1.2, dome.y + dome.h + 1.6], [0.5, dome.y + dome.h + 4.6], [0.001, dome.y + dome.h + 5]], 14));

  // the open decks amidships: three pools, and a gallery along each side
  out.push(slab("deck-tan", [[x0, -half], [64, -half], [64, half], [x0, half]], DECK[15] - 0.1, DECK[15] + 0.05));
  for (const [x, z, a, b] of [[6, 9.5, 11, 6.5], [6, -9.5, 11, 6.5], [-28, 0, 9, 7]] as const) out.push(slab("house-white", oval(x, z, a + 0.7, b + 0.7), DECK[15] + 0.05, DECK[15] + 0.4), slab("water-pool", oval(x, z, a, b), DECK[15] + 0.4, DECK[15] + 0.5));
  for (const s of SIDES) {
    side("glass-clear", x0, 64, DECK[15], DECK[15] + 1.7, s * (half - 0.08));
    side("house-white", x0, 64, DECK[15] + 1.7, DECK[15] + 1.85, s * (half - 0.05));
    out.push(span("house-white", -60, 60, DECK[16] - 0.4, DECK[16], Math.min(s * 18, s * half), Math.max(s * 18, s * half)));
    side("house-white", -60, 60, DECK[16] + 1.05, DECK[16] + 1.2, s * (half - 0.05));
    side("house-white", -60, 60, DECK[16] + 1.05, DECK[16] + 1.2, s * 18.05, true);
    for (let i = 0; i < 13; i++) out.push(span("house-white", -58.2 + i * 9.6, -57.8 + i * 9.6, DECK[15], DECK[16] - 0.4, Math.min(s * 18.3, s * 18.7), Math.max(s * 18.3, s * 18.7)));
    // the rows of loungers
    for (let i = 0; i < 46; i++) quad("deck-sky", [-56 + i * 2.5, DECK[16] + 0.45, s * 19.2], [-55.2 + i * 2.5, DECK[16] + 0.45, s * 19.2], [-55.2 + i * 2.5, DECK[16] + 0.45, s * 21.1], [-56 + i * 2.5, DECK[16] + 0.45, s * 21.1], [-56 + i * 2.5, 0, s * 20]);
  }
  // the house behind the dome, with the mast and the domes of the aerials on it
  out.push(
    span("house-white", 38, 66, DECK[15], DECK[17], 1.4 - half, half - 1.4, true), span("glass", 37.8, 66.2, DECK[15] + 1.1, DECK[15] + 3, 1.2 - half, half - 1.2), span("glass", 37.8, 66.2, DECK[16] + 0.8, DECK[16] + 2.6, 1.2 - half, half - 1.2),
    span("house-white", 40, 60, DECK[17], DECK[18], -11, 11, true), span("glass", 39.9, 60.1, DECK[17] + 0.9, DECK[17] + 2.3, -11.1, 11.1), span("house-white", 44, 56, DECK[18], DECK[19], -6, 6, true),
    revolve("house-white", [50, 0], [[3, DECK[19]], [1.8, DECK[19] + 7], [0.9, CRUISE_TOP - 0.2], [0.001, CRUISE_TOP]], 14, { only: undefined, outline: true }),
    span("house-white", 49.5, 50.5, DECK[19] + 7, DECK[19] + 7.5, -5.5, 5.5), span("house-white", 49.5, 50.5, DECK[19] + 12, DECK[19] + 12.5, -4, 4),
    revolve("liner-blue", [30, 0], [[1.7, DECK[15]], [1.5, DECK[17] + 17], [0.001, DECK[17] + 17.1]], 14),
  );
  for (const [x, z, r] of [[36, 12, 2.3], [36, -12, 2.3], [62, 13, 1.9], [62, -13, 1.9]] as const) out.push(revolve("house-white", [x, z], [[0.6, DECK[17]], [0.5, DECK[17] + 1.4], ...steps(5, -1.2, Math.PI / 2 - 0.001).map((q): Point => [Math.cos(q) * r, DECK[17] + 1.4 + r + Math.sin(q) * r])], 10));

  // the tent over the middle pool: eight sails round a pole
  const [tent, peak] = [-28, DECK[17] + 9.5];
  for (let k = 0; k < 8; k++) {
    const rows = steps(4).map((t): Row => steps(3).map((v): Vec3 => {
      const [q, dip] = [((k + v) / 8) * TAU, 1 - 0.1 * Math.cos((v - 0.5) * TAU)];
      return [tent + Math.cos(q) * 19 * t * dip, peak - 10.5 * t ** 0.58 + 1.1 * t * Math.abs(2 * v - 1), Math.sin(q) * 16.5 * t * dip];
    }));
    const material = k % 2 ? "liner-pale" : "house-white";
    sheet(material, rows, ([x, , z]) => [x, 0, z]);
    sheet(material, rows, ([x, , z]) => [x, 200, z]);
    const q = (k / 8) * TAU;
    out.push(cyl("house-white", [tent + Math.cos(q) * 20.6, Math.sin(q) * 17.9], 0.24, DECK[15], peak - 9.3, 8));
  }
  out.push(cyl("house-white", [tent, 0], 0.5, DECK[15], peak + 0.6, 10));

  // the two funnels, side by side: waisted cones of blue triangles with a crown of pipes
  for (const s of SIDES) {
    const [x, z, foot] = [-72, s * 11.5, DECK[15] + 6.6];
    out.push(span("house-white", x - 11, x + 11, DECK[15], foot, z - 9.5, z + 9.5, true));
    const at = (a: number, t: number): Vec3 => { const r = 8.4 - 3.4 * t ** 0.8; return [x + Math.cos(a) * r, foot + t * 19, z + Math.sin(a) * r]; };
    for (let j = 0; j < 6; j++) for (let i = 0; i < 18; i++) {
      const [a, d, t0, t1] = [((i + (j % 2) / 2) / 18) * TAU, TAU / 18, j / 6, (j + 1) / 6];
      quad(random.pick(["liner-blue", "ship-blue", "liner-pale"]), at(a, t0), at(a + d, t0), at(a + d / 2, t1), at(a + d / 2, t1), [x, foot + 19 * t0, z]);
      quad(random.pick(["liner-blue", "liner-pale", "house-white"]), at(a + d, t0), at(a + d, t0), at(a + d * 1.5, t1), at(a + d / 2, t1), [x, foot + 19 * t0, z]);
    }
    out.push(cyl("house-white", [x, z], 5.4, foot + 19, foot + 19.9, 24, { only: undefined, outline: true }));
    for (let i = 0; i < 6; i++) out.push(revolve("house-white", [x + Math.cos((i / 6) * TAU) * 3, z + Math.sin((i / 6) * TAU) * 3], [[0.95, foot + 19.8], [1, foot + 25.8], [0.8, foot + 25.8], [0.001, foot + 25]], 8));
  }

  // six water slides round their tower
  const [tower, tall] = [-112, 25];
  for (const a of SIDES) for (const b of SIDES) out.push(span("hull-grey", tower + a * 4.6 - 0.35, tower + a * 4.6 + 0.35, DECK[15], DECK[15] + tall + 3, b * 4.6 - 0.35, b * 4.6 + 0.35));
  for (let i = 1; i <= 6; i++) out.push(span("house-white", tower - 5, tower + 5, DECK[15] + (i * tall) / 6 - 0.3, DECK[15] + (i * tall) / 6, -5, 5));
  out.push(revolve("liner-pale", [tower, 0], [[8, DECK[15] + tall + 3], [0.001, DECK[15] + tall + 6.4]], 8, { only: undefined, outline: true }));
  slides.forEach((material, i) => {
    const s = i % 2 ? 1 : -1;
    const way = i < 3 ? -1 : 1;
    const high = DECK[15] + tall - 1 - i * 2.6;
    const [r, cx, cz] = [5.6 + (i % 3) * 1.8, tower + (i < 3 ? -17 - i * 1.5 : 14 + (i - 3) * 2), s * (5.5 + i * 1.2)];
    const turn = steps(12 + 2 * i).map((t): Vec3 => {
      const q = (i < 3 ? 0 : Math.PI) + s * t * (1.6 + 0.32 * i) * TAU;
      return [cx + Math.cos(q) * r, high - 0.8 - t * (high - DECK[15] - 2.2), cz + Math.sin(q) * r];
    });
    const last = turn[turn.length - 1];
    tube(material, [[tower + way * 5, high, s * 2.4], ...turn, [last[0] + way * 4, DECK[15] + 0.9, last[2] + s * 2]], i % 2 ? 0.85 : 1.05, 6);
    for (const k of [4, 9]) out.push(cyl("house-white", [turn[k][0], turn[k][2]], 0.17, DECK[15], turn[k][1] - 0.7, 6));
  });
  out.push(slab("water-pool", oval(-138, 0, 6, 9), DECK[15] + 0.05, DECK[15] + 0.16));

  // the stern: two wings of cabins with an open garden between them, and a pool hung across the top
  const [end, gap] = [aft + 2, 12.5];
  for (const s of SIDES) {
    const [a, b] = [s * gap, s * (half - 2.1)];
    out.push(span("house-white", end + 3, x0, DECK[5], DECK[15], Math.min(a, b), Math.max(a, b)));
    for (const d of [5, 6, ...CABINS, 15] as const) out.push(slab("house-white", ([[end + 0.4, a], [x0, a], [x0, s * half], [end + 5, s * half], [end + 1.4, s * (half - 1.6)], [end + 0.4, s * (half - 5)]] as Point[]), DECK[d] - 0.34, DECK[d]));
    for (const d of CABINS) {
      const [low, high] = [DECK[d] + 0.1, DECK[d] + 2.3];
      for (let i = 0; i < 3; i++) across(random.chance(0.6) ? "window" : "glass", end + 2.95, low, high, s * (gap + 0.6 + i * 3.3), s * (gap + 3 + i * 3.3), -1);
      for (let i = 0; i < 9; i++) {
        const x = end + 5 + i * 3.1;
        side(random.chance(0.6) ? "window" : "glass", x - 1.15, x + 1.15, low, high, s * (gap - 0.06), true);
        side(random.chance(0.6) ? "window" : "glass", x - 1.15, x + 1.15, low, high, s * (half - 1.98));
      }
      side("house-white", end + 5, x0, DECK[d] + 0.92, DECK[d] + 1.08, s * (half - 0.05));
      across("house-white", end + 0.45, DECK[d] + 0.92, DECK[d] + 1.08, a, s * (half - 5), -1);
    }
    for (let i = 0; i < 9; i++) for (const way of SIDES) across("house-white", end + 6.55 + i * 3.1 + way * 0.07, DECK[7], DECK[15], s * (half - 2.1), s * (half - 0.1), way);
    out.push(span("house-white", end + 6, x0, DECK[15], DECK[16], Math.min(s * (gap + 1), s * (half - 2)), Math.max(s * (gap + 1), s * (half - 2)), true), span("glass", end + 5.9, x0, DECK[15] + 1, DECK[15] + 3, Math.min(s * (gap + 0.9), s * (half - 1.9)), Math.max(s * (gap + 0.9), s * (half - 1.9))));
  }
  out.push(span("deck-tan", end + 0.4, x0, DECK[7] - 0.3, DECK[7], -gap, gap), span("house-white", x0 - 0.4, x0, DECK[7], DECK[15], -gap, gap), span("house-white", end + 0.4, end + 0.7, DECK[5], DECK[7], -gap, gap));
  for (const d of [8, 9, 10, 11, 12, 14] as const) across("window", x0 - 0.5, DECK[d] + 0.3, DECK[d] + 2.2, -10, 10, -1);
  for (const z of [-8, 0, 8]) across("glass", end + 0.35, DECK[5] + 2.5, DECK[5] + 4.7, z - 2.5, z + 2.5, -1);
  for (const [x, z, r] of [[end + 11, -5, 3.4], [end + 20, 5, 4.2]] as const) out.push(slab("water-pool", oval(x, z, r, r, 18), DECK[7], DECK[7] + 0.15));
  out.push(span("house-white", end + 3, end + 14, DECK[14] + 1.2, DECK[15] + 1.2, -gap, gap, true), span("water-pool", end + 3.6, end + 12, DECK[15] + 1.2, DECK[15] + 1.3, 1.2 - gap, gap - 1.2), span("deck-tan", end + 14, x0, DECK[15] - 0.3, DECK[15] + 0.02, -gap, gap));

  out.push(...pieces());

  // the drawing's own ship: the hull in flat outlines, the decks as steps, and the dome
  const drawn = (piece: Piece): Piece => ({ ...piece, only: "drawing" });
  const profile = [aft, -150, 0, 84, 92, 100, 108, 130, 155, 172, fore - 0.01];
  const outline = (y: number): Point[] => bothSides(profile.map((x): Point => [x, wide(x, y)]));
  out.push(drawn(slab("hull-navy", outline(water), 0, water)), drawn(slab("liner-blue", outline(DECK[5]), water, DECK[5])));
  out.push(drawn(slab("liner-blue", bothSides(profile.filter((x) => x >= 92).map((x): Point => [x, wide(x, 34)])), DECK[5], along([[92, 27], [108, 34], [182, 36]], 140))));
  out.push(drawn(span("house-white", -168, 92, DECK[5], DECK[7], -19.6, 19.6, true)));
  for (let i = 0; i < 9; i++) for (const s of i < 8 ? SIDES : ([1] as const)) out.push(drawn(span("boat-orange", -152.2 + i * 26.4, -135.8 + i * 26.4, DECK[5] + 1.4, DECK[5] + 5.6, Math.min(s * 21.5, s * 25.6), Math.max(s * 21.5, s * 25.6), true)));
  for (const d of CABINS) {
    const next = d === 14 ? DECK[15] : d === 12 ? DECK[14] : DECK[(d + 1) as 8];
    out.push(drawn(span("house-white", x0, x1, DECK[d], next, -half, half, true)), drawn(slab("house-white", front(DECK[d]).filter((_, i) => i % 3 === 0 || i === 18), DECK[d], next)));
    for (const s of SIDES) out.push(drawn(span("house-white", end + 3, x0, DECK[d], next, Math.min(s * gap, s * half), Math.max(s * gap, s * half), true)));
  }
  out.push(drawn(revolve("glass-dome", [dome.x, 0], [[30, dome.y], [28.5, dome.y + 8], [23, dome.y + 14.5]], 24, { only: undefined, outline: true })), drawn(revolve("liner-pale", [dome.x, 0], [[23, dome.y + 14.5], [12, dome.y + 19.6], [0.001, dome.y + dome.h]], 24, { only: undefined, outline: true })));
  for (const s of SIDES) out.push(drawn(span("house-white", 102.6, 111.4, DECK[14] - 0.5, DECK[14] + 3.1, Math.min(s * 22, s * wing), Math.max(s * 22, s * wing), true)), drawn(revolve("liner-blue", [-72, s * 11.5], [[8.4, DECK[15] + 6.6], [6.4, DECK[15] + 16], [5, DECK[15] + 25.6]], 20, { only: undefined, outline: true })));
  out.push(drawn(revolve("liner-pale", [tent, 0], [[17.5, peak - 10], [6, peak - 5], [0.001, peak]], 16, { only: undefined, outline: true })));
  return out;
}
