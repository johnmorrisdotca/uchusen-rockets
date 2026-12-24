// Ms. Tree and Ms. Chief, the twins that caught Falcon's fairings in a net between four long arms. Length and width are sourced; the arms, the net and the rest are measured from two photographs of Ms. Chief at once, the arms taken as alike on both sides.
// No name, mark or logo is drawn. The part's axis is the middle of the ship, y = 0 is the keel, +x is the bow and +z the starboard side.
import { bars } from "./chinaships.ts";
import { beam, railing } from "./droneship.ts";
import { cyl, pipe, slab, span } from "./fleet/solids.ts";
import type { MaterialName } from "./materials.ts";
import type { Frame, Piece, Vec3 } from "./pieces.ts";
import { ball, fence, hull, mix, radome, windows } from "./recoveryship.ts";

type Point = readonly [number, number];
type Bar = readonly [Vec3, Vec3, number];
const SIDES = [1, -1] as const;
/** Heights are measured from the water; the hull is drawn this deep in it, by eye. */
const WATER = 2.1;
export const NET_SHIPS = { length: 62.5, beam: 10.4, top: WATER + 23.5 };
const HALF = NET_SHIPS.beam / 2;
const DECK = WATER + 1.8;

/** A line through [x, y] points, from the stern to the bow. */
const through = (points: readonly Point[]) => (x: number): number => {
  const i = Math.max(1, Math.min(points.length - 1, points.findIndex(([at]) => x <= at)));
  const [[a, p], [b, q]] = [points[i - 1], points[i]];
  return mix(p, q, Math.min(1, Math.max(0, (x - a) / (b - a))));
};
const RAIL: readonly Point[] = [[-31.25, 1.7], [-30, 1.8], [-29.9, 2.4], [-26.7, 2.45], [-26.4, 2.85], [6.4, 3.2], [8.2, 2.7], [11.5, 2.75], [13.2, 3.45], [26, 3.9], [31.25, 4.2]];
const PAINT: readonly Point[] = [[-31.25, 1.45], [2, 2], [14.4, 2.2], [26, 2.7], [31.25, 3]];

/** A pair of arms: the foot, the tip, how far up the collar sits, the bracket amidships where one strut ends, and the deck where the other does. For the starboard side. */
const ARMS: readonly { foot: Vec3; tip: Vec3; collar: number; bracket: Vec3; legs: readonly number[]; strut: Vec3 }[] = [
  { foot: [8.6, 3.6, 4.4], tip: [20.8, 23.5, 32], collar: 0.47, bracket: [9.7, 5.8, 0], legs: [8, 11], strut: [2.7, 3, 4.2] },
  { foot: [-29.2, 2.8, 4], tip: [-42.2, 22.7, 31.5], collar: 0.48, bracket: [-31, 5.3, 0], legs: [-30.4, -28.6], strut: [-24.4, 2.9, 4.2] },
];

const up = ([x, y, z]: Vec3, s = 1): Vec3 => [x, y + WATER, z * s];
const part = (a: Vec3, b: Vec3, t: number): Vec3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

function arms(): Piece[] {
  const out: Piece[] = [];
  for (const { foot, tip, collar, bracket, legs, strut } of ARMS) {
    const joint = up(bracket);
    for (const s of SIDES) {
      const [a, b] = [up(foot, s), up(tip, s)];
      const c = part(a, b, collar);
      // thickest over the collar and thinner to both ends
      for (const [from, to, r] of [[0, 0.5, 0.34], [0.5, 1, 0.42]] as const) out.push(pipe("ink-worn", part(a, c, from), part(a, c, to), r, 8, true));
      for (const [from, to, r] of [[0, 0.4, 0.52], [0.4, 0.75, 0.43], [0.75, 1, 0.34]] as const) out.push(pipe("ink-worn", part(c, b, from), part(c, b, to), r, 8, true));
      out.push(pipe("hull-black", part(a, c, 0.985), part(c, b, 0.02), 0.6, 10), pipe("house-white", part(c, b, 0.992), part(c, b, 1.004), 0.42, 10));
      const top = part(a, c, 0.98);
      out.push(pipe("house-white", top, joint, 0.24, 8, true), pipe("house-white", top, up(strut, s), 0.24, 8, true));
      out.push(span("hull-black", a[0] - 0.5, a[0] + 0.5, DECK, a[1] + 0.2, a[2] - 0.4, a[2] + 0.4));
      for (const x of legs) out.push(beam("hull-black", joint, [x, DECK, s * 1.1], 0.26));
    }
    out.push(pipe("hull-black", [joint[0], joint[1], -0.7], [joint[0], joint[1], 0.7], 0.28, 10));
  }
  return out;
}

/** The net: lines that leave one corner side by side, spread out over the middle and come together again at the next, along the ship and across it. */
function net(): Piece[] {
  const sag = 5.4;
  const [fore, aft] = [[18.2, 22.8, 29], [-40.5, 22.2, 28.8]] as const;
  const [mid, reach] = [(fore[0] + aft[0]) / 2, (fore[0] - aft[0]) / 2];
  const point = (u: number, v: number): Vec3 => [mid + reach * u, WATER + mix(aft[1], fore[1], (u + 1) / 2) - sag * (1 - u * u) * (1 - v * v) - 0.9 * (2 - u * u - v * v) * 0.5, mix(aft[2], fore[2], (u + 1) / 2) * v];
  const COUNT = 13;
  const STEPS = 10;
  const inner: Bar[] = [];
  const out: Piece[] = [];
  for (const s of SIDES)
    for (let k = 0; k < COUNT; k++) {
      const by = 0.14 + (0.84 * k) / (COUNT - 1);
      for (const along of [true, false]) {
        const at = (i: number): Vec3 => {
          const t = -1 + (2 * i) / STEPS;
          const w = s * (1 - by * (1 - Math.abs(t) ** 2.4));
          return along ? point(t, w) : point(w, t);
        };
        for (let i = 0; i < STEPS; i++) if (k) inner.push([at(i), at(i + 1), 0.075]); else out.push(pipe("blue", at(i), at(i + 1), 0.07, 6, true));
      }
    }
  out.push(bars("blue", inner));
  // the corners are held a little way in from the arms' tips
  const lines: Bar[] = ARMS.flatMap(({ tip }, i) => SIDES.map((s): Bar => [up(tip, s), point(i ? -1 : 1, s), 0.09]));
  out.push(bars("hull-black", lines));
  return out;
}

/** The bridge deck's outline and the wheelhouse's: a blunt point to the bow, corners cut off at the back. */
const low = (by: number): Point[] => [[11.3 - by, -4 - by], [20.6, -4 - by], [25.4 + by, -1.5 - by * 0.6], [25.4 + by, 1.5 + by * 0.6], [20.6, 4 + by], [11.3 - by, 4 + by]];
const bridge = (by: number): Point[] => [[14.6 - by, -1.9 - by * 0.6], [16.2 - by * 0.4, -3.3 - by], [19.6 + by * 0.4, -3.3 - by], [21.5 + by, -1.3 - by * 0.6], [21.5 + by, 1.3 + by * 0.6], [19.6 + by * 0.4, 3.3 + by], [16.2 - by * 0.4, 3.3 + by], [14.6 - by, 1.9 + by * 0.6]];

function house(): Piece[] {
  const y = (over: number): number => WATER + over;
  const out: Piece[] = [
    slab("house-white", low(0), DECK, y(4.55), [0, 0], true),
    slab("house-white", low(-0.35).map(([x, z]): Point => [Math.max(x, 13), z]), y(4.55), y(5), [0, 0], true),
    slab("house-white", bridge(0.5).map(([x, z]): Point => [x + 0.5, z * 1.05]), y(5), y(5.95), [0, 0], true),
    ...windows(bridge(0.14), y(5.95), y(6.85), 1.05),
    slab("house-white", bridge(0.5), y(6.85), y(7.15), [0, 0], true),
    slab("house-white", bridge(0), y(7.15), y(7.75), [0, 0], true),
    ...fence(bridge(-0.1), y(7.75), 0.75, 1.3),
    ...fence([[11.4, -3.9], [14.4, -3.9], [14.4, 3.9], [11.4, 3.9]], y(4.55), 1, 1.2, 1),
    span("house-white", 11.6, 13.2, y(4.55), y(6.3), -0.8, 0.8, true),
  ];
  for (const s of SIDES) {
    // the rafts in their white drums, a window, the big domes and the lamps
    for (let i = 0; i < 2; i++) out.push(pipe("house-white", [12.1 + i * 1.25, y(5.05), s * 2.3], [12.1 + i * 1.25, y(5.05), s * 3.7], 0.42, 12, true));
    out.push(span("hull-black", 20.1, 20.9, y(3.55), y(4.15), s * 4 - 0.04, s * 4 + 0.04), span("hull-black", 13.2, 13.9, y(3.1), y(4.3), s * 4 - 0.04, s * 4 + 0.04));
    out.push(...radome(s > 0 ? 16.9 : 15.1, s * 2.5, y(10.2), 0.76), beam("house-white", [s > 0 ? 16.9 : 15.1, y(7.7), s * 2.5], [16.6, y(9.4), 0], 0.12), ball(18.4, s * 1.7, y(9.2), 0.36), cyl("house-white", [18.4, s * 1.7], 0.1, y(7.7), y(8.9), 8));
    for (const [x, tall] of [[19.4, 12.2], [18.9, 12.9], [17.8, 12.5]] as const) out.push(beam("house-white", [x, y(7.7), s * 2.4], [x, y(tall), s * 2.4], 0.05));
    out.push(cyl("hull-black", [21, s * 1.1], 0.22, y(7.75), y(8.2), 10));
  }
  // the mast: a white lattice with a platform and a radar
  const foot = [[15.8, -0.8], [15.8, 0.8], [17.5, 0.8], [17.5, -0.8]] as const;
  const bar: Bar[] = [];
  const leg = ([x, z]: Point, t: number): Vec3 => [mix(x, 16.5, t * 0.75), y(mix(7.7, 12.3, t)), z * (1 - t * 0.7)];
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) bar.push([leg(foot[i], k / 4), leg(foot[i], (k + 1) / 4), 0.13], [leg(foot[i], k / 4), leg(foot[(i + 1) % 4], (k + 1) / 4), 0.07], [leg(foot[i], (k + 1) / 4), leg(foot[(i + 1) % 4], (k + 1) / 4), 0.07]);
  out.push(bars("house-white", bar), span("house-white", 15.8, 17.6, y(10.9), y(11), -1, 1, true), beam("house-white", [17.9, y(9.9), -1.1], [17.9, y(9.9), 1.1], 0.22), beam("house-white", [16.5, y(12.2), 0], [16.5, y(13.4), 0], 0.08, true));
  return out;
}

/** A tyre on the ship's side. */
const tyre = (x: number, y: number, s: number, r: number): Piece[] => {
  const round = (by: number): Point[] => Array.from({ length: 16 }, (_, i) => [by * Math.cos((i / 8) * Math.PI), by * Math.sin((i / 8) * Math.PI)]);
  const frame: Frame = { o: [x, y, s * (HALF + 0.17)], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] };
  return [{ kind: "plate", material: "hull-black", frame, outline: round(r), thickness: 0.34, plain: true }, { kind: "plate", material: "hull-navy", frame, outline: round(r * 0.45), thickness: 0.36, plain: true, only: "mesh" }];
};

export function netShip(id: "ms-tree" | "ms-chief"): Piece[] {
  const rail = through(RAIL);
  const paint = through(PAINT);
  const out: Piece[] = [
    ...hull({ length: NET_SHIPS.length, beam: NET_SHIPS.beam, deck: DECK, band: WATER + 1.45, sheer: (x) => paint(x) - 1.45, boot: ["ship-blue", WATER + 0.3], round: 15, rake: 4.9, breaks: RAIL.slice(1, -1).map(([x]) => x), top: (x) => WATER + rail(x), paint: ["hull-ink", "ink-worn"] }),
    span("deck-worn", -30.6, 11.2, DECK, DECK + 0.05, -HALF + 0.3, HALF - 0.3),
    slab("ink-worn", [[24, -2.9], [28.4, -1.1], [28.4, 1.1], [24, 2.9]], WATER + 3.2, WATER + 3.3),
    ...house(),
    ...arms(),
    ...net(),
  ];
  for (const s of SIDES) {
    // the pale strake where the two paints meet, the vents over it, and a yellow line along the deck
    for (const [i, [x, y]] of PAINT.slice(0, 3).entries()) out.push(beam("house-white", [x, WATER + y, s * (HALF + 0.02)], [i < 2 ? PAINT[i + 1][0] : 15, WATER + (i < 2 ? PAINT[i + 1][1] : 2.2), s * (HALF + 0.02)], 0.16, true));
    for (const x of [15, 13, 6.2, 1.5, -3.2, -8, -12.7, -17.4, -22, -28.2]) out.push(span("hull-black", x - 0.5, x + 0.5, WATER + paint(x) + 0.25, WATER + paint(x) + 0.65, s * HALF - 0.05, s * HALF + 0.05));
    out.push(...railing([-26, WATER + 2.9, s * (HALF - 0.12)], [6, WATER + 3.2, s * (HALF - 0.12)], 0.55, 2.6));
    for (const [x, z] of [[-30.2, 3], [-2, 4.6], [27.6, 1.1]] as const) for (const dx of [-0.3, 0.3]) out.push(cyl("hull-black", [x + dx, s * z], 0.17, DECK, DECK + (x > 20 ? 2.1 : 0.7), 8));
    if (id === "ms-chief") for (const x of [7.6, 2.8, -2, -6.8, -11.5, -16.3, -20.7, -24.5, -26.7, -28.9]) out.push(beam("hull-black", [x, WATER + paint(x) - 0.1, s * (HALF + 0.1)], [x - 1.2, WATER, s * (HALF + 0.05)], 0.34));
    else {
      for (const x of [9.6, 8.3, 7, 5.7, -26.4, -27.6, -28.8, -30]) out.push(...tyre(x, WATER + 1.15, s, 0.6));
      for (let x = 4.4; x > -25.4; x -= 0.72) out.push(span("hull-black", x - 0.3, x + 0.3, WATER + paint(x) - 0.62, WATER + paint(x) - 0.1, s * (HALF + 0.12) - 0.13, s * (HALF + 0.12) + 0.13));
    }
  }
  out.push(span("mark-yellow", -29.8, 6, DECK + 0.05, DECK + 0.08, -HALF + 0.6, -HALF + 0.85), span("mark-yellow", -30, -29.7, DECK + 0.05, DECK + 0.08, -HALF + 0.6, HALF - 0.6));
  // the padded loops a fairing lies on, and two curved rests behind them
  for (const by of [0, 1.1]) {
    const loop: Vec3[] = [[-2 - by, 0, -2.6 + by], [-1 - by, 0, -1.6 + by], [-1 - by, 0, 1.6 - by], [-2 - by, 0, 2.6 - by], [-14 + by, 0, 2.6 - by], [-15 + by, 0, 1.6 - by], [-15 + by, 0, -1.6 + by], [-14 + by, 0, -2.6 + by]].map(([x, , z]): Vec3 => [x, DECK + 0.35, z]);
    for (const [i, a] of loop.entries()) out.push(pipe("hull-black", a, loop[(i + 1) % loop.length], 0.28, 10));
  }
  for (const x of [-19, -23.4]) for (let i = 0; i < 6; i++) {
    const at = (k: number): Vec3 => [x, DECK + 0.5 + ((k - 3) / 3) ** 2 * 0.8, (k - 3) * 1.1];
    out.push(pipe("deck-tan", at(i), at(i + 1), 0.3, 10));
  }
  // Ms. Chief has a post on her bow that holds the front arms with cables
  if (id === "ms-chief") {
    const post: Vec3 = [26.5, WATER + 9.7, 0];
    out.push(span("hull-black", 26.25, 26.85, DECK, post[1], -0.3, 0.3, true), beam("hull-black", [28.2, WATER + 3.3, 0], [26.7, WATER + 9, 0], 0.4, true));
    const { foot, tip, collar } = ARMS[0];
    out.push(bars("hull-black", SIDES.flatMap((s): Bar[] => [[post, part(up(foot, s), up(tip, s), collar), 0.08], [[26.5, WATER + 6.4, 0], part(up(foot, s), up(tip, s), collar), 0.08]])));
  }
  return out.map((piece): Piece => ("material" in piece ? { ...piece, material: PAINTS[piece.material] ?? piece.material } : piece));
}

/** What the shared rails are made of here: fewer materials are fewer draws. */
const PAINTS: Partial<Record<MaterialName, MaterialName>> = { "pipe-steel": "house-white", dark: "hull-black" };
