// The Long March 3B/E in detail: white with dark blue bands, the open frame over the first stage, the ribbed cone under the slimmer third stage, the wide fairing and four finned boosters, judged from a drawing and photographs of it flying. No flag, no lettering, no emblem.
import { LM3B_FIN, LM3B_OUTLINE } from "../../src/model/longmarch3b.ts";
import { cover } from "./h2.ts";
import { type Part, polar, shade } from "./kit.ts";
import { bell, type Detail, flutes, lattice, ridge, WHITE } from "./paint.ts";

const R = 1.675;
const BR = 1.125;
const R3 = 1.5;
const BLUE = "#22305f";
const BELL = "#4a4543";
const PALE = "#a9aba8";

/** A hull whose paint changes at the edges of its blue bands. */
const hull = (part: Part, r: number, y0: number, y1: number, bands: readonly (readonly [number, number])[], segs = 44): void =>
  part.turn("white", { profile: [[r, y0], [r, y1]], segs, rows: bands.flat(), colour: (_, y) => (bands.some(([a, b]) => y > a && y < b) ? BLUE : WHITE) });

function first(part: Part): void {
  const [truss, top] = [23.5, 24.76];
  hull(part, R, 1.4, truss, [[truss - 0.36, truss - 0.06]]);
  flutes(part, R + 0.012, 1.55, R + 0.012, 4.5, 28, WHITE);
  flutes(part, R + 0.012, 12.66, R + 0.012, 13.54, 28, WHITE);
  for (const y of [1.45, 4.6, 8.4, 12.6, 13.6, 18.4, truss - 0.4]) ridge(part, R, y, 0.045, 0.022, shade(WHITE, 0.86), 32);
  for (const az of [45, 225]) part.tunnel("white", R, 4.8, R, 22.8, az, 0.3, 0.13, WHITE);
  for (const az of [0, 90, 180, 270]) for (const y of [3, 13.1]) part.beam("white", polar(R - 0.05, y, az), polar(R + 0.3, y, az), 0.3, 0.3, [0, 1, 0], PALE);
  part.turn("white", { profile: [[0.001, 1.7], [1.3, 1.62], [R * 0.98, 1.42], [R, 1.4]], segs: 36, colour: "#8a7a66" });
  // the open frame, and the tank's dome inside it
  part.turn("white", { profile: [[R, truss], [1.2, truss + 0.28], [0.6, truss + 0.4], [0.001, truss + 0.44]], segs: 32, colour: "#77766f" });
  lattice(part, R - 0.05, truss, R - 0.05, top - 0.12, 16, 0.045, WHITE);
  part.turn("white", { profile: [[R * 0.95, top - 0.16], [R, top - 0.16], [R, top], [R * 0.95, top], [R * 0.95, top - 0.16]], segs: 44, colour: WHITE });
  for (const az of [45, 135, 225, 315]) {
    const [x, , z] = polar(0.95, 0, az);
    bell(part, [x, z], 0, 0.55, 1.9, BELL, 18);
  }
}

const booster = (az: number) => (part: Part): void => {
  const [foot, shoulder, top] = [1.1, 13.3, 16.1];
  hull(part, BR, foot, shoulder, [[1.75, 2], [shoulder - 0.34, shoulder - 0.06]], 32);
  part.turn("white", { profile: [[BR, shoulder], [0.92, 14.2], [0.42, 15.72], [0.26, 16], [0.12, 16.08], [0.001, top]], segs: 32, colour: WHITE });
  for (const [r, y] of [[BR, 1.15], [BR, 4.9], [BR, 7.6], [BR, 10.4], [0.42, 15.72]] as const) ridge(part, r, y, 0.035, 0.018, shade(WHITE, 0.86), 32);
  for (const side of [az + 90, az - 90]) part.tunnel("white", BR, 2.4, BR, 12.6, side, 0.2, 0.09, WHITE);
  part.boxes("white", BR, 7.2, [az], 0.4, 0.45, 0.14, WHITE);
  part.fin("white", az, LM3B_FIN.map(([out, y]) => [out + BR - 0.05, y] as const), 0.22, WHITE, 0.4);
  part.turn("white", { profile: [[0.001, foot + 0.25], [BR * 0.95, foot + 0.18], [BR, foot]], segs: 28, colour: "#6d6e6e" });
  bell(part, [0, 0], 0, 0.55, 1.9, BELL, 20);
};

function second(part: Part): void {
  const [foot, top] = [2.6, 12.92];
  hull(part, R, foot, top, [[top - 0.36, top - 0.06]]);
  for (const y of [foot + 0.05, 5.6, 8.3, 10.6, top - 0.4]) ridge(part, R, y, 0.045, 0.022, shade(WHITE, 0.86), 32);
  flutes(part, R + 0.012, 5.66, R + 0.012, 8.24, 28, WHITE);
  part.tunnel("white", R, 2.8, R, 12.4, 45, 0.3, 0.13, WHITE);
  part.tunnel("white", R, 2.8, R, 12.4, 225, 0.3, 0.13, WHITE);
  part.turn("white", { profile: [[0.3, 1.75], [1.1, 1.85], [1.5, 2.15], [R, foot]], segs: 36, colour: "#8f8a7c" });
  part.turn("white", { profile: [[R, top], [0.001, top + 0.001]], segs: 32, colour: "#55524d" });
  bell(part, [0, 0], 0, 0.62, 1.9, BELL, 24);
  for (const az of [0, 90, 180, 270]) part.pipe("bell", [polar(1.1, 1.9, az), polar(1.18, 1.25, az)], 0.06, BELL, 8, 0.14);
}

function third(part: Part): void {
  const [foot, cone, top] = [0.76, 4.7, 12.38];
  part.turn("white", { profile: [[R, foot], [R3, cone], [R3, top]], segs: 44, rows: [top - 0.36, top - 0.08], colour: (_, y) => (y > top - 0.36 && y < top - 0.08 ? BLUE : WHITE) });
  flutes(part, R + 0.01, foot + 0.12, R3 + 0.014, cone - 0.08, 28, WHITE);
  for (const [r, y] of [[R, foot + 0.05], [R3, cone], [R3, 8.6], [R3, top - 0.42]] as const) ridge(part, r, y, 0.045, 0.024, shade(WHITE, 0.84), 32);
  part.boxes("white", R3, cone + 0.22, [0, 60, 120, 180, 240, 300], 0.26, 0.2, 0.12, shade(WHITE, 0.8));
  part.tunnel("white", R3, 5.2, R3, 11.8, 45, 0.26, 0.12, WHITE);
  part.turn("white", { profile: [[0.001, 2.2], [R * 0.93, 2.05], [R * 0.985, foot]], segs: 36, colour: "#5d5b56" });
  part.turn("white", { profile: [[R3, top], [0.001, top + 0.001]], segs: 32, colour: "#8f8a7c" });
  for (const x of [-0.62, 0.62]) bell(part, [x, 0], 0, 0.48, 2, "#5a4a42", 24);
}

function fairing(part: Part): void {
  cover(part, LM3B_OUTLINE, [0.12, 1.55, 3.8, 6.1, 8.5], WHITE, 52);
  flutes(part, R3 + 0.012, 0.18, 2.008, 1.5, 28, WHITE);
  part.boxes("white", 2, 2.4, [40, 160, 280], 0.5, 0.5, 0.03, shade(WHITE, 0.86));
}

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from photographs, and no flag, lettering or emblem is drawn.";
export const LONG_MARCH_3B: readonly Detail[] = [
  { file: "long-march-3b-first-stage", title: "First stage, Long March 3B", changes, make: first },
  { file: "long-march-3b-booster-front", title: "Booster, front, Long March 3B", changes, make: booster(0) },
  { file: "long-march-3b-booster-right", title: "Booster, right, Long March 3B", changes, make: booster(90) },
  { file: "long-march-3b-booster-back", title: "Booster, back, Long March 3B", changes, make: booster(180) },
  { file: "long-march-3b-booster-left", title: "Booster, left, Long March 3B", changes, make: booster(270) },
  { file: "long-march-3b-second-stage", title: "Second stage, Long March 3B", changes, make: second },
  { file: "long-march-3b-third-stage", title: "Third stage, Long March 3B", changes, make: third },
  { file: "long-march-3b-fairing", title: "Fairing, Long March 3B", changes, make: fairing },
];
