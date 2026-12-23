// The H3 in detail: the orange tanks, the ribbed composite sections between them, the lines down its sides and the white boosters, judged from JAXA's own pictures. No flag, no lettering, no emblem.
import { type Part, polar, shade } from "./kit.ts";
import { crown, type Detail, fairing, LINE, mottle, noseProfile, WHITE, well } from "./paint.ts";

const R = 5.27 / 2;
const [FIRST, SECOND, SRB] = [37, 12, 15];
const SRB_R = 2.5 / 2;
const FOAM = "#c08a3e";
const SHELL = "#a9ad86";

/** A ribbed section of bare composite between two tanks. */
function shell(part: Part, y0: number, y1: number, count: number): void {
  part.turn("white", { profile: [[R, y0], [R, y1]], segs: 72, colour: SHELL });
  part.ribs("white", R - 0.005, y0 + 0.2, R - 0.005, y1 - 0.2, count, 0.045, shade(SHELL, 1.05));
  for (const y of [y0 + 0.1, y1 - 0.1]) part.band("white", R, y - 0.1, y + 0.1, 0.055, shade(SHELL, 0.9), { segs: 72 });
}

function tank(part: Part, y0: number, y1: number, seed: number): void {
  part.turn("foam", { profile: [[R, y0], [R, y1]], segs: 72, step: 1.6, colour: FOAM, tone: mottle(seed, 0.06, 15, 2) });
  for (let y = y0 + 1.2; y < y1 - 0.6; y += 1.35) part.turn("foam", { profile: [[R + 0.002, y], [R + 0.012, y + 0.06], [R + 0.002, y + 0.12]], segs: 72, colour: shade(FOAM, 1.1) });
}

function first(part: Part): void {
  const [foot, aft, low, high] = [1.6, 6.2, 26.6, 29];
  shell(part, foot + 0.9, aft, 72);
  part.turn("white", { profile: [[R, foot], [R, foot + 0.9]], segs: 72, colour: WHITE });
  tank(part, aft, low, 71);
  shell(part, low, high, 72);
  tank(part, high, FIRST, 72);
  part.band("white", R, FIRST - 0.2, FIRST, 0.05, shade(SHELL, 0.95), { segs: 72 });
  // the lines from the upper tank to the engines, on their brackets
  for (const az of [38, 218]) {
    part.pipe("white", [polar(R + 0.24, 4.4, az), polar(R + 0.24, high - 0.4, az)], 0.17, shade(WHITE, 0.95), 12);
    part.egg("white", polar(R + 0.14, high - 0.3, az), [0.26, 0.6, 0.26], shade(WHITE, 0.95), 12, 8);
    part.egg("white", polar(R + 0.14, 4.3, az), [0.28, 0.7, 0.28], shade(WHITE, 0.95), 12, 8);
    for (let y = 6.8; y < low; y += 2.7) part.boxes("white", R, y, [az], 0.62, 0.2, 0.2, "#c9cbca");
    part.tunnel("white", R, 4.6, R, FIRST - 0.6, az + 14, 0.32, 0.13, shade(WHITE, 0.92));
  }
  part.boxes("white", R, 4, [0, 90, 180, 270], 0.5, 0.7, 0.05, shade(SHELL, 1.2));
  crown(part, R, FIRST, "#b7a873");
  well(part, R, foot, foot + 0.5);
  for (const x of [-0.85, 0.85]) part.engine({ at: [x, 0], y: 0, exit: 0.55, length: 2, hoops: 5, collar: 0.7, colour: "#7a7068", inside: "#302926", face: x > 0 ? 90 : 270 });
}

function second(part: Part): void {
  const [ring, top] = [7.6, 11.2];
  shell(part, 0, ring, 72);
  part.boxes("white", R, 5.8, [15, 105, 195, 285], 0.5, 0.7, 0.05, shade(SHELL, 1.2));
  part.boxes("white", R, 2, [60, 240], 0.6, 0.9, 0.05, shade(SHELL, 1.2));
  tank(part, ring, top, 73);
  part.turn("white", { profile: [[R, top], [R, SECOND]], segs: 72, colour: WHITE });
  for (const y of [top + 0.08, SECOND - 0.1]) part.band("white", R, y - 0.08, y + 0.08, 0.045, shade(WHITE, 0.92), { segs: 72 });
  part.tunnel("white", R, ring - 0.4, R, SECOND - 0.2, 38, 0.5, 0.16, shade(WHITE, 0.95));
  crown(part, R, SECOND, "#b7a873", 0.7);
  well(part, R, 0, 1.4);
  part.engine({ at: [0, 0], y: -0.05, exit: 0.45, length: 1.4, hoops: 2, colour: "#4b4a4c", inside: "#2a2829" });
}

function booster(part: Part): void {
  const [r, low, shoulder] = [SRB_R, 0.9, SRB - 3];
  part.turn("white", { profile: [[r, low], [r, shoulder], ...noseProfile(r, shoulder, SRB, 1.05, 12).slice(1)], segs: 48, step: 2, colour: WHITE, tone: mottle(74, 0.02, 30, 3) });
  for (const y of [low + 0.12, 2.6, shoulder]) part.band("white", r, y - 0.07, y + 0.07, 0.035, shade(WHITE, 0.9), { segs: 48 });
  for (const y of [6, 9.4]) part.seam(r, y, LINE, 0.035, { segs: 48 });
  for (const az of [0, 180]) {
    part.tunnel("white", r, 1.4, r, shoulder - 0.3, az, 0.26, 0.1, shade(WHITE, 0.93));
    for (let y = 2; y < shoulder - 0.6; y += 0.95) part.boxes("white", r, y, [az], 0.34, 0.08, 0.12, shade(WHITE, 0.82));
  }
  part.turn("soot", { profile: [[0.001, low + 0.35], [r * 0.99, low]], segs: 40, colour: "#4a4845" });
  part.engine({ at: [0, 0], y: 0, exit: r * 0.62, length: 1.5, neck: 0.9, hoops: 1, colour: "#5a4540", inside: "#37302d", pump: false });
}

const nose = (height: number) => (part: Part) => {
  fairing(part, { r: R, height, straight: height * 0.45, blunt: 1.05, seams: [0, 180], vents: 0 });
  const y = height * 0.45 - 0.3;
  for (let i = 0; i < 8; i++) part.egg("soot", polar(R - 0.02, y, i * 45 + 22.5), [0.13, 0.13, 0.05], "#33353a", 10, 6);
};

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from JAXA's pictures, and no flag, lettering or emblem is drawn.";
export const H3: readonly Detail[] = [
  { file: "h3-first-stage", title: "First stage, H3", changes, make: first },
  { file: "h3-second-stage", title: "Second stage, H3", changes, make: second },
  { file: "h3-srb", title: "Booster, H3", changes, make: booster },
  { file: "h3-fairing-short", title: "Fairing, H3, short", changes, make: nose(8) },
  { file: "h3-fairing-long", title: "Fairing, H3, long", changes, make: nose(14) },
];
