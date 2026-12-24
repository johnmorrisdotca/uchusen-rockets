// SLIM for the painted look. The sizes are the sourced ones in src/data and the places are those of src/model/slim.ts; the cells, the foils and the fittings are judged from photographs of the real craft in JAXA's press kit.
import { SLIM_WIDE } from "../../src/data/slim.ts";
import { SLIM_AT as A, wave } from "../../src/model/slim.ts";
import { blanket } from "./craft.ts";
import { along, chance, type Finish, type Part, shade, type V3 } from "./kit.ts";
import { between, crate, crumple, jet, oblong, onBoard, patch, slab, strut } from "./landerkit.ts";
import type { Detail } from "./paint.ts";

const [GOLD, SILVER, STEEL, WHITE, TAN, CELL, BELL] = ["#c79a30", "#bfc1c5", "#b4b7bc", "#e4e6e6", "#b98f63", "#0e1018", "#4b5057"];
const EAST: V3 = [1, 0, 0];

/** A body with upright sides over a plan, in creased foil. */
function walls(part: Part, finish: Finish, plan: readonly (readonly [number, number])[], from: number, to: number, colour: string, seed: number, cell: number): void {
  plan.forEach(([x, z], i) => {
    const [x1, z1] = plan[(i + 1) % plan.length];
    const long = Math.hypot(x1 - x, z1 - z);
    const out: V3 = [-(z1 - z) / long, 0, (x1 - x) / long];
    const facing: V3 = out[0] * (x + x1) + out[2] * (z + z1) < 0 ? [-out[0], 0, -out[2]] : out;
    crumple(part, finish, [[x, from, z], [x1, from, z1], [x1, to, z1], [x, to, z]], facing, colour, Math.max(1, Math.round(long / cell)), Math.max(1, Math.round((to - from) / cell)), 0.045, seed + i * 5);
  });
}
const level = (plan: readonly (readonly [number, number])[], y: number) => plan.map(([x, z]) => [x, y, z] as V3);

/** One solar sheet between two columns and two rows: a tan frame round a dark block of cells. */
function sheet(part: Part, x0: number, x1: number, y0: number, y1: number, seed: number): void {
  const [z0, z1] = [wave(x0), wave(x1)];
  const long = Math.hypot(x1 - x0, z1 - z0);
  const on = onBoard([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [-(z1 - z0) / long, 0, (x1 - x0) / long]);
  const tall = y1 - y0;
  slab(part, "foam", on, oblong(0, 0, long, tall), -0.012, 0, shade(TAN, 0.94 + 0.1 * chance(seed)));
  const [cols, rows] = [6, 2];
  const [w, h] = [(long - 0.045) / cols, (tall - 0.045) / rows];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) patch(part, "solar", on, oblong((i + 0.5 - cols / 2) * w, (j + 0.5 - rows / 2) * h, w - 0.006, h - 0.008), shade(CELL, 0.85 + 0.4 * chance(i, j, seed)), 0.003);
}

function slim(part: Part): void {
  // the two engines lean apart; the plate they stand on is silver, the body over it gold
  for (const side of [1, -1]) {
    const { x, y, r, top, lean } = A.bell;
    const [low, high]: V3[] = [[side * (x + lean), y + 0.004, 0], [side * x * 0.86, top, 0]];
    for (const [a, b, r0, r1] of [[0, 0.22, r, r * 0.86], [0.22, 0.45, r * 0.86, r * 0.62], [0.45, 0.66, r * 0.62, r * 0.33], [0.66, 0.74, r * 0.33, r * 0.3], [0.74, 1, 0.075, 0.08]] as const) strut(part, "bell", [between(low, high, a), between(low, high, b)], r0, b === 1 ? "#8f9297" : BELL, 18, r1);
    part.disc("soot", along(low, [0, 1, 0], -0.002), [side * 0.1, -1, 0], r * 0.93, "#15161a", { sides: 18 });
  }
  part.flat("silver-blanket", level(A.hat.plan, A.hat.from), SILVER, [0, -1, 0]);
  crumple(part, "silver-blanket", [[-0.5, A.hat.from - 0.004, -0.4], [0.5, A.hat.from - 0.004, -0.4], [0.5, A.hat.from - 0.004, 0.42], [-0.5, A.hat.from - 0.004, 0.42]], [0, -1, 0], SILVER, 6, 4, 0.03, 5);
  walls(part, "gold-foil", A.hat.plan, A.hat.from, A.hat.to, GOLD, 21, 0.17);
  for (const sx of [1, -1]) for (const [cx, cz] of [[0.56, 0.26], [0.5, -0.36]]) {
    part.beam("satin", [sx * (cx - 0.12), 0.485, cz], [sx * (cx + 0.12), 0.485, cz], 0.09, 0.03, [0, 0, 1], STEEL);
    for (const d of [-0.09, 0, 0.09]) jet(part, [sx * (cx + d), 0.48, cz + Math.abs(d) * 0.4], [sx * d * 1.6, -1, cz * 0.25], 0.024, 0.085, "#c4bfae", "satin");
  }
  // the two radar plates at the front, on their gold boxes, and the small pair of cells between them
  for (const [x, y, z] of A.radars) {
    const facing: V3 = [x * 0.55, -0.35, 1];
    const on = onBoard([x, y, z], facing);
    slab(part, "gold-foil", on, [[-0.16, -0.11], [-0.1, -0.17], [0.1, -0.17], [0.16, -0.11], [0.16, 0.11], [0.1, 0.17], [-0.1, 0.17], [-0.16, 0.11]], -0.14, -0.006, GOLD);
    slab(part, "silver-blanket", on, [[-0.15, -0.1], [-0.095, -0.16], [0.095, -0.16], [0.15, -0.1], [0.15, 0.1], [0.095, 0.16], [-0.095, 0.16], [-0.15, 0.1]], -0.006, 0.006, "#aeb0b4");
  }
  const small = onBoard(A.small.at, [0, -0.1, 1]);
  slab(part, "foam", small, oblong(0, 0, A.small.wide, A.small.tall), -0.012, 0, TAN);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) patch(part, "solar", small, oblong(s * 0.158 + (i - 2.5) * 0.047, (j - 0.5) * 0.127, 0.041, 0.119), shade(CELL, 0.85 + 0.4 * chance(i, j, s)), 0.003);
  for (const x of [-0.2, 0.24]) part.beam("satin", [x, 0.9, 0.55], [x, 0.9, 0.7], 0.03, 0.03, [1, 0, 0], STEEL);
  // the shelf, its boxes and the cones of the two cameras
  part.flat("gold-foil", level(A.shelf.plan, A.shelf.y + 0.03), shade(GOLD, 0.96), [0, 1, 0]);
  part.flat("gold-foil", level(A.shelf.plan, A.shelf.y - 0.03), shade(GOLD, 0.85), [0, -1, 0]);
  walls(part, "gold-foil", A.shelf.plan, A.shelf.y - 0.035, A.shelf.y + 0.035, GOLD, 60, 0.3);
  const block = (x: number, y: number, z: number, w: number, h: number, d: number, finish: Finish, colour: string) => {
    const at = (a: number, b: number, up: number): V3 => [x + (a * w) / 2, up, z + (b * d) / 2];
    crate(part, finish, [at(-1, -1, y), at(1, -1, y), at(1, 1, y), at(-1, 1, y)], [at(-0.94, -0.94, y + h), at(0.94, -0.94, y + h), at(0.94, 0.94, y + h), at(-0.94, 0.94, y + h)], colour);
  };
  block(-1.02, 0.8, 0.02, 0.26, 0.22, 0.42, "gold-foil", GOLD);
  block(1.03, 0.9, 0.05, 0.24, 0.22, 0.4, "gold-foil", GOLD);
  block(-0.95, 0.68, -0.32, 0.3, 0.24, 0.28, "gold-foil", shade(GOLD, 0.96));
  block(-1.14, 0.66, -0.34, 0.1, 0.24, 0.24, "white", WHITE);
  slab(part, "foam", onBoard([-1.192, 0.78, -0.34], [-1, 0, 0]), oblong(0, 0, 0.23, 0.23), -0.02, 0.012, "#a5342c");
  for (const [x, y, z, way] of A.cones) {
    part.pipe("satin", [[x - way * 0.03, y, z], [x, y, z]], 0.06, "#8d9095", 11);
    part.pipe("satin", [[x, y, z], [way * (SLIM_WIDE / 2 - 0.03), y, z]], 0.055, "#a4a7ac", 11, 0.012);
    part.ball("satin", [way * (SLIM_WIDE / 2 - 0.016), y, z], 0.015, "#c9cbcf", 8);
  }
  // the tank in its blanket, the ring that held it to the rocket and the dome
  blanket(part, "gold-foil", [[A.tank.r, A.tank.from], [A.tank.r, A.tank.ringAt - 0.05]], () => GOLD, 22, 0.2, 0.26, 7);
  part.turn("satin", { segs: 32, profile: [[A.tank.r, A.tank.ringAt - 0.06], [A.tank.ring - 0.01, A.tank.ringAt - 0.04], [A.tank.ring - 0.01, A.tank.ringAt + 0.05], [A.tank.ring + 0.012, A.tank.ringAt + 0.055], [A.tank.ring + 0.012, A.tank.ringAt + 0.075], [A.tank.ring - 0.02, A.tank.ringAt + 0.075], [A.tank.ring - 0.025, A.tank.ringAt + 0.02], [0.43, A.tank.ringAt + 0.02]], colour: "#c9ccd0" });
  const dome = 0.44;
  part.turn("gold-foil", { segs: 24, profile: Array.from({ length: 6 }, (_, i): [number, number] => {
    const a = ((22 + i * 13.6) * Math.PI) / 180;
    return [Math.max(0.001, dome * Math.cos(a)), 2.4 - (dome - dome * Math.sin(a)) * 0.98];
  }), colour: GOLD, tone: (az, y) => 0.84 + 0.32 * chance(Math.round(az / 15) % 24, Math.round(y * 10)) });
  // the two wing boxes beside the tank: silver outside on one side, gold on the other, gold behind and on top
  for (const side of [1, -1]) {
    const { x, back, front, from, to } = A.side;
    const [inner, outer] = [side * 0.42, side * x];
    crumple(part, side < 0 ? "silver-blanket" : "gold-foil", [[outer, from, back], [outer, from, front], [outer, to, front], [outer, to, back]], [side, 0, 0], side < 0 ? "#c9cbce" : GOLD, 5, 6, 0.05, 80 + side);
    crumple(part, "gold-foil", [[inner, from, back], [outer, from, back], [outer, to, back], [inner, to, back]], [0, 0, -1], GOLD, 3, 6, 0.05, 90 + side);
    part.flat("gold-foil", [[inner, to, back], [outer, to, back], [outer, to, front], [inner, to, front]], shade(GOLD, 1.02), [0, 1, 0]);
    part.flat("gold-foil", [[inner, from, back], [outer, from, back], [outer, from, front], [inner, from, front]], shade(GOLD, 0.8), [0, -1, 0]);
    // a three-cornered plate that carries the upper foot
    const [high, low] = [A.feet[side > 0 ? 0 : 1], A.feet[side > 0 ? 2 : 3]];
    for (const [y, way] of [[to - 0.02, 1], [to - 0.06, -1]] as const) part.flat("gold-foil", [[side * 0.4, y, back], [outer, y, back], [high[0] + side * 0.05, y - 0.06, high[2] + 0.06], [high[0] - side * 0.05, y - 0.06, high[2] + 0.06]], shade(GOLD, way > 0 ? 1.03 : 0.84), [0, way, 0]);
    // the legs: rods wrapped in foil from foot to foot and to the middle of the shelf
    const rods: [V3, V3, number][] = [[high, low, 0.026], [high, [side * 0.04, 1.02, -0.64], 0.026], [low, [side * 0.92, 0.95, -0.6], 0.034], [high, [side * 0.5, 2.04, back], 0.03]];
    for (const [a, b, r] of rods) strut(part, "gold-foil", [a, between(a, b, 0.3), between(a, b, 0.68), b], r, GOLD, 7);
  }
  // the feet: round caps of crushable aluminium under gold foil, and the main one on its own box
  for (const foot of A.feet) {
    part.ball("gold-foil", foot, A.foot, shade(GOLD, 1.05), 10, { tone: (az, y) => 0.82 + 0.36 * chance(Math.round(az / 26), Math.round(y * 30), foot[0]) });
    part.pipe("satin", [along(foot, [0, 0, 1], 0.02), along(foot, [0, 0, 1], 0.07)], A.foot * 0.98, STEEL, 11);
  }
  crate(part, "gold-foil", [[-0.16, 0.46, -0.6], [0.16, 0.46, -0.6], [0.08, 0.36, -0.86], [-0.08, 0.36, -0.86]], [[-0.17, 0.92, -0.58], [0.17, 0.92, -0.58], [0.09, 0.52, -0.86], [-0.09, 0.52, -0.86]], GOLD);
  // the sheets of cells: four columns above, six below, over a white plate at one corner
  const xs = [-0.98, -0.63, -0.28, 0.07, 0.42, 0.76, 1.1];
  const { from, middle, to } = A.cells;
  xs.slice(0, -1).forEach((x, i) => {
    for (const k of [0, 1]) sheet(part, x, xs[i + 1], from + ((middle - from) * k) / 2, from + ((middle - from) * (k + 1)) / 2, i * 4 + k);
    if (i < 4) for (const k of [0, 1]) sheet(part, x, xs[i + 1], middle + ((to - middle) * k) / 2, middle + ((to - middle) * (k + 1)) / 2, i * 4 + 2 + k);
  });
  const plate = onBoard([0.76, (middle + to) / 2, 0.525], [0, 0, 1]);
  slab(part, "white", plate, oblong(0, 0, 0.66, to - middle - 0.02), -0.012, 0, "#dfe5e6");
  for (const [u, v, w, h] of [[0, 0.25, 0.68, 0.02], [0, -0.245, 0.68, 0.02], [0.33, 0, 0.02, 0.5], [-0.33, 0, 0.02, 0.5]]) slab(part, "gold-foil", plate, oblong(u, v, w, h), -0.014, 0.004, GOLD);
  // antennas like pointed caps at three corners, a small mirror and two boxes behind
  for (const [x, y, z, way] of [[-0.9, 2.08, 0.42, [-0.5, 1, 0.4]], [0.86, 2.08, -0.2, [0.3, 1, -0.2]]] as [number, number, number, V3][]) {
    part.beam("gold-foil", [x, y - 0.02, z], along([x, y, z], way, 0.04), 0.1, 0.1, EAST, GOLD);
    part.pipe("satin", [along([x, y, z], way, 0.04), along([x, y, z], way, 0.17)], 0.05, "#a4a7ac", 9, 0.014);
  }
  slab(part, "satin", onBoard([-0.6, 1.3, A.side.back - 0.03], [0, 0, -1]), oblong(0, 0, 0.2, 0.32), -0.02, 0.03, "#b9bcc1");
  slab(part, "soot", onBoard([-A.side.x - 0.02, 1.62, 0.16], [-1, 0, 0]), oblong(0, 0, 0.16, 0.26), -0.02, 0.05, "#26272b");
  block(0.62, 0.99, -0.52, 0.5, 0.1, 0.2, "gold-foil", shade(GOLD, 1.02));
}

export const SLIM: readonly Detail[] = [
  { file: "slim-craft", title: "SLIM, as it flew", changes: "JAXA's height, width and depth, 2.4 m, 2.7 m and 1.7 m; the body, the tank, the cells, the legs and the feet measured on the drawings in JAXA's press kit against them; the foils and the fittings judged from its photographs of the real craft. No name, flag or mark is drawn.", make: slim },
];
