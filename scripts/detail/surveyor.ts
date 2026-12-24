// Surveyor for the painted look. The sizes are the sourced ones in src/data and the places are those of src/model/surveyor.ts; the fittings and the colours are judged from the Smithsonian's photographs of the engineering model.
import { spot } from "../../src/model/landerkit.ts";
import { SURVEYOR_AT as A } from "../../src/model/surveyor.ts";
import { along, chance, type Part, shade, type V3 } from "./kit.ts";
import { between, crate, dish, footpad, lattice, oblong, type On, onBoard, patch, slab, strut } from "./landerkit.ts";
import type { Detail } from "./paint.ts";

const [WHITE, SILVER, GOLD, CREAM, BLACK, GREEN, BLUE] = ["#e2e0d8", "#c6c8ca", "#c08a3a", "#d9c7a4", "#1d1e20", "#3f6b3c", "#7fb2c4"];

function legs(part: Part): void {
  A.legs.forEach((az, i) => {
    const next = A.legs[(i + 1) % 3];
    const across = spot(az, 0, 1, 0);
    const low = (side: number, up = 0): V3 => spot(az, A.hinge.out, side * A.hinge.side, A.hinge.y + up);
    const foot = (side: number): V3 => spot(az, A.pad.out - 0.05, side * 0.045, A.pad.tall + 0.04);
    const corner = spot(az, A.corner.out, 0, A.corner.y);
    const pad = spot(az, A.pad.out, 0, 0);
    footpad(part, [pad[0], pad[2]], 0, A.pad.r, A.pad.tall, "silver-blanket", "#a9abad", SILVER);
    for (let k = 0; k < 7; k++) {
      const u = (k - 3) * 0.043;
      const half = Math.sqrt(A.pad.r ** 2 - u ** 2) * 0.96;
      part.flat("silver-blanket", [[-half, -0.003], [half, -0.003], [half, 0.003], [-half, 0.003]].map(([out, side]) => spot(az, A.pad.out + out, u + side, A.pad.tall + 0.002)), "#8f9193", [0, 1, 0]);
    }
    part.beam("white", spot(az, A.pad.out - 0.09, 0, A.pad.tall + 0.02), spot(az, A.pad.out + 0.05, 0, A.pad.tall + 0.02), 0.11, 0.05, across, WHITE);
    // the leg: two rails that close towards the pad, with bracing between them
    const root = (side: number) => between(low(side), foot(side), 0.06);
    for (const side of [1, -1]) {
      strut(part, "white", [low(side), foot(side)], 0.027, WHITE, 8, 0.02);
      lattice(part, "white", [root(side), foot(side)], [root(-side), foot(-side)], 9, 0.011, shade(WHITE, 0.97 + 0.03 * side));
    }
    strut(part, "silver-blanket", [0.1, 0.45, 0.9].map((t) => between(low(1, 0.035), foot(1), t)), 0.011, SILVER, 5);
    // the shock strut, thick below and thin above, on its elbow
    const joint = spot(az, A.joint.out, 0, A.joint.y);
    const ankle = spot(az, A.pad.out - 0.02, 0, A.pad.tall + 0.06);
    part.pipe("satin", [ankle, between(ankle, joint, 0.66)], 0.034, "#c4c6ca", 12);
    strut(part, "satin", [between(ankle, joint, 0.66), joint], 0.024, "#d6d8dc", 10);
    part.pipe("engine-metal", [between(ankle, joint, 0.64), between(ankle, joint, 0.69)], 0.039, "#8f9297", 12);
    for (const side of [0.06, -0.06]) strut(part, "satin", [joint, along(corner, across, side)], 0.02, "#c4c6ca", 8);
    part.beam("engine-metal", along(joint, across, -0.08), along(joint, across, 0.08), 0.07, 0.05, [0, 1, 0], "#7d8085");
    for (const side of [1, -1]) strut(part, "satin", [joint, low(side)], 0.014, "#a8abb0", 6);
    // the frame
    const rod = (a: V3, b: V3, r = 0.016) => strut(part, "white", [a, b], r, WHITE, 6);
    const far = spot(next, A.hinge.out, -A.hinge.side, A.hinge.y);
    const nextCorner = spot(next, A.corner.out, 0, A.corner.y);
    for (const side of [1, -1]) {
      rod(low(side), corner, 0.019);
      rod(low(side), spot(az, 0.45, side * 0.25, 0.86), 0.012);
    }
    rod(low(1), low(-1));
    rod(low(1), far);
    rod(corner, nextCorner, 0.022);
    rod(corner, [A.mast.x, A.mast.collar, A.mast.z], 0.019);
    for (const end of [corner, nextCorner]) rod(end, between(low(1), far, 0.5), 0.014);
    // two tanks and a crushable block at each corner
    for (const side of [0.17, -0.17]) {
      const tank = spot(az, 0.7, side, 0.65);
      part.ball("silver-blanket", tank, 0.155, SILVER, 14, { tone: (a, y) => 0.8 + 0.3 * chance(Math.round(a / 25.7) % 14, Math.round(y * 60), i + side) });
      strut(part, "satin", [along(tank, [0, 1, 0], 0.15), along(tank, [0, 1, 0], 0.19), spot(az, 0.6, side * 0.4, 0.92)], 0.008, "#b9bcc0", 5);
    }
    const block = spot(az, 0.87, 0, 0);
    part.turn("silver-blanket", { at: [block[0], block[2]], segs: 14, profile: [[0.001, 0.24], [0.105, 0.24], [0.105, 0.44], [0.001, 0.44]], colour: "#9c9ea0", tone: (a) => 0.86 + 0.28 * chance(Math.floor(a / 10)) });
  });
}

function mast(part: Part): void {
  const { x, z, r, from, collar, to } = A.mast;
  part.pipe("white", [[x, from - 0.12, z], [x, to, z]], r, WHITE, 16);
  part.turn("white", { at: [x, z], segs: 16, profile: [[r, collar - 0.05], [r + 0.02, collar - 0.04], [r + 0.02, collar + 0.04], [r, collar + 0.05]], colour: shade(WHITE, 0.92) });
  part.turn("engine-metal", { at: [x, z], segs: 16, profile: [[r, 2.12], [r + 0.012, 2.13], [r + 0.012, 2.17], [r, 2.18]], colour: "#8f9297" });
  strut(part, "soot", [[x + r, 1.3, z + 0.02], [x + r + 0.02, 1.8, z + 0.02], [x + r + 0.01, 2.6, z + 0.02]], 0.012, "#5b554c", 5);
  // the drives on top and the curved arms that hold the two panels
  part.beam("soot", [x - 0.09, 2.95, z], [x + 0.13, 2.95, z], 0.12, 0.13, [0, 1, 0], BLACK);
  part.beam("soot", [x + 0.02, 2.99, z - 0.05], [x + 0.02, 2.99, z + 0.09], 0.09, 0.12, [0, 1, 0], "#2a2b2e");
  strut(part, "gold-foil", [[x - 0.03, 3.038, z - 0.02], [x + 0.06, 3.038, z - 0.02]], 0.012, GOLD, 6);
  for (const side of [1, -1]) {
    strut(part, "white", [[x + side * 0.1, 2.97, z], [x + side * 0.17, 3.02, z + 0.04], [x + side * 0.23, 2.98, z + 0.09], [x + side * 0.26, 2.88, z + 0.12], [x + side * 0.27, 2.72, z + 0.14]], 0.024, WHITE, 8);
    strut(part, "white", [[x + side * 0.1, 2.95, z], [x + side * 0.18, 2.92, z - 0.1], [x + side * 0.2, 2.8, z - 0.2]], 0.02, WHITE, 7);
  }
}

/** The solar panel: dark cells on a cream board with its upper corners cut. */
function solar(part: Part): void {
  const { at, facing, wide, tall } = A.solar;
  const on = onBoard(at, facing);
  const [a, b] = [wide / 2, tall / 2];
  const outline = (s: number): [number, number][] => [[-a * s, -b * s], [a * s, -b * s], [a * s, b * 0.62 * s], [a * 0.86 * s, b * s], [-a * 0.86 * s, b * s], [-a * s, b * 0.62 * s]];
  slab(part, "foam", on, outline(1), -0.022, 0, CREAM);
  patch(part, "foam", on, outline(0.98), shade(CREAM, 0.9), -0.0235);
  const [cols, rows] = [10, 15];
  const [w, h] = [(wide * 0.95) / cols, (tall * 0.95) / rows];
  for (let j = 0; j < rows; j++) {
    const v = (j + 0.5 - rows / 2) * h;
    const room = v > b * 0.6 ? a * (0.99 - 0.24 * ((v / b - 0.6) / 0.4)) : a;
    for (let i = 0; i < cols; i++) {
      const u = (i + 0.5 - cols / 2) * w;
      if (Math.abs(u) + w / 2 < room) patch(part, "solar", on, oblong(u, v, w - 0.0035, h - 0.0035), shade("#1b202c", 0.85 + 0.35 * chance(i, j)), 0.003);
    }
  }
  patch(part, "white", on, oblong(0.06, b * 0.68, 0.06, 0.07), WHITE, 0.006);
}

/** The flat antenna: a pale face of small fan shapes, and a black back with ribs. */
function antenna(part: Part): void {
  const { at, facing, wide, tall } = A.antenna;
  const on = onBoard(at, facing);
  slab(part, "soot", on, oblong(0, 0, wide, tall), -0.045, 0, BLACK);
  patch(part, "foam", on, oblong(0, 0, wide * 0.985, tall * 0.985), "#b8baaa", 0.002);
  const [cols, rows] = [8, 10];
  const [w, h] = [(wide * 0.95) / cols, (tall * 0.97) / rows];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols - (j % 2); i++) {
      const [u, v] = [(i + 0.5 - cols / 2 + (j % 2) / 2) * w, (j + 0.5 - rows / 2) * h];
      const arc = [150, 110, 70, 30].map((d): [number, number] => [u + Math.cos((d * Math.PI) / 180) * w * 0.46, v - h * 0.3 + Math.sin((d * Math.PI) / 180) * h * 0.72]);
      patch(part, "foam", on, [...arc, [u + w * 0.2, v - h * 0.36], [u - w * 0.2, v - h * 0.36]], shade("#cfd0c0", 0.97 + 0.06 * chance(i, j, 3)), 0.004);
    }
  for (const u of [-0.36, -0.2, 0.2, 0.36]) slab(part, "soot", on, oblong(u, 0, 0.03, tall * 0.94), -0.085, -0.045, "#2b2c2f");
  for (const v of [-0.45, 0.45]) slab(part, "soot", on, oblong(0, v, wide * 0.95, 0.035), -0.09, -0.045, "#26272a");
}

/** An electronics box: a grooved white lid on a silver body that narrows downwards, with a radar's pan under it. */
function box(part: Part, az: number): void {
  const at = (out: number, side: number, y: number) => spot(az, out, side, y);
  const ring = (near: number, far: number, half: number, y: number) => [at(near, -half, y), at(far, -half, y), at(far, half, y), at(near, half, y)];
  crate(part, "silver-blanket", ring(0.5, 0.86, 0.24, 0.66), ring(0.46, 1.03, 0.33, 0.8), shade(SILVER, 0.95));
  crate(part, "white", ring(0.45, 1.035, 0.335, 0.8), ring(0.43, 0.98, 0.345, 1.15), WHITE);
  const face = onBoard(at(1.0075, 0, 0.975), spot(az, 0.988, 0, 0.155));
  const lid = onBoard(at(0.705, 0, 1.15), [0, 1, 0]);
  const [s, c] = [Math.sin((az * Math.PI) / 180), Math.cos((az * Math.PI) / 180)];
  const onLid: On = (out, side, w) => lid(out * s + side * c, -(out * c - side * s), w);
  for (let k = 0; k < 9; k++) patch(part, "white", face, oblong(0, (k - 4) * 0.038, 0.65, 0.008), shade(WHITE, 0.8), 0.003);
  for (let k = 0; k < 14; k++) patch(part, "white", onLid, oblong(0, (k - 6.5) * 0.048, 0.52, 0.008), shade(WHITE, 0.82), 0.002);
  for (const side of [1, -1]) for (let k = 0; k < 9; k++) {
    const [low, high] = [0.48 + k * 0.06, 0.47 + k * 0.058];
    part.flat("white", [at(low, side * 0.339, 0.82), at(low + 0.006, side * 0.339, 0.82), at(high + 0.006, side * 0.348, 1.13), at(high, side * 0.348, 1.13)], shade(WHITE, 0.8), spot(az, 0, side, 0));
  }
  const [x, , z] = at(0.98, 0, 0);
  part.turn("satin", { at: [x, z], segs: 20, profile: [[0.24, 0.385], [0.285, 0.4], [0.29, 0.62], [0.27, 0.635]], colour: "#cfd1d4" });
  part.turn("satin", { at: [x, z], segs: 20, profile: [[0.27, 0.635], [0.001, 0.64]], colour: "#b4b7bb" });
  part.turn("silver-blanket", { at: [x, z], segs: 20, profile: [[0.001, 0.43], [0.24, 0.385]], colour: "#8d9093" });
  for (const side of [0.2, -0.2]) strut(part, "satin", [at(0.86, side, 0.62), at(0.78, side, 0.7)], 0.014, "#b9bcc0", 5);
}

function camera(part: Part): void {
  const { foot, top, r } = A.camera;
  const on = (t: number) => between(foot, top, t);
  const [front, look]: V3[] = [[0.2, 0.1, 0.97], [0.2, 0.25, 0.95]];
  // a square foot, a round drum and the hood with the mirror behind its window
  part.beam("white", foot, on(0.42), 0.19, 0.17, [1, 0, 0], WHITE);
  part.pipe("white", [on(0.42), on(0.7)], r, shade(WHITE, 0.96), 16);
  part.pipe("engine-metal", [on(0.45), on(0.48)], r + 0.006, "#a3a6aa", 16);
  part.pipe("white", [on(0.7), on(1)], r * 0.98, WHITE, 16, r * 0.8);
  const eye = along(on(0.84), front, r);
  part.disc("white", eye, look, 0.085, WHITE, { sides: 18, inner: 0.066 });
  part.disc("crystal", along(eye, look, 0.002), look, 0.067, "#0b0c10", { sides: 18 });
  strut(part, "satin", [on(0.98), along(on(1.02), front, 0.07), along(on(0.9), front, 0.15)], 0.007, "#c8cacd", 5);
  part.beam("white", along(eye, [1, 0, 0], 0.1), along(eye, [1, 0, 0], 0.15), 0.06, 0.05, [0, 1, 0], WHITE);
  for (const side of [1, -1]) {
    strut(part, "white", [on(0.3), [foot[0] + side * 0.12, A.corner.y, foot[2] - 0.32]], 0.013, WHITE, 6);
    strut(part, "white", [foot, [foot[0] + side * 0.1, 0.62, foot[2] - 0.1]], 0.012, WHITE, 6);
  }
}

function booms(part: Part): void {
  const cone = (at: V3, facing: V3) => {
    part.pipe("white", [along(at, facing, 0.09), at], 0.004, WHITE, 12, 0.075);
    for (const turn of [0.6, -0.6]) part.beam("foam", along(along(at, facing, -0.002), [turn, 0.6, 0.2], -0.06), along(along(at, facing, -0.002), [turn, 0.6, 0.2], 0.06), 0.014, 0.004, facing, "#8d7a63");
  };
  const [a, b] = A.booms;
  const [tip, way]: V3[] = [[-0.1, 1.86, -1.98], [0.43, 0.2, 0.88]];
  strut(part, "white", a, 0.02, WHITE, 8);
  part.beam("silver-blanket", along(a[0], [0, -1, 0], 0.07), along(a[0], [0, 1, 0], 0.06), 0.14, 0.12, [1, 0, 0], SILVER);
  strut(part, "white", [a[0], spot(180, A.hinge.out, A.hinge.side, A.hinge.y)], 0.016, WHITE, 6);
  strut(part, "white", [a[2], tip], 0.012, WHITE, 6);
  cone(tip, [0, 0.35, -0.94]);
  strut(part, "soot", b, 0.024, "#26272a", 8);
  strut(part, "white", [between(b[0], b[1], 0.97), along(b[1], way, 0.05)], 0.014, WHITE, 6);
  cone(along(b[1], way, 0.05), way);
}

/** Two crossing zigzags make the sampler's arm; the scoop hangs at its end. */
function sampler(part: Part): void {
  const [from, to] = A.sampler;
  const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const u: V3 = [(to[0] - from[0]) / long, (to[1] - from[1]) / long, (to[2] - from[2]) / long];
  const flat = Math.hypot(u[0], u[2]);
  const up: V3 = [(-u[0] * u[1]) / flat, flat, (-u[2] * u[1]) / flat];
  const cells = 5;
  const at = (i: number, side: number): V3 => along(between(from, to, i / cells), up, side * 0.1);
  for (const s of [1, -1]) {
    strut(part, "engine-metal", Array.from({ length: cells + 1 }, (_, i) => at(i, i % 2 ? s : -s)), 0.0085, shade(BLUE, 0.95 + 0.05 * s), 5);
    for (let i = 0; i <= cells; i++) part.beam("engine-metal", along(at(i, s), u, -0.012), along(at(i, s), u, 0.012), 0.024, 0.03, up, shade(BLUE, 0.85));
  }
  const drop = (by: number) => along(to, [0, -1, 0.1], by);
  part.beam("foam", to, drop(0.09), 0.05, 0.05, [1, 0, 0], BLUE);
  part.beam("foam", drop(0.07), drop(0.155), 0.05, 0.07, [1, 0, 0], shade(BLUE, 1.12), 0.5);
  // its drive at the frame
  part.beam("silver-blanket", along(from, [0, 1, 0], 0.17), along(from, [0, 1, 0], -0.16), 0.17, 0.14, [1, 0, 0], SILVER);
  part.beam("foam", along(from, [0.03, 0, 1], 0.075), [from[0] + 0.03, from[1] + 0.2, from[2] + 0.1], 0.05, 0.04, [1, 0, 0], BLUE);
}

function engines(part: Part): void {
  const bell: [number, number][] = [[0.07, 0.34], [0.066, 0.4], [0.055, 0.46], [0.038, 0.51], [0.026, 0.535]];
  for (const [x, z] of A.engines) {
    part.turn("bell", { at: [x, z], segs: 20, profile: bell, colour: GREEN });
    part.turn("soot", { at: [x, z], segs: 20, profile: bell.map(([r, y]): [number, number] => [r * 0.93, y]).reverse(), colour: "#1b1f1a" });
    part.pipe("gold-foil", [[x, 0.53, z], [x, 0.61, z]], 0.034, GOLD, 10);
    part.beam("gold-foil", [x - 0.055, 0.585, z + 0.01], [x + 0.05, 0.585, z + 0.01], 0.05, 0.05, [0, 1, 0], shade(GOLD, 0.9));
    strut(part, "gold-foil", [[x + 0.05, 0.6, z], [x + 0.07, 0.55, z + 0.02], [x + 0.045, 0.52, z + 0.03]], 0.009, GOLD, 5);
    for (const side of [0.02, -0.02]) strut(part, "satin", [[x + side, 0.61, z], [x + side, 0.72 - side, z], [x * 0.72, 0.83 - side, z * 0.72]], 0.008, "#b9bcc0", 5);
  }
}

/** The balls and the boxes on the frame, and the shield over the place where the large motor was. */
function fittings(part: Part): void {
  const [x, y, z] = A.helium;
  part.ball("gold-foil", A.helium, 0.19, "#b98a35", 20);
  const shell = (from: number, to: number) => Array.from({ length: 6 }, (_, i) => ((from + ((to - from) * i) / 5) * Math.PI) / 180).map((a): [number, number] => [Math.max(0.001, 0.192 * Math.sin(a)), y - 0.192 * Math.cos(a)]);
  part.turn("soot", { at: [x, z], segs: 20, profile: shell(79, 112), colour: BLACK });
  part.turn("white", { at: [x, z], segs: 20, profile: shell(112, 180), colour: WHITE });
  part.ball("white", [0, 0.72, 0.9], 0.13, (_, h) => (h > 0.76 ? WHITE : BLACK), 20, { rows: [0.76] });
  part.beam("gold-foil", [0.02, 0.76, 1.05], [0.17, 0.76, 1.05], 0.15, 0.13, [0, 1, 0], GOLD);
  part.beam("white", [-0.1, 0.68, 1.06], [0.27, 0.68, 1.06], 0.012, 0.18, [0, 1, 0], WHITE);
  slab(part, "white", onBoard([0, 1.3, 0.6], [0, 0.3, 0.95]), oblong(0, 0, 0.26, 0.24), -0.07, 0, WHITE);
  part.beam("silver-blanket", [0.78, 0.52, -0.1], [0.78, 0.92, -0.1], 0.2, 0.2, [1, 0, 0], SILVER);
  part.beam("white", [0.86, 0.6, 0.12], [0.86, 0.78, 0.12], 0.14, 0.2, [1, 0, 0], WHITE);
  part.beam("soot", [0.9, 0.86, -0.02], [0.9, 1.06, -0.02], 0.1, 0.1, [1, 0, 0], BLACK);
  part.beam("silver-blanket", [-0.8, 0.5, -0.08], [-0.8, 0.86, -0.08], 0.18, 0.2, [1, 0, 0], shade(SILVER, 0.92));
  part.beam("silver-blanket", [-0.62, 0.55, 0.78], [-0.62, 0.86, 0.72], 0.14, 0.12, [1, 0, 0], SILVER);
  dish(part, "silver-blanket", [0, 0.86, 0], [0, -1, 0], 0.46, 0.14, "#8f9294", SILVER);
}

function surveyor(part: Part): void {
  legs(part);
  mast(part);
  solar(part);
  antenna(part);
  for (const az of A.boxes) box(part, az);
  camera(part);
  booms(part);
  sampler(part);
  engines(part);
  fittings(part);
}

export const SURVEYOR: readonly Detail[] = [
  { file: "surveyor-craft", title: "Surveyor", changes: "The Smithsonian's height and width of the engineering model, 10 feet and 14 feet; the legs, the frame, the mast and the boxes stand where Hughes Aircraft's general arrangement drawing of 1964 has them; the braced legs with their shock struts, the solar panel, the flat antenna, the white boxes, the camera, the sampler's arm, the green engine bells and the colours judged from the Smithsonian's photographs; no names or marks.", make: surveyor },
];
