// Electron in detail: the bare black carbon hull, its two line covers, the pale bands and the nine small engines, judged from the photographs of NASA's TROPICS and PREFIRE launches. No flag, no lettering, no emblem.
import { type Part, polar, shade } from "./kit.ts";
import { crown, type Detail, fairing, mottle, WHITE, well } from "./paint.ts";

const R = 0.6;
const [FIRST, SECOND, FAIRING] = [12.1, 2.4, 2.5];
const GAP = 18 - FIRST - SECOND - FAIRING;
const HULL = "#232326";
const PALE = "#c9cac8";

function hull(part: Part, y0: number, y1: number, seed: number): void {
  part.turn("white", { profile: [[R, y0], [R, y1]], segs: 56, step: 0.6, colour: HULL, tone: mottle(seed, 0.12, 12, 0.7) });
}

function covers(part: Part, y0: number, y1: number): void {
  for (const az of [30, 210]) part.tunnel("white", R, y0, R, y1, az, 0.17, 0.06, "#2e2e32");
}

function first(part: Part): void {
  const foot = 0.5;
  hull(part, foot, FIRST, 91);
  part.band("white", R - 0.012, 0.72, 0.98, 0.018, PALE, { segs: 56 });
  for (const y of [foot + 0.03, 4, 8, FIRST - 0.03]) part.band("white", R, y - 0.02, y + 0.02, 0.01, "#36363a", { segs: 56 });
  covers(part, 1.05, FIRST - 0.15);
  part.boxes("white", R, FIRST - 0.6, [80, 170, 260, 350], 0.1, 0.12, 0.03, "#3b3b40");
  part.boxes("white", R, 1.35, [0, 90, 180, 270], 0.16, 0.2, 0.02, "#36363a");
  crown(part, R, FIRST, "#3a3a3e", 0.2);
  well(part, R, foot, foot + 0.08);
  const bell = { y: 0, exit: 0.125, length: 0.6, segs: 18, hoops: 3, colour: "#7b7168", inside: "#2f2926" };
  part.engine({ at: [0, 0], ...bell });
  for (let i = 0; i < 8; i++) {
    const [x, , z] = polar(0.42, 0, i * 45);
    part.engine({ at: [x, z], ...bell, face: i * 45 + 180 });
  }
}

function gap(part: Part): void {
  hull(part, 0, GAP, 92);
  part.band("white", R - 0.012, 0.03, 0.12, 0.02, PALE, { segs: 56 });
  part.band("white", R, GAP - 0.05, GAP - 0.01, 0.012, "#36363a", { segs: 56 });
  part.boxes("white", R, 0.24, [15, 105, 195, 285], 0.09, 0.1, 0.03, "#8f9092");
  covers(part, 0.14, GAP);
  well(part, R, 0, 0.1);
  crown(part, R, GAP, "#3a3a3e", 0.2);
}

function second(part: Part): void {
  hull(part, 0, SECOND - 0.45, 93);
  part.turn("white", { profile: [[R, SECOND - 0.45], [R, SECOND]], segs: 56, colour: WHITE });
  for (const y of [0.03, SECOND - 0.44, SECOND - 0.03]) part.band("white", R, y - 0.02, y + 0.02, 0.01, y > 1 ? shade(WHITE, 0.85) : "#36363a", { segs: 56 });
  part.boxes("white", R, SECOND - 0.23, [10, 100, 190, 280], 0.16, 0.18, 0.02, "#5d5f63");
  covers(part, 0, SECOND - 0.3);
  crown(part, R, SECOND, "#8c8d8e", 0.2);
  well(part, R, 0, 0.72);
  part.engine({ at: [0, 0], y: 0.02, exit: 0.28, length: 0.7, neck: 0.72, hoops: 1, colour: "#55504c", inside: "#2f2a28" });
}

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from photographs, and no flag, lettering or emblem is drawn.";
export const ELECTRON: readonly Detail[] = [
  { file: "electron-first-stage", title: "First stage, Electron", changes, make: first },
  { file: "electron-adapter", title: "Interstage, Electron", changes, make: gap },
  { file: "electron-second-stage", title: "Second stage, Electron", changes, make: second },
  {
    file: "electron-fairing",
    title: "Fairing, Electron",
    changes,
    make: (part) => {
      fairing(part, { r: R, height: FAIRING, straight: 0.45, blunt: 0.8, colour: HULL, seams: [], vents: 0, step: 0.4 });
      for (const az of [0, 180]) for (const off of [-14, 14]) part.boxes("steel", R, 0.16, [az + off], 0.05, 0.16, 0.05, "#a7a9ab");
    },
  },
];
