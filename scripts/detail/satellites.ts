// The first small satellites and Tiangong-1, for the painted look. Sizes are the sourced ones in src/data; what is judged from photographs says so.
import { TIANGONG_1 } from "../../src/data/tiangong1.ts";
import { VANGUARD_ANTENNA_DIAMETER, VANGUARD_DIAMETER, VANGUARD_SPAN } from "../../src/data/vanguard.ts";
import { EXPLORER_1 } from "../../src/data/explorer.ts";
import { LAGEOS_1 } from "../../src/data/lageos.ts";
import { STARLINK_F9_1, STARLINK_F9_2 } from "../../src/data/starlink.ts";
import { SPUTNIK_1, SPUTNIK_DIAMETER } from "../../src/data/sputnik.ts";
import { SPUTNIK_FOOT } from "../../src/model/sputnik.ts";
import { along, near, type Part, polar, type V3 } from "./kit.ts";
import type { Detail } from "./paint.ts";
import { solarTiles } from "../solar-cells.ts";

const figure = (value: number | string | null | undefined): number => {
  if (typeof value !== "number") throw new Error("a sourced figure is missing");
  return value;
};

/** The ball, the seam where its halves meet, and four rods swept back from the front half. The rods lie along the ball where they leave it, which at the sourced 35 degrees puts their holders 55 degrees from the nose; photographs show the same. */
function sputnik(part: Part): void {
  const R = SPUTNIK_DIAMETER / 2;
  const centre: V3 = [0, SPUTNIK_FOOT + R, 0];
  const { shortAntennaLength, longAntennaLength, antennaDeploymentAngle } = SPUTNIK_1.facts.more;
  const sweep = (figure(antennaDeploymentAngle?.value) * Math.PI) / 180;
  part.ball("polished", centre, R, "#d9dcdf", 72);
  // the flange: the front half's shield ends in a lip, with the joint just behind it
  part.turn("polished", { profile: [[R * 0.9995, centre[1] - 0.004], [R + 0.0022, centre[1] - 0.003], [R + 0.0022, centre[1] + 0.006], [R * 0.9995, centre[1] + 0.012]], colour: "#cfd2d5", segs: 72 });
  part.turn("soot", { profile: [[R + 0.0006, centre[1] - 0.0065], [R + 0.0006, centre[1] - 0.0035]], colour: "#33363a", segs: 72 });
  // turned an eighth round, so the box they fill is at its smallest and the view can stand nearer
  for (const az of [45, 135, 225, 315]) {
    const length = figure(az % 180 === 45 ? shortAntennaLength?.value : longAntennaLength?.value);
    const face = polar(Math.cos(sweep), Math.sin(sweep), az);
    const back = polar(Math.sin(sweep), -Math.cos(sweep), az);
    const touch = along(centre, face, R);
    const on = (far: number, up: number) => along(along(touch, back, far), face, up);
    const side = polar(1, 0, az + 90);
    part.beam("satin", on(-0.075, 0.002), on(0.02, 0.012), 0.034, 0.022, side, "#a9adb1", 1.15);
    part.pipe("soot", [on(-0.03, 0.02), on(0.05, 0.024), on(0.15, 0.024)], 0.016, "#17181b", 14, 0.012);
    part.pipe("satin", [on(0.15, 0.024), on(0.23, 0.024)], 0.0105, "#b9bdc1", 12);
    part.pipe("polished", [on(0.23, 0.024), on(length * 0.52, 0.024), on(length * 0.53, 0.024), on(length, 0.024)], 0.0072, "#c9ccd0", 10, 0.0042);
    part.pipe("satin", [on(length * 0.5, 0.024), on(length * 0.53, 0.024)], 0.0082, "#a9adb1", 10);
    part.egg("satin", on(length, 0.024), [0.006, 0.006, 0.006], "#b9bdc1", 8, 6);
  }
  // two small round fittings on the back half
  for (const [az, down] of [[0, 48], [0, 76]] as const) {
    const out = polar(Math.cos((down * Math.PI) / 180), -Math.sin((down * Math.PI) / 180), az);
    part.disc("soot", along(centre, out, R + 0.0006), out, 0.019, "#3a3d41", { sides: 24, inner: 0.016 });
    part.disc("satin", along(centre, out, R + 0.0008), out, 0.016, "#b4b8bc", { sides: 24 });
  }
}

/** Each hemisphere's rows of reflectors: degrees from the pole, how many, and where the first one stands. From the table of cube corners for LAGEOS-2, its twin (NASA TP-3400, appendix G). */
const ROWS = [[0, 1, 0], [10.12, 6, 0], [19.85, 12, 0], [29.58, 18, 0], [39.31, 23, 0], [49.04, 27, 0], [58.77, 31, 0], [67.017, 31, 5.8], [76.747, 32, 0], [85.137, 32, 5.625]] as const;

/** An aluminium ball set with corner cubes of glass, each 1.5 inches across, held a little under the surface by a ring. */
function lageos(part: Part): void {
  const R = figure(LAGEOS_1.facts.diameter.value) / 2;
  const centre: V3 = [0, R, 0];
  const glass = 0.0381 / 2;
  part.ball("satin", centre, R, "#c6c4be", 80);
  let made = 0;
  for (const half of [1, -1])
    for (const [away, count, first] of ROWS)
      for (let i = 0; i < count; i++) {
        const lat = ((90 - away) * half * Math.PI) / 180;
        const out = polar(Math.cos(lat), Math.sin(lat), first + (360 * i) / count);
        const at = (up: number) => along(centre, out, Math.sqrt(R * R - glass * glass) + up);
        const turn = (made++ * 26) % 120;
        part.disc("soot", at(0.0012), out, glass + 0.0026, "#1a1a1b", { sides: 14, inner: glass * 0.93 });
        part.disc("crystal", at(0.001), out, glass * 0.95, (wedge) => ["#e4e8ea", "#7e868c", "#c3c9cd", "#5b6268", "#d5dadd", "#8f979c"][wedge], { sides: 12, wedges: 6, lean: 0.42, turn });
      }
  if (made !== figure(LAGEOS_1.facts.more.reflectors?.value)) throw new Error(`${made} reflectors`);
}

/** The instrument section, 37.25 inches of the whole on NASA's page, on the empty rocket case. Eight stripes over a quarter of the steel (JPL Technical Release 34-12). The four whips stand square to the case, a right angle apart; their length, the nozzle and the rings are judged from photographs. */
function explorer(part: Part): void {
  const H = figure(EXPLORER_1.facts.height.value);
  const R = figure(EXPLORER_1.facts.diameter.value) / 2;
  const foot = H - 0.946;
  const ring = H - 0.3;
  const stripes = [0, 45, 90, 135, 180, 225, 270, 315];
  const half = 360 / 8 / 4 / 2;
  const cuts = stripes.flatMap((az) => [az - half, az + half]);
  const [steel, oxide, fibre] = ["#808284", "#e2e0d6", "#4b4540"];
  // the rocket: its nozzle, the case and the case's rings
  part.turn("satin", { profile: [[0.034, 0.215], [0.036, 0.19], [0.078, 0.0], [0.075, 0.0], [0.033, 0.19]], colour: (_, y) => (y > 0.004 ? "#cfcfca" : "#a6a7a5"), segs: 48 });
  part.turn("white", { profile: [[0.034, 0.205], [0.06, 0.2], [R - 0.004, 0.222], [R - 0.001, 0.24], [R - 0.001, foot - 0.045]], colour: "#dbdad4", segs: 64 });
  part.band("white", R - 0.001, 0.452, 0.476, 0.005, "#c9c8c2", { segs: 64 });
  part.turn("soot", { profile: [[R + 0.0003, 0.447], [R + 0.0003, 0.4515]], colour: "#4b4a47", segs: 64 });
  part.band("white", R - 0.001, foot - 0.045, foot, 0.0015, "#d3d2cb", { segs: 64 });
  for (let az = 0; az < 360; az += 30) for (const y of [0.262, foot - 0.022]) part.disc("engine-metal", polar(R + 0.0012, y, az), polar(1, 0, az), 0.0032, "#5b5d60", { sides: 8 });
  // the instruments: the insulating band the whips stand on, the striped shell, the ring under the nose, the nose with its covered tip
  part.band("soot", R - 0.0015, foot, foot + 0.07, 0.002, fibre, { segs: 64 });
  const skin = (az: number) => (near(az, stripes, half) ? oxide : steel);
  part.turn("blasted", { profile: [[R, foot + 0.07], [R, ring - 0.007]], colour: skin, cuts, segs: 64 });
  part.band("soot", R - 0.001, ring - 0.007, ring + 0.007, 0.0022, "#443f3a", { segs: 64 });
  const tip: [number, number][] = Array.from({ length: 9 }, (_, i) => [Math.max(0.0005, 0.031 * Math.cos((i / 8) * (Math.PI / 2))), H - 0.03 + 0.03 * Math.sin((i / 8) * (Math.PI / 2))]);
  part.turn("blasted", { profile: [[R, ring + 0.007], [R, ring + 0.045], [R * 0.93, ring + 0.09], ...tip], colour: (az, y) => (y > H - 0.03 ? oxide : skin(az)), cuts, segs: 64 });
  for (let az = 22.5; az < 360; az += 45) for (const y of [foot + 0.055, foot + 0.09, ring - 0.018, ring + 0.018]) part.disc("engine-metal", polar(R + 0.0009, y, az), polar(1, 0, az), 0.0026, "#3f4144", { sides: 8 });
  for (const az of [22.5, 112.5, 202.5, 292.5]) {
    const y = foot + 0.032;
    part.pipe("satin", [polar(R - 0.002, y, az), polar(R + 0.012, y, az)], 0.006, "#a8a49c", 10, 0.004);
    part.pipe("satin", [polar(R + 0.012, y, az), polar(R + 0.2, y - 0.002, az), polar(R + 0.4, y - 0.008, az), polar(R + 0.56, y - 0.02, az)], 0.0018, "#b5a98f", 6, 0.0013);
  }
}

/** The polished ball and its six rods. The upper three rods and the lower three each have a solar cell cluster between every two of them, and the halves meet round the middle between them (NASA TN D-495). The clusters' size and frames are judged from photographs. */
function vanguard(part: Part): void {
  const R = VANGUARD_DIAMETER / 2;
  const reach = VANGUARD_SPAN.value / 2;
  const centre: V3 = [0, reach, 0];
  const thin = VANGUARD_ANTENNA_DIAMETER / 2;
  part.ball("polished", centre, R, "#d5d7da", 72);
  for (const way of [1, -1]) {
    for (const out of [[way, 0, 0], [0, way, 0], [0, 0, way]] as const) {
      part.pipe("satin", [along(centre, out, R - 0.002), along(centre, out, R + 0.004)], 0.0078, "#a9adb1", 16, 0.0062);
      part.pipe("polished", [along(centre, out, R + 0.003), along(centre, out, reach)], thin, "#c9ccd0", 14);
    }
    const s = way * Math.SQRT1_2;
    for (const [out, side] of [[[s, s, 0], [0, 0, 1]], [[0, s, s], [1, 0, 0]], [[s, 0, s], [0, 1, 0]]] as const) {
      const up: V3 = [out[1] * side[2] - out[2] * side[1], out[2] * side[0] - out[0] * side[2], out[0] * side[1] - out[1] * side[0]];
      part.beam("satin", along(centre, out, R - 0.006), along(centre, out, R + 0.0028), 0.056, 0.034, side, "#b7babd");
      for (const to of [-0.0135, 0.0135]) {
        const mid = along(along(centre, out, R + 0.0031), side, to);
        const corner = (a: number, b: number) => along(along(mid, side, a * 0.0115), up, b * 0.0125);
        part.flat("crystal", [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], "#1d2440", out);
      }
    }
  }
  // the ring the halves are joined on, square to the line the two sets of rods point along
  const pole = 1 / Math.sqrt(3);
  const [a, b]: V3[] = [[Math.SQRT1_2, -Math.SQRT1_2, 0], [1 / Math.sqrt(6), 1 / Math.sqrt(6), -2 / Math.sqrt(6)]];
  for (const off of [-0.0042, 0.0042]) part.pipe("satin", Array.from({ length: 61 }, (_, i) => along(along(along(centre, [pole, pole, pole], off), a, Math.cos((i * Math.PI) / 30) * R), b, Math.sin((i * Math.PI) / 30) * R)), 0.0011, "#9ea2a6", 6);
}

/** The docking end at the foot, the experiment section, the joining cone and the service module, whose two wings open to the sides. The lengths and diameters are the catalogue's and the wings are ESA's 3 by 7 m. No photograph of it in orbit is free to look at closely, so the paint, the front cone, the dish and where the wings stand are judged from a photograph of its scale model. */
function tiangong(part: Part): void {
  const { height, diameter, more } = TIANGONG_1.facts;
  const [top, wide, narrow] = [figure(height.value), figure(diameter.value) / 2, figure(more.serviceDiameter?.value) / 2];
  const [first, second] = [figure(more.experimentLength?.value), figure(more.experimentLength?.value) + figure(more.coneLength?.value)];
  const [white, grey, dark] = ["#dedcd4", "#595c5e", "#2b2d30"];
  // the docking ring and the dark cone behind it
  part.turn("engine-metal", { profile: [[0.42, 0.03], [0.42, 0], [0.62, 0], [0.62, 0.14], [0.56, 0.14], [0.56, 0.3], [0.7, 0.36]], colour: "#8e9195", segs: 48 });
  part.turn("soot", { profile: [[0.001, 0.06], [0.42, 0.06]].reverse() as [number, number][], colour: "#191a1c", segs: 32 });
  part.boxes("engine-metal", 0.56, 0.22, [0, 60, 120, 180, 240, 300], 0.12, 0.12, 0.08, "#74777b");
  part.turn("white", { profile: [[0.7, 0.36], [wide - 0.04, 1.3], [wide, 1.36]], colour: dark, segs: 72 });
  part.ribs("white", 0.74, 0.4, wide - 0.05, 1.28, 24, 0.02, dark, 0.2);
  // the experiment section: grey in front, a white belt behind it
  part.turn("white", { profile: [[wide, 1.36], [wide, first]], colour: (_, y) => (y < 3.55 ? grey : white), rows: [3.55], segs: 72 });
  part.turn("white", { profile: [[wide, first], [narrow, second]], colour: grey, segs: 72 });
  for (const y of [1.38, 2.45, 3.55, 4.6, first]) part.band("white", wide, y - 0.035, y + 0.035, 0.022, y < 3.5 ? "#6c6f71" : "#c9c7bf", { segs: 72 });
  part.ribs("white", wide, first + 0.06, narrow, second - 0.06, 36, 0.018, "#66696b", 0.22);
  // the service module and its flared end
  part.turn("white", { profile: [[narrow, second], [narrow, top - 0.32], [narrow + 0.12, top - 0.05], [narrow + 0.12, top]], colour: white, segs: 72 });
  part.turn("soot", { profile: [[narrow + 0.12, top], [narrow, top - 0.12], [0.001, top - 0.12]], colour: "#2a2b2d", segs: 48 });
  for (const y of [second, 8.25, 9.3]) part.band("white", narrow, y - 0.03, y + 0.03, 0.02, "#c4c2ba", { segs: 72 });
  part.boxes("engine-metal", narrow, 7.75, [0, 60, 120, 180, 240, 300], 0.16, 0.2, 0.1, "#7d8084");
  // the wings: five panels each, on a three-cornered yoke
  const [long, chord, y] = [figure(more.panelLength?.value), 3, 8.75];
  for (const side of [1, -1]) {
    const root = narrow + 0.75;
    part.pipe("engine-metal", [[side * narrow, y, 0], [side * (narrow + 0.2), y, 0]], 0.13, "#8e9195", 16);
    for (const end of [-1, 1]) part.pipe("engine-metal", [[side * (narrow + 0.2), y, 0], [side * root, y + end * (chord / 2 - 0.1), 0]], 0.03, "#a9adb1", 8);
    for (let i = 0; i < 5; i++) {
      const [from, to] = [root + (i * long) / 5 + 0.03, root + ((i + 1) * long) / 5 - 0.03];
      part.beam("engine-metal", [side * from, y, 0], [side * to, y, 0], chord, 0.04, [0, 1, 0], "#a7a294");
      for (const face of [1, -1])
        for (const tile of solarTiles([side * from, y - chord / 2, face * 0.024], [side * (to - from), 0, 0], [0, chord, 0], [4, 8], 0.022)) part.flat(tile.line ? "engine-metal" : "solar", tile.corners, tile.line ? "#a49f90" : "#1b2546", [0, 0, face]);
    }
  }
  // the dish on its mast
  part.pipe("engine-metal", [[0, second + 0.1, narrow - 0.05], [0, second + 0.1, narrow + 0.62]], 0.035, "#a9adb1", 10);
const bowl = [[0.04, 0], [0.24, 0.045], [0.45, 0.16]] as const;
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 32; i++) {
      const at = ([r, out]: readonly [number, number], a: number): V3 => [Math.sin(a) * r, second + 0.1 + Math.cos(a) * r, narrow + 0.62 + out];
      const [a, b] = [(i * Math.PI) / 16, ((i + 1) * Math.PI) / 16];
      for (const face of [1, -1]) part.flat("white", [at(bowl[k], a), at(bowl[k], b), at(bowl[k + 1], b), at(bowl[k + 1], a)].map((p) => along(p, [0, 0, 1], face * 0.004)), "#cfcdc6", [0, 0, face]);
    }
  part.pipe("engine-metal", [[0, second + 0.1, narrow + 0.62], [0, second + 0.1, narrow + 0.9]], 0.02, "#a9adb1", 8);
}

/** One Starlink array: panels that fold, a line across the middle of each, and cells on the lit side. */
function starlinkArray(part: Part, from: number, to: number, high: number, panels: number, halves: number, cells: readonly [number, number]): void {
  const pitch = (to - from) / panels;
  for (let i = 0; i < panels; i++) {
    const [a, b] = [from + i * pitch + Math.sign(pitch) * 0.006, from + (i + 1) * pitch - Math.sign(pitch) * 0.006];
    part.beam("white", [a, high / 2, 0.015], [b, high / 2, 0.015], high, 0.022, [0, 1, 0], "#a9a69c");
    for (let j = 0; j < halves; j++)
      for (const tile of solarTiles([a, (j * high) / halves + 0.012, 0.0275], [b - a, 0, 0], [0, high / halves - 0.024, 0], cells, 0.009)) part.flat(tile.line ? "engine-metal" : "solar", tile.corners, tile.line ? "#7f8796" : "#1d2f66", [0, 0, 1]);
  }
}

/** A dish on its arm, open towards the view. */
function dish(part: Part, [x, y, z]: V3, r: number): void {
  const at = (ring: number, i: number, off: number): V3 => {
    const [far, a] = [(r * ring) / 4, (i * Math.PI) / 16];
    return [x + Math.cos(a) * far, y + Math.sin(a) * far, z + (far * far) / (r * 3.4) + off];
  };
  for (let ring = 0; ring < 4; ring++)
    for (let i = 0; i < 32; i++)
      for (const face of [1, -1]) {
        const points = [at(ring, i, face * 0.002), at(ring + 1, i, face * 0.002), at(ring + 1, i + 1, face * 0.002), at(ring, i + 1, face * 0.002)];
        part.flat("satin", ring ? points : points.slice(0, 3), face > 0 ? "#c9ccd0" : "#8e9195", [0, 0, face]);
      }
  part.pipe("engine-metal", [[x, y, z], [x, y, z + r * 0.62]], 0.009, "#a9adb1", 8);
}

/** F9-1: the bus as the one in the California Science Center, its ribbed side towards the view, and one array of twelve panels. */
function starlinkF91(part: Part): void {
  const size = (name: string) => figure(STARLINK_F9_1.facts.sizes?.[name]?.value);
  const [long, wide, reach, chord] = [size("Bus length"), size("Bus width"), size("Solar array length"), size("Solar array width")];
  const [half, deep] = [wide / 2, 0.1];
  const cream = "#e4ddcd";
  // the plate: its corners stepped in, as the photograph shows
  const outline: [number, number][] = [[-half + 0.2, 0], [half - 0.3, 0], [half, 0.42], [half, long - 0.3], [half - 0.12, long], [-half + 0.24, long], [-half, long - 0.36], [-half, 0.5]];
  const plate = (z: number, face: number) => part.flat("white", outline.map(([x, y]): V3 => [x, y, z]), face > 0 ? cream : "#d8d6cf", [0, 0, face]);
  plate(0.02, 1);
  plate(0, -1);
  outline.forEach(([x, y], i) => {
    const [p, q] = outline[(i + 1) % outline.length];
    part.beam("white", [x, y, deep / 2], [p, q, deep / 2], 0.014, deep, [q - y, x - p, 0], cream);
  });
  // the ribs that stand on it
  const edge = (y: number): [number, number] => {
    const xs = outline.flatMap(([x, at], i) => {
      const [p, q] = outline[(i + 1) % outline.length];
      return (at - y) * (q - y) < 0 ? [x + ((p - x) * (y - at)) / (q - at)] : [];
    });
    return [Math.min(...xs), Math.max(...xs)];
  };
  for (let i = 1; i < 11; i++) {
    const y = (i * long) / 11;
    const [a, b] = edge(y);
    part.beam("white", [a, y, 0.055], [b, y, 0.055], 0.01, 0.07, [0, 1, 0], cream);
  }
  for (const x of [-0.33, 0, 0.33]) part.beam("white", [x, 0.02, 0.05], [x, long - 0.02, 0.05], 0.01, 0.06, [1, 0, 0], cream);
  for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) part.beam("white", [a * 0.2, long / 2 + b * 0.22, 0.05], [a * (half - 0.04), long / 2 + b * 0.74, 0.05], 0.01, 0.06, [0, 1, 0], cream);
  // the grey box in the middle, the two dark struts beside it and the white wiring
  part.beam("engine-metal", [0.02, long / 2 - 0.2, 0.08], [0.02, long / 2 + 0.2, 0.08], 0.3, 0.1, [1, 0, 0], "#7d8386");
  for (const turn of [-1, 1]) part.beam("engine-metal", [0.02 - 0.13, long / 2 - turn * 0.18, 0.134], [0.02 + 0.13, long / 2 + turn * 0.18, 0.134], 0.016, 0.012, [0, 1, 0], "#9aa0a3");
  for (const y of [long / 2 - 0.36, long / 2 - 0.84]) part.pipe("soot", [[-0.2, y, 0.11], [0.22, y, 0.11]], 0.014, "#2b2d30", 10);
  for (const x of [-0.14, 0.16]) part.pipe("white", [[x, 0.3, 0.095], [x * 1.4, 0.8, 0.1], [x * 0.7, 1.12, 0.1], [x * 1.9, 1.5, 0.1], [x * 1.2, 1.95, 0.1], [x * 1.7, 2.5, 0.095]], 0.007, "#f1ede2", 6);
  // two silver tanks along the far edge, the thruster and the dark heads of the instruments round the rim
  for (const x of [-half - 0.035, -half - 0.115]) part.pipe("satin", [[x, 1.62, 0.05], [x, 1.65, 0.05], [x, 2.05, 0.05], [x, 2.08, 0.05]], 0.042, "#c3c1ba", 18);
  part.pipe("soot", [[-half, long / 2, 0.05], [-half - 0.09, long / 2, 0.05], [-half - 0.13, long / 2, 0.05]], 0.085, "#1c1d1f", 24, 0.1);
  for (const [x, y] of [[-half - 0.02, 0.36], [-half - 0.02, long - 0.52], [half - 0.05, long + 0.05], [-0.1, -0.01]] as const) {
    part.ball("soot", [x, y, 0.08], 0.085, "#1f2022", 24);
    part.beam("soot", [x, y - 0.06, 0.03], [x, y + 0.06, 0.03], 0.12, 0.06, [1, 0, 0], "#2b2d30");
  }
  for (const [x, y, arm] of [[-half + 0.06, long + 0.02, long - 0.2], [half - 0.16, 0.075, 0.25]] as const) {
    part.beam("engine-metal", [x, y, 0.04], [x + (y > 1 ? 0.13 : -0.04), arm, 0.04], 0.05, 0.04, [1, 0, 0], "#b7b0a0");
    part.beam("engine-metal", [x, y - 0.05, 0.03], [x, y + 0.05, 0.03], 0.1, 0.05, [1, 0, 0], "#b7b0a0");
    dish(part, [x, y, 0.08], 0.165);
  }
  starlinkArray(part, half, half + reach, chord, 12, 2, [4, 8]);
}

/** F9-2: the filing's plate, and its two arrays with cells. No picture read here shows how its panels fold, so no folds are drawn. */
function starlinkF92(part: Part): void {
  const size = (name: string) => figure(STARLINK_F9_2.facts.sizes?.[name]?.value);
  const [long, wide, reach, chord] = [size("Bus length"), size("Bus width"), size("Solar array length"), size("Solar array width")];
  part.beam("white", [0, 0, 0.05], [0, long, 0.05], wide, 0.1, [1, 0, 0], "#dedcd4");
  for (const side of [-1, 1]) starlinkArray(part, (side * wide) / 2, side * (wide / 2 + reach), chord, 1, 1, [48, 16]);
}

const NONE = "Drawn here from the sourced sizes and judged from photographs. No name or mark is drawn.";
export const SATELLITES: readonly Detail[] = [
  { file: "sputnik-1-craft", title: "Sputnik 1", changes: NONE, make: sputnik },
  { file: "lageos-craft", title: "LAGEOS-1", changes: NONE, make: lageos },
  { file: "explorer-1-craft", title: "Explorer 1", changes: NONE, make: explorer },
  { file: "vanguard-1-craft", title: "Vanguard 1", changes: NONE, make: vanguard },
  { file: "tiangong-1-craft", title: "Tiangong-1", changes: NONE, make: tiangong },
  { file: "starlink-f9-1-craft", title: "Starlink F9-1", changes: NONE, make: starlinkF91 },
  { file: "starlink-f9-2-craft", title: "Starlink F9-2", changes: "Drawn here from the sizes in the operator's filing. No name or mark is drawn.", make: starlinkF92 },
];
