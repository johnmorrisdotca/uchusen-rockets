// Long March 5 in detail: the fairing's joint, the ribbed sections, the pale tank and its brown foot, and the boosters' slanted noses, red checks, bare bands and fins, judged from photographs of its roll-outs. No flag, no lettering, no emblem.
import { type Part, polar, shade } from "./kit.ts";
import { crown, type Detail, fairing, LINE, mottle, noseProfile, patch, WHITE, well } from "./paint.ts";

const R = 5 / 2;
const [WHOLE, FIRST, SECOND, SRB] = [56.97, 33.16, 11.54, 27.6];
const FAIRING = Math.round((WHOLE - FIRST - SECOND) * 1000) / 1000;
const SRB_R = 3.35 / 2;
const TANK = "#c6cac4";
const BROWN = "#7c452c";
const RED = "#a92a30";

/** A ring where two sections are joined, and the small brackets on it. */
function joint(part: Part, y: number, colour = shade(WHITE, 0.88)): void {
  part.band("white", R, y - 0.08, y + 0.08, 0.045, colour, { segs: 72 });
}

function first(part: Part): void {
  const [foot, brown, tank, dome, ribbed] = [1.5, 1.75, 4.5, 25.5, 31.7];
  part.turn("white", { profile: [[R, foot], [R, FIRST]], segs: 72, step: 2, rows: [brown, tank, dome], colour: (_, y) => (y < brown ? WHITE : y < tank ? BROWN : y < dome ? TANK : WHITE), tone: mottle(81, 0.025, 15, 2.4) });
  part.band("white", R, foot, brown, 0.05, shade(WHITE, 0.92), { segs: 72 });
  for (const y of [tank, dome, ribbed]) joint(part, y);
  // the tank's insulation, laid in panels
  for (let y = tank + 1.6; y < dome - 0.8; y += 1.6) part.seam(R, y, shade(TANK, 0.9), 0.03, { segs: 72 });
  for (let az = 0; az < 360; az += 30) part.beam("white", polar(R + 0.002, tank + 0.15, az + 15), polar(R + 0.002, dome - 0.15, az + 15), 0.03, 0.014, polar(1, 0, az + 105), shade(TANK, 0.88));
  part.ribs("white", R, ribbed + 0.15, R, FIRST - 0.12, 90, 0.022, shade(WHITE, 0.96));
  for (const az of [8, 188]) {
    part.tunnel("white", R, dome + 0.2, R, FIRST - 0.1, az, 0.3, 0.1, shade(WHITE, 0.93));
    part.tunnel("white", R, tank + 0.2, R, dome - 0.2, az, 0.42, 0.13, shade(TANK, 0.95));
    for (let y = tank + 1.4; y < dome - 0.6; y += 3.2) part.boxes("white", R, y, [az], 0.56, 0.12, 0.17, shade(TANK, 0.84));
  }
  // where the boosters hold on, above and below
  for (const az of [45, 135, 225, 315]) {
    part.boxes("white", R, 24.4, [az - 9, az + 9], 0.24, 0.5, 0.2, "#8d8f90");
    part.boxes("white", R, tank + 0.35, [az - 15, az + 15], 0.3, 0.4, 0.22, "#8d8f90");
  }
  part.boxes("white", R, 3.9, [0, 180], 0.55, 0.5, 0.05, "#b9b2a4");
  crown(part, R, FIRST, "#b9b5a6");
  well(part, R, foot, foot + 0.55);
  for (let i = 0; i < 8; i++) part.beam("engine-metal", polar(0.5, foot + 0.35, i * 45 + 22.5), polar(R * 0.96, foot + 0.12, i * 45 + 22.5), 0.14, 0.14, polar(1, 0, i * 45 + 112.5), "#7f8286");
  for (const z of [-0.8, 0.8]) part.engine({ at: [0, z], y: 0, exit: 0.7, length: 2.2, neck: 0.7, hoops: 4, collar: 0.62, colour: "#6e665f", inside: "#302926", face: z > 0 ? 0 : 180 });
}

function second(part: Part): void {
  const [low, high, ring] = [2.9, 7.5, 10.4];
  part.turn("white", { profile: [[R, 0], [R, SECOND]], segs: 72, step: 2, colour: WHITE, tone: mottle(82, 0.018, 30, 3) });
  part.ribs("white", R, 0.12, R, low - 0.12, 90, 0.022, shade(WHITE, 0.96));
  part.ribs("white", R, low + 0.12, R, high - 0.12, 90, 0.022, shade(WHITE, 0.96));
  for (const y of [0.08, low, ring, SECOND - 0.08]) joint(part, y);
  joint(part, high, "#b98d87");
  part.boxes("white", R, high - 0.35, [30, 45, 135, 150, 210, 225, 315, 330], 0.26, 0.2, 0.1, shade(WHITE, 0.86));
  part.tunnel("white", R, 0.15, R, SECOND - 0.2, 8, 0.3, 0.1, shade(WHITE, 0.93));
  part.tunnel("white", R, 0.15, R, SECOND - 0.2, 188, 0.3, 0.1, shade(WHITE, 0.93));
  part.boxes("white", R, 8.9, [60, 240], 0.6, 0.8, 0.045, shade(WHITE, 0.91));
  crown(part, R, SECOND, "#b9b5a6", 0.7);
  well(part, R, 0, 1.2);
  for (const z of [-0.7, 0.7]) part.engine({ at: [0, z], y: -0.05, exit: 0.4, length: 1.5, hoops: 2, colour: "#4b4a4c", inside: "#2a2829", face: z > 0 ? 0 : 180 });
}

/** A booster whose nose slants in to the core, which stands at `az` from it. */
const booster = (az: number) => (part: Part) => {
  const r = SRB_R;
  const [low, box, bare, white, shoulder, tip] = [1.2, 3.4, 5.1, 6.2, SRB - 4.6, r * 0.3];
  const [dx, , dz] = polar(r - tip, 0, az);
  const cone = SRB - tip;
  const lean = [dx / (cone - shoulder), dz / (cone - shoulder)] as const;
  part.turn("white", { profile: [[r, low], [r, bare]], segs: 48, step: 2, colour: WHITE, tone: mottle(83, 0.02, 30, 3) });
  part.turn("engine-metal", { profile: [[r, bare], [r, white]], segs: 48, colour: "#c3c6ca" });
  part.turn("white", { profile: [[r, white], [r, shoulder]], segs: 48, step: 2.5, colour: WHITE, tone: mottle(84, 0.02, 30, 3) });
  part.turn("white", { at: [-lean[0] * shoulder, -lean[1] * shoulder], lean, profile: [[r, shoulder], [tip, cone]], segs: 48, step: 2, colour: WHITE });
  part.turn("white", { at: [dx, dz], profile: noseProfile(tip, cone, SRB, 1, 6), segs: 32, colour: WHITE });
  for (const y of [bare, white, 12.4, 14.6, shoulder]) part.band("white", r, y - 0.05, y + 0.05, 0.03, shade(WHITE, 0.88), { segs: 48 });
  for (const y of [10.4, 18.6]) part.seam(r, y, LINE, 0.03, { segs: 48 });
  // the thicker foot round the engines: its panels, covers and fin
  part.band("white", r, low, low + 0.2, 0.09, shade(WHITE, 0.9), { segs: 48 });
  part.band("white", r, box - 0.08, box + 0.08, 0.07, shade(WHITE, 0.92), { segs: 48 });
  for (const side of [60, 120, 240, 300]) part.boxes("white", r, (low + box) / 2 + 0.1, [az + side], 1, box - low - 0.6, 0.07, shade(WHITE, 0.95));
  for (const side of [62, 298]) part.egg("white", polar(r + 0.02, box + 0.85, az + side), [0.3, 0.42, 0.3], shade(WHITE, 0.97), 12, 8);
  part.fin("white", az + 180, [[r - 0.05, low + 0.1], [r + 1.45, low + 0.25], [r + 1.45, low + 0.9], [r - 0.05, bare - 0.1]], 0.3, shade(WHITE, 0.98), 0.35);
  // the red checks the cameras follow, down the outer side
  for (const [y0, y1] of [[6.5, 11.9], [15.2, 22.2]] as const) {
    const rows = Math.round((y1 - y0) / 0.38);
    const tall = (y1 - y0) / rows;
    for (let i = 0; i < rows; i++) patch(part, r, y0 + i * tall, y0 + (i + 1) * tall, az + 180 + (i % 2 ? 4.2 : -4.2), 0.24, RED);
  }
  part.tunnel("white", r, white + 0.2, r, shoulder - 0.3, az + 90, 0.3, 0.1, shade(WHITE, 0.94));
  part.tunnel("white", r, white + 0.2, r, shoulder - 0.3, az + 270, 0.3, 0.1, shade(WHITE, 0.94));
  part.turn("soot", { profile: [[0.001, low + 0.45], [r * 0.99, low]], segs: 40, colour: "#3d3b39" });
  for (const z of [-r * 0.4, r * 0.4]) part.engine({ at: [0, z], y: 0, exit: 0.6, length: 1.9, neck: 0.78, hoops: 3, segs: 22, pump: false, colour: "#5f5a56", inside: "#2d2826", face: z > 0 ? 0 : 180 });
};

function nose(part: Part): void {
  const straight = FAIRING * 0.51;
  fairing(part, { r: R, height: FAIRING, straight, blunt: 0.6, seams: [-45, 135] });
  part.ribs("white", R, 0.3, R, 1.5, 90, 0.02, shade(WHITE, 0.97));
  part.band("white", R, 0.16, 0.24, 0.045, "#b0625f", { segs: 72 });
  for (const az of [-45, 135]) part.egg("white", polar(R, straight, az), [0.12, 0.16, 0.12], shade(WHITE, 0.92), 10, 6);
  part.boxes("white", R, 2.1, [0, 100, 200], 0.6, 0.5, 0.04, shade(WHITE, 0.92));
}

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from photographs, and no flag, lettering or emblem is drawn.";
export const LONG_MARCH: readonly Detail[] = [
  { file: "long-march-5-first-stage", title: "Core stage, Long March 5", changes, make: first },
  { file: "long-march-5-srb-left", title: "Booster, left, Long March 5", changes, make: booster(135) },
  { file: "long-march-5-srb-right", title: "Booster, right, Long March 5", changes, make: booster(225) },
  { file: "long-march-5-srb-near", title: "Booster, near, Long March 5", changes, make: booster(315) },
  { file: "long-march-5-srb-far", title: "Booster, far, Long March 5", changes, make: booster(45) },
  { file: "long-march-5-second-stage", title: "Second stage, Long March 5", changes, make: second },
  { file: "long-march-5-fairing", title: "Fairing, Long March 5", changes, make: nose },
];
