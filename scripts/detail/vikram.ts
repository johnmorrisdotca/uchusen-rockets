// Vikram for the painted look. The sizes are the sourced ones in src/data and the places are those of src/model/vikram.ts, measured on ISRO's drawings; the cells, the foils and the colours are judged from ISRO's photographs of the real craft.
import { cutSquare, spot } from "../../src/model/landerkit.ts";
import { onSide, VIKRAM_AT as A } from "../../src/model/vikram.ts";
import { round } from "./craft.ts";
import { along, chance, type Part, shade, type V3 } from "./kit.ts";
import { between, crate, crumple, dish, jet, nozzle, oblong, type On, onBoard, patch, slab, strut } from "./landerkit.ts";
import type { Detail } from "./paint.ts";

const [GOLD, WHITE, STEEL, BOARD, CELL, COPPER, BELL] = ["#cfa638", "#e3e2dd", "#b4b7bc", "#4a2d22", "#0d0e13", "#8a5a34", "#4a4b4f"];

/** Where a thing lies on a leaning side: metres along it, a share of the way up it and metres proud. */
const side = (az: number): On => (u, v, w = 0) => onSide(az, u, v, w);

/** A solar panel: a brown board with rows of black cells and bare places where fittings come through. */
function panel(part: Part, az: number, outline: readonly (readonly [number, number])[], rows: number, cols: number, bare: readonly (readonly [number, number])[]): void {
  const on = side(az);
  slab(part, "soot", on, outline, 0.03, 0.055, BOARD);
  const us = outline.map((p) => p[0]);
  const vs = outline.map((p) => p[1]);
  const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
  const [w, h] = [(u1 - u0) / cols, (v1 - v0) / rows];
  // inside a convex or stepped outline: a point is in when a ray from it crosses the edge an odd number of times
  const inside = (u: number, v: number) => outline.reduce((odd, [a, b], i) => {
    const [c, d] = outline[(i + 1) % outline.length];
    return b > v !== d > v && u < ((c - a) * (v - b)) / (d - b) + a ? !odd : odd;
  }, false);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const [u, v] = [u0 + (i + 0.5) * w, v0 + (j + 0.5) * h];
    const fits = [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([a, b]) => inside(u + a * w * 0.46, v + b * h * 0.46));
    if (!fits || bare.some(([x, y]) => Math.abs(x - u) < w * 0.8 && Math.abs(y - v) < h * 0.8)) continue;
    patch(part, "solar", on, oblong(u, v, w * 0.9, h * 0.74), shade(CELL, 0.9 + 0.5 * chance(i, j, az)), 0.057);
  }
  for (const [u, v] of bare) patch(part, "satin", on, oblong(u, v, w * 0.8, h * 0.8), STEEL, 0.06);
}

function vikram(part: Part): void {
  const { low, deck, dome, ramp } = A;
  const [floor, roof] = [cutSquare(low.half, low.cut), cutSquare(deck.half, deck.cut)];
  const at = (ring: readonly [number, number][], i: number, y: number): V3 => [ring[i % 8][0], y, -ring[i % 8][1]];
  // the body: creased gold foil on its corners and on the sides behind the panels
  for (let i = 0; i < 8; i++) {
    const [a, b, c, d] = [at(floor, i, low.y), at(floor, i + 1, low.y), at(roof, i + 1, deck.y), at(roof, i, deck.y)];
    const out: V3 = [(a[0] + b[0]) / 2, 0.15, (a[2] + b[2]) / 2];
    const long = Math.hypot(...out);
    const wide = i % 2 === 0;
    const front = a[2] > 0.9 && b[2] > 0.9;
    crumple(part, "gold-foil", [a, b, c, d], [out[0] / long, out[1] / long, out[2] / long], front ? shade(GOLD, 0.96) : GOLD, wide ? 2 : 5, 6, 0.05, 11 + i);
  }
  part.flat("silver-blanket", roof.map(([x, z]) => [x, deck.y, -z] as V3), "#c9c7bf", [0, 1, 0]);
  part.flat("white", floor.map(([x, z]) => [x, low.y, -z] as V3), "#cfcec9", [0, -1, 0]);
  for (let i = 0; i < 8; i++) strut(part, "gold-foil", [at(roof, i, deck.y), at(roof, i + 1, deck.y)], 0.026, GOLD, 6);
  // the skirt that stood on the propulsion module, and the engines round it
  part.turn("white", { segs: 32, profile: [[0.42, A.skirt.from], [A.skirt.r, A.skirt.from], [A.skirt.r, A.skirt.from + 0.05], [A.skirt.r - 0.03, A.skirt.from + 0.07], [A.skirt.r + 0.03, low.y]], colour: "#d9d8d3" });
  part.turn("foam", { segs: 32, profile: [[0.001, A.skirt.from + 0.04], [0.42, A.skirt.from]], colour: "#8f4a24" });
  for (const az of round(4)) {
    const [x, , z] = spot(az, A.engines.out, 0, 0);
    nozzle(part, [x, z], A.engines.from, A.engines.r, A.engines.from + 0.4, BELL, 14);
    strut(part, "engine-metal", [[x, 0.75, z], [x, low.y, z]], 0.045, BELL, 7);
  }
  // the legs: a strut in gold foil on a thin dark rod, two white struts and a round crushable foot
  for (const az of A.legs) {
    const [hip, foot] = [spot(az, A.hip.out, 0, A.hip.y), spot(az, A.foot.out, 0, A.foot.tall)];
    const meet = between(hip, foot, A.meet);
    strut(part, "gold-foil", [hip, between(hip, foot, 0.7)], 0.043, GOLD, 7);
    part.pipe("satin", [between(hip, foot, 0.62), between(hip, foot, 0.67)], 0.054, "#c9cbcf", 8);
    strut(part, "soot", [between(hip, foot, 0.7), foot], 0.022, "#2a2522", 8);
    part.ball("satin", foot, 0.035, STEEL, 8);
    for (const s of [1, -1]) {
      const root = spot(az, A.root.out, s * A.root.side, A.root.y);
      const end = along(meet, spot(az, 0, s, 0), 0.05);
      strut(part, "white", [root, between(root, end, 0.78)], 0.03, WHITE, 8);
      strut(part, "satin", [between(root, end, 0.78), end], 0.02, STEEL, 7);
    }
    const [x, , z] = foot;
    part.turn("foam", { at: [x, z], segs: 16, profile: [[0.001, 0], [A.foot.r, 0], [A.foot.r, A.foot.tall]], colour: COPPER, tone: (a) => 0.8 + 0.4 * chance(Math.round(a / 22.5) % 16, az) });
    part.turn("foam", { at: [x, z], segs: 16, profile: [[A.foot.r, A.foot.tall], [0.001, A.foot.tall]], colour: shade(COPPER, 1.3) });
    // a gold box and two small jets where the leg leaves the body
    const joint = spot(az, 1.05, 0, 1.06);
    crate(part, "gold-foil", [spot(az, 0.98, -0.1, 0.96), spot(az, 1.16, -0.09, 0.96), spot(az, 1.16, 0.09, 0.96), spot(az, 0.98, 0.1, 0.96)], [spot(az, 0.96, -0.08, 1.14), spot(az, 1.1, -0.07, 1.14), spot(az, 1.1, 0.07, 1.14), spot(az, 0.96, 0.08, 1.14)], shade(GOLD, 0.95));
    for (const s of [0.16, -0.16]) jet(part, [joint[0], 0.92, joint[2]].map((v, k) => v + spot(az, -0.1, s, 0)[k]) as unknown as V3, [0, -1, 0], 0.03, 0.1, "#8d9095");
  }
  // the three sides with cells: two plain ones and, at the back, one cut round its instruments
  for (const az of [90, 270]) panel(part, az, [[-0.86, -0.04], [0.86, -0.04], [0.72, 0.95], [-0.72, 0.95]], 9, 13, [[-0.55, 0.8], [0.5, 0.82], [-0.2, 0.62], [0.3, 0.45], [-0.5, 0.3], [0.62, 0.22]]);
  panel(part, 180, [[-0.86, 0.12], [-0.42, 0.12], [-0.42, -0.06], [0.1, -0.06], [0.1, 0.94], [-0.42, 0.94], [-0.42, 0.84], [-0.72, 0.84]], 10, 8, [[-0.2, 0.7], [-0.62, 0.35]]);
  panel(part, 180, [[0.16, 0.2], [0.52, 0.2], [0.52, -0.02], [0.88, -0.02], [0.8, 0.34], [0.7, 0.68], [0.16, 0.68]], 7, 6, [[0.6, 0.14]]);
  const back = side(180);
  strut(part, "gold-foil", [back(0.13, 0.02, 0.06), back(0.13, 0.96, 0.05)], 0.018, GOLD, 6);
  slab(part, "gold-foil", back, oblong(0.34, 0.08, 0.32, 0.2), 0.02, 0.2, GOLD);
  slab(part, "soot", back, oblong(-0.18, 0.62, 0.1, 0.1), 0.05, 0.13, "#232327");
  slab(part, "gold-foil", back, oblong(-0.18, 0.7, 0.11, 0.05), 0.05, 0.15, GOLD);
  slab(part, "gold-foil", back, oblong(-0.7, 0.2, 0.16, 0.1), 0.05, 0.16, GOLD);
  patch(part, "crystal", back, oblong(-0.18, 0.61, 0.05, 0.045), "#0c1018", 0.132);
  // two laser instruments in gold boxes on one corner, turned down and out
  const [ex, ey, ez] = A.eye;
  const eye = onBoard([ex * 1.16, ey, ez * 1.16], [-1, -0.45, -1]);
  slab(part, "gold-foil", eye, [[-0.17, -0.12], [-0.1, -0.17], [0.17, -0.17], [0.17, 0.12], [0.1, 0.17], [-0.17, 0.17]], -0.28, 0, GOLD);
  for (const [u, v] of [[-0.05, 0.06], [0.08, -0.04], [-0.06, -0.08]]) part.disc("soot", eye(u, v, 0.002), [-1, -0.45, -1], 0.032, "#141518", { sides: 12 });
  const low2 = onBoard([-0.93, 1.16, -0.93], [-1, -0.3, -1]);
  slab(part, "gold-foil", low2, oblong(0, 0, 0.2, 0.24), -0.12, 0, shade(GOLD, 0.95));
  patch(part, "soot", low2, oblong(0, 0.02, 0.09, 0.12), "#1a1b1e", 0.002);
  // the front: the way out, dark gold inside, between two rails, and the ramp in its two halves
  const front = side(0);
  slab(part, "gold-foil", front, oblong(0, 0.5, 0.78, 0.86), 0.02, 0.042, "#6b4a1e");
  patch(part, "foam", front, oblong(0, 0.36, 0.7, 0.54), "#4a3018", 0.045);
  for (const u of [-0.44, 0.44]) part.beam("satin", front(u, 0.02, 0.05), front(u, 0.99, 0.05), 0.07, 0.08, [1, 0, 0], "#c4c6ca");
  for (const [k, v] of [0.18, 0.36, 0.54, 0.74].entries()) {
    strut(part, "satin", [front(-0.6, v, 0), front(-0.6, v, 0.1)], 0.045, "#c9cbcf", 8);
    part.disc("soot", front(-0.6, v, 0.102), [0, 0.1, 1], 0.036, k % 2 ? "#141518" : "#2a2b31", { sides: 12 });
  }
  slab(part, "gold-foil", front, oblong(0.62, 0.55, 0.16, 0.16), 0.01, 0.1, GOLD);
  slab(part, "white", front, oblong(0.6, 0.24, 0.18, 0.12), 0.01, 0.06, WHITE);
  const half: V3[] = [[0, ramp.top, low.half + 0.03], [0, ramp.knee[0], ramp.knee[1]], [0, 0.02, ramp.end]];
  for (const [a, b, tone] of [[half[0], half[1], 0.92], [half[1], half[2], 1]] as const) {
    const [a1, b1] = [between(a, b, 0.02), between(a, b, 0.98)];
    part.beam("satin", a1, b1, ramp.wide, 0.022, [1, 0, 0], shade("#c2c4c6", tone));
    for (const x of [-1, 1]) part.beam("satin", along(a1, [x, 0.02, 0], ramp.wide / 2), along(b1, [x, 0.02, 0], ramp.wide / 2), 0.02, 0.06, [1, 0, 0], "#d6d8da");
    for (const t of [0.2, 0.4, 0.6, 0.8]) part.beam("satin", along(between(a, b, t), [-0.4, 0.013, 0.008], 1), along(between(a, b, t), [0.4, 0.013, 0.008], 1), 0.03, 0.02, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], "#a5a8ac");
  }
  strut(part, "satin", [[-0.44, ramp.knee[0], ramp.knee[1]], [0.44, ramp.knee[0], ramp.knee[1]]], 0.022, "#8f9297", 8);
  // the deck: the dome over a tank, brown wheels in their housings, a dish and the antenna's table on its rods
  part.turn("gold-foil", { segs: 24, profile: [[dome.r + 0.03, deck.y], [dome.r + 0.03, deck.y + 0.03], [dome.r, deck.y + 0.04], [dome.r, deck.y + dome.wall], ...Array.from({ length: 6 }, (_, i): [number, number] => [Math.max(0.05, dome.r * Math.cos(((i + 1) * Math.PI) / 12)), deck.y + dome.wall + dome.r * Math.sin(((i + 1) * Math.PI) / 12)])], colour: GOLD, tone: (az, y) => 0.8 + 0.4 * chance(Math.round(az / 15) % 24, Math.round(y * 16)) });
  part.turn("satin", { segs: 14, profile: [[0.055, deck.y + dome.wall + dome.r - 0.01], [0.055, deck.y + dome.wall + dome.r + 0.012], [0.001, deck.y + dome.wall + dome.r + 0.014]], colour: STEEL });
  for (const [x, z] of [[-0.42, -0.4], [0.36, -0.5], [0.48, 0.4], [-0.56, 0.2]]) {
    const facing: V3 = [x, 0.7, z];
    const c: V3 = [x, deck.y + 0.1, z];
    part.pipe("foam", [along(c, facing, -0.05), along(c, facing, 0.05)], 0.105, "#9a5a2c", 12);
    part.beam("satin", [x, deck.y, z], [x, deck.y + 0.07, z], 0.12, 0.08, [1, 0, 0], STEEL);
  }
  crate(part, "gold-foil", [[-0.34, deck.y, -0.72], [-0.1, deck.y, -0.72], [-0.1, deck.y, -0.5], [-0.34, deck.y, -0.5]], [[-0.32, deck.y + 0.18, -0.7], [-0.12, deck.y + 0.18, -0.7], [-0.12, deck.y + 0.18, -0.52], [-0.32, deck.y + 0.18, -0.52]], GOLD);
  crate(part, "white", [[0.02, deck.y, -0.74], [0.24, deck.y, -0.74], [0.24, deck.y, -0.6], [0.02, deck.y, -0.6]], [[0.04, deck.y + 0.24, -0.72], [0.22, deck.y + 0.24, -0.72], [0.22, deck.y + 0.24, -0.62], [0.04, deck.y + 0.24, -0.62]], WHITE);
  dish(part, "white", [-0.62, deck.y + 0.26, -0.2], [-0.6, 0.6, -0.4], 0.1, 0.04, WHITE, "#c9c9c4");
  strut(part, "satin", [[-0.58, deck.y, -0.18], [-0.6, deck.y + 0.24, -0.19]], 0.018, STEEL, 7);
  const { x: mx, z: mz, y: my } = A.mast;
  for (const [dx, dz] of [[-0.3, 0.1], [0.24, 0.16], [0.06, -0.12]]) strut(part, "satin", [[mx + dx, deck.y, mz + dz], [mx + dx * 0.3, my - 0.14, mz + dz * 0.3]], 0.016, "#d0d2d5", 7);
  slab(part, "satin", onBoard([mx, my - 0.14, mz], [0, 1, 0]), [[-0.17, -0.06], [0.17, -0.06], [0.2, 0], [0.17, 0.06], [-0.17, 0.06], [-0.2, 0]], 0, 0.02, "#c9cbcf");
  for (const [dx, tall, r] of [[-0.12, 0.1, 0.022], [0, 0.14, 0.018], [0.12, 0.09, 0.022]]) part.pipe("satin", [[mx + dx, my - 0.13, mz], [mx + dx, my - 0.14 + tall, mz]], r, "#e2e3e5", 7);
  // the arm of the camera that watched the drift, the plasma probe on its boom and the probe for the soil
  part.beam("satin", [0.3, 1.86, -0.86], [0.42, 1.9, -1.28], 0.07, 0.1, [1, 0, 0], STEEL);
  part.beam("gold-foil", [0.42, 1.88, -1.24], [0.44, 1.89, -1.36], 0.12, 0.12, [1, 0, 0], GOLD);
  strut(part, "satin", [[0.86, 1.62, 0.6], [1.02, 1.6, 0.86], [1.06, 1.6, 0.94]], 0.012, STEEL, 6);
  part.ball("white", [1.07, 1.6, 0.96], 0.035, WHITE, 8);
  for (const [x, y, z, way] of [[0.86, 2.0, 0.7, [1, 0.3, 0.4]], [0.86, 1.86, 0.78, [1, -0.2, 0.6]], [-0.86, 2.0, 0.7, [-1, 0.3, 0.4]], [-0.86, 1.86, 0.78, [-1, -0.2, 0.6]]] as const) jet(part, [x, y, z], way, 0.028, 0.1, "#8d9095");
}

export const VIKRAM: readonly Detail[] = [
  { file: "vikram-craft", title: "Vikram, Chandrayaan-3's lander", changes: "The body's width and height in ISRO's brochure, 2 m and 1.166 m; the lean of its sides, the dome, the legs, the engines, the instruments and the ramp measured on ISRO's drawings against them; the cells, the foils and the colours judged from ISRO's photographs of the craft before its launch. No name, flag or mark is drawn.", make: vikram },
];
