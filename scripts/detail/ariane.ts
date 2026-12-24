// Ariane 5 and Ariane 6 in detail: the insulated core, the boosters' joints, skirts and slanted noses, the lines along the hull and the engines, judged from NASA's photographs of the Webb telescope's launch and ESA's of the first Ariane 6. No flag, no lettering, no emblem.
import { FUTURE_STAGE_LENGTHS } from "../../src/data/future-lengths.ts";
import { type Part, polar, shade } from "./kit.ts";
import { BLACK, crown, type Detail, fairing, LINE, mottle, noseProfile, patch, WHITE, well } from "./paint.ts";

const R = 5.4 / 2;
const A5 = FUTURE_STAGE_LENGTHS["ariane-5"];
const [CORE5, EAP] = [A5.parts.epc.value ?? 0, A5.parts.eap.value ?? 0];
const UPPER = { eca: A5.parts.esc.value ?? 0, es: A5.parts.eps.value ?? 0 };
const EAP_R = 3.06 / 2;
const [WHOLE6, SHORT6, SRB6] = [63, 14, 22];
const CORE6 = WHOLE6 - SHORT6;
const SRB6_R = 3.4 / 2;
const TANK = "#c2beb1";
const CASE = "#c9c8c1";

/** The closed foot of an Ariane core: the flat base, the frame round the engine and one large bell under it. */
function foot(part: Part, y: number): void {
  part.band("white", R, y, y + 0.35, 0.05, shade(TANK, 0.95), { segs: 64 });
  part.turn("white", { profile: [[1.5, y + 0.25], [R * 0.99, y]], segs: 56, colour: "#97948a" });
  part.turn("engine-metal", { profile: [[1.42, y + 0.1], [1.52, y + 0.1], [1.52, y + 0.3]], segs: 40, colour: "#a29c8e" });
  part.turn("soot", { profile: [[0.001, y + 0.5], [1.5, y + 0.25]], segs: 40, colour: "#3c3a37" });
  for (let i = 0; i < 8; i++) part.beam("white", polar(1.5, y + 0.12, i * 45 + 22.5), polar(R * 0.95, y - 0.05, i * 45 + 22.5), 0.16, 0.14, polar(1, 0, i * 45 + 112.5), "#a8a599");
  part.engine({ at: [0, 0], y: 0, exit: 1.1, length: y + 0.9, neck: 0.72, hoops: 5, collar: 0.62, colour: "#837d74", inside: "#3a332f" });
}

function core5(part: Part): void {
  const y = 2.1;
  part.turn("white", { profile: [[R, y], [R, CORE5]], segs: 72, step: 1.5, rows: [4.4, CORE5 - 1.8], colour: (_, h) => (h > 4.4 && h < CORE5 - 1.8 ? TANK : WHITE), tone: mottle(61, 0.05, 15, 2) });
  for (const h of [4.4, CORE5 - 1.8, CORE5 - 0.1]) part.band("white", R, h - 0.1, h + 0.1, 0.04, shade(WHITE, 0.9), { segs: 72 });
  for (let h = 6.4; h < CORE5 - 2.5; h += 2.05) part.seam(R, h, shade(TANK, 0.88), 0.035, { segs: 72 });
  // the oxygen and gas lines down one side, on their brackets
  for (const [az, r] of [[-7, 0.1], [0, 0.17], [6, 0.07]] as const) part.pipe("white", [polar(R + r + 0.03, 3, az), polar(R + r + 0.03, CORE5 - 2.4, az)], r, shade(WHITE, 0.92), 10);
  for (let h = 4; h < CORE5 - 2.5; h += 2.05) part.boxes("white", R, h, [-1], 1, 0.12, 0.16, shade(TANK, 0.82));
  part.tunnel("white", R, 3, R, CORE5 - 1.2, 180, 0.4, 0.14, shade(TANK, 0.95));
  for (const az of [90, 270]) for (const h of [3.4, CORE5 - 1]) part.boxes("white", R, h, [az - 8, az + 8], 0.26, 0.5, 0.16, "#9b9c9c");
  crown(part, R, CORE5, "#b9b5a6");
  foot(part, y);
}

/** A booster of Ariane 5: its skirt bulges to the outside, away from the core. */
const eap = (out: 1 | -1) => (part: Part) => {
  const [r, wide] = [EAP_R, EAP_R * 1.18];
  const off = (wide - r) * out;
  const at = [off, 0] as const;
  // how far the skirt stands from the booster's axis at an angle
  const reach = (az: number) => off * Math.sin((az * Math.PI) / 180) + Math.sqrt(wide ** 2 - (off * Math.cos((az * Math.PI) / 180)) ** 2);
  const [low, flange, shoulder] = [2.1, 8, EAP - 3.7];
  part.turn("white", { profile: [[r, flange - 0.1], [r, shoulder], ...noseProfile(r, shoulder, EAP, 0.8, 10).slice(1)], segs: 48, step: 2.5, colour: CASE, tone: mottle(62, 0.03, 30, 3) });
  part.turn("white", { at, profile: [[wide, low], [wide, flange - 0.05], [r * 0.9, flange + 0.15]], segs: 48, step: 2.5, colour: CASE, tone: mottle(62, 0.03, 30, 3) });
  part.band("white", wide, flange - 0.35, flange - 0.05, 0.08, shade(CASE, 0.92), { segs: 48, at });
  for (const y of [low + 0.12, 4, 6]) part.band("white", wide, y - 0.06, y + 0.06, 0.035, shade(CASE, 0.88), { segs: 48, at });
  for (const y of [14.2, 24.5].map((y) => (y * EAP) / 31.6)) part.turn("white", { profile: [[r, y - 0.09], [r + 0.035, y - 0.07], [r + 0.035, y + 0.07], [r, y + 0.09]], segs: 48, colour: "#6b6655" });
  for (const y of [11, 17.6, 21]) part.seam(r, y, LINE, 0.035, { segs: 48 });
  part.band("white", r, shoulder - 0.1, shoulder + 0.1, 0.035, shade(CASE, 0.88), { segs: 48 });
  part.ribs("white", r, shoulder - 1.3, r, shoulder - 0.3, 48, 0.02, shade(CASE, 0.95));
  for (const az of [0, 180]) {
    part.tunnel("white", r, flange + 0.2, r, shoulder - 0.2, az, 0.34, 0.12, shade(CASE, 0.95));
    part.tunnel("white", reach(az), low + 0.3, reach(az), flange - 0.5, az, 0.4, 0.12, shade(CASE, 0.95));
    for (let y = 3; y < 7.4; y += 0.45) part.boxes("soot", reach(az + 24), y, [az + 24], 0.3, 0.16, 0.05, "#77766f");
  }
  part.turn("soot", { profile: [[0.001, low + 0.6], [1.2, low + 0.5], [wide * 0.98, low]], at, segs: 40, colour: "#4a4845" });
  part.engine({ at: [0, 0], y: 0, exit: r * 0.95, length: 3.2, neck: 0.9, hoops: 1, colour: "#57524b", inside: "#37322e", pump: false });
};

const upper5 = (height: number, exit: number, length: number) => (part: Part) => {
  part.turn("white", { profile: [[R, 0], [R, height]], segs: 72, step: 2, colour: WHITE, tone: mottle(63, 0.018, 30, 3) });
  for (const y of [0.1, height * 0.62, height - 0.1]) part.band("white", R, y - 0.09, y + 0.09, 0.045, y > 1 ? "#7d7c76" : shade(WHITE, 0.9), { segs: 72 });
  part.ribs("white", R, height * 0.08, R, height * 0.55, 90, 0.02, shade(WHITE, 0.97));
  // the camera's cover, and the small nozzles that turn it
  part.egg("white", polar(R + 0.05, height * 0.72, 35), [0.24, 0.34, 0.24], "#b5b6b4", 12, 8);
  part.boxes("white", R, height * 0.82, [100, 190, 280], 0.5, 0.45, 0.06, shade(WHITE, 0.9));
  crown(part, R, height, "#b9b5a6", 0.6);
  well(part, R, 0, 0.9);
  part.engine({ at: [0, 0], y: -0.05, exit, length, hoops: 2, colour: "#4b4a4c", inside: "#2a2829" });
};

function core6(part: Part): void {
  const y = 2.1;
  const down = (d: number) => CORE6 - d;
  part.turn("white", { profile: [[R, y], [R, CORE6]], segs: 72, step: 2, rows: [down(17.8)], colour: (_, h) => (h > down(17.8) ? WHITE : CASE), tone: mottle(64, 0.03, 15, 2.6) });
  for (const h of [0.1, 5.8, 9.7, 13.8, 17.8].map(down)) part.band("white", R, h - 0.08, h + 0.08, 0.04, shade(WHITE, 0.88), { segs: 72 });
  for (const h of [1.3, 2.2, 3.1, 23.4, 29, 34.6, 40.2].map(down)) part.seam(R, h, shade(CASE, 0.86), 0.035, { segs: 72 });
  part.ribs("white", R, down(17.6), R, down(14), 90, 0.018, shade(WHITE, 0.97));
  part.tunnel("white", R, 3.2, R, down(14.6), 33, 0.5, 0.16, shade(CASE, 0.94));
  for (const az of [26, 39]) part.pipe("white", [polar(R + 0.09, 3.2, az), polar(R + 0.09, down(18.6), az)], 0.07, shade(CASE, 0.95), 8);
  for (let h = 5; h < down(18.6); h += 2.8) part.boxes("white", R, h, [32.5], 1.35, 0.12, 0.14, shade(CASE, 0.85));
  part.tunnel("white", R, 3.2, R, down(6.2), 213, 0.5, 0.16, shade(CASE, 0.94));
  part.boxes("white", R, down(4), [60, 150, 240, 330], 0.6, 0.7, 0.05, shade(WHITE, 0.9));
  part.boxes("white", R, down(16.4), [12, 130, 250], 0.7, 1, 0.05, shade(WHITE, 0.88));
  crown(part, R, CORE6, "#b9b5a6");
  foot(part, y);
}

/** A booster whose nose slants in to the core, which stands at `az` from it. */
const booster6 = (az: number) => (part: Part) => {
  const r = SRB6_R;
  const [low, shoulder, tip] = [1.1, 13.6, r * 0.3];
  const [dx, , dz] = polar(r - tip, 0, az);
  const cone = SRB6 - tip;
  const lean = [dx / (cone - shoulder), dz / (cone - shoulder)] as const;
  const radius = (y: number) => r + ((tip - r) * (y - shoulder)) / (cone - shoulder);
  const on = (y: number, a: number, out = 0) => {
    const p = polar(radius(y) + out, y, a);
    return [p[0] + lean[0] * (y - shoulder), y, p[2] + lean[1] * (y - shoulder)] as const;
  };
  part.turn("white", { profile: [[r, low], [r, shoulder]], segs: 48, step: 2.5, colour: CASE, tone: mottle(65, 0.025, 30, 3) });
  part.turn("white", { at: [-lean[0] * shoulder, -lean[1] * shoulder], lean, profile: [[r, shoulder], [tip, cone]], segs: 48, step: 2, colour: CASE });
  part.turn("white", { at: [dx, dz], profile: noseProfile(tip, cone, SRB6, 1, 6), segs: 32, colour: CASE });
  part.band("white", r, shoulder - 0.75, shoulder - 0.6, 0.035, shade(CASE, 0.9), { segs: 48 });
  part.band("white", r, low, low + 0.5, 0.06, shade(CASE, 0.92), { segs: 48 });
  for (const y of [2.4, shoulder - 1.9]) part.seam(r, y, LINE, 0.035, { segs: 48 });
  for (const side of [110, 250]) part.tunnel("white", r, low + 0.8, r, shoulder - 1, az + side, 0.32, 0.11, shade(CASE, 0.93));
  // the black and white squares the cameras follow
  for (const side of [90, 180, 270]) {
    for (const y of [2.6, 10.9]) for (const [i, j] of [[0, 0], [1, 1], [5, 0], [6, 1]] as const) patch(part, r, y + j * 0.26, y + (j + 1) * 0.26, az + side - 24 + i * 8.8, 0.26, BLACK);
    for (const [i, j] of [[0, 0], [1, 1]] as const) part.beam("white", on(15.6 + j * 0.5, az + side + 4 - i * 20, 0.012), on(16.1 + j * 0.5, az + side + 4 - i * 20, 0.012), 0.42, 0.02, polar(1, 0, az + side + 90), BLACK);
  }
  // where it is held to the core
  for (const y of [low + 0.7, 2.6]) part.boxes("white", r, y, [az - 16, az + 16], 0.22, 0.4, 0.2, "#9b9c9c");
  part.turn("soot", { profile: [[0.001, low + 0.4], [r * 0.8, low + 0.25], [r * 0.99, low]], segs: 40, colour: "#5a5751" });
  part.turn("white", { profile: [[r * 0.78, low - 0.25], [r * 0.88, low - 0.2], [r * 0.88, low + 0.1]], segs: 40, colour: "#b3ada0" });
  part.engine({ at: [0, 0], y: 0, exit: r * 0.7, length: 2, neck: 0.9, hoops: 1, colour: "#57524b", inside: "#37322e", pump: false });
};

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from photographs, and no flag, lettering or emblem is drawn.";
const nose5 = (height: number) => (part: Part) => fairing(part, { r: R, height, straight: height * 0.5, blunt: 1.05, seams: [0, 180], vents: 30 });
const lengthOf = (upper: number) => Math.round(((A5.height.value ?? 0) - CORE5 - upper) * 1000) / 1000;
export const ARIANE: readonly Detail[] = [
  { file: "ariane-5-first-stage", title: "Core stage, Ariane 5", changes, make: core5 },
  { file: "ariane-5-srb-left", title: "Solid booster, left, Ariane 5", changes, make: eap(-1) },
  { file: "ariane-5-srb-right", title: "Solid booster, right, Ariane 5", changes, make: eap(1) },
  { file: "ariane-5-upper-eca", title: "Upper stage, Ariane 5 ECA", changes, make: upper5(UPPER.eca, 0.5, 1.4) },
  { file: "ariane-5-upper-es", title: "Upper stage, Ariane 5 ES", changes, make: upper5(UPPER.es, 0.4, 1.1) },
  { file: "ariane-5-fairing-eca", title: "Fairing, Ariane 5 ECA", changes, make: nose5(lengthOf(UPPER.eca)) },
  { file: "ariane-5-fairing-es", title: "Fairing, Ariane 5 ES", changes, make: nose5(lengthOf(UPPER.es)) },
  { file: "ariane-6-first-stage", title: "Lower and upper stages, Ariane 6", changes, make: core6 },
  { file: "ariane-6-srb-left", title: "Booster, left, Ariane 6", changes, make: booster6(90) },
  { file: "ariane-6-srb-right", title: "Booster, right, Ariane 6", changes, make: booster6(270) },
  { file: "ariane-6-srb-near", title: "Booster, near, Ariane 6", changes, make: booster6(180) },
  { file: "ariane-6-srb-far", title: "Booster, far, Ariane 6", changes, make: booster6(0) },
  { file: "ariane-6-fairing", title: "Fairing, Ariane 6, short", changes, make: (part) => fairing(part, { r: R, height: SHORT6, straight: SHORT6 * 0.42, blunt: 1, seams: [0, 180], vents: 24 }) },
];
