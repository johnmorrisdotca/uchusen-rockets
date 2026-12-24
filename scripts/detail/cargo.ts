// Cargo ships that flew to the space station, for the painted look: HTV, HTV-X, ATV and Cygnus. Sizes are the sourced ones in src/data; what is judged from photographs says so.
import { ATV_LONG, ATV_OUT, ATV_WIDE } from "../../src/data/atv.ts";
import { CYGNUS_LONG, CYGNUS_WIDE } from "../../src/data/cygnus.ts";
import { HTV_LONG, HTV_WIDE } from "../../src/data/htv.ts";
import { HTV_X_LONG, HTV_X_SPAN, HTV_X_WIDE } from "../../src/data/htvx.ts";
import { ATV_AT, ATV_TIP, ATV_WINGS, atvBreadth, CYGNUS_AT, HTV_AT, HTV_X_AT, htvXWing } from "../../src/model/cargo.ts";
import { blanket, bowl, cable, cross, decal, dots, type Hull, onHull, ring, round, thruster, unit, upright, wing } from "./craft.ts";
import { along, chance, type Finish, linear, type Part, polar, shade, type V3 } from "./kit.ts";
import { type Detail, mottle } from "./paint.ts";

const [COPPER, YELLOW, OLIVE] = ["#c07a2e", "#d59a24", "#7f7a22"];

/** An engine's bell with its mouth at `y`, dark inside. */
export function nozzle(part: Part, [x, z]: readonly [number, number], y: number, r: number, long: number, colour: string): void {
  part.turn("engine-metal", { at: [x, z], profile: [[r, y], [r * 0.86, y + long * 0.25], [r * 0.5, y + long * 0.62], [r * 0.34, y + long * 0.8], [r * 0.5, y + long]], colour, segs: 20 });
  part.turn("soot", { at: [x, z], profile: [[r * 0.4, y + long * 0.7], [r * 0.84, y + long * 0.24], [r, y]], colour: "#2a2826", segs: 20 });
}

/** A flat sheet facing `az`, `out` metres from the axis and `u` along it. */
function pane(part: Part, finish: Finish, az: number, out: number, u: number, y: number, wide: number, tall: number, colour: string): void {
  const n = polar(1, 0, az);
  const side = polar(1, 0, az + 90);
  const at = (i: number, j: number) => along(along(polar(out, y + (j * tall) / 2, az), side, u + (i * wide) / 2), n, 0);
  part.flat(finish, [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], colour, n);
}

/** Two small thrusters side by side on a stand. */
function pair(part: Part, hull: Hull, az: number, y: number, r: number, base: string, colour = "#2a2a2c"): void {
  const { p, n } = onHull(hull, az, y);
  const side = polar(1, 0, az + 90);
  part.beam("white", along(p, n, -0.03), along(p, n, 0.06), r * 5, r * 5, side, base);
  for (const s of [-1, 1]) thruster(part, along(along(p, n, 0.05), side, s * r * 1.2), n, r, r * 2.4, colour);
}

/** One of Kounotori's solar panels on its hull: dark cells, a few fine lines and the bright heads of its fasteners. */
function cells(part: Part, hull: Hull, az: number, y: number, wide: number, tall: number): void {
  decal(part, "solar", hull, { az, y, wide, tall, colour: "#17181c", lift: 0.022, cols: 2 });
  for (const t of [-0.25, 0, 0.25]) decal(part, "solar", hull, { az, y: y + t * tall, wide: wide * 0.94, tall: 0.01, colour: "#5a5d62", lift: 0.027, cols: 1 });
  for (const [u, v] of [[-0.3, -0.36], [0.3, -0.36], [-0.3, 0.36], [0.3, 0.36], [0.04, 0.02]] as const) dots(part, "white", hull, [az + (u * wide * 57.3) / hull[0][0]], y + v * tall, 0.024, "#c9cac6", 4, 0.03);
}

/** The panels stand on the side the photographs of its approach show; the other side is bare foil, with the open bay and the pallet in it. JAXA gives the four modules' lengths. */
function htv(part: Part): void {
  const R = HTV_WIDE / 2;
  const { foot, avionics, bay, cabin, shoulder, collar, low, high, half } = HTV_AT;
  const foil = mottle(3, 0.34, 9, 0.5);
  // the engines' end: a white dish with the round tank covers, the four engines and the slope up to the hull
  for (const az of round(4)) nozzle(part, [Math.sin((az * Math.PI) / 180) * 1.17, Math.cos((az * Math.PI) / 180) * 1.17], 0, 0.16, 0.62, "#77716a");
  part.turn("white", { profile: [[0.001, foot + 0.02], [1.58, foot + 0.02], [1.62, foot]], colour: "#c9cbc9", segs: 48, tone: mottle(4, 0.12, 10, 0.4) });
  for (const [r, count, big] of [[0.98, 4, 0.36], [0.42, 4, 0.2]] as const) for (const az of round(count, 45)) for (const [s, tone, lift] of [[1, "#8f9294", 0.004], [0.9, "#d6d7d4", 0.008]] as const) part.disc("white", polar(r, foot + 0.02 - lift, az), [0, -1, 0], big * s, tone, { sides: 20 });
  part.disc("engine-metal", [0, foot + 0.005, 0], [0, -1, 0], 0.09, "#5a5d60", { sides: 12 });
  const skirt: Hull = [[1.62, foot], [1.7, foot + 0.1], [2.13, avionics]];
  part.turn("white", { profile: skirt, colour: (az) => shade("#d9dad6", 0.9 + 0.1 * chance(Math.floor(az / 45))), segs: 48, step: 0.32, cuts: round(8), tone: mottle(6, 0.3, 20, 0.4) });
  for (const az of round(8)) upright(part, "white", skirt, az, foot + 0.12, avionics, 0.03, "#9da0a0");
  for (const az of round(48)) if (chance(az) > 0.22) decal(part, "engine-metal", skirt, { az, y: foot + 0.25, wide: 0.11, tall: 0.2, colour: "#4b545e", cols: 1 });
  for (const [az, y, wide, tall] of [[-68, 1.42, 0.86, 0.62], [68, 1.42, 0.86, 0.62], [-112, 1.42, 0.86, 0.62], [112, 1.42, 0.86, 0.62], [0, 1.5, 0.5, 0.4]] as const) {
    decal(part, "gold-foil", skirt, { az, y, wide: wide + 0.1, tall: tall + 0.1, colour: "#8f8433", lift: 0.012 });
    cells(part, skirt, az, y, wide, tall);
  }
  for (const az of round(4, 23)) {
    pair(part, skirt, az, 1.32, 0.07, "#dfe0dc", "#3a3734");
    pair(part, skirt, az + 6, 1.0, 0.055, "#b78a4a", "#3a3734");
  }
  // the avionics: silver sheets, solar panels, pale covers and the yellow-green foil round their edges
  const belt: Hull = [[2.16, avionics], [2.16, bay]];
  part.turn("satin", { profile: belt, colour: (az) => shade("#b3bac0", 0.86 + 0.22 * chance(Math.floor(az / 7.5))), segs: 48 });
  for (const az of round(48)) upright(part, "satin", belt, az, avionics + 0.12, bay - 0.1, 0.02, "#7e868c");
  for (const y of [avionics + 0.05, bay - 0.05]) part.turn("gold-foil", { profile: [[2.16, y - 0.05], [2.2, y], [2.16, y + 0.05]], colour: "#a39a2c", segs: 48, tone: mottle(9, 0.5, 40, 0.3) });
  for (const az of [-84, -66, -48, 48, 66, 84]) {
    decal(part, "gold-foil", belt, { az, y: 2.54, wide: 0.66, tall: 1.02, colour: "#8f8a2a", lift: 0.012 });
    cells(part, belt, az, 2.42, 0.58, 0.68);
  }
  for (const az of [-20, 20]) decal(part, "gold-foil", belt, { az, y: 2.54, wide: 0.34, tall: 1.1, colour: "#8f8a2a", lift: 0.014 });
  decal(part, "solar", belt, { az: 0, y: 2.54, wide: 1.1, tall: 0.98, colour: "#41556f", lift: 0.012 });
  for (const s of [-1, 1]) {
    part.boxes("white", 2.17, 2.44, [s * 7.5], 0.22, 0.24, 0.14, "#8b8064");
    decal(part, "soot", [[2.32, 2], [2.32, 3]], { az: s * 7.5, y: 2.44, wide: 0.13, tall: 0.14, colour: "#17181a", cols: 1 });
    for (const y of [2.12, 2.96]) decal(part, "white", belt, { az: s * 11, y, wide: 0.24, tall: 0.14, colour: "#dfe0dc", lift: 0.02 });
  }
  for (const az of [150, 163, 197, 210, 224, 136]) {
    decal(part, "gold-foil", belt, { az, y: 2.3, wide: 0.5, tall: 0.52, colour: "#9a8f2c", lift: 0.012 });
    decal(part, "white", belt, { az, y: 2.3, wide: 0.38, tall: 0.4, colour: "#e3e4e0", lift: 0.02 });
  }
  dots(part, "satin", belt, round(9, 100, 160), 2.86, 0.07, "#8d9398", 10, 0.014);
  // the open carrier: foil all round but for the bay
  const body: Hull = [[R, bay], [R, shoulder]];
  const skin = (y0: number, y1: number, arc?: readonly [number, number]) => part.turn("kapton", { profile: [[R, y0], [R, y1]], colour: COPPER, segs: arc ? 36 : 48, step: 0.6, tone: foil, ...(arc ? { arc } : {}) });
  skin(bay, low);
  skin(low, high, [180 + half, 540 - half]);
  skin(high, cabin);
  const [x, back] = [Math.sin((half * Math.PI) / 180) * R, -0.42];
  const edge = -Math.cos((half * Math.PI) / 180) * R;
  part.flat("kapton", [[-x, low, back], [x, low, back], [x, high, back], [-x, high, back]], "#3b2b1c", [0, 0, -1]);
  for (const s of [-1, 1]) part.flat("kapton", [[s * x, low, back], [s * x, low, edge], [s * x, high, edge], [s * x, high, back]], "#54381e", [-s, 0, 0]);
  const lip = [...Array(9)].map((_, i) => polar(R, 0, 180 - half + (i * half) / 4));
  for (const [y, up] of [[low, 1], [high, -1]] as const) {
    part.flat("kapton", [[-x, y, back], [x, y, back], ...lip.map((p): V3 => [p[0], y, p[2]])], "#6b4522", [0, up, 0]);
    cable(part, "kapton", body, [[180 - half, y], [180 + half, y]], 0.07, "#d08c3a", 0.01, 6);
  }
  for (const s of [-1, 1]) cable(part, "kapton", body, [[180 + s * half, low], [180 + s * half, high]], 0.07, "#d08c3a", 0.01, 6);
  // the pallet, slid in like a drawer: a pale box with a sloped top and the fixture the arm holds
  part.beam("white", [0, low + 0.2, -1.2], [0, low + 1.15, -1.2], 2.1, 1.3, [1, 0, 0], "#a9b0b5");
  part.flat("satin", [[-0.95, low + 1.15, -1.85], [0.95, low + 1.15, -1.85], [0.7, low + 2.05, -1], [-0.7, low + 2.05, -1]], "#aebfd0", [0, 0.6, -1]);
  for (const s of [-1, 1]) {
    part.flat("satin", [[s * 0.95, low + 1.15, -1.85], [s * 0.7, low + 2.05, -1], [s * 0.95, low + 1.15, -0.6]], "#8f979d", [s, 0.2, 0]);
    part.beam("satin", [s * 1.18, low + 0.05, -1.3], [s * 1.18, low + 2.2, -0.9], 0.14, 0.34, [1, 0, 0], "#d7d9d6");
    part.beam("engine-metal", [s * 0.62, low + 0.2, -1.88], [s * 0.62, low + 1.1, -1.88], 0.1, 0.05, [1, 0, 0], "#5e6367");
  }
  for (const [r, tone, lift] of [[0.27, "#9ea3a5", 0], [0.2, "#2d2f31", 0.012], [0.07, "#c9cbc9", 0.024]] as const) part.disc("satin", [0, low + 0.62, -1.87 - lift], [0, 0, -1], r, tone, { sides: 16 });
  for (const a of [0, 120, 240]) part.beam("satin", [0, low + 0.62, -1.89], [Math.sin((a * Math.PI) / 180) * 0.2, low + 0.62 + Math.cos((a * Math.PI) / 180) * 0.2, -1.89], 0.05, 0.02, [1, 0.3, 0], "#b9bcbd");
  // the cabin: rounded at the top, then the shallow cone and the hatch's ring
  const top: Hull = [[R, cabin], [R, shoulder], [R - 0.05, shoulder + 0.05], [1.25, collar], [1.13, collar + 0.06], [1.13, HTV_LONG - 0.08]];
  part.turn("kapton", { profile: top, colour: COPPER, segs: 64, step: 0.5, tone: foil });
  for (const y of [bay + 0.04, cabin, cabin + 1.12, shoulder]) ring(part, "kapton", [[R, bay], [R, shoulder + 0.1]], y, 0.07, "#e09a3a", 64, 0.03);
  for (const az of round(12, 8)) upright(part, "kapton", [[R - 0.05, shoulder + 0.05], [1.25, collar]], az, shoulder + 0.06, collar - 0.01, 0.025, "#8a5520");
  part.turn("satin", { profile: [[1.13, HTV_LONG - 0.09], [1.16, HTV_LONG - 0.07], [1.16, HTV_LONG - 0.01], [1.14, HTV_LONG], [0.98, HTV_LONG], [0.97, HTV_LONG - 0.2]], colour: "#b9bdbf", segs: 48 });
  part.turn("satin", { profile: [[0.97, HTV_LONG - 0.02], [0.93, HTV_LONG - 0.34], [0.001, HTV_LONG - 0.34]], colour: "#6d7173", segs: 32 });
  const hatch = round(4).flatMap((turn) => [15, 45, 75].map((az) => along(polar(0.24, HTV_LONG - 0.33, turn + az), polar(0.6, 0, turn + 45), 1)));
  part.flat("engine-metal", hatch, "#303234", [0, 1, 0]);
  for (const az of round(16)) part.beam("engine-metal", polar(0.14, HTV_LONG - 0.32, az), polar(0.56, HTV_LONG - 0.32, az), 0.045, 0.03, polar(1, 0, az + 90), "#7d8183", 1.6);
  part.disc("engine-metal", [0, HTV_LONG - 0.3, 0], [0, 1, 0], 0.13, "#8b8f91", { sides: 14 });
  // the solar panels: four rows on the carrier and two on the cabin, broken by the strips of bare foil the photographs show
  const step = 15;
  const rise = (cabin - bay - 0.2) / 4;
  part.turn("engine-metal", { profile: [[R + 0.012, bay + 0.1 + 2 * rise], [R + 0.012, cabin - 0.09]], colour: "#8a8374", segs: 18, arc: [-97, 97] });
  part.turn("engine-metal", { profile: [[R + 0.012, bay + 0.12], [R + 0.012, bay + 0.1 + 2 * rise]], colour: "#8a8374", segs: 12, arc: [-97, 22] });
  for (let row = 0; row < 4; row++) for (let k = -6; k <= 6; k++) if (row > 1 || k < 2) cells(part, body, k * step, bay + 0.12 + (row + 0.5) * rise, 0.555, rise - 0.035);
  for (let row = 0; row < 2; row++) for (let k = -6; k <= 6; k++) if (Math.abs(k) > 1) cells(part, body, k * step, cabin + 0.58 + row * 1.13, 0.52, 0.95);
  for (const y of [cabin + 0.58, cabin + 1.71]) decal(part, "solar", body, { az: 18, y, wide: 0.24, tall: 0.86, colour: "#3a3d42", lift: 0.022, cols: 1 });
  for (const az of [-3, 3]) for (let y = cabin + 0.2; y < shoulder - 0.3; y += 0.42) decal(part, "kapton", body, { az: az * (1 + chance(y)), y, wide: 0.4, tall: 0.3, colour: "#e3a548", lift: 0.012 + 0.02 * chance(y, az), skew: 0.1, cols: 1 });
  // thrusters in pairs round the cabin, single ones and small covers on the shoulder, and the dish low on one side
  for (const az of round(4)) pair(part, body, az, 8.2, 0.075, "#d9dbd8");
  const crown: Hull = [[R - 0.05, shoulder + 0.05], [1.25, collar]];
  for (const az of round(4, 0)) {
    const { p, n } = onHull(crown, az, shoulder + 0.1);
    part.beam("white", along(p, n, -0.03), along(p, n, 0.12), 0.24, 0.18, polar(1, 0, az + 90), "#bfc4c4");
    thruster(part, along(p, n, 0.12), n, 0.06, 0.12, "#2a2a2c");
  }
  for (const az of [70, 200, 292]) {
    const { p, n } = onHull(crown, az, collar - 0.12);
    part.beam("satin", along(p, n, -0.02), along(p, n, 0.16), 0.3, 0.22, polar(1, 0, az + 90), "#c5cbd0");
  }
  for (const az of [106, 122, 238, 254]) for (const y of [7.35, 8.3]) decal(part, "kapton", body, { az, y, wide: 0.12, tall: 0.5, colour: "#6d4a22", lift: 0.03, cols: 1 });
  for (const az of [128, 232]) cable(part, "engine-metal", body, [[az, 3.4], [az, 6.4]], 0.018, "#a9712f", 0.06, 5);
  const dish = polar(R + 0.12, 4.08, 57);
  part.pipe("white", [polar(R - 0.02, 4.08, 57), dish], 0.07, "#a7a9a6", 8);
  part.disc("white", dish, polar(1, 0, 57), 0.29, "#d3d4cf", { sides: 20 });
  part.disc("engine-metal", along(dish, polar(1, 0, 57), 0.006), polar(1, 0, 57), 0.1, "#77797a", { sides: 12 });
}

/** HTV-X with the hatch at its foot and the heat shields up, as JAXA draws it. The two heat shields and the white frame stand where the photographs of the first ship show them. */
function htvX(part: Part): void {
  const R = HTV_X_WIDE / 2;
  const { ring: base, cabin, waist, flange, deck, neck, wing: mid, chord, yoke } = HTV_X_AT;
  const foil = mottle(5, 0.34, 9, 0.5);
  // the hatch in its ring, and the foil collar round it
  part.turn("kapton", { profile: [[1.02, 0.03], [1.12, 0.05], [1.2, 0.14], [1.18, base]], colour: "#c8842a", segs: 48, step: 0.12, tone: mottle(8, 0.6, 30, 0.2) });
  part.turn("satin", { profile: [[0.915, 0.012], [0.93, 0], [1.03, 0], [1.05, 0.02], [1.05, 0.06]], colour: "#b9bdbf", segs: 48 });
  part.turn("engine-metal", { profile: [[0.001, 0.3], [0.89, 0.3], [0.915, 0.012]], colour: "#7b7052", segs: 32 });
  part.disc("engine-metal", [0, 0.285, 0], [0, -1, 0], 0.66, "#2c2e30", { sides: 8 });
  for (const az of round(16)) part.beam("engine-metal", polar(0.14, 0.275, az), polar(0.56, 0.275, az), 0.045, 0.02, polar(1, 0, az + 90), "#6d7072", 1.6);
  part.disc("engine-metal", [0, 0.262, 0], [0, -1, 0], 0.12, "#8b8f91", { sides: 14 });
  // the cabin: its flat foot, the white rim and the yellow foil
  part.turn("kapton", { profile: [[1.18, base + 0.02], [R - 0.06, base + 0.02]], colour: "#dca63a", segs: 48, step: 0.4, tone: foil });
  part.turn("white", { profile: [[R - 0.08, base + 0.02], [R - 0.07, base - 0.03], [R, base - 0.03], [R + 0.015, base], [R + 0.015, base + 0.07], [R, base + 0.09]], colour: "#dfe0dc", segs: 64 });
  const body: Hull = [[R, base + 0.08], [R, cabin]];
  const cone: Hull = [[R, cabin], [neck + 0.13, waist]];
  part.turn("kapton", { profile: body, colour: YELLOW, segs: 64, step: 0.45, tone: foil });
  part.turn("kapton", { profile: cone, colour: "#e0a62c", segs: 48, step: 0.35, tone: mottle(6, 0.44, 12, 0.4) });
  for (const y of [base + 0.36, cabin - 0.02]) ring(part, "kapton", [[R, base], [R, cabin + 0.1]], y, 0.05, "#e9b44a", 64, 0.018);
  for (const az of round(8, 22.5)) upright(part, "kapton", body, az, base + 0.4, cabin - 0.05, 0.02, "#8f6a1c");
  for (const az of [-30, 14, 32, 76, 180]) for (let y = 0.9; y < 2.6; y += 0.42) if (chance(az, y) > 0.35) decal(part, "kapton", body, { az: az + 3 * chance(y), y, wide: 0.22, tall: 0.05, colour: "#f0c04c", lift: 0.014, cols: 1 });
  // the dark sheets that run over the cone, and the small lit panels on the foot
  for (const az of [-40, 40, 140, 220]) {
    decal(part, "dark-foil", body, { az, y: 2.7, wide: 1.25, tall: 0.68, colour: "#232427", lift: 0.014 });
    decal(part, "dark-foil", cone, { az, y: (cabin + waist) / 2, wide: 1.1, tall: waist - cabin - 0.02, colour: "#34373b", lift: 0.014 });
  }
  for (const az of [200, 332]) part.beam("satin", polar(1.9, base + 0.005, az - 5), polar(1.9, base + 0.005, az + 5), 0.22, 0.03, polar(1, 0, az), "#a9b6bf");
  // the eight-sided service module: a sheet on each face, then its patches of silver, dark and olive foil
  const face = neck + 0.13;
  const side = 2 * face * Math.tan(Math.PI / 8);
  const tall = flange - waist;
  for (const az of round(8)) pane(part, "dark-foil", az, face, 0, waist + tall / 2, side, tall, "#6c6622");
  const patch = (az: number, u: number, y: number, w: number, h: number, colour: string, finish: Finish = "silver-blanket", lift = 0.012) => pane(part, finish, az, face + lift, u, y, w, h, colour);
  for (const az of [45, 135, 225, 315]) {
    patch(az, 0, waist + 1.95, side * 0.84, 1.3, "#93a2ac", "foil");
    for (const u of [-0.24, 0.24]) patch(az, u * 0.9, waist + 1.95, 0.02, 1.3, "#5c676e", "satin", 0.016);
    for (let k = 0; k < 6; k++) patch(az, 0, waist + 1.4 + k * 0.21, side * 0.84, 0.012, "#5c676e", "satin", 0.017);
    patch(az, 0, waist + 0.95, side * 0.9, 0.42, OLIVE, "gold-foil");
    patch(az, 0, waist + 0.4, side * 0.92, 0.72, "#c98b2c", "kapton");
    // the thrusters that take the place of the older ship's, in groups at the waist
    const n = polar(1, 0, az);
    const s = polar(1, 0, az + 90);
    for (const [u, y] of [[-0.42, 0.52], [-0.2, 0.52], [0.2, 0.52], [0.42, 0.52], [-0.42, 0.26], [0.42, 0.26]] as const) {
      const p = along(polar(face, waist + y, az), s, u);
      part.beam("white", p, along(p, n, 0.08), 0.16, 0.16, s, "#cfd1cd");
      thruster(part, along(p, n, 0.08), unit([n[0], 0.25 * Math.sign(y - 0.4), n[2]]), 0.055, 0.12, "#3a3734");
    }
  }
  for (const az of [90, 270]) {
    patch(az, 0, waist + 1.6, side * 0.8, 1.8, "#a5b0b8", "foil");
    patch(az, 0, waist + 0.35, side * 0.9, 0.6, OLIVE, "gold-foil");
  }
  patch(180, 0, waist + 1.9, side * 0.86, 1.4, "#26282b", "solar");
  for (let k = 0; k < 5; k++) patch(180, 0, waist + 1.3 + k * 0.28, side * 0.86, 0.014, "#5a5d62", "solar", 0.017);
  patch(180, 0, waist + 0.6, side * 0.9, 0.9, "#c98b2c", "kapton");
  patch(0, 0, waist + 1.95, side * 0.9, 1.4, "#83898b", "foil");
  for (const [u, y, w, h, tone, finish] of [[-0.42, 1.52, 0.36, 0.36, "#dcddd8", "white"], [-0.34, 2.05, 0.5, 0.52, "#1e2023", "solar"], [0.38, 2.36, 0.42, 0.36, "#2b2d30", "solar"], [0.36, 1.86, 0.52, 0.42, "#303338", "dark-foil"], [0.02, 1.6, 0.34, 0.24, "#22365a", "solar"], [0.44, 1.42, 0.3, 0.2, OLIVE, "gold-foil"], [-0.02, 2.5, 0.28, 0.16, OLIVE, "gold-foil"]] as const) patch(0, u, waist + y, w, h, tone, finish, 0.02);
  const box = (az: number, u: number, y: number, w: number, h: number, deep: number, colour: string) => {
    const p = along(polar(face, waist + y, az), polar(1, 0, az + 90), u);
    part.beam("white", p, along(p, polar(1, 0, az), deep), w, h, polar(1, 0, az + 90), colour);
    pane(part, "soot", az, face + deep + 0.004, u, waist + y, w * 0.62, h * 0.62, "#17181a");
  };
  for (const [az, u, y, s] of [[0, 0.36, 1.9, 0.2], [0, 0.12, 2.28, 0.16], [0, -0.1, 1.95, 0.16], [45, 0.5, 2.5, 0.14], [315, -0.5, 2.5, 0.14]] as const) box(az, u, y, s, s, 0.1, "#c7cac8");
  // the disc the station's arm holds, in its ruffle of foil
  const grip = polar(face + 0.1, waist + 0.4, 0);
  part.turn("kapton", { at: [0, 0], profile: [[face + 0.001, waist + 0.02], [face + 0.05, waist + 0.4], [face + 0.001, waist + 0.86]], colour: "#cc8a28", segs: 10, arc: [-20, 20], step: 0.2, tone: mottle(4, 0.6, 40, 0.2) });
  part.pipe("white", [polar(face, waist + 0.4, 0), grip], 0.31, "#d9dad5", 24);
  for (const [r, tone, lift] of [[0.29, "#e6e7e2", 0.004], [0.2, "#4a4d50", 0.01], [0.07, "#d9dad5", 0.016]] as const) part.disc("white", along(grip, [0, 0, 1], lift), [0, 0, 1], r, tone, { sides: 24 });
  for (const a of [0, 120, 240]) part.beam("white", along(grip, [0, 0, 1], 0.02), [Math.sin((a * Math.PI) / 180) * 0.2, waist + 0.4 + Math.cos((a * Math.PI) / 180) * 0.2, grip[2] + 0.02], 0.05, 0.02, [1, 0.3, 0], "#c7c8c3");
  // the crumpled flange and the deck behind it
  part.turn("kapton", { profile: [[face, flange - 0.04], [2.02, flange], [2.13, flange + 0.1], [2.1, flange + 0.22], [2.0, deck], [0.001, deck]], colour: "#d08c26", segs: 56, step: 0.3, tone: (az, y) => mottle(7, 0.5, 26, 0.2)(az, y) });
  for (const az of round(44)) if (chance(az, 5) > 0.3) part.boxes("kapton", 2.06, flange + 0.12, [az + 4 * chance(az)], 0.12, 0.2 + 0.1 * chance(az, 2), 0.1, chance(az, 3) > 0.5 ? "#e0a23a" : "#a9691c");
  // the wings: a green-gold frame with an open middle, then four panels
  for (const s of [1, -1]) {
    const u = htvXWing(s);
    const lit: V3 = [u[2] * -s, 0, u[0] * s];
    const at = (r: number, v: number, off = 0): V3 => [u[0] * r + lit[0] * off, mid + v, u[2] * r + lit[2] * off];
    const root = neck + 0.08;
    const long = HTV_X_SPAN / 2 / Math.cos(Math.PI / 6) - 0.02 - root - yoke;
    for (const v of [-1, 1]) part.beam("gold-foil", at(root, (v * chord) / 2 - v * 0.25), at(root + yoke, (v * chord) / 2 - v * 0.25), 0.5, 0.04, [0, 1, 0], "#7d7f2a");
    part.beam("gold-foil", at(root + yoke - 0.29, chord / 2 - 0.5), at(root + yoke - 0.29, -chord / 2 + 0.5), 0.58, 0.04, u, "#74782a");
    for (const r of [0.3, 0.8, 1.3]) for (const v of [-0.95, 0.95]) part.disc("white", at(root + r, v, 0.024), lit, 0.03, "#dfe0d8", { sides: 6 });
    wing(part, { root: at(root + yoke, 0), out: u, up: [0, 1, 0], lit, long, chord, panels: 4, cells: [2, 3], cell: "#2b1613", line: "#cf5a2e", back: "#c3c6c4", gap: 0.05, rule: 0.03, thick: 0.035 });
    const pitch = long / 4;
    for (let i = 0; i < 4; i++) {
      const from = root + yoke + i * pitch + 0.04;
      for (let k = 1; k < 12; k++) if (k % 4) part.flat("solar", [at(from, (k / 12 - 0.5) * chord - 0.006, 0.03), at(from + pitch - 0.08, (k / 12 - 0.5) * chord - 0.006, 0.03), at(from + pitch - 0.08, (k / 12 - 0.5) * chord + 0.006, 0.03), at(from, (k / 12 - 0.5) * chord + 0.006, 0.03)], "#7a3526", lit);
      for (const [a, v] of [[0.3, 0.84], [0.72, 0.5], [0.28, 0.12]] as const) part.disc("white", at(from + a * pitch, (v - 0.5) * chord, 0.034), lit, 0.032, "#d9dad4", { sides: 4 });
      // the back: a pale sheet with the dark traces of its wiring
      for (let k = 0; k < 6; k++) {
        const [a, v] = [chance(i, k), chance(k, i + 7)];
        part.flat("engine-metal", [at(from + a * pitch * 0.6, (v - 0.5) * chord * 0.9, -0.022), at(from + a * pitch * 0.6 + 0.5, (v - 0.5) * chord * 0.9, -0.022), at(from + a * pitch * 0.6 + 0.5, (v - 0.5) * chord * 0.9 + 0.03, -0.022), at(from + a * pitch * 0.6, (v - 0.5) * chord * 0.9 + 0.03, -0.022)], "#a5543a", [-lit[0], 0, -lit[2]]);
      }
    }
  }
  // two black heat shields, each a grid of nine pans, and between them the cargo deck's white frame
  for (const az of [45, -45]) {
    const n = polar(1, 0, az);
    const s = polar(1, 0, az + 90);
    const [w, h] = [1.38, HTV_X_LONG - deck - 0.02];
    const at = (i: number, j: number, off: number) => along(along([n[0] * 2.02, deck + 0.02 + j * h, n[2] * 2.02], s, (i - 0.5) * w), n, off);
    part.beam("soot", at(0.5, 0, 0), at(0.5, 1, 0), w, 0.05, s, "#232527");
    for (let i = 0; i <= 3; i++) {
      part.beam("soot", at(i / 3, 0, 0.05), at(i / 3, 1, 0.05), 0.035, 0.06, s, "#3a3c3f");
      part.beam("soot", at(0, i / 3, 0.05), at(1, i / 3, 0.05), 0.035, 0.06, [0, 1, 0], "#3a3c3f");
      for (let j = 0; j < 3; j++) if (i < 3) part.flat("engine-metal", [at(i / 3 + 0.04, j / 3 + 0.05, 0.028), at((i + 1) / 3 - 0.04, j / 3 + 0.05, 0.028), at((i + 1) / 3 - 0.04, (j + 1) / 3 - 0.05, 0.034), at(i / 3 + 0.04, (j + 1) / 3 - 0.05, 0.034)], chance(i, j) > 0.5 ? "#55595d" : "#44474b", n);
    }
    for (const i of [0.25, 0.75]) part.beam("engine-metal", at(i, 0.7, -0.03), [n[0] * 1.3 + s[0] * (i - 0.5) * w, deck, n[2] * 1.3 + s[2] * (i - 0.5) * w], 0.05, 0.05, s, "#8d9092");
  }
  part.beam("white", [0, deck, -0.1], [0, deck + 0.42, -0.1], 1.5, 1.6, [1, 0, 0], "#d3d4cf");
  part.flat("satin", [[-0.7, deck + 0.425, -0.85], [0.7, deck + 0.425, -0.85], [0.7, deck + 0.425, 0.65], [-0.7, deck + 0.425, 0.65]], "#a4a8a8", [0, 1, 0]);
  const [bars, z] = [[[-0.62, 0.42], [-0.62, 0.98], [-0.42, 1.18], [0.42, 1.18], [0.62, 0.98], [0.62, 0.42]], -0.95];
  bars.forEach(([x, y], i) => {
    const [nx, ny] = bars[(i + 1) % bars.length];
    part.beam("white", [x, deck + y, z], [nx, deck + ny, z], 0.1, 0.12, [0, 0, 1], "#e3e4df");
  });
  for (const x of [-0.62, 0.62]) part.beam("white", [x, deck, z], [x, deck + 0.45, z], 0.12, 0.12, [1, 0, 0], "#d9dad5");
}

const CLOTH = "#f1f1ea";

/** The white blankets, the smooth panels between them and the four wings. The heights are judged from photographs that show it side on. */
function atv(part: Part): void {
  const R = ATV_WIDE / 2;
  const { foot, bus, belt, carrier, shoulder, neck, wing: mid, chord, boom } = ATV_AT;
  // the engines' end: a shallow dish, four engines and the brown edge
  for (const az of round(4, 45)) nozzle(part, [Math.sin((az * Math.PI) / 180) * 1.25, Math.cos((az * Math.PI) / 180) * 1.25], 0, 0.15, foot + 0.12, "#8f8a78");
  part.turn("white", { profile: [[0.001, foot + 0.12], [0.8, foot + 0.1], [1.7, foot + 0.02], [1.84, foot]], colour: "#cfcabd", segs: 48, step: 0.4, tone: mottle(4, 0.26, 14, 0.4) });
  for (const az of round(4)) part.disc("white", polar(1.0, foot + 0.055, az), [0, -1, 0], 0.3, "#e3e2dc", { sides: 16 });
  const lower: Hull = [[1.84, foot], [2.0, foot + 0.16], [R - 0.07, bus], [R - 0.07, belt]];
  blanket(part, "white", lower, (_, y) => (y < foot + 0.17 ? "#b99d86" : y < bus ? "#e0d7ca" : CLOTH), 72, 0.34, 0.9, 2);
  for (const y of [bus, 1.55, 2.2]) ring(part, "white", lower, y, 0.022, "#a9aaa5", 64);
  for (const az of round(8, 10)) upright(part, "white", lower, az, bus, belt, 0.02, "#b1b2ad");
  // the smooth panels with their rows of small holes
  const plates: Hull = [[R - 0.03, belt], [R - 0.03, carrier]];
  part.turn("white", { profile: plates, colour: (az) => shade("#cfd2d3", 0.94 + 0.08 * chance(Math.floor(az / 30))), segs: 60, cuts: round(12) });
  for (const az of round(12)) upright(part, "white", plates, az, belt + 0.02, carrier - 0.02, 0.022, "#8e9295");
  for (const y of [belt + 0.02, (belt + carrier) / 2, carrier - 0.02]) ring(part, "white", plates, y, 0.03, "#9b9fa1", 60);
  for (const az of round(12, 15)) for (let i = -2; i <= 2; i++) for (const y of [0.18, 0.36, 0.7, 0.88]) dots(part, "soot", plates, [az + i * 4.6], belt + y, 0.012, "#5e6265", 3);
  for (const [az, y] of [[-16, 3.6], [22, 3.44], [14, 3.7], [196, 3.55]] as const) {
    const { p, n } = onHull(plates, az, y);
    part.pipe("white", [along(p, n, -0.02), along(p, n, 0.12)], 0.12, "#c9cac6", 14, 0.07);
    part.ball("white", along(p, n, 0.12), 0.07, "#e1e1dc", 10);
  }
  // the carrier in its blanket: seams, ties, and folds that run up it
  const drum: Hull = [[R, carrier], [R, shoulder]];
  const cone: Hull = [[R, shoulder], [2.2, 7.72], [1.98, 8.2], [1.72, 8.5], [1.45, 8.72], [1.1, 8.95], [0.98, neck]];
  blanket(part, "white", drum, () => CLOTH, 72, 0.34, 0.9, 5);
  blanket(part, "white", cone, () => CLOTH, 60, 0.28, 0.9, 6);
  for (const y of [carrier + 0.05, 4.4, 5.12, 6.6, shoulder]) ring(part, "white", drum, Math.min(y, shoulder - 0.02), 0.026, "#a5a6a1", 64);
  for (const az of round(8, 22)) upright(part, "white", drum, az, carrier + 0.08, shoulder - 0.05, 0.022, "#aeafaa");
  for (const az of round(8, 5)) cable(part, "white", cone, [[az, shoulder + 0.03], [az, 8.2], [az, 8.7]], 0.014, "#a5a49d", 0.006, 4);
  for (const y of [4.75, 5.5, 5.95, 6.3, 6.95, 7.3]) dots(part, "soot", drum, round(20, y * 40).map((az) => az + 5 * chance(az, y)), y, 0.016, "#8b8c88", 4);
  // the docking end: the neck, the dark ring and the probe out as far as NASA gives
  part.turn("white", { profile: [[0.98, neck], [0.86, neck + 0.12], [0.84, neck + 0.3]], colour: "#cfcdc4", segs: 40 });
  part.turn("satin", { profile: [[0.86, neck + 0.28], [0.9, neck + 0.34], [0.86, ATV_LONG - 0.12], [0.8, ATV_LONG - 0.04], [0.76, ATV_LONG], [0.52, ATV_LONG], [0.5, ATV_LONG - 0.02]], colour: "#3b3d42", segs: 48 });
  part.turn("soot", { profile: [[0.5, ATV_LONG - 0.02], [0.48, ATV_LONG - 0.3], [0.001, ATV_LONG - 0.3]], colour: "#1d1e20", segs: 32 });
  for (const az of round(16, 6)) part.disc("engine-metal", polar(0.66, ATV_LONG + 0.003, az), [0, 1, 0], 0.03, az % 4 < 2 ? "#a58c3e" : "#8b8f92", { sides: 6 });
  part.turn("satin", { profile: [[0.34, ATV_LONG - 0.3], [0.32, ATV_LONG - 0.06], [0.14, ATV_LONG + 0.16], [0.06, ATV_LONG + 0.2], [0.001, ATV_LONG + 0.21]], colour: "#9da1a4", segs: 24 });
  for (const az of round(6)) part.beam("satin", polar(0.35, ATV_LONG - 0.05, az), polar(0.14, ATV_LONG + 0.17, az), 0.08, 0.06, polar(1, 0, az + 90), "#d3d5d5", 0.6);
  part.pipe("satin", [[0, ATV_LONG + 0.18, 0], [0, ATV_OUT - 0.06, 0]], 0.03, "#c3c6c6", 10);
  part.ball("satin", [0, ATV_OUT - 0.06, 0], 0.058, "#a9acac", 12);
  // round the neck: the sensors in their covers, the covers over the front thrusters and the open foil of the star trackers
  for (const [az, y, w, h, deep, tone] of [[0, 8.62, 0.56, 0.52, 0.42, "#d3d1c8"], [30, 8.4, 0.3, 0.26, 0.2, "#cac8bf"], [150, 8.32, 0.4, 0.34, 0.26, "#d3d1c8"], [205, 8.32, 0.4, 0.34, 0.26, "#c7c5bd"], [178, 8.72, 0.4, 0.2, 0.2, "#dddbd2"], [262, 8.1, 0.36, 0.3, 0.2, "#cfcdc4"], [96, 8.05, 0.36, 0.3, 0.2, "#cfcdc4"]] as const) {
    const { p } = onHull(cone, az, y);
    const way = unit(polar(0.45, 0.9, az));
    part.beam("white", along(p, way, -0.2), along(p, way, deep), w, h, polar(1, 0, az + 90), tone);
    part.beam("soot", along(p, way, deep), along(p, way, deep + 0.01), w * 0.62, h * 0.6, polar(1, 0, az + 90), "#1d1e20");
  }
  for (const s of [-1, 1]) {
    const eye = along(onHull(cone, s * 5, 8.72).p, unit(polar(0.4, 0.9, 0)), 0.46);
    part.pipe("engine-metal", [along(eye, [0, 1, 0], -0.2), eye], 0.11, "#3a3c3f", 14);
    part.disc("crystal", along(eye, [0, 1, 0], 0.005), [0, 1, 0], 0.08, "#16202c", { sides: 12 });
  }
  for (const az of [310, 286]) {
    const { p, n } = onHull(cone, az, 7.95);
    part.beam("foil", along(p, n, -0.1), along(p, n, 0.26), 0.62, 0.44, polar(1, 0, az + 90), "#a9adb0", 1.25);
    part.beam("soot", along(p, n, 0.26), along(p, n, 0.27), 0.5, 0.36, polar(1, 0, az + 90), "#1a1b1d");
  }
  for (const [az, y] of [[68, 7.85], [112, 7.85], [248, 7.85], [20, 7.7]] as const) {
    const { p, n } = onHull(cone, az, y);
    part.beam("white", along(p, n, -0.06), along(p, n, 0.1), 0.3, 0.24, polar(1, 0, az + 90), "#bdbcb4");
    for (const s of [-1, 1]) thruster(part, along(along(p, n, 0.09), polar(1, 0, az + 90), s * 0.08), n, 0.055, 0.1, "#33312e");
  }
  // four groups of attitude engines low on the hull
  for (const az of round(4, 45)) {
    const out = polar(1, 0, az);
    const s = polar(1, 0, az + 90);
    const p = polar(R - 0.1, 1.15, az);
    part.beam("white", p, along(p, out, 0.2), 0.42, 0.56, s, "#c9c5ba");
    for (const [u, y, way] of [[-0.24, 0.12, [-1, 0.1]], [0.24, 0.12, [1, 0.1]], [-0.24, -0.14, [-1, -0.1]], [0.24, -0.14, [1, -0.1]], [0, -0.3, [0, -1]]] as const) thruster(part, along(along(along(p, out, 0.13), s, u), [0, 1, 0], y), unit([s[0] * way[0] + out[0] * 0.3, way[1], s[2] * way[0] + out[2] * 0.3]), 0.075, 0.17, "#3c3833");
  }
  // the boom that carries the antenna, on the front
  part.pipe("white", [polar(R - 0.02, 5.3, 0), polar(R + 0.12, 5.3, 0)], 0.09, "#c4c4be", 10);
  part.pipe("white", [polar(R + 0.1, 5.3, 0), polar(R + 2.1, 5.3, 0)], 0.034, "#cfcfca", 8);
  part.pipe("white", [polar(R + 2.1, 5.3, 0), polar(R + 2.26, 5.3, 0)], 0.055, "#dfdfda", 8);
  for (const az of ATV_WINGS) {
    const u = polar(1, 0, az);
    const v = atvBreadth(az);
    const n = cross(u, v);
    const lit = n[1] > 0 ? n : ([-n[0], -n[1], -n[2]] as V3);
    const at = (r: number, w: number, off = 0): V3 => [0, 1, 2].map((k) => u[k] * r + v[k] * w + lit[k] * off + (k === 1 ? mid : 0)) as unknown as V3;
    const long = ATV_TIP - boom;
    part.pipe("white", [polar(R - 0.12, mid, az), polar(R + 0.06, mid, az)], 0.16, "#d3d3cd", 12);
    part.beam("engine-metal", at(R, 0), at(boom - 0.1, 0), 0.09, 0.07, v, "#8a5a34");
    for (let r = R + 0.2; r < boom - 0.15; r += 0.22) part.beam("engine-metal", at(r, 0), at(r + 0.03, 0), 0.11, 0.09, v, "#b98350");
    part.beam("white", at(boom - 0.13, -0.32), at(boom - 0.13, 0.32), 0.12, 0.08, u, "#dcdcd6");
    wing(part, { root: at(boom, 0), out: u, up: v, lit, long, chord, panels: 4, cells: [1, 2], cell: "#17130f", line: "#b9683a", back: "#b7babb", gap: 0.09, rule: 0.02, thick: 0.03 });
    const pitch = long / 4;
    for (let i = 0; i < 4; i++) {
      const from = boom + i * pitch + 0.06;
      for (let k = 1; k < 10; k++) if (k !== 5) part.flat("solar", [at(from, (k / 10 - 0.5) * chord - 0.005, 0.024), at(from + pitch - 0.12, (k / 10 - 0.5) * chord - 0.005, 0.024), at(from + pitch - 0.12, (k / 10 - 0.5) * chord + 0.005, 0.024), at(from, (k / 10 - 0.5) * chord + 0.005, 0.024)], "#54301f", lit);
      for (const a of [0.14, 0.5, 0.86]) for (const w of [-0.32, 0.32]) part.flat("engine-metal", [at(from + a * pitch - 0.03, w * chord - 0.02, 0.028), at(from + a * pitch + 0.03, w * chord - 0.02, 0.028), at(from + a * pitch + 0.03, w * chord + 0.02, 0.028), at(from + a * pitch - 0.03, w * chord + 0.02, 0.028)], "#c8cac6", lit);
      if (i) for (const w of [-0.3, 0, 0.3]) part.beam("engine-metal", at(boom + i * pitch - 0.09, w * chord), at(boom + i * pitch + 0.09, w * chord), 0.09, 0.06, v, "#c0502a");
      // the back's wavy wires
      for (const w of [-0.3, -0.08, 0.16, 0.34]) for (let k = 0; k < 4; k++) {
        const [a, b] = [from + (k * (pitch - 0.12)) / 4, from + ((k + 1) * (pitch - 0.12)) / 4];
        const [p, q] = [w * chord + 0.03 * (k % 2), w * chord + 0.03 * ((k + 1) % 2)];
        part.flat("engine-metal", [at(a, p - 0.006, -0.018), at(b, q - 0.006, -0.018), at(b, q + 0.006, -0.018), at(a, p + 0.006, -0.018)], "#5b5f63", [-lit[0], -lit[1], -lit[2]]);
      }
    }
  }
}

/** The pale cargo module in its three bands, the dark service module with its boxes, and the two round arrays. The heights, the arrays and every fitting are measured or judged from photographs. */
function cygnus(part: Part): void {
  const R = CYGNUS_WIDE / 2;
  const { disc, join, shoulder, ring: base, aft, array, middle, arrayY } = CYGNUS_AT;
  // the aft disc in its crumpled dark foil, the engine and the fixture the arm holds
  part.turn("silver-blanket", { profile: [[0.001, disc + 0.05], [0.6, disc + 0.03], [aft - 0.09, disc + 0.02]], colour: "#4d5866", segs: 40, step: 0.2, tone: mottle(3, 0.7, 14, 0.25) });
  part.turn("engine-metal", { profile: [[aft - 0.09, disc + 0.02], [aft - 0.07, disc], [aft, disc], [aft + 0.02, disc + 0.03], [aft + 0.02, disc + 0.12], [aft - 0.04, disc + 0.15], [1.02, disc + 0.15]], colour: "#8d949b", segs: 48 });
  nozzle(part, [0, 0], 0, 0.17, disc + 0.06, "#4a4d52");
  const grip = polar(0.74, 0.08, 0);
  part.pipe("engine-metal", [[grip[0], disc + 0.05, grip[2]], grip], 0.27, "#5d6266", 24);
  for (const [r, tone, lift] of [[0.26, "#9aa0a3", 0.003], [0.18, "#33363a", 0.008], [0.06, "#b9bdbe", 0.014]] as const) part.disc("engine-metal", along(grip, [0, -1, 0], lift), [0, -1, 0], r, tone, { sides: 20 });
  for (const a of [0, 120, 240]) part.beam("engine-metal", along(grip, [0, -1, 0], 0.012), along(along(grip, [0, -1, 0], 0.012), polar(1, 0, a), 0.18), 0.045, 0.02, polar(1, 0, a + 90), "#a9aeb0");
  for (const az of round(12, 14)) part.boxes("engine-metal", aft, disc + 0.09, [az], 0.1, 0.09, 0.07, "#3a3d41");
  for (const [az, up] of [[150, -1], [210, -1], [35, -1], [325, -1]] as const) thruster(part, polar(aft - 0.02, disc + 0.06, az), polar(0.4, up, az), 0.05, 0.13, "#4a4d52");
  // the service module: dark foil drawn in at its waist, silver sheets and a crowd of boxes
  const core: Hull = [[1.13, disc + 0.14], [1.16, join - 0.42], [1.36, join - 0.18], [R - 0.03, join]];
  part.turn("silver-blanket", { profile: core, colour: (az, y) => (chance(Math.floor(az / 15), Math.floor(y / 0.3)) > 0.62 ? "#8b9197" : "#3b3e43"), segs: 48, step: 0.24, tone: mottle(8, 0.8, 20, 0.16) });
  for (const az of round(26)) {
    const [y, w, h, deep] = [disc + 0.3 + 0.62 * chance(az, 1), 0.16 + 0.24 * chance(az, 2), 0.14 + 0.2 * chance(az, 3), 0.07 + 0.14 * chance(az, 4)];
    if (Math.abs(((az + 90) % 180) - 0) < 12) continue;
    const tone = ["#c4c9cc", "#2b2d31", "#7b8288", "#1d1e21"][Math.floor(4 * chance(az, 5))];
    part.boxes(tone === "#c4c9cc" ? "satin" : "engine-metal", 1.13, y, [az], w, h, deep, tone);
    if (chance(az, 6) > 0.6) decal(part, "soot", [[1.14 + deep, 0], [1.14 + deep, 2]], { az, y, wide: w * 0.5, tall: h * 0.5, colour: "#101114", cols: 1 });
  }
  for (const az of [82, 98, 262, 278]) decal(part, "satin", [[1.16, 0], [1.16, 2]], { az, y: 0.78, wide: 0.42, tall: 0.62, colour: "#77705f", lift: 0.03 });
  for (const az of round(8, 11)) part.pipe("satin", [polar(1.2, disc + 0.16, az), polar(1.34, join - 0.24, az + 14 * (chance(az) > 0.5 ? 1 : -1))], 0.022, "#9da2a5", 5);
  for (const az of round(6, 28)) cable(part, "satin", [[1.2, 0], [1.2, 2]], [[az, 0.5], [az + 10, 0.62], [az + 14, 0.9], [az + 30, 1.0]], 0.012, "#c9ced1", 0.01, 4);
  // the pale antenna in its box, and the dark fins of the sensors
  part.beam("white", polar(1.12, 0.86, 26), polar(1.6, 0.94, 26), 0.56, 0.5, polar(1, 0, 116), "#c9c6b8", 1.1);
  part.beam("white", polar(1.6, 0.94, 26), polar(1.615, 0.94, 26), 0.46, 0.4, polar(1, 0, 116), "#e4e1d3");
  for (const az of [66, 118, 242, 298]) part.fin("engine-metal", az, [[1.2, 1.24], [1.58, 1.18], [1.6, 1.3], [1.32, 1.42]], 0.12, "#2a2c30", 0.7);
  // the cargo module: three bands, each of eight sheets with raised ribs, two of them plain
  const third = (shoulder - join) / 3;
  const drum: Hull = [[R, join], [R, shoulder]];
  part.turn("satin", { profile: drum, colour: (az, y) => shade("#aca99a", 0.95 + 0.09 * chance(Math.floor(az / 45), Math.floor((y - join) / third))), segs: 64, rows: [join + third, join + 2 * third], cuts: round(8) });
  for (let b = 0; b < 3; b++) {
    const y0 = join + b * third;
    ring(part, "foil", drum, y0 + (b ? 0 : 0.04), 0.075, "#c3c7ca", 64, 0.008);
    for (const az of round(8)) {
      upright(part, "satin", drum, az, y0 + 0.06, y0 + third - 0.05, 0.085, "#8b897d", 0.012);
      dots(part, "soot", drum, [az], y0 + third - 0.1, 0.026, "#33342f", 4, 0.02);
      const plain = az === 90 || az === 225;
      if (plain) for (let k = 1; k < 9; k++) decal(part, "satin", drum, { az: az + 22.5, y: y0 + (k * third) / 9, wide: 1, tall: 0.008, colour: "#8b897d", cols: 2 });
      else for (const t of [0.33, 0.71]) rib(part, R, az + 22.5, y0 + t * third, 1, 0.3, 0.03, "#b3b0a0");
      if (b === 0 && !plain) dots(part, "white", drum, [az + 15], y0 + 0.5 * third, 0.03, "#d9a05c", 8, 0.04);
    }
  }
  // the shoulder, its silver seam, and the hatch's ring
  const crown: Hull = [[R, shoulder], [R - 0.05, shoulder + 0.1], [1.14, base]];
  part.turn("satin", { profile: crown, colour: (az) => shade("#a39f8c", 0.94 + 0.1 * chance(Math.floor(az / 30), 4)), segs: 48, cuts: round(12) });
  ring(part, "foil", drum, shoulder - 0.04, 0.09, "#c3c7ca", 64, 0.012);
  for (const az of round(12)) upright(part, "satin", [[R - 0.05, shoulder + 0.1], [1.14, base]], az, shoulder + 0.11, base - 0.01, 0.03, "#7b7869");
  part.turn("satin", { profile: [[1.12, base - 0.01], [1.06, base + 0.02], [1.06, CYGNUS_LONG - 0.07], [1.09, CYGNUS_LONG - 0.05], [1.09, CYGNUS_LONG - 0.01], [1.07, CYGNUS_LONG], [0.95, CYGNUS_LONG], [0.94, CYGNUS_LONG - 0.2]], colour: "#aeb0aa", segs: 48 });
  part.turn("satin", { profile: [[0.945, CYGNUS_LONG - 0.02], [0.9, CYGNUS_LONG - 0.32], [0.001, CYGNUS_LONG - 0.32]], colour: "#6d7173", segs: 32 });
  part.disc("engine-metal", [0, CYGNUS_LONG - 0.31, 0], [0, 1, 0], 0.68, "#33363a", { sides: 8 });
  for (const az of round(16)) part.beam("engine-metal", polar(0.14, CYGNUS_LONG - 0.3, az), polar(0.56, CYGNUS_LONG - 0.3, az), 0.045, 0.03, polar(1, 0, az + 90), "#85898b", 1.6);
  for (const az of round(4, 10)) part.boxes("engine-metal", 1.05, CYGNUS_LONG - 0.12, [az], 0.3, 0.12, 0.09, "#777a78");
  for (const az of [60, 150, 240, 330]) part.boxes("satin", R - 0.02, shoulder - 0.2, [az], 0.22, 0.2, 0.1, "#77766c");
  // the arrays: ten folds of dark cells on orange film, the white pins round the middle and the pale bar
  for (const s of [1, -1]) {
    const at = (r: number, a: number, off: number): V3 => [s * (middle + r * Math.cos((a * Math.PI) / 180)), arrayY - off, r * Math.sin((a * Math.PI) / 180)];
    const edge = (a: number) => (array * Math.cos(Math.PI / 10)) / Math.cos(((((a % 36) + 36) % 36) - 18) * (Math.PI / 180));
    for (let i = 0; i < 10; i++) {
      const [a, b] = [i * 36, i * 36 + 36];
      part.flat("solar", [at(0, 0, 0), at(array, a, 0), at(array, b, 0)], "#7a4218", [0, -1, 0]);
      part.flat("solar", [at(0, 0, -0.012), at(array, a, -0.012), at(array, b, -0.012)], "#4a3220", [0, 1, 0]);
      for (const h of [0, 18]) {
        const [p, q] = [a + h + 0.55, a + h + 17.45];
        for (let k = 0; k < 6; k++) {
          const [r0, r1] = [0.34 + k * 0.109, 0.34 + (k + 1) * 0.109 - 0.005];
          const [lean, more] = [(5 - k) * (k < 2 ? 0.8 : 0.45), 0.2];
          part.flat("solar", [at(edge(p + lean) * r0, p + lean, 0.008), at(edge(p + lean) * r1, p + lean - more, 0.008), at(edge(q - lean) * r1, q - lean + more, 0.008), at(edge(q - lean) * r0, q - lean, 0.008)], k % 2 ? "#17110d" : "#1d1510", [0, -1, 0]);
        }
        part.disc("white", at(edge(a + h + 9) * 0.8, a + h + (h ? 3 : 15), 0.014), [0, -1, 0], 0.034, "#dcdcd4", { sides: 4 });
        part.disc("white", at(0.52, a + h + 4, 0.014), [0, -1, 0], 0.036, "#e3e0d3", { sides: 6 });
      }
      part.flat("solar", [at(0.1, a - 3, 0.012), at(0.1, a + 3, 0.012), at(array, a + 0.2, 0.012), at(array, a - 0.2, 0.012)], "#a55c22", [0, -1, 0]);
      part.beam("engine-metal", at(0.06, a, -0.03), at(array, a, -0.02), 0.03, 0.03, [0, 1, 0], "#2d2a28");
      part.beam("engine-metal", at(array, a, 0), at(array, b, 0), 0.02, 0.025, [0, 1, 0], "#6d4a30");
    }
    for (const a of [-13, 13]) for (let k = 0; k < 6; k++) part.disc("gold-foil", at(0.72 + 0.1 * (k % 3), a + (k < 3 ? -3.4 : 3.4), 0.018), [0, -1, 0], 0.052, "#d99a2c", { sides: 4 });
    part.beam("satin", at(0, 0, 0.03), at(array, 0, 0.03), 0.075, 0.05, [0, 0, 1], "#d3d5d3");
    part.beam("engine-metal", at(0, 0, 0.02), at(array, 180, 0.02), 0.05, 0.04, [0, 0, 1], "#7f868b");
    part.disc("engine-metal", at(0, 0, 0.05), [0, -1, 0], 0.09, "#5f6468", { sides: 10 });
    // the short lattice between the hull and the array
    const [from, to] = [aft - 0.05, middle - array + 0.02];
    for (const z of [-1, 1]) part.beam("gold-foil", [s * from, arrayY, z * 0.2], [s * to, arrayY, z * 0.06], 0.035, 0.05, [0, 0, 1], "#b98d34");
    for (let k = 0; k < 5; k++) {
      const [a, b] = [from + ((to - from) * k) / 5, from + ((to - from) * (k + 1)) / 5];
      const w = (x: number) => 0.2 - (0.14 * (x - from)) / (to - from);
      part.beam("gold-foil", [s * a, arrayY, (k % 2 ? 1 : -1) * w(a)], [s * b, arrayY, (k % 2 ? -1 : 1) * w(b)], 0.025, 0.03, [0, 0, 1], "#c99d3c");
    }
  }
}

/** A raised rib pressed in a sheet, its ends sloped in. */
function rib(part: Part, r: number, az: number, y: number, wide: number, tall: number, deep: number, colour: string): void {
  const half = (wide / 2 / r) * 57.3;
  // each row: how far up the rib, whether it stands proud, and which way its two sides lean
  const rows = [[-0.5, 0, -0.5], [-0.3, 1, -0.5], [-0.3, 1, 0], [0.3, 1, 0], [0.3, 1, 0.5], [0.5, 0, 0.5]] as const;
  const at = (k: number, i: number) => {
    const turn = az - half * (1 - 0.1 * rows[k][1]) * (1 - (2 * i) / 3);
    return { p: polar(r + (rows[k][1] ? deep : 0.003), y + rows[k][0] * tall, turn), n: unit(polar(1, rows[k][2], turn)), c: linear(rows[k][2] ? shade(colour, 0.93) : colour) };
  };
  for (const k of [0, 2, 4]) for (let i = 0; i < 3; i++) {
    part.tri("satin", at(k, i), at(k, i + 1), at(k + 1, i + 1));
    part.tri("satin", at(k, i), at(k + 1, i + 1), at(k + 1, i));
  }
  for (const s of [0, 3]) part.flat("satin", [at(0, s).p, at(1, s).p, at(3, s).p, at(5, s).p], "#6a685c", polar(1, 0, az + (s ? 60 : -60)));
}

const NONE = "Drawn here from the sourced sizes and judged from photographs. No name, flag or mark is drawn.";
export const CARGO: readonly Detail[] = [
  { file: "htv-craft", title: "HTV (Kounotori)", changes: NONE, make: htv },
  { file: "htv-x-craft", title: "HTV-X", changes: NONE, make: htvX },
  { file: "atv-craft", title: "ATV", changes: NONE, make: atv },
  { file: "cygnus-craft", title: "Cygnus, the longer form", changes: NONE, make: cygnus },
];
