// Spaceplanes for the painted look: Dream Chaser on its cargo module. Sizes are the sourced ones in src/data; what is judged from photographs says so.
import { DREAM_CHASER_HIGH, SHOOTING_STAR_LONG } from "../../src/data/dreamchaser.ts";
import { angleAcross, angleAt, angleUnder, angleUp, DREAM_CHASER_AT, DREAM_CHASER_BODY, onSlice, SHOOTING_STAR, type Slice, sliceAt } from "../../src/model/spaceplanes.ts";
import { cable, cross, decal, dots, type Hull, onHull, ring, round, skin, thruster, unit, upright } from "./craft.ts";
import { along, chance, type Finish, Part, polar, shade, type V3 } from "./kit.ts";
import type { Detail } from "./paint.ts";

const [TILE, FELT, STENCIL, RUST] = ["#2b2c31", "#e2e1dc", "#9da0a3", "#8a4a34"];

type Corner = Parameters<Part["tri"]>[1];
const about = ([x, y, z]: V3): V3 => [-x, y, -z];
/** A part drawn half round: what goes into it comes out turned, so a spaceplane that stands alone shows its back first and not its dark belly. */
export class Turned extends Part {
  private readonly to: Part;
  constructor(to: Part) {
    super();
    this.to = to;
  }
  override tri(finish: Finish, a: Corner, b: Corner, c: Corner): void {
    const turn = (corner: Corner): Corner => ({ p: about(corner.p), n: about(corner.n), c: corner.c });
    this.to.tri(finish, turn(a), turn(b), turn(c));
  }
}

/** The value of a [place, value] table at a place. */
export function read(table: readonly (readonly [number, number])[], at: number): number {
  const i = Math.max(1, table.findIndex(([a]) => a >= at));
  const [[a0, v0], [a1, v1]] = [table[i - 1], table[i]];
  return v0 + (v1 - v0) * Math.min(1, Math.max(0, (at - a0) / (a1 - a0)));
}

/** A body's skin, spoken of as metres back from the nose and an angle from the belly's middle. */
export interface Body {
  table: readonly Slice[];
  y: (at: number) => number;
}
/** A point on a body and the way out there. `side` is 1 or -1. */
export function onBody({ table, y }: Body, at: number, angle: number, side: number, lift = 0): { p: V3; n: V3 } {
  const point = (a: number, b: number): V3 => {
    const [x, z] = onSlice(sliceAt(table, a), b);
    return [x * side, y(a), z];
  };
  const [p, q, r, s, t] = [point(at, angle), point(at - 0.04, angle), point(at + 0.04, angle), point(at, angle - 1.5), point(at, angle + 1.5)];
  const n = unit(cross([r[0] - q[0], r[1] - q[1], r[2] - q[2]], [t[0] - s[0], t[1] - s[1], t[2] - s[2]]));
  const out = n[0] * p[0] + n[2] * (p[2] - sliceAt(table, at)[3]) < 0 ? ([-n[0], -n[1], -n[2]] as V3) : n;
  return { p: along(p, out, lift), n: out };
}
/** A flat patch on a body: `tall` metres along it and `wide` across, on a frame that lies in the skin. Points are [across, up] from its middle. */
export function patchOn(part: Part, finish: Finish, body: Body, at: number, angle: number, side: number, points: readonly (readonly [number, number])[], colour: string, lift: number): void {
  const { p, n } = onBody(body, at, angle, side, lift);
  const up = unit([-n[0] * n[1], 1 - n[1] * n[1], -n[2] * n[1]]);
  const u = cross(up, n);
  part.flat(finish, points.map(([a, b]) => along(along(p, u, a), up, b)), colour, n);
}
export const oblong = (wide: number, tall: number, round = 0.5): [number, number][] => {
  const r = Math.min(wide, tall) * round;
  return [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([a, b], k) => [0, 30, 60, 90].map((d): [number, number] => {
    const t = ((d + k * 90) * Math.PI) / 180;
    return [a * (wide / 2 - r) + r * Math.cos(t), b * (tall / 2 - r) + r * Math.sin(t)];
  }));
};
/** A pale plate with round dark ports on it. */
export function ports(part: Part, body: Body, at: number, angle: number, side: number, wide: number, tall: number, places: readonly (readonly [number, number])[], r: number, plate: string): void {
  const { p, n } = onBody(body, at, angle, side);
  const up = unit([-n[0] * n[1], 1 - n[1] * n[1], -n[2] * n[1]]);
  const u = cross(up, n);
  patchOn(part, "white", body, at, angle, side, oblong(wide, tall), plate, 0.02);
  for (const [a, b] of places) {
    const c = along(along(along(p, u, a), up, b), n, 0.026);
    part.disc("engine-metal", c, n, r, "#7d8084", { sides: 14 });
    part.disc("soot", along(c, n, 0.004), n, r * 0.72, "#17181a", { sides: 14 });
  }
}

/** A place on the skin by its height towards the belly and not by its angle. */
export const spotOn = (body: Body, at: number, z: number, side: number, lift: number) => onBody(body, at, angleAt(sliceAt(body.table, at), z), side, lift);
/** A panel that follows the skin between two places back from the nose and two heights. */
export function panelOn(part: Part, finish: Finish, body: Body, side: number, [a0, a1]: readonly [number, number], [z0, z1]: readonly [number, number], colour: string, lift: number): void {
  part.flat(finish, [spotOn(body, a0, z0, side, lift), spotOn(body, a1, z0, side, lift), spotOn(body, a1, z1, side, lift), spotOn(body, a0, z1, side, lift)].map(({ p }) => p), colour, spotOn(body, (a0 + a1) / 2, (z0 + z1) / 2, side, 0).n);
}
/** A thin line along places on the skin. */
export function seamOn(part: Part, body: Body, side: number, path: readonly (readonly [at: number, angle: number])[], wide: number, colour: string, lift = 0.006): void {
  const points = path.map(([at, angle]) => onBody(body, at, angle, side, lift));
  for (let i = 0; i + 1 < points.length; i++) {
    const [a, b] = [points[i], points[i + 1]];
    const run: V3 = [b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]];
    const [s, t] = [unit(cross(a.n, run)), unit(cross(b.n, run))];
    part.flat("white", [along(a.p, s, wide / 2), along(b.p, t, wide / 2), along(b.p, t, -wide / 2), along(a.p, s, -wide / 2)], colour, a.n);
  }
}
/** A round opening with a pale rim. */
export function port(part: Part, { p, n }: { p: V3; n: V3 }, r: number): void {
  part.disc("engine-metal", p, n, r, "#a7aaad", { sides: 12 });
  part.disc("soot", along(p, n, 0.004), n, r * 0.72, "#121316", { sides: 12 });
}

type Chord = readonly (readonly [number, number])[];
/** A wing or a fin: stations from the root to the tip, each with its front edge, its back edge and half its thickness; `chord` lists [share back from the front edge, share of the half thickness], for all stations or for each by its number. `up` is the upper face's side. `paint` gives a cell's colour by face, station and chord. */
export function foil(part: Part, stations: readonly { lead: V3; trail: V3; half: number }[], chord: Chord | ((station: number) => Chord), up: V3, paint: (upper: boolean, station: number, chord: number) => string): void {
  const chords = stations.map((_, j) => (typeof chord === "function" ? chord(j) : chord));
  const last = chords[0].length - 1;
  const at = (j: number, k: number, face: number): V3 => {
    const { lead, trail, half } = stations[j];
    const [t, thick] = chords[j][k];
    return along([lead[0] + (trail[0] - lead[0]) * t, lead[1] + (trail[1] - lead[1]) * t, lead[2] + (trail[2] - lead[2]) * t], up, face * half * thick);
  };
  const rows = stations.map((_, j) => [...chords[j].map((_, k) => at(j, last - k, 1)), ...chords[j].slice(1).map((_, k) => at(j, k + 1, -1))]);
  const middle = (j: number): V3 => {
    const [a, b] = [stations[j], stations[j + 1]];
    return [0, 1, 2].map((k) => (a.lead[k] + a.trail[k] + b.lead[k] + b.trail[k]) / 4) as unknown as V3;
  };
  skin(part, rows, middle, (j, i) => ["white", paint(i < last, j, i < last ? last - 1 - i : i - last)]);
  const drop = unit([stations[0].trail[0] - stations[0].lead[0], stations[0].trail[1] - stations[0].lead[1], stations[0].trail[2] - stations[0].lead[2]]);
  for (let j = 0; j + 1 < stations.length; j++) part.flat("white", [at(j, last, 1), at(j + 1, last, 1), at(j + 1, last, -1), at(j, last, -1)], paint(true, j, last - 1), drop);
  const tip = rows[rows.length - 1];
  const [root, end] = [middle(0), middle(stations.length - 2)];
  part.flat("white", tip, paint(true, stations.length - 2, 0), unit([end[0] - root[0], 0, end[2] - root[2]]));
}

/** The cargo module: a white cone on its ring, cloth over its shoulder and front, its solar arrays folded against two sides, its thrusters in pairs. */
function shootingStar(part: Part): void {
  const R = SHOOTING_STAR[0][0];
  part.turn("soot", { profile: [[0.001, 0.02], [R - 0.08, 0.02]], colour: "#3a3b3e", segs: 40 });
  part.turn("engine-metal", { profile: [[R - 0.08, 0.02], [R - 0.06, 0], [R, 0], [R, 0.16], [1.78, 0.22]], colour: "#a4a8ab", segs: 64 });
  const cone: Hull = [[1.78, 0.22], [1.74, 0.9], [1.05, 3.86]];
  part.turn("white", { profile: cone, colour: (az, y) => shade("#dfe2e4", 0.93 + 0.08 * chance(Math.floor(az / 30), Math.floor((y + 0.1) / 1.0))), segs: 60, cuts: round(12), rows: [1.9, 2.9], step: 1.2 });
  part.turn("white", { profile: [[1.05, 3.86], [0.96, 3.98], [0.95, SHOOTING_STAR_LONG + 0.35]], colour: "#c9cdd0", segs: 48 });
  for (const y of [0.9, 1.9, 2.9]) ring(part, "white", cone, y, 0.05, "#a9adb0", 60, 0.01);
  for (const az of round(12)) for (const [a, b] of [[0.24, 0.9], [0.9, 1.9], [1.9, 2.9], [2.9, 3.84]]) upright(part, "white", cone, az, a, b, 0.018, "#a9adb0");
  for (const y of [0.8, 1.0, 1.8, 2.8]) dots(part, "engine-metal", cone, round(36, 5), y, 0.015, "#8d9194", 3);
  // cloth: round the shoulder and down the belly's side
  for (const az of round(8, 22)) decal(part, "white", cone, { az, y: 3.4, wide: 0.87, tall: 0.84, colour: shade("#efece1", 0.95 + 0.07 * chance(az)), lift: 0.03, cols: 3 });
  decal(part, "white", cone, { az: 0, y: 2.0, wide: 1.5, tall: 1.9, colour: "#efece1", lift: 0.03, cols: 6 });
  for (const [az, y] of [[20, 1.3], [-20, 1.6], [12, 2.6], [170, 0.62], [200, 2.45], [150, 1.1]] as const) decal(part, "white", cone, { az, y, wide: 0.05, tall: 0.16, colour: "#d69a26", lift: 0.036, cols: 1 });
  // the folded arrays, each in a white frame that leans with the cone
  for (const s of [-1, 1]) {
    const lean = Math.hypot(0.69, 2.96);
    const v: V3 = [(-s * 0.69) / lean, 2.96 / lean, 0];
    const n: V3 = [s * v[1], 0.69 / lean, 0];
    const u: V3 = [0, 0, 1];
    const foot: V3 = [s * 1.92, 0.5, 0];
    const at = (a: number, b: number, off: number) => along(along(along(foot, u, a), v, b), n, off);
    part.beam("white", at(0, 0, 0.02), at(0, 2.66, 0.02), 1.34, 0.12, u, "#dcdedf");
    for (let k = 0; k < 4; k++) part.beam("engine-metal", at(0, 0.06, 0.1 + k * 0.022), at(0, 2.6 - k * 0.02, 0.1 + k * 0.022), 1.26, 0.012, u, k % 2 ? "#b9bcbe" : "#46484c");
    const face: [number, number][] = [[-0.47, 0.12], [0.47, 0.12], [0.47, 2.14], [0.26, 2.52], [-0.26, 2.52], [-0.47, 2.14]];
    part.flat("white", [at(-0.63, 0.04, 0.186), at(0.63, 0.04, 0.186), at(0.63, 2.6, 0.186), at(-0.63, 2.6, 0.186)], "#e4e5e4", n);
    part.flat("solar", face.map(([a, b]) => at(a, b, 0.194)), "#141519", n);
    for (const b of [0.5, 1.3, 2.05]) for (const a of [-0.57, 0.57]) part.beam("engine-metal", at(a, b - 0.05, 0.2), at(a, b + 0.05, 0.2), 0.08, 0.08, u, "#6e7276");
    part.pipe("engine-metal", [at(-0.2, 2.68, 0.06), at(0.2, 2.68, 0.06)], 0.09, "#4e5155", 12);
  }
  // thrusters in pairs on the back and by the belly, under small dark flaps
  for (const [az, y] of [[-168, 3.42], [168, 3.42], [-169, 1.42], [169, 1.42], [-24, 0.62], [24, 0.62]] as const) {
    const { p, n } = onHull(cone, az, y);
    const s = polar(1, 0, az + 90);
    part.beam("engine-metal", along(p, n, -0.02), along(p, n, 0.09), 0.34, 0.26, s, "#c6c9cb");
    for (const k of [-1, 1]) {
      part.flat("white", [along(along(p, s, k * 0.17), n, 0.1), along(along(p, s, k * 0.33), n, 0.16), along(along(along(p, s, k * 0.33), n, 0.16), [0, 1, 0], 0.2), along(along(along(p, s, k * 0.17), n, 0.1), [0, 1, 0], 0.2)], "#2c2d30", n);
      thruster(part, along(along(p, n, 0.09), s, k * 0.07), n, 0.05, 0.1, "#4b4d50");
    }
  }
  for (const [az, y] of [[-168, 2.42], [168, 2.42], [120, 2.5], [-120, 2.5]] as const) decal(part, "soot", cone, { az, y, wide: 0.13, tall: 0.24, colour: "#25262a", round: 0.6, lift: 0.02 });
  for (const [az, y] of [[-135, 1.3], [40, 1.15]] as const) {
    const { p, n } = onHull(cone, az, y);
    part.pipe("engine-metal", [along(p, n, -0.03), along(p, n, 0.09)], 0.27, "#b9bcbd", 24);
    part.disc("satin", along(p, n, 0.095), n, 0.23, "#b2a892", { sides: 24 });
  }
  cable(part, "white", cone, [[-150, 0.3], [-150, 1.2], [-140, 1.9], [-140, 2.85]], 0.02, "#e9c36a", 0.012, 4);
}

/** The heights, the outline and every fitting are measured or judged from NASA's photographs of the stack in Ohio. The belly is drawn on the +z side and then turned to -z. */
function dreamChaser(to: Part): void {
  const part = new Turned(to);
  shootingStar(part);
  const body: Body = { table: DREAM_CHASER_BODY, y: (at) => DREAM_CHASER_HIGH - at };
  const { end, stripe, wing, fin } = DREAM_CHASER_AT;
  const ats = [0, 0.03, 0.07, 0.13, 0.22, 0.34, 0.48, 0.6, 0.64, 0.72, 0.84, 1, 1.2, 1.4, 1.6];
  while (ats[ats.length - 1] < end - 0.3) ats.push(ats[ats.length - 1] + 0.27);
  ats.push(end);
  // columns: the belly, the dark strip along the chine, the white felt, and the dark tiles on the back
  const [B, C, W, S] = [6, 3, 6, 4];
  const angles = (at: number) => {
    const slice = sliceAt(DREAM_CHASER_BODY, at);
    const top = angleUp(slice, at < 0.6 ? slice[3] - 0.02 : at < 1.2 ? slice[3] - 0.02 - (at - 0.6) * 0.2 : -0.04);
    const edge = angleAcross(slice, read(stripe, at));
    const spread = (a: number, b: number, count: number) => Array.from({ length: count }, (_, k) => a + ((b - a) * (k + 1)) / count);
    return [0, ...Array.from({ length: B }, (_, k) => angleUnder(slice, (0.9 * slice[1] * (k + 1)) / B)), ...spread(angleUnder(slice, 0.9 * slice[1]), top, C), ...spread(top, edge, W), ...spread(edge, 180, S)];
  };
  const [w0, w1] = [B + C, B + C + W];
  for (const side of [1, -1]) {
    const rows = ats.map((at) => angles(at).map((a): V3 => {
      const [x, z] = onSlice(sliceAt(DREAM_CHASER_BODY, at), a);
      return [x * side, body.y(at), z];
    }));
    skin(part, rows, (j) => [0, body.y((ats[j] + ats[j + 1]) / 2 + 0.3), 0], (j, i) => {
      const felt = i >= w0 && (i < w1 || ats[j] < 0.6);
      const lot = chance(i + (side > 0 ? 40 : 0), j, 5);
      return felt ? ["white", shade(FELT, 0.965 + 0.05 * chance(Math.floor(i / 3), Math.floor(j / 3), side))] : ["white", shade(TILE, 0.76 + 0.52 * lot)];
    });
    // the small numbers on the tiles, as pale marks
    for (let j = 6; j + 1 < ats.length; j++) for (const i of [1, 3, 5, 6, 8, w1, w1 + 1, w1 + 2, w1 + 3]) {
      if (chance(i, j, side + 9) < 0.5 || (i >= w1 && ats[j] < 0.7)) continue;
      const [at, list] = [(ats[j] + ats[j + 1]) / 2, angles((ats[j] + ats[j + 1]) / 2)];
      const a = (list[i] + list[i + 1]) / 2;
      patchOn(part, "white", body, at, a, side, [[-0.012, -0.035], [0.012, -0.035], [0.012, 0.035], [-0.012, 0.035]], STENCIL, 0.008);
    }
    // the felt's seams with their rows of pins, and the thin joints between
    for (let j = 9; j + 1 < ats.length; j += 1) {
      const list = angles(ats[j]);
      const [a, b] = [list[w0], list[w1]];
      if (j % 3 === 0) for (let k = 1; k < 12; k++) patchOn(part, "soot", body, ats[j], a + ((b - a) * k) / 12, side, [[-0.012, -0.012], [0.012, -0.012], [0, 0.014]], "#5d5f62", 0.008);
      for (const share of [0.02, 0.36, 0.68, 0.98]) patchOn(part, "soot", body, ats[j] + 0.1, a + (b - a) * share, side, [[-0.012, -0.012], [0.012, -0.012], [0, 0.014]], "#5d5f62", 0.008);
    }
    // round ports for the thrusters: in the nose and in the tail's sides
    ports(part, body, 1.24, 112, side, 0.3, 0.56, [[0, -0.13], [0, 0.13]], 0.085, "#c9cac8");
    ports(part, body, 0.52, 118, side, 0.2, 0.2, [[0, 0]], 0.07, "#c9cac8");
    ports(part, body, 8.3, 101, side, 0.34, 0.66, [[0, -0.16], [0, 0.16]], 0.09, "#b5b8b9");
    // the recess where the wing folds, its arms and motors
    patchOn(part, "engine-metal", body, 6.72, 112, side, oblong(0.4, 1.9), "#c4c6c5", 0.03);
    patchOn(part, "soot", body, 6.72, 112, side, oblong(0.3, 1.74), "#1f2022", 0.036);
    for (const [at, tone] of [[6.1, "#b9bcbd"], [6.42, "#c9a13a"], [6.72, "#8d9093"], [7.02, "#c9a13a"], [7.34, "#b9bcbd"]] as const) {
      const { p, n } = onBody(body, at, 112, side);
      part.beam("engine-metal", along(p, [0, 1, 0], -0.09), along(p, [0, 1, 0], 0.09), 0.2, 0.2, n, tone);
    }
  }
  // the end of the body, its metal ring and the dark gap round the cargo module's neck
  const last = [...angles(end)];
  const rim = (scale: number, side: number) => last.map((a): V3 => {
    const [x, z] = onSlice(sliceAt(DREAM_CHASER_BODY, end), a);
    return [x * side * scale, body.y(end), -0.4 + (z + 0.4) * scale];
  });
  for (const side of [1, -1]) {
    const [outer, inner] = [rim(1, side), rim(0.9, side)];
    for (let i = 0; i + 1 < outer.length; i++) {
      part.flat("engine-metal", [outer[i], outer[i + 1], inner[i + 1], inner[i]], "#a9acad", [0, -1, 0]);
      part.flat("soot", [inner[i], inner[i + 1], [0, body.y(end) + 0.04, -0.4]], "#37383b", [0, -1, 0]);
    }
  }
  // the hatch on the back
  patchOn(part, "white", body, 4.6, 180, 1, oblong(0.98, 1.24, 0.2), "#a9abaa", 0.02);
  patchOn(part, "white", body, 4.6, 180, 1, oblong(0.9, 1.16, 0.2), FELT, 0.026);
  for (const [a, b] of [[-0.36, 0.46], [0.36, 0.46], [-0.36, -0.46], [0.36, -0.46], [0, 0.5], [0, -0.5], [-0.38, 0], [0.38, 0]] as const) patchOn(part, "soot", body, 4.6 - b, 180, 1, [[a - 0.02, -0.02], [a + 0.02, -0.02], [a + 0.02, 0.02], [a - 0.02, 0.02]], "#6a6c6e", 0.032);
  // each folded wing: tiles both sides, a round front edge, and the elevon behind a red gap
  for (const side of [1, -1]) {
    const [a, b, c, d] = [wing.rootFront, wing.rootBack, wing.tipBack, wing.tipFront].map(([at, x, z]): V3 => [x * side, body.y(at), z]);
    const mix = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    const at = (span: number, chord: number): V3 => mix(mix(a, d, span), mix(b, c, span), chord);
    const n = unit(cross([d[0] - a[0], d[1] - a[1], d[2] - a[2]], [b[0] - a[0], b[1] - a[1], b[2] - a[2]]));
    const out: V3 = n[2] > 0 ? [-n[0], -n[1], -n[2]] : n;
    const thick = (span: number) => 0.1 - 0.05 * span;
    const [along7, back] = [8, 0.74];
    for (const face of [1, -1]) {
      const place = (s: number, k: number) => along(at(s, k), out, face * thick(s));
      const way: V3 = [out[0] * face, out[1] * face, out[2] * face];
      for (let i = 0; i < along7; i++) for (let k = 0; k < 4; k++) {
        const [s0, s1, k0, k1] = [i / along7, (i + 1) / along7, (k * back) / 4, ((k + 1) * back) / 4];
        part.flat("white", [place(s0, k0), place(s1, k0), place(s1, k1), place(s0, k1)], shade(TILE, 0.76 + 0.52 * chance(i, k, side * 3 + face)), way);
        if (face > 0 && chance(i, k, side + 21) > 0.2) {
          const m = along(place((s0 + s1) / 2, (k0 + k1) / 2), way, 0.006);
          part.flat("white", [along(m, [0, 1, 0], 0.035), along(along(m, [0, 1, 0], 0.035), [side, 0, 0], 0.024), along(along(m, [0, 1, 0], -0.035), [side, 0, 0], 0.024), along(m, [0, 1, 0], -0.035)], STENCIL, way);
        }
      }
      const strip = (s0: number, s1: number, k0: number, k1: number, colour: string, lift = 0) => part.flat("white", [place(s0, k0), place(s1, k0), place(s1, k1), place(s0, k1)].map((p) => along(p, way, lift)), colour, way);
      strip(0, 1, back, back + 0.03, "#17181a", -0.03);
      strip(0, 0.12, back + 0.03, 0.94, RUST, -0.02);
      strip(0.9, 1, back - 0.02, back + 0.05, RUST, 0.004);
      for (let i = 0; i < 6; i++) strip(0.13 + i * 0.145, 0.13 + (i + 1) * 0.145, back + 0.03, 1, shade(TILE, 0.84 + 0.34 * chance(i, 9, side + face)));
    }
    part.pipe("white", [a, d], thick(0), shade(TILE, 1.25), 10, thick(1));
    part.ball("white", a, thick(0), shade(TILE, 1.25), 10);
    const wall = (p: readonly [number, number], q: readonly [number, number], colour: string) => part.flat("white", [along(at(...p), out, thick(p[0])), along(at(...q), out, thick(q[0])), along(at(...q), out, -thick(q[0])), along(at(...p), out, -thick(p[0]))], colour);
    wall([0, 0], [0, 0.94], TILE);
    wall([0.13, 1], [1, 1], "#3b3c41");
    wall([1, 0], [1, 1], RUST);
    // the arms from the body to the wing's root
    for (const back0 of [0.2, 0.5, 0.8]) part.beam("engine-metal", along(at(0, back0), [0, 0, 1], 0.06), along(along(at(0, back0), [0, 0, 1], 0.4), [side, 0, 0], -0.22), 0.16, 0.1, [0, 1, 0], "#8d9093");
  }
  // the fin in the middle, thick at its round front edge
  const blade = fin.map(([at, out]): [number, number] => [out, body.y(at)]);
  part.fin("white", 180, [blade[0], blade[1], blade[2], blade[3]], 0.2, TILE, 0.6);
  part.pipe("white", [polar(blade[0][0] - 0.04, blade[0][1], 180), polar(blade[1][0], blade[1][1], 180), polar(blade[2][0] - 0.03, blade[2][1], 180)], 0.1, shade(TILE, 1.25), 10, 0.06);
  part.beam("white", polar(blade[2][0] - 0.06, blade[2][1] + 0.02, 180), polar(blade[2][0] - 0.06, blade[2][1] - 0.16, 180), 0.1, 0.06, [1, 0, 0], RUST, 0.6);
  // the two flaps that carry the belly on past the end of the body
  for (const side of [1, -1]) {
    const deep = (at: number) => sliceAt(DREAM_CHASER_BODY, Math.min(at, end))[2] - Math.max(0, at - end) * 0.18;
    const cell = (x0: number, x1: number, t0: number, t1: number, colour: string, lift: number) => part.flat("white", [[x0, t0], [x1, t0], [x1, t1], [x0, t1]].map(([x, t]): V3 => [x * side, body.y(t), deep(t) + lift]), colour, [0, 0, 1]);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
      const [x0, t0, w, h] = [0.55 + i * 0.3375, 7.96 + k * 0.295, 0.3375, 0.295];
      cell(x0, x0 + w, t0, t0 + h, shade(i === 0 || i === 3 ? "#5a2f26" : TILE, 0.84 + 0.34 * chance(i, k, side + 31)), 0.05);
    }
    cell(0.52, 1.93, 7.9, 7.96, "#c9cac8", 0.03);
    for (const x of [0.55, 1.9]) part.flat("white", [[x * side, body.y(7.96), deep(7.96) + 0.05], [x * side, body.y(9.14), deep(9.14) + 0.05], [x * side, body.y(9.14), deep(9.14) - 0.06], [x * side, body.y(7.96), deep(7.96) - 0.02]], "#c2c4c4");
    part.flat("white", [[0.55 * side, body.y(9.14), deep(9.14) + 0.05], [1.9 * side, body.y(9.14), deep(9.14) + 0.05], [1.9 * side, body.y(9.14), deep(9.14) - 0.06], [0.55 * side, body.y(9.14), deep(9.14) - 0.06]], "#8d9092", [0, -1, 0]);
    part.flat("white", [[0.55 * side, body.y(end), deep(end) - 0.06], [1.9 * side, body.y(end), deep(end) - 0.06], [1.9 * side, body.y(9.14), deep(9.14) - 0.06], [0.55 * side, body.y(9.14), deep(9.14) - 0.06]], "#a9acad", [0, 0, -1]);
  }
}

const OWN = "This package's own shapes. The lengths and widths are sourced; the outlines, fittings and colours are judged from photographs. No name, flag or mark is drawn.";
export const SPACEPLANES: readonly Detail[] = [{ file: "dream-chaser-craft", title: "Dream Chaser on Shooting Star", changes: OWN, make: dreamChaser }];
