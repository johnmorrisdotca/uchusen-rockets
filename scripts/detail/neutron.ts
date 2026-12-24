// Neutron in detail, as it was announced: the dark hull that narrows to its fairing, four small wings, the housings of the four folded legs, nine engines and the slim second stage that hangs inside, judged from the maker's picture of July 2023. No flag, no lettering, no emblem.
import { CANARD, HOUSING, hullAt, NEUTRON_OUTLINE, NEUTRON_SIDES } from "../../src/model/neutron.ts";
import { cover } from "./h2.ts";
import { type Part, polar, shade } from "./kit.ts";
import { bell, type Detail, ridge } from "./paint.ts";

const HULL = "#3b3a42";
const PALE = "#6a6872";
const LEG = "#232327";
const BELL = "#4d4845";

function first(part: Part): void {
  const top = 36.1;
  const R = hullAt(0);
  part.turn("white", { profile: [[R, 0.9], [R, 14], [hullAt(top), top]], segs: 56, rows: [2, 32.4], colour: (_, y) => (y < 2 ? shade(HULL, 0.7) : HULL) });
  for (const y of [0.95, 2, 8, 14, 20, 26, 32.4, top - 0.06]) ridge(part, hullAt(y), y, 0.06, 0.03, y > 30 ? PALE : shade(HULL, 1.25), 40);
  part.turn("white", { profile: [[R * 0.98, 1.8], [R * 0.98, 0.9], [R, 0.9]], segs: 48, colour: "#2a2a2c" });
  part.turn("white", { profile: [[0.001, 1.8], [R * 0.98, 1.8]], segs: 40, colour: "#4a4744" });
  part.turn("white", { profile: [[hullAt(top), top], [2.5, top + 0.001], [2.5, top - 1.5], [0.001, top - 1.51]], segs: 44, colour: "#232327" });
  bell(part, [0, 0], 0, 0.6, 1.9, BELL, 22);
  for (let i = 0; i < 8; i++) {
    const [x, , z] = polar(2.3, 0, i * 45 + 22.5);
    bell(part, [x, z], 0, 0.6, 1.9, BELL, 20);
  }
  for (const az of NEUTRON_SIDES) {
    part.fin("white", az, HOUSING, 1.9, shade(HULL, 1.12), 0.5);
    // the leg folded up on its housing, with its foot at the bottom
    const side = polar(1, 0, az + 90);
    part.beam("white", polar(R + 0.98, 1.5, az), polar(R + 0.46, 12.4, az), 0.7, 0.16, side, LEG, 0.5);
    part.beam("white", polar(R + 0.98, 1.2, az), polar(R + 0.96, 2.2, az), 1.1, 0.26, side, "#8a8890", 0.8);
    part.fin("white", az, CANARD, 0.42, shade(HULL, 0.85), 0.4);
    part.boxes("white", hullAt(35.6), 35.6, [az + 45], 0.7, 0.4, 0.12, LEG);
  }
  part.tunnel("white", R, 2.4, R, 13.8, 45, 0.4, 0.14, shade(HULL, 1.12));
}

function second(part: Part): void {
  const r = 2.45;
  part.turn("white", { profile: [[0.9, 2.4], [1.7, 2.8], [2.2, 3.35], [r, 4], [r, 11.5], [2.3, 11.5], [2.2, 11.1], [0.001, 11.3]], segs: 48, colour: (_, y) => (y > 10.98 ? PALE : HULL) });
  for (const y of [4, 7.2, 11]) ridge(part, r, y, 0.05, 0.025, PALE, 32);
  part.tunnel("white", r, 4.2, r, 10.8, 30, 0.24, 0.12, shade(HULL, 1.2));
  for (let i = 0; i < 4; i++) part.ball("white", polar(1.15, 2.35, i * 90 + 45), 0.36, "#8a8890", 12);
  bell(part, [0, 0], 0, 1.1, 2.8, "#5a4a42", 32);
}

function fairing(part: Part): void {
  cover(part, NEUTRON_OUTLINE, [0.08, 0.6, 3.4], HULL, 52);
}

const changes = "Made by this package's own code. No model was used. Its shape between the sourced sizes, its paint and small parts are judged from the maker's picture of July 2023, and no flag, lettering or emblem is drawn.";
export const NEUTRON: readonly Detail[] = [
  { file: "neutron-first-stage", title: "First stage, Neutron", changes, make: first },
  { file: "neutron-second-stage", title: "Second stage, Neutron", changes, make: second },
  { file: "neutron-fairing", title: "Fairing, Neutron", changes, make: fairing },
];
