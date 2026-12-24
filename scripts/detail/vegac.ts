// The Vega-C in detail: three white solid stages on their pale rings, the round covers at the foot of the first ring, the gold AVUM+ and the long white fairing, judged from ESA's drawing and a photograph of a model on show. No flag, no lettering, no emblem.
import { VEGA_C_OUTLINE } from "../../src/model/vegac.ts";
import { cover } from "./h2.ts";
import { type Part, polar, shade } from "./kit.ts";
import { bell, DARK, type Detail, flutes, ridge, WHITE } from "./paint.ts";

const R = 1.7;
const PALE = "#bdbcb3";
const CASE = "#c9c9c3";
const GOLD = "#a98a4a";
const BELL = "#3f3b39";

function first(part: Part): void {
  const top = 13.5;
  part.turn("white", { profile: [[R, 0.9], [R, top]], segs: 48, rows: [1.9, 12.3], colour: (_, y) => (y < 1.9 || y > 12.3 ? PALE : WHITE) });
  flutes(part, R + 0.012, 12.36, R + 0.012, top - 0.06, 28, PALE);
  for (const y of [0.95, 1.9, 4.6, 7.2, 9.8, 12.3, top - 0.05]) ridge(part, R, y, 0.05, 0.025, shade(WHITE, 0.86), 32);
  for (const az of [40, 220]) part.tunnel("white", R, 1.95, R, 12.9, az, 0.32, 0.14, WHITE);
  part.boxes("white", R, 1.4, [0, 90, 180, 270], 0.5, 0.42, 0.05, shade(PALE, 0.82));
  part.turn("bell", { profile: [[0.001, 1.25], [1.6, 1.1], [R, 0.9]], segs: 36, colour: "#54504b" });
  part.turn("white", { profile: [[R, top], [1.2, top + 0.001], [0.001, top + 0.002]], segs: 36, colour: "#6a6963" });
  bell(part, [0, 0], 0, 1.02, 1.7, BELL, 32);
}

function ring(part: Part): void {
  const top = 2.6;
  part.turn("white", { profile: [[R, 0], [R, 0.4], [1.15, top], [1.12, top], [1.66, 0.4], [1.66, 0]], segs: 48, rows: [2.2], colour: WHITE });
  flutes(part, 1.44, 1.35, 1.17, 2.5, 28, WHITE);
  for (const [r, y] of [[R, 0.05], [R, 0.4], [1.45, 1.3], [1.15, top - 0.05]] as const) ridge(part, r, y, 0.05, 0.025, shade(WHITE, 0.84), 32);
  // the covers of the small motors that push the first stage away
  for (let i = 0; i < 8; i++) part.pipe("white", [polar(R + 0.02, 0.12, i * 45 + 12), polar(R - 0.02, 0.62, i * 45 + 12), polar(R - 0.14, 0.95, i * 45 + 12)], 0.2, shade(WHITE, 1.04), 10, 0.1);
}

/** A solid stage: its case between two pale skirts, its nozzle below `joint`. */
const motor = (r: number, joint: number, top: number, exit: number) => (part: Part): void => {
  part.turn("white", { profile: [[r, joint], [r, top]], segs: 44, rows: [joint + 0.4, top - 0.4], colour: (_, y) => (y < joint + 0.4 || y > top - 0.4 ? PALE : WHITE) });
  for (const y of [joint + 0.05, joint + 0.4, top - 0.4, top - 0.05]) ridge(part, r, y, 0.04, 0.02, shade(WHITE, 0.84), 32);
  part.tunnel("white", r, joint + 0.12, r, top - 0.12, 40, 0.22, 0.1, WHITE);
  part.turn("white", { profile: [[exit * 0.55, joint * 0.5], [r * 0.6, joint * 0.62], [r * 0.9, joint * 0.86], [r * 0.985, joint + 0.02]], segs: 36, colour: CASE });
  part.turn("white", { profile: [[r, top], [r * 0.6, top + 0.001], [0.001, top + 0.002]], segs: 36, colour: "#6a6963" });
  bell(part, [0, 0], 0, exit, joint * 0.8, BELL, 28);
};

function upper(part: Part): void {
  part.turn("white", { profile: [[1.15, 0], [1.15, 0.15], [0.95, 1.3], [0.95, 1.4], [0.92, 1.4], [1.12, 0.1], [1.12, 0]], segs: 44, colour: WHITE });
  flutes(part, 1.15, 0.24, 0.975, 1.24, 28, WHITE);
  for (const [r, y] of [[1.15, 0.05], [0.95, 1.35]] as const) ridge(part, r, y, 0.04, 0.02, shade(WHITE, 0.84), 32);
}

function fourth(part: Part): void {
  part.turn("white", { profile: [[0.95, 0], [1, 0.12], [1, 0.8], [0.97, 0.8]], segs: 44, colour: WHITE });
  for (const y of [0.14, 0.76]) ridge(part, 1, y, 0.035, 0.02, shade(WHITE, 0.84), 32);
  part.boxes("white", 1, 0.45, [30, 150, 270], 0.34, 0.24, 0.05, shade(WHITE, 0.8));
  part.turn("white", { profile: [[0.001, 0.6], [0.6, 0.55], [0.93, 0.02]], segs: 32, colour: "#4b4a48" });
  bell(part, [0, 0], 0.02, 0.22, 0.62, BELL, 18);
  // four gold tanks round the middle, and the cone the satellite stands on
  for (let i = 0; i < 4; i++) part.ball("white", polar(0.52, 1.05, i * 90 + 45), 0.34, GOLD, 14);
  part.turn("white", { profile: [[0.97, 0.8], [0.001, 0.801]], segs: 32, colour: DARK });
  part.turn("white", { profile: [[0.62, 1.32], [0.62, 1.45], [0.47, 2.0], [0.47, 2.04], [0.001, 2.04]], segs: 32, colour: "#8f8f88" });
  for (let i = 0; i < 12; i++) part.pipe("white", [polar(0.92, 0.8, i * 30), polar(0.6, 1.38, i * 30 + (i % 2 ? 15 : -15))], 0.022, "#c9c9c3", 4);
}

function fairing(part: Part): void {
  cover(part, VEGA_C_OUTLINE, [0.1, 1.75, 3.3, 4.9], WHITE, 52);
  part.boxes("white", 1.65, 2.4, [20, 140, 260], 0.42, 0.42, 0.03, shade(WHITE, 0.86));
}

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from photographs, and no flag, lettering or emblem is drawn.";
export const VEGA_C: readonly Detail[] = [
  { file: "vega-c-first-stage", title: "P120C first stage, Vega-C", changes, make: first },
  { file: "vega-c-ring", title: "Ring over the first stage, Vega-C", changes, make: ring },
  { file: "vega-c-second-stage", title: "Zefiro 40 second stage, Vega-C", changes, make: motor(1.15, 2.6, 7.6, 0.72) },
  { file: "vega-c-upper-ring", title: "Ring over the second stage, Vega-C", changes, make: upper },
  { file: "vega-c-third-stage", title: "Zefiro 9 third stage, Vega-C", changes, make: motor(0.95, 1.4, 3.9, 0.62) },
  { file: "vega-c-fourth-stage", title: "AVUM+, Vega-C", changes, make: fourth },
  { file: "vega-c-fairing", title: "Fairing, Vega-C", changes, make: fairing },
];
