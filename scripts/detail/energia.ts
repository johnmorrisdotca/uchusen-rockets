// Energia in detail: the core with its ribbed collar, its bare nose and four bells, and the boosters with their four-nozzled engines, their slanted tops and the pale covers over the parachutes, judged from photographs and drawings. No lettering, no emblem.
import { type Part, polar, shade } from "./kit.ts";
import { bell, type Detail, patch } from "./paint.ts";

const PAINT = "#c3c4bf";
const GREY = "#b0b0ab";
const DARK = "#4d4c4b";
const BELL = "#4a4543";
const R = 7.75 / 2;
const BR = 3.92 / 2;
const X = 5.35;
const OUT = 17.65 / 2 - X;

function core(part: Part): void {
  const [foot, low, high, tip] = [4.5, 7.4, 48.2, 58.765];
  const nose = Array.from({ length: 11 }, (_, i): [number, number] => {
    const t = i / 10;
    return [i === 10 ? 0.001 : R * (1 - t ** 1.75), high + (tip - high) * t];
  });
  part.turn("white", { profile: [[3.1, foot], [R, low], [R, high]], segs: 48, rows: [low, 38.4, 42.8, 45.6], colour: (_, y) => (y < low ? DARK : y > 38.4 && y < 42.8 ? GREY : PAINT) });
  part.turn("white", { profile: nose, segs: 48, colour: "#a5a59f" });
  for (const y of [low, 8.6, 14, 20, 26, 32, 38.4, 42.8, 45.6, high]) part.band("white", R, y - 0.06, y + 0.06, 0.03, shade(PAINT, 0.86), { segs: 48 });
  part.ribs("white", R, 7.5, R, 8.5, 48, 0.05, PAINT);
  part.ribs("white", R, 38.5, R, 42.7, 60, 0.05, GREY);
  // the black sighting squares on the collar
  for (const az of [0, 90, 180, 270]) for (const [dy, side] of [[0, -1], [1, 1]] as const) patch(part, R + 0.05, 40.4 + dy, 41.4 + dy, az + side * 7.4, 1, "#1b1b1d");
  // the feed line and the cable covers, on the front and on the back, where the load rides
  for (const az of [-16, 0, 16, 164, 196]) part.tunnel("white", R, 8.8, R, 38.2, az, az % 180 === 0 ? 0.6 : 0.36, 0.2, shade(PAINT, 0.93));
  for (const az of [0, 90, 180, 270]) for (let i = 0; i < 9; i++) part.beam("white", polar(nose[i][0] + 0.02, nose[i][1], az), polar(nose[i + 1][0] + 0.02, nose[i + 1][1], az), 0.26, 0.12, polar(1, 0, az + 90), "#8f8f8a");
  // the four fittings that hold the load on its back
  for (const [az, y] of [[160, 11.2], [200, 11.2], [180, 28.4]] as const) part.beam("white", polar(R - 0.1, y, az), polar(R + 0.7, y + 0.25, az), 0.36, 0.36, [0, 1, 0], DARK);
  part.turn("bell", { profile: [[0.001, foot + 0.25], [2.8, foot + 0.15], [3.1, foot]], colour: "#3a3938", segs: 40 });
  for (const az of [45, 135, 225, 315]) {
    const [x, , z] = polar(1.95, 0, az);
    bell(part, [x, z], 0, 1.21, 4.7, "#3c3a3a", 24);
  }
}

/** A booster on side `sx`: its slanted top turns to the core, and its covers away from it. */
const booster = (sx: number) => (part: Part) => {
  const [foot, shoulder, cone, tip] = [2.5, 32.6, 39.01, 39.46];
  const lean = [(-sx * (BR - 0.45)) / (cone - shoulder), 0] as const;
  part.turn("white", { profile: [[BR, foot], [BR, shoulder]], segs: 36, rows: [4.4], colour: (_, y) => (y < 4.4 ? GREY : PAINT) });
  part.turn("white", { at: [-lean[0] * shoulder, 0], lean, profile: [[BR, shoulder], [0.45, cone], [0.3, cone + 0.32], [0.001, tip]], segs: 36, colour: GREY });
  for (const y of [4.4, 11.6, 16.6, 22, 27, shoulder]) part.band("white", BR, y - 0.05, y + 0.05, 0.03, shade(PAINT, 0.86), { segs: 36 });
  // the many-sided covers over the parachutes and the landing gear, with sloping ends
  const cover = (y0: number, y1: number, wide: number, slope: number) => {
    const [near, far] = [sx * BR * 0.5, sx * OUT];
    const ring = (x: number, w: number, a: number, b: number) => [[x, a, -w], [x, a, w], [x, b, w], [x, b, -w]] as [number, number, number][];
    const [p, q] = [ring(near, wide / 2, y0, y1), ring(far, wide * 0.33, y0 + slope, y1 - slope)];
    part.flat("white", q, shade(GREY, 0.97), [sx, 0, 0]);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      part.flat("white", [p[i], p[j], q[j], q[i]], i % 2 ? GREY : shade(GREY, 0.93), [sx * 0.3, (p[i][1] + p[j][1]) / 2 - (y0 + y1) / 2, (p[i][2] + p[j][2]) / 2]);
    }
  };
  cover(2.7, 11.2, 3.5, 0.5);
  cover(12.2, 16.4, 2.8, 0.6);
  cover(26.8, 32.8, 3.7, 1.1);
  for (const w of [-0.9, 0.9]) part.beam("white", [sx * (BR * 0.9 + 0.12), 16.6, w], [sx * (BR * 0.9 + 0.12), 26.8, w], 0.3, 0.2, [0, 0, 1], shade(PAINT, 0.92));
  // the arms that hold it to the core
  for (const w of [-0.6, 0.6]) part.pipe("white", [[-sx * 1.35, 34.2, w], [-sx * (BR + 0.55), 37.6, w * 0.6]], 0.16, DARK, 8);
  part.turn("bell", { profile: [[0.001, foot + 0.3], [BR * 0.96, foot + 0.2], [BR, foot]], colour: "#3a3938", segs: 32 });
  for (const az of [45, 135, 225, 315]) {
    const [x, , z] = polar(0.98, 0, az);
    bell(part, [x, z], 0, 0.72, 2.7, BELL);
  }
};

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from photographs and drawings, and no lettering or emblem is drawn.";
export const ENERGIA: readonly Detail[] = [
  { file: "energia-first-stage", title: "Block Ts, the core, Energia", changes, make: core },
  { file: "energia-booster-left", title: "Block A, booster on the left, Energia", changes, make: booster(-1) },
  { file: "energia-booster-right", title: "Block A, booster on the right, Energia", changes, make: booster(1) },
];
