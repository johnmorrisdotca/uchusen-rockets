// Shenzhou and Tianzhou, the ships that serve the Tiangong station, for the painted look. Sizes are the sourced ones in src/data; the heights and every fitting are measured or judged from the agency's photograph of the station of October 2023 and its two pictures of the ships.
import { SHENZHOU_CABIN, SHENZHOU_LONG, SHENZHOU_SPAN, SHENZHOU_WIDE } from "../../src/data/shenzhou.ts";
import { TIANZHOU_LONG, TIANZHOU_SPAN, TIANZHOU_TAIL, TIANZHOU_WIDE } from "../../src/data/tianzhou.ts";
import { SHENZHOU_AT, SHENZHOU_BELL, TIANZHOU_AT } from "../../src/model/shenzhou.ts";
import { nozzle } from "./cargo.ts";
import { blanket, bowl, cable, decal, dots, type Hull, onHull, ring, round, thruster, unit, upright, wing } from "./craft.ts";
import { along, type Finish, type Part, polar, shade, type V3 } from "./kit.ts";
import { type Detail, mottle } from "./paint.ts";

const [PALE, CLOTH, NAVY, BRONZE] = ["#ecece6", "#a9a8a3", "#18233f", "#c98a22"];

/** The docking ring both ships carry, and its three petals that lean inward from the ring. */
function dock(part: Part, r: number, low: number, face: number, top: number, metal: string, petal: string, turn: number): void {
  const inner = r - 0.17;
  part.turn("satin", { profile: [[r - 0.01, face - 0.08], [r + 0.015, face - 0.05], [r + 0.015, face - 0.01], [r - 0.01, face], [inner + 0.01, face], [inner, face - 0.02]], colour: metal, segs: 48 });
  part.turn("soot", { profile: [[inner, face - 0.02], [inner - 0.02, low], [0.001, low]], colour: "#2a2b2e", segs: 32 });
  for (const az of round(18, 5)) part.disc("white", polar(r - 0.08, face + 0.004, az), [0, 1, 0], 0.018, "#d9dad6", { sides: 5 });
  for (const az of round(3, turn)) {
    const side = polar(1, 0, az + 90);
    part.beam("engine-metal", polar(inner - 0.05, face - 0.16, az), polar(inner - 0.24, top, az), 0.66, 0.035, side, petal, 0.5);
    part.beam("engine-metal", polar(inner - 0.12, face + 0.02, az), polar(inner - 0.16, top - 0.1, az), 0.05, 0.07, side, shade(petal, 0.6));
    part.beam("engine-metal", polar(0.12, low + 0.06, az + 60), polar(inner - 0.06, face - 0.1, az + 60), 0.12, 0.08, polar(1, 0, az + 150), "#6f7275");
  }
  for (const az of round(6, turn + 30)) part.boxes("engine-metal", r + 0.005, face - 0.1, [az], 0.07, 0.09, 0.05, "#808386");
}

interface Place {
  readonly wing: number;
  readonly chord: number;
  readonly root: number;
}

/** The two wings, lit from the front: dark cells, the pale edges between panels and the small pale clips on them, on a yoke of rods. */
function wings(part: Part, span: number, at: Place, r: number, panels: number, halves: number, clips: readonly (readonly [number, number])[], plate: boolean): void {
  const long = span / 2 - at.root;
  const half = at.chord / 2;
  for (const side of [1, -1]) {
    const out: V3 = [side, 0, 0];
    const p = (x: number, up: number, z = 0): V3 => [side * x, at.wing + up, z];
    wing(part, { root: p(at.root, 0), out, up: [0, 1, 0], lit: [0, 0, 1], long, chord: at.chord, panels, cells: [halves, 1], cell: NAVY, line: "#8f949b", back: "#4d4a45", gap: 0.05, rule: 0.02, thick: 0.03 });
    const pitch = long / panels;
    const lit = (x: number, y: number, w: number, h: number, lift: number, finish: Finish, colour: string) => part.flat(finish, [p(x - w / 2, y - h / 2, lift), p(x + w / 2, y - h / 2, lift), p(x + w / 2, y + h / 2, lift), p(x - w / 2, y + h / 2, lift)], colour, [0, 0, 1]);
    for (let i = 0; i < panels; i++) {
      const mid = at.root + (i + 0.5) * pitch;
      for (let k = 1; k < 12; k++) lit(mid, (k / 12 - 0.5) * at.chord, pitch - 0.1, 0.008, 0.022, "solar", "#33415f");
      for (const [a, b] of clips) lit(mid + a * pitch, b * at.chord, 0.1, 0.055, 0.03, "white", "#d5d6d1");
      if (i) for (const up of [-1, 1]) part.beam("engine-metal", p(at.root + i * pitch - 0.05, up * (half - 0.05)), p(at.root + i * pitch + 0.05, up * (half - 0.05)), 0.09, 0.06, [0, 1, 0], "#b9bbb8");
    }
    const [hinge, bar] = [r + 0.1, at.root - 0.05];
    part.pipe("engine-metal", [p(r - 0.06, 0), p(hinge, 0)], 0.1, "#8b8e90", 12, 0.07);
    for (const up of [-1, 1]) part.pipe("engine-metal", [p(hinge, up * 0.05), p(bar, up * (half - 0.03))], 0.022, "#7b7e81", 6);
    part.pipe("engine-metal", [p(bar, -half + 0.02), p(bar, half - 0.02)], 0.022, "#a9acab", 6);
    if (plate) part.beam("white", p(hinge + 0.2, 0), p(bar - 0.03, 0), 0.62, 0.02, [0, 1, 0], "#dcddd8");
    else part.pipe("engine-metal", [p(hinge, 0), p(bar, 0)], 0.018, "#8b8e90", 6);
  }
}

/** Two small engines side by side on a foil pad, opening out from the hull. */
function twins(part: Part, hull: Hull, az: number, y: number, pad: string, colour: string, finish: Finish = "engine-metal", size = 1): void {
  const { p, n } = onHull(hull, az, y);
  const side = polar(1, 0, az + 90);
  for (const s of [-1, 1]) {
    const foot = along(p, side, s * 0.13 * size);
    part.beam(finish, along(foot, n, -0.03), along(foot, n, 0.09 * size), 0.17 * size, 0.2 * size, side, pad, 0.8);
    thruster(part, along(foot, n, 0.08 * size), unit(along(n, [0, 1, 0], 0.25)), 0.055 * size, 0.13 * size, colour);
  }
}

/** A box on a hull. */
function box(part: Part, finish: Finish, hull: Hull, az: number, y: number, wide: number, tall: number, deep: number, colour: string, taper = 1): V3 {
  const { p, n } = onHull(hull, az, y);
  part.beam(finish, along(p, n, -0.05), along(p, n, deep), wide, tall, polar(1, 0, az + 90), colour, taper);
  return along(p, n, deep);
}

/** A round window in its rim. */
function port(part: Part, hull: Hull, az: number, y: number, r: number, rim: string): void {
  decal(part, "satin", hull, { az, y, wide: r * 2.7, tall: r * 2.7, round: 1, colour: rim, lift: 0.014, cols: 8 });
  decal(part, "crystal", hull, { az, y, wide: r * 2, tall: r * 2, round: 1, colour: "#10151c", lift: 0.022, cols: 8 });
}

function shenzhou(part: Part): void {
  const { foot, skirt, green, collar, seam, top, neck, sill, shoulder, crown, face, r } = SHENZHOU_AT;
  const [wide, cabin] = [SHENZHOU_WIDE / 2, SHENZHOU_CABIN / 2];
  // the base with its four engines
  part.turn("soot", { profile: [[0.001, foot + 0.26], [1.15, foot + 0.2], [wide - 0.03, foot]], colour: "#33363b", segs: 48 });
  for (const az of round(4, 45)) {
    const [x, , z] = polar(0.55, 0, az);
    nozzle(part, [x, z], 0, 0.2, 0.5, "#77736d");
    thruster(part, polar(1.02, foot + 0.22, az + 24), [0, -1, 0], 0.07, 0.16, "#8b8e90");
    thruster(part, polar(1.02, foot + 0.22, az - 24), [0, -1, 0], 0.07, 0.16, "#8b8e90");
  }
  part.turn("white", { profile: [[wide - 0.04, foot], [wide, foot], [wide, foot + 0.05]], colour: "#d5d5cf", segs: 64 });
  // the skirt in its cloth, the ribbed white hull, the green band and the cloth collar
  const flare: Hull = [[wide, foot + 0.05], [wide - 0.02, foot + 0.2], [1.31, 0.86], [r, skirt]];
  const drum: Hull = [[r, skirt], [r, collar]];
  const band: Hull = [[r + 0.01, collar], [r + 0.02, collar + 0.1], [r + 0.02, seam - 0.08], [r, seam]];
  blanket(part, "white", flare, () => PALE, 54, 0.18, 1, 3);
  const ribs = 9;
  part.turn("white", { profile: Array.from({ length: ribs }, (_, i): [number, number][] => [[r - 0.006, skirt + ((green - skirt) * i) / ribs], [r + 0.012, skirt + ((green - skirt) * (i + 0.5)) / ribs]]).flat().concat([[r - 0.006, green]]), colour: "#f1f1ea", segs: 48 });
  part.turn("white", { profile: [[r - 0.008, green], [r - 0.008, collar]], colour: "#93ae9a", segs: 60 });
  for (const [az, y, w, h] of [[-32, 2.78, 0.5, 0.12], [36, 2.56, 0.42, 0.14], [58, 2.78, 0.4, 0.12], [150, 2.78, 0.5, 0.12], [205, 2.56, 0.42, 0.14], [-110, 2.78, 0.4, 0.12]] as const) decal(part, "white", drum, { az, y, wide: w, tall: h, colour: PALE, lift: 0.004 });
  blanket(part, "white", band, () => PALE, 60, 0.3, 1, 7);
  part.turn("soot", { profile: [[r, seam], [r + 0.012, seam + 0.02], [1.225, seam + 0.07]], colour: "#33201d", segs: 60 });
  for (const az of round(8, 0)) {
    decal(part, "white", flare, { az, y: 0.52, wide: 0.27, tall: 0.24, colour: "#4c6a55", lift: 0.014, cols: 1 });
    decal(part, "kapton", flare, { az, y: 0.52, wide: 0.2, tall: 0.17, colour: "#b89a4a", lift: 0.02, cols: 1 });
    decal(part, "soot", flare, { az, y: 0.52, wide: 0.08, tall: 0.07, colour: "#26262a", lift: 0.026, cols: 1 });
  }
  // the roll engines on the skirt's shoulder, each with a white cone beside it
  for (const az of [-22, 70, 158, 250]) {
    const end = box(part, "engine-metal", drum, az, 1.42, 0.2, 0.24, 0.16, "#85888a");
    thruster(part, end, polar(0.6, -0.8, az), 0.085, 0.2, "#6d7072");
    const { p, n } = onHull(drum, az + 9, 1.34);
    part.pipe("white", [along(p, n, -0.02), along(p, n, 0.3)], 0.055, "#d9dad5", 8, 0.008);
  }
  for (const [az, y] of [[4, 1.72], [-68, 2.32], [68, 2.32], [112, 1.9], [180, 1.7], [-120, 1.9]] as const) box(part, "engine-metal", drum, az, y, 0.13, 0.11, 0.08, "#62656a");
  box(part, "white", drum, 3, 2.02, 0.2, 0.16, 0.12, "#dfe0db", 0.6);
  for (const az of [-38, 128]) upright(part, "white", drum, az, skirt + 0.05, green - 0.02, 0.05, "#d3d3cc", 0.02);
  // the collar: bronze engines in pairs, sensors in silver foil, the dish and the mast
  for (const az of [2, 72, 118, 182, 242, 292]) twins(part, band, az, 3.3, BRONZE, "#8a6426", "kapton");
  for (const az of [-32, 96, 208]) {
    const end = box(part, "foil", band, az, 3.08, 0.3, 0.26, 0.14, "#a4a8ab", 0.8);
    thruster(part, along(end, [0, 1, 0], 0.05), polar(1, 0.2, az), 0.05, 0.1, "#4f5256");
    thruster(part, along(end, [0, 1, 0], -0.07), polar(1, -0.2, az), 0.05, 0.1, "#4f5256");
  }
  const mount = box(part, "white", band, 38, 3.02, 0.3, 0.3, 0.3, "#c9cac7");
  part.pipe("white", [along(mount, [0, 1, 0], 0.04), along(mount, [0, 1, 0], 0.2)], 0.25, "#d6d7d3", 20, 0.24);
  part.disc("white", along(mount, [0, 1, 0], 0.204), [0, 1, 0], 0.24, "#c3c5c2", { sides: 20 });
  part.beam("engine-metal", polar(r, collar - 0.1, 12), polar(r + 0.46, collar + 0.12, 12), 0.1, 0.1, [0, 1, 0], "#c3c5c4", 0.7);
  for (const up of [-0.28, 0.24]) part.pipe("engine-metal", [polar(r, collar - 0.1 + up, 12), polar(r + 0.36, collar + 0.06, 12)], 0.014, "#5e6164", 5);
  part.ball("white", polar(r + 0.02, 2.66, -4), 0.065, "#e4e4de", 12);
  for (const az of [24, -52, 160]) decal(part, "white", band, { az, y: 3.12, wide: 0.44, tall: 0.42, colour: "#dfe0da", lift: 0.018 });
  wings(part, SHENZHOU_SPAN, SHENZHOU_AT, r, 4, 2, [[-0.25, -0.38], [-0.25, 0], [-0.25, 0.38], [0.25, -0.38], [0.25, 0], [0.25, 0.38]], true);
  // the descent module in its bright film: windows, covers and three gold ports
  const bell: Hull = [[1.22, seam + 0.06], ...SHENZHOU_BELL.slice(1), [0.635, neck]];
  part.turn("satin", { profile: bell, colour: "#b4b8bc", segs: 64, step: 0.6 });
  for (const [az, y] of [[10, 4.36], [-14, 4.08], [-13, 3.84]] as const) decal(part, "kapton", bell, { az, y, wide: 0.12, tall: 0.12, round: 1, colour: "#e2a21a", lift: 0.012, cols: 4 });
  for (const az of [-76, 76]) port(part, bell, az, 4.22, 0.15, "#7d8184");
  for (const [az, y, wideOf] of [[-60, 4.66, 0.4], [38, 4.6, 0.62], [160, 4.4, 0.62], [214, 4.62, 0.4]] as const) {
    decal(part, "satin", bell, { az, y, wide: wideOf, tall: wideOf, round: 1, colour: "#7f8386", lift: 0.01, cols: 10 });
    decal(part, "satin", bell, { az, y, wide: wideOf - 0.05, tall: wideOf - 0.05, round: 1, colour: "#b4b8bc", lift: 0.018, cols: 10 });
  }
  for (const az of [62, 182, 302]) part.beam("satin", polar(0.93, 5.04, az), polar(0.635, top + 0.06, az), 0.34, 0.03, polar(1, 0, az + 90), "#a3a6a8", 0.8);
  part.beam("white", polar(0.66, 5.4, 6), polar(0.66, 5.54, 6), 0.24, 0.1, polar(1, 0, 84), "#e1e2dd");
  // the orbital module in its grey cloth
  const cabinHull: Hull = [[0.64, neck], [cabin, sill], [cabin, shoulder], [0.86, crown]];
  blanket(part, "white", cabinHull, () => CLOTH, 50, 0.17, 1, 11);
  for (const y of [sill + 0.03, shoulder - 0.03]) ring(part, "white", cabinHull, y, 0.03, "#9b9b96", 60, 0.012);
  for (const az of [-40, 52, 140, 232]) upright(part, "white", cabinHull, az, sill + 0.04, shoulder - 0.04, 0.03, "#9d9d98", 0.012);
  port(part, cabinHull, 4, 6.4, 0.12, "#d4d5d1");
  port(part, cabinHull, 178, 6.9, 0.12, "#d4d5d1");
  box(part, "soot", cabinHull, 78, 7.34, 0.36, 0.42, 0.26, "#26272a", 0.8);
  box(part, "engine-metal", cabinHull, 88, 7.62, 0.26, 0.24, 0.34, "#4b4e52", 0.8);
  box(part, "kapton", cabinHull, 66, 7.52, 0.16, 0.16, 0.12, "#c98a22");
  for (const s of [-1, 1]) part.pipe("engine-metal", [polar(cabin + 0.12, 7.42 + s * 0.12, 78), polar(cabin + 0.42, 7.42 + s * 0.3, 80)], 0.05, "#3d3f43", 8);
  box(part, "white", cabinHull, -86, 7.36, 0.3, 0.34, 0.22, "#dcdcd6");
  box(part, "kapton", cabinHull, -70, 7.68, 0.2, 0.2, 0.1, "#d39a2b");
  decal(part, "white", cabinHull, { az: -66, y: 7.62, wide: 0.44, tall: 0.36, round: 0.5, colour: "#8f908c", lift: 0.01 });
  part.pipe("engine-metal", [polar(cabin, 7.3, -112), polar(cabin + 0.34, 7.42, -112), polar(cabin + 0.4, 7.7, -112)], 0.035, "#2c2d30", 6);
  const post = box(part, "white", cabinHull, 8, 7.2, 0.17, 0.2, 0.1, "#cfd0cc", 0.7);
  part.ball("white", along(post, [0, 0, 1], 0.03), 0.05, "#e6e6e1", 10);
  box(part, "soot", cabinHull, 0, 7.5, 0.14, 0.12, 0.05, "#2b2c2f");
  // on its front shoulder: a trunk with an eight-sided dish, a folded frame and small covers
  const trunk = box(part, "white", cabinHull, 0, 8.12, 0.36, 0.42, 0.18, "#b1b1ac", 0.9);
  part.pipe("engine-metal", [along(trunk, [0, 1, 0], -0.02), along(trunk, [0, 1, 0], 0.14)], 0.15, "#777a7d", 8);
  part.disc("engine-metal", along(trunk, [0, 1, 0], 0.144), [0, 1, 0], 0.145, "#a5a8a9", { sides: 8 });
  const frame = (az: number, y: number, out: number): V3 => polar(cabin + out, y, az);
  for (const y of [7.74, 8.06]) part.pipe("white", [frame(34, y, 0), frame(34, y, 0.28), frame(48, y, 0.28), frame(48, y, 0)], 0.022, "#e3e4df", 5);
  for (const az of [34, 48]) part.pipe("white", [frame(az, 7.74, 0.28), frame(az, 8.06, 0.28)], 0.022, "#e3e4df", 5);
  for (const [az, w] of [[-34, 0.14], [100, 0.2], [150, 0.16], [205, 0.2], [262, 0.16]] as const) box(part, "engine-metal", cabinHull, az, 8.16, w, w, 0.12, "#8b8e90");
  for (const path of [[[14, 8.04], [2, 7.72], [-14, 7.46], [-20, 7.12], [-34, 6.96]], [[22, 7.96], [16, 7.6], [22, 7.28], [10, 7.24]], [[-46, 8.0], [-52, 7.7], [-60, 7.44]], [[108, 7.9], [122, 7.5], [118, 7.1]], [[196, 7.9], [188, 7.4], [204, 7.0]]] as const) cable(part, "white", cabinHull, path, 0.013, "#e2e2dc", 0.012, 5);
  for (const az of round(14, 9)) dots(part, "white", cabinHull, [az], 6.24, 0.016, "#90918d", 5);
  const drumHull: Hull = [[0.86, crown], [0.8, crown + 0.06], [0.8, face - 0.07]];
  blanket(part, "white", drumHull, () => shade(CLOTH, 1.06), 40, 0.15, 0.9, 5);
  for (const az of [-16, 18]) {
    const foot = polar(0.78, 8.62, az);
    part.pipe("white", [foot, along(foot, unit(polar(1, 0.25, az)), 0.2)], 0.13, "#c9c8c3", 14, 0.115);
    part.disc("white", along(foot, unit(polar(1, 0.25, az)), 0.202), polar(1, 0.25, az), 0.115, "#d6d5d0", { sides: 14 });
  }
  for (const az of [176, 184, 192]) part.pipe("white", [polar(0.98, 8.24, az), polar(1.08, 8.42, az), polar(0.82, 8.6, az)], 0.02, "#dcdcd7", 5);
  dock(part, 0.8, crown + 0.1, face, SHENZHOU_LONG, "#303236", "#6d7073", 0);
}

function tianzhou(part: Part): void {
  const { foot, white, blanket: cloth, seam, foothill, belt, shoulder, neck, face } = TIANZHOU_AT;
  const [tail, wide] = [TIANZHOU_TAIL / 2, TIANZHOU_WIDE / 2];
  // the base: silver cloth, four engines and small ones round them
  part.turn("foil", { profile: [[0.001, foot + 0.2], [1.1, foot + 0.16], [tail - 0.04, foot]], colour: "#9aa3ac", segs: 48, step: 0.4, tone: mottle(5, 0.3, 12, 0.5) });
  for (const az of round(4, 45)) {
    const [x, , z] = polar(0.6, 0, az);
    nozzle(part, [x, z], 0, 0.18, 0.4, "#77736d");
    part.pipe("white", [polar(1.05, foot + 0.02, az + 45), polar(1.05, foot + 0.2, az + 45)], 0.15, "#d9dad6", 14);
    part.disc("soot", polar(1.05, foot + 0.016, az + 45), [0, -1, 0], 0.1, "#2a2b2e", { sides: 12 });
  }
  part.turn("white", { profile: [[tail - 0.05, foot], [tail, foot], [tail + 0.01, foot + 0.05], [tail, foot + 0.1]], colour: "#dededa", segs: 64 });
  // the propulsion module: cloth, the smooth white hull, cloth again
  const low: Hull = [[tail, foot + 0.1], [tail, white]];
  const mid: Hull = [[tail, white], [tail, cloth]];
  const high: Hull = [[tail, cloth], [tail + 0.01, seam]];
  blanket(part, "white", low, () => "#dcdcd5", 64, 0.32, 0.9, 3);
  part.turn("white", { profile: mid, colour: "#f2f2ec", segs: 64 });
  blanket(part, "white", high, () => "#d3d3cc", 64, 0.3, 0.9, 9);
  for (const y of [0.62, 1.05]) ring(part, "white", low, y, 0.02, "#b5b5ae", 56, 0.012);
  for (const az of round(6, 14)) upright(part, "white", low, az, foot + 0.12, white - 0.02, 0.02, "#b5b5ae", 0.012);
  for (const [az, y, w, h] of [[162, 2.4, 0.6, 0.5], [-30, 2.3, 0.7, 0.6], [30, 2.1, 0.5, 0.9]] as const) {
    decal(part, "white", mid, { az, y, wide: w, tall: h, colour: "#c9cac4", lift: 0.005 });
    decal(part, "white", mid, { az, y, wide: w - 0.03, tall: h - 0.03, colour: "#f2f2ec", lift: 0.009 });
  }
  // the cargo module: its foot, its drum in panels of cloth, the ridges and the front
  const hip: Hull = [[tail + 0.02, seam], [1.5, 3.42], [1.61, 3.9], [wide, foothill]];
  const drum: Hull = [[wide, foothill], [wide, shoulder]];
  const front: Hull = [[wide, shoulder], [1.6, 8.56], [1.14, 9.42], [0.98, neck]];
  part.turn("white", { profile: [[tail + 0.01, seam - 0.03], [tail + 0.05, seam], [tail + 0.02, seam + 0.03]], colour: "#eeeee8", segs: 64 });
  blanket(part, "white", hip, () => "#b7b6b0", 64, 0.18, 1, 4);
  blanket(part, "white", drum, (az, y) => shade("#b2b1ab", y > 5.4 && Math.abs(((az % 90) + 90) % 90 - 45) < 23 ? 1.06 : 0.98), 64, 0.3, 0.75, 6);
  blanket(part, "white", front, () => "#bdbcb7", 64, 0.3, 0.5, 8);
  for (const [y, w, tone] of [[belt, 0.045, "#2f3032"], [foothill + 1, 0.02, "#8d8d87"], [7.4, 0.02, "#8d8d87"], [foothill, 0.02, "#8d8d87"]] as const) ring(part, "white", drum, y, w, tone, 64, 0.012);
  for (const y of [8.22, 8.34]) part.band("white", wide, y, y + 0.06, 0.03, "#dcdcd6", { segs: 64 });
  for (const az of round(8, 22.5)) upright(part, "white", drum, az, 5.42, 8.2, 0.024, "#8d8d87", 0.012);
  for (const az of [90, 270]) upright(part, "white", drum, az, foothill, 8.2, 0.045, "#3a3b3d", 0.014);
  for (const az of [129, 231, 51, 309]) {
    decal(part, "solar", drum, { az, y: 4.84, wide: 0.94, tall: 0.84, colour: "#39424e", lift: 0.014 });
    for (const u of [-0.25, 0.25]) dots(part, "white", drum, [az + u * 12, az + u * 40], 4.84 + u, 0.014, "#c9cac6", 5, 0.022);
  }
  for (const az of round(24, 5)) dots(part, "white", drum, [az], az % 30 < 15 ? 6.9 : 5.9, 0.014, "#8b8c88", 5);
  for (const [az, y, w, tone] of [[178, 6.62, 0.17, "#26272a"], [156, 8.04, 0.24, "#34363a"], [204, 7.9, 0.1, "#2c2d30"], [170, 7.36, 0.08, "#2c2d30"], [14, 7.3, 0.18, "#aeb0ae"], [-24, 6.9, 0.14, "#aeb0ae"]] as const) box(part, "soot", drum, az, y, w, w, 0.07, tone, 0.7);
  // engines: bronze pairs on the cargo module's foot, dark ones round both ends of the propulsion module
  for (const az of [50, 130, 230, 310]) twins(part, hip, az, 4.06, BRONZE, "#8a6426", "kapton", 1.1);
  for (const az of [165, 195, 105, 255, 75, 285, 20, 340]) twins(part, high, az, 3.0, "#8d9092", "#3d3f43", "engine-metal", 0.85);
  for (const az of round(4, 0)) {
    for (const s of [-1, 1]) dots(part, "soot", low, [az + s * 2.4], 0.36, 0.045, "#1d1e20", 8, 0.02);
    twins(part, low, az + 45, 0.42, "#b9bab6", "#55585c", "white");
  }
  for (const [az, y, s] of [[172, 3.72, 0.16], [188, 3.84, 0.2], [176, 4.12, 0.18], [217, 3.62, 0.34], [200, 3.96, 0.14], [96, 3.7, 0.24], [264, 3.7, 0.24]] as const) box(part, s > 0.3 ? "white" : "engine-metal", hip, az, y, s, s * 1.2, s * 0.8, s > 0.3 ? "#b9b8b2" : "#3a3c40", 0.8);
  // on the back, a small box with three pods on thin arms
  const hub = box(part, "engine-metal", mid, 182, 2.36, 0.26, 0.2, 0.14, "#3f4246");
  for (const [az, y] of [[182, 1.62], [168, 2.08], [198, 2.0]] as const) {
    const pod = onHull(mid, az, y, 0.2).p;
    part.pipe("engine-metal", [hub, pod], 0.016, "#5b5e61", 5);
    part.beam("engine-metal", along(pod, [0, 1, 0], -0.12), along(pod, [0, 1, 0], 0.12), 0.17, 0.17, polar(1, 0, az + 90), "#2f3135", 0.7);
  }
  wings(part, TIANZHOU_SPAN, TIANZHOU_AT, tail, 3, 1, [[-0.28, -0.38], [-0.28, 0], [-0.28, 0.38], [0.28, -0.38], [0.28, 0], [0.28, 0.38]], false);
  // the dish in front on its mast, its feed on four legs, and the round dark plate under it
  decal(part, "soot", mid, { az: 0, y: 2.36, wide: 0.86, tall: 0.86, round: 1, colour: "#55585b", lift: 0.012, cols: 10 });
  box(part, "white", mid, 0, 2.3, 0.44, 0.3, 0.2, "#d5d6d1");
  const [heart, aim]: [V3, V3] = [[0, 2.62, tail + 0.56], unit([0, 0.86, 0.5])];
  part.pipe("engine-metal", [[0, 2.3, tail + 0.1], [0, 2.34, tail + 0.5], heart], 0.05, "#8d9092", 8);
  bowl(part, "white", heart, aim, 0.5, 0.17, "#e4e4df", "#c4c5c1");
  const feed = along(heart, aim, 0.4);
  for (const a of [45, 135, 225, 315].map((d) => (d * Math.PI) / 180)) part.pipe("white", [along(along(along(heart, [1, 0, 0], Math.cos(a) * 0.4), [0, -aim[2], aim[1]], Math.sin(a) * 0.4), aim, 0.11), feed], 0.011, "#d9dad5", 4);
  part.pipe("engine-metal", [along(feed, aim, -0.1), along(feed, aim, 0.03)], 0.05, "#85888a", 10);
  // cone antennas along the joint of the two modules, and rows of small covers
  for (const [az, tall] of [[24, 0.42], [36, 0.3], [47, 0.34], [60, 0.3], [-26, 0.3], [152, 0.26]] as const) {
    const base = box(part, "white", hip, az, 3.42, 0.2, 0.2, 0.12, "#d5d6d1", 0.8);
    part.pipe("white", [base, along(base, unit(polar(1, 0.2, az)), tall)], 0.06, "#dcddd8", 8, 0.016);
  }
  for (const az of [-14, -40, 80, 140, 220]) for (let k = 0; k < 4; k++) dots(part, "white", hip, [az + k * 2.6], 3.36, 0.03, "#e6e6e0", 6, 0.03);
  // the front: the disc of the laser link, a grey dish, lamps, handles and yellow targets
  const { p: eye, n: ahead } = onHull(front, -50, 8.94, 0.05);
  part.pipe("engine-metal", [along(eye, ahead, -0.1), eye], 0.42, "#6b574e", 8);
  for (const [size, tone, finish] of [[0.415, "#77604f", "engine-metal"], [0.3, "#c3b5a4", "satin"], [0.23, "#4a4d50", "soot"], [0.08, "#e4e4df", "white"]] as const) part.disc(finish, along(eye, ahead, 0.012 * (5 - size * 10)), ahead, size, tone, { sides: size > 0.4 ? 8 : 20 });
  const eyeUp = box(part, "white", front, 4, 9.02, 0.36, 0.3, 0.14, "#c4c5c0");
  part.pipe("engine-metal", [eyeUp, along(eyeUp, unit([0, 1, 0.3]), 0.14)], 0.2, "#8d9092", 14);
  part.disc("engine-metal", along(eyeUp, unit([0, 1, 0.3]), 0.144), unit([0, 1, 0.3]), 0.19, "#9a9d9f", { sides: 14 });
  for (const az of [0, 180]) twins(part, front, az, 8.66, "#d5d6d1", "#4a4d50", "white");
  for (const az of [40, -135]) {
    const hold = box(part, "white", front, az, 8.98, 0.08, 0.1, 0.14, "#d9dad5");
    part.beam("kapton", hold, along(hold, polar(0.5, 0.85, az + 8), 0.26), 0.07, 0.05, polar(1, 0, az + 90), "#dda422");
  }
  const camera = box(part, "white", front, -96, 8.94, 0.26, 0.24, 0.18, "#c4c5c0");
  part.pipe("soot", [camera, along(camera, [0, 1, 0], 0.16)], 0.07, "#2c2d30", 10);
  for (const [az, y] of [[-112, 9.06], [172, 9.1], [188, 9.1]] as const) box(part, "kapton", front, az, y, 0.18, 0.2, 0.16, "#dda422");
  box(part, "white", front, 70, 9.0, 0.34, 0.26, 0.06, "#dcddd8");
  for (const path of [[[-78, 8.6], [-84, 8.9], [-104, 9.1], [-120, 9.02], [-124, 8.7]], [[96, 8.62], [104, 9.0], [128, 9.12]], [[-22, 8.6], [-26, 9.2]]] as const) cable(part, "white", front, path, 0.012, "#90918c", 0.01, 5);
  const drumHull: Hull = [[0.98, neck], [0.88, neck + 0.05], [0.84, neck + 0.16], [0.84, face - 0.07]];
  blanket(part, "white", drumHull, () => "#cfcec9", 40, 0.2, 0.7, 2);
  for (const az of round(28)) part.boxes("white", 0.94, neck + 0.02, [az], 0.06, 0.07, 0.05, "#e4e4de");
  for (const az of [-16, 18]) {
    const base = polar(0.82, 9.98, az);
    part.pipe("white", [base, along(base, unit(polar(1, 0.25, az)), 0.2)], 0.13, "#dcdbd6", 14, 0.115);
    part.disc("white", along(base, unit(polar(1, 0.25, az)), 0.202), polar(1, 0.25, az), 0.115, "#e6e5e0", { sides: 14 });
  }
  for (const az of [75, 128, -58, -118]) {
    const base = polar(0.84, 10.06, az);
    part.beam("kapton", base, polar(1.02, 10.06, az), 0.15, 0.15, polar(1, 0, az + 90), "#dda422");
    part.disc("white", polar(0.95, 10.14, az), [0, 1, 0], 0.035, "#a63a24", { sides: 8 });
  }
  dock(part, 0.84, neck + 0.1, face, TIANZHOU_LONG, "#5d5658", "#d3d4d0", 30);
}

const OWN = "Drawn here at the sourced sizes, measured and judged from photographs. No name, flag or mark is drawn.";
export const SHENZHOU: readonly Detail[] = [
  { file: "shenzhou-craft", title: "Shenzhou", changes: OWN, make: shenzhou },
  { file: "tianzhou-craft", title: "Tianzhou", changes: OWN, make: tianzhou },
];
