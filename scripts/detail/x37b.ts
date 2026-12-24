// The X-37B for the painted look. The sizes are the sourced ones in src/data; the outlines are those of src/model/x37b.ts, and the fittings are judged from the Air Force's photographs.
import { X_37B_LONG } from "../../src/data/x37b.ts";
import { angleAt, angleUnder, onSlice, sliceAt } from "../../src/model/spaceplanes.ts";
import { X_37B_AT, X_37B_BODY } from "../../src/model/x37b.ts";
import { nozzle } from "./cargo.ts";
import { round, skin } from "./craft.ts";
import { along, chance, type Finish, type Part, shade, type V3 } from "./kit.ts";
import type { Detail } from "./paint.ts";
import { type Body, foil, onBody, Turned } from "./spaceplanes.ts";

const [TILE, FELT, CREAM, STAIN, AMBER, STENCIL] = ["#2a2b30", "#d9dad8", "#e6e1d0", "#e2d8b8", "#dac796", "#a7aaad"];
const y = (at: number) => X_37B_LONG - at;
const body: Body = { table: X_37B_BODY, y };

/** A place on the skin by its height towards the belly and not by its angle. */
const spot = (at: number, z: number, side: number, lift: number) => onBody(body, at, angleAt(sliceAt(X_37B_BODY, at), z), side, lift);
/** A panel that follows the skin between two places back from the nose and two heights. */
function panel(part: Part, finish: Finish, side: number, [a0, a1]: readonly [number, number], [z0, z1]: readonly [number, number], colour: string, lift: number): void {
  part.flat(finish, [spot(a0, z0, side, lift), spot(a1, z0, side, lift), spot(a1, z1, side, lift), spot(a0, z1, side, lift)].map(({ p }) => p), colour, spot((a0 + a1) / 2, (z0 + z1) / 2, side, 0).n);
}
/** A thin line along places on the skin. */
function seam(part: Part, side: number, path: readonly (readonly [at: number, angle: number])[], wide: number, colour: string, lift = 0.006): void {
  const points = path.map(([at, angle]) => onBody(body, at, angle, side, lift));
  for (let i = 0; i + 1 < points.length; i++) {
    const [a, b] = [points[i], points[i + 1]];
    const run = [b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]];
    const edge = (n: V3): V3 => {
      const s: V3 = [n[1] * run[2] - n[2] * run[1], n[2] * run[0] - n[0] * run[2], n[0] * run[1] - n[1] * run[0]];
      const long = Math.hypot(...s) || 1;
      return [s[0] / long, s[1] / long, s[2] / long];
    };
    const [s, t] = [edge(a.n), edge(b.n)];
    part.flat("white", [along(a.p, s, wide / 2), along(b.p, t, wide / 2), along(b.p, t, -wide / 2), along(a.p, s, -wide / 2)], colour, a.n);
  }
}
/** A round opening with a pale rim. */
function port(part: Part, { p, n }: { p: V3; n: V3 }, r: number): void {
  part.disc("engine-metal", p, n, r, STENCIL, { sides: 12 });
  part.disc("soot", along(p, n, 0.004), n, r * 0.72, "#121316", { sides: 12 });
}

function x37b(to: Part): void {
  const part = new Turned(to);
  const { end, dark, lead, trail, wing, fin, flap, bell, strip, doors } = X_37B_AT;
  const steps = (from: number, to: number, count: number) => Array.from({ length: count }, (_, i) => from + ((to - from) * (i + 1)) / count);
  const [B, C, W, T] = [4, 5, 5, 4];
  // one row on each side of a step in the dark tiles' edge, so the edge stays sharp
  const ats = [0, 0.012, 0.045, 0.085, 0.14, 0.24, 0.36, 0.375, 0.41, 0.5, 0.62, 0.8, 1.05, 1.35, 1.3501, 1.63, 1.6301, 1.91, 1.9101, 2.2, 2.53, ...steps(2.53, 5.4, 10), 5.4001, ...steps(5.4, 6.17, 3), ...steps(6.17, 6.7, 2), ...steps(6.7, end, 6)];
  const edgeAt = (at: number): number => {
    const i = Math.max(1, dark.findIndex(([a]) => a >= at));
    const [[a0, z0], [a1, z1]] = [dark[i - 1], dark[i]];
    return at <= dark[0][0] ? -9 : a1 === a0 ? z1 : z0 + (z1 - z0) * Math.min(1, Math.max(0, (at - a0) / (a1 - a0)));
  };
  const angles = (at: number): number[] => {
    const slice = sliceAt(X_37B_BODY, at);
    const spread = (a: number, b: number, count: number) => Array.from({ length: count }, (_, k) => a + ((b - a) * (k + 1)) / count);
    const under = angleUnder(slice, 0.84 * slice[1]);
    const edge = at <= dark[0][0] ? 180 : angleAt(slice, Math.max(edgeAt(at), slice[4]));
    const top = Math.max(edge, angleAt(slice, slice[4] + 0.24));
    return [0, ...Array.from({ length: B }, (_, k) => angleUnder(slice, (0.84 * slice[1] * (k + 1)) / B)), ...spread(under, edge, C), ...spread(edge, top, W), ...spread(top, 180, T)];
  };
  for (const side of [1, -1]) {
    const rows = ats.map((at) => angles(at).map((a): V3 => {
      const [x, z] = onSlice(sliceAt(X_37B_BODY, at), a);
      return [x * side, y(at), z];
    }));
    skin(part, rows, (j) => [0, y((ats[j] + ats[j + 1]) / 2 + 0.25), 0.1], (j, i) => {
      const at = (ats[j] + ats[j + 1]) / 2;
      if (ats[j + 1] - ats[j] < 0.001) return null;
      if (i < B + C) return ["white", shade(TILE, 0.8 + 0.42 * chance(i + (side > 0 ? 40 : 0), j, 3))];
      if (at < dark[0][0]) return null;
      if (i < B + C + W) return ["white", shade(FELT, 0.95 + 0.07 * chance(i, Math.floor(j / 2), side + 4))];
      const worn = chance(i, j, side + 8);
      if (at < doors.from) return ["white", at < 0.7 ? STAIN : FELT];
      if (at < doors.from + 0.2) return ["white", worn < 0.6 ? AMBER : STAIN];
      return ["white", i === B + C + W && worn < 0.35 ? AMBER : shade(worn < 0.45 ? STAIN : CREAM, 0.98 + 0.04 * chance(i, j, side))];
    });
    const slice = (at: number) => sliceAt(X_37B_BODY, at);
    // the seams of the blankets, the edges of the bay's doors and the pale marks on the tiles
    for (const at of [2.53, 3.1, 3.66, 4.24, 4.82, 5.39, 5.95, 6.55, 7.0, 7.6]) {
      const door = at === doors.from || at === doors.to;
      seam(part, side, angles(at).slice(B + C, B + C + W + 1 + (door ? T : 0)).map((angle) => [at, angle]), door ? 0.02 : 0.012, door ? "#9c9784" : "#b0b2b1");
    }
    const alongside = (z: number, from: number, to: number, wide: number, colour: string) => seam(part, side, [from, ...steps(from, to, 10)].map((at) => [at, angleAt(slice(at), z)]), wide, colour);
    alongside(doors.z, 0.9 + 0.4, 8.26, 0.016, "#a5a291");
    alongside(-0.2, 2, 6.6, 0.01, "#b7b9b8");
    alongside(0.27, 1.95, 5.38, 0.01, "#b7b9b8");
    seam(part, side, [[doors.from, 179.9], [4.2, 179.9], [5.6, 179.9], [doors.to, 179.9]], 0.014, "#a5a291");
    for (let j = 7; j + 1 < ats.length; j++) for (let i = 1; i < B + C; i++) {
      if (ats[j + 1] - ats[j] < 0.05 || chance(i, j, side + 9) < 0.55) continue;
      const at = (ats[j] + ats[j + 1]) / 2;
      const list = angles(at);
      const { p, n } = onBody(body, at, (list[i] + list[i + 1]) / 2, side, 0.007);
      const s: V3 = [-n[2], 0, n[0]];
      const [long, thin]: [V3, V3] = chance(j, i, side) < 0.5 ? [[0, 1, 0], s] : [s, [0, 1, 0]];
      part.flat("white", [along(p, long, 0.045), along(along(p, long, -0.03), thin, 0.008), along(along(p, long, -0.03), thin, -0.008)], STENCIL, n);
    }
    // the long dark strip on the side, with its rod
    const count = 13;
    const at = (k: number) => strip.from + ((strip.to - strip.from) * k) / count;
    for (let k = 0; k < count; k++) panel(part, "white", side, [at(k) + 0.004, at(k + 1) - 0.004], [strip.low, strip.high], shade("#33343a", 0.82 + 0.4 * chance(k, side)), 0.01);
    for (let k = 1; k < count; k += 2) panel(part, "white", side, [at(k) - 0.012, at(k) + 0.012], [0.045, 0.02], STENCIL, 0.016);
    part.pipe("soot", [0, 1, 2, 3].map((k) => spot(strip.from + 0.04 + ((strip.to - strip.from - 0.08) * k) / 3, strip.high - 0.012, side, 0.02).p), 0.017, "#1d1e21", 6);
    panel(part, "white", side, [2.86, 3.01], [0.46, 0.3], "#55524c", 0.012);
    panel(part, "white", side, [2.9, 2.97], [0.4, 0.37], STENCIL, 0.018);
    panel(part, "white", side, [6.58, 6.88], [-0.36, -0.54], "#efe8d2", 0.012);
    panel(part, "white", side, [1.42, 1.55], [0.05, 0.03], STENCIL, 0.01);
    // the thrusters at the tail, with thin pale lines between them, and rows of pins
    for (const [z, first] of [[0.03, 7.66], [0.33, 7.6]] as const) {
      panel(part, "white", side, [first, 8.2], [z + 0.006, z - 0.006], STENCIL, 0.008);
      for (const back of [first, 7.84, 7.99]) port(part, spot(back, z, side, 0.012), back === first ? 0.062 : 0.052);
    }
    for (const back of [6.95, 7.22, 7.47]) for (const z of [-0.12, 0, 0.12, 0.24, 0.36]) part.disc("white", spot(back, z, side, 0.008).p, spot(back, z, side, 0).n, 0.016, "#c9cccd", { sides: 5 });
    // the ports in the nose: two that look ahead and one on the side
    const eye = onBody(body, 0.27, 180 - 9.5, side, 0.004);
    port(part, { p: along(eye.p, [0, 1, 0], 0.01), n: [eye.n[0] * 0.3, 0.75, eye.n[2] * 0.65] }, 0.056);
    seam(part, side, [[0.31, 170.5], [0.36, 172]], 0.012, STENCIL);
    port(part, spot(0.55, 0.2, side, 0.008), 0.05);
    port(part, spot(0.42, 0.02, side, 0.008), 0.032);
    // the joints of the big tiles on the nose
    for (const back of [0.14, 0.36]) seam(part, side, [1, 25, 50, 75, 100, 125, 150, 179].map((a) => [back, a]), 0.009, "#4c4e54");
    for (const a of [30, 62, 95, 130]) seam(part, side, [[0.04, a], [0.14, a], [0.36, a + 6]], 0.009, "#4c4e54");
  }
  // the pale end of the body with its fittings
  const last = angles(end).map((a) => onSlice(sliceAt(X_37B_BODY, end), a));
  const back: V3 = [0, -1, 0];
  for (const side of [1, -1]) for (let i = 0; i + 1 < last.length; i++) {
    const [[x0, z0], [x1, z1]] = [last[i], last[i + 1]];
    const inner = (x: number, z: number): V3 => [x * side * 0.96, y(end), z * 0.96];
    part.flat("white", [[x0 * side, y(end), z0], [x1 * side, y(end), z1], inner(x1, z1), inner(x0, z0)], "#8d7850", back);
    part.flat("white", [inner(x0, z0), inner(x1, z1), [0, y(end), 0]], shade("#dccfa9", 0.95 + 0.09 * chance(i, side)), back);
  }
  const face = (x: number, z: number, off = 0.004): V3 => [x, y(end) - off, z];
  part.flat("white", [face(-0.38, -0.46), face(0.34, -0.46), face(0.34, -0.1), face(-0.38, -0.1)], "#cfa77c", back);
  for (const x of [0.24, -0.21]) part.disc("soot", face(x, -0.3, 0.008), back, 0.105, "#2a2725", { sides: 18 });
  for (const [x, z] of [[0.36, -0.6], [-0.33, -0.6], [0.85, -0.19], [-0.82, -0.2], [0.63, 0.55], [-0.63, 0.53], [-0.71, 0.29]] as const) part.disc("soot", face(x, z, 0.008), back, 0.042, "#33302b", { sides: 8 });
  for (const x of [0.56, -0.53]) part.pipe("engine-metal", [face(x, 0.01, -0.02), face(x, 0.01, 0.1)], 0.035, "#4a4a4c", 10);
  part.beam("engine-metal", face(0.27, 0.13, -0.02), face(0.27, 0.13, 0.26), 0.38, 0.35, [1, 0, 0], "#55575b");
  part.beam("engine-metal", face(0.27, 0.13, 0.26), face(0.27, 0.13, 0.27), 0.3, 0.27, [1, 0, 0], "#34363a");
  part.disc("engine-metal", face(bell.x, bell.z), back, 0.19, "#6b665d", { sides: 20 });
  nozzle(part, [bell.x, bell.z], 0, bell.r, y(end) + 0.01, "#4c4a49");
  // the wings: dark below and along the front edge, white on top, with a grey flap at the back
  const chord = [[0, 0], [0.02, 0.45], [0.08, 0.8], [0.3, 1], [0.76, 0.8], [0.78, 0.76], [1, 0.22]] as const;
  for (const side of [1, -1]) {
    const stations = [...lead.slice(0, 3), [4.75, 1.79] as const, ...lead.slice(3)].map(([at, x], k, all) => {
      const share = (x - lead[0][1]) / (lead[4][1] - lead[0][1]);
      const z = wing[0] + (wing[1] - wing[0]) * share;
      return { lead: [x * side, y(at), z] as V3, trail: [x * side, y(k === 0 ? trail - 0.05 : trail), z] as V3, half: k === all.length - 1 ? 0.03 : 0.1 - 0.05 * share };
    });
    foil(part, stations, chord, [0, 0, -1], (upper, i, k) => (k === 4 ? "#4a4b4e" : !upper ? shade(TILE, 0.8 + 0.42 * chance(i, k, side + 13)) : k < 2 ? "#4b4d52" : k === 5 ? shade("#9b9da0", 0.95 + 0.1 * chance(i, side)) : i > 3 ? "#8f9296" : shade("#e2e2de", 0.96 + 0.05 * chance(i, k))));
  }
  // the two tail fins, with their thick back edges
  const [out, up] = [fin.tip[0] - fin.foot[0], fin.tip[1] - fin.foot[1]];
  const edge = (from: number, to: number) => (share: number) => {
    const line = fin.outline.slice(from, to + 1);
    const i = Math.max(1, line.findIndex(([, s]) => s >= share));
    return line[i - 1][0] + ((line[i][0] - line[i - 1][0]) * (share - line[i - 1][1])) / (line[i][1] - line[i - 1][1]);
  };
  for (const side of [1, -1]) {
    const long = Math.hypot(out, up);
    const stations = [-0.06, 0.12, 0.32, 0.52, 0.72, 0.86, 0.93, 0.985, 1].map((share) => {
      const at = (back: number): V3 => [side * (fin.foot[0] + out * share), y(back), fin.foot[1] + up * share];
      return { lead: at(share < 0 ? 7.15 : edge(0, 3)(share)), trail: at(8.1 + 0.7 * share), half: 0.055 - 0.018 * share };
    });
    foil(part, stations, [[0, 0], [0.03, 0.5], [0.14, 0.85], [0.42, 1], [0.7, 1], [1, 0.95]], [(side * up) / long, 0, -out / long], (upper, i, k) => (k < 1 ? "#5a5c61" : shade(upper ? "#85888b" : "#5d6064", 0.93 + 0.12 * chance(i, k, side + 17))));
  }
  // the flap under the engine
  const { half } = flap;
  const [near, far] = [y(end), y(flap.end)];
  for (let i = 0; i < 4; i++) {
    const [x0, x1] = [-half + (i * half) / 2, -half + ((i + 1) * half) / 2];
    for (let k = 0; k < 2; k++) {
      const at = (x: number, t: number, deep: number): V3 => [x, near + (far - near) * t, flap.foot + (flap.tip - flap.foot) * t - deep];
      part.flat("white", [at(x0, k / 2, 0), at(x1, k / 2, 0), at(x1, (k + 1) / 2, 0), at(x0, (k + 1) / 2, 0)], shade(TILE, 0.8 + 0.42 * chance(i, k, 23)), [0, -0.25, 1]);
      part.flat("white", [at(x0, k / 2, 0.16), at(x1, k / 2, 0.16), at(x1, (k + 1) / 2, 0.14), at(x0, (k + 1) / 2, 0.14)], shade("#3c3e43", 0.9 + 0.2 * chance(i, k, 29)), [0, 0, -1]);
    }
    part.flat("white", [[x0, far, flap.tip], [x1, far, flap.tip], [x1, far, flap.tip - 0.14], [x0, far, flap.tip - 0.14]], "#77797c", back);
  }
  for (const s of [1, -1]) part.flat("white", [[s * half, near, flap.foot], [s * half, far, flap.tip], [s * half, far, flap.tip - 0.14], [s * half, near, flap.foot - 0.16]], "#45474b", [s, 0, 0]);
  for (const az of round(2, 90)) part.beam("engine-metal", [Math.sin((az * Math.PI) / 180) * 0.4, near + 0.02, flap.foot - 0.2], [Math.sin((az * Math.PI) / 180) * 0.4, near - 0.12, flap.foot - 0.16], 0.07, 0.07, [1, 0, 0], "#6a6d71");
}

const OWN = "This package's own shapes. The length and the wingspan are sourced; the outlines, fittings and colours are judged from photographs. No name, flag or mark is drawn.";
export const X_37B: readonly Detail[] = [{ file: "x-37b-craft", title: "X-37B", changes: OWN, make: x37b }];
