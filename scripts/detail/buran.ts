// Buran for the painted look. The sizes are the sourced ones in src/data; the outlines are those of src/model/buran.ts, and the fittings and the paint are judged from photographs of the roll-out, the pad and the landing. It stands as the Shuttle's orbiter does, with its belly towards +z.
import { BURAN_LONG } from "../../src/data/buran.ts";
import { BURAN_AT, BURAN_BODY, BURAN_PANES } from "../../src/model/buran.ts";
import { angleAcross, angleAt, angleUnder, onSlice, sliceAt } from "../../src/model/spaceplanes.ts";
import { skin } from "./craft.ts";
import { along, chance, type Finish, type Part, shade, type V3 } from "./kit.ts";
import type { Detail } from "./paint.ts";
import { type Body, foil, onBody, panelOn, port, read, seamOn, spotOn } from "./spaceplanes.ts";

const [TILE, FELT, CAP, JOINT, GLASS] = ["#25262b", "#e3e2dc", "#3b3c41", "#8d8379", "#59626c"];
const y = (at: number) => BURAN_LONG - at;
const body: Body = { table: BURAN_BODY, y };
const steps = (from: number, to: number, count: number) => Array.from({ length: count }, (_, i) => from + ((to - from) * (i + 1)) / count);

function buran(part: Part): void {
  const { end, dark, doors, lead, hinge, trail, wing, fin, engines, pod, flap } = BURAN_AT;
  const [B, C, W, T] = [4, 5, 5, 5];
  const ats = [0, 0.01, 0.04, 0.09, 0.16, 0.28, 0.45, 0.6, 0.78, 0.95, 1.2, 1.4, 1.6, ...steps(1.6, 5.1, 7), ...steps(5.1, 6.4, 4), 6.75, 6.7501, 7.1, 7.6, 8, 8.0001, ...steps(8, 26.85, 13), ...steps(26.85, end, 5)];
  const angles = (at: number): number[] => {
    const slice = sliceAt(BURAN_BODY, at);
    const spread = (a: number, b: number, count: number) => Array.from({ length: count }, (_, k) => a + ((b - a) * (k + 1)) / count);
    const under = angleUnder(slice, 0.86 * slice[1]);
    const step = dark.findIndex(([a]) => a > at);
    const line = step < 0 ? dark[dark.length - 1][1] : dark[step - 1]?.[0] === at ? dark[step - 1][1] : read(dark, at);
    const edge = at <= dark[1][0] ? 180 : angleAt(slice, Math.max(line, slice[4]));
    const top = Math.max(edge, angleAt(slice, Math.max(doors.z, slice[4] + 0.4)));
    return [0, ...Array.from({ length: B }, (_, k) => angleUnder(slice, (0.86 * slice[1] * (k + 1)) / B)), ...spread(under, edge, C), ...spread(edge, top, W), ...spread(top, 180, T)];
  };
  const pane = (side: number, corners: readonly (readonly [number, number])[], grow: number, colour: string, lift: number): void => {
    const middle = [0, 1].map((k) => corners.reduce((sum, c) => sum + c[k], 0) / 4);
    const [a, b, c, d] = corners.map(([at, x]) => [at + Math.sign(at - middle[0]) * grow, x + Math.sign(x - middle[1]) * grow]);
    const at = (u: number, v: number) => {
      const [back, x] = [0, 1].map((k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v);
      return onBody(body, back, angleAcross(sliceAt(BURAN_BODY, back), Math.max(0.02, x)), side, lift);
    };
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) part.flat("white", [at(i / 3, j / 3), at((i + 1) / 3, j / 3), at((i + 1) / 3, (j + 1) / 3), at(i / 3, (j + 1) / 3)].map(({ p }) => p), colour, at((i + 0.5) / 3, (j + 0.5) / 3).n);
  };
  for (const side of [1, -1]) {
    const rows = ats.map((at) => angles(at).map((a): V3 => {
      const [x, z] = onSlice(sliceAt(BURAN_BODY, at), a);
      return [x * side, y(at), z];
    }));
    skin(part, rows, (j) => [0, y((ats[j] + ats[j + 1]) / 2 + 0.4), 0.4], (j, i) => {
      const at = (ats[j] + ats[j + 1]) / 2;
      if (ats[j + 1] - ats[j] < 0.001) return null;
      if (i < B + C) return ["white", at < 0.78 ? shade(CAP, 0.96 + 0.08 * chance(i, j)) : shade(TILE, 0.84 + 0.36 * chance(i + (side > 0 ? 40 : 0), j, 3))];
      if (at < dark[1][0]) return null;
      return ["white", shade(FELT, (i < B + C + W ? 0.955 : 0.975) + 0.045 * chance(i, Math.floor(j / 2), side + 4))];
    });
    const seam = (path: readonly (readonly [number, number])[], wide: number, colour: string, lift?: number) => seamOn(part, body, side, path, wide, colour, lift);
    const beside = (z: number, from: number, to: number, wide: number, colour: string, count = 10) => seam([from, ...steps(from, to, count)].map((at) => [at, angleAt(sliceAt(BURAN_BODY, at), z)]), wide, colour);
    // the bay's doors with their hinges, and the joints of the body
    for (const at of doors.joints) seam(angles(at).slice(B + C + W).map((angle) => [at, angle]), 0.05, JOINT);
    beside(doors.z, doors.joints[0], doors.joints[4], 0.03, "#b3aca2");
    seam([doors.joints[0], ...steps(doors.joints[0], doors.joints[4], 6)].map((at) => [at, 179.99]), 0.03, "#b3aca2");
    for (const at of [7.05, 28.6]) seam(angles(at).slice(B + C).map((angle) => [at, angle]), 0.025, "#bdb8ae");
    const dot = (at: number, z: number, r: number, colour: string) => {
      const { p, n } = spotOn(body, at, z, side, 0.012);
      part.disc("white", p, n, r, colour, { sides: 8 });
    };
    for (let at = 9; at < 26.5; at += 1.16) dot(at, doors.z + 0.06, 0.045, "#6d665e");
    for (const at of [16, 20.7, 24.9]) panelOn(part, "white", body, side, [at - 0.24, at + 0.24], [0.5, 0.34], "#4a3a32", 0.012);
    for (const [at, z] of [[9.2, 1.32], [10.5, 0.62], [27.05, -1.62], [28.2, 0.35]] as const) dot(at, z, 0.1, "#2f2d2c");
    // the ragged edge of the dark tiles
    for (let k = 0; k < 14; k++) {
      const at = 1.8 + k * 0.34;
      if (chance(k, side, 5) < 0.4) continue;
      panelOn(part, "white", body, side, [at, at + 0.33], [read(dark, at + 0.17) + 0.05, read(dark, at + 0.17) - 0.05 - 0.09 * chance(k, 7)], shade(TILE, 0.9 + 0.3 * chance(k, side)), 0.01);
    }
    for (let k = 0; k < 14; k++) if (chance(k, side, 6) > 0.45) panelOn(part, "white", body, side, [8.05 + k * 0.42, 8.05 + k * 0.42 + 0.3], [2.16, 1.98 + 0.1 * chance(k, 9)], shade(TILE, 0.9 + 0.3 * chance(k, side)), 0.01);
    // the nose cap's ring
    seam([1, 25, 50, 75, 100, 125, 150, 179.9].map((a) => [0.78, a]), 0.035, "#15161a");
    // the panes: three on each side of the windscreen, one on the back
    for (const [k, corners] of BURAN_PANES.entries()) {
      pane(side, corners, k === 3 ? 0.06 : 0.09, k === 3 ? "#b1aca3" : "#2b2d32", 0.012);
      pane(side, corners, 0, k === 3 ? "#3a3f47" : GLASS, 0.02);
    }
    // the thrusters in the nose: four on each side and two rows on top
    for (const [at, z, r] of [[2.2, 1.2, 0.24], [2.66, 1.18, 0.24], [3.12, 0.92, 0.17], [3.14, 1.42, 0.17]] as const) port(part, spotOn(body, at, z, side, 0.014), r);
    for (const at of [2.05, 3]) port(part, onBody(body, at, angleAcross(sliceAt(BURAN_BODY, at), 0.48), side, 0.014), 0.16);
  }
  for (const at of [2.05, 3]) port(part, onBody(body, at, 179.99, 1, 0.014), 0.16);

  // the dark base: a rim, then a dome that stands out behind it
  const slice = sliceAt(BURAN_BODY, end);
  const ring = (share: number, at: number): V3[] => [1, -1].flatMap((side) => {
    const half = angles(end).map((a): V3 => {
      const [x, z] = onSlice(slice, a);
      return [x * side * share, y(at), z * share];
    });
    return side > 0 ? half : half.reverse().slice(1);
  });
  skin(part, [ring(1, end), ring(0.95, end + 0.06), ring(0.88, end + 0.5), ring(0.62, end + 0.85), ring(0.3, end + 1), ring(0.001, end + 1.03)], () => [0, y(end - 2), 0], (j, i) => ["white", shade(j === 0 ? "#4a4a4c" : "#232427", 0.9 + 0.25 * chance(i, j, 31))], true);
  for (const side of [1, -1]) {
    part.turn("engine-metal", { at: [side * engines.x, engines.z], profile: [[engines.r, y(engines.end)], [engines.r, y(engines.end) + 0.3], [engines.r * 0.86, y(engines.end) + 0.36], [engines.r * 0.8, y(end) - 0.5]], colour: (_, up) => (up < y(engines.end) + 0.31 ? "#8b8982" : "#3d3d3f"), rows: [y(engines.end) + 0.31], segs: 24 });
    part.turn("soot", { at: [side * engines.x, engines.z], profile: [[0.001, y(engines.end) + 0.42], [engines.r * 0.86, y(engines.end) + 0.1], [engines.r, y(engines.end)]], colour: "#a9a69c", segs: 24 });
  }
  part.beam("engine-metal", [0, y(31.2), -0.75], [0, y(32.1), -0.75], 0.95, 0.85, [1, 0, 0], "#77756e");
  part.beam("engine-metal", [0, y(32.1), -0.75], [0, y(32.35), -0.75], 0.6, 0.5, [1, 0, 0], "#47464a");
  part.pipe("engine-metal", [[0, y(30.3), -2.42], [0, y(32.15), -2.42]], 0.27, "#2e2e31", 14);
  part.disc("soot", [0, y(32.16), -2.42], [0, -1, 0], 0.2, "#7d7a73", { sides: 14 });

  // the pods beside the tail, with their thrusters
  for (const side of [1, -1]) {
    const back = (x: number) => pod.end + ((pod.out - pod.end) * (x - 1.6)) / 1.26;
    const near = pod.section.map(([x, z]): V3 => [x * side * 0.86, y(pod.from), z * 0.9]);
    const far = pod.section.map(([x, z]): V3 => [x * side, y(back(x)), z]);
    const whole = pod.section.map(([x, z]): V3 => [x * side, y(29.6), z]);
    const colours = [FELT, FELT, FELT, "#2a2b2e", "#2a2b2e"];
    for (const [p, q] of [[near, whole], [whole, far]]) for (let i = 0; i < 5; i++) {
      const k = (i + 1) % 5;
      const mid = [0, 2].map((c) => (p[i][c] + p[k][c]) / 2);
      part.flat("white", [p[i], p[k], q[k], q[i]], shade(colours[i], 0.97 + 0.04 * chance(i, side)), [mid[0] - side * 2.2, 0, mid[1] + 1]);
    }
    const slope: V3 = [side * 0.51, -0.86, 0];
    part.flat("white", far, "#c9c7c0", slope);
    for (const [x, z] of [[1.98, -1.3], [2.4, -0.72]] as const) port(part, { p: along([x * side, y(back(x)), z], slope, 0.012), n: slope }, 0.2);
    for (const at of [30.55, 31.02, 31.49, 31.96]) port(part, { p: [side * 2.785, y(at), -0.72], n: [side, 0, -0.07] }, 0.15);
    for (const at of [30.7, 31.25, 31.8]) for (const x of [1.82, 2.14]) port(part, { p: [side * x, y(at), -1.765], n: [side * 0.1, 0, -1] }, 0.12);
  }

  // the wings: white above with a black front edge, a dark line at the hinge and two elevons, black below
  for (const side of [1, -1]) {
    const across = [...lead.slice(0, 5), lead[5], lead[6], [lead[6][0] + 0.06, lead[6][1] + 0.09] as const, ...lead.slice(7)];
    const stations = across.map(([at, x], j) => {
      const share = Math.max(0, (x - 2.75) / (lead[10][1] - 2.75));
      const z = wing[0] + (wing[1] - wing[0]) * share;
      return { lead: [x * side, y(at), z - ([0.45, 0.38, 0.22, 0.1][j] ?? 0)] as V3, trail: [x * side, y(read(trail, x)), z] as V3, half: 0.65 - 0.5 * share };
    });
    const chord = (j: number) => {
      const [at, x] = across[j];
      const far = read(trail, x);
      const share = (back: number) => (back - at) / (far - at);
      const deep = Math.max(0.2, hinge - at);
      const band = Math.min(0.62 + 0.25 * Math.max(0, 1 - (x - 2.5) / 2), deep * 0.75);
      const slot = 0.8 - 0.045 * x;
      const thin = [0.15, 0.32, 0.65, 0.86][j] ?? 1;
      const most = j > 8 ? 0.62 : 1;
      return [[0, 0], [share(at + band * 0.12), 0.36 * thin], [share(at + band * 0.45), 0.62 * thin], [share(at + band), Math.min(most, 0.78 * thin)], [share(at + band + (deep - band) * 0.35), Math.min(most, 0.5 + 0.5 * thin)], [share(at + band + (deep - band) * 0.7), Math.min(most, 0.86)], [share(at + deep), 0.62], [share(Math.min(far - 0.4, at + deep + slot)), 0.5], [1, 0.12]] as const;
    };
    foil(part, stations, chord, [0, 0, -1], (upper, i, k) => (!upper ? shade(TILE, 0.84 + 0.36 * chance(i, k, side + 13)) : k < 3 ? shade("#202126", 0.9 + 0.25 * chance(i, k, side)) : k === 6 || i === 6 && k > 6 ? "#232428" : shade(FELT, 0.945 + 0.045 * chance(i, k, side + 2))));
  }

  // the tail fin: white with black edges, and black lines round the rudder
  const [front, rear] = [fin.lead.map(([at, z]) => [-z, at] as const), fin.trail.map(([at, z]) => [-z, at] as const)];
  const heights = [2.3, 2.7, 3.9, 4, 4.24, 4.5, 5.1, 6.4, 6.95, 7.3, 8.5, 9.75, 10, 10.45, 10.7];
  const line = (h: number) => (h < 4.24 ? 31.6 : h < 5.1 ? 31.6 - ((h - 4.24) * 0.5) / 0.86 : 31.1 + ((h - 5.1) * 3.4) / 4.9);
  const spans = heights.map((h) => ({ lead: [0, y(read(front, h)), -h] as V3, trail: [0, y(read(rear, h)), -h] as V3, half: 0.24 - 0.012 * h }));
  const finChord = (j: number) => {
    const h = heights[j];
    const [a, b] = [read(front, h), read(rear, h)];
    const share = (at: number) => Math.min(1, Math.max(0, (at - a) / (b - a)));
    const rod = Math.min(line(h), b - 0.9);
    return [[0, 0], [share(a + 0.1), 0.5], [share(Math.min(a + 0.42, rod - 0.3)), 0.8], [share((a + rod) / 2), 1], [share(rod), 0.9], [share(rod + 0.34), 0.85], [share(b - 0.26), 0.6], [1, 0.5]] as const;
  };
  const FIN = "#dddcd6";
  foil(part, spans, finChord, [1, 0, 0], (_, i, k) => {
    const h = (heights[i] + heights[i + 1]) / 2;
    const black = k < 2 || (k > 5 && h > 2.7) || h > 10.45 || (k > 3 && ((h > 4.24 && h < 4.5) || (h > 9.75 && h < 10))) || (k === 4 && h > 4.24 && h < 10);
    return black ? shade("#202126", 0.92 + 0.2 * chance(i, k, 41)) : shade(FIN, 0.97 + 0.04 * chance(i, k, 43));
  });
  for (const side of [1, -1]) part.flat("white", [[side * 0.17, y(32.55), -7.12], [side * 0.17, y(32.7), -7.46], [side * 0.11, y(34.48), -6.5], [side * 0.11, y(34.32), -6.16]], "#202126", [side, 0, 0]);

  // the flap below the engines
  const [near, far] = [y(end - 0.1), y(flap.end)];
  for (let i = 0; i < 6; i++) {
    const [x0, x1] = [-flap.half + (i * flap.half) / 3, -flap.half + ((i + 1) * flap.half) / 3];
    const at = (x: number, t: number, deep: number): V3 => [x, near + (far - near) * t, flap.foot + (flap.tip - flap.foot) * t - deep];
    for (let k = 0; k < 2; k++) {
      part.flat("white", [at(x0, k / 2, 0), at(x1, k / 2, 0), at(x1, (k + 1) / 2, 0), at(x0, (k + 1) / 2, 0)], shade(TILE, 0.84 + 0.36 * chance(i, k, 23)), [0, -0.3, 1]);
      part.flat("white", [at(x0, k / 2, 0.55 - k * 0.2), at(x1, k / 2, 0.55 - k * 0.2), at(x1, (k + 1) / 2, 0.35 - k * 0.2), at(x0, (k + 1) / 2, 0.35 - k * 0.2)], shade("#303136", 0.9 + 0.2 * chance(i, k, 29)), [0, 0, -1]);
    }
    part.flat("white", [at(x0, 1, 0), at(x1, 1, 0), at(x1, 1, 0.15), at(x0, 1, 0.15)], "#3a3b3f", [0, -1, 0]);
  }
  for (const s of [1, -1]) part.flat("white", [[s * flap.half, near, flap.foot], [s * flap.half, far, flap.tip], [s * flap.half, far, flap.tip - 0.15], [s * flap.half, near, flap.foot - 0.55]], "#2c2d31", [s, 0, 0]);
}

const OWN = "This package's own shapes. The length, the wingspan and the body's length and width are sourced; the outlines, fittings and colours are judged from photographs. No name, flag or mark is drawn.";
export const BURAN: readonly Detail[] = [{ file: "buran-orbiter", title: "Buran", changes: OWN, make: buran }];
