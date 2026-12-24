// Soyuz-2 in detail: the open frame between the stages, the boosters' foot with its thirty-two bells, tunnels and fins, and its grey, white and orange, judged from NASA's photographs at Baikonur. No flag, no lettering, no emblem.
import { type Part, polar, shade } from "./kit.ts";
import { crown, DARK, type Detail, fairing, lattice, mottle, WHITE, well } from "./paint.ts";

const CORE = 27.1;
const CORE_R = 2.95 / 2;
const WAIST = 1.05;
const BOOST = 19.6;
const BOOST_R = 2.68 / 2;
const THIRD = 6.7;
const THIRD_R = 2.66 / 2;
const FAIRING = 46.3 - CORE - THIRD;
const OPEN = 1;
const SPAN = 10.3 / 2;
const PAINT = "#5f625a";
const ORANGE = "#d5702a";
const BELL = "#6b6056";

/** One engine: four chambers and the pump above them, with small steering chambers beside. */
function engine(part: Part, steering: readonly number[], segs = 18): void {
  if (segs < 18) {
    // the lighter cut: four plain bells under one block
    const bell: [number, number][] = [[0.34, 0], [0.31, 0.24], [0.24, 0.55], [0.13, 0.85], [0.13, 1.35]];
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      const at = [a * 0.42, b * 0.42] as const;
      part.turn("bell", { at, segs, profile: bell, colour: BELL });
      part.turn("bell", { at, segs, profile: [[0.001, 0.8], [0.12, 0.8], [0.23, 0.54], [0.32, 0.01], [0.34, 0]], colour: "#33292a" });
    }
    for (const az of steering) {
      const [x, , z] = polar(1.02, 0, az);
      part.pipe("bell", [[x, 1.35, z], [x * 1.04, 0.62, z * 1.04]], 0.055, BELL, 8, 0.13);
    }
    return;
  }
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) part.engine({ at: [a * 0.42, b * 0.42], y: 0, exit: 0.34, length: 1.5, segs, hoops: segs > 12 ? 2 : 0, colour: BELL, inside: "#33292a", metal: "#8f8a80", pump: false });
  part.pipe("engine-metal", [polar(0.02, 0.95, 0), polar(0.02, 1.5, 0)], 0.2, "#7a766d", 10);
  for (const az of [45, 135, 225, 315]) part.pipe("engine-metal", [polar(0.1, 1.2, az), polar(0.5, 1.28, az)], 0.05, "#7a766d", 6);
  for (const az of steering) {
    const [x, , z] = polar(1.02, 0, az);
    part.pipe("bell", [[x, 1.35, z], [x * 1.02, 0.95, z * 1.02], [x * 1.04, 0.62, z * 1.04]], 0.055, BELL, 10, 0.13);
  }
}

/** The lengths and the paint of one rocket of the family: Soyuz-2's here, the Vostok's in vostok.ts. */
export interface Family {
  core: number;
  boost: number;
  open: number;
  paint: string;
  bands: string;
  frame: string;
  /** How finely the bodies and the engines are cut: left out, Soyuz-2's own. */
  segs?: readonly [number, number];
}
const SOYUZ_2: Family = { core: CORE, boost: BOOST, open: OPEN, paint: PAINT, bands: WHITE, frame: DARK };

export function core(part: Part, { core: CORE, boost: BOOST, open: OPEN, paint: PAINT, bands: WHITE, frame: DARK, segs: [round, bell] = [48, 18] } = SOYUZ_2): void {
  const [start, shoulder, top] = [1.3, BOOST + 0.9, CORE - OPEN];
  const low = shoulder * 0.55;
  const tone = round > 36 ? mottle(11, 0.035, 30, 3) : undefined;
  part.turn("white", { profile: [[WAIST, start], [CORE_R * 0.86, low], [CORE_R, shoulder], [THIRD_R, top - 0.5], [THIRD_R, top]], segs: round, step: 2.5, tone, colour: (_, y) => (y > top - 0.5 ? WHITE : PAINT) });
  const at = (y: number) => (y < low ? WAIST + ((CORE_R * 0.86 - WAIST) * (y - start)) / (low - start) : y < shoulder ? CORE_R * (0.86 + (0.14 * (y - low)) / (shoulder - low)) : CORE_R + ((THIRD_R - CORE_R) * (y - shoulder)) / (top - 0.5 - shoulder));
  for (const y of [start + 0.08, 4.2, 8, low, 15.6, shoulder, 23.4, top - 0.5]) part.band("white", at(y) - 0.005, y - 0.05, y + 0.05, 0.025, shade(PAINT, 0.86), { segs: round });
  for (const az of [0, 180]) {
    part.tunnel("white", at(start + 0.5), start + 0.5, at(low), low, az, 0.26, 0.12, shade(PAINT, 1.06));
    part.tunnel("white", at(low), low, at(shoulder), shoulder, az, 0.26, 0.12, shade(PAINT, 1.06));
    part.tunnel("white", at(shoulder), shoulder, at(25), 25, az, 0.26, 0.12, shade(PAINT, 1.06));
  }
  part.boxes("white", CORE_R, 21.6, [70, 160, 250, 340], 0.4, 0.3, 0.08, shade(PAINT, 1.12));
  part.band("white", THIRD_R - 0.02, top - 0.05, top + 0.03, 0.04, WHITE, { segs: round });
  lattice(part, THIRD_R * 0.96, top, THIRD_R * 0.96, CORE - 0.07, 12, 0.035, DARK);
  part.turn("white", { profile: [[THIRD_R * 0.93, CORE - 0.1], [THIRD_R, CORE - 0.1], [THIRD_R, CORE], [THIRD_R * 0.93, CORE]], segs: round, colour: shade(PAINT, 0.9) });
  crown(part, THIRD_R, top, "#8f9189", 0.5);
  well(part, WAIST, start, start + 0.15);
  engine(part, [0, 90, 180, 270], bell);
}

export const booster = (stand: number, { boost: BOOST, paint: PAINT, segs: [round, bell] = [36, 18] } = SOYUZ_2) => (part: Part) => {
  const base = 1.3;
  const fine = round > 24;
  const reach = WAIST + BOOST_R - CORE_R * 0.92;
  const [dx, , dz] = polar(1, 0, stand);
  const lean = [(-dx * reach) / (BOOST - base), (-dz * reach) / (BOOST - base)] as const;
  const at = [-lean[0] * base, -lean[1] * base] as const;
  const radius = (y: number) => BOOST_R * Math.max(0, 1 - (y - base) / (BOOST - base)) ** 0.9;
  const profile = Array.from({ length: 15 }, (_, i): [number, number] => {
    const y = base + ((BOOST - base) * i) / 14;
    return [i === 14 ? 0.001 : radius(y), y];
  });
  // points on its leaning skin
  const skin = (y: number, az: number, out: number) => {
    const [x, , z] = polar(radius(y) + out, 0, az);
    return [x + at[0] + lean[0] * y, y, z + at[1] + lean[1] * y] as const;
  };
  part.turn("white", { at, lean, profile, segs: round, colour: PAINT, tone: fine ? mottle(20 + stand, 0.035, 30, 3) : undefined });
  for (const y of fine ? [base + 0.08, 3.1, 6.4, 9.4, 12.6, 15.8] : [3.1, 9.4, 15.8]) part.turn("white", { at, lean, profile: [[radius(y), y - 0.05], [radius(y) + 0.022, y - 0.04], [radius(y + 0.04) + 0.022, y + 0.04], [radius(y + 0.05), y + 0.05]], segs: round, colour: shade(PAINT, 0.86) });
  part.turn("white", { at, lean, profile: [[radius(base) + 0.012, base], [radius(base + 0.34) + 0.012, base + 0.34]], segs: round, colour: shade(PAINT, 1.2) });
  for (const side of [-62, 62]) for (const [y0, y1] of [[base + 0.5, 6.3], [6.5, 12.5], [12.7, 17]] as const) part.beam("white", skin(y0, stand + side, 0.03), skin(y1, stand + side, 0.03), 0.2, 0.11, polar(1, 0, stand + side + 90), shade(PAINT, 1.08));
  part.pipe(fine ? "engine-metal" : "bell", [skin(17.4, stand + 180, -0.02), [at[0] + lean[0] * BOOST, BOOST, at[1] + lean[1] * BOOST]], 0.12, "#9a9c98", 10, 0.07);
  // the square fin at its foot, whose tip gives the sourced width over the fins
  part.fin("white", stand, [[BOOST_R - 0.12, base], [SPAN - (WAIST + BOOST_R), base], [SPAN - (WAIST + BOOST_R), base + 1.4], [BOOST_R - 0.15, base + 1.8]], 0.14, shade(PAINT, 1.1), 0.6);
  part.turn(fine ? "soot" : "bell", { profile: [[0.001, base + 0.02], [BOOST_R, base]], colour: "#4b4a47", segs: round });
  engine(part, [stand + 28, stand - 28], bell);
};

function third(part: Part): void {
  const at = [1.82, 3.2, 4.7];
  const tone = mottle(17, 0.03, 30, 1.5);
  part.turn("white", { profile: [[THIRD_R, 0], [THIRD_R, THIRD]], segs: 48, rows: at, step: 1.5, tone, colour: (_, y) => (y < at[0] ? ORANGE : y > at[1] && y < at[2] ? WHITE : PAINT) });
  part.ribs("white", THIRD_R, at[0] + 0.05, THIRD_R, at[0] + 0.45, 72, 0.025, PAINT);
  for (const y of [0.06, at[0], at[1], at[2], THIRD - 0.06]) part.band("white", THIRD_R, y - 0.04, y + 0.04, 0.03, y < 1 ? shade(ORANGE, 0.9) : shade(PAINT, 0.88), { segs: 48 });
  for (const [y0, y1, colour] of [[0.4, at[0], ORANGE], [at[0], at[1], PAINT], [at[1], at[2], WHITE], [at[2], THIRD - 0.3, PAINT]] as const) part.tunnel("white", THIRD_R, y0, THIRD_R, y1, 25, 0.24, 0.1, shade(colour, 1.05), 0.02);
  part.boxes("white", THIRD_R, 5.6, [80, 170, 290], 0.35, 0.3, 0.07, shade(PAINT, 1.12));
  well(part, THIRD_R, 0, 1.1);
  part.turn("soot", { profile: [[THIRD_R, THIRD], [0.001, THIRD + 0.01]], colour: "#55575a", segs: 36 });
  part.engine({ at: [0, 0], y: 0, exit: 0.5, length: 1, segs: 24, hoops: 2, colour: BELL, inside: "#33292a" });
}

const shroud = (part: Part) => {
  fairing(part, { r: 1.65, joint: THIRD_R, height: FAIRING, straight: FAIRING * 0.5, blunt: 1.35, seams: [0, 180], vents: 8 });
  part.boxes("white", 1.65, 3.2, [45, 135, 225, 315], 0.7, 0.9, 0.05, shade(WHITE, 0.92));
};

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from photographs, and no flag, lettering or emblem is drawn.";
export const SOYUZ: readonly Detail[] = [
  { file: "soyuz-first-stage", title: "Block A, the core, Soyuz-2", changes, make: (part) => core(part) },
  ...[45, 135, 225, 315].map((az, i) => ({ file: `soyuz-booster-${i + 1}`, title: `Booster ${i + 1}, Soyuz-2`, changes, make: booster(az) })),
  { file: "soyuz-third-stage", title: "Block I, third stage, Soyuz-2", changes, make: third },
  { file: "soyuz-fairing", title: "Fairing, Soyuz-2", changes, make: shroud },
];
