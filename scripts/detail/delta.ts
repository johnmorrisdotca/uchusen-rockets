// Delta IV Heavy in detail: the sprayed foam and its hand-closed joints, the white sections between, the vents over the engine and the capped noses, judged from NASA's photographs of the Parker Solar Probe's vehicle. No flag, no lettering, no emblem.
import { type Part, polar, shade } from "./kit.ts";
import { crown, DARK, type Detail, fairing, LINE, mottle, noseProfile, WHITE, well } from "./paint.ts";

const R = 5.1 / 2;
const [CORE, SECOND] = [40.8, 13.7];
const FAIRING = 70.7 - CORE - SECOND;
const FOAM = "#a9632a";
const YOUNG = "#c79a4c";
const [FOOT, LOW, HIGH, TOP] = [4.6, 24.9, 28.6, 34.6];

const core = (side: boolean) => (part: Part) => {
  const [lip, hip] = [1.5, 3.2];
  const at = (y: number) => R * (0.8 + (0.2 * (y - lip)) / (hip - lip));
  for (const [y0, y1] of [[FOOT, LOW], [HIGH, TOP]] as const) {
    part.turn("foam", { profile: [[R, y0], [R, y1]], segs: 64, step: 1.6, rows: [y0 + 0.35, y0 + 0.8, y1 - 0.8, y1 - 0.35], tone: mottle(51 + y0, 0.07, 15, 2.2), colour: (_, y) => (y < y0 + 0.35 || y > y1 - 0.35 ? YOUNG : y < y0 + 0.8 || y > y1 - 0.8 ? shade(FOAM, 1.14) : FOAM) });
    for (const y of [y0 + 0.8, y1 - 0.8]) part.seam(R, y, shade(FOAM, 0.75), 0.05, { segs: 64 });
    for (let y = y0 + 3; y < y1 - 2; y += 4.35) part.turn("foam", { profile: [[R + 0.002, y], [R + 0.01, y + 0.07], [R + 0.002, y + 0.14]], segs: 64, colour: shade(FOAM, 1.04) });
  }
  // the white section between the two tanks, its rows of small fittings, and the engine section
  part.turn("white", { profile: [[R, LOW], [R, HIGH]], segs: 64, colour: WHITE });
  for (const y of [LOW + 0.1, HIGH - 0.1]) part.band("white", R, y - 0.1, y + 0.1, 0.045, shade(WHITE, 0.94), { segs: 64 });
  for (let i = 0; i < 24; i++) part.boxes("white", R, HIGH - 0.55, [i * 15], 0.1, 0.22, 0.05, shade(WHITE, 0.8));
  part.turn("white", { profile: [[at(lip), lip], [R, hip], [R, FOOT]], segs: 64, colour: WHITE });
  part.band("white", R, hip - 0.05, hip + 0.35, 0.09, shade(WHITE, 0.93), { segs: 64 });
  part.seam(R, FOOT - 0.4, "#9da184", 0.06, { segs: 64 });
  for (const az of [0, 90, 180, 270]) {
    const [side2, y0, y1] = [polar(1, 0, az + 90), 1.8, 2.85];
    part.beam("steel", polar(at(y0) + 0.012, y0, az), polar(at(y1) + 0.012, y1, az), 2, 0.05, side2, "#bfc3c8");
    for (const dx of [-0.6, 0, 0.6]) {
      const spot = (y: number) => {
        const p = polar(at(y) + 0.032, y, az);
        return [p[0] + side2[0] * dx, y, p[2] + side2[2] * dx] as const;
      };
      part.beam("soot", spot(y0 + 0.16), spot(y1 - 0.16), 0.5, 0.03, side2, "#17191c");
    }
  }
  for (const az of [45, 135, 225, 315]) {
    part.boxes("white", R, hip + 0.15, [az], 0.4, 0.5, 0.22, "#a6a8a8");
    part.pipe("white", [polar(at(1.9), 1.9, az), polar(at(1.6) + 0.16, 1.45, az)], 0.12, shade(WHITE, 0.92), 10, 0.15);
  }
  // the blanket round the engine's neck
  part.turn("white", { profile: [[R * 0.42, 1.05], [R * 0.5, 1.5]], segs: 40, colour: "#bfc1c2", tone: (az) => 0.94 + 0.1 * (Math.round(az / 9) % 2) });
  part.turn("soot", { profile: [[R * 0.42, lip + 0.02], [R * 0.8, lip]], segs: 48, colour: "#8f9090" });
  part.turn("soot", { profile: [[0.001, 1.3], [R * 0.42, 1.06]], segs: 32, colour: "#2a2a2c" });
  part.engine({ at: [0, 0], y: 0, exit: 1.15, length: 2.6, hoops: 3, colour: "#6d655c", inside: "#2b2624", pump: false });
  if (side) {
    part.turn("white", { profile: noseProfile(R, TOP, CORE, 0.76), segs: 60, step: 0.8, colour: (_, y) => (y > CORE - 0.12 ? DARK : WHITE), rows: [CORE - 0.12] });
    part.band("white", R, TOP + 0.02, TOP + 0.24, 0.045, shade(WHITE, 0.92), { segs: 64 });
    part.seam(R * 0.985, TOP + 1.2, LINE, 0.035, { segs: 60 });
    part.boxes("white", R * 0.95, TOP + 1.9, [20, 200], 0.6, 0.6, 0.06, shade(WHITE, 0.88));
    return;
  }
  part.turn("white", { profile: [[R, TOP], [R, CORE]], segs: 64, step: 3, colour: WHITE, tone: mottle(57, 0.018, 30, 3) });
  for (const y of [TOP + 0.12, CORE - 0.12]) part.band("white", R, y - 0.1, y + 0.1, 0.045, shade(WHITE, 0.93), { segs: 64 });
  for (const y of [TOP + 1.9, TOP + 3.9]) part.seam(R, y, LINE, 0.035, { segs: 64 });
  part.boxes("white", R, TOP + 3, [35, 125, 215, 305], 0.6, 0.8, 0.06, shade(WHITE, 0.9));
  // where the side cores are held
  for (const az of [90, 270]) part.boxes("white", R, TOP + 0.5, [az - 9, az + 9], 0.3, 0.5, 0.14, "#a6a8a8");
  crown(part, R, CORE, YOUNG);
};

function second(part: Part): void {
  const [low, high] = [5.4, 8.6];
  part.turn("white", { profile: [[R, 0], [R, SECOND]], segs: 64, step: 3, rows: [low, low + 0.5, high], colour: (_, y) => (y > low && y < low + 0.5 ? "#c9b06d" : y > low && y < high ? "#cfc9b4" : WHITE), tone: mottle(58, 0.018, 30, 3) });
  for (const y of [0.12, low - 0.12, high + 0.1, SECOND - 0.12]) part.band("white", R, y - 0.1, y + 0.1, 0.045, shade(WHITE, 0.93), { segs: 64 });
  for (const y of [2.6, 10.4, 12]) part.seam(R, y, LINE, 0.035, { segs: 64 });
  part.tunnel("white", R, low - 0.5, R, SECOND - 0.6, 35, 0.4, 0.14, shade(WHITE, 0.95));
  part.boxes("white", R, 1.4, [80, 170, 260, 350], 0.5, 0.6, 0.06, shade(WHITE, 0.9));
  crown(part, R, SECOND, "#b8b7a8");
  well(part, R, 0, 1.2);
  part.engine({ at: [0, 0], y: -0.05, exit: 0.7, length: 2.2, hoops: 2, colour: "#4b4a4c", inside: "#2a2829" });
}

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from NASA's photographs, and no flag, lettering or emblem is drawn.";
export const DELTA: readonly Detail[] = [
  { file: "delta-iv-heavy-first-stage", title: "Centre core, Delta IV Heavy", changes, make: core(false) },
  { file: "delta-iv-heavy-side", title: "Side core, Delta IV Heavy", changes, make: core(true) },
  { file: "delta-iv-heavy-second-stage", title: "Second stage, Delta IV Heavy", changes, make: second },
  { file: "delta-iv-heavy-fairing", title: "Fairing, Delta IV Heavy", changes, make: (part) => fairing(part, { r: R, height: FAIRING, straight: FAIRING * 0.5, blunt: 0.85, seams: [0, 120, 240], vents: 18, tip: DARK }) },
];
