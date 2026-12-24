// The first small satellites, for the painted look. Sizes are the sourced ones in src/data; what is judged from photographs says so.
import { VANGUARD_ANTENNA_DIAMETER, VANGUARD_DIAMETER, VANGUARD_SPAN } from "../../src/data/vanguard.ts";
import { EXPLORER_1 } from "../../src/data/explorer.ts";
import { LAGEOS_1 } from "../../src/data/lageos.ts";
import { SPUTNIK_1, SPUTNIK_DIAMETER } from "../../src/data/sputnik.ts";
import { SPUTNIK_FOOT } from "../../src/model/sputnik.ts";
import { along, near, type Part, polar, type V3 } from "./kit.ts";
import type { Detail } from "./paint.ts";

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
  for (const az of [0, 90, 180, 270]) {
    const length = figure(az % 180 === 0 ? shortAntennaLength?.value : longAntennaLength?.value);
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
  for (const [az, down] of [[45, 48], [45, 76]] as const) {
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

const NONE = "Drawn here from the sourced sizes and judged from photographs. No name or mark is drawn.";
export const SATELLITES: readonly Detail[] = [
  { file: "sputnik-1-craft", title: "Sputnik 1", changes: NONE, make: sputnik },
  { file: "lageos-craft", title: "LAGEOS-1", changes: NONE, make: lageos },
  { file: "explorer-1-craft", title: "Explorer 1", changes: NONE, make: explorer },
  { file: "vanguard-1-craft", title: "Vanguard 1", changes: NONE, make: vanguard },
];
