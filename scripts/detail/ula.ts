// Atlas V and Vulcan in detail: the Atlas's bare bronze-grey core under its white Centaur, the Vulcan's bare metal tanks and dark bands, their boosters, lines and engines, judged from NASA's photographs of the Lucy and Peregrine launches. No flag, no lettering, no emblem and none of the red livery.
import { type Part, polar, shade } from "./kit.ts";
import { crown, type Detail, fairing, LINE, mottle, noseProfile, WHITE, well } from "./paint.ts";

const [CORE, CENTAUR, NOSE] = [32.46, 12.68, 9];
const [R, CR, FR] = [3.81 / 2, 3.05 / 2, 4.2 / 2];
const BRONZE = "#8f8172";
const PALE = "#a89c8d";

const V = 5.4 / 2;
const [FIRST, UPPER, FAIRING] = [33.3, 10.66, 15.5];
const ADAPTER = 61.6 - FIRST - UPPER - FAIRING;
const SRB = 21.98;
const SRB_R = 1.62 / 2;
const METAL = "#aeaeac";
const BAND = "#3f4145";

function atlas(part: Part): void {
  const [foot, aft, low, high] = [1.6, 3.4, 12, 15.6];
  part.turn("white", { profile: [[R, foot], [R, CORE]], segs: 60, step: 1.6, rows: [aft, low, high], colour: (_, y) => (y < aft ? "#77706a" : y < low ? PALE : y < high ? shade(BRONZE, 0.92) : BRONZE), tone: mottle(81, 0.07, 18, 2.6) });
  for (const y of [aft, low, high, CORE - 0.12]) part.band("white", R, y - 0.09, y + 0.09, 0.035, shade(PALE, 0.86), { segs: 60 });
  for (const y of [5.4, 7.6, 9.8, 18.6, 21.6, 24.6, 27.6, 30.4]) part.seam(R, y, shade(BRONZE, 0.84), 0.035, { segs: 60 });
  part.ribs("white", R - 0.004, low + 0.2, R - 0.004, high - 0.2, 60, 0.028, shade(BRONZE, 0.98));
  // the oxygen line down one side and the cable covers beside it and across from it
  part.pipe("white", [polar(R + 0.14, 2.8, 40), polar(R + 0.14, high + 0.8, 40)], 0.16, shade(PALE, 1.05), 12);
  part.egg("white", polar(R + 0.06, high + 0.8, 40), [0.24, 0.55, 0.24], shade(PALE, 1.05), 12, 8);
  for (let y = 4.4; y < high; y += 2.2) part.boxes("white", R, y, [40], 0.5, 0.16, 0.16, shade(BRONZE, 0.8));
  for (const az of [58, 220]) part.tunnel("white", R, 2.2, R, CORE - 0.4, az, 0.42, 0.14, shade(PALE, 1.02));
  part.boxes("white", R, 2.5, [0, 120, 180, 300], 0.55, 0.7, 0.05, "#8d857d");
  crown(part, R, CORE, "#a39a8d");
  well(part, R, foot, foot + 0.4);
  part.pipe("engine-metal", [[-0.78, 2, 0], [0.78, 2, 0]], 0.2, "#8c877f", 12);
  for (const x of [-0.78, 0.78]) part.engine({ at: [x, 0], y: 0, exit: 0.7, length: 2.4, hoops: 4, collar: 0.55, colour: "#8a8177", inside: "#38302c", face: x > 0 ? 0 : 180 });
}

function centaur(part: Part): void {
  const [ring, tank, top] = [5.2, 5.9, CENTAUR - 0.9];
  // the interstage flares out to the core like a bell
  const flare: [number, number][] = [[R, 0], [R * 0.955, 0.35], [R * 0.9, 0.8], [R * 0.85, 1.3], [R * 0.815, 1.9], [CR, 2.6]];
  part.turn("white", { profile: [...flare, [CR, ring]], segs: 60, colour: WHITE });
  part.turn("white", { profile: [[CR, ring], [CR, CENTAUR]], segs: 60, step: 0.55, rows: [tank, top], colour: (_, y) => (y > tank && y < top ? "#c4c4bf" : WHITE), tone: (az, y) => (y > tank && y < top ? 0.97 + 0.05 * ((Math.round(az / 6) + Math.round(y / 0.55)) % 2) : 1) });
  for (const y of [0.08, ring, tank, top, CENTAUR - 0.08]) part.band("white", y < 1 ? R : CR, y - 0.06, y + 0.06, 0.035, shade(WHITE, 0.88), { segs: 60 });
  for (const y of [3.4]) part.seam(CR, y, LINE, 0.03, { segs: 60 });
  part.ribs("white", CR, top + 0.1, CR, CENTAUR - 0.2, 60, 0.025, shade(WHITE, 0.95));
  part.boxes("white", CR, 4.3, [30, 150, 270], 0.5, 0.6, 0.05, shade(WHITE, 0.88));
  part.tunnel("white", CR, ring - 0.6, CR, CENTAUR - 0.3, 58, 0.3, 0.12, shade(WHITE, 0.94));
  part.tunnel("white", CR, ring - 0.6, CR, CENTAUR - 0.3, 220, 0.22, 0.1, shade(WHITE, 0.94));
  crown(part, CR, CENTAUR, "#b3b4b2", 0.6);
  part.turn("soot", { profile: [...flare.slice(1), [R, 0]].map(([r, y]): [number, number] => [r * 0.985, y]).sort((a, b) => b[1] - a[1]), segs: 48, colour: "#3b3c3f" });
  part.turn("soot", { profile: [[0.001, 2.6], [CR * 0.985, 2.6]], segs: 32, colour: "#2a2a2c" });
  part.engine({ at: [0, 0], y: -0.05, exit: 0.45, length: 1.5, hoops: 2, colour: "#4b4a4c", inside: "#2a2829" });
}

function atlasNose(part: Part): void {
  const [boat, straight, cone] = [0.8, 2.7, 8.35];
  part.turn("white", { profile: [[CR, 0], [CR, 0.12], [FR, boat], [FR, straight], [0.36, cone], [0.3, cone + 0.3], [0.17, NOSE - 0.12], [0.001, NOSE]], segs: 64, step: 1, colour: WHITE });
  part.ribs("white", FR - 0.004, boat + 0.12, FR - 0.004, straight - 0.1, 60, 0.03, shade(WHITE, 0.98));
  for (const y of [boat, straight]) part.band("white", FR - 0.01, y - 0.05, y + 0.05, 0.035, shade(WHITE, 0.9), { segs: 64 });
  const at = (y: number) => FR + ((0.36 - FR) * (y - straight)) / (cone - straight);
  for (const y of [4.6, 6.5]) part.seam(at(y), y, LINE, 0.03, { segs: 60 });
  for (const az of [90, 270]) {
    part.beam("white", polar(FR + 0.02, boat, az), polar(FR + 0.02, straight, az), 0.1, 0.06, polar(1, 0, az + 90), shade(WHITE, 0.84));
    part.beam("white", polar(FR + 0.01, straight, az), polar(0.37, cone, az), 0.1, 0.05, polar(1, 0, az + 90), shade(WHITE, 0.84));
  }
  for (let i = 0; i < 12; i++) part.boxes("soot", FR, boat + 0.35, [i * 30 + 15], 0.12, 0.12, 0.05, "#303133");
  part.boxes("white", FR, 1.8, [0, 180], 0.6, 0.7, 0.06, shade(WHITE, 0.88));
  well(part, CR, 0, 0.4);
}

function vulcan(part: Part): void {
  const [foot, aft, low, high, band] = [1.4, 3.6, 15, 18.2, FIRST - 1.5];
  part.turn("white", { profile: [[V, foot], [V, FIRST]], segs: 72, step: 1.6, rows: [2.4, aft, low, high, band, FIRST - 0.25], colour: (_, y) => (y < 2.4 || y > FIRST - 0.25 ? WHITE : y < aft || y > band ? BAND : y > low && y < high ? "#7c7f83" : METAL), tone: mottle(82, 0.045, 10, 6) });
  for (const y of [foot + 0.1, aft, low, high, band, FIRST - 0.1]) part.band("white", V, y - 0.07, y + 0.07, 0.04, y > low - 1 && y < high + 1 ? "#6d7074" : shade(METAL, 0.92), { segs: 72 });
  for (const y of [7.4, 11.2, 22.4, 27]) part.seam(V, y, shade(METAL, 0.86), 0.035, { segs: 72 });
  part.ribs("white", V - 0.004, low + 0.2, V - 0.004, high - 0.2, 72, 0.03, "#868a8e");
  part.tunnel("white", V, 3.8, V, band - 0.2, 35, 0.55, 0.18, shade(WHITE, 0.94));
  part.tunnel("white", V, 3.8, V, band - 0.2, 215, 0.4, 0.14, shade(WHITE, 0.94));
  for (const az of [90, 270]) for (const y of [3, 16.8]) part.boxes("white", V, y, [az - 7, az + 7], 0.24, 0.5, 0.18, "#b8babb");
  crown(part, V, FIRST, "#a5a8aa");
  well(part, V, foot, foot + 0.4);
  for (const x of [-0.9, 0.9]) part.engine({ at: [x, 0], y: 0, exit: 0.55, length: 2, hoops: 4, colour: "#8b857d", inside: "#372f2c", face: x > 0 ? 0 : 180 });
}

function gem(part: Part): void {
  const [r, low, shoulder] = [SRB_R, 0.7, SRB - 3.4];
  part.turn("white", { profile: [[r * 1.06, low], [r * 1.06, 1.7], [r, 1.85], [r, shoulder], ...noseProfile(r, shoulder, SRB, 0.85, 12).slice(1)], segs: 40, step: 3, colour: WHITE, tone: mottle(83, 0.018, 30, 4) });
  for (const y of [1.72, shoulder - 0.05]) part.band("white", r, y - 0.05, y + 0.05, 0.05, shade(WHITE, 0.88), { segs: 40 });
  for (const y of [6.8, 12.4]) part.seam(r, y, LINE, 0.03, { segs: 40 });
  part.tunnel("white", r, 1.95, r, shoulder - 0.2, 0, 0.22, 0.09, shade(WHITE, 0.94));
  part.turn("soot", { profile: [[0.001, low + 0.3], [r * 1.05, low]], segs: 32, colour: "#4a4845" });
  part.engine({ at: [0, 0], y: 0, exit: r * 0.6, length: 1.1, neck: 0.9, hoops: 1, colour: "#4f4944", inside: "#332e2b", pump: false });
}

/** The rounded outline of an access door. */
function door(part: Part, y: number, az: number, wide: number, tall: number): void {
  const side = polar(1, 0, az);
  const at = (a: number, h: number) => polar(V + 0.01, y + h, az + ((a / V) * 180) / Math.PI);
  const [w, t, c] = [wide / 2, tall / 2, 0.16];
  const ring = [[-w + c, -t], [w - c, -t], [w, -t + c], [w, t - c], [w - c, t], [-w + c, t], [-w, t - c], [-w, -t + c]] as const;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    part.beam("white", at(...a), at(...b), 0.03, 0.05, side, shade(WHITE, 0.66));
  });
}

function centaurFive(part: Part): void {
  const ring = 6.2;
  part.turn("white", { profile: [[V, 0], [V, UPPER]], segs: 72, step: 0.8, rows: [ring, ring + 0.6], colour: (_, y) => (y > ring + 0.6 ? "#cdc8be" : WHITE), tone: mottle(84, 0.018, 20, 2) });
  for (const y of [0.1, ring, ring + 0.6]) part.band("white", V, y - 0.07, y + 0.07, 0.045, shade(WHITE, 0.86), { segs: 72 });
  part.seam(V, 3.1, LINE, 0.03, { segs: 72 });
  for (let y = ring + 1; y < UPPER - 0.1; y += 0.4) part.seam(V - 0.004, y, "#c0bbb0", 0.05, { segs: 72 });
  for (const az of [5, 95, 185, 275]) {
    door(part, 4.6, az, 0.75, 1.2);
    door(part, 1.3, az, 0.7, 0.8);
  }
  part.tunnel("white", V, ring - 0.4, V, UPPER, 35, 0.35, 0.14, shade(WHITE, 0.95), 0.05);
  part.boxes("white", V, ring + 0.3, [15, 105, 195, 285], 0.45, 0.35, 0.09, shade(WHITE, 0.9));
  crown(part, V, UPPER, "#b3b4b2");
  well(part, V, 0, 1.6);
  for (const x of [-0.55, 0.55]) part.engine({ at: [x, 0], y: -0.05, exit: 0.4, length: 1.4, hoops: 2, colour: "#4b4a4c", inside: "#2a2829", face: x > 0 ? 90 : 270 });
}

function adapter(part: Part): void {
  part.turn("white", { profile: [[V, 0], [V, ADAPTER]], segs: 72, rows: [1.4], colour: (_, y) => (y < 1.4 ? "#cdc8be" : WHITE) });
  for (let y = 0.25; y < 1.3; y += 0.4) part.seam(V - 0.004, y, "#c0bbb0", 0.05, { segs: 72 });
  for (const y of [1.45, ADAPTER - 0.1]) part.band("white", V, y - 0.06, y + 0.06, 0.045, shade(WHITE, 0.86), { segs: 72 });
  part.tunnel("white", V, 0, V, 1.7, 35, 0.35, 0.14, shade(WHITE, 0.95), 0.05);
  crown(part, V, ADAPTER, "#b3b4b2", 0.6);
  well(part, V, 0, 0.6);
}

function vulcanNose(part: Part): void {
  fairing(part, { r: V, height: FAIRING, straight: FAIRING * 0.4, blunt: 1, seams: [0, 180], vents: 32 });
  for (const az of [45, 225]) {
    door(part, 1.6, az, 0.6, 0.6);
    door(part, 4, az, 0.6, 0.6);
  }
}

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from NASA's photographs, and no flag, lettering, emblem or livery is drawn.";
export const ATLAS: readonly Detail[] = [
  { file: "atlas-v-first-stage", title: "Common core booster, Atlas V", changes, make: atlas },
  { file: "atlas-v-second-stage", title: "Centaur III, Atlas V", changes, make: centaur },
  { file: "atlas-v-fairing", title: "Fairing, Atlas V", changes, make: atlasNose },
];
export const VULCAN: readonly Detail[] = [
  { file: "vulcan-first-stage", title: "First stage, Vulcan", changes, make: vulcan },
  { file: "vulcan-srb", title: "Solid booster, Vulcan", changes, make: gem },
  { file: "vulcan-second-stage", title: "Centaur V, Vulcan", changes, make: centaurFive },
  { file: "vulcan-adapter", title: "Adapter, Vulcan", changes, make: adapter },
  { file: "vulcan-fairing", title: "Fairing, Vulcan", changes, make: vulcanNose },
];
