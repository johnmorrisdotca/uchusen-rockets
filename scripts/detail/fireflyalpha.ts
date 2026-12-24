// The Firefly Alpha in detail: the black hull of carbon fibre with its pale rings, the four engines behind their round covers, and the white fairing on its narrower cylinder, judged from its guide's figure and photographs of the flight of July 2024. No flag, no lettering, no emblem.
import { ALPHA_OUTLINE } from "../../src/model/fireflyalpha.ts";
import { cover } from "./h2.ts";
import { type Part, polar, shade } from "./kit.ts";
import { bell, type Detail, ridge, WHITE } from "./paint.ts";

const R = 0.91;
const HULL = "#1d1e21";
const LINE = "#b9bab6";
const BELL = "#4d4540";

function first(part: Part): void {
  const top = 18.9;
  part.turn("white", { profile: [[R, 0.62], [R, top]], segs: 44, colour: HULL });
  for (const y of [1.7, 4.4, 7.1, 7.9, 12.6, 15.6]) ridge(part, R, y, 0.03, 0.015, shade(HULL, 1.5), 32);
  ridge(part, R, 0.68, 0.05, 0.035, "#7a756c", 32);
  ridge(part, R, top - 0.05, 0.04, 0.015, shade(HULL, 1.7), 32);
  part.tunnel("white", R, 1.8, R, 18.4, 90, 0.22, 0.1, shade(HULL, 1.35));
  for (const y of [3.4, 6.2, 9.4, 11.6, 14.4]) part.boxes("white", R, y, [78], 0.28, 0.6, 0.12, shade(HULL, 1.7));
  part.turn("white", { profile: [[0.001, 0.8], [R * 0.97, 0.75], [R, 0.62]], segs: 36, colour: "#77716a" });
  part.turn("white", { profile: [[R, top], [0.001, top + 0.001]], segs: 36, colour: "#3c4a55" });
  for (const az of [45, 135, 225, 315]) {
    const [x, , z] = polar(0.52, 0, az);
    part.turn("white", { at: [x, z], profile: [[0.33, 0.42], [0.37, 0.55], [0.37, 0.78]], segs: 18, colour: "#8d867b" });
    bell(part, [x, z], 0, 0.3, 1.1, BELL, 20);
  }
}

function second(part: Part): void {
  const top = 5.37;
  part.turn("white", { profile: [[R, 0], [R, top]], segs: 44, colour: HULL });
  for (const y of [0.05, 1.7, top - 0.04]) ridge(part, R, y, 0.03, 0.015, shade(HULL, 1.6), 32);
  ridge(part, R, 3.65, 0.035, 0.02, LINE, 32);
  part.boxes("white", R, 4.7, [30, 60, 210, 240], 0.16, 0.16, 0.03, "#55575b");
  part.boxes("white", R, 1, [0, 90, 180, 270], 0.3, 0.42, 0.03, shade(HULL, 1.5));
  part.turn("white", { profile: [[R * 0.98, 1.75], [R * 0.98, 0], [R, 0]], segs: 40, colour: "#4a4b4d" });
  part.turn("white", { profile: [[0.001, 1.75], [R * 0.98, 1.75]], segs: 32, colour: "#5d6468" });
  part.turn("white", { profile: [[R, top], [0.001, top + 0.001]], segs: 36, colour: "#5d6468" });
  bell(part, [0, 0], 0.15, 0.52, 1.6, "#5b4a40", 28);
}

function fairing(part: Part): void {
  cover(part, ALPHA_OUTLINE, [0.05, 1.12, 1.72, 3.5], WHITE, 48);
  for (let i = 0; i < 24; i++) part.boxes("white", R, 1.05, [i * 15], 0.05, 0.05, 0.02, "#77766f");
  part.boxes("white", 1.1, 2, [0, 180], 0.1, 0.1, 0.02, "#3a3b3d");
}

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from photographs, and no flag, lettering or emblem is drawn.";
export const FIREFLY_ALPHA: readonly Detail[] = [
  { file: "firefly-alpha-first-stage", title: "First stage, Firefly Alpha", changes, make: first },
  { file: "firefly-alpha-second-stage", title: "Second stage, Firefly Alpha", changes, make: second },
  { file: "firefly-alpha-fairing", title: "Fairing, Firefly Alpha", changes, make: fairing },
];
