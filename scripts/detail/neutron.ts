// Neutron in detail, as it was announced: the dark hull that widens through its middle, four small wings, four long strakes with the folded legs on them, nine engines and the slim second stage that hangs inside, judged from the maker's picture of July 2023. No flag, no lettering, no emblem.
import { CANARD, hullAt, NEUTRON_LANDED, NEUTRON_OUTLINE, NEUTRON_SIDES, HULL as OUTLINE } from "../../src/model/neutron.ts";
import { cover } from "./h2.ts";
import { type Part, polar, shade, type V3 } from "./kit.ts";
import { bell, type Detail, ridge } from "./paint.ts";

const HULL = "#3b3a42";
const PALE = "#6a6872";
const LEG = "#232327";
const BELL = "#4d4845";
const FIRST = 36.1;

/** A long narrow strake: 0.45 m wide where it begins and 0.9 m at its end, and further out the lower it goes. */
function strake(part: Part, az: number): void {
  const side = polar(1, 0, az + 90);
  const out = polar(1, 0, az);
  // [half width, inner radius, outer radius, y]
  const rows = [[0.45, 3.3, 4.3, 5.2], [0.24, 3.15, 3.85, 17], [0.06, 3.1, 3.27, 17.9]] as const;
  const at = ([w, , r, y]: (typeof rows)[number], s: number): V3 => { const p = polar(r, y, az); return [p[0] + side[0] * w * s, y, p[2] + side[2] * w * s]; };
  const foot = ([w, r, , y]: (typeof rows)[number], s: number): V3 => at([w, r, r, y] as unknown as (typeof rows)[number], s);
  for (let i = 0; i < 2; i++) {
    const [a, b] = [rows[i], rows[i + 1]];
    part.flat("white", [at(a, -1), at(a, 1), at(b, 1), at(b, -1)], shade(HULL, 1.3), out);
    for (const s of [1, -1]) part.flat("white", [foot(a, s), at(a, s), at(b, s), foot(b, s)], shade(HULL, 1.12), [side[0] * s, 0, side[2] * s]);
  }
  part.flat("white", [foot(rows[0], -1), at(rows[0], -1), at(rows[0], 1), foot(rows[0], 1)], shade(HULL, 0.8), [0, -1, 0]);
}

function first(part: Part, folded = true): void {
  const top = FIRST;
  const R = hullAt(0);
  part.turn("white", { profile: OUTLINE, segs: 56, rows: [2, 32.4], colour: (_, y) => (y < 2 ? shade(HULL, 0.7) : HULL) });
  for (const y of [0.95, 2, 10, 17, 26.5, 32.4, top - 0.06]) ridge(part, hullAt(y), y, 0.06, 0.03, y > 30 ? PALE : shade(HULL, 1.25), 40);
  part.turn("white", { profile: [[R * 0.98, 1.8], [R * 0.98, 0.9], [R, 0.9]], segs: 48, colour: "#2a2a2c" });
  part.turn("white", { profile: [[0.001, 1.8], [R * 0.98, 1.8]], segs: 40, colour: "#4a4744" });
  part.turn("white", { profile: [[hullAt(top), top], [2.5, top + 0.001], [2.5, top - 1.5], [0.001, top - 1.51]], segs: 44, colour: "#232327" });
  bell(part, [0, 0], 0, 0.6, 1.9, BELL, 22);
  for (let i = 0; i < 8; i++) {
    const [x, , z] = polar(2.3, 0, i * 45 + 22.5);
    bell(part, [x, z], 0, 0.6, 1.9, BELL, 20);
  }
  for (const az of NEUTRON_SIDES) {
    strake(part, az);
    // the leg folded up on its strake, with its foot at the bottom
    const side = polar(1, 0, az + 90);
    part.fin("white", az, [[3.3, 1.3], [4.36, 1.3], [4.2, 5.2], [3.3, 5.2]], 0.5, shade(HULL, 0.85), 0.8);
    if (folded) {
      part.beam("white", polar(4.46, 1.5, az), polar(4.05, 12.4, az), 0.5, 0.16, side, LEG, 0.6);
      part.beam("white", polar(4.48, 1.2, az), polar(4.46, 2.2, az), 0.9, 0.26, side, "#8a8890", 0.8);
    }
    part.fin("white", az, CANARD, 0.42, shade(HULL, 0.85), 0.4);
    part.boxes("white", hullAt(35.6), 35.6, [az + 45], 0.7, 0.4, 0.12, LEG);
  }
  part.tunnel("white", hullAt(2.4), 2.4, hullAt(10), 9.8, 45, 0.4, 0.14, shade(HULL, 1.12));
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
  cover(part, NEUTRON_OUTLINE, [0.08, 0.3, 3.6], HULL, 52);
}

/** The first stage on its four legs, as the maker's pictures of it standing and landing show them: a broad arm from the hull's foot and a strut from the strake that meet at the foot, and the slot in the strake that they came out of. The fairing is closed again. */
function landed(part: Part): void {
  fairing(part);
  part.lift(FIRST);
  first(part, false);
  part.lift(NEUTRON_LANDED.lift);
  const { foot, lift } = NEUTRON_LANDED;
  for (const az of NEUTRON_SIDES) {
    const side = polar(1, 0, az + 90);
    const end = polar(foot, 0.2, az);
    part.beam("white", polar(3.42, lift + 1, az), end, 1.7, 0.24, side, LEG, 0.36);
    part.beam("white", polar(3.36, lift + 1.02, az), polar(3.52, lift + 0.94, az), 1.72, 0.3, side, "#a02a26");
    part.beam("white", polar(4.35, lift + 4.2, az), polar(foot - 0.25, 0.5, az), 0.5, 0.36, side, LEG, 0.7);
    part.beam("white", polar(4.3, lift + 4.7, az), polar(3.98, lift + 12.6, az), 0.3, 0.12, side, "#17171a", 0.6);
    part.beam("white", polar(foot - 0.75, 0.86, az), polar(foot - 0.2, 0.42, az), 0.22, 0.12, side, "#d8d8d4");
    part.beam("white", polar(foot - 0.35, 0.1, az), polar(foot + 0.3, 0.1, az), 0.7, 0.2, side, shade(LEG, 1.4));
  }
}

const changes = "Made by this package's own code. No model was used. Its shape between the sourced sizes, its paint and small parts are judged from the maker's picture of July 2023, and no flag, lettering or emblem is drawn.";
export const NEUTRON: readonly Detail[] = [
  { file: "neutron-first-stage", title: "First stage, Neutron", changes, make: first },
  { file: "neutron-landed", title: "First stage and fairing, Neutron, landed", changes, make: landed },
  { file: "neutron-second-stage", title: "Second stage, Neutron", changes, make: second },
  { file: "neutron-fairing", title: "Fairing, Neutron", changes, make: fairing },
];
