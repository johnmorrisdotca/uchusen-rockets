// Chang'e 5's lander and ascender for the painted look. The sizes are the sourced ones in src/data and the places are those of src/model/change5.ts; the shapes are measured on photographs of two full-size models, and the foils and colours are judged from photographs of the real craft in the factory.
import { ASCENDER_AT as A, LANDER_AT as L } from "../../src/model/change5.ts";
import { cutSquare, spot } from "../../src/model/landerkit.ts";
import { along, chance, type Finish, type Part, shade, type V3 } from "./kit.ts";
import { between, crate, crumple, dish, footpad, jet, lattice, nozzle, oblong, type On, onBoard, patch, slab, strut } from "./landerkit.ts";
import type { Detail } from "./paint.ts";

const [GOLD, KAPTON, SILVER, WHITE, STEEL, GREY, CELL] = ["#c99a2e", "#a8662a", "#b9bbbf", "#e6e6e2", "#b4b7bc", "#8f9297", "#131a2c"];
const flatOn: On = (x, z, up = 0) => [x, up, -z];

/** The sides of an eight-sided box in creased foil. */
function sides(part: Part, finish: Finish, half: number, cut: number, from: number, to: number, colour: string, seed: number, cells: number): void {
  const ring = cutSquare(half, cut);
  ring.forEach(([x, z], i) => {
    const [x1, z1] = ring[(i + 1) % 8];
    const out: V3 = [(x + x1) / 2, 0, -(z + z1) / 2];
    const long = Math.hypot(out[0], out[2]);
    const across = Math.max(2, Math.round(Math.hypot(x1 - x, z1 - z) / cells));
    crumple(part, finish, [[x, from, -z], [x1, from, -z1], [x1, to, -z1], [x, to, -z]], [out[0] / long, 0, out[2] / long], colour, across, Math.round((to - from) / cells), 0.045, seed + i * 7);
  });
}

/** A solar wing on a board: dark cells between pale lines, in panels with silver frames. */
function wing(part: Part, on: On, panels: readonly number[], tall: number): void {
  let u = 0;
  for (const long of panels) {
    const [a, b] = [u + 0.015, u + long - 0.015];
    slab(part, "satin", on, [[a, -tall / 2], [b, -tall / 2], [b, tall / 2], [a, tall / 2]], -0.024, 0, STEEL);
    const [cols, rows] = [Math.round(long / 0.16), Math.round(tall / 0.14)];
    const [w, h] = [(b - a - 0.03) / cols, (tall - 0.03) / rows];
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) patch(part, "solar", on, oblong(a + 0.015 + (i + 0.5) * w, (j + 0.5 - rows / 2) * h, w - 0.008, h - 0.008), shade(CELL, 0.85 + 0.35 * chance(i, j, u)), 0.003);
    for (const v of [-0.3, 0.3]) patch(part, "satin", on, oblong((a + b) / 2, v * tall, 0.035, 0.035), "#d6d8db", 0.006);
    for (const v of [-0.36, 0.36]) if (u > 0) part.beam("satin", on(u - 0.03, v * tall, -0.012), on(u + 0.03, v * tall, -0.012), 0.05, 0.05, [0, 1, 0], GREY);
    u += long;
  }
}

/** A foil-wrapped tank with round ends and a clasp round it. */
function tank(part: Part, x: number, z: number, r: number, from: number, to: number, colour: string): void {
  part.turn("gold-foil", { at: [x, z], segs: 20, profile: [[0.02, from], [r * 0.7, from + r * 0.22], [r, from + r * 0.62], [r, to - r * 0.62], [r * 0.7, to - r * 0.22], [0.02, to]], colour, tone: (az, y) => 0.86 + 0.28 * chance(Math.round(az / 18) % 20, Math.round(y * 9), x) });
  for (const t of [0.24, 0.78]) part.turn("satin", { at: [x, z], segs: 20, profile: [[r + 0.006, from + (to - from) * t - 0.018], [r + 0.006, from + (to - from) * t + 0.018]], colour: STEEL });
}

function lander(part: Part): void {
  const { half, cut, from, to } = L.body;
  sides(part, "gold-foil", half, cut, from, to, GOLD, 3, 0.29);
  const ring = cutSquare(half, cut);
  part.flat("silver-blanket", ring.map(([x, z]) => [x, to, -z] as V3), SILVER, [0, 1, 0]);
  part.flat("gold-foil", ring.map(([x, z]) => [x, from, -z] as V3), shade(GOLD, 0.7), [0, -1, 0]);
  ring.forEach(([x, z], i) => {
    const [x1, z1] = ring[(i + 1) % 8];
    part.beam("satin", [x, to, -z], [x1, to, -z1], 0.035, 0.03, [0, 1, 0], STEEL);
  });
  // what lies on the deck: boxes in brown foil, a white plate and a radar's box
  for (const [x, z, w, d, h, finish, colour] of [[-0.95, -0.55, 0.36, 0.5, 0.16, "silver-blanket", SILVER], [-0.7, 0.98, 0.5, 0.3, 0.12, "kapton", KAPTON], [0.62, 1.0, 0.6, 0.26, 0.05, "white", WHITE], [1.0, 0.3, 0.26, 0.5, 0.14, "kapton", KAPTON], [0.2, -1.05, 0.5, 0.2, 0.12, "silver-blanket", SILVER]] as const) {
    const at = (s: number, t: number, y: number): V3 => [x + (s * w) / 2, y, z + (t * d) / 2];
    crate(part, finish, [at(-1, -1, to), at(1, -1, to), at(1, 1, to), at(-1, 1, to)], [at(-0.94, -0.94, to + h), at(0.94, -0.94, to + h), at(0.94, 0.94, to + h), at(-0.94, 0.94, to + h)], colour);
  }
  // the skirt and the engine
  part.turn("kapton", { segs: 32, profile: [[0.4, 0.73], [0.6, 0.735], [0.64, from]], colour: shade(KAPTON, 0.75) });
  nozzle(part, [0, 0], L.bell.from, L.bell.r, L.bell.from + 0.36, "#3a3b40", 20);
  part.turn("engine-metal", { segs: 28, profile: [[0.4, 0.73], [0.001, 0.74]].reverse() as [number, number][], colour: "#4d4f54" });
  // the legs: a wrapped strut with a bare foot, and two side struts from the body's lower corners
  for (const az of L.legs) {
    const [knee, ankle] = [spot(az, L.knee.out, 0, L.knee.y), spot(az, L.pad.out, 0, L.pad.tall + 0.03)];
    const meet = between(knee, ankle, L.meet);
    const away = spot(az, 1, 0, 0);
    part.disc("satin", along(knee, away, 0.012), away, 0.13, STEEL, { sides: 20 });
    part.pipe("engine-metal", [along(knee, away, -0.03), along(knee, away, 0.06)], 0.07, GREY, 8);
    part.pipe("gold-foil", [along(knee, away, 0.04), meet], 0.062, GOLD, 8);
    part.pipe("satin", [meet, between(knee, ankle, 0.7)], 0.075, "#d2d4d7", 9);
    part.pipe("gold-foil", [between(knee, ankle, 0.7), between(knee, ankle, 0.82)], 0.058, GOLD, 8);
    strut(part, "satin", [between(knee, ankle, 0.82), ankle], 0.042, "#d9dbde", 8);
    for (const side of [1, -1]) {
      const root = spot(az, L.root.out, side * L.root.side, L.root.y);
      const end = along(meet, spot(az, 0, side, 0), 0.07);
      strut(part, "gold-foil", [root, between(root, end, 0.62)], 0.042, GOLD, 7);
      strut(part, "satin", [between(root, end, 0.62), end], 0.03, "#d2d4d7", 8);
      part.ball("engine-metal", root, 0.055, GREY, 6);
    }
    const [x, , z] = spot(az, L.pad.out, 0, 0);
    footpad(part, [x, z], 0, L.pad.r, L.pad.tall, "satin", "#9a9da2", "#bcbfc3", 16);
    part.ball("satin", [x, L.pad.tall + 0.02, z], 0.06, "#c9cbcf", 6);
  }
  // tanks, the drill's tall tube with its head, and the bells at the lower corners
  const [one, two] = L.tanks;
  tank(part, one[0], one[1], 0.2, one[2], one[3], shade(KAPTON, 1.25));
  tank(part, two[0], two[1], 0.22, two[2], two[3], shade(KAPTON, 1.25));
  const { x, z, r, from: low, to: high } = L.drill;
  part.turn("gold-foil", { at: [x, z], segs: 20, profile: [[0.05, low], [r, low + 0.02], [r, high - 0.12], [r * 0.85, high - 0.1], [0.05, high - 0.1]], colour: shade(KAPTON, 1.15), tone: (az, y) => 0.88 + 0.24 * chance(Math.round(az / 18) % 20, Math.round(y * 6)) });
  for (const y of [1.55, 2.1, 2.7, 3.2]) part.turn("satin", { at: [x, z], segs: 20, profile: [[r + 0.008, y - 0.02], [r + 0.008, y + 0.02]], colour: STEEL });
  strut(part, "satin", [[x, low + 0.02, z], [x, low - 0.2, z]], 0.03, STEEL, 8);
  part.beam("satin", [x - 0.12, high - 0.07, z], [x + 0.16, high - 0.07, z], 0.1, 0.06, [0, 0, 1], "#c9cbcf");
  part.ball("satin", [x + 0.12, high - 0.045, z], 0.045, STEEL, 6);
  for (const y of [1.4, 1.9]) part.beam("satin", [x, y, z + 0.12], [x, y, -half + 0.02], 0.2, 0.05, [1, 0, 0], GREY);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const c = half - cut / 2;
    part.beam("satin", [sx * (c - 0.16), from - 0.05, sz * (c + 0.1)], [sx * (c + 0.1), from - 0.05, sz * (c - 0.16)], 0.12, 0.1, [0, 1, 0], "#c98a4a");
    for (const t of [-0.1, 0.04]) jet(part, [sx * (c + t), from - 0.09, sz * (c - t - 0.06)], [0, -1, 0], 0.045, 0.16, GREY);
    // near the top of each corner a pair that points sideways
    const foot: V3 = [sx * (c + 0.03), to - 0.14, sz * (c + 0.03)];
    part.beam("satin", along(foot, [sx, 0, -sz], -0.1), along(foot, [sx, 0, -sz], 0.1), 0.1, 0.1, [0, 1, 0], "#cfa15c");
    if (sz > 0 || sx < 0) for (const way of [[sx, 0, 0], [0, 0, sz]] as V3[]) jet(part, along(foot, way, 0.09), way, 0.045, 0.14, GREY);
  }
  // white and grey boxes on the sides, a landing radar and small cameras
  const front = onBoard([0, 1.43, half], [0, 0, 1]);
  const back = onBoard([0, 1.43, -half], [0, 0, -1]);
  slab(part, "white", front, oblong(-0.36, 0.32, 0.36, 0.22), 0, 0.05, WHITE);
  slab(part, "satin", front, oblong(0.36, 0.3, 0.12, 0.16), 0, 0.12, STEEL);
  slab(part, "satin", front, oblong(0.52, -0.26, 0.34, 0.22), 0, 0.09, "#c9cbcf");
  slab(part, "satin", back, oblong(0.48, -0.3, 0.3, 0.24), 0, 0.16, "#d3d3cf");
  slab(part, "satin", back, oblong(0.2, -0.32, 0.2, 0.18), 0, 0.12, "#d3d3cf");
  for (const s of [1, -1]) {
    const face = onBoard([s * half, 1.43, 0], [s, 0, 0]);
    for (const v of [-0.28, 0.1]) {
      slab(part, "satin", face, oblong(-s * 0.5, v, 0.3, 0.24), 0.01, 0.05, "#c4c6ca");
      for (const du of [-0.09, 0, 0.09]) for (const dv of [-0.06, 0.06]) patch(part, "soot", face, oblong(-s * 0.5 + du, v + dv, 0.07, 0.09), "#3a3c40", 0.052);
    }
    strut(part, "soot", [face(s * 0.62, 0.02, 0), face(s * 0.62, 0.02, 0.1)], 0.045, "#1d1e21", 8);
    strut(part, "satin", [[s * half, L.wing.y, L.wing.z], [s * (L.wing.from + 0.03), L.wing.y, L.wing.z]], 0.045, STEEL, 7);
    const [c, t] = [Math.cos((L.wing.tilt * Math.PI) / 180), Math.sin((L.wing.tilt * Math.PI) / 180)];
    wing(part, (u, v, w = 0) => [s * (L.wing.from + u), L.wing.y + v * t + w * c, L.wing.z - s * v * c + w * s * t], [L.wing.long / 2, L.wing.long / 2], L.wing.wide);
  }
  dish(part, "white", [1.02, 2.26, 1.06], [0.3, 0.4, 1], 0.13, 0.05, WHITE, "#c9c9c6");
  strut(part, "satin", [[1.02, to, 0.98], [1.02, 2.24, 1.02]], 0.022, STEEL, 8);
  part.beam("satin", [0.72, 2.24, 1.08], [0.98, 2.24, 1.08], 0.08, 0.06, [0, 1, 0], STEEL);
  // the arm at work: two long links and the scoop
  const [base, shoulder, elbow, wrist, tip] = L.arm;
  part.pipe("white", [base, shoulder], 0.06, WHITE, 8);
  part.ball("white", shoulder, 0.075, WHITE, 10);
  strut(part, "white", [shoulder, elbow], 0.034, WHITE, 7);
  strut(part, "satin", [between(shoulder, elbow, 0.03), between(shoulder, elbow, 0.09)], 0.042, STEEL, 7);
  part.pipe("white", [along(elbow, [0, 0, 1], -0.07), along(elbow, [0, 0, 1], 0.07)], 0.055, WHITE, 8);
  strut(part, "white", [elbow, wrist], 0.03, WHITE, 7);
  part.pipe("white", [along(wrist, [0, 0, 1], -0.08), along(wrist, [0, 0, 1], 0.08)], 0.07, WHITE, 9);
  strut(part, "satin", [along(wrist, [0, 1, 0], 0.16), between(wrist, tip, 0.45)], 0.038, "#d2d4d7", 7);
  part.pipe("satin", [between(wrist, tip, 0.45), tip], 0.03, STEEL, 7, 0.045);
}

function ascender(part: Part): void {
  const { half, cut, from, to } = A.body;
  sides(part, "kapton", half, cut, from, to, KAPTON, 60, 0.19);
  const ring = cutSquare(half, cut);
  part.flat("white", ring.map(([x, z]) => [x, to, -z] as V3), "#d5dbe0", [0, 1, 0]);
  part.flat("kapton", ring.map(([x, z]) => [x, from, -z] as V3), shade(KAPTON, 0.8), [0, -1, 0]);
  ring.forEach(([x, z], i) => {
    const [x1, z1] = ring[(i + 1) % 8];
    part.beam("satin", [x, to, -z], [x1, to, -z1], 0.03, 0.03, [0, 1, 0], "#d6d8db");
  });
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) part.disc("satin", [(i - 2.5) * 0.2, to + 0.004, (j - 1.5) * 0.3], [0, 1, 0], 0.014, GREY, { sides: 5 });
  // four round tanks half sunk into the floor, the engine and its white legs
  for (const x of [1, -1]) for (const z of [1, -1]) {
    part.ball("satin", [x * A.tank.at, A.tank.y, z * A.tank.at], A.tank.r, "#cdd0d4", 14);
    const c = half - 0.1;
    part.beam("satin", [x * (c - 0.12), from + 0.02, z * (c + 0.03)], [x * (c + 0.03), from + 0.02, z * (c - 0.12)], 0.07, 0.05, [0, 1, 0], STEEL);
    for (const [dx, dz] of [[-0.12, 0.05], [0.05, -0.12]]) jet(part, [x * (c + dx), from, z * (c + dz)], [0, -1, 0], 0.04, 0.15, GREY);
    for (const [y, tilt] of [[0.92, 0], [0.75, -0.3]]) jet(part, [x * (half - cut / 2 + 0.01), y, z * (half - cut / 2 + 0.01)], [x, tilt, z], 0.03, 0.1, GREY);
  }
  nozzle(part, [0, 0], A.bell.from, A.bell.r, A.bell.from + 0.3, "#3a3b40");
  for (const az of [0, 90, 180, 270]) for (const side of [1, -1]) {
    const [foot, top] = [spot(az, 0.72, side * 0.5, 0), spot(az, 0.6, side * 0.06, from)];
    strut(part, "white", [foot, top], 0.024, WHITE, 8);
    part.beam("white", spot(az, 0.72, side * 0.5 - 0.05, 0.02), spot(az, 0.72, side * 0.5 + 0.05, 0.02), 0.09, 0.04, [0, 1, 0], WHITE);
  }
  // the wings: a short panel beside the body and two long ones
  for (const s of [1, -1]) {
    wing(part, (u, v, w = 0) => [s * (A.wing.from + u), A.wing.y + v, A.wing.z + w], [A.wing.panels[2], A.wing.panels[1], A.wing.panels[0]], A.wing.tall);
    const long = A.wing.panels.reduce((sum, p) => sum + p, 0);
    part.flat("white", [[0, -1], [1, -1], [1, 1], [0, 1]].map(([u, v]) => [s * (A.wing.from + 0.02 + u * (long - 0.04)), A.wing.y + (v * A.wing.tall * 0.97) / 2, A.wing.z - 0.026] as V3), "#cfcfca", [0, 0, -1]);
    for (const y of [-0.22, 0.22]) strut(part, "satin", [[s * (half - 0.02), A.wing.y + y, A.wing.z], [s * (A.wing.from + 0.02), A.wing.y + y, A.wing.z]], 0.02, STEEL, 8);
  }
  // three white lattice rods on the front
  for (const [x, y] of A.rods) {
    const [root, tip]: V3[] = [[x, y, half], [x, y, half + A.rod]];
    const waist = between(root, tip, 0.62);
    const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]): [V3, V3] => [[x + a * 0.055, y + b * 0.055, half], [x + a * 0.026, y + b * 0.026, waist[2]]]);
    for (const [a, b] of corners) strut(part, "white", [a, b], 0.009, WHITE, 5);
    corners.forEach((c, i) => {
      lattice(part, "white", c, corners[(i + 1) % 4], 6, 0.006, WHITE, 3);
    });
    strut(part, "white", [waist, between(root, tip, 0.94)], 0.02, WHITE, 8);
    strut(part, "satin", [between(root, tip, 0.94), tip], 0.028, STEEL, 8);
    part.beam("white", along(root, [1, 0, 0], -0.07), along(root, [1, 0, 0], 0.07), 0.14, 0.03, [0, 1, 0], WHITE);
  }
  // on the roof: the port with its can, a dish on a yoke, star trackers and a small dome
  part.turn("satin", { at: [-0.1, -0.1], segs: 18, profile: [[0.16, to], [0.16, to + 0.02], [0.085, to + 0.03], [0.085, 1.24], [0.05, 1.26], [0.05, 1.32], [0.001, 1.325]], colour: "#cfd1d4" });
  part.disc("white", [-0.34, 1.2, 0.12], [0.35, 0.35, 1], 0.1, WHITE, { sides: 20 });
  strut(part, "satin", [[-0.34, to, 0.06], [-0.34, 1.19, 0.09]], 0.018, STEEL, 7);
  for (const [x, z] of [[0.36, 0.36], [0.5, 0.18], [-0.52, -0.3]]) {
    part.pipe("satin", [[x, to, z], [x + 0.03, to + 0.09, z + 0.02]], 0.045, "#d6d8db", 8, 0.055);
    part.disc("soot", [x + 0.03, to + 0.091, z + 0.02], [0.3, 1, 0.2], 0.048, "#17181b", { sides: 12 });
  }
  part.ball("white", [0.22, to + 0.02, -0.42], 0.075, WHITE, 10);
  for (const [x, z] of [[0.56, -0.36], [-0.3, -0.5]]) crate(part, "satin", [[x - 0.07, to, z - 0.05], [x + 0.07, to, z - 0.05], [x + 0.07, to, z + 0.05], [x - 0.07, to, z + 0.05]], [[x - 0.06, to + 0.08, z - 0.04], [x + 0.06, to + 0.08, z - 0.04], [x + 0.06, to + 0.08, z + 0.04], [x - 0.06, to + 0.08, z + 0.04]], "#c4c6ca");
  const face = onBoard([0, 0.7, half], [0, 0, 1]);
  for (const [u, v] of [[-0.32, 0.2], [0.36, 0.22], [0.02, -0.2]]) slab(part, "satin", face, oblong(u, v, 0.07, 0.09), 0, 0.04, STEEL);
  patch(part, "satin", flatOn, oblong(0.1, 0.12, 0.3, 0.22), "#c6ccd2", to + 0.006);
}

const HOW = "The span of the legs and the body's height above the ground are the ones eoPortal gives for Chang'e 3, the same lander in structure, 4.76 m and 0.83 m. All the rest is measured against them on photographs of two full-size models in museums, and the foils are judged from photographs of the craft in the factory. No name, mark or flag is drawn.";
export const CHANGE_5: readonly Detail[] = [
  { file: "change-5-lander", title: "Chang'e 5's lander", changes: HOW, make: lander },
  { file: "change-5-ascender", title: "Chang'e 5's ascender", changes: HOW, make: ascender },
];
