// The PSLV-XL in detail: white and dark red bands, six strap-on motors with red noses, the two slim steering tanks between them, and the dark third stage and gold fourth that hide inside, judged from photographs of it lifting off. No flag, no lettering, no emblem.
import { cover } from "./h2.ts";
import { type Part, polar, shade } from "./kit.ts";
import { bell, type Detail, ridge, WHITE } from "./paint.ts";

const R = 1.4;
const RED = "#6b1a20";
const BELL = "#4a4442";

const rings = (part: Part, r: number, ys: readonly number[], segs = 48): void => {
  for (const y of ys) ridge(part, r, y, 0.035, 0.02, "#8f8b88");
};

function first(part: Part): void {
  const top = 20;
  part.turn("white", { profile: [[R, 1.7], [R, top]], segs: 48, rows: [4.7, 19.2], colour: (_, y) => (y < 4.7 || y > 19.2 ? RED : WHITE) });
  rings(part, R, [1.75, 4.7, 7.4, 10.6, 13.8, 17, 19.2]);
  for (const az of [30, 210]) part.tunnel("white", R, 2, R, 19, az, 0.22, 0.1, shade(WHITE, 0.95));
  for (const side of [1, -1]) {
    const z = side * (R + 0.34);
    part.turn("white", { at: [0, z], profile: [[0.001, 2.55], [0.3, 2.6], [0.3, 7.6], [0.001, 8.6]], segs: 20, rows: [7.6], colour: (_, y) => (y > 7.6 ? "#33343a" : WHITE) });
    for (const y of [3.2, 5.2, 7.2]) part.beam("white", [0, y, side * (R - 0.05)], [0, y, z], 0.5, 0.1, [1, 0, 0], shade(WHITE, 0.82));
    part.boxes("white", R, 2.1, [side > 0 ? 0 : 180], 0.6, 0.5, 0.4, RED);
  }
  part.turn("white", { profile: [[0.001, 2], [R * 0.97, 1.85], [R, 1.7]], segs: 36, colour: "#57504c" });
  part.turn("white", { profile: [[R, top], [0.001, top + 0.001]], segs: 36, colour: "#5a5653" });
  bell(part, [0, 0], 0, 1.05, 2.3, BELL, 28);
}

function strap(part: Part): void {
  const r = 0.5;
  part.turn("white", { profile: [[r, 0.9], [r, 10.6], [0.07, 11.95], [0.001, 12]], segs: 28, rows: [1.9], colour: (_, y) => (y > 10.6 || y < 1.9 ? RED : WHITE) });
  rings(part, r, [0.95, 1.9, 4.6, 7.6, 10.6], 28);
  part.turn("white", { profile: [[0.42, 0], [0.37, 0.16], [0.26, 0.5], [0.2, 0.75], [0.3, 0.9], [r, 0.9]], segs: 24, colour: (_, y) => (y > 0.85 ? "#6b6562" : BELL) });
  part.turn("white", { profile: [[0.001, 0.55], [0.2, 0.5], [0.42, 0]], segs: 20, colour: "#1d1a19" });
}

function second(part: Part): void {
  const top = 12.8;
  const [low, high] = [5.2, 11.2];
  part.turn("white", { profile: [[R, 0], [R, top]], segs: 48, rows: [low, high], colour: (_, y) => (y > low && y < high ? WHITE : RED) });
  rings(part, R, [0.05, 1.2, 3.4, low, 8.4, high, top - 0.05]);
  for (const az of [30, 210]) part.tunnel("white", R, 0.6, R, top - 0.4, az, 0.2, 0.1, shade(WHITE, 0.92));
  part.boxes("white", R, 1.9, [75, 165, 255, 345], 0.3, 1.1, 0.16, shade(WHITE, 0.95));
  part.turn("white", { profile: [[0.001, 1.5], [R * 0.98, 1.4], [R * 0.985, 0]], segs: 36, colour: "#38302f" });
  part.turn("white", { profile: [[R, top], [0.001, top + 0.001]], segs: 36, colour: "#5a5653" });
  bell(part, [0, 0], 0.02, 0.7, 2, BELL, 24);
}

function ring(part: Part): void {
  const top = 3.3;
  part.turn("white", { profile: [[R, 0], [R, top], [R * 0.985, top], [R * 0.985, 0.02]], segs: 48, colour: RED });
  rings(part, R, [0.05, 1.3, top - 0.3]);
  part.turn("white", { profile: [[R + 0.012, top - 0.3], [R + 0.012, top]], segs: 48, colour: WHITE });
}

function third(part: Part): void {
  part.turn("white", { profile: [[0.4, 0.75], [0.8, 0.95], [1, 1.5], [1, 2.6], [0.94, 2.9], [0.94, 3.6], [0.001, 3.6]], segs: 40, rows: [2.9], colour: (_, y) => (y > 2.9 ? "#b7b8b3" : "#33312e") });
  rings(part, 1, [1.5, 2.6], 40);
  bell(part, [0, 0], 0, 0.5, 1, "#3a3634", 24);
}

function fourth(part: Part): void {
  part.turn("gold-foil", { profile: [[0.4, 0.7], [0.67, 0.95], [0.67, 2.5], [0.5, 2.7]], segs: 36, colour: "#b98a3a" });
  part.turn("bell", { profile: [[0.5, 2.7], [0.5, 3], [0.001, 3]], segs: 28, colour: "#b7b8b3" });
  for (const x of [-0.3, 0.3]) bell(part, [x, 0], 0, 0.24, 0.95, BELL, 18);
}

function fairing(part: Part): void {
  cover(part, [[R, 0], [R, 0.2], [1.6, 0.95], [1.6, 5.4], [0.62, 7.75], [0.5, 8], [0.3, 8.2], [0.12, 8.28], [0.001, 8.3]], [0.2, 0.95, 5.4, 7.75]);
  for (const az of [15, 50, 85, 195, 230, 265]) part.disc("white", polar(1.615, 1.85, az), polar(1, 0, az), 0.2, "#4c5058", { sides: 16 });
}

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from photographs, and no flag, lettering or emblem is drawn.";
export const PSLV: readonly Detail[] = [
  { file: "pslv-first-stage", title: "First stage, PSLV", changes, make: first },
  { file: "pslv-strap-on", title: "Strap-on motor, PSLV-XL", changes, make: strap },
  { file: "pslv-second-stage", title: "Second stage, PSLV", changes, make: second },
  { file: "pslv-ring", title: "Ring over the third stage, PSLV", changes, make: ring },
  { file: "pslv-third-stage", title: "Third stage, PSLV", changes, make: third },
  { file: "pslv-fourth-stage", title: "Fourth stage, PSLV", changes, make: fourth },
  { file: "pslv-fairing", title: "Fairing, PSLV", changes, make: fairing },
];
