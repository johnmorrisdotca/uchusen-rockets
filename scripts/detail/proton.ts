// The Proton-M in detail: six silver tanks round the core with their bells, the open white frame, the plain stages and the fairing with its bare metal cone, judged from photographs of it on the rails, in the hall and on the pad. No flag, no lettering, no emblem.
import { type Part, polar, shade } from "./kit.ts";
import { bell, type Detail, LINE, lattice, WHITE, well } from "./paint.ts";

const R = 2.05;
const TANK = 0.8;
const RING = 2.9;
const SILVER = "#b9bdc0";
const BELL = "#4b4a4c";

function first(part: Part): void {
  const [foot, shoulder, tip] = [1.75, 15.4, 19.2];
  const top = 21.18;
  part.turn("satin", { profile: [[R, foot + 0.6], [R, top]], segs: 40, rows: [19.4], colour: (_, y) => (y > 19.4 ? WHITE : SILVER) });
  part.band("satin", R, 19.36, 19.46, 0.03, shade(SILVER, 0.8), { segs: 40 });
  part.band("satin", R, top - 0.12, top, 0.04, WHITE, { segs: 40 });
  part.turn("bell", { profile: [[0.001, foot + 0.62], [R, foot + 0.6]], colour: "#8c8f90", segs: 32 });
  part.turn("bell", { profile: [[R, top - 0.01], [0.001, top]], colour: "#55585a", segs: 32 });
  for (let i = 0; i < 6; i++) {
    const az = i * 60;
    const [x, , z] = polar(RING, 0, az);
    const at = [x, z] as const;
    part.turn("satin", { at, profile: [[TANK, foot], [TANK, shoulder]], segs: 24, colour: SILVER });
    // its nose leans in to the core
    const lean = [(-x / RING) * (0.7 / (tip - shoulder)), (-z / RING) * (0.7 / (tip - shoulder))] as const;
    part.turn("satin", { at: [x - lean[0] * shoulder, z - lean[1] * shoulder], lean, profile: [[TANK, shoulder], [0.1, tip - 0.06], [0.001, tip]], segs: 24, colour: shade(SILVER, 1.12) });
    for (const y of [3.4, 6.5, 9.5, 12.5, shoulder]) part.turn("satin", { at, profile: [[TANK, y - 0.04], [TANK + 0.02, y - 0.03], [TANK + 0.02, y + 0.03], [TANK, y + 0.04]], segs: 24, colour: shade(SILVER, 0.84) });
    part.turn("bell", { at, profile: [[0.001, foot + 0.25], [TANK * 0.9, foot + 0.2], [TANK, foot]], colour: "#77797a", segs: 20 });
    bell(part, at, 0, 0.72, 2, BELL);
    // the feed line's cover down the outside, and the pump's lump at the foot
    for (const side of [-22, 22]) part.pipe("satin", [polar(RING + TANK * 0.98, foot + 0.4, az + side * 0.26), polar(RING + TANK * 0.98, 13.6, az + side * 0.26)], 0.05, shade(SILVER, 0.92), 6);
    part.egg("bell", polar(RING + 0.55, 1.6, az), [0.24, 0.3, 0.24], "#8b8f91", 8, 5);
    part.beam("satin", polar(R - 0.02, 3.2, az), polar(RING - TANK + 0.06, 3.2, az), 0.3, 0.5, [0, 1, 0], shade(SILVER, 0.8));
  }
}

function second(part: Part): void {
  const [open, top] = [2.9, 17.05];
  lattice(part, R * 0.965, 0.1, R * 0.965, open, 16, 0.055, WHITE);
  part.turn("white", { profile: [[R * 0.93, 0], [R, 0], [R, 0.14], [R * 0.93, 0.14]], colour: WHITE, segs: 40 });
  part.turn("white", { profile: [[R, open], [R, top]], segs: 48, rows: [open + 2.6, 14.4], colour: (_, y) => (y > open + 2.6 && y < 14.4 ? "#b4b8bb" : WHITE) });
  for (const y of [open + 0.08, open + 1.3, open + 2.6, 8.5, 11.5, 14.4, top - 0.08]) part.band("white", R, y - 0.05, y + 0.05, 0.03, shade(WHITE, 0.86), { segs: 48 });
  for (const az of [30, 210]) part.tunnel("white", R, open + 0.3, R, top - 0.5, az, 0.38, 0.16, WHITE);
  for (const az of [75, 165, 255, 345]) part.boxes("white", R, 14, [az], 0.4, 1.4, 0.2, WHITE);
  part.turn("bell", { profile: [[0.001, open - 0.4], [1.5, open - 0.2], [R * 0.98, open]], colour: "#8f9293", segs: 32 });
  part.turn("bell", { profile: [[R, top - 0.01], [0.001, top]], colour: "#55585a", segs: 32 });
  for (const az of [45, 135, 225, 315]) {
    const [x, , z] = polar(1.05, 0, az);
    bell(part, [x, z], 0.35, 0.55, 2.2, BELL);
  }
}

function third(part: Part): void {
  const top = 4.11;
  part.turn("white", { profile: [[R, 0], [R, top]], segs: 48, colour: WHITE });
  for (const y of [0.07, 1.4, 2.8, top - 0.07]) part.band("white", R, y - 0.05, y + 0.05, 0.03, shade(WHITE, 0.86), { segs: 48 });
  part.ribs("white", R, 0.15, R, 1.3, 36, 0.025, WHITE);
  part.boxes("white", R, 2.1, [20, 110, 200, 290], 0.45, 0.8, 0.12, shade(WHITE, 0.95));
  for (const az of [30, 210]) part.tunnel("white", R, 1.5, R, top - 0.2, az, 0.38, 0.16, WHITE);
  well(part, R, 0, 1.5);
  part.turn("white", { profile: [[R, top - 0.01], [0.001, top]], colour: "#6a6d6f", segs: 32 });
  bell(part, [0, 0], 0.02, 0.55, 1.6, BELL);
  for (const az of [45, 135, 225, 315]) part.pipe("bell", [polar(1.35, 0.9, az), polar(1.45, 0.3, az)], 0.08, BELL, 8, 0.15);
}

function breeze(part: Part): void {
  const plane = 0.583;
  part.turn("white", { profile: [[R, 0], [R, 0.25], [2.175, plane]], segs: 48, colour: WHITE });
  part.band("white", R, 0.02, 0.12, 0.03, shade(WHITE, 0.86), { segs: 48 });
  part.turn("bell", { profile: [[0.001, 0.72], [1.1, 0.6], [1.9, 0.5], [R * 0.97, 0.02], [R, 0]], colour: "#8f9293", segs: 32 });
  // the ring tank round the middle, in its gold blanket
  part.turn("gold-foil", { profile: [[1.5, plane + 0.02], [1.92, plane + 0.12], [2, plane + 0.4], [2, 2.05], [1.9, 2.35], [1.5, 2.45], [1.25, 2.45], [1.25, 2.6]], segs: 40, step: 0.6, colour: (az, y) => shade("#b08a4a", 0.9 + 0.2 * (Math.sin(az * 0.9 + y * 7) * 0.5 + 0.5)) });
  part.turn("white", { profile: [[1.32, 2.55], [1.32, 2.65], [1.18, 2.65], [1.18, 2.58], [0.001, 2.58]], segs: 32, colour: "#8f9293" });
  bell(part, [0, 0], 0.02, 0.4, 1, BELL);
  for (const az of [45, 135, 225, 315]) part.pipe("bell", [polar(1.4, 0.55, az), polar(1.5, 0.2, az)], 0.06, BELL, 8, 0.12);
}

function fairing(part: Part): void {
  const r = 2.175;
  const [low, high, cone, tip] = [3.7, 9.155, 13.455, 15.255];
  const METAL = "#a9a79f";
  part.turn("white", { profile: [[r, 0], [r, high]], segs: 56, colour: WHITE });
  part.turn("satin", { profile: [[r, high], [0.91, cone], [0.12, tip - 0.08], [0.001, tip]], segs: 56, step: 1.5, colour: METAL });
  part.band("satin", r, high - 0.07, high + 0.07, 0.03, shade(METAL, 0.8), { segs: 56 });
  for (const y of [0.08, low, 6.4]) part.band("white", r, y - 0.05, y + 0.05, 0.025, shade(WHITE, 0.86), { segs: 56 });
  part.seam(0.93, cone - 0.04, shade(METAL, 0.7), 0.05, { segs: 40 });
  for (const az of [90, 270]) {
    part.beam("white", polar(r + 0.012, 0, az), polar(r + 0.012, high, az), 0.12, 0.06, polar(1, 0, az + 90), shade(WHITE, 0.82));
    part.beam("satin", polar(r + 0.012, high, az), polar(0.922, cone, az), 0.12, 0.06, polar(1, 0, az + 90), shade(METAL, 0.85));
    part.beam("satin", polar(0.922, cone, az), polar(0.14, tip - 0.08, az), 0.1, 0.06, polar(1, 0, az + 90), shade(METAL, 0.85));
  }
  for (const az of [30, 60, 120, 150, 210, 240, 300, 330]) part.boxes("white", r, 0.8, [az], 0.34, 0.5, 0.05, LINE);
  part.boxes("white", r, 2.7, [0, 180], 0.6, 0.6, 0.03, shade(WHITE, 0.9));
  well(part, r, 0, 0.6);
}

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from photographs, and no flag, lettering or emblem is drawn.";
export const PROTON: readonly Detail[] = [
  { file: "proton-first-stage", title: "First stage, Proton-M", changes, make: first },
  { file: "proton-second-stage", title: "Second stage, Proton-M", changes, make: second },
  { file: "proton-third-stage", title: "Third stage, Proton-M", changes, make: third },
  { file: "proton-fourth-stage", title: "Breeze M upper stage, Proton-M", changes, make: breeze },
  { file: "proton-fairing", title: "Standard fairing, Proton-M", changes, make: fairing },
];
