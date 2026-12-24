// The Long March 2F in detail: white with blue bands and red checks, its boosters' engines, the ribbed foot of its fairing with the four folded panels, and the escape tower with its three rings of nozzles, judged from photographs of it on the pad and of a tower on show. No flag, no lettering, no emblem.
import { type Part, polar, shade } from "./kit.ts";
import { bell, type Detail, patch, WHITE, well } from "./paint.ts";

const R = 3.35 / 2;
const BR = 2.25 / 2;
const BLUE = "#22387e";
const RED = "#b3202b";
const BELL = "#4a4543";
const GREY = "#a9aba8";

/** Two columns of red squares, set like a chessboard, up a hull at `az`. */
function checks(part: Part, r: number, y0: number, y1: number, az: number): void {
  const size = 0.24;
  const step = ((size / r) * 180) / Math.PI;
  const count = Math.floor((y1 - y0) / 0.42);
  for (let i = 0; i < count; i++) patch(part, r, y0 + i * 0.42, y0 + (i + 1) * 0.42, az + (i % 2 ? step / 2 : -step / 2), size, RED);
}

/** A hull whose paint changes at the edges of its blue bands. */
function hull(part: Part, r: number, y0: number, y1: number, bands: readonly (readonly [number, number])[], segs = 48): void {
  part.turn("white", { profile: [[r, y0], [r, y1]], segs, rows: bands.flat(), colour: (_, y) => (bands.some(([a, b]) => y > a && y < b) ? BLUE : WHITE) });
}

function first(part: Part): void {
  const top = 23.7;
  hull(part, R, 1.4, top, [[20.2, 20.5]]);
  for (const y of [1.45, 4.6, 9, 13.3, 14.5, 17.4, top - 0.06]) part.band("white", R, y - 0.04, y + 0.04, 0.025, shade(WHITE, 0.88), { segs: 48 });
  part.ribs("white", R, 1.5, R, 4.5, 40, 0.03, WHITE);
  part.ribs("white", R, 13.35, R, 14.45, 40, 0.03, WHITE);
  for (const az of [0, 180]) part.tunnel("white", R, 4.8, R, top - 0.5, az, 0.3, 0.13, WHITE);
  for (const az of [45, 135, 225, 315]) for (const y of [3, 13.9]) part.beam("white", polar(R - 0.05, y, az), polar(R + 0.3, y, az), 0.3, 0.3, [0, 1, 0], GREY);
  part.turn("bell", { profile: [[0.001, 1.75], [1.3, 1.65], [R * 0.98, 1.42], [R, 1.4]], colour: "#8a7a66", segs: 32 });
  part.turn("bell", { profile: [[R, top - 0.01], [0.001, top]], colour: "#55585a", segs: 32 });
  for (const az of [0, 90, 180, 270]) {
    const [x, , z] = polar(0.95, 0, az);
    bell(part, [x, z], 0, 0.55, 1.9, BELL);
  }
}

function booster(part: Part): void {
  const [foot, shoulder, tip] = [1.2, 12.55, 15.33];
  hull(part, BR, foot, shoulder, [[1.24, 2.35], [12.2, shoulder]], 36);
  part.turn("white", { profile: [[BR, shoulder], [1.06, 13.1], [0.92, 13.75], [0.72, 14.4], [0.5, 14.95], [0.32, 15.2], [0.14, 15.31], [0.001, tip]], segs: 36, colour: WHITE });
  for (const y of [5.2, 7.2, 9.6]) part.band("white", BR, y - 0.035, y + 0.035, 0.02, shade(WHITE, 0.88), { segs: 36 });
  // the same model stands in all four places, so its checks and its covers go round it by quarters
  for (const az of [0, 90, 180, 270]) checks(part, BR, 2.6, 11.9, az);
  for (const az of [45, 225]) part.boxes("white", BR, 7.6, [az], 0.4, 0.45, 0.16, WHITE);
  part.turn("bell", { profile: [[0.001, foot + 0.3], [BR * 0.95, foot + 0.2], [BR, foot]], colour: "#6d6e6e", segs: 28 });
  bell(part, [0, 0], 0, 0.55, 1.9, BELL);
}

function second(part: Part): void {
  const top = 15.52;
  hull(part, R, 0, top, [[9.55, 9.85], [top - 0.4, top - 0.02]]);
  for (const y of [0.06, 2.2, 5.8, 12.6]) part.band("white", R, y - 0.04, y + 0.04, 0.025, shade(WHITE, 0.88), { segs: 48 });
  part.ribs("white", R, 0.15, R, 2.1, 40, 0.025, WHITE);
  for (const az of [0, 180]) part.tunnel("white", R, 2.4, R, 9.3, az, 0.3, 0.13, WHITE);
  for (const az of [45, 225]) checks(part, R, 10.1, 14.9, az);
  well(part, R, 0, 1.6);
  part.turn("white", { profile: [[R, top - 0.01], [0.001, top]], colour: "#6a6d6f", segs: 32 });
  bell(part, [0, 0], 0.02, 0.6, 1.7, BELL);
  for (const az of [45, 135, 225, 315]) part.pipe("bell", [polar(1.15, 0.8, az), polar(1.2, 0.2, az)], 0.06, BELL, 8, 0.13);
}

function fairing(part: Part): void {
  const r = 1.9;
  const [wide, low, high] = [2.3, 9.4, 12.5];
  part.turn("white", { profile: [[R, 0], [R, 0.35], [r, wide], [r, low], [1.55, 10.5], [0.86, 11.9], [0.42, high]], segs: 48, rows: [low - 0.32], colour: (_, y) => (y > low - 0.32 && y < low ? BLUE : WHITE) });
  part.ribs("white", R + 0.02, 0.45, r - 0.01, wide - 0.05, 40, 0.05, WHITE);
  for (const y of [wide, 4.4, 7.6]) part.band("white", r, y - 0.04, y + 0.04, 0.025, shade(WHITE, 0.88), { segs: 48 });
  part.seam(1.56, 10.48, shade(WHITE, 0.8), 0.05, { segs: 40 });
  for (const az of [0, 180]) part.beam("white", polar(r + 0.01, wide, az), polar(r + 0.01, low, az), 0.12, 0.05, polar(1, 0, az + 90), shade(WHITE, 0.84));
  for (const az of [45, 135, 225, 315]) {
    // a grid panel folded up on its frame, its foot standing off the hull
    const side = polar(1, 0, az + 90);
    const at = (across: number, up: number, out: number) => {
      const p = polar(r + 0.44 - (0.26 * (up - 5.1)) / 2 + out, up, az);
      return [p[0] + side[0] * across, up, p[2] + side[2] * across] as const;
    };
    part.beam("white", at(0, 5.1, 0), at(0, 7.1, 0), 1.7, 0.1, side, "#8f918d");
    for (let i = 0; i <= 5; i++) part.beam("white", at(-0.85 + i * 0.34, 5.1, 0.05), at(-0.85 + i * 0.34, 7.1, 0.05), 0.07, 0.1, side, "#d9dad5");
    for (let i = 0; i <= 6; i++) part.beam("white", at(-0.87, 5.1 + i * 0.333, 0.05), at(0.87, 5.1 + i * 0.333, 0.05), 0.07, 0.1, [0, 1, 0], "#d9dad5");
    for (const w of [-0.6, 0.6]) part.pipe("white", [at(w, 5.15, -0.02), [polar(r - 0.02, 4.7, az)[0] + side[0] * w * 0.6, 4.7, polar(r - 0.02, 4.7, az)[2] + side[2] * w * 0.6]], 0.05, GREY, 6);
    // the high-altitude escape motors between the panels
    part.pipe("white", [polar(r + 0.16, 8.1, az + 45), polar(r + 0.16, 9, az + 45)], 0.15, WHITE, 10);
    part.pipe("bell", [polar(r + 0.17, 8.12, az + 45), polar(r + 0.3, 7.8, az + 45)], 0.07, BELL, 10, 0.14);
  }
  well(part, R, 0, 0.8);
}

function tower(part: Part): void {
  const top = 6.62;
  part.turn("white", { profile: [[0.42, 0], [0.34, 0.14], [0.34, 2.9], [0.27, 3], [0.27, 4.9], [0.2, 5.05], [0.2, 6.1], [0.1, 6.45], [0.001, top]], segs: 24, colour: WHITE });
  for (const [r, y] of [[0.34, 0.16], [0.34, 2.75], [0.27, 4.1], [0.27, 4.8], [0.2, 5.7]] as const) part.band("white", r, y - 0.05, y + 0.05, 0.03, shade(WHITE, 0.85), { segs: 24 });
  const ring = (azs: readonly number[], y: number, out: number, exit: number, long: number) => {
    for (const az of azs) {
      part.pipe("white", [polar(0.2, y + long * 0.9, az), polar(out * 0.75, y + long * 0.45, az)], exit * 0.42, WHITE, 10);
      part.pipe("bell", [polar(out * 0.72, y + long * 0.5, az), polar(out, y, az)], exit * 0.3, "#6b3a2a", 12, exit * 0.62);
    }
  };
  ring([0, 90, 180, 270], 1.9, 0.72, 0.4, 0.75);
  ring([45, 135, 225, 315], 3.4, 0.62, 0.34, 0.65);
  ring([0, 60, 120, 180, 240, 300], 5, 0.42, 0.16, 0.35);
}

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from photographs, and no flag, lettering or emblem is drawn.";
export const LONG_MARCH_2F: readonly Detail[] = [
  { file: "long-march-2f-first-stage", title: "First stage, Long March 2F", changes, make: first },
  { file: "long-march-2f-booster", title: "Booster, Long March 2F", changes, make: booster },
  { file: "long-march-2f-second-stage", title: "Second stage, Long March 2F", changes, make: second },
  { file: "long-march-2f-fairing", title: "Fairing over the Shenzhou, Long March 2F", changes, make: fairing },
  { file: "long-march-2f-escape-tower", title: "Escape tower, Long March 2F", changes, make: tower },
];
