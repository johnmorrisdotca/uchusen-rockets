// The Antares 230 in detail: the white first stage with its two engines in an open skirt, the white cylinder and the dark solid motor that hides in it, and the fairing with its cap, judged from its guide's figures and photographs of it rolling out and flying. No flag, no lettering, no emblem.
import { ANTARES_FAIRING } from "../../src/model/antares.ts";
import { cover } from "./h2.ts";
import { type Part, polar, shade } from "./kit.ts";
import { bell, DARK, type Detail, flutes, ridge, WHITE } from "./paint.ts";

const R = 1.95;
const BELL = "#4a4542";
const PALE = "#bfbfba";

function first(part: Part): void {
  const top = 27.6;
  part.turn("white", { profile: [[R, 1.1], [R, top]], segs: 52, rows: [2.6, 11.2, 13, 25.4], colour: (_, y) => (y < 2.6 || (y > 11.2 && y < 13) || y > 25.4 ? shade(WHITE, 0.95) : WHITE) });
  flutes(part, R + 0.012, 11.26, R + 0.012, 12.94, 28, WHITE);
  flutes(part, R + 0.012, 25.46, R + 0.012, top - 0.1, 28, WHITE);
  for (const y of [1.15, 2.6, 5.4, 8.3, 11.2, 13, 15.8, 18.9, 22, 25.4, top - 0.05]) ridge(part, R, y, 0.05, 0.025, shade(WHITE, 0.86), 32);
  for (const az of [60, 240]) part.tunnel("white", R, 2.8, R, 25.2, az, 0.32, 0.15, WHITE);
  part.pipe("white", [polar(R + 0.1, 3, 75), polar(R + 0.1, 24.8, 75)], 0.08, shade(WHITE, 0.9), 8);
  part.boxes("white", R, 1.85, [0, 90, 180, 270], 0.7, 0.55, 0.04, shade(WHITE, 0.84));
  // the open skirt, its floor and the wrapped plate round the engines
  part.turn("white", { profile: [[R * 0.97, 2.3], [R * 0.97, 1.1], [R, 1.1]], segs: 44, colour: "#8b8a86" });
  part.turn("white", { profile: [[0.001, 2.3], [R * 0.97, 2.3]], segs: 36, colour: "#7a4a48" });
  part.turn("white", { profile: [[R, top], [0.001, top + 0.001]], segs: 36, colour: "#77766f" });
  for (const x of [-0.95, 0.95]) bell(part, [x, 0], 0, 0.72, 2.6, BELL, 28);
}

function cylinder(part: Part): void {
  const top = 6.6;
  part.turn("white", { profile: [[R, 0], [R, top], [R * 0.985, top], [R * 0.985, 0.02]], segs: 52, colour: WHITE });
  flutes(part, R + 0.012, 0.12, R + 0.012, 1.04, 28, WHITE);
  for (const y of [0.05, 1.1, 2.5, 4.4, top - 0.05]) ridge(part, R, y, 0.05, 0.025, shade(WHITE, y > 2 && y < 5 ? 0.6 : 0.84), 32);
  part.boxes("white", R, 3.4, [45, 165, 285], 0.6, 0.6, 0.03, shade(WHITE, 0.86));
  part.boxes("white", R, 5.6, [90, 270], 0.34, 0.34, 0.12, shade(WHITE, 0.9));
}

function second(part: Part): void {
  part.turn("white", { profile: [[0.42, 1.5], [0.86, 1.75], [1.08, 2.05], [1.15, 2.4], [1.15, 5], [0.98, 5.25]], segs: 44, colour: DARK });
  for (const y of [2.45, 4.95]) ridge(part, 1.15, y, 0.05, 0.03, "#5a5b5e", 32);
  bell(part, [0, 0], 0, 0.8, 1.9, "#38363a", 30);
  part.turn("white", { profile: [[0.98, 5.2], [1.3, 5.2], [1.3, 5.8], [0.8, 6.18], [0.8, 6.2], [0.001, 6.2]], segs: 40, colour: PALE });
  for (let i = 0; i < 8; i++) part.boxes("white", 1.3, 5.5, [i * 45], 0.5, 0.36, 0.16, i % 2 ? "#3a3b3d" : "#8f8f8a");
}

function fairing(part: Part): void {
  cover(part, ANTARES_FAIRING, [0.06, 1.5, 3, 4.5, 6.34], WHITE, 52);
  ridge(part, 0.88, 7.3, 0.06, 0.03, "#8d8c87", 32);
  part.boxes("white", R, 2.2, [55, 235], 0.7, 0.9, 0.03, shade(WHITE, 0.87));
}

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from photographs, and no flag, lettering or emblem is drawn.";
export const ANTARES: readonly Detail[] = [
  { file: "antares-first-stage", title: "First stage, Antares", changes, make: first },
  { file: "antares-cylinder", title: "Cylinder over the second stage, Antares", changes, make: cylinder },
  { file: "antares-second-stage", title: "CASTOR 30XL second stage, Antares", changes, make: second },
  { file: "antares-fairing", title: "Fairing, Antares", changes, make: fairing },
];
