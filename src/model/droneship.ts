// The four drone ships. Each is the same kind of barge with a wider landing deck on it, and what tells them apart is what stands at the ends: Of Course I Still Love You has its containers in many colours and blue
// thrusters folded along its sides, Just Read the Instructions a straight-sided deck, tall dark generator houses and thrusters in drums, A Shortfall of Gravitas a black garage with sloping walls, and the first of them all, of 2015, a yellow kerb, open frames at its sides and containers at both ends.
// The hull's size is sourced; everything on it is measured from photographs against that hull. No name, mark or logo is drawn. The middle of the landing ring is the part's axis; +x is the end with the robot's garage, and the square stern of the first.
import type { MaterialName } from "./materials.ts";
import { cyl, pipe, revolve, ring, slab, span } from "./fleet/solids.ts";
import { type Frame, type Piece, type Plate, strut, type Vec3 } from "./pieces.ts";

export const HULL = { length: 91.44, width: 30.48, depth: 6.02 };
const TOP = HULL.depth;
/** The landing deck stands on the barge's own. */
export const SHIP_DECK = 6.92;
const BOW = -40.5;
const STERN = BOW + HULL.length;
const H = HULL.width / 2;
const SIDES = [1, -1] as const;

type Point = readonly [number, number];

/** A thin square bar: a rail, a brace, a mast. */
export const beam = (material: MaterialName, a: Vec3, b: Vec3, width: number, drawn = false): Plate => strut(material, a, b, width, width, drawn ? {} : { only: "mesh" });
/** A bent duct: straight runs with a ball at each corner. */
const duct = (points: readonly Vec3[], r: number): Piece[] => points.slice(1).flatMap((b, i): Piece[] => {
  const ball: Piece[] = i + 2 < points.length ? [revolve("mark-white", [b[0], b[2]], Array.from({ length: 6 }, (_, k): Point => [r * Math.sin((k / 5) * Math.PI), b[1] - r * Math.cos((k / 5) * Math.PI)]), 12)] : [];
  return [{ ...pipe("mark-white", points[i], b, r, 8, true), only: "mesh" }, ...ball];
});

/** A flat ring just over the deck, whole or in four quarters. */
const mark = (material: MaterialName, r0: number, r1: number, quarters = false, deck = SHIP_DECK): Piece[] => {
  const y = deck + 0.04;
  const ring = { kind: "lathe", material, segs: 96, body: true, profile: [[r1, y], [r0, y]] } as const;
  if (!quarters) return [ring];
  return [0, 1, 2, 3].map((i) => ({ ...ring, arc: () => [(i * Math.PI) / 2 + 0.035, ((i + 1) * Math.PI) / 2 - 0.035] as const }));
};

/** The bright worn edges of a dark box: round its top and down its corners. */
const edges = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, w = 0.12): Piece[] => {
  const corners = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as const;
  return corners.flatMap(([x, z], i): Piece[] => {
    const [a, b] = corners[(i + 1) % 4];
    return [beam("pipe-steel", [x, y1, z], [a, y1, b], w), beam("pipe-steel", [x, y0, z], [x, y1, z], w)];
  });
};

/** A door with its frame, let into a wall that faces along z. */
export const door = (x: number, y: number, z: number, wide = 1.1, tall = 2.1): Piece[] => [span("pipe-steel", x - wide / 2 - 0.1, x + wide / 2 + 0.1, y, y + tall + 0.1, z - 0.05, z + 0.05), span("dark", x - wide / 2, x + wide / 2, y + 0.05, y + tall, z - 0.09, z + 0.09)];

/** Four walls leaning in from one rectangle up to a smaller one, and a roof. */
export function hipped(material: MaterialName, [x0, x1, z0, z1]: readonly number[], y0: number, [a0, a1, b0, b1]: readonly number[], y1: number): Piece[] {
  const low: Vec3[] = [[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0]];
  const high: Vec3[] = [[a0, y1, b1], [a1, y1, b1], [a1, y1, b0], [a0, y1, b0]];
  const out: Piece[] = [slab(material, [[a0, b0], [a1, b0], [a1, b1], [a0, b1]], y1 - 0.1, y1, [0, 0], true)];
  for (let i = 0; i < 4; i++) {
    const [a, b, c, d] = [low[i], low[(i + 1) % 4], high[(i + 1) % 4], high[i]];
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const u: Vec3 = [(b[0] - a[0]) / long, 0, (b[2] - a[2]) / long];
    const across = (p: Vec3) => (p[0] - a[0]) * u[0] + (p[2] - a[2]) * u[2];
    const rise: Vec3 = [d[0] - a[0] - across(d) * u[0], y1 - y0, d[2] - a[2] - across(d) * u[2]];
    const tall = Math.hypot(...rise);
    const v: Vec3 = [rise[0] / tall, rise[1] / tall, rise[2] / tall];
    const frame: Frame = { o: a, u, v, w: [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] };
    out.push({ kind: "plate", material, frame, outline: [[0, 0], [long, 0], [across(c), tall], [across(d), tall]], thickness: 0.12, plain: true }, beam("pipe-steel", a, d, 0.14), beam("pipe-steel", d, c, 0.14));
  }
  return out;
}

/** A shipping container or a generator in one: ribbed sides, a grille, and a fan on its roof. */
export function container(material: MaterialName, x: number, z: number, long: number, wide: number, tall = 2.59, y = TOP, grille = true): Piece[] {
  const [x0, x1, z0, z1] = [x - long / 2, x + long / 2, z - wide / 2, z + wide / 2];
  const out: Piece[] = [span(material, x0, x1, y + 0.1, y + tall, z0, z1, true)];
  const alongX = long >= wide;
  const count = Math.floor(Math.max(long, wide) / 0.75);
  for (let i = 1; i < count; i++) {
    const at = (alongX ? x0 + (long * i) / count : z0 + (wide * i) / count);
    if (alongX) out.push(span(material, at - 0.14, at + 0.14, y + 0.25, y + tall - 0.15, z0 - 0.06, z1 + 0.06));
    else out.push(span(material, x0 - 0.06, x1 + 0.06, y + 0.25, y + tall - 0.15, at - 0.14, at + 0.14));
  }
  if (material === "deck-worn") out.push(...edges(x0, x1, z0, z1, y + 0.1, y + tall));
  if (!grille) return out;
  const end = 0.32 * Math.max(long, wide);
  out.push(alongX ? span("dark", x0 + 0.2, x0 + end, y + 0.6, y + tall - 0.4, z0 - 0.09, z1 + 0.09) : span("dark", x0 - 0.09, x1 + 0.09, y + 0.6, y + tall - 0.4, z0 + 0.2, z0 + end));
  out.push(cyl("dark", alongX ? [x1 - end / 2, z] : [x, z1 - end / 2], Math.min(long, wide) * 0.32, y + tall, y + tall + 0.22, 16));
  return out;
}

const dome = (x: number, z: number, y: number, r = 0.95): Piece => revolve("mark-white", [x, z], [[r * 0.75, y], [r * 0.95, y + r * 0.35], [r, y + r * 0.8], [r * 0.87, y + r * 1.3], [r * 0.5, y + r * 1.67], [0.001, y + r * 1.8]], 28);

/** A square lattice mast. */
export function lattice(x: number, z: number, y0: number, y1: number, w = 0.6): Piece[] {
  const out: Piece[] = [];
  const at = (i: number, y: number): Vec3 => [x + (i % 3 ? w / 2 : -w / 2), y, z + (i > 1 ? w / 2 : -w / 2)];
  const steps = Math.round((y1 - y0) / 1.2);
  for (let i = 0; i < 4; i++) {
    out.push(beam("pipe-steel", at(i, y0), at(i, y1), 0.09));
    for (let k = 0; k < steps; k++) out.push(beam("pipe-steel", at(i, y0 + ((y1 - y0) * k) / steps), at((i + 1) % 4, y0 + ((y1 - y0) * (k + 1)) / steps), 0.05));
  }
  out.push(beam("pipe-steel", [x, y1, z], [x, y1 + 1.6, z], 0.06));
  return out;
}

/** Posts and two rails along a line. */
export function railing(a: Vec3, b: Vec3, tall = 1.1, step = 2): Piece[] {
  const count = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / step));
  const at = (i: number, up: number): Vec3 => [a[0] + ((b[0] - a[0]) * i) / count, a[1] + up, a[2] + ((b[2] - a[2]) * i) / count];
  const out: Piece[] = [beam("pipe-steel", at(0, tall), at(count, tall), 0.07), beam("pipe-steel", at(0, tall / 2), at(count, tall / 2), 0.05)];
  for (let i = 0; i <= count; i++) out.push(beam("pipe-steel", at(i, 0), at(i, tall), 0.07));
  return out;
}

/** A shield across the ship that keeps the flames off what is behind it, leaning over from the landing deck. `way` is 1 at the garage's end. */
const shield = (x: number, z0: number, z1: number, tall: number, way: 1 | -1, lean = 1.9): Piece[] => [beam("pipe-steel", [x + way * lean, SHIP_DECK + tall, z0], [x + way * lean, SHIP_DECK + tall, z1], 0.14), { kind: "plate", material: "deck-worn", frame: { o: [0, 0, (z0 + z1) / 2], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, outline: [[x, TOP], [x + way * 0.5, TOP], [x + way * (lean + 0.5), SHIP_DECK + tall], [x + way * lean, SHIP_DECK + tall]], thickness: z1 - z0, plain: true }];

function barge(): Piece[] {
  const out: Piece[] = [
    // the bow raked up from the water, the stern nearly upright
    { kind: "plate", material: "hull-barge", frame: { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, outline: [[BOW + 10, 0], [STERN - 3, 0], [STERN, 2.4], [STERN, TOP], [BOW, TOP], [BOW, 3.8]], thickness: HULL.width },
    span("deck-worn", BOW + 0.15, STERN - 0.15, TOP - 0.02, TOP + 0.04, -H + 0.15, H - 0.15),
    span("hull-barge", STERN, STERN + 0.2, TOP - 0.6, TOP - 0.2, -H, H),
    span("hull-barge", BOW - 0.2, BOW, TOP - 0.6, TOP - 0.2, -H, H),
  ];
  for (const s of SIDES) {
    out.push(span("hull-barge", BOW, STERN, TOP - 0.6, TOP - 0.2, s > 0 ? H : -H - 0.2, s > 0 ? H + 0.2 : -H));
    for (const x of [BOW + 1.2, STERN - 1.2]) for (const dx of [-0.45, 0.45]) out.push(cyl("deck-worn", [x + dx, s * (H - 0.8)], 0.22, TOP, TOP + 0.75, 12));
  }
  return out;
}

/** The landing deck from its half outline on the +z side (x, z), bow to stern, and what holds its wings up. */
function landingDeck(half: readonly Point[], posts = true, from = TOP, deck = SHIP_DECK): Piece[] {
  const outline: Point[] = [...half, ...half.map(([x, z]): Point => [x, -z]).reverse()];
  const out: Piece[] = [slab("deck-worn", outline, from, deck, [0, 0], true)];
  const y = deck + 0.1;
  const wide = Math.max(...half.map(([, z]) => z));
  const reach = (x: number): number => {
    for (let i = 0; i + 1 < half.length; i++) {
      const [[a, p], [b, q]] = [half[i], half[i + 1]];
      if (x >= a && x <= b && b > a) return p + ((q - p) * (x - a)) / (b - a);
    }
    return H;
  };
  for (const s of SIDES) {
    for (let i = 0; i + 1 < half.length; i++) {
      const [[a, p], [b, q]] = [half[i], half[i + 1]];
      if (p <= H + 0.01 && q <= H + 0.01) continue;
      out.push(beam("deck-worn", [a, y, s * (p - 0.12)], [b, y, s * (q - 0.12)], 0.26, true));
      const count = Math.round(Math.hypot(b - a, q - p) / 3);
      if (posts) for (let k = 0; k < count; k++) out.push(beam("pipe-steel", [a + ((b - a) * k) / count, y, s * (p + ((q - p) * k) / count - 0.12)], [a + ((b - a) * k) / count, y + 0.9, s * (p + ((q - p) * k) / count - 0.12)], 0.07));
    }
    // brackets under the wings, with a rail along the hull's side
    for (let x = Math.ceil(half[0][0] / 3) * 3; x < half.at(-1)![0]; x += 3) {
      const z = reach(x);
      if (z < H + 1.5) continue;
      out.push(beam("deck-worn", [x, 3.3, s * H], [x, TOP - 0.1, s * (z - 0.4)], 0.26), beam("deck-worn", [x, TOP - 0.1, s * H], [x, TOP - 0.1, s * (z - 0.3)], 0.22));
      if (z > wide - 0.1 && reach(x + 3) > wide - 0.1) out.push(beam("deck-worn", [x, TOP - 0.1, s * (z - 0.4)], [x + 3, 3.4 + (TOP - 3.4) * 0.4, s * (H + (z - H) * 0.4)], 0.16));
    }
  }
  return out;
}

/** A duct, open at the back, with a propeller in it. The frame's w is the way it points. */
function ducted(mouth: Frame, size = 1): Piece[] {
  const on = (along: number, a = 0, b = 0): Vec3 => [0, 1, 2].map((k) => mouth.o[k] + along * mouth.w[k] + a * mouth.u[k] + b * mouth.v[k]) as unknown as Vec3;
  const round = (r: number, n = 20): Point[] => Array.from({ length: n }, (_, i) => [size * r * Math.cos((i / n) * 2 * Math.PI), size * r * Math.sin((i / n) * 2 * Math.PI)]);
  const out: Piece[] = [
    { kind: "plate", material: "blue", frame: mouth, outline: round(1.25), thickness: 1, plain: true },
    { kind: "plate", material: "dark", frame: { ...mouth, o: on(0.02) }, outline: round(1.05), thickness: 1, plain: true },
    { kind: "plate", material: "pipe-steel", frame: { ...mouth, o: on(0.1) }, outline: round(0.28, 10), thickness: 1.1, plain: true },
  ];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.4;
    out.push(beam("pipe-steel", on(0.54), on(0.54, size * 0.95 * Math.cos(a), size * 0.95 * Math.sin(a)), 0.22));
  }
  return out;
}

/** A thruster on a long arm, folded up out of the water along the ship's side, its ducted propeller at the ship's end. */
function foldedThruster(x: number, way: 1 | -1, s: 1 | -1): Piece[] {
  const z = s * (H + 1.7);
  const y = TOP + 0.55;
  const end = x + way * 8.4;
  return [
    span("deck-worn", Math.min(x - way * 1.2, x + way * 2), Math.max(x - way * 1.2, x + way * 2), TOP - 1.5, TOP - 0.15, s > 0 ? H : -H - 3, s > 0 ? H + 3 : -H),
    pipe("blue", [x - way * 0.6, y, z], [end - way * 1, y, z], 0.55, 16, true),
    pipe("blue", [x - way * 0.2, y, z - 1.1], [x - way * 0.2, y, z + 1.1], 0.75, 16),
    pipe("blue", [end - way * 2.4, y, z], [end - way * 0.4, y, z], 0.8, 16),
    ...ducted({ o: [end, y, z], u: [0, 0, 1], v: [0, 1, 0], w: [way, 0, 0] }),
  ];
}

function ocisly(): Piece[] {
  const [FROM, TO] = [-28.4, 35.3];
  const out: Piece[] = [...barge(), ...landingDeck([[FROM, H], [-18, 23], [18, 23], [31, H], [TO, H]]), ...mark("mark-white", 18, 19.4), ...mark("mark-yellow", 10.6, 11.7, true)];
  // the garage's end: a shield, and beside it the robot's shelter under a canopy
  out.push(...shield(TO, -13.4, 2.4, 3.9, 1, 2.4), ...shield(TO, 12, 13.4, 3.9, 1, 2.4));
  out.push(span("dark", TO + 3, TO + 3.4, TOP, SHIP_DECK + 2.6, 2.4, 12), span("deck-worn", TO - 2.6, TO + 4, SHIP_DECK + 2.6, SHIP_DECK + 2.8, 2.2, 12.2, true), span("deck-worn", TO + 0.3, TO + 4, SHIP_DECK + 2.8, SHIP_DECK + 3.9, 2.4, 12));
  for (const z of [2.6, 11.8]) out.push(beam("deck-worn", [TO + 0.6, SHIP_DECK, z], [TO - 2.4, SHIP_DECK + 2.6, z], 0.2));
  out.push(...container("mark-white", TO + 5.5, 6.4, 2.6, 12.2, 3.4), ...container("mark-white", TO + 5.5, -7.4, 2.5, 12.2, 2.7));
  const row: readonly [MaterialName, number, number][] = [["mark-white", -11.9, 5.2], ["mark-yellow", -6.9, 3.9], ["blue", -3, 3], ["mark-yellow", 2.4, 3.6], ["blue", 7.2, 5.2], ["mark-white", 12, 3.4]];
  for (const [material, z, wide] of row) out.push(...container(material, STERN - 3.1, z, 2.44, wide));
  out.push(span("mark-white", STERN - 3.6, STERN - 2, TOP + 0.4, TOP + 1.5, -1.3, 0.2), dome(STERN - 3.1, 12, TOP + 2.59), ...lattice(STERN - 3.4, 14.4, TOP, TOP + 7.5));
  for (const z of [6, 8.6]) out.push(...railing([STERN - 4.2, TOP + 2.59, z - 1], [STERN - 4.2, TOP + 2.59, z + 1], 1.2, 1), ...railing([STERN - 2, TOP + 2.59, z - 1], [STERN - 2, TOP + 2.59, z + 1], 1.2, 1));
  out.push(...railing([STERN - 0.3, TOP, -H + 1.5], [STERN - 0.3, TOP, H - 1.5]));
  // the other end: a lower shield, with containers and a dish behind it
  out.push(...shield(FROM, -12.6, 12.6, 2.7, -1, 1.3));
  out.push(...container("mark-white", BOW + 7, 8.6, 2.44, 6.1), ...container("mark-white", BOW + 4, 9.4, 2.44, 5), ...container("mark-yellow", BOW + 7, 2.8, 2.44, 3), ...container("deck-worn", BOW + 5.4, -1.6, 3.4, 3, 2.1), ...container("mark-yellow", BOW + 7, -5.6, 2.44, 3.2, 2.2), ...container("mark-white", BOW + 6.8, -10.4, 2.44, 4.6), ...container("blue", BOW + 3.2, -6.6, 2, 3.2, 1.9), dome(BOW + 3.4, 3, TOP + 0.3), cyl("mark-white", [BOW + 3.4, 3], 0.6, TOP, TOP + 0.5, 16));
  out.push(...railing([BOW + 0.4, TOP, -H + 1.8], [BOW + 0.4, TOP, H - 1.8]));
  for (const s of SIDES) out.push(...foldedThruster(TO + 2.2, 1, s), ...foldedThruster(FROM - 1.2, -1, s));
  return out;
}

/** A thruster that stays down in the water, under a drum at the ship's side, its air ducts bent over like walking sticks. */
function drumThruster(x: number, s: 1 | -1): Piece[] {
  const z = s * (H + 1.9);
  const out: Piece[] = [
    { kind: "lathe", material: "hull-barge", at: [x, z], segs: 28, outline: true, profile: [[0.001, 0.8], [2.1, 0.8], [2.5, 1.4], [2.5, TOP + 0.5], [0.001, TOP + 0.5]] },
    cyl("deck-worn", [x, z], 2.62, TOP + 0.3, TOP + 0.55, 28),
    cyl("deck-worn", [x, z], 1.2, TOP + 0.5, TOP + 1.2, 18),
    span("hull-barge", x - 2.5, x + 2.5, 1.6, TOP - 0.1, s > 0 ? H - 0.1 : -H - 1.9, s > 0 ? H + 1.9 : -H + 0.1),
  ];
  for (const dx of [-1.6, 1.6]) out.push(...duct([[x + dx, TOP + 0.4, z], [x + dx, TOP + 2, z], [x + dx, TOP + 2, z - s * 1.6], [x + dx, TOP + 1.1, z - s * 1.6]], 0.34));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 2 * Math.PI;
    out.push(beam("pipe-steel", [x + 2.5 * Math.cos(a), TOP + 0.5, z + 2.5 * Math.sin(a)], [x + 2.5 * Math.cos(a), TOP + 1.5, z + 2.5 * Math.sin(a)], 0.06));
  }
  return out;
}

/** A generator house two containers high, with coolers and exhausts on its roof. */
function generatorHouse(x: number, z: number, wide: number, coolers: number): Piece[] {
  const out: Piece[] = [...container("deck-worn", x, z, 3, wide, 2.59, TOP, false), ...container("deck-worn", x, z, 3, wide, 2.59, TOP + 2.65), span("dark", x - 1.6, x + 1.6, TOP + 0.7, TOP + 2.1, z - wide / 2 + 0.5, z + wide / 2 - 0.5)];
  for (const s of SIDES) out.push(...door(x - 0.6, TOP, z + (s * wide) / 2, 1), ...door(x - 0.6, TOP + 2.65, z + (s * wide) / 2, 1));
  for (let i = 0; i < 6; i++) out.push(span("pipe-steel", x - 1.66, x + 1.66, TOP + 0.75 + i * 0.24, TOP + 0.8 + i * 0.24, z - wide / 2 + 0.5, z + wide / 2 - 0.5));
  out.push(...railing([x + 1.5, TOP + 5.24, z - wide / 2], [x + 1.5, TOP + 5.24, z + wide / 2], 1.1, 1.5));
  for (let i = 0; i < coolers; i++) {
    const at = z - wide / 2 + (wide * (i + 0.5)) / coolers;
    out.push(span("mark-white", x - 1.2, x + 0.8, TOP + 5.25, TOP + 6.9, at - 0.8, at + 0.8, true), cyl("dark", [x - 0.2, at], 0.55, TOP + 6.9, TOP + 7, 16), span("dark", x - 1.24, x + 0.84, TOP + 5.6, TOP + 6.5, at - 0.55, at + 0.55));
    out.push(beam("pipe-steel", [x + 1.15, TOP + 5.2, at], [x + 1.15, TOP + 7.8, at], 0.24));
  }
  return out;
}

function jrti(): Piece[] {
  const [FROM, TO] = [-28.4, 35.3];
  const out: Piece[] = [...barge(), ...landingDeck([[FROM, H], [FROM, 23], [TO - 2.5, 23], [TO, H]], false), ...mark("mark-white", 18.2, 19.3), ...mark("mark-yellow", 9.9, 11.7, true)];
  // the garage's end: a sloping shield with the robot's shelter let into it, the nitrogen tubes over it and the generators behind
  out.push(...shield(TO, -13.6, -4.2, 3.6, 1, 2.8), ...shield(TO, 5.2, 13.6, 3.6, 1, 2.8));
  out.push(span("dark", TO + 2.6, TO + 3, TOP, SHIP_DECK + 2.4, -4.2, 5.2), span("deck-worn", TO + 0.8, TO + 3.4, SHIP_DECK + 2.4, SHIP_DECK + 3.6, -4.2, 5.2, true));
  for (let i = 0; i < 4; i++) out.push(pipe("mark-white", [TO + 4.3 + (i % 2) * 1.05, TOP + 2.9 + Math.floor(i / 2) * 1.05, -6], [TO + 4.3 + (i % 2) * 1.05, TOP + 2.9 + Math.floor(i / 2) * 1.05, 6.2], 0.48, 14, true));
  for (const z of [-5, 0, 5.2]) out.push(span("deck-worn", TO + 3.6, TO + 6, TOP, TOP + 2.4, z - 0.2, z + 0.2), span("deck-worn", TO + 3.6, TO + 6, TOP + 2.2, TOP + 2.42, z - 0.4, z + 0.4));
  out.push(...generatorHouse(STERN - 4.6, -6.4, 9, 3), ...container("deck-worn", STERN - 4.4, 3.4, 3, 7), ...container("deck-worn", TO + 5.2, 10.6, 5.6, 2.44), ...container("deck-worn", STERN - 4.3, 10.6, 5.6, 2.44), ...container("mark-white", TO + 5.2, -10.8, 5.6, 2.44), dome(STERN - 4.4, 1.6, TOP + 2.59), ...lattice(STERN - 4.4, 5.4, TOP + 2.59, TOP + 8.4));
  out.push(...duct([[STERN - 1.4, TOP + 0.2, -12.6], [STERN - 1.4, TOP + 1.7, -12.6], [STERN - 1.4, TOP + 1.7, 12.6], [STERN - 1.4, TOP + 0.2, 12.6]], 0.5));
  // the other end: a plain shield, dark houses and coolers
  out.push(...shield(FROM, -13.6, 13.6, 3.4, -1, 1.6));
  out.push(...generatorHouse(BOW + 6.4, 2.8, 8.4, 4), ...container("mark-white", BOW + 6.6, -4.2, 2.44, 3.4, 4.6), ...container("deck-worn", BOW + 7, -10.2, 5.8, 2.6), ...container("deck-worn", BOW + 6.6, 10.4, 6, 2.6), ...container("deck-worn", BOW + 2.9, 9.2, 2.2, 6, 2.2), ...container("mark-yellow", BOW + 2.8, -3.8, 2, 4.4, 1.8, TOP, false), dome(BOW + 2.8, 1, TOP + 1.2), cyl("mark-white", [BOW + 2.8, 1], 0.6, TOP, TOP + 1.4, 16));
  for (const z of [-1.6, 4.4, 7]) out.push(beam("pipe-steel", [BOW + 7.4, TOP + 5.2, z], [BOW + 7.4, TOP + 9.4, z], 0.1));
  out.push(...railing([BOW + 0.4, TOP, -H + 1.8], [BOW + 0.4, TOP, H - 1.8]), ...railing([STERN - 0.3, TOP, -H + 1.8], [STERN - 0.3, TOP, H - 1.8]));
  for (const s of SIDES) for (const x of [FROM - 3.2, TO + 3.2]) out.push(...drumThruster(x, s));
  return out;
}

/** A thruster in a black pod with a pointed plan, built out from the ship's side. */
function pod(x: number, s: 1 | -1): Piece[] {
  const plan = (grow: number): Point[] => [[x - 4.2 - grow, s * (H - 0.1)], [x - 1.5 - grow, s * (H + 4 + grow)], [x + 1.5 + grow, s * (H + 4 + grow)], [x + 4.2 + grow, s * (H - 0.1)]];
  return [slab("hull-barge", plan(0), 1.4, TOP - 0.3, [0, 0], true), slab("deck-worn", plan(0.12), TOP - 0.3, TOP, [0, 0], true), cyl("deck-worn", [x, s * (H + 2.2)], 1.3, TOP, TOP + 0.8, 20), cyl("mark-white", [x + 1.1, s * (H + 2.9)], 0.16, TOP + 0.8, TOP + 1.5, 10), cyl("dark", [x - 0.6, s * (H + 2.4)], 0.5, TOP + 0.8, TOP + 1.1, 14)];
}

function asog(): Piece[] {
  const [FROM, TO] = [-34.6, 25.8];
  const out: Piece[] = [...barge(), ...landingDeck([[FROM, H], [-24, H], [-13.2, 22.2], [13.2, 22.2], [25.5, H], [TO, H]]), ...mark("mark-white", 17.8, 19.1), ...mark("mark-yellow", 10.8, 11.9, true)];
  // the robot's garage and everything the ship runs on, under one black housing
  const roof = SHIP_DECK + 4.9;
  const low = TOP + 2.9;
  const back = 49.6;
  for (const s of SIDES) out.push(span("deck-worn", TO, back, TOP, low, s > 0 ? 10.4 : -14.9, s > 0 ? 14.9 : -10.4, true));
  out.push(span("deck-worn", 41, back, TOP, low - 0.2, -10.4, 10.4, true), span("deck-worn", TO + 0.6, 41, low - 0.4, low, -10.4, 10.4));
  out.push(...hipped("deck-worn", [TO + 0.4, 42.2, -10.8, 10.8], low, [TO + 3.4, 38.6, -7.6, 7.6], roof));
  out.push(span("dark", TO + 3, TO + 3.3, TOP, low - 0.4, -10.4, 10.4));
  out.push(...railing([back - 0.3, low - 0.2, -10], [back - 0.3, low - 0.2, 10]));
  for (const z of [-10.2, -5.2, 5.2, 10.2]) out.push(span("deck-worn", TO, TO + 0.5, TOP, low, z - 0.3, z + 0.3));
  for (const s of SIDES) {
    out.push(span("deck-worn", TO + 0.1, TO + 0.4, SHIP_DECK, low - 0.1, s > 0 ? 5.4 : -10, s > 0 ? 10 : -5.4));
    out.push(...edges(TO, back, s > 0 ? 10.4 : -14.9, s > 0 ? 14.9 : -10.4, TOP, low), ...railing([TO + 0.4, low, s * 14.7], [back - 0.4, low, s * 14.7]), ...door(TO + 14.6, TOP, s * 14.9), ...door(TO + 21.4, TOP, s * 14.9));
    for (let i = 0; i < 5; i++) out.push(span("dark", TO + 16.4, TO + 19.8, TOP + 0.8 + i * 0.34, TOP + 1 + i * 0.34, s > 0 ? 14.88 : -14.98, s > 0 ? 14.98 : -14.88));
    out.push(span("dark", TO + 4, TO + 11, TOP + 0.3, TOP + 2.2, s > 0 ? 14.8 : -14.95, s > 0 ? 14.95 : -14.8), dome(back - 1.4, s * 13.2, low), span("blue", 39.6, 41.4, low, low + 1.7, s * 6.2 - 1.7, s * 6.2 + 1.7, true), span("dark", 39.5, 41.5, low + 0.4, low + 1.3, s * 6.2 - 1.2, s * 6.2 + 1.2));
  }
  out.push(pipe("mark-white", [37.6, roof + 0.7, -5.6], [37.6, roof + 0.7, 5.6], 0.7, 18, true));
  for (const z of [-4, 0, 4]) out.push(span("pipe-steel", 37, 38.2, roof, roof + 0.3, z - 0.15, z + 0.15));
  for (let i = 0; i < 6; i++) out.push(pipe("hull-barge", [44, low + 0.35, -6.4 + i * 2.56], [47.4, low + 0.35, -6.4 + i * 2.56], 0.32, 14), span("deck-worn", 44.4, 47, low - 0.2, low + 0.1, -6.9 + i * 2.56, -5.9 + i * 2.56));
  // pipes, a hose and aerials on the garage's roof
  out.push(...railing([30, roof, -6], [36, roof, -6], 1, 1.5), ...railing([30, roof, 3], [36, roof, 3], 1, 1.5));
  for (const [x, z, tall] of [[30.6, -5.2, 2.6], [30.6, 1.8, 3.4], [33.4, 5.6, 2.2], [35.2, -2.4, 1.8]] as const) out.push(beam("pipe-steel", [x, roof, z], [x, roof + tall, z], 0.09));
  for (const z of [-1.6, 0.2]) out.push(span("mark-white", 32, 32.9, roof + 0.35, roof + 0.45, z - 0.35, z + 0.35), beam("pipe-steel", [32.4, roof, z], [32.4, roof + 0.4, z], 0.1));
  // the bow: a ribbed shield with a box and a floodlight at each end, a mast, and the frame the tow line runs over
  out.push(span("deck-worn", FROM - 0.9, FROM, TOP, SHIP_DECK + 3.2, -14.8, 14.8, true), beam("pipe-steel", [FROM, SHIP_DECK + 3.2, -9.6], [FROM, SHIP_DECK + 3.2, 9.6], 0.14));
  for (let z = -13.8; z <= 13.9; z += 1.2) out.push(span("deck-worn", FROM - 1.4, FROM - 0.9, TOP, SHIP_DECK + 3.1, z - 0.12, z + 0.12));
  for (const s of SIDES) {
    out.push(span("deck-worn", FROM - 3.8, FROM, TOP, SHIP_DECK + 3.2, s > 0 ? 9.6 : -14.8, s > 0 ? 14.8 : -9.6, true), ...edges(FROM - 3.8, FROM, s > 0 ? 9.6 : -14.8, s > 0 ? 14.8 : -9.6, TOP, SHIP_DECK + 3.2), ...door(FROM - 1.9, TOP, s * 14.8));
    out.push(span("mark-white", FROM + 0.02, FROM + 0.12, SHIP_DECK + 2.3, SHIP_DECK + 2.9, s * 12.4 - 0.6, s * 12.4 + 0.6));
    out.push(beam("pipe-steel", [BOW + 1, TOP, s * 4.2], [BOW + 0.4, TOP + 3.4, s * 2], 0.24), beam("pipe-steel", [FROM - 1.5, TOP, s * 4.2], [BOW + 0.4, TOP + 3.4, s * 2], 0.18));
  }
  out.push(beam("pipe-steel", [BOW + 0.4, TOP + 3.4, -2], [BOW + 0.4, TOP + 3.4, 2], 0.24), beam("pipe-steel", [FROM - 1.6, TOP, -1.4], [FROM - 1.6, SHIP_DECK + 6.4, -1.4], 0.2), beam("pipe-steel", [FROM - 1.6, SHIP_DECK + 5.4, -2.2], [FROM - 1.6, SHIP_DECK + 5.4, -0.6], 0.1));
  for (const s of SIDES) out.push(...pod(-27, s), ...pod(37.4, s));
  return out;
}

/** The landing deck of the first drone ship lies on the barge's own, not over it. */
export const FIRST_DECK = 6.17;
const [FIRST_BOW, FIRST_STERN] = [-44.95, 46.49];
/** How far its side frames reach: 170 feet from one to the other. */
const FRAMES = 51.82 / 2;

/** The first drone ship's barge: square at the stern, its bow raked up and round at the corners. */
function firstBarge(): Piece[] {
  const [bow, stern] = [FIRST_BOW, FIRST_STERN];
  const side = (outline: readonly Point[], wide: number, only: "mesh" | "drawing"): Piece => ({ kind: "plate", material: "hull-barge", frame: { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, outline, thickness: wide, only });
  const rake = (x: number) => (3.8 * (bow + 10 - x)) / 9.4;
  const plan = (by: number): Point[] => {
    const corner = Array.from({ length: 7 }, (_, i): Point => [bow + 2 - (2 - by) * Math.cos((i * Math.PI) / 12), H - 2 + (2 - by) * Math.sin((i * Math.PI) / 12)]);
    return [...corner, [stern - by, H - by], [stern - by, by - H], ...corner.map(([x, z]): Point => [x, -z]).reverse()];
  };
  const out: Piece[] = [
    side([[bow + 10, 0], [stern - 3, 0], [stern, 2.4], [stern, 3.8], [bow + 2, 3.8], [bow + 2, rake(bow + 2)]], HULL.width, "mesh"),
    side([[bow + 0.6, 3.8], [bow + 2, rake(bow + 2)], [bow + 2, 3.8]], HULL.width - 1.2, "mesh"),
    slab("hull-barge", plan(0), 3.8, TOP - 0.04),
    // the drawing's own hull ends under the landing deck; one corner more at the bow puts its middle behind the deck's, so that it is drawn first
    side([[bow + 10, 0], [stern - 3, 0], [stern, 2.4], [stern, FIRST_DECK - 0.62], [bow, FIRST_DECK - 0.62], [bow, 4.6], [bow, 3.8]], HULL.width, "drawing"),
    slab("deck-tan", plan(0.12), TOP - 0.04, TOP),
  ];
  for (const s of SIDES) for (const x of [bow + 1.2, bow + 5.6, stern - 1.2]) for (const dx of [-0.45, 0.45]) out.push(cyl("deck-worn", [x + dx, s * (H - 1.1)], 0.22, TOP, TOP + 0.75, 12));
  return out;
}

/** A thruster on a leg that hangs down from the ship's side, or is swung up and out of the water. */
function legThruster(x: number, s: 1 | -1, raised: boolean): Piece[] {
  const y = TOP + 0.5;
  const z = s * (H + 1.4);
  const end: Vec3 = raised ? [x, y, z + s * 6] : [x, y - 5.3, z];
  const out: Piece[] = [span("blue", x - 1.4, x + 1.4, TOP - 0.4, TOP + 1.2, s > 0 ? H : -H - 2.4, s > 0 ? H + 2.4 : -H, true), pipe("mark-white", [x, y, z], end, 0.42, 16, true)];
  if (!raised) return [...out, ...ducted({ o: end, u: [0, 0, 1], v: [0, 1, 0], w: [-1, 0, 0] }, 0.8)];
  out.push(ring("blue", [x, end[2]], 0.84, 1, y - 0.4, y + 0.4, 24), cyl("blue", [x, end[2]], 0.3, y - 0.5, y + 0.6, 14));
  for (const [a, b] of [[0.9, 0], [-0.45, 0.78], [-0.45, -0.78]]) out.push(beam("blue", [x, y, end[2]], [x + a, y, end[2] + b], 0.18));
  return out;
}

/** An open steel frame on a roof, a cooler at its top. */
const cooler = (material: MaterialName, x: number, z: number, wide: number, y: number, tall: number): Piece[] => [
  ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]): Piece => beam("pipe-steel", [x + a, y, z + (b * wide) / 2], [x + a, y + tall, z + (b * wide) / 2], 0.14)),
  span("pipe-steel", x - 1.08, x + 1.08, y + tall - 0.35, y + tall, z - wide / 2 - 0.08, z + wide / 2 + 0.08),
  span(material, x - 0.94, x + 0.94, y + tall, y + tall + 0.05, z - wide / 2 + 0.08, z + wide / 2 - 0.08),
];

function first(): Piece[] {
  const deck = FIRST_DECK;
  const half: Point[] = [[-35.6, 11.9], [-33.1, 14.57], [-29.36, 14.57], [-29.36, 22.83], [32.8, 22.83], [32.8, 14.57], [35, 14.57], [36.39, 11.7]];
  const out: Piece[] = [...firstBarge(), ...landingDeck(half, false, deck - 0.6, deck), ...mark("mark-white", 18.2, 19.37, false, deck), ...mark("mark-yellow", 10.2, 11.36, true, deck)];
  const round = [...half, ...half.map(([x, z]): Point => [x, -z]).reverse()];
  const inside = ([x, z]: Point): Point => [x - Math.sign(x) * 0.22, z - Math.sign(z) * 0.22];
  round.forEach((a, i) => {
    const [[x0, z0], [x1, z1]] = [inside(a), inside(round[(i + 1) % round.length])];
    out.push(beam("mark-yellow", [x0, deck + 0.2, z0], [x1, deck + 0.2, z1], 0.4, true));
  });
  const [from, to] = [-13.6, 17.4];
  for (const s of SIDES) {
    const edge = s * 22.75;
    for (const [a, b] of [[-29.2, from], [to, 32.6]]) out.push(...railing([a, deck, edge], [b, deck, edge], 1.1, 2.6));
    for (const x of [-29.2, 32.64]) out.push(...railing([x, deck, s * 14.9], [x, deck, edge], 1.1, 2.6));
    // the braces from the wings' corners to the hull, and the open frames at the wings' sides
    for (const [a, b] of [[-29.4, -34.5], [32.8, 38]]) out.push(beam("deck-worn", [a, deck - 0.4, s * 22.4], [b, deck - 0.4, s * H], 0.36, true));
    const y = deck + 0.05;
    for (const z of [22.9, FRAMES - 0.06]) out.push(beam("deck-worn", [from, y, s * z], [to, y, s * z], 0.12, true));
    for (let i = 0; i <= 30; i++) {
      const x = from + ((to - from) * i) / 30;
      out.push(beam(i % 5 ? "deck-worn" : "pipe-steel", [x, y, s * 22.9], [x, y, s * FRAMES], i % 5 ? 0.05 : 0.13));
      if (i < 30) out.push(beam("deck-worn", [x, y, s * (i % 2 ? 22.9 : FRAMES)], [x + (to - from) / 30, y, s * (i % 2 ? FRAMES : 22.9)], 0.04));
    }
    for (let k = 1; k < 5; k++) out.push(beam("deck-worn", [from, y, s * (22.9 + k * 0.6)], [to, y, s * (22.9 + k * 0.6)], 0.04));
    for (const x of [from, (from + to) / 2, to]) out.push(beam("pipe-steel", [x, y, s * (FRAMES - 0.1)], [x, y + 1.1, s * (FRAMES - 0.1)], 0.08));
  }
  // the bow: a dark wall, and behind it two power houses with their coolers, two generators and two containers
  const wall = -43.1;
  out.push(span("deck-worn", wall - 0.08, wall + 0.08, TOP, TOP + 2.9, -13.7, 13.7, true));
  for (const s of SIDES) out.push(span("deck-worn", wall, wall + 1.8, TOP, TOP + 2.9, s * 13.7 - 0.08, s * 13.7 + 0.08, true));
  for (let z = -12.5; z < 13; z += 2.5) out.push(beam("pipe-steel", [wall - 0.9, TOP, z], [wall - 0.1, TOP + 1.7, z], 0.09));
  for (const s of SIDES) {
    out.push(...container("blue", -40.5, s * 8 - 0.2, 2.1, 6.06, 2.45, TOP, false), ...door(-40.5, TOP, s * 11.03 - 0.2, 0.9));
    out.push(...cooler("dark", -40.5, s * 10 - 0.2, 2.5, TOP + 2.45, 1.7), ...cooler("deck-primer", -40.5, s * 6.7 - 0.2, 1.9, TOP + 2.45, 1.4));
  }
  for (const z of [-2.1, 2.2]) out.push(...container("mark-yellow", -40.3, z, 2.3, 3.4, 2.45, TOP, false));
  out.push(...container("sand", -36.95, -5.27, 2.44, 6.06, 2.45, TOP, false), dome(-36.95, -7.5, TOP + 2.7));
  for (let i = 0; i < 7; i++) out.push(span("sand", -38.17, -35.73, TOP + 2.45, TOP + 2.7, -8.1 + i * 0.9, -7.8 + i * 0.9));
  out.push(...container("blue", -37, 5.75, 2.44, 9.5, 2.65, TOP, false), span("mark-white", -38.24, -35.76, TOP + 2.65, TOP + 2.75, 0.96, 10.54, true), pipe("pipe-steel", [-36.5, TOP + 2.85, -2.6], [-36.5, TOP + 2.85, 4], 0.09, 8));
  out.push(...lattice(-33.8, -14.95, TOP, TOP + 6.9, 0.45), ...legThruster(-38.9, 1, false), ...legThruster(-38.9, -1, true));
  // the stern: two white containers by the landing deck, with a water pipe beside them, and one with a dome behind; generators and pumps round them
  for (const [x, z] of [[38.12, -5.12], [38.75, 1.9]]) out.push(...container("sand", x, z, 2.44, 6.06, 2.5, TOP, false), span("mark-white", x - 1.24, x + 1.24, TOP + 2.5, TOP + 2.59, z - 3.05, z + 3.05, true));
  out.push(...container("sand", 43.7, -6.2, 2.44, 6.06, 2.2, TOP, false), dome(43.7, -4, TOP + 2.45));
  for (let i = 0; i < 7; i++) out.push(span("sand", 42.48, 44.92, TOP + 2.2, TOP + 2.45, -9 + i * 0.9, -8.7 + i * 0.9));
  out.push(...container("hull-dawn-worn", 42.95, -0.5, 1.7, 3.6, 1.8, TOP, false), ...container("mark-yellow", 42.25, 4.6, 2.4, 3.2, 2.2, TOP, false), ...container("mark-yellow", 42, 8.5, 1.8, 3.4, 1.7, TOP, false));
  for (const s of SIDES) out.push(...container("mark-yellow", 43.15, s * 12.3, 3.1, 2.05, 2.5, TOP, false), ...container("blue", 39.1, s * 12.2, 3.3, 1.8, 1.7));
  const water: Vec3[] = [[36.7, TOP, -8.6], [36.7, TOP + 2.8, -8.6], [37.2, TOP + 2.8, -7.9], [36.3, TOP + 3.3, -7.1]];
  for (let i = 0; i < 3; i++) out.push(pipe("pipe-steel", water[i], water[i + 1], 0.11, 10));
  out.push(...lattice(33.8, -14.95, TOP, TOP + 6.6, 0.45));
  return out;
}

export const DRONESHIPS: Readonly<Record<"ocisly" | "jrti" | "asog" | "jrti-2015", () => Piece[]>> = { ocisly, jrti, asog, "jrti-2015": first };
