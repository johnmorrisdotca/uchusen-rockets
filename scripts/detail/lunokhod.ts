// Lunokhod 1 and Luna 17's stage for the painted look. The sizes are the sourced ones in src/data and the places are those of src/model/lunokhod.ts; the fittings and the colours are judged from photographs of Lunokhod 1, of Lunokhod 3 and of a stage of the same kind in museums.
import { LUNA_17_DECK } from "../../src/data/lunokhod.ts";
import { LID_AT as L, lidPoint, ROVER_AT as R, SHUT_AT, STAGE_AT as S } from "../../src/model/lunokhod.ts";
import { blanket, cable, type Hull, round, skin } from "./craft.ts";
import { along, chance, type Part, polar, shade, type V3 } from "./kit.ts";
import { between, crate, footpad, jet, nozzle, oblong, type On, onBoard, patch, slab, strut } from "./landerkit.ts";
import type { Detail } from "./paint.ts";

const [WHITE, SILVER, STEEL, CREAM, BLACK, WIRE] = ["#e9e7e0", "#c3c5c7", "#b7babe", "#ddd0ac", "#17181a", "#74787c"];
const [OLIVE, CELL, GOLD] = ["#a9a548", "#2c3f8c", "#b98a3c"];
const RAD = Math.PI / 180;

/** A wheel: three hoops with bars across them, wire spokes and a stepped white hub that holds its motor. */
function wheel(part: Part, side: number, z: number): void {
  const { r, wide } = R.wheel;
  const at = (x: number, far: number, a: number): V3 => [side * x, r + far * Math.cos(a * RAD), z + far * Math.sin(a * RAD)];
  const [near, far] = [R.wheel.x - wide / 2, R.wheel.x + wide / 2];
  const turn = Array.from({ length: 17 }, (_, i) => i * 22.5);
  for (const [x, thick] of [[near + 0.01, 0.012], [R.wheel.x, 0.008], [far - 0.01, 0.012]]) strut(part, "engine-metal", turn.map((a) => at(x, r - thick, a)), thick, WIRE, 4);
  for (const a of round(20, 9)) strut(part, "engine-metal", [at(near, r - 0.006, a), at(far, r - 0.006, a)], 0.009, shade(WIRE, 1.12), 3);
  for (const a of round(10, 6)) strut(part, "engine-metal", [at(R.wheel.x + 0.03, 0.05, a), at(far - 0.006, r - 0.012, a + 9)], 0.005, "#8f9398", 3);
  const hub: [number, number, number][] = [[0.6, 0.72, 0.076], [0.72, 0.775, 0.06], [0.775, 0.822, 0.04]];
  for (const [a, b, size] of hub) part.pipe("white", [[side * a, r, z], [side * b, r, z]], size, WHITE, 8);
  part.disc("soot", [side * 0.8225, r, z], [side, 0, 0], 0.014, BLACK, { sides: 8 });
  part.beam("satin", [side * 0.47, 0.5, z * 0.86], [side * 0.62, r + 0.02, z], 0.07, 0.05, [0, 0, 1], STEEL);
}

function rover(part: Part): void {
  for (const side of [1, -1]) for (const z of R.wheel.z) wheel(part, side, z);
  // the frame with its row of dark holes, and the body in its blanket
  const { r, from, to } = R.frame;
  part.turn("satin", { segs: 32, profile: [[0.001, from - 0.02], [r - 0.1, from - 0.02], [r, from], [r, to]], colour: "#a4a19a" });
  part.turn("satin", { segs: 32, profile: [[r, to], [0.5, to + 0.005]], colour: STEEL });
  for (const az of [...round(9, -52, 117), ...round(9, 128, 117)]) part.disc("soot", polar(r + 0.002, (from + to) / 2, az), polar(1, 0, az), 0.03, BLACK, { sides: 10 });
  const tub: Hull = R.tub;
  blanket(part, "satin", tub, () => "#d9d8d3", 30, 0.13, 0.1, 6);
  // the rim: a pale floor on small brackets, then the white radiator
  part.turn("satin", { segs: 36, profile: [[0.83, 1.2], [R.top[0][0] - 0.01, R.top[0][1]]], colour: "#d4d5d6" });
  for (const az of round(30)) {
    const points = [polar(0.815, 1.08, az), polar(1.04, 1.216, az), polar(0.83, 1.2, az)];
    for (const face of [90, -90]) part.flat("satin", points, "#cccdce", polar(1, 0, az + face));
  }
  part.turn("white", { segs: 40, profile: R.top, colour: WHITE });
  for (const x of [0.32, -0.32]) part.beam("satin", [x, 1.235, -1.02], [x, 1.25, -1.14], 0.09, 0.05, [1, 0, 0], STEEL);
  // the two television cameras
  for (const [x, y, z] of R.eyes) {
    const root: V3 = [x * 0.9, y, 0.62];
    part.pipe("satin", [root, [x, y, z - 0.04]], 0.08, "#cfd1d3", 11);
    part.pipe("soot", [[x, y, z - 0.05], [x, y, z]], 0.088, BLACK, 8);
    part.disc("white", [x, y, z + 0.001], [0, 0, 1], 0.088, "#d8d6ce", { sides: 8, inner: 0.068 });
    part.disc("crystal", [x, y, z + 0.0015], [0, 0, 1], 0.066, "#12214f", { sides: 16 });
  }
  // the laser reflector on its two rods
  const { at, wide, deep } = R.mirror;
  const glass = onBoard(at, [-0.12, 0.35, 1]);
  const [a, b, c] = [wide / 2, deep / 2, 0.06];
  slab(part, "white", glass, [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]], -0.075, 0, WHITE);
  for (const row of [-1, 1]) for (let i = 0; i < 7; i++) {
    const [u, v] = [(i - 3) * 0.054, row * 0.042];
    patch(part, "crystal", glass, [[u - 0.024, v - 0.034], [u + 0.024, v - 0.034], [u + 0.024, v + 0.034], [u - 0.024, v + 0.034]], row > 0 ? "#26355c" : "#1b2438", 0.002);
    patch(part, "satin", glass, [[u - 0.024, v - 0.034], [u + 0.024, v - 0.034], [u, v]], "#9aa6bd", 0.004);
  }
  for (const x of [-0.72, -0.44]) strut(part, "satin", [[x, 1.08, 1.12], [x * 0.92, 1.0, 0.72]], 0.011, STEEL, 6);
  // the drive of the narrow antenna, black below and white above, and the helix on it
  const [dx, , dz] = R.drive.at;
  strut(part, "satin", [[dx * 0.8, 1.02, 0.72], [dx, 1.06, dz]], 0.035, STEEL, 8);
  strut(part, "satin", [[dx + 0.05, 0.72, 0.66], [dx + 0.02, 1.04, dz]], 0.02, "#8e9196", 6);
  part.turn("soot", { at: [dx, dz], segs: 14, profile: [[0.05, 1.02], [0.076, 1.03], [0.076, 1.29], [0.05, 1.29]], colour: BLACK });
  part.turn("white", { at: [dx, dz], segs: 14, profile: [[0.05, 1.29], [0.088, 1.29], [0.088, 1.33], [0.072, 1.34], [0.072, 1.52], [0.05, 1.55], [0.001, 1.55]], colour: WHITE });
  part.pipe("white", [[dx + 0.1, 1.6, dz + 0.01], [dx - 0.09, 1.6, dz + 0.01]], 0.055, WHITE, 9);
  strut(part, "soot", [[dx + 0.1, 1.6, dz + 0.01], [dx + 0.125, 1.6, dz + 0.01]], 0.035, BLACK, 7);
  for (const k of [0, 1, 2]) strut(part, "soot", [[dx + 0.13 + k * 0.045, 1.12, dz - 0.03], [dx + 0.13 + k * 0.045, 1.3, dz - 0.03]], 0.02, BLACK, 8);
  part.beam("satin", [dx + 0.05, 1.2, dz - 0.03], [dx + 0.25, 1.2, dz - 0.03], 0.03, 0.05, [0, 1, 0], STEEL);
  const { from: foot, to: tip, r: ridge } = R.helix;
  const way = [0, 1, 2].map((k) => (tip[k] - foot[k]) / Math.hypot(tip[0] - foot[0], tip[1] - foot[1], tip[2] - foot[2])) as unknown as V3;
  part.pipe("white", [between(foot, tip, 0.02), between(foot, tip, 0.05)], 0.125, CREAM, 12);
  for (const [t0, t1, finish, colour] of [[0.05, 0.56, "white", CREAM], [0.56, 0.99, "soot", BLACK]] as const) {
    part.pipe(finish, [between(foot, tip, t0), between(foot, tip, t1)], ridge * 0.55, colour, 8);
    for (let t = t0 + 0.035; t < t1; t += 0.066) part.pipe(finish, [between(foot, tip, t), along(between(foot, tip, t), way, 0.018)], ridge * (1 - 0.28 * t), colour, 7);
  }
  // the cone antenna with its winding stripe
  const { foot: arm, at: base, r: cone, tall } = R.cone;
  strut(part, "satin", [arm, [base[0], base[1] - 0.16, base[2]], base], 0.013, STEEL, 6);
  strut(part, "satin", [arm, [arm[0] * 0.92, 1.02, arm[2] * 0.9]], 0.016, STEEL, 6);
  part.turn("soot", { at: [base[0], base[2]], segs: 12, profile: [[0.001, base[1] - 0.06], [0.035, base[1] - 0.06], [0.035, base[1] - 0.03], [cone, base[1]]], colour: BLACK });
  part.turn("white", { at: [base[0], base[2]], segs: 14, profile: Array.from({ length: 13 }, (_, i) => [cone + (0.012 - cone) * (i / 12), base[1] + (tall * i) / 12] as const), colour: (az, y) => (((((y - base[1]) / tall) * 5 + az / 360) % 1) + 1) % 1 < 0.45 ? BLACK : WHITE });
  // a camera that looks all round on each side and another that stands upright under it
  for (const az of [128, -128]) {
    const [out, side] = [polar(1, 0, az), polar(1, 0, az + 90)];
    part.pipe("satin", [polar(0.76, 1.09, az), polar(0.93, 1.09, az)], 0.055, "#c8cacd", 9);
    part.pipe("gold-foil", [polar(0.93, 1.09, az), polar(0.985, 1.09, az)], 0.045, GOLD, 9);
    part.pipe("soot", [polar(0.985, 1.09, az), polar(1.02, 1.09, az)], 0.052, BLACK, 9);
    const pot = along(polar(0.86, 0, az), side, az > 0 ? 0.13 : -0.13);
    part.pipe("satin", [along(along(pot, out, -0.16), [0, 1, 0], 0.76), [pot[0], 0.78, pot[2]], [pot[0], 0.87, pot[2]]], 0.062, SILVER, 8);
    part.turn("gold-foil", { at: [pot[0], pot[2]], segs: 14, profile: [[0.045, 0.87], [0.045, 0.94]], colour: "#9c6a34" });
    part.turn("satin", { at: [pot[0], pot[2]], segs: 14, profile: [[0.058, 0.94], [0.058, 0.965], [0.001, 0.975]], colour: "#c8cacd" });
  }
  // the rod antennas on their brackets
  for (const [p, q] of R.whips) {
    part.beam("satin", along(p, [0, 1, 0], 0.05), along(p, [0, -1, 0], 0.03), 0.05, 0.04, [0, 0, 1], STEEL);
    strut(part, "soot", [p, between(p, q, 0.4)], 0.013, BLACK, 6);
    strut(part, "white", [between(p, q, 0.4), q], 0.01, WHITE, 6);
  }
  // the instruments under the front: a white leaf on each side of an open box
  crate(part, "white", [[-0.12, 0.3, 0.72], [0.12, 0.3, 0.72], [0.12, 0.3, 0.86], [-0.12, 0.3, 0.86]], [[-0.1, 0.42, 0.62], [0.1, 0.42, 0.62], [0.1, 0.4, 0.8], [-0.1, 0.4, 0.8]], WHITE);
  part.beam("satin", [0, 0.31, 0.87], [0, 0.38, 0.83], 0.15, 0.02, [1, 0, 0], GOLD);
  part.beam("white", [0.2, 0.3, 0.88], [0.17, 0.46, 0.72], 0.09, 0.012, [1, 0, 0], WHITE);
  // the heat source at the back with its bright shield, and the small ninth wheel that measured the way
  part.pipe("satin", [[0, 0.8, -0.72], [0, 0.8, -0.9]], 0.05, STEEL, 7);
  part.disc("polished", [0, 0.8, -0.9], [0, 0, -1], 0.26, "#c9ccd0", { sides: 28 });
  part.disc("satin", [0, 0.8, -0.895], [0, 0, 1], 0.26, STEEL, { sides: 28 });
  part.pipe("soot", [[0, 0.8, -0.9], [0, 0.8, -1.02]], 0.095, "#2a2b2e", 11);
  part.pipe("satin", [[0, 0.8, -1.02], [0, 0.8, -1.16]], 0.1, "#c4c6ca", 11);
  const small = (x: number, a: number): V3 => [x, 0.17 + 0.145 * Math.cos(a * RAD), -1.12 + 0.145 * Math.sin(a * RAD)];
  for (const x of [-0.03, 0.03]) {
    strut(part, "engine-metal", Array.from({ length: 15 }, (_, i) => small(x, (i * 360) / 14)), 0.006, WIRE, 4);
    strut(part, "satin", [[x * 1.6, 0.17, -1.12], [x * 1.6, 0.46, -0.66]], 0.01, STEEL, 5);
  }
  for (const a of round(12)) strut(part, "engine-metal", [small(-0.03, a), small(0.03, a)], 0.004, WIRE, 3);
  for (const a of round(6)) strut(part, "engine-metal", [[0, 0.17, -1.12], small(0, a)], 0.0035, WIRE, 3);
  strut(part, "satin", [[-0.05, 0.17, -1.12], [0.05, 0.17, -1.12]], 0.022, STEEL, 8);
  // cables, clips and two dark ports beside the cameras
  for (const [seed, az] of [[1, 35], [2, 75], [3, -40], [4, -85], [5, 100], [6, -110]] as const) cable(part, "white", tub, [[az, 0.6], [az + 3, 0.72], [az - 2 + 4 * chance(seed), 0.9], [az + 5, 1.12]], 0.007, "#dcd8cc", 0.005, 4);
  cable(part, "white", tub, [[20, 0.63], [70, 0.66], [120, 0.63]], 0.009, "#dcd8cc", 0.007, 4);
  cable(part, "white", tub, [[-20, 0.63], [-70, 0.66], [-120, 0.63]], 0.009, "#dcd8cc", 0.007, 4);
  for (const az of [44, 58, -44, -58]) part.disc("soot", polar(0.815, 1.03, az), polar(1, -0.18, az), 0.032, BLACK, { sides: 10 });
}

/** A ring of points on the lid, `r` out from its middle. */
const lidRing = (r: number, lift: number, segs = 36): V3[] => Array.from({ length: segs + 1 }, (_, i) => lidPoint(r * Math.sin((i / segs) * 2 * Math.PI), L.r + r * Math.cos((i / segs) * 2 * Math.PI), lift));

/** The lid laid back: square blue cells over its whole inside, and a bright convex back. */
function lid(part: Part): void {
  const on: On = (u, v, w = 0) => lidPoint(u, L.r + v, w);
  const above = lidPoint(0, L.r, 1);
  const below = lidPoint(0, L.r, -1);
  skin(part, [lidRing(0.002, 0.012), lidRing(L.r - 0.02, 0.012)], () => below, () => ["soot", "#14161f"]);
  const n = 18;
  const size = (2 * (L.r - 0.03)) / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const [u, v] = [(i + 0.5 - n / 2) * size, (j + 0.5 - n / 2) * size];
    if (Math.hypot(Math.abs(u) + size * 0.4, Math.abs(v) + size * 0.4) > L.r - 0.015 || (Math.abs(u) < size && Math.abs(v) < size)) continue;
    patch(part, "solar", on, oblong(u, v, size - 0.006, size - 0.006), shade(CELL, 0.7 + 0.6 * chance(i, j, 8)), 0.015);
  }
  patch(part, "soot", on, oblong(0, 0, 0.07, 0.1), BLACK, 0.017);
  const back = [[0.002, -0.13], [0.45, -0.115], [0.8, -0.08], [L.r - 0.05, -0.035], [L.r, -0.005]].map(([r, lift]) => lidRing(r, lift));
  skin(part, back, () => above, () => ["satin", SILVER]);
  strut(part, "white", lidRing(L.r, 0.004), 0.017, WHITE, 5);
  for (const [r, count] of [[0.62, 9], [0.93, 14]] as const) for (const a of round(count)) {
    const lift = r < 0.8 ? -0.101 : -0.058;
    const middle = on(r * Math.sin(a * RAD), r * Math.cos(a * RAD), lift);
    part.disc("engine-metal", middle, [0, 1, 2].map((k) => below[k] - above[k]) as unknown as V3, 0.055, "#8b8e93", { sides: 8 });
  }
  for (const x of [0.32, -0.32]) part.beam("satin", [x, L.y, -1.1], lidPoint(x, 0.12, -0.03), 0.08, 0.04, [1, 0, 0], STEEL);
}

function shut(part: Part): void {
  part.turn("satin", { segs: 36, profile: SHUT_AT, colour: SILVER });
  part.turn("white", { segs: 36, profile: [[L.r - 0.01, -0.004], [L.r + 0.012, 0], [L.r + 0.012, 0.036], [L.r - 0.01, 0.05]], colour: WHITE });
  for (const [r, y, count, lean] of [[0.62, 0.151, 9, 0.1], [0.92, 0.1075, 14, 0.2]] as const) for (const az of round(count)) part.disc("engine-metal", polar(r, y + 0.004, az), along([0, 1, 0], polar(1, 0, az), lean), 0.055, "#8b8e93", { sides: 8 });
}

/** A rail or a ramp: a flat channel with raised edges and a row of oval holes. */
function rail(part: Part, a: V3, b: V3, holes: number): void {
  const wide = S.rail.wide;
  const mid = between(a, b, 0.5);
  const long = Math.hypot(b[1] - a[1], b[2] - a[2]);
  const up: V3 = [0, Math.abs(b[2] - a[2]) / long, ((b[1] - a[1]) / long) * -Math.sign(b[2] - a[2])];
  part.beam("satin", a, b, wide, 0.02, [1, 0, 0], "#cfd1d4");
  for (const x of [1, -1]) part.beam("satin", along([a[0] + (x * wide) / 2, a[1], a[2]], up, -0.01), along([b[0] + (x * wide) / 2, b[1], b[2]], up, -0.01), 0.014, 0.06, [1, 0, 0], "#dcdee0");
  const run = [0, (b[1] - a[1]) / long, (b[2] - a[2]) / long] as V3;
  for (let i = 0; i < holes; i++) {
    const c = along(mid, run, ((i + 0.5) / holes - 0.5) * (long - 0.06));
    const half = (long / holes) * 0.3;
    for (const face of [1, -1]) part.flat("soot", [[-0.075, -0.5], [-0.045, -1], [0.045, -1], [0.075, -0.5], [0.075, 0.5], [0.045, 1], [-0.045, 1], [-0.075, 0.5]].map(([x, s]) => along(along([c[0] + x, c[1], c[2]], run, s * half), up, face * 0.0115)), "#33363a", [0, up[1] * face, up[2] * face]);
  }
}

function stage(part: Part): void {
  const { tank, drum, foot, rail: r, gas, bell } = S;
  const two = (y: number) => (y > tank.y + 0.06 ? OLIVE : "#bfc1c3");
  for (const x of [1, -1]) {
    for (const z of [1, -1]) part.ball("satin", [x * tank.x, tank.y, z * tank.z], tank.r, (_, y) => two(y), 16, { rows: [tank.y + 0.06] });
    const rows = Array.from({ length: 7 }, (_, j) => Array.from({ length: 25 }, (_, i): V3 => {
      const [a, waist] = [i * 15 * RAD, j === 0 || j === 6 ? drum - 0.05 : drum];
      return [x * tank.x + waist * Math.sin(a), tank.y + waist * Math.cos(a), ((j - 3) / 3) * (tank.z - 0.27)];
    }));
    skin(part, rows, (j) => [x * tank.x, tank.y, ((j - 2.5) / 3) * 0.65], (_j, _i, mid) => ["satin", two(mid[1])]);
    for (const z of [0.62, -0.62]) strut(part, "satin", Array.from({ length: 21 }, (_, i): V3 => [x * tank.x + (drum + 0.012) * Math.sin(i * 18 * RAD), tank.y + (drum + 0.012) * Math.cos(i * 18 * RAD), z]), 0.014, "#8f9297", 4);
    // the rail over them on its posts, and a ramp at each end
    rail(part, [x * r.x, r.y - 0.012, -r.half], [x * r.x, r.y - 0.012, r.half], 9);
    for (const z of [0.95, 0.35, -0.35, -0.95]) strut(part, "satin", [[x * (r.x - 0.06), r.y - 0.03, z], [x * 0.55, 0.99, z * 0.96]], 0.014, "#a5a8ac", 5);
    for (const z of [1, -1]) {
      const [top, end]: V3[] = [[x * r.x, r.y - 0.02, z * r.half], [x * r.x, 0.02, z * S.ramp]];
      const half = between(top, end, 0.5);
      rail(part, top, between(top, end, 0.485), 7);
      rail(part, between(top, end, 0.515), end, 7);
      for (const s of [0.09, -0.09]) strut(part, "engine-metal", [[half[0] + s - 0.02, half[1], half[2]], [half[0] + s + 0.02, half[1], half[2]]], 0.022, "#6d7075", 8);
      // the leg: a thick strut to the deck's corner and two thinner ones to the frame
      const pad: V3 = [x * foot.x, 0.14, z * foot.z];
      const corner: V3 = [x * 0.7, r.y - 0.07, z * 1.02];
      footpad(part, [pad[0], pad[2]], 0.03, foot.r, 0.05, "satin", "#a2a5a9", "#c9cbce", 16);
      part.turn("satin", { at: [pad[0], pad[2]], segs: 14, profile: [[0.001, 0], [0.06, 0], [0.1, 0.03]], colour: "#8f9297" });
      part.pipe("satin", [pad, between(pad, corner, 0.55)], 0.043, "#c4c6c9", 9);
      strut(part, "satin", [between(pad, corner, 0.55), corner], 0.03, "#d6d8da", 8);
      part.pipe("engine-metal", [between(pad, corner, 0.53), between(pad, corner, 0.58)], 0.049, "#7d8085", 9);
      for (const q of [[x * 0.64, 0.46, z * 0.62], [x * 0.2, 0.46, z * 1.08]] as V3[]) strut(part, "satin", [pad, q], 0.026, "#bcbfc2", 7);
      part.ball("engine-metal", pad, 0.05, "#85888d", 6);
    }
  }
  // the frame between the tanks and the engine under it
  for (const z of [0.62, -0.62, 1.08, -1.08]) strut(part, "satin", [[-0.66, 0.44, z], [0.66, 0.44, z]], 0.022, "#a5a8ac", 6);
  for (const x of [0.64, -0.64]) strut(part, "satin", [[x, 0.44, -0.64], [x, 0.44, 0.64]], 0.022, "#a5a8ac", 6);
  part.turn("satin", { segs: 20, profile: [[0.001, 0.4], [0.3, 0.42], [0.32, 0.5], [0.3, 0.62]], colour: "#8e9196" });
  nozzle(part, [0, 0], bell.from, bell.r, bell.to, "#3a3b40");
  for (const x of [0.36, -0.36]) jet(part, [x, 0.42, 0], [0, -1, 0], 0.06, 0.13, "#77797d");
  // gas balls, the control jets and the instruments at the ends
  for (const [x, y, z, size] of gas) {
    part.ball("satin", [x, y, z], size, x > 0.2 ? "#5d6a34" : "#8f8f8c", 12);
    strut(part, "engine-metal", [[x, y, z], [x * 0.7, y, z * 0.86]], 0.02, "#6d7075", 6);
  }
  for (const z of [1, -1]) {
    strut(part, "satin", [[-0.42, 0.99, z * 1.2], [-0.05, 1.03, z * 1.26], [0.4, 0.98, z * 1.2]], 0.012, "#d4d5d6", 5);
    for (const x of [0.86, -0.86]) for (const h of [0.02, -0.02]) jet(part, [x, 0.95 + h, z * 1.02], [Math.sign(x), h * 9, 0], 0.016, 0.07, "#8d9095");
    strut(part, "soot", [[0.02, 0.62, z * 1.44], [0.02, 0.8, z * 1.44]], 0.022, BLACK, 8);
  }
  strut(part, "satin", [[-0.42, 0.53, 1.36], [-0.42, 0.53, 1.1]], 0.03, "#8f9297", 8);
  part.pipe("satin", [[-0.42, 0.53, 1.36], [-0.42, 0.53, 1.38]], 0.2, "#c3c6ca", 18);
  part.disc("polished", [-0.42, 0.53, 1.3815], [0, 0, 1], 0.195, "#d2d5d9", { sides: 28 });
  for (let i = 0; i < 6; i++) strut(part, "white", [[-0.5 + i * 0.19, 0.99, -0.5 + 0.9 * chance(i, 3)], [-0.45 + i * 0.18, 1.04, 0.1], [-0.4 + i * 0.16, 0.98, 0.55 * chance(i, 5)]], 0.009, "#dcd8cc", 4);
}

const FROM = "The body's, the cameras' and the antennas' places are judged from photographs of Lunokhod 1 and Lunokhod 3 in museums. No name and no mark is drawn.";
export const LUNOKHOD: readonly Detail[] = [
  { file: "lunokhod-1-craft", title: "Lunokhod 1", changes: `Rossiyskaya Gazeta's height, widths and wheels, 1.92 m, 2.15 m over the top, 1.6 m over the wheels and wheels 510 mm across. ${FROM}`, make: rover },
  { file: "lunokhod-1-lid", title: "Lunokhod 1's lid, open", changes: `As wide as the body's sourced top and 4.42 m long with it when it lies flat; drawn ten degrees up, with solar cells inside, as photographs show it. ${FROM}`, make: lid },
  { file: "lunokhod-1-lid-shut", title: "Lunokhod 1's lid, shut", changes: `The same lid over the radiator, its convex back up. ${FROM}`, make: shut },
  { file: "lunokhod-1-stage", title: "Luna 17's landing stage", changes: `No page that was read gives its size: the deck, ${LUNA_17_DECK} m up, the tanks, the legs and the rails are measured on a Soviet drawing against the rover's sourced wheels. The fittings and the colours are judged from a photograph of a stage of the same kind in a museum. No name and no mark is drawn.`, make: stage },
];
