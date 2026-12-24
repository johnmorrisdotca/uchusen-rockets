// Starship HLS for the painted look. The sizes are the sourced ones in src/data and the places are those of src/model/starshiphls.ts, which are measured on the maker's picture; the colours are judged from it.
import { HLS_AT as A, hullAt } from "../../src/model/starshiphls.ts";
import { spot } from "../../src/model/landerkit.ts";
import { type Finish, linear, type Part, polar, shade, type V3 } from "./kit.ts";
import { between, footpad, strut } from "./landerkit.ts";
import type { Detail } from "./paint.ts";

const [WHITE, GREY, DARK, BLACK, METAL, STEEL, GLOW] = ["#dfe1e4", "#5d6064", "#38393d", "#141518", "#4c4e53", "#a9acb1", "#f6ecd2"];

/** A patch of paint laid on the hull: rows of [y, from, to], the angles in degrees. `off` moves it out from the hull along z, for the door. */
function lay(part: Part, finish: Finish, rows: readonly (readonly [number, number, number])[], colour: string, cols: number, lift = 0.012, off = 0, inward = false): void {
  const c = linear(colour);
  const at = ([y, a, b]: readonly [number, number, number], k: number) => {
    const az = a + ((b - a) * k) / cols;
    const p = polar(hullAt(y) + lift, y, az);
    return { p: [p[0], p[1], p[2] + off] as V3, n: polar(inward ? -1 : 1, 0, az), c };
  };
  for (let j = 0; j + 1 < rows.length; j++)
    for (let k = 0; k < cols; k++) {
      part.tri(finish, at(rows[j], k), at(rows[j], k + 1), at(rows[j + 1], k + 1));
      part.tri(finish, at(rows[j], k), at(rows[j + 1], k + 1), at(rows[j + 1], k));
    }
}
/** The rows of a patch with rounded corners, `half` degrees to either side of `az`. */
const rounded = (az: number, y: number, tall: number, half: number, corner = 0.12): [number, number, number][] =>
  [[-0.5, 0.55], [-0.5 + corner, 1], [0.5 - corner, 1], [0.5, 0.55]].map(([t, s]) => [y + t * tall, az - half * s, az + half * s]);
const oval = (az: number, y: number, tall: number, half: number): [number, number, number][] =>
  [-90, -62, -34, 0, 34, 62, 90].map((a) => [y + (Math.sin((a * Math.PI) / 180) * tall) / 2, az - half * Math.cos((a * Math.PI) / 180) - 0.05, az + half * Math.cos((a * Math.PI) / 180) + 0.05]);

function lander(part: Part): void {
  const { r, foot, skirt, door, band, windows: w } = A;
  // the hull in three pieces: below the door, beside it and above it
  const nose = A.hull.filter(([, y]) => y > door.to);
  part.turn("white", { segs: 64, profile: [[r, skirt], [r, door.from]], colour: WHITE });
  part.turn("white", { segs: 58, arc: [door.half, 360 - door.half], profile: [[r, door.from], [r, 35.7], [hullAt(door.to), door.to]], colour: WHITE });
  part.turn("white", { segs: 64, profile: [[hullAt(door.to), door.to], ...nose], colour: WHITE });
  part.turn("blasted", { segs: 64, profile: [[r - 0.24, foot], [r, foot], [r, skirt]], colour: GREY });
  part.turn("soot", { segs: 32, profile: [[0.001, 1.25], [r - 0.215, 1.25], [r - 0.215, foot]], colour: BLACK });
  // the row of windows, lit from inside, each in a dark frame
  for (let i = 0; i < w.count; i++) {
    const az = (i - (w.count - 1) / 2) * w.every;
    lay(part, "soot", rounded(az, w.y, w.tall + 0.08, 3.42), "#2b2a28", 2);
    lay(part, "white", rounded(az, w.y, w.tall - 0.04, 3), GLOW, 2, 0.024);
  }
  // the outline of a second door beside them
  const [from, to] = [28, 67];
  for (const y of [36.5, 37.7]) lay(part, "soot", [[y - 0.012, from, to], [y + 0.012, from, to]], "#8b8e93", 8);
  for (const az of [from, to]) lay(part, "soot", [[36.5, az - 0.15, az + 0.15], [37.7, az - 0.15, az + 0.15]], "#8b8e93", 1);
  // the room behind the doorway
  const [wide, front] = [r * Math.sin((door.half * Math.PI) / 180), r * Math.cos((door.half * Math.PI) / 180)];
  const sill = (y: number): V3[] => [[-wide, y, 2.4], ...[-1, -0.5, 0, 0.5, 1].map((t): V3 => polar(r, y, t * door.half)), [wide, y, 2.4]];
  part.flat("soot", sill(door.from), "#4a4c50", [0, 1, 0]);
  part.flat("soot", sill(door.to), "#1c1d20", [0, -1, 0]);
  part.flat("soot", [[-wide, door.from, 2.4], [wide, door.from, 2.4], [wide, door.to, 2.4], [-wide, door.to, 2.4]], "#2c2d31", [0, 0, 1]);
  for (const x of [1, -1]) part.flat("soot", [[x * wide, door.from, 2.4], [x * wide, door.from, front], [x * wide, door.to, front], [x * wide, door.to, 2.4]], "#33353a", [-x, 0, 0]);
  // the door itself, carried out on two arms
  const off = door.out - r;
  const panel = rounded(0, (door.from + door.to) / 2, door.to - door.from, door.half, 0.06).map(([y, a, b]): [number, number, number] => [y, Math.max(a, -door.half), Math.min(b, door.half)]);
  lay(part, "white", panel, WHITE, 8, 0, off);
  lay(part, "white", panel, shade(WHITE, 0.62), 8, -0.16, off, true);
  for (const s of [1, -1]) {
    const p = (y: number, by: number): V3 => {
      const [x, , z] = polar(r + by, 0, s * door.half);
      return [x, y, z + off];
    };
    part.flat("white", [p(door.from + 0.14, 0), p(door.to - 0.14, 0), p(door.to - 0.14, -0.16), p(door.from + 0.14, -0.16)], shade(WHITE, 0.75), [s, 0, 0]);
  }
  for (const [y, up] of [[door.to, 1], [door.from, -1]] as const) {
    const edge = (by: number) => [-0.55, 0, 0.55].map((t): V3 => {
      const [x, , z] = polar(r + by, 0, t * door.half);
      return [x, y, z + off];
    });
    part.flat("white", [...edge(0), ...edge(-0.16).reverse()], shade(WHITE, 0.75), [0, up, 0]);
  }
  for (const s of [1, -1]) {
    part.beam("satin", [s * A.arm.x, A.arm.y, 2.5], [s * A.arm.x, A.arm.y, door.out - 0.3], 0.2, 0.32, [1, 0, 0], STEEL);
    part.beam("satin", [s * A.arm.x, A.arm.y - 0.02, A.cage.out - 0.25], [s * A.arm.x, A.arm.y - 0.02, A.cage.out + 0.25], 0.34, 0.44, [1, 0, 0], shade(STEEL, 0.7));
    strut(part, "satin", [[s * A.arm.x, A.arm.y, A.cage.out], [s * A.arm.x, A.cage.to, A.cage.out]], 0.035, "#d5d7da", 5);
  }
  // the dark band with its openings in threes, broken for the lift's track
  lay(part, "soot", rounded(180, (band.from + band.to) / 2, band.to - band.from, 180 - band.gap, 0.1).map(([y, a, b]) => [y, Math.min(a, band.gap + 1.2), Math.max(b, 360 - band.gap - 1.2)]), DARK, 54);
  for (const az of band.ports)
    for (const k of [-1, 0, 1]) {
      lay(part, "soot", oval(az + k * band.apart, 32, 1.55, 4), "#6c6f74", 2, 0.02);
      lay(part, "soot", oval(az + k * band.apart + 0.35, 32, 1.47, 3.5), BLACK, 2, 0.028);
    }
  for (const [az, colour] of [[60, "#a6e8ff"], [-60, "#ffb3ae"]] as const) lay(part, "white", [[31.8, az - 0.5, az + 0.5], [32.25, az - 0.5, az + 0.5]], colour, 1, 0.03);
  // the lift's track down the hull, and the lamp above the landing
  for (const s of [1, -1]) strut(part, "satin", [spot(s * A.track.half, r + 0.015, 0, A.track.from), spot(s * A.track.half, r + 0.015, 0, A.track.to)], 0.03, "#c3c6ca", 4);
  lay(part, "white", [[6.98, -4.8, 4.8], [7.2, -4.8, 4.8]], GLOW, 2, 0.03);
  // the lift's cage on the ground
  const { out, wide: across, deep, from: floor, to: roof } = A.cage;
  const at = (x: number, y: number, z: number): V3 => [(x * across) / 2, y, out + (z * deep) / 2];
  part.beam("satin", at(0, floor + 0.05, -1), at(0, floor + 0.05, 1), across, 0.1, [1, 0, 0], STEEL);
  for (const x of [1, -1]) {
    for (const z of [1, -1]) part.beam("white", at(x, floor, z), at(x, roof, z), 0.08, 0.08, [1, 0, 0], WHITE);
    for (const y of [roof, 1.2]) part.beam("white", at(x, y, -1), at(x, y, 1), 0.08, 0.08, [1, 0, 0], WHITE);
    for (const way of [1, -1]) strut(part, "white", [at(x, 0.2, -0.2), at(x, 1.15, 0.95)].map((p, i): V3 => (way > 0 ? p : [p[0], i ? 0.2 : 1.15, p[2]])), 0.02, WHITE, 4);
    for (const face of [1, -1]) part.flat("white", [at(x, floor, -1), at(x, floor, 0.1), at(x, roof, -0.55), at(x, roof, -1)].map(([a, b, c]): V3 => [a + face * 0.012, b, c]), WHITE, [face, 0, 0]);
    strut(part, "white", [at(x * 0.62, floor, 1.15), at(x * 0.62, 1, 1.15), at(x * 0.62, 1.1, 1.3), at(x * 0.62, 1.1, 1.75), at(x * 0.62, 1, 1.85), at(x * 0.62, 0.02, 1.85)], 0.03, WHITE, 5);
  }
  for (const z of [1, -1]) part.beam("white", at(-1, roof, z), at(1, roof, z), 0.08, 0.08, [0, 1, 0], WHITE);
  part.beam("white", at(0, roof, -1), at(0, roof, 1), across * 0.96, 0.05, [1, 0, 0], shade(WHITE, 0.9));
  // the four legs: a dark recess, a bracket, a long tube with its sleeves, two side struts and a wide flat foot
  for (const az of A.legs) {
    lay(part, "soot", A.bay.map(([y, half]) => [y, az - half, az + half]), DARK, 8, 0.045);
    const p = ([o, y]: readonly number[]): V3 => spot(az, o, 0, y);
    const [top, ground] = [p(A.leg.top), p(A.leg.foot)];
    const [peak, b0, b1, f0, f1] = [spot(az, r - 0.05, 0, 8), spot(az, r - 0.05, 0.36, 6.55), spot(az, r - 0.05, -0.36, 6.55), spot(az, r + 0.6, 0.3, 6.62), spot(az, r + 0.6, -0.3, 6.62)];
    part.flat("blasted", [peak, f0, f1], METAL, spot(az, 1, 0, 0.4));
    part.flat("blasted", [peak, b0, f0], shade(METAL, 0.8), spot(az, 0, 1, 0));
    part.flat("blasted", [peak, b1, f1], shade(METAL, 0.8), spot(az, 0, -1, 0));
    part.flat("blasted", [b0, b1, f1, f0], shade(METAL, 0.5), [0, -1, 0]);
    const collar = between(top, ground, A.leg.collar);
    part.pipe("blasted", [top, collar], A.leg.r, METAL, 9);
    for (const t of [0.03, 0.4, 0.63]) part.pipe("blasted", [between(top, ground, t), between(top, ground, t + 0.02)], A.leg.r + 0.025, shade(METAL, 0.75), 9);
    part.pipe("blasted", [between(top, ground, A.leg.collar - 0.035), between(top, ground, A.leg.collar + 0.03)], A.leg.r + 0.08, shade(METAL, 0.85), 9);
    part.pipe("blasted", [collar, between(top, ground, 0.955)], A.leg.r * 0.9, METAL, 9);
    part.pipe("blasted", [between(top, ground, 0.955), ground], A.leg.r * 0.9, METAL, 9, 0.09);
    for (const side of [1, -1]) {
      const root = spot(az + side * 30, r - 0.05, 0, 0.95);
      part.pipe("blasted", [collar, between(collar, root, 0.55)], 0.12, METAL, 7);
      part.pipe("blasted", [between(collar, root, 0.55), root], 0.155, METAL, 7);
    }
    footpad(part, [ground[0], ground[2]], 0, A.pad.r, A.pad.tall, "blasted", shade(METAL, 0.8), shade(METAL, 0.9), 20);
  }
}

export const STARSHIP_HLS: readonly Detail[] = [
  { file: "starship-hls-craft", title: "Starship HLS, on the Moon with its lift down", changes: "NASA's height, 52 m, and Starship's width, 9 m; the hull, the windows, the door, the lift, the band and the legs measured on the maker's picture of July 2025. The picture shows only the front and three legs, so the back and the fourth leg are estimates. No photograph exists. The engines are hidden on the picture, so they are left out. No name, flag or mark is drawn.", make: lander },
];
