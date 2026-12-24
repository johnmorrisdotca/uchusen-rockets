// The LVM3 in detail: the two white boosters with the slim tank on each one's outer side, the hung core with its ribbed rings, the open frame under the upper stage and the dark ring under the fairing, judged from ISRO's drawing and photographs of it flying. No flag, no lettering, no emblem.
import { cover } from "./h2.ts";
import { type Part, polar, shade } from "./kit.ts";
import { bell, DARK, type Detail, flutes, lattice, ridge, WHITE } from "./paint.ts";

const R = 2;
const SRB_R = 1.6;
const PALE = "#c9c5b8";
const BROWN = "#4b2a26";
const BELL = "#4d4845";

function first(part: Part): void {
  const top = 23.15;
  part.turn("white", { profile: [[1.35, 3.9], [1.45, 5.3], [R, 7.2], [R, top]], segs: 48, rows: [11.2, 14, 18.6], colour: (_, y) => (y > 18.6 || (y > 11.2 && y < 14) ? PALE : WHITE) });
  flutes(part, R + 0.012, 18.7, R + 0.012, top - 0.15, 48, PALE);
  flutes(part, R + 0.012, 11.3, R + 0.012, 13.9, 48, PALE);
  for (const y of [7.2, 9.2, 11.2, 14, 16.3, 18.6, top - 0.06]) ridge(part, R, y, 0.05, 0.03, shade(WHITE, 0.86));
  for (const az of [20, 200]) part.tunnel("white", R, 7.6, R, 22.6, az, 0.3, 0.16, WHITE);
  for (const az of [75, 285]) part.pipe("white", [polar(R + 0.1, 7.8, az), polar(R + 0.1, 18.4, az)], 0.09, shade(WHITE, 0.9), 8);
  // the fittings that join the boosters, low and high
  for (const y of [7, 21.2]) part.beam("white", [-2.6, y, 0], [2.6, y, 0], 0.5, 0.35, [0, 0, 1], "#8d8d88");
  part.turn("white", { profile: [[0.001, 4.2], [1.3, 4.1], [1.35, 3.9]], segs: 36, colour: "#4a4744" });
  part.turn("white", { profile: [[R, top], [0.001, top + 0.001]], segs: 36, colour: "#55524d" });
  for (const z of [-0.72, 0.72]) bell(part, [0, z], 1.75, 0.62, 2.7, BELL, 24);
}

const booster = (side: number) => (part: Part): void => {
  const top = 26.22;
  part.turn("white", { profile: [[1.82, 1.35], [SRB_R, 2.9], [SRB_R, 21.9], [0.62, 25.7], [0.5, 25.98], [0.3, 26.16], [0.001, top]], segs: 44, colour: WHITE });
  for (const y of [1.42, 2.9, 8.2, 14.4, 19.8, 21.9, 25.7]) ridge(part, y > 25 ? 0.62 : y < 2 ? 1.81 : SRB_R, y, 0.05, 0.03, shade(WHITE, 0.86));
  for (const az of [0, 180]) part.tunnel("white", SRB_R, 3.1, SRB_R, 21.6, az, 0.28, 0.12, shade(WHITE, 0.95));
  const x = side * (SRB_R + 0.28);
  part.turn("white", { at: [x, 0], profile: [[0.001, 1.95], [0.26, 2], [0.26, 7.2], [0.14, 7.62], [0.001, 7.9]], segs: 18, colour: WHITE });
  for (const y of [2.6, 4.6, 6.6]) part.beam("white", [side * (SRB_R - 0.05), y, 0], [x, y, 0], 0.62, 0.12, [0, 0, 1], shade(WHITE, 0.82));
  part.turn("white", { profile: [[0.001, 1.6], [1.75, 1.5], [1.82, 1.35]], segs: 40, colour: "#5a5550" });
  bell(part, [0, 0], 0, 1.45, 1.75, "#5a4a42", 32);
};

function second(part: Part): void {
  const [joint, open, top] = [4.05, 3.1, 13.5];
  const foot = joint + open;
  part.turn("white", { profile: [[R * 0.94, joint], [R, joint], [R, joint + 0.3], [R * 0.94, joint + 0.3]], segs: 48, colour: PALE });
  lattice(part, R * 0.97, joint + 0.25, R * 0.97, foot, 14, 0.055, PALE);
  part.turn("white", { profile: [[0.8, joint], [1.45, joint + 0.9], [1.5, foot]], segs: 32, colour: DARK });
  part.turn("white", { profile: [[1.5, foot], [R, foot], [R, top - 1.5], [R, top], [R * 0.97, top], [0.001, top + 0.001]], segs: 48, rows: [top - 1.5], colour: (_, y) => (y > top - 1.5 ? BROWN : WHITE) });
  flutes(part, R + 0.012, foot + 0.1, R + 0.012, foot + 1, 48, WHITE);
  lattice(part, R + 0.01, top - 1.45, R + 0.01, top - 1.15, 24, 0.03, "#8d7a72");
  for (const y of [foot + 0.05, foot + 1.05, top - 1.5]) ridge(part, R, y, 0.05, 0.03, shade(WHITE, 0.86));
  part.tunnel("white", R, foot + 0.2, R, top - 1.6, 200, 0.3, 0.16, WHITE);
  part.tunnel("white", R, foot + 0.2, R, top - 1.6, 20, 0.3, 0.16, WHITE);
  bell(part, [0, 0], 0, 0.78, joint + 0.6, BELL, 24);
}

function fairing(part: Part): void {
  cover(part, [[R, 0], [R, 0.15], [2.5, 1.35], [2.5, 4.9], [2.46, 5.6], [2.38, 6.3], [2.17, 7.5], [1.82, 8.7], [1.36, 9.75], [0.86, 10.45], [0.4, 10.8], [0.2, 10.88], [0.001, 10.9]], [0.15, 1.35, 4.9], WHITE, 56);
  part.boxes("white", 2.5, 2.2, [45, 135, 225, 315], 0.6, 0.6, 0.03, shade(WHITE, 0.86));
}

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from photographs, and no flag, lettering or emblem is drawn.";
export const LVM3: readonly Detail[] = [
  { file: "lvm3-first-stage", title: "L110 core stage, LVM3", changes, make: first },
  { file: "lvm3-srb-left", title: "S200 booster, left, LVM3", changes, make: booster(-1) },
  { file: "lvm3-srb-right", title: "S200 booster, right, LVM3", changes, make: booster(1) },
  { file: "lvm3-second-stage", title: "C25 upper stage, LVM3", changes, make: second },
  { file: "lvm3-fairing", title: "Fairing, LVM3", changes, make: fairing },
];
