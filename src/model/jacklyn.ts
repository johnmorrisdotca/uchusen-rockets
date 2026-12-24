// Jacklyn, New Glenn's landing barge, whose papers call her Landing Platform Vessel 1. The hull's three sizes are sourced. The rest is measured from one photograph from the air against that hull, so her stern, which it does not show, is plain.
// No name, feather or logo is drawn. The middle of the landing ring is the part's axis, and +x is the bow.
import { beam, door, railing } from "./droneship.ts";
import { cyl, pipe, revolve, slab, span } from "./fleet/solids.ts";
import type { MaterialName } from "./materials.ts";
import { type Piece, strut, type Vec3 } from "./pieces.ts";

export const JACKLYN = { length: 115.9, width: 45.72, depth: 6.706 };
const D = JACKLYN.depth;
const L = JACKLYN.length / 2;
const W = JACKLYN.width / 2;
const SIDES = [1, -1] as const;

type Point = readonly [number, number];

/** The deck's outline, its bow a shallow curve; `by` draws it in all round. */
const plan = (by: number): Point[] => {
  const half: Point[] = [[-L + by, W - by], [53.2, W - by], [54.8, 20.6 - by], [56.4 - by, 16.9], [57.5 - by, 9], [L - by, 0]];
  return [...half, ...half.slice(0, -1).reverse().map(([x, z]): Point => [x, -z])];
};

/** A white block with a blue band round its top, and rails on its roof. */
function house(x0: number, x1: number, z0: number, z1: number, roof: number, band: number, rails = true): Piece[] {
  const out: Piece[] = [
    span("house-white", x0, x1, D, roof - band, z0, z1, true),
    span("blue", x0 - 0.04, x1 + 0.04, roof - band, roof, z0 - 0.04, z1 + 0.04, true),
    span("house-white", x0 + 0.12, x1 - 0.12, roof - 0.1, roof + 0.06, z0 + 0.12, z1 - 0.12),
  ];
  if (rails) for (const [a, b] of [[[x0, z0], [x1, z0]], [[x0, z1], [x1, z1]], [[x0, z0], [x0, z1]], [[x1, z0], [x1, z1]]] as const) out.push(...railing([a[0], roof, a[1]], [b[0], roof, b[1]], 1.1, 2.4));
  return out;
}

/** A red fire hose on its tower: they stand at the four corners of the landing deck. */
const hose = (x: number, z: number, top: number, way: 1 | -1): Piece[] => [cyl("red", [x, z], 0.22, top, top + 0.6, 10), pipe("red", [x - way * 0.5, top + 0.7, z], [x + way * 0.9, top + 1.05, z], 0.17, 8)];
const radome = (x: number, z: number, y: number, r: number): Piece => revolve("house-white", [x, z], Array.from({ length: 11 }, (_, i): Point => [Math.max(0.001, r * Math.sin(0.35 + ((Math.PI - 0.35) * i) / 10)), y - r * Math.cos(0.35 + ((Math.PI - 0.35) * i) / 10)]), 28);
const louvre = (x: number, y: number, z: number, wide: number, tall: number): Piece => span("hull-black", x - 0.05, x + 0.05, y, y + tall, z - wide / 2, z + wide / 2);
/** A yellow stair with its two rails, seen from the side. */
const stair = (a: Vec3, b: Vec3): Piece[] => [beam("mark-yellow", a, b, 0.9), beam("mark-yellow", [a[0], a[1] + 1, a[2]], [b[0], b[1] + 1, b[2]], 0.08)];

function hull(): Piece[] {
  const out: Piece[] = [
    slab("hull-black", plan(0), 0, D - 0.08, [0, 0], true),
    slab("hull-black", plan(-0.16), D - 0.75, D - 0.3),
    slab("hull-black", plan(0.1), D - 0.08, D),
    span("deck-grey", -31.6, 31.4, D - 0.02, D + 0.05, -W + 0.5, W - 0.5, true),
  ];
  for (let i = 0; i < 4; i++) out.push({ kind: "lathe", material: "mark-white", segs: 96, body: true, profile: [[14.8, D + 0.09], [13.2, D + 0.09]], arc: () => [(i * Math.PI) / 2 + 0.03, ((i + 1) * Math.PI) / 2 - 0.03] as const });
  for (const s of SIDES) {
    out.push(span("mark-yellow", -18.5, 18.5, D, D + 0.32, s * (W - 0.2) - 0.14, s * (W - 0.2) + 0.14));
    out.push(...railing([-L + 0.5, D, s * (W - 0.2)], [-18.5, D, s * (W - 0.2)], 1.1, 2), ...railing([18.5, D, s * (W - 0.2)], [53, D, s * (W - 0.2)], 1.1, 2));
    for (let x = -18; x < 18; x += 2.4) out.push(beam("house-white", [x, D, s * (W - 0.2)], [x, D + 1.1, s * (W - 0.2)], 0.07));
    for (const x of [-54, -24.6, -22.2, 22.2, 24.6, 47]) for (const dx of [-0.4, 0.4]) out.push(cyl("hull-black", [x + dx, s * (W - 0.9)], 0.28, D, D + 0.85, 10));
    for (const [a, b] of [[[53.2, W - 0.3], [56.2, 16.9]], [[56.2, 16.9], [57.3, 9]], [[57.3, 9], [57.7, 2.6]]] as const) out.push(...railing([a[0], D, s * a[1]], [b[0], D, s * b[1]], 1.1, 2));
  }
  return out;
}

/** The stern: a house on each side with a way between them, and the shield before it. */
function stern(): Piece[] {
  const [front, back] = [-38.7, -54.8];
  const roof = 21.6;
  const out: Piece[] = [
    ...house(back, front, 2.6, 21, roof, 3.1),
    ...house(back, front, -20.4, 0, roof, 2.7, false),
    span("house-white", front, front + 0.8, D, roof - 3.1, 2.6, 6.3, true),
    span("blue", front, front + 0.84, roof - 3.1, roof, 2.56, 6.34, true),
    span("house-white", front - 1.3, front + 0.6, roof, roof + 1.6, 3.2, 5.4),
    // the far house's front stands up as a screen, with bottles of gas lying behind it
    span("blue", front - 0.6, front + 0.04, roof - 2.7, 24.4, -20.44, 0.04, true),
    span("house-white", front, front + 0.8, D, roof - 2.7, -2.4, 0, true),
    span("blue", front, front + 0.84, roof - 2.7, 24.4, -2.44, 0.04, true),
    span("blue", front - 3.4, front, roof, 24.4, -0.3, 0.04, true),
    // its great door, let into the wall
    span("hull-black", front - 0.02, front + 0.05, D, 15.5, -11.5, -4.7),
    span("house-white", front, front + 0.1, D + 0.12, 15.35, -11.35, -4.85),
    span("hull-black", front + 0.08, front + 0.13, 11, 11.06, -11.35, -4.85),
    radome(-53, 9.2, 26.4, 2.05),
    span("house-white", -54.4, -50.4, roof, 24.4, 6.4, 11.6, true),
    louvre(-50.35, roof + 0.5, 9, 3.4, 1.7),
    span("house-white", -49.6, -47.6, roof, roof + 1.9, 3.4, 5.4),
    span("house-white", -50.6, -47.6, roof, 24, -15.8, -11.4, true),
    cyl("house-white", [-54.2, 20.2], 0.12, roof, roof + 1.6, 10),
    radome(-54.2, 20.2, roof + 2.1, 0.55),
    strut("hull-black", [-35.2, D, 0], [-36.4, 10.2, 0], 8.8, 0.35),
    beam("house-white", [-38.2, D, -3.4], [-36.3, 9.4, -3.4], 0.24),
    beam("house-white", [-38.2, D, 3.4], [-36.3, 9.4, 3.4], 0.24),
    ...stair([-40.4, D + 0.2, 1.3], [-46.4, 14.6, 1.3]),
    span("mark-yellow", -52, -46.4, 14.5, 14.7, 0.3, 2.3),
    span("mark-yellow", -34.4, -33.6, D, D + 0.8, 5.6, 6.6),
  ];
  for (let i = 0; i < 12; i++) out.push(pipe("house-white", [-47.6, roof + 1.3, -18.9 + i * 1.55], [-41, roof + 1.3, -18.9 + i * 1.55], 0.46, 10));
  for (const x of [-46.6, -42.2]) out.push(span("house-white", x - 0.15, x + 0.15, roof + 0.5, roof + 0.8, -19.6, -1.2));
  for (const s of SIDES) {
    out.push(span("house-white", front, -33.6, D, 14.8, s > 0 ? 14.7 : -19.2, s > 0 ? 19.2 : -14.7, true), ...hose(-34.8, s * 17, 14.8, 1), span("house-white", -38, -36.6, 14.8, 16.1, s * 17 - 0.7, s * 17 + 0.7), ...railing([-33.7, 14.8, s * 14.9], [-33.7, 14.8, s * 19], 1, 2));
    for (let i = 0; i < 9; i++) out.push(beam("mark-yellow", [front + 0.3, D + 0.6 + i * 0.95, s * 14 - 0.35], [front + 0.3, D + 0.6 + i * 0.95, s * 14 + 0.35], 0.08));
    for (const z of [-0.4, 0.4]) out.push(beam("mark-yellow", [front + 0.3, D, s * 14 + z], [front + 0.3, 16, s * 14 + z], 0.1));
  }
  // the near house's side: a stair in two flights, a gallery, windows and doors
  out.push(...stair([-38.9, D + 0.2, 21.7], [-43.9, 11.4, 21.7]), ...stair([-43.9, 11.4, 21.7], [-49, 16, 21.7]), span("mark-yellow", -50.6, -49, 15.9, 16.1, 21, 22.2), span("mark-yellow", -53, -42, D + 0.9, D + 1.02, 21, 22.1));
  for (let x = -53; x < -42; x += 1.8) out.push(beam("mark-yellow", [x, D + 1, 22.1], [x, D + 2, 22.1], 0.07));
  out.push(beam("mark-yellow", [-53, D + 2, 22.1], [-42, D + 2, 22.1], 0.07));
  for (const x of [-53.3, -50.9, -48.4]) out.push(span("hull-black", x - 0.55, x + 0.55, 11.9, 13.2, 20.9, 21.05));
  for (const x of [-53.3, -50.9]) out.push(span("hull-black", x - 0.6, x + 0.6, 16.4, 20.6, 20.9, 21.08));
  for (const x of [-49.6, -47.6]) out.push(...door(x, D + 1, 21));
  return out;
}

/** The bow: two lower houses, a blue tower with the big radome, a mast at each corner, and the wall that keeps the waves off. */
function bow(): Piece[] {
  const [front, back] = [51.8, 35.2];
  const roof = 14.9;
  const out: Piece[] = [
    ...house(back, front, 3.9, 20.2, roof, 2.3),
    ...house(back, front, -20.2, 1.5, roof, 2.3),
    span("blue", 38.1, 42.8, roof, 21, 4.6, 16, true),
    span("house-white", 38.25, 42.65, 20.95, 21.08, 4.75, 15.85),
    ...railing([38.1, 21, 4.6], [38.1, 21, 16], 1, 2.4),
    ...railing([42.8, 21, 4.6], [42.8, 21, 16], 1, 2.4),
    span("house-white", 38.4, 40.6, 21, 23.2, 8.8, 11.2, true),
    cyl("house-white", [40.7, 6.4], 0.5, 21, 22.6, 12),
    radome(40.7, 6.4, 24, 1.8),
    louvre(42.85, roof + 1.4, 9.6, 1.2, 3.2),
    louvre(42.85, roof + 1.4, 11.4, 1.2, 3.2),
    { kind: "plate", material: "hull-black", frame: { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, outline: [[48.8, D], [53, D], [52.5, 12.7], [51.4, 12.7]], thickness: 44.6 },
    louvre(52.95, D + 0.1, 5.4, 1.3, 2.2),
    // the way between the houses, and the frame that holds the towing chain
    span("mark-yellow", 48.4, 52.6, 12.7, 12.85, 1.6, 3.8),
    ...stair([48.6, 12.8, 2.7], [44, D + 0.2, 2.7]),
    ...railing([52.6, 12.8, 1.6], [52.6, 12.8, 3.8], 1, 1.1),
    span("hull-black", 51.2, 58.6, 13.7, 14.4, -2.4, 0.2, true),
  ];
  for (const z of [-2.2, 0]) {
    out.push(beam("hull-black", [57.2, D, z], [57.2, 13.7, z], 0.36), beam("hull-black", [57.2, D + 0.4, z], [53, 13.7, z], 0.24), beam("hull-black", [53, D + 2, z], [57.2, 13.5, z], 0.2));
  }
  out.push(beam("hull-black", [57.2, D, -2.2], [57.2, 13.7, 0], 0.2), beam("hull-black", [57.2, D, 0], [57.2, 13.7, -2.2], 0.2));
  for (const s of SIDES) {
    const step = [31.6, back + 0.05, s > 0 ? 14.6 : -18.6, s > 0 ? 18.6 : -14.6] as const;
    out.push(span("house-white", step[0], step[1], D, 12.6, step[2], step[3], true), span("blue", step[0] - 0.04, step[1], 12.6, roof, step[2] - 0.04, step[3] + 0.04, true), span("house-white", 31.8, 33.4, roof, roof + 1.5, s * 17.4 - 0.8, s * 17.4 + 0.8), ...hose(33.4, s * 15.6, roof, -1));
    // a mast with a small platform, lights and a radome
    const z = s * 19.3;
    out.push(span("house-white", 50.6, 51.6, roof, 22.4, z - 0.7, z + 0.7, true), span("house-white", 49.9, 52.3, 22.4, 22.6, z - 1.3, z + 1.3), radome(51.1, z, 23.8, 0.5), cyl("house-white", [51.1, z], 0.2, 22.6, 23.5, 10));
    for (const dz of [-1.2, 1.2]) out.push(...railing([49.9, 22.6, z + dz], [52.3, 22.6, z + dz], 0.9, 1.2));
    for (const [x, wide, tall] of [[37, 1.6, 1.4], [39.2, 1.2, 1.2], [48.6, 1.8, 1.9]] as const) out.push(span("house-white", x - wide / 2, x + wide / 2, roof, roof + tall, s * 17.6 - wide / 2, s * 17.6 + wide / 2), louvre(x - wide / 2, roof + 0.3, s * 17.6, wide * 0.7, tall - 0.6));
    for (const x of [36.4, 38]) out.push(...door(x, D, s * 20.2));
  }
  out.push(span("house-white", 46.6, 49.4, roof, 17.7, -8.4, -5.2, true), louvre(46.55, roof + 0.6, -6.8, 2.2, 1.6), span("house-white", 47, 49, roof, 16.9, -4.6, -2.6));
  return out;
}

/** What the shared doors and rails are made of, in this ship's own paints: fewer materials are fewer draws. */
const PAINTS: Partial<Record<MaterialName, MaterialName>> = { "pipe-steel": "house-white", dark: "hull-black" };

export const jacklyn = (): Piece[] => [...hull(), ...stern(), ...bow()].map((piece) => ("material" in piece ? { ...piece, material: PAINTS[piece.material] ?? piece.material } : piece));
