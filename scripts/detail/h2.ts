// The H-IIA and the H-IIB in detail: the orange tanks, the pale rings between them, the black top of the first stage, the white boosters on their long struts and the red-brown nozzles, judged from photographs of both on their way to the pad. No flag, no lettering, no emblem.
import { type Part, polar, shade } from "./kit.ts";
import { bell, type Detail, flutes, mottle, ridge, WHITE } from "./paint.ts";

const R = 2;
const WIDE = 2.6;
const SRB_R = 1.25;
const FOAM = "#b98a55";
const PALE = "#c8c496";
const INK = "#1c1d20";
const ENGINE = "#5f5a55";
const NOZZLE = "#7d3b2c";

function tank(part: Part, r: number, y0: number, y1: number, seed: number): void {
  part.turn("foam", { profile: [[r, y0], [r, y1]], segs: 48, step: 3.4, colour: FOAM, tone: mottle(seed, 0.07, 30, 2.4) });
  for (const y of [y0, y1]) ridge(part, r, y, 0.08, 0.04, shade(PALE, 0.92));
}

function pale(part: Part, r: number, y0: number, y1: number): void {
  flutes(part, r, y0, r, y1, 36, PALE);
}

/** The struts that hold a booster at `az`, as the plain model places them. */
function struts(part: Part, r: number, off: number, az: number): void {
  const half = (Math.atan2(SRB_R * 0.9, off) * 180) / Math.PI;
  const out = Math.hypot(off, SRB_R * 0.9);
  for (const side of [-half, half]) {
    part.pipe("white", [polar(r, 4.8, az + side * 1.35), polar(out, 13.3, az + side)], 0.1, "#d8d4b4", 6);
    part.pipe("white", [polar(r, 13.6, az + side * 1.2), polar(out, 13.4, az + side)], 0.09, "#d8d4b4", 6);
    part.pipe("white", [polar(r, 4.8, az + side * 1.35), polar(out, 4.3, az + side)], 0.09, "#d8d4b4", 6);
  }
}

/** The lines down the outside of the tanks, on their brackets. */
function lines(part: Part, r: number, y0: number, y1: number, azs: readonly number[]): void {
  for (const az of azs) {
    part.pipe("white", [polar(r + 0.2, y0, az), polar(r + 0.2, y1, az)], 0.15, WHITE, 8);
    for (const y of [y0, y1]) part.egg("white", polar(r + 0.12, y, az), [0.24, 0.6, 0.24], WHITE, 8, 4);
    for (let y = y0 + 1.8; y < y1 - 1; y += 4) part.boxes("white", r, y, [az], 0.5, 0.18, 0.2, "#c9cbca");
  }
}

/** The black ring over the upper stage's engine, open at the top. */
function black(part: Part, y0: number, y1: number): void {
  part.turn("white", { profile: [[R, y0], [R, y1], [R * 0.97, y1], [R * 0.97, y1 - 5]], segs: 48, colour: INK });
  part.turn("white", { profile: [[R * 0.97, y1 - 5], [0.001, y1 - 4.4]], segs: 32, colour: "#8d8a6a" });
  for (const y of [y0 + 0.08, y1 - 0.08]) ridge(part, R, y, 0.08, 0.04, shade(INK, 1.5));
  part.boxes("white", R, y0 + 2.1, [70, 250], 0.7, 0.9, 0.04, "#d8d8d2");
}

function firstA(part: Part): void {
  part.turn("white", { profile: [[1.15, 2.3], [1.3, 2.7], [1.3, 4]], segs: 36, colour: "#8f908c" });
  part.turn("white", { profile: [[0.001, 2.45], [1.15, 2.3]], segs: 32, colour: "#4a4845" });
  part.turn("white", { profile: [[1.3, 4], [R, 4]], segs: 36, colour: "#6d6c66" });
  pale(part, R, 4, 6);
  tank(part, R, 6, 13.7, 81);
  tank(part, R, 13.7, 23.5, 82);
  pale(part, R, 23.5, 25.7);
  tank(part, R, 25.7, 30.8, 83);
  pale(part, R, 30.8, 31.4);
  black(part, 31.4, 37.2);
  lines(part, R, 5, 30.6, [38, 218]);
  part.tunnel("white", R, 6.2, R, 30.6, 130, 0.3, 0.1, "#d2ad75");
  struts(part, R, R + SRB_R + 0.3, 90);
  struts(part, R, R + SRB_R + 0.3, 270);
  bell(part, [0, 0], 0.3, 0.88, 2.6, ENGINE, 28);
}

function firstB(part: Part): void {
  part.turn("white", { profile: [[0.001, 4.3], [WIDE * 0.96, 4.15], [WIDE, 4]], segs: 40, colour: "#57554f" });
  pale(part, WIDE, 4, 6);
  tank(part, WIDE, 6, 13.7, 84);
  tank(part, WIDE, 13.7, 23.4, 85);
  pale(part, WIDE, 23.4, 25.8);
  tank(part, WIDE, 25.8, 31, 86);
  pale(part, WIDE, 31, 31.4);
  flutes(part, WIDE, 31.4, R, 32.8, 36, PALE);
  black(part, 32.8, 38);
  lines(part, WIDE, 5, 30.8, [45, 225]);
  part.tunnel("white", WIDE, 6.2, WIDE, 30.8, 130, 0.3, 0.1, "#d2ad75");
  for (const az of [0, 90, 180, 270]) struts(part, WIDE, WIDE + SRB_R + 0.2, az);
  for (const az of [45, 225]) {
    const [x, , z] = polar(1.15, 0, az);
    bell(part, [x, z], 0.3, 0.88, 4, ENGINE, 28);
  }
}

function booster(part: Part): void {
  const top = 15.1;
  part.turn("white", { profile: [[SRB_R, 1.7], [SRB_R, 13.4], [0.5, 14.8], [0.32, 15], [0.001, top]], segs: 36, colour: WHITE });
  for (const y of [1.78, 2.9, 6.4, 10, 13.4]) ridge(part, SRB_R, y, 0.06, 0.035, shade(WHITE, 0.88));
  // one model stands on every side, so its covers go round it by quarters
  for (const az of [0, 90, 180, 270]) part.tunnel("white", SRB_R, 3.1, SRB_R, 13, az + 45, 0.2, 0.08, shade(WHITE, 0.93));
  part.boxes("white", SRB_R, 2.3, [0, 90, 180, 270], 0.5, 0.7, 0.1, shade(WHITE, 0.95));
  part.turn("white", { profile: [[0.001, 1.95], [SRB_R * 0.97, 1.75], [SRB_R, 1.7]], segs: 32, colour: "#5b4a42" });
  bell(part, [0, 0], 0, 0.95, 2.1, NOZZLE, 28);
}

const second = (height: number, shows: number) => (part: Part): void => {
  const joint = height - shows;
  pale(part, R, joint, joint + 0.55);
  tank(part, R, joint + 0.55, height - 0.6, 87);
  pale(part, R, height - 0.6, height);
  part.turn("white", { profile: [[R, height], [0.001, height + 0.001]], segs: 32, colour: "#8f8c70" });
  part.turn("white", { profile: [[0.001, joint + 0.02], [R, joint]], segs: 36, colour: "#6a685c" });
  lines(part, R, joint + 0.5, height - 0.62, [38]);
  // the lower tank on its rods, and the engine under it
  part.turn("foam", { profile: [[0.4, joint - 3.2], [1.3, joint - 2.7], [1.6, joint - 1.9], [1.3, joint - 1.1], [0.4, joint - 0.7]], segs: 36, colour: FOAM });
  for (let i = 0; i < 12; i++) part.pipe("white", [polar(1.62, joint - 1.9, i * 30), polar(1.85, joint, i * 30 + (i % 2 ? 15 : -15))], 0.04, "#c9c9c2", 4);
  bell(part, [0, 0], 0, 0.85, joint - 3, ENGINE, 24);
};

/** A fairing from its outline, with its seams, its rings and a dark inside. */
export function cover(part: Part, profile: [number, number][], rings: readonly number[], colour = WHITE, segs = 48): void {
  part.turn("white", { profile, segs, colour });
  const at = (y: number) => {
    const i = profile.findIndex(([, yy], k) => k + 1 < profile.length && y >= yy && y <= profile[k + 1][1]);
    const [[r0, y0], [r1, y1]] = [profile[i], profile[i + 1]];
    return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0 || 1);
  };
  for (const y of rings) ridge(part, at(y), y, 0.05, 0.025, shade(colour, 0.86));
  for (const az of [90, 270])
    for (let i = 0; i + 1 < profile.length; i++) {
      const [a, b] = [profile[i], profile[i + 1]];
      if (b[0] > 0.05) part.beam("white", polar(a[0] + 0.012, a[1], az), polar(b[0] + 0.012, b[1], az), 0.1, 0.05, polar(1, 0, az + 90), shade(colour, 0.82));
    }
  const foot = profile[0][0];
  part.turn("white", { profile: [[0.001, 0.5], [foot * 0.98, 0.5], [foot * 0.985, 0]], segs: 32, colour: "#2f3032" });
}

function fairingA(part: Part): void {
  const r = 4.07 / 2;
  cover(part, [[R, 0], [r, 0.2], [r, 7.7], [0.72, 11.3], [0.6, 11.62], [0.4, 11.87], [0.2, 11.97], [0.001, 12]], [0.25, 3.9, 7.7, 11.3]);
  part.boxes("white", r, 1.4, [30, 120, 210, 300], 0.4, 0.4, 0.03, shade(WHITE, 0.8));
}

function fairingB(part: Part): void {
  cover(part, [[R, 0], [R, 0.25], [2.55, 2], [2.55, 11.4], [0.85, 14.4], [0.68, 14.68], [0.4, 14.9], [0.2, 14.98], [0.001, 15]], [0.25, 2, 5, 8.2, 11.4, 14.4]);
  part.boxes("white", 2.55, 3.4, [20, 70, 160, 250, 340], 0.8, 0.9, 0.03, shade(WHITE, 0.86));
}

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from photographs, and no flag, lettering or emblem is drawn.";
export const H2: readonly Detail[] = [
  { file: "h2a-first-stage", title: "First stage, H-IIA", changes, make: firstA },
  { file: "h2a-srb", title: "SRB-A booster, H-IIA and H-IIB", changes, make: booster },
  { file: "h2a-second-stage", title: "Second stage, H-IIA", changes, make: second(9.2, 3.8) },
  { file: "h2a-fairing", title: "4S fairing, H-IIA", changes, make: fairingA },
  { file: "h2b-first-stage", title: "First stage, H-IIB", changes, make: firstB },
  { file: "h2b-second-stage", title: "Second stage, H-IIB", changes, make: second(11, 3.6) },
  { file: "h2b-fairing", title: "5S-H fairing, H-IIB", changes, make: fairingB },
];
