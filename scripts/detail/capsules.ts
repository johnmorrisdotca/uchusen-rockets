// Crew and cargo craft that fly to a station or the Moon, for the painted look: Orion, Starliner, Soyuz MS and Progress MS. Sizes are the sourced ones in src/data; what is judged from photographs says so.
import { ORION_LONG, ORION_WIDE } from "../../src/data/orion.ts";
import { PROGRESS_MS_CARGO, PROGRESS_MS_LONG, PROGRESS_MS_SPAN, PROGRESS_MS_WIDE } from "../../src/data/progressms.ts";
import { SOYUZ_MS_CABIN, SOYUZ_MS_LONG, SOYUZ_MS_SPAN, SOYUZ_MS_WIDE } from "../../src/data/soyuzms.ts";
import { STARLINER_HIGH, STARLINER_WIDE } from "../../src/data/starliner.ts";
import { ORION_AT, ORION_SLOPE, ORION_WINGS, orionWing, STARLINER_AT } from "../../src/model/capsules.ts";
import { bowl, cable, cross, decal, dots, type Hull, onHull, ring, round, thruster, tiles, unit, upright, wing } from "./craft.ts";
import { along, chance, type Part, polar, shade, type V3 } from "./kit.ts";
import { type Detail, mottle } from "./paint.ts";

/** The crew module in its silver tape, the white ring it stands on, ESA's service module and its four wings. Its cone, the ring's height, the body's 4.1 m, the wings' places and the bell are judged from Artemis I's own photographs; the tape's blue and violet are the colours it takes in them. */
function orion(part: Part): void {
  const R = ORION_WIDE / 2;
  const { foot, collar, seam, body, hip, tip, top } = ORION_AT;
  const cone = (y: number) => R - 0.02 - (y - seam) * ORION_SLOPE;
  const crew: Hull = [[cone(seam), seam], [cone(top), top], [cone(top) - 0.09, top + 0.08], [cone(top) - 0.35, top + 0.13], [0.001, ORION_LONG]];
  const rows = [seam + 0.45, seam + 0.95, seam + 2.02];
  const tape = ["#8b9aa6", "#7f99a6", "#93a2ad", "#8d8ea8", "#a4adb4", "#7aa5af", "#9599ab", "#9ba7ae", "#87a0a9"];
  part.turn("satin", { profile: crew, segs: 90, rows, colour: (az, y) => tape[Math.floor(chance(Math.floor(az / 4), rows.filter((v) => v < y).length) * tape.length)], tone: mottle(5, 0.16, 12, 0.5) });
  for (const y of [seam + 0.95, seam + 2.02]) ring(part, "steel", crew, y, 0.016, "#59656e", 72);
  for (const az of round(12, 6)) upright(part, "steel", crew, az, seam + 0.03, top, 0.014, "#59656e");
  for (const az of round(24, 2)) for (let y = seam + 0.12; y < top; y += 0.17) if (chance(az, y) > 0.45) dots(part, "white", crew, [az + (chance(y, az) - 0.5) * 3], y, 0.022, "#f4f7f8", 4);
  // the side the photographs show, and the same on the far side for the thrusters: ports low down, the windows above them, a plate and the dark port near the top
  for (const turn of [0, 180]) {
    decal(part, "satin", crew, { az: -31 + turn, y: seam + 0.65, wide: 0.52, tall: 0.36, round: 0.9, colour: "#6d7168", lift: 0.012 });
    for (const az of [-34.4, -27.6]) decal(part, "soot", crew, { az: az + turn, y: seam + 0.65, wide: 0.18, tall: 0.22, round: 1, colour: "#17181a", lift: 0.018 });
    for (const az of [10.5, 24.5]) {
      decal(part, "satin", crew, { az: az + turn, y: seam + 0.54, wide: 0.44, tall: 0.31, round: 1, colour: "#878b86", lift: 0.012 });
      decal(part, "satin", crew, { az: az + turn, y: seam + 0.55, wide: 0.24, tall: 0.2, round: 1, colour: "#c9ccc9", lift: 0.018 });
      decal(part, "soot", crew, { az: az + 1 + turn, y: seam + 0.55, wide: 0.11, tall: 0.18, round: 1, colour: "#17181a", lift: 0.024 });
    }
  }
  decal(part, "steel", crew, { az: 14, y: seam + 1.79, wide: 0.74, tall: 0.4, colour: "#5d6362", lift: 0.012 });
  for (const [az, y, wide, tall] of [[13.6, seam + 1.35, 0.42, 0.35], [35, seam + 1.44, 0.68, 0.62]] as const) {
    decal(part, "satin", crew, { az, y, wide: wide + 0.09, tall: tall + 0.09, round: 0.35, colour: "#737c80", lift: 0.018 });
    decal(part, "crystal", crew, { az, y, wide, tall, round: 0.4, colour: "#0b0f16", lift: 0.024 });
  }
  decal(part, "crystal", crew, { az: 0, y: seam + 2.27, wide: 0.29, tall: 0.42, round: 1, colour: "#0e1a22", lift: 0.018 });
  // the ring: its slots, its dark seams, and the slope under it down to the service module
  const band: Hull = [[R, collar + 0.04], [R, seam - 0.07]];
  part.turn("white", { profile: [[body + 0.02, collar - 0.42], [R - 0.03, collar - 0.03], [R - 0.03, collar], [R, collar + 0.04], [R, seam - 0.07]], colour: tiles("#dcdcd7", 45, [collar], 0.05, chance), segs: 72, cuts: round(8) });
  part.turn("engine-metal", { profile: [[R - 0.01, collar], [R + 0.018, collar + 0.02], [R - 0.01, collar + 0.05]], colour: "#33302c", segs: 72 });
  part.turn("white", { profile: [[R + 0.002, seam - 0.075], [R + 0.018, seam - 0.06], [R + 0.018, seam - 0.01], [cone(seam), seam]], colour: "#6d5745", segs: 72 });
  for (const az of round(60)) decal(part, "soot", band, { az, y: seam - 0.3, wide: 0.024, tall: 0.12, colour: "#3c3d3f", cols: 1 });
  for (const az of round(8)) upright(part, "white", band, az, collar + 0.08, seam - 0.09, 0.02, "#9a9b98");
  for (const az of round(8, 20)) part.boxes("engine-metal", R - 0.02, collar + 0.03, [az], 0.14, 0.16, 0.1, "#4d4f52");
  // the umbilical's cover, over the seam, with its rust-coloured edges
  part.fin("white", 33, [[R - 0.1, collar + 0.7], [R + 0.34, collar + 0.76], [R + 0.36, seam + 0.5], [R + 0.14, seam + 0.66], [1.95, seam + 0.7]], 0.82, "#dfdfda", 0.95);
  for (const s of [-1, 1]) part.beam("engine-metal", along(polar(R + 0.345, collar + 0.78, 33), polar(1, 0, 123), s * 0.38), along(polar(R + 0.366, seam + 0.48, 33), polar(1, 0, 123), s * 0.38), 0.03, 0.02, polar(1, 0, 123), "#a2542c");
  // ESA's service module: the smooth radiators and the lip
  const drum: Hull = [[body + 0.05, foot], [body + 0.05, foot + 0.24], [body, foot + 0.27], [body, collar - 0.4]];
  part.turn("white", { profile: drum, colour: tiles("#d0d0ca", 45, [], 0.05, chance), segs: 72, cuts: round(8, 22.5) });
  for (const az of round(8, 22.5)) upright(part, "white", drum, az, foot + 0.29, collar - 0.42, 0.02, "#97989a");
  for (const y of [2.1, 2.9, 3.5]) dots(part, "soot", drum, round(20, y * 30), y, 0.014, "#6d6d69", 4);
  for (const az of [-15, 15, 45, 75, 105, 135, 165, 195, 225, 255, 285, 315]) part.boxes("engine-metal", body, 2.98, [az], 0.09, 0.13, 0.13, "#a58d5e");
  // over each wing a pair of rails with a box at their top, and a camera at the ring's seam
  const slope: Hull = [[body + 0.02, collar - 0.42], [R - 0.03, collar - 0.03]];
  for (const az of ORION_WINGS) {
    for (const off of [-1.7, 1.7]) upright(part, "white", drum, az + off, foot + 0.6, collar - 0.55, 0.03, "#eceae4");
    part.boxes("white", body + 0.05, collar - 0.52, [az], 0.24, 0.2, 0.12, "#e4e3dd");
    part.boxes("engine-metal", R - 0.02, collar - 0.03, [az + 3], 0.2, 0.2, 0.14, "#6f7274");
    part.boxes("soot", R + 0.05, collar - 0.03, [az + 3], 0.09, 0.09, 0.02, "#17181a");
    part.beam("white", polar(R, collar + 0.1, az + 14), polar(R + 0.02, collar + 0.5, az + 14), 0.15, 0.09, polar(1, 0, az + 104), "#f0efea", 0.35);
  }
  // the fairings on the slope behind the ring, white with a pale plate, and the loops of cable beside them
  for (const az of [85, 265]) {
    const side = polar(1, 0, az + 90);
    part.beam("white", polar(body + 0.06, collar - 0.4, az), polar(R - 0.02, collar - 0.07, az), 0.78, 0.14, side, "#efeee9", 0.62);
    part.beam("satin", polar(body + 0.23, collar - 0.265, az), polar(R - 0.12, collar - 0.135, az), 0.27, 0.16, side, "#cfc6b0");
    cable(part, "engine-metal", slope, [[az + 12, collar - 0.32], [az + 15, collar - 0.14], [az + 17, collar - 0.3], [az + 20, collar - 0.12]], 0.012, "#a9a698", 0.02, 4);
    part.boxes("white", 2.28, collar - 0.2, [az + 18], 0.16, 0.14, 0.12, "#e6e5df");
  }
  // six pods in white blankets, each with four small thrusters
  for (const [az, y] of [[60, foot + 0.55], [60, collar - 0.72], [240, foot + 0.55], [240, collar - 0.72], [150, foot + 0.55], [330, foot + 0.55]] as const) {
    const side = polar(1, 0, az + 90);
    part.beam("silver-blanket", polar(body - 0.05, y, az), polar(body + 0.24, y, az), 0.4, 0.44, side, "#e2e2de", 0.8);
    for (const [u, v] of [[-1, 0.3], [1, 0.3], [-0.35, -1], [0.35, -1]] as const) thruster(part, along(along(polar(body + 0.18, y, az), side, u * 0.14), [0, 1, 0], v * 0.13), along(along(polar(0.55, 0, az), side, u), [0, 1, 0], v), 0.05, 0.16, "#8b8a85");
  }
  // the blanket at the base with its fasteners, and the dark well round the main engine
  part.turn("silver-blanket", { profile: [[0.92, foot + 0.04], [1.3, foot - 0.02], [body + 0.05, foot]], colour: "#dcdcd6", segs: 60, tone: mottle(9, 0.12, 20, 0.2) });
  part.turn("soot", { profile: [[0.001, foot + 0.4], [0.85, foot + 0.3], [0.92, foot + 0.04]], colour: "#33332f", segs: 30 });
  for (const r of [1.1, 1.42, 1.86]) for (const az of round(Math.round(r * 16), r * 9)) part.disc("soot", polar(r, foot - 0.03, az), [0, -1, 0], 0.017, "#4c4c4a", { sides: 4 });
  for (const az of round(9, 14)) part.boxes("white", body + 0.03, foot + 0.12, [az], 0.3, 0.17, 0.12, "#d8d8d3");
  // the engines: the big bell in the middle and eight small ones in pairs
  part.engine({ at: [0, 0], y: 0, exit: 0.58, length: 1.95, neck: 0.72, colour: "#8f908c", inside: "#494844", hoops: 0, pump: false, segs: 36 });
  part.turn("bell", { profile: [[0.575, 0], [0.605, 0.012], [0.575, 0.035]], colour: "#a6a7a2", segs: 36 });
  for (const mid of [15, 105, 195, 285]) for (const off of [-14, 14]) {
    const at = polar(1.56, foot + 0.02, mid + off);
    part.pipe("engine-metal", [at, along(at, [0, -1, 0], 0.12)], 0.12, "#8b7347", 8, 0.07);
    part.pipe("bell", [along(at, [0, -1, 0], 0.1), along(at, [0, -1, 0], 0.26), along(at, [0, -1, 0], 0.5)], 0.055, "#8a8b87", 12, 0.15);
    part.disc("soot", along(at, [0, -1, 0], 0.503), [0, -1, 0], 0.135, "#1b1b1b", { sides: 12 });
  }
  // the wings: dark cells on the lit side, orange wiring behind
  for (const az of ORION_WINGS) {
    const { o: root, u: out, v: up, w: lit } = orionWing(az);
    const y = root[1];
    const long = (tip - hip) / 3;
    part.beam("engine-metal", polar(body - 0.04, y, az), polar(body + 0.24, y, az), 0.34, 0.3, [0, 1, 0], "#c9cac6");
    for (const end of [-1, 1]) part.pipe("engine-metal", [polar(body + 0.22, y, az), along(root, up, end * 0.84)], 0.035, "#d4d5d1", 6);
    part.beam("engine-metal", along(root, up, -1), along(root, up, 1), 0.07, 0.07, out, "#c7c4b8");
    wing(part, { root, out, up, lit, long: tip - hip, chord: 2, panels: 3, cells: [12, 12], cell: "#141722", line: "#80684c", back: "#2b2020", gap: 0.07, rule: 0.014 });
    const wire = (u0: number, u1: number, v0: number, v1: number, colour: string) => part.flat("engine-metal", [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([a, b]) => along(along(along(root, out, a), up, b), lit, -0.034)), colour, lit.map((n) => -n) as unknown as V3);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) {
      const [u, v] = [i * long + 0.12, -0.86 + k * 0.42];
      wire(u, u + long - 0.24, v, v + 0.02, "#8f3a2c");
      wire(u + 0.1 + k * 0.38, u + 0.12 + k * 0.38, -0.9, 0.9, "#7c342a");
      wire(u + 0.2 + 0.36 * chance(i, k), u + 0.42 + 0.36 * chance(i, k), v + 0.1, v + 0.17, "#c4682f");
    }
  }
}

/** The crew module on its service module. The join is a little under half way up; that, the pods and the paint are judged from photographs taken from the station, and the base from Boeing's drawing. */
function starliner(part: Part): void {
  const R = STARLINER_WIDE / 2;
  const { join, rim, wide, neck, shelf } = STARLINER_AT;
  const hull: Hull = [[R, 0.1], [R, join]];
  const crew: Hull = [[wide, rim], [neck, shelf]];
  const at = (t: number) => rim + (shelf - rim) * t;
  const [skin, black] = ["#b3c1c5", "#141619"];
  // the base: solar cells round four abort engines
  part.turn("white", { profile: [[R * 0.96, 0.4], [R * 0.96, 0.1], [R, 0.1]], colour: "#bfbfba", segs: 72 });
  part.turn("solar", { profile: [[0.001, 0.36], [1.4, 0.36]], colour: (az) => (Math.floor(az / 7.5) % 2 ? "#1a2347" : "#222d58"), segs: 48 });
  part.turn("white", { profile: [[1.4, 0.35], [1.5, 0.35]], colour: "#c9c9c4", segs: 48 });
  part.turn("solar", { profile: [[1.5, 0.36], [R * 0.96, 0.36]], colour: (az) => (az % 60 < 2.6 ? "#c9c9c4" : Math.floor(az / 5) % 2 ? "#1a2347" : "#222d58"), cuts: round(6).flatMap((a) => [a, a + 2.5]), segs: 72 });
  for (const az of [30, -30, 150, 210]) {
    const [x, , z] = polar(1.86, 0, az);
    part.turn("white", { at: [x, z], profile: [[0.27, 0.345], [0.36, 0.345]], colour: "#c9c9c4", segs: 24 });
    part.engine({ at: [x, z], y: 0.13, exit: 0.26, length: 0.8, colour: "#8a5b40", inside: "#2b1d16", hoops: 0, pump: false, segs: 16 });
  }
  // the service module's white skin with its rows of vents, and the pierced ring
  part.turn("white", { profile: hull, segs: 72, cuts: round(12, 15), colour: tiles("#d9d8d0", 30, [1.74], 0.06, chance) });
  for (const y of [0.3, 0.68, 1.06, 1.44, 2.2]) dots(part, "soot", hull, round(48, y * 40), y, 0.022, "#4a4742", 5);
  for (const az of round(12, 15)) upright(part, "white", hull, az, 0.12, 1.72, 0.016, "#a5a49d");
  const pierced = R + 0.16;
  part.turn("soot", { profile: [[R - 0.01, 1.78], [pierced, 1.78], [pierced, 2.06], [R - 0.01, 2.06]], colour: black, segs: 72 });
  for (let row = 0; row < 3; row++) dots(part, "white", [[pierced, 1.7], [pierced, 2.1]], round(80, row * 2.25), 1.84 + row * 0.08, 0.046, "#d6d4c8", 5, 0.006);
  // the pods: a lower box, the dark ledge and a rounded head with two thrusters
  for (const az of round(4)) {
    const side = polar(1, 0, az + 90);
    part.fin("white", az, [[R - 0.05, 0.02], [R + 0.3, 0], [R + 0.33, 1.42], [R - 0.05, 1.42]], 0.74, "#dddcd4", 0.96);
    part.fin("soot", az, [[R - 0.05, 1.42], [R + 0.4, 1.42], [R + 0.4, 1.46], [R - 0.05, 1.46]], 0.78, "#1d1e20", 1);
    part.fin("white", az, [[R - 0.05, 1.46], [R + 0.33, 1.46], [R + 0.38, 1.86], [R + 0.33, 2.1], [R + 0.2, 2.26], [R - 0.05, 2.32]], 0.76, "#e0dfd7", 0.86);
    for (const s of [-1, 1]) part.disc("soot", along(polar(R + 0.366, 1.7, az), side, s * 0.075), polar(1, -0.12, az), 0.06, "#121212", { sides: 14 });
    part.disc("soot", along(polar(R + 0.332, 1.22, az), side, 0.12), polar(1, 0, az), 0.045, "#1a1a1a", { sides: 12 });
    for (const [y, s] of [[0.3, 1], [0.3, -1], [0.75, 1], [0.75, -1]] as const) part.beam("white", along(polar(R + 0.312, y, az), side, s * 0.17), along(polar(R + 0.32, y + 0.36, az), side, s * 0.17), 0.28, 0.012, side, "#cfcec5");
  }
  // the joint: a white shoulder, the bare metal ring and the capsule's black rim with its bolts
  part.turn("white", { profile: [[R, join], [R - 0.03, join + 0.06], [2.2, join + 0.08]], colour: "#e2e1da", segs: 72 });
  part.turn("steel", { profile: [[2.21, join + 0.08], [2.235, join + 0.12], [2.235, join + 0.16], [2.2, join + 0.19]], colour: "#a9acad", segs: 72 });
  part.turn("soot", { profile: [[2.2, join + 0.16], [2.215, join + 0.19], [wide, rim]], colour: black, segs: 72 });
  dots(part, "satin", [[2.215, join + 0.19], [wide, rim]], round(60), join + 0.245, 0.017, "#c7c9c9", 4, 0.006);
  // the capsule's blankets, in tiles
  const rows = [at(0.12), at(0.3), at(0.45), at(0.62), at(0.8), at(0.9)];
  part.turn("white", { profile: crew, rows, segs: 48, colour: tiles(skin, 7.5, rows, 0.07, (col, row) => chance(col, row, 3)) });
  for (const y of rows) ring(part, "white", crew, y, 0.012, "#9aa5a8");
  for (const az of round(24)) upright(part, "white", crew, az, at(0.01), at(0.62), 0.01, "#a4aeb1");
  // a black plate with bright bolts round it
  const plate = (az: number, y: number, across: number, tall: number) => {
    decal(part, "soot", crew, { az, y, wide: across, tall, round: 0.25, colour: black, lift: 0.014 });
    const deg = (u: number, h: number) => az + ((u / (wide - ((h - rim) / (shelf - rim)) * (wide - neck))) * 180) / Math.PI;
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
      const h = y + (s * (tall - 0.09)) / 2;
      dots(part, "satin", crew, [deg((i / 4 - 0.5) * (across - 0.12), h)], h, 0.011, "#b9bcbc", 4, 0.02);
      const v = y + (i / 4 - 0.5) * (tall - 0.2);
      dots(part, "satin", crew, [deg((s * (across - 0.08)) / 2, v)], v, 0.011, "#b9bcbc", 4, 0.02);
    }
  };
  const pad = (az: number, y: number, wide: number, tall: number) => decal(part, "white", crew, { az, y, wide, tall, round: 1, colour: "#ece9da", lift: 0.03 });
  for (const az of [17, -17]) {
    plate(az, at(0.16), 0.46, 0.5);
    for (const s of [-1, 1]) pad(az, at(0.16) + s * 0.11, 0.27, 0.17);
  }
  plate(0, at(0.15), 0.5, 0.4);
  for (const s of [-1, 1]) pad(s * 3.1, at(0.15), 0.17, 0.27);
  for (const az of [104, 256]) {
    plate(az, at(0.14), 0.42, 0.3);
    for (const s of [-1, 1]) pad(az + s * 2.7, at(0.14), 0.15, 0.17);
  }
  plate(-9, at(0.54), 0.46, 0.27);
  for (const s of [-1, 1]) pad(-9 + s * 3.8, at(0.54), 0.17, 0.16);
  // the big window
  plate(-34, at(0.42), 0.94, 0.78);
  decal(part, "crystal", crew, { az: -34, y: at(0.43), wide: 0.62, tall: 0.5, round: 0.2, colour: "#0c121c", lift: 0.022 });
  // the hatch: a black surround, the pale door, its dark porthole
  decal(part, "soot", crew, { az: 84, y: at(0.42), wide: 1.12, tall: 1.12, round: 0.5, colour: black, lift: 0.014, cols: 6 });
  decal(part, "white", crew, { az: 84, y: at(0.42), wide: 0.72, tall: 0.78, round: 0.35, colour: "#d3dadb", lift: 0.022, cols: 6 });
  decal(part, "soot", crew, { az: 82, y: at(0.4), wide: 0.46, tall: 0.52, round: 0.35, colour: "#1c1e21", lift: 0.03 });
  decal(part, "crystal", crew, { az: 82, y: at(0.4), wide: 0.26, tall: 0.26, round: 1, colour: "#0c121c", lift: 0.038, cols: 6 });
  cable(part, "engine-metal", crew, [[61, at(0.1)], [61.5, at(0.36)], [62, at(0.62)]], 0.022, "#3d4043", 0.09, 8);
  // slanted blue marks in a ring under the forward heat shield, left off round the hatch and the window
  for (const az of round(30, 6)) if ((az > 118 || az < 52) && (az < 306 || az > 340) && !(az > 340 && az < 358)) decal(part, "white", crew, { az, y: at(0.56), wide: 0.2, tall: 0.2, skew: -0.09, colour: "#3a86c0", lift: 0.012, cols: 2 });
  // the umbilical's cover, reaching over the joint beside the hatch
  for (const [thick, off] of [[0.5, 0], [0.4, 0.05]] as const) part.fin("white", 56, [[R - 0.05, 2.02 - off], [R + 0.18 + off, 2.06 - off], [R + 0.24 + off, join], [R + 0.2 + off, join + 0.24], [R + 0.04 + off, join + 0.5], [R - 0.16 + off, join + 0.66 + off], [1.98, join + 0.62 + off]], thick, "#d3d9d8", 0.9);
  // the docking ring, dark inside, and the nose cover swung open on its hinge
  part.turn("soot", { profile: [[neck, shelf], [neck, shelf + 0.04], [0.84, shelf + 0.1]], colour: "#232427", segs: 72 });
  part.turn("satin", { profile: [[0.84, shelf + 0.08], [0.82, STARLINER_HIGH - 0.02], [0.79, STARLINER_HIGH], [0.7, STARLINER_HIGH], [0.66, STARLINER_HIGH - 0.05], [0.64, shelf]], colour: "#a5a7a8", segs: 64 });
  part.turn("soot", { profile: [[0.64, shelf + 0.02], [0.001, shelf + 0.02]], colour: "#1b1c1e", segs: 48 });
  part.turn("engine-metal", { profile: [[0.4, shelf + 0.021], [0.42, shelf + 0.05], [0.36, shelf + 0.06], [0.001, shelf + 0.06]], colour: "#5e6163", segs: 32 });
  for (const az of round(3, 30)) part.fin("engine-metal", az, [[0.52, STARLINER_HIGH - 0.08], [0.66, STARLINER_HIGH - 0.08], [0.6, STARLINER_HIGH], [0.52, STARLINER_HIGH]], 0.3, "#c2c4c3", 0.9);
  for (const az of round(12, 12)) part.boxes("engine-metal", 0.83, STARLINER_HIGH - 0.1, [az], 0.07, 0.08, 0.05, "#4b4e51");
  const hinge = 227;
  const face = unit(along(polar(0.5, 0, hinge), [0, 1, 0], 0.87));
  const lid = polar(1.72, shelf - 0.18, hinge);
  part.pipe("satin", [along(lid, face, -0.09), along(lid, face, -0.03), along(lid, face, 0.02)], 0.66, "#8d9191", 40, 0.74);
  part.disc("engine-metal", along(lid, face, 0.023), face, 0.66, "#6f7475", { sides: 40 });
  part.disc("satin", along(lid, face, 0.026), face, 0.74, "#b3b6b5", { sides: 40, inner: 0.64 });
  part.disc("satin", along(lid, face, 0.028), face, 0.44, "#a2a6a6", { sides: 36, inner: 0.4 });
  const [u, v] = [polar(1, 0, hinge + 90), cross(face, polar(1, 0, hinge + 90))];
  for (const a of [0, 60, 120]) {
    const way = along(u.map((n) => n * Math.cos((a * Math.PI) / 180)) as unknown as V3, v, Math.sin((a * Math.PI) / 180));
    part.beam("satin", along(along(lid, face, 0.03), way, -0.42), along(along(lid, face, 0.03), way, 0.42), 0.022, 0.03, cross(face, way), "#aeb2b1");
  }
  for (const s of [-1, 1]) part.beam("engine-metal", along(polar(0.88, shelf + 0.02, hinge), u, s * 0.12), along(along(lid, face, 0), along(u.map((n) => n * s * 0.14) as unknown as V3, v, 0), 1).map((n, i) => (i === 1 ? shelf + 0.04 : n * 0.72)) as unknown as V3, 0.06, 0.05, u, "#5b5e60");
}

const CLOTH = "#424349";
const ORANGE = "#c4531d";

/** Four panels end to end on a frame, dark cells behind and an open truss in front. Their 1.25 m breadth, how high they stand and the small antenna at each tip are judged from photographs. */
function wings(part: Part, span: number, root: number): void {
  const [chord, y] = [1.25, 1.1];
  const long = span / 2 - root;
  for (const side of [1, -1]) {
    const out: V3 = [side, 0, 0];
    const at = (r: number, up: number, z = 0): V3 => [side * r, y + up, z];
    wing(part, { root: at(root, 0), out, up: [0, 1, 0], lit: [0, 0, -1], long, chord, panels: 4, cells: [6, 9], cell: "#1a1e2c", line: "#8d8c82", back: "#8c8775", gap: 0.09, rule: 0.02, thick: 0.03 });
    for (let i = 0; i < 4; i++) {
      const [a, b] = [root + (i * long) / 4 + 0.03, root + ((i + 1) * long) / 4 - 0.03];
      const mid = (a + b) / 2;
      const rod = (p: V3, q: V3, r = 0.017) => part.pipe("engine-metal", [p, q], r, "#c3c4c0", 3);
      for (const r of [a, b]) rod(at(r, -chord / 2, 0.035), at(r, chord / 2, 0.035), 0.026);
      for (const up of [-1, 1]) {
        rod(at(a, (up * chord) / 2, 0.035), at(b, (up * chord) / 2, 0.035), 0.022);
        rod(at(mid, (up * chord) / 2, 0.035), at(a, 0, 0.035));
        rod(at(mid, (up * chord) / 2, 0.035), at(b, 0, 0.035));
      }
      rod(at(a, 0, 0.035), at(b, 0, 0.035));
      // the strips between the cells, seen from behind
      for (let k = 1; k < 8; k++) part.flat("solar", [at(a + 0.03, chord * (k / 8 - 0.5) - 0.055, 0.017), at(b - 0.03, chord * (k / 8 - 0.5) - 0.055, 0.017), at(b - 0.03, chord * (k / 8 - 0.5) + 0.055, 0.017), at(a + 0.03, chord * (k / 8 - 0.5) + 0.055, 0.017)], "#6d6a5c", [0, 0, 1]);
    }
    for (const up of [-1, 1]) part.pipe("engine-metal", [at(root - 0.26, up * 0.2), at(root + 0.02, (up * chord) / 2)], 0.028, "#b9bab6", 6);
    const tip = at(span / 2 - 0.05, chord / 2);
    part.pipe("engine-metal", [tip, along(tip, [0, 1, 0], 0.18)], 0.018, "#d3d4d0", 6);
    part.egg("white", along(tip, [0, 1, 0], 0.24), [0.05, 0.08, 0.05], "#d9d9d4", 8, 6);
  }
}

/** The skirt, the white radiator and the engines in the base, which Soyuz and Progress share. */
function tail(part: Part, wide: number, r: number, edge: number): void {
  part.turn("soot", { profile: [[wide, 0], [wide, 0.1], [wide - 0.03, 0.13]], colour: "#1d1e20", segs: 72 });
  part.turn("white", { profile: [[wide - 0.03, 0.12], [r + 0.01, 0.52], [r + 0.01, edge]], colour: "#dedfdc", segs: 72, step: 0.12, tone: (_, y) => 0.95 + 0.05 * Math.sin(y * 52) });
  part.turn("soot", { profile: [[r * 0.94, 0.5], [wide - 0.04, 0.02], [wide, 0]], colour: "#4a4b4d", segs: 72 });
  part.turn("white", { profile: [[0.24, 0.44], [0.7, 0.4], [r * 0.95, 0.5]], colour: "#3b3c3f", segs: 48, tone: mottle(3, 0.3, 20, 0.2) });
  part.engine({ at: [0, 0], y: 0.02, exit: 0.21, length: 0.6, colour: "#6d6a66", hoops: 0, pump: false, segs: 24 });
  for (const az of round(4, 45)) thruster(part, polar(0.86, 0.42, az), [0, -1, 0], 0.07, 0.24, "#a4a6a6");
  const hull: Hull = [[wide - 0.03, 0.12], [r + 0.01, 0.52], [r + 0.01, edge]];
  for (const y of [0.3, 0.75, 1.05]) dots(part, "soot", hull, round(10, y * 50), y, 0.018, "#5a5a58", 6);
  for (const az of [-14, 120, 240]) {
    const { p, n } = onHull(hull, az, 0.62, 0);
    part.beam("white", along(p, n, -0.02), along(p, n, 0.12), 0.16, 0.26, polar(1, 0, az + 90), "#d2d3cf");
    thruster(part, along(p, n, 0.12), n, 0.05, 0.09, "#9da0a1");
  }
  for (const az of [38, 160, 290]) part.pipe("engine-metal", [polar(wide - 0.02, 0.05, az), polar(wide + 0.2, 0.16, az)], 0.012, "#9a9c9c", 5, 0.02);
}

/** The docking ring with the probe out, and what stands round it. The probe's length is measured on NASA's side drawing of Soyuz. */
function head(part: Part, hull: Hull, top: number): void {
  const low = top - 0.27;
  part.turn("white", { profile: [[0.74, low], [0.74, top - 0.09]], colour: "#3a3b3e", segs: 48 });
  part.turn("satin", { profile: [[0.73, top - 0.1], [0.745, top - 0.08], [0.745, top - 0.01], [0.73, top], [0.52, top], [0.5, top - 0.02]], colour: "#b3b5b5", segs: 64 });
  part.turn("soot", { profile: [[0.5, top - 0.02], [0.49, low], [0.001, low]], colour: "#1e1f21", segs: 40 });
  for (const az of round(24, 4)) part.disc("engine-metal", polar(0.67, top + 0.003, az), [0, 1, 0], 0.02, "#4c4e50", { sides: 6 });
  for (const az of round(4, 20)) part.beam("engine-metal", polar(0.6, top + 0.006, az - 7), polar(0.6, top + 0.006, az + 7), 0.05, 0.02, polar(1, 0, az), "#b8562a");
  for (const az of round(8, 10)) part.boxes("engine-metal", 0.73, top - 0.05, [az], 0.09, 0.07, 0.05, "#85888a");
  part.turn("satin", { profile: [[0.36, low], [0.34, top - 0.05], [0.15, top + 0.2], [0.07, top + 0.26], [0.001, top + 0.27]], colour: "#8f9294", segs: 32 });
  for (const az of round(8)) part.beam("satin", polar(0.37, top - 0.03, az), polar(0.15, top + 0.22, az), 0.075, 0.06, polar(1, 0, az + 90), "#cfd1d0", 0.6);
  part.pipe("satin", [[0, top + 0.24, 0], [0, top + 0.9, 0]], 0.034, "#c3c6c6", 12, 0.028);
  part.ball("satin", [0, top + 0.9, 0], 0.075, "#a9acac", 16);
  // white covers, a lens, a pale disc and a lamp on the shoulder
  const shoulder = top - 0.62;
  const can = (az: number, y: number, r: number, deep: number, wall: string, end: string, finish: "white" | "crystal" = "white") => {
    const { p } = onHull(hull, az, y);
    const way = unit(polar(0.6, 0.8, az));
    part.pipe("white", [along(p, way, -0.1), along(p, way, deep)], r, wall, 20);
    part.disc(finish, along(p, way, deep + 0.004), way, r * 0.86, end, { sides: 20 });
  };
  can(-50, shoulder + 0.02, 0.15, 0.13, "#c9cac6", "#e4e4de");
  can(-68, shoulder + 0.16, 0.13, 0.16, "#2d2e31", "#1a2530", "crystal");
  can(130, shoulder, 0.14, 0.12, "#c9cac6", "#e4e4de");
  can(40, shoulder + 0.1, 0.09, 0.12, "#2d2e31", "#ddd9b8");
  dots(part, "white", hull, [6], shoulder - 0.04, 0.13, "#cdbd92", 20, 0.03);
  for (const [az, y, w] of [[-14, shoulder + 0.1, 0.2], [24, shoulder - 0.02, 0.18], [-100, shoulder, 0.24], [158, shoulder - 0.1, 0.26], [212, shoulder, 0.22]] as const) part.boxes("white", 0.98 - (y - shoulder) * 0.4, y, [az], w, w * 0.9, 0.2, "#33353a");
  // the two dishes of the docking radar on their arms, and the small ones beside them
  for (const [az, from, to, r] of [[94, shoulder - 0.06, [1.86, shoulder + 0.32], 0.25], [180, shoulder + 0.05, [1.36, top + 0.18], 0.27]] as const) {
    const foot = onHull(hull, az, from).p;
    const end = polar(to[0], to[1], az);
    part.pipe("engine-metal", [foot, along(end, [0, -1, 0], 0.16), along(end, [0, -1, 0], 0.03)], 0.034, "#b4b6b4", 8);
    part.pipe("engine-metal", [along(end, [0, -1, 0], 0.12), along(end, [0, -1, 0], 0.01)], 0.08, "#8f9293", 12, 0.05);
    bowl(part, "white", end, [0, 1, 0], r, 0.09, "#cfcfc9", "#dadad5");
    part.pipe("engine-metal", [end, along(end, [0, 1, 0], 0.17)], 0.012, "#777a7b", 6, 0.03);
  }
  for (const az of [118, 232]) part.fin("white", az, [[0.72, top - 0.34], [1.12, top - 0.5], [1.18, top - 0.2], [0.76, top - 0.06]], 0.03, "#c9cac6", 1);
}

/** Small thrusters in a ring, a pair on each stand. */
function pairs(part: Part, r: number, y: number, azs: readonly number[]): void {
  for (const az of azs) {
    const side = polar(1, 0, az + 90);
    part.beam("engine-metal", polar(r - 0.05, y, az), polar(r + 0.09, y, az), 0.3, 0.16, side, "#5d6063");
    for (const s of [-1, 1]) thruster(part, along(polar(r + 0.08, y, az), side, s * 0.08), polar(1, 0, az + s * 12), 0.055, 0.1, "#b9bbba");
  }
}

/** Dark blankets drawn tight: fine folds that run up the hull. */
const folds = (seed: number, depth: number) => (az: number, y: number) => 1 + depth * (chance(Math.round((((az % 360) + 360) % 360) / 3.75), Math.floor(y / 1.9), seed) - 0.42);

/** The skirt at the foot and the probe up. The heights of the three modules are measured on the side drawing in NASA's guide of 2015; every fitting on them is judged from photographs. */
function soyuzMs(part: Part): void {
  const cabin = SOYUZ_MS_CABIN / 2;
  const low = SOYUZ_MS_LONG - 0.27;
  const mid: Hull = [[1.095, 1.26], [1.095, 2.3], [1.07, 2.44], [cabin, 2.56], [cabin, 2.74], [1.075, 3.1], [1.02, 3.5], [0.92, 3.86], [0.77, 4.15], [0.6, 4.33], [0.48, 4.41]];
  const front: Hull = [[0.48, 4.41], [0.64, 4.48], [0.88, 4.69], [1.03, 5], [cabin, 5.34], [cabin, 5.86], [1.05, 6.2], [0.93, 6.52], [0.75, low]];
  tail(part, SOYUZ_MS_WIDE / 2, 1.085, 1.27);
  part.turn("white", { profile: mid, colour: (_, y) => (y < 2.44 ? "#35363a" : CLOTH), segs: 96, tone: (az, y) => (y < 2.46 ? mottle(4, 0.3, 24, 0.4)(az, y) : folds(2, 0.9)(az, y)) });
  part.turn("white", { profile: front, colour: CLOTH, segs: 72, step: 0.28, tone: (az, y) => mottle(7, 0.3, 30, 0.6)(az, y) });
  decal(part, "white", [[1.095, 0.5], [1.095, 2]], { az: 2, y: 1.14, wide: 0.7, tall: 0.42, round: 0.5, colour: "#2b2c2f", lift: 0.012 });
  wings(part, SOYUZ_MS_SPAN, 1.32);
  head(part, front, SOYUZ_MS_LONG);
  // orange cables: down each side of the periscope and round the instrument section
  for (const way of [-1, 1]) cable(part, "white", mid, [[way * 5, 4.36], [way * 11, 4.05], [way * 13, 3.5], [way * 10, 2.95], [way * 14, 2.6]], 0.02, ORANGE, 0.012, 6);
  for (const path of [[[-62, 2.4], [-40, 2.4], [-40, 2.12], [-16, 2.12], [-16, 1.62], [22, 1.62], [22, 2.02], [58, 2.02], [58, 2.4]], [[100, 2.3], [140, 2.3], [140, 1.9], [215, 1.9], [215, 2.3], [250, 2.3]], [[-16, 1.62], [-16, 1.36], [18, 1.36], [18, 1.62]]] as const) cable(part, "white", mid, path, 0.013, ORANGE, 0.008, 5);
  ring(part, "engine-metal", mid, 2.47, 0.04, "#55585a");
  pairs(part, 1.09, 2.32, [-82, -34, 34, 82, 146, 214]);
  part.boxes("engine-metal", 1.09, 1.86, [30, 150, 205, 330], 0.24, 0.2, 0.08, "#4b4d51");
  for (const az of [48, -52]) decal(part, "engine-metal", mid, { az, y: 2.02, wide: 0.42, tall: 0.12, colour: "#8f9293", lift: 0.02 });
  // the descent module: a round window each side and the green periscope in front
  for (const az of [78, -78]) {
    decal(part, "satin", mid, { az, y: 3.84, wide: 0.36, tall: 0.38, round: 1, colour: "#b5b8b8", lift: 0.016, cols: 8 });
    decal(part, "crystal", mid, { az, y: 3.84, wide: 0.26, tall: 0.28, round: 1, colour: "#16202e", lift: 0.024, cols: 8 });
  }
  part.pipe("white", [polar(0.8, 3.45, 0), polar(1.22, 3.5, 0)], 0.13, "#2e3033", 16);
  part.pipe("white", [polar(1.2, 3.5, 0), polar(1.52, 3.55, 0)], 0.1, "#2f6b48", 14, 0.075);
  part.pipe("white", [polar(1.5, 3.42, 0), polar(1.54, 3.66, 0)], 0.11, "#347650", 14, 0.09);
  part.disc("crystal", polar(1.545, 3.68, 0), [0, 1, 0.1], 0.08, "#121a22", { sides: 14 });
  // the orbital module: its round hatch low on one side, a porthole and the belt
  decal(part, "white", front, { az: -14, y: 4.94, wide: 0.68, tall: 0.6, round: 1, colour: "#bfc1be", lift: 0.016, cols: 10 });
  decal(part, "white", front, { az: -14, y: 4.94, wide: 0.56, tall: 0.49, round: 1, colour: "#4b4d50", lift: 0.024, cols: 10 });
  part.boxes("white", 1.03, 4.98, [-14], 0.07, 0.16, 0.05, "#d6d7d3");
  decal(part, "satin", front, { az: 74, y: 5.5, wide: 0.3, tall: 0.3, round: 1, colour: "#a9acac", lift: 0.016, cols: 8 });
  decal(part, "crystal", front, { az: 74, y: 5.5, wide: 0.21, tall: 0.21, round: 1, colour: "#141d29", lift: 0.024, cols: 8 });
  for (const y of [5.32, 5.88]) ring(part, "white", front, y, 0.024, "#47494d");
  for (const az of round(18, 7)) dots(part, "white", front, [az + 6 * chance(az)], 5.95 + 0.35 * chance(az, 2), 0.014, "#c8c3a2", 5);
  for (const az of round(9)) part.boxes("engine-metal", 0.46, 4.42, [az * 1], 0.06, 0.12, 0.05, "#a85528");
}

/** The same tail, wings and docking end as Soyuz, with the tanks and the longer cargo module between them. The heights of the modules are judged from photographs that show it side on. */
function progressMs(part: Part): void {
  const cargo = PROGRESS_MS_CARGO / 2;
  const low = PROGRESS_MS_LONG - 0.27;
  const mid: Hull = [[1.095, 1.26], [1.095, 2.5], [1.08, 2.64], [cargo + 0.01, 2.76], [cargo + 0.01, 3.55], [1.06, 4.02], [0.96, 4.42], [0.94, 4.56], [0.94, 4.84]];
  const front: Hull = [[0.94, 4.84], [1.02, 4.95], [cargo - 0.01, 5.2], [cargo, 5.5], [cargo, 6], [1.05, 6.42], [0.92, 6.82], [0.75, low]];
  tail(part, PROGRESS_MS_WIDE / 2, 1.085, 1.27);
  part.turn("white", { profile: mid, colour: (_, y) => (y < 2.6 ? "#38393d" : "#404145"), segs: 96, tone: (az, y) => (y < 2.6 ? mottle(6, 0.3, 24, 0.4)(az, y) : folds(5, 0.6)(az, y)) });
  part.turn("white", { profile: front, colour: "#393a3e", segs: 72, step: 0.24, tone: (az, y) => mottle(8, 0.3, 24, 0.5)(az, y) });
  wings(part, PROGRESS_MS_SPAN, 1.32);
  head(part, front, PROGRESS_MS_LONG);
  for (const path of [[[-58, 2.56], [-20, 2.56], [-8, 2.3], [-8, 1.72], [14, 1.72], [14, 1.28]], [[-8, 2.24], [52, 2.24], [52, 2.56]], [[96, 2.4], [150, 2.4], [150, 1.6], [220, 1.6], [220, 2.4], [262, 2.4]]] as const) cable(part, "white", mid, path, 0.016, ORANGE, 0.01, 5);
  for (const y of [2.68, 4.5, 4.58]) ring(part, "white", mid, y, 0.02, y > 4 ? "#6b4032" : "#1f2022");
  pairs(part, 1.09, 2.36, [12, 78, -78, 144, 216]);
  // the tanks' module: thrusters, a pale box of instruments and a dark plate
  for (const az of [-38, -20, 160, 178]) {
    const { p, n } = onHull(mid, az, 2.92);
    thruster(part, along(p, n, -0.02), n, 0.07, 0.13, "#8b8374");
  }
  part.boxes("white", 1.11, 3.36, [-34], 0.26, 0.34, 0.2, "#dcdcd7");
  part.boxes("engine-metal", 1.11, 3.34, [-17, -8, 142], 0.17, 0.24, 0.17, "#8d8f8e");
  decal(part, "white", mid, { az: 32, y: 3.36, wide: 0.52, tall: 0.86, colour: "#28323e", lift: 0.014 });
  dots(part, "satin", mid, [6], 4.02, 0.06, "#5e6163", 12, 0.02);
  // the cargo module's two round covers, each in a ring of pale ties
  for (const y of [5.16, 6.2]) {
    decal(part, "silver-blanket", front, { az: -18, y, wide: 0.56, tall: 0.58, round: 1, colour: "#a9abab", lift: 0.018, cols: 10 });
    for (let i = 0; i < 20; i++) {
      const a = (i * Math.PI) / 10;
      dots(part, "white", front, [-18 + (Math.cos(a) * 0.32 * 180) / Math.PI / 1.08], y + Math.sin(a) * 0.32, 0.026, "#d8cf9e", 6, 0.02);
    }
  }
  for (const y of [5.02, 5.6, 6.3]) ring(part, "white", front, y, 0.02, "#4a4b4e");
  cable(part, "white", front, [[-52, 4.95], [-56, 5.2], [-52, 5.45]], 0.016, "#cfcfca", 0.1, 6);
  part.boxes("white", 1.08, 5.75, [70, 252], 0.2, 0.16, 0.14, shade("#dcdcd7", 0.95));
}

const NONE = "Drawn here from the sourced sizes and judged from photographs. No name, flag or mark is drawn.";
export const CAPSULES: readonly Detail[] = [
  { file: "orion-craft", title: "Orion with its European service module", changes: NONE, make: orion },
  { file: "starliner-craft", title: "Starliner", changes: NONE, make: starliner },
  { file: "soyuz-ms-craft", title: "Soyuz MS", changes: NONE, make: soyuzMs },
  { file: "progress-ms-craft", title: "Progress MS", changes: NONE, make: progressMs },
];
