// Luna 9 for the painted look: the station open on the Moon and the whole craft. The sizes are the sourced ones in src/data and the places are those of src/model/luna9.ts; the fittings and the colours are judged from photographs of Luna 9 and Luna 13.
import { LUNA_9_WIDE } from "../../src/data/luna9.ts";
import { spot } from "../../src/model/landerkit.ts";
import { FLIGHT_AT as F, STATION_AT as S } from "../../src/model/luna9.ts";
import { blanket, cable, cross, decal, dots, type Hull, onHull, ring, round, skin, upright } from "./craft.ts";
import { along, chance, type Part, polar, shade, type V3 } from "./kit.ts";
import { between, dish, jet, oblong, onBoard, patch, slab, strut } from "./landerkit.ts";
import type { Detail } from "./paint.ts";

const [FOIL, PALE, BROWN, STEEL, BLACK] = ["#d3d3d4", "#bccad3", "#4a3426", "#b9bcc0", "#1a1b1d"];
const [CREAM, BAG, WINDOW] = ["#e4d9b2", "#77726d", "#a8abaf"];
const RAD = Math.PI / 180;

/** A petal: a quarter of the shell that closed over the ball, turned out round its hinge until its tip nears the ground. */
function petal(part: Part, az: number, seed: number): void {
  const R = S.hinge;
  const turn = (135 + S.drop) * RAD;
  const at = (a: number, up: number, lift: number): V3 => {
    const r = R + lift;
    const [out, side, high] = [r * Math.cos(up) * Math.cos(a) - R, r * Math.cos(up) * Math.sin(a), r * Math.sin(up)];
    return spot(az, R + out * Math.cos(turn) + high * Math.sin(turn), side, S.hinge - out * Math.sin(turn) + high * Math.cos(turn));
  };
  const shell = (lift: number) => Array.from({ length: 9 }, (_, j) => Array.from({ length: 9 }, (_, i) => at((i / 4 - 1) * 43 * RAD, (j / 8) * 88 * RAD, lift)));
  const [inner, outer] = [shell(-0.004), shell(0.006)];
  const above = at(0, Math.PI / 4, -0.4);
  const below = at(0, Math.PI / 4, 0.4);
  skin(part, inner, () => below, (j, i) => ["white", shade(PALE, i === 0 || i === 7 || j === 0 ? 0.86 : 1)]);
  skin(part, outer, () => above, () => ["silver-blanket", shade(FOIL, 0.9)]);
  for (const i of [0, 8]) strut(part, "engine-metal", outer.map((row, j) => between(row[i], inner[j][i], 0.5)), 0.008, BROWN, 5);
  strut(part, "engine-metal", outer[0], 0.009, BROWN, 5);
  // stiffeners inside, rivets along the edge and the antenna's rod down the middle
  for (const i of [2, 6]) strut(part, "white", inner.slice(0, 7).map((row, j) => between(row[i], below, -0.012 - j * 0.0005)), 0.004, shade(PALE, 0.9), 4);
  for (const j of [3, 5]) strut(part, "white", inner[j].slice(1, 8).map((p) => between(p, below, -0.01)), 0.0035, shade(PALE, 0.9), 4);
  const spine = [0, 2, 4, 6, 8].map((j) => between(inner[j][4], below, -0.035));
  const tip = spot(az, LUNA_9_WIDE / 2, 0, 0.045);
  strut(part, "satin", [...spine, tip], 0.007, STEEL, 6);
  strut(part, "satin", [between(spine[4], tip, 0.45), tip], 0.013, "#8f9297", 8);
  part.beam("engine-metal", between(spine[4], outer[8][4], 0.4), between(spine[4], tip, 0.2), 0.04, 0.03, spot(az, 0, 1, 0), "#6d7075");
  // two hinges and their springs on the ball's band
  for (const side of [0.09, -0.09]) part.beam("engine-metal", spot(az, S.hinge - 0.02, side - 0.02, S.hinge), spot(az, S.hinge - 0.02, side + 0.02, S.hinge), 0.03, 0.03, [0, 1, 0], "#8d9096");
  strut(part, "white", [spot(az, 0.27, 0.05, 0.4), spot(az, 0.33, 0.06 + 0.02 * chance(seed), 0.35), spot(az, 0.4, 0.05, 0.26)], 0.0035, "#e8e6de", 4);
}

function station(part: Part): void {
  const r = S.r;
  const hull: Hull = Array.from({ length: 19 }, (_, i) => (i * 10 - 90) * RAD).map((a) => [Math.max(0.002, r * Math.cos(a)), r + r * Math.sin(a)] as const);
  blanket(part, "silver-blanket", hull, () => FOIL, 34, 0.045, 0.55, 4);
  part.band("steel", r - 0.002, r - 0.002, r + 0.026, 0.012, "#77797d", { segs: 32 });
  dots(part, "satin", [[r + 0.0105, r - 0.01], [r + 0.0105, r + 0.04]], round(24, 7), r + 0.012, 0.004, "#c5c7ca", 5, 0.001);
  S.petals.forEach((az, i) => {
    petal(part, az, i);
  });
  // the camera's turret: a flange, a window all round for the mirror and a white cap
  const { r: t, from, to } = S.turret;
  part.turn("silver-blanket", { segs: 18, profile: [[0.1, from - 0.005], [0.1, from + 0.008], [t, from + 0.012]], colour: "#c9cacc" });
  part.turn("satin", { segs: 18, profile: [[t, from], [t, from + 0.05]], colour: "#dfe0e0" });
  part.turn("gold-foil", { segs: 18, profile: [[t * 0.92, from + 0.05], [t * 0.92, to - 0.045]], colour: "#8d7a3c" });
  part.turn("white", { segs: 18, profile: [[t * 1.12, to - 0.045], [t * 1.12, to - 0.006], [t, to], [0.001, to]], colour: "#eceae4" });
  part.turn("white", { segs: 18, profile: [[0.001, to - 0.045], [t * 1.12, to - 0.045]].reverse() as [number, number][], colour: "#c9c7c0" });
  for (const az of round(4, 20)) strut(part, "satin", [polar(t * 0.95, from + 0.05, az), polar(t * 0.95, to - 0.045, az)], 0.0025, "#d5d6d8", 4);
  // the rods on their joints, each with a small chart that hangs on a cord
  for (const az of S.rods) {
    const [foot, top] = [spot(az, S.rod.from[0], 0, S.rod.from[1]), spot(az, S.rod.to[0], 0, S.rod.to[1])];
    const side = spot(az, 0, 1, 0);
    part.beam("satin", foot, along(top, [0, -1, 0], 0), 0.018, 0.005, side, "#d2d4d7", 0.55);
    part.beam("engine-metal", spot(az, 0.235, 0, 0.37), spot(az, 0.29, 0, 0.32), 0.05, 0.04, side, "#6f7277");
    strut(part, "engine-metal", [along(foot, side, -0.035), along(foot, side, 0.035)], 0.014, "#8a3f2b", 8);
    strut(part, "engine-metal", [along(spot(az, 0.2, 0, 0.42), side, -0.02), along(spot(az, 0.2, 0, 0.42), side, 0.02)], 0.022, BLACK, 10);
    const hook = between(foot, top, 0.62);
    strut(part, "white", [hook, along(hook, [0, -1, 0], 0.11)], 0.0018, "#e6e4dc", 3);
    const out = spot(az, 1, 0, 0);
    for (const face of [1, -1]) {
      const at = (u: number, v: number) => along(along(along(hook, side, u), [0, -1, 0], v), out, face * 0.001);
      for (const [k, colour] of ["#eceae4", BLACK].entries()) part.flat("white", [at(-0.018, 0.11 + k * 0.022), at(0.018, 0.11 + k * 0.022), at(0.018 - k * 0.012, 0.132 + k * 0.022), at(-0.018 + k * 0.012, 0.132 + k * 0.022)], colour, spot(az, face, 0, 0));
    }
  }
  // three pairs of flat mirrors, each pair folded like an open book
  for (const az of S.mirrors) {
    const mast = spot(az, 0.2, 0.09, 0.62);
    strut(part, "satin", [spot(az, 0.19, 0.09, 0.46), mast], 0.005, STEEL, 5);
    for (const side of [1, -1]) {
      const face = cross(spot(az + side * 24, 0, 1, 0), [0, 1, 0]);
      const at = (u: number, v: number): V3 => along([mast[0], mast[1] + v, mast[2]], spot(az + side * 24, 0, side, 0), u);
      part.flat("polished", [at(0, 0), at(0.038, 0), at(0.038, 0.085), at(0, 0.085)], "#dfe2e6", face);
      part.flat("steel", [at(0, 0), at(0.038, 0), at(0.038, 0.085), at(0, 0.085)], "#5d6064", [-face[0], 0, -face[2]]);
    }
  }
  // small instruments on the upper half
  for (const [az, y, size] of [[20, 0.47, 0.034], [115, 0.45, 0.04], [200, 0.48, 0.034], [300, 0.46, 0.04]] as const) {
    const out = Math.sqrt(r * r - (y - r) ** 2);
    part.beam("soot", spot(az, out - 0.02, 0, y - 0.012), spot(az, out + 0.03, 0, y + 0.012), size, size, [0, 1, 0], BLACK);
  }
  cable(part, "white", hull, [[30, 0.5], [70, 0.47], [110, 0.51], [160, 0.49]], 0.004, "#e2e0d8");
  cable(part, "white", hull, [[210, 0.5], [250, 0.47], [290, 0.5], [340, 0.48]], 0.004, "#e2e0d8");
}

/** A cream box with rounded edges: an open lid, ribs or a cross pressed into it. */
function box(part: Part, { at, facing, wide, tall, deep }: { at: V3; facing: V3; wide: number; tall: number; deep: number }, pressed: "cross" | "ribs" | "none"): void {
  const on = onBoard(at, facing);
  const cut = 0.025;
  const outline: [number, number][] = [[-wide / 2 + cut, -tall / 2], [wide / 2 - cut, -tall / 2], [wide / 2, -tall / 2 + cut], [wide / 2, tall / 2 - cut], [wide / 2 - cut, tall / 2], [-wide / 2 + cut, tall / 2], [-wide / 2, tall / 2 - cut], [-wide / 2, -tall / 2 + cut]];
  slab(part, "white", on, outline, -deep, 0, CREAM);
  slab(part, "white", on, outline.map(([u, v]) => [u * 1.04, v * 1.04]), -deep * 0.62, -deep * 0.55, shade(CREAM, 0.94));
  const line = (a: readonly [number, number], b: readonly [number, number]) => part.beam("white", on(a[0], a[1], 0.002), on(b[0], b[1], 0.002), 0.012, 0.01, [0, 0, 1], shade(CREAM, 1.05));
  if (pressed === "cross") for (const s of [1, -1]) line([-wide * 0.42, s * tall * 0.42], [wide * 0.42, -s * tall * 0.42]);
  if (pressed === "ribs") for (const u of [-0.3, -0.1, 0.1, 0.3]) line([u * wide, -tall * 0.36], [u * wide, tall * 0.36]);
  for (const s of [1, -1]) for (const v of [-0.3, -0.1, 0.1, 0.3]) part.beam("white", on((s * wide) / 2, v * tall, -deep * 0.1), on((s * wide) / 2, v * tall, -deep * 0.5), 0.012, 0.01, [0, 1, 0], shade(CREAM, 0.97));
}

function flight(part: Part): void {
  // the engine's lip and the cone over it: a cream frame with bright windows
  part.turn("satin", { segs: 32, profile: [[0.13, 0], [0.14, 0.004], [0.14, 0.05], [0.185, 0.06]], colour: "#4b4c50" });
  part.turn("soot", { segs: 32, profile: [[0.12, 0.2], [0.13, 0]], colour: "#15140f" });
  part.turn("soot", { segs: 32, profile: [[0.001, 0.2], [0.12, 0.2]].reverse() as [number, number][], colour: "#0c0b0a" });
  const cone: Hull = F.cone;
  part.turn("white", { segs: 40, profile: cone, colour: CREAM });
  for (const [y0, y1] of [[0.085, 0.285], [0.31, 0.45], [0.475, 0.6]]) for (const az of round(18, 10)) {
    const y = (y0 + y1) / 2;
    decal(part, "foil", cone, { az, y, wide: (0.185 + ((y - 0.06) * 0.225) / 0.58) * 20 * RAD - 0.026, tall: y1 - y0, colour: shade(WINDOW, 0.85 + 0.25 * chance(az, y0 * 90)), round: 0.12, lift: 0.004, cols: 1 });
  }
  part.turn("soot", { segs: 40, profile: [[0.41, 0.64], [F.belt.r, F.belt.from], [F.belt.r, F.belt.to]], colour: "#17181a" });
  part.band("white", F.belt.r, 0.745, 0.785, 0.014, CREAM, { segs: 40 });
  for (const az of round(16, 11)) part.beam("soot", polar(0.482, 0.65, az), polar(0.482, 0.74, az), 0.012, 0.012, polar(1, 0, az + 90), "#2b2c2f");
  // the ring-shaped tank under its straps
  part.turn("satin", { segs: 40, profile: F.tank, colour: "#c6c9cd" });
  for (const az of round(12, 15)) for (const side of [-3.4, 0, 3.4]) strut(part, "satin", [0.86, 0.94, 0.98, 1.07].map((y) => onHull([...F.tank, [0.31, 1.09]], az + side, y, 0.004).p), 0.011, "#a9acb1", 4);
  part.turn("soot", { segs: 36, profile: [[0.33, 0.985], [0.29, 1.1]], colour: "#232326" });
  part.turn("satin", { segs: 36, profile: [[0.315, 1.06], [0.315, 1.12], [0.3, 1.14]], colour: "#b8bbbf" });
  part.turn("white", { segs: 36, profile: [[0.3, 1.14], [0.3, 1.3], [0.27, 1.32], [0.27, 1.54], [0.31, 1.56], [0.31, 1.61], [F.drum.r, 1.62]], colour: CREAM });
  for (const az of round(24)) part.disc("soot", polar(0.3115, 1.585, az), polar(1, 0, az), 0.013, "#121212", { sides: 6 });
  // the control section, its gas bottles and the collar with its holes
  part.turn("satin", { segs: 36, profile: [[F.drum.r, F.drum.from], [F.drum.r, F.drum.to]], colour: "#c9ccd0" });
  part.band("white", F.drum.r, F.drum.to - 0.03, F.drum.to, 0.01, CREAM, { segs: 36 });
  for (const az of F.bottles) part.egg("satin", spot(az, 0.315, 0, 1.76), [0.09, 0.085, 0.09], "#d4d6da", 10, 6);
  part.turn("white", { segs: 36, profile: [[F.drum.r, F.drum.to], [0.255, 1.935], [0.255, 1.985], [0.275, 1.99], [0.275, 2.02], [0.24, 2.022]], colour: CREAM });
  for (const az of round(30)) part.disc("soot", polar(0.2565, 1.96, az), polar(1, 0, az), 0.011, "#151413", { sides: 6 });
  part.turn("soot", { segs: 36, profile: [[0.262, 2.02], [0.25, 2.06]], colour: "#1b1a19" });
  // the grey cover over the airbags, laced up its four seams
  blanket(part, "foam", F.cover, () => BAG, 32, 0.085, 0.24, 9);
  for (const az of [0, 90, 180, 270]) {
    upright(part, "foam", F.cover, az, 2.1, 2.3, 0.012, shade(BAG, 0.55));
    upright(part, "foam", F.cover, az, 2.3, 2.52, 0.012, shade(BAG, 0.55));
    upright(part, "foam", F.cover, az, 2.52, 2.64, 0.012, shade(BAG, 0.55));
    for (let y = 2.1; y < 2.62; y += 0.055) decal(part, "foam", F.cover, { az, y, wide: 0.045, tall: 0.008, colour: shade(BAG, 1.35), cols: 1, lift: 0.009 });
  }
  ring(part, "foam", F.cover, 2.1, 0.014, shade(BAG, 0.6), 44);
  // the boxes: two star trackers' sides to the front, the radar to the rear
  const [tracker, ribbed, eye, radar] = F.boxes;
  box(part, tracker, "cross");
  box(part, ribbed, "ribs");
  box(part, eye, "none");
  box(part, radar, "cross");
  const slit = onBoard(tracker.at, tracker.facing);
  part.beam("soot", slit(0.0, 0.24, 0.008), slit(0.15, 0.1, 0.008), 0.03, 0.008, [0, 0, 1], BLACK);
  const lens = onBoard(eye.at, eye.facing);
  part.pipe("satin", [lens(0.03, 0.02, 0), lens(0.03, 0.02, 0.05)], 0.075, "#c3c6ca", 20);
  part.disc("polished", lens(0.03, 0.02, 0.051), [0, 0, 1], 0.07, "#b9bcc1", { sides: 20 });
  for (const a of [90, 210, 330]) part.disc("crystal", lens(0.03 + 0.032 * Math.cos(a * RAD), 0.02 + 0.032 * Math.sin(a * RAD), 0.053), [0, 0, 1], 0.021, "#101319", { sides: 12 });
  patch(part, "soot", lens, oblong(0.03, -0.1, 0.035, 0.13), BLACK, 0.003);
  part.pipe("satin", [[-0.3, 0.98, 0.42], [-0.3, 0.84, 0.44]], 0.062, "#b4b7bb", 16);
  part.pipe("white", [[0.06, 1.06, 0.46], [0.06, 0.95, 0.46]], 0.06, CREAM, 16);
  for (const [x, y] of [[0.3, 1.2], [0.3, 1.48], [-0.3, 1.2], [-0.3, 1.5]]) strut(part, "engine-metal", [[x * 0.55, y, 0.22], [x * 0.8, y, 0.34]], 0.014, "#77797d", 6);
  for (const x of [0.2, -0.1]) strut(part, "engine-metal", [[x, 1.38, -0.22], [x, 1.38, -0.34]], 0.02, "#77797d", 6);
  // the radar's dish opens downwards, with its feed in the middle
  const { at: d, r } = F.dish;
  dish(part, "white", d, [0, -1, 0], r, 0.075, shade(CREAM, 0.8), shade(CREAM, 0.95));
  part.turn("white", { at: [d[0], d[2]], segs: 18, profile: [[0.16, d[1] - 0.01], [0.1, d[1] + 0.08], [0.1, 1.17]], colour: CREAM });
  strut(part, "satin", [d, along(d, [0, -1, 0], 0.14)], 0.013, STEEL, 8);
  // gas balls and the small jets that turned the craft
  for (const [x, y, z, size] of [[0.36, 1.62, -0.34, 0.075], [-0.22, 1.6, -0.42, 0.07], [0.42, 1.62, 0.36, 0.07], [-0.44, 1.42, -0.2, 0.09]] as const) part.ball("satin", [x, y, z], size, "#d0d3d7", 12);
  for (const [x, y, z, way] of [[0.38, 1.27, -0.52, 1], [-0.42, 1.36, 0.42, -1]] as const) for (const h of [-0.035, 0, 0.035]) {
    strut(part, "satin", [[x - way * 0.08, y + h, z], [x + way * 0.05, y + h, z]], 0.014, STEEL, 8);
    jet(part, [x + way * 0.05, y + h, z], [way, h * 4, 0], 0.013, 0.05, "#9da0a5");
  }
  // an antenna like a thorn, and the four small engines on their arms
  strut(part, "satin", [[0.36, 1.33, 0.06], [0.44, 1.3, 0.06], [0.66, 1.08, 0.04]], 0.018, "#c4c6ca", 8, 0.003);
  for (const az of F.verniers) {
    const { out, y } = F.vernier;
    const [x, , z] = spot(az, out, 0, 0);
    for (const side of [0.05, -0.05]) strut(part, "soot", [spot(az, 0.47, side, 0.7), spot(az, out - 0.01, side * 0.3, y + 0.16)], 0.013, "#26272a", 6);
    part.turn("soot", { at: [x, z], segs: 14, profile: [[0.07, y + 0.035], [0.066, y + 0.08], [0.052, y + 0.125], [0.03, y + 0.155], [0.001, y + 0.165]], colour: "#17181a" });
    part.turn("white", { at: [x, z], segs: 14, profile: [[0.078, y], [0.07, y + 0.035]], colour: CREAM });
    part.turn("soot", { at: [x, z], segs: 14, profile: [[0.03, y + 0.1], [0.076, y]], colour: "#2a2826" });
  }
}

export const LUNA_9: readonly Detail[] = [
  { file: "luna-9-craft", title: "Luna 9, open on the Moon", changes: "Rostec's height with the rod antennas up and width with the petals open, 1.12 m and 1.6 m, and NASA's size for the ball, 58 cm; the petals, the rods, the mirrors, the camera's turret and the instruments judged from photographs of Luna 9 in black and white and of Luna 13 in colour; no names or marks.", make: station },
  { file: "luna-9-flight-craft", title: "Luna 9, in flight", changes: "NASA's height, 2.7 m; the station's cover, the control section, the boxes, the tanks, the engine's cone and the four small engines measured against it on photographs of the craft in the Memorial Museum of Cosmonautics; no names or marks.", make: flight },
];
