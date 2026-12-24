// Blue Moon Mark 1 for the painted look. The sizes are the sourced ones in src/data and the places are those of src/model/bluemoon.ts; the foils, the ring, the tanks and the legs are judged from NASA's photographs of the real lander.
import { BLUE_MOON_HIGH } from "../../src/data/bluemoon.ts";
import { BLUE_MOON_AT as A, capsule, eight, wingEdge, wingHalf } from "../../src/model/bluemoon.ts";
import { spot } from "../../src/model/landerkit.ts";
import { blanket } from "./craft.ts";
import { along, chance, type Finish, type Part, shade, type V3 } from "./kit.ts";
import { between, crumple, footpad, jet, onBoard, patch, slab, strut } from "./landerkit.ts";
import type { Detail } from "./paint.ts";

const [AMBER, GOLD, WHITE, STEEL, DARK, SILVER] = ["#a9621f", "#d29b20", "#e6e8ea", "#b7bac0", "#36373b", "#c6c8cb"];
const [CELL, COPPER, FRAME] = ["#1d2030", "#a8743f", "#8a8d92"];
const flatOn = (y: number) => (x: number, z: number, up = 0): V3 => [x, y + up, z];

/** A tank or a bottle in creased foil, standing off the axis. */
function wrapped(part: Part, finish: Finish, az: number, out: number, profile: readonly [number, number][], colour: string, segs: number, step: number, seed: number): void {
  const [x, , z] = spot(az, out, 0, 0);
  blanket(part, finish, profile, (a, y) => shade(colour, 0.9 + 0.2 * chance(Math.round(a / 9), Math.round(y / step), seed)), segs, step, 0.55, seed, [x, z]);
}

/** An eight-sided belt of foil between two rings of corners. */
function belt(part: Part, low: readonly [number, number][], y0: number, high: readonly [number, number][], y1: number, across: number, up: number, fold: number, seed: number): void {
  low.forEach(([x, z], i) => {
    const [x1, z1] = low[(i + 1) % 8];
    const [h, h1] = [high[i], high[(i + 1) % 8]];
    const long = Math.hypot(x + x1, z + z1);
    crumple(part, "kapton", [[x, y0, z], [x1, y0, z1], [h1[0], y1, h1[1]], [h[0], y1, h[1]]], [(x + x1) / long, 0, (z + z1) / long], AMBER, across, up, fold, seed + i * 5);
  });
}

/** A wing of solar cells: rows of cells on a copper sheet that faces out, and a ribbed frame behind it on four short posts. */
function wing(part: Part, az: number): void {
  const on = onBoard(spot(az, A.wing.out, 0, 0), spot(az, 1, 0, 0));
  slab(part, "satin", on, wingEdge, -0.03, 0, COPPER);
  patch(part, "soot", on, wingEdge, DARK, -0.034);
  const [foot, top] = [wingEdge[0][1], wingEdge[2][1]];
  const rows = [0.02, 0.09, 0.2, 0.37, 0.51, 0.67, 0.845, 0.98].map((k) => foot + (top - foot) * k);
  rows.slice(1).forEach((y, i) => {
    const [low, high] = [rows[i] + 0.022, y - 0.022];
    for (const side of [1, -1]) for (const [a, b] of [[0.02, 0.49], [0.51, 0.97]]) {
      const kink = low < A.wing.half[1][1] && high > A.wing.half[1][1] ? [A.wing.half[1][1]] : [];
      const edge = (k: number, up: readonly number[]) => up.map((v): [number, number] => [side * k * wingHalf(v), v]);
      patch(part, "solar", on, [...edge(a, [low, high]), ...edge(b, [high, ...kink, low])], shade(CELL, 0.9 + 0.3 * chance(i, side + b * 8, az)), 0.006);
    }
  });
  const loop = [...wingEdge, wingEdge[0]].map(([u, v]) => on(u * 0.985, v, -0.13));
  strut(part, "satin", loop, 0.022, FRAME, 4);
  wingEdge.forEach(([u, v], i) => {
    const [u1, v1] = wingEdge[(i + 1) % wingEdge.length];
    const n = Math.max(2, Math.round(Math.hypot(u1 - u, v1 - v) / 0.42));
    for (let k = 0; k < n; k++) strut(part, "satin", [on((u + ((u1 - u) * k) / n) * 0.985, v + ((v1 - v) * k) / n, -0.03), on((u + ((u1 - u) * k) / n) * 0.985, v + ((v1 - v) * k) / n, -0.13)], 0.016, FRAME, 3);
  });
  for (const side of [1, -1]) {
    strut(part, "satin", [on(side * 1.88, 5.3, -0.1), on(0, 5.94, -0.1)], 0.02, FRAME, 4);
    strut(part, "white", [spot(az, A.rail.r * 0.94, side * 0.72, A.rail.y), on(side * 0.78, 4.12, -0.1)], 0.028, WHITE, 5);
    strut(part, "white", [spot(az, A.barrel.r * 0.93, side * 0.6, 5.5), on(side * 0.9, 5.5, -0.1)], 0.028, WHITE, 5);
  }
}

/** The tall white box in front, on two posts, with a lower step at its side. */
function box(part: Part): void {
  const { x, y, z, posts } = A.box;
  const on = onBoard([0, 0, 0], [0, 0, 1]);
  const oblong = (u0: number, u1: number, v0: number, v1: number): [number, number][] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  slab(part, "white", on, oblong(x[0], x[1], y[0], y[1]), z[0], z[1], WHITE);
  slab(part, "white", on, oblong(x[0] - 0.09, x[0], y[0], y[0] + 0.62), z[0], z[1] - 0.06, shade(WHITE, 0.95));
  patch(part, "satin", on, oblong(x[0] + 0.02, x[1] - 0.02, y[0] + 0.27, y[0] + 0.285), "#9da0a5", z[1] + 0.004);
  for (const u of [x[0] + 0.17, x[1] - 0.15]) patch(part, "satin", on, oblong(u, u + 0.012, y[0] + 0.33, y[1] - 0.28), "#b4b7bb", z[1] + 0.004);
  for (const u of posts) strut(part, "white", [[u, A.rail.y, A.rail.r * 0.94], [u, y[0], (z[0] + z[1]) / 2]], 0.03, WHITE, 5);
}

function lander(part: Part): void {
  // the metal ring at the foot, and the floor inside it
  const { r, from, to } = A.base;
  part.turn("polished", { segs: 40, profile: [[r - 0.03, from], [r, from + 0.02], [r, from + 0.06], [r - 0.03, from + 0.07], [r - 0.03, to - 0.07], [r, to - 0.06], [r, to], [A.core, to + 0.01]], colour: STEEL });
  part.turn("satin", { segs: 40, profile: [[0.001, from + 0.03], [r - 0.03, from]], colour: shade(STEEL, 0.6) });
  for (let i = 0; i < 18; i++) part.beam("satin", spot(i * 20 + 4, r - 0.02, 0, from + 0.08), spot(i * 20 + 4, r - 0.02, 0, to - 0.08), 0.03, 0.03, [0, 1, 0], shade(STEEL, 0.85));
  // the core behind the tanks, and a wall of amber foil behind each leg, open between them for a tank
  part.turn("kapton", { segs: 18, profile: [[A.core, to], [A.core, A.waist.from]], colour: shade(AMBER, 0.5), step: 0.6, tone: (az, y) => 0.7 + 0.5 * chance(Math.round(az / 15), Math.round(y * 2)) });
  const [low, high] = [A.corner.low, A.corner.high];
  for (const az of A.legs) {
    const outward = spot(az, 1, 0, 0);
    const [a, b, c, d] = [spot(az, low[0], -low[1], to), spot(az, low[0], low[1], to), spot(az, high[0], high[1], A.waist.from), spot(az, high[0], -high[1], A.waist.from)];
    crumple(part, "kapton", [a, b, c, d], outward, AMBER, 3, 6, 0.07, az);
    for (const side of [1, -1]) {
      const inner = [spot(az, A.core * 0.86, side * 0.72, to), spot(az, A.core * 0.9, side * 0.86, A.waist.from)];
      crumple(part, "kapton", side > 0 ? [b, inner[0], inner[1], c] : [a, inner[0], inner[1], d], spot(az + side * 90, 1, 0, 0), shade(AMBER, 0.88), 2, 5, 0.05, az + side * 3);
    }
  }
  // the four tanks, the arch of foil over each and the fittings below it
  for (const az of A.tanks) {
    const t = A.tank;
    wrapped(part, "gold-foil", az, t.out, capsule(t.r, t.from, t.to, t.round, 3), GOLD, 14, 0.75, az + 1);
    const arch = [-1, -0.62, 0, 0.62, 1].map((s): [number, number] => [s * 1.02, A.waist.from - 0.52 * Math.abs(s) ** 2.2]);
    arch.slice(1).forEach(([u, y], i) => {
      const [u0, y0] = arch[i];
      const out = (k: number) => 1.84 - 0.1 * Math.abs(k);
      crumple(part, "kapton", [spot(az, out(u0), u0, y0), spot(az, out(u), u, y), spot(az, out(u), u, A.waist.from + 0.02), spot(az, out(u0), u0, A.waist.from + 0.02)], spot(az, 1, 0, 0), AMBER, 2, 1, 0.05, az + i * 3);
    });
    for (const side of [-0.42, 0.42]) strut(part, "satin", [spot(az, t.out + 0.1, side * 0.5, t.from + 0.06), spot(az, r - 0.08, side, to)], 0.03, SILVER, 5);
    part.beam("satin", spot(az, 1.42, -0.26, to + 0.05), spot(az, 1.42, 0.26, to + 0.05), 0.1, 0.1, [0, 1, 0], SILVER);
  }
  // the waist, with a silver rail round its foot, and the gold barrel with a strap at each end
  const waist = eight(A.waist.r + 0.06);
  belt(part, waist, A.waist.from, eight(A.barrel.r + 0.06), A.waist.to, 4, 2, 0.1, 40);
  part.flat("kapton", waist.map(([x, z]): V3 => [x, A.waist.from, z]), shade(AMBER, 0.45), [0, -1, 0]);
  blanket(part, "gold-foil", [[A.barrel.r, A.barrel.from], [A.barrel.r, A.barrel.to]], (az, y) => shade(GOLD, 0.9 + 0.2 * chance(Math.round(az / 15), Math.round(y * 2))), 24, 0.6, 0.5, 3);
  for (const y of [A.barrel.from + 0.02, A.barrel.from + 0.5, A.barrel.to - 0.22]) part.band("gold-foil", A.barrel.r, y, y + 0.05, 0.02, shade(GOLD, 0.8), { segs: 30 });
  const rail = eight(A.rail.r).map(([x, z]): V3 => [x, A.rail.y, z]);
  strut(part, "white", [...rail, rail[0]], 0.045, WHITE, 5);
  for (const az of A.wings) wing(part, az);
  box(part);
  // the amber neck that opens out to the ring
  belt(part, eight(A.neck.low), A.barrel.to, eight(A.neck.high), A.neck.to, 4, 2, 0.09, 90);
  // the ring: white panels between silver posts, a silver deck, and a rail with small thrusters at its corners
  const ring = eight(A.ring.r);
  const [y0, y1] = [A.ring.from, A.ring.to];
  part.flat("silver-blanket", ring.map(([x, z]): V3 => [x, y1, z]), SILVER, [0, 1, 0]);
  part.flat("satin", ring.map(([x, z]): V3 => [x, y0, z]), shade(SILVER, 0.6), [0, -1, 0]);
  ring.forEach(([x, z], i) => {
    const [x1, z1] = ring[(i + 1) % 8];
    const long = Math.hypot(x + x1, z + z1);
    const out: V3 = [(x + x1) / long, 0, (z + z1) / long];
    const [a, b]: V3[] = [[x, 0, z], [x1, 0, z1]];
    const p = (t: number, y: number, by = 0): V3 => along(between([a[0], y, a[2]], [b[0], y, b[2]], t), out, by);
    part.flat("satin", [p(0, y0), p(1, y0), p(1, y1), p(0, y1)], SILVER, out);
    part.flat("white", [p(0.07, y0 + 0.07, 0.012), p(0.93, y0 + 0.07, 0.012), p(0.93, y1 - 0.05, 0.012), p(0.07, y1 - 0.05, 0.012)], WHITE, out);
    if (i % 2) part.flat("satin", [p(0.78, y1 - 0.24, 0.016), p(0.88, y1 - 0.24, 0.016), p(0.88, y1 - 0.09, 0.016), p(0.78, y1 - 0.09, 0.016)], "#a3a6ab", out);
    for (const y of [y0 + 0.02, y1 - 0.01]) strut(part, "satin", [p(0, y, 0.01), p(1, y, 0.01)], 0.022, STEEL, 4);
    strut(part, "satin", [p(0, BLUE_MOON_HIGH - 0.015, -0.04), p(1, BLUE_MOON_HIGH - 0.015, -0.04)], 0.015, STEEL, 4);
    for (const t of [0, 0.33, 0.67]) strut(part, "satin", [p(t, y1, -0.04), p(t, BLUE_MOON_HIGH - 0.015, -0.04)], 0.012, STEEL, 4);
    // a cable along the lower edge, in two sags
    strut(part, "engine-metal", [p(0.05, y0 + 0.05, 0.03), p(0.25, y0 + 0.11, 0.03), p(0.5, y0 + 0.06, 0.03), p(0.75, y0 + 0.12, 0.03), p(0.95, y0 + 0.05, 0.03)], 0.01, "#84878c", 4);
    const corner: V3 = [x / A.ring.r, 0, z / A.ring.r];
    const seat = along([x, y1 - 0.02, z], corner, 0.03);
    part.beam("gold-foil", along(seat, [0, 1, 0], -0.1), along(seat, [0, 1, 0], 0.08), 0.14, 0.12, corner, GOLD);
    if (i % 2) {
      const arm = along([x, y1 - 0.2, z], corner, 0.2);
      for (const y of [-0.1, 0.1]) strut(part, "satin", [along([x, y1 - 0.2 + y * 1.6, z], corner, 0), along(arm, [0, 1, 0], y * 0.5)], 0.014, STEEL, 4);
      part.beam("gold-foil", along(arm, [0, 1, 0], -0.07), along(arm, [0, 1, 0], 0.07), 0.12, 0.1, corner, GOLD);
      jet(part, along(arm, [0, 1, 0], -0.07), [0, -1, 0], 0.035, 0.1);
      jet(part, along(arm, corner, 0.05), corner, 0.035, 0.1);
    }
  });
  // a hatch and boxes on the deck
  patch(part, "white", flatOn(y1), eight(1.5), shade(WHITE, 0.92), 0.012);
  // a slim bottle over each leg, on a white fork
  for (const az of A.legs) {
    const b = A.bottle;
    wrapped(part, "kapton", az, b.out, capsule(b.r, b.from, b.to, b.r, 2), shade(AMBER, 1.08), 9, 0.6, az + 2);
    for (const side of [1, -1]) strut(part, "white", [spot(az, b.out, 0, b.from + 0.02), spot(az, 1.66, side * 0.5, b.from - 0.12)], 0.03, WHITE, 5);
    strut(part, "kapton", [spot(az, b.out - 0.04, 0, b.from), spot(az, 1.88, 0, A.waist.from + 0.1)], 0.045, shade(AMBER, 0.95), 6);
    for (const y of [b.from + 0.5, b.to - 0.4]) part.beam("satin", spot(az, 1.7, 0, y), spot(az, b.out - b.r + 0.03, 0, y), 0.12, 0.05, [0, 1, 0], SILVER);
  }
  // the legs: a dark rod down to a joint, a silver tube to a small round foot, and two pairs of dark rods
  for (const az of A.legs) {
    const p = ([out, y]: readonly number[]): V3 => spot(az, out, 0, y);
    const { top, joint, low: under, foot } = A.leg;
    strut(part, "soot", [p(top), p(joint)], 0.05, DARK, 8);
    part.pipe("satin", [p(joint), between(p(joint), p(foot), 0.82)], 0.075, STEEL, 8);
    strut(part, "satin", [between(p(joint), p(foot), 0.82), p(foot)], 0.05, STEEL, 7, 0.03);
    part.ball("satin", p(joint), 0.095, STEEL, 6);
    part.beam("satin", p(top), spot(az, 1.74, 0, top[1] - 0.05), 0.16, 0.12, [0, 1, 0], SILVER);
    for (const side of [1, -1]) {
      strut(part, "soot", [p(joint), spot(az, 1.53, side * 0.48, 1.16)], 0.032, DARK, 5);
      strut(part, "soot", [p(under), spot(az, 1.2, side * 0.92, 0.94)], 0.036, DARK, 5);
    }
    const [x, , z] = p(foot);
    footpad(part, [x, z], 0, A.pad, 0.06, "satin", STEEL, shade(STEEL, 0.9), 16);
  }
}

export const BLUE_MOON: readonly Detail[] = [
  { file: "blue-moon-mark-1-craft", title: "Blue Moon Mark 1", changes: "The height and the diameter in the maker's filing, 8.05 m and 3.08 m; the ring, the barrel, the four tanks, the foils and the legs judged from NASA's photographs of the real lander and measured on two of the maker's pictures. The solar wings, the rail and the tall white box in front are taken from one of those pictures, which shows a later lander with a rover; the cells' rows are simplified, and the posts that hold the wings are judged. The engine's bell is hidden on every picture, so it is left out. No name, flag or mark is drawn.", make: lander },
];
