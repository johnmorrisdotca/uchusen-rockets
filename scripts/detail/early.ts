// The early crewed launch vehicles, for the painted look: Mercury-Redstone, Mercury's Atlas and the Gemini program's Titan II.
import { FUTURE_STAGE_LENGTHS } from "../../src/data/future-lengths.ts";
import { type Part, polar, type V3 } from "./kit.ts";
import { BLACK, crown, type Detail, edges, WHITE, well } from "./paint.ts";

const RED = "#a8371f";

/** Mercury-Redstone's booster. Its sections and its fins are from figure 4-1 of NASA's report TM X-53107; the paint is judged from photographs of the third flight. */
function redstone(part: Part): void {
  const [R, H] = [0.89, 17.51];
  // the tail unit is 9.27 feet long and the section behind the spacecraft 139.64 inches
  const [tail, aft, foot] = [2.825, H - 3.547, 0.6];
  // black and white columns, turned about in the rows of checks above and below them
  const columns = Array.from({ length: 16 }, (_, i) => i * 22.5);
  const checks = (az: number, y: number) => {
    if (y < aft) return y < 1.35 || (y > 8.8 && y < 9.02) ? BLACK : WHITE;
    const odd = Math.floor((((az % 360) + 360) % 360) / 22.5) % 2 === 1;
    return odd === (y > aft + 0.55 && y < H - 0.5) ? BLACK : WHITE;
  };
  part.turn("white", { profile: [[R, foot], [R, H]], colour: checks, segs: 64, cuts: columns, rows: [1.35, 8.8, 9.02, aft, aft + 0.55, H - 0.5] });
  well(part, R, foot, foot + 0.5);
  for (const y of [tail, aft]) part.seam(R, y, "#5d5e60", 0.04);
  for (const y of [4.2, 5.6, 7, 10.4, 11.8]) part.seam(R, y, "#a5a5a1", 0.018);
  part.seam(R, H - 0.5, "#5d5e60", 0.02);
  part.tunnel("white", R, tail + 0.05, R, aft - 0.05, 60, 0.16, 0.07, WHITE);
  // four thick fins, two black and two white with a black foot, each with its rudder at the tip
  const box = (y: number) => [[R - 0.02, y], [R + 0.5, y]] as const;
  for (const az of [0, 90, 180, 270]) {
    const dark = az % 180 === 90;
    part.fin("white", az, [[R - 0.02, 0.06], [R + 0.34, 0.06], [R + 0.5, 0.2], ...[...box(1.35)].reverse()], 0.3, BLACK, 0.8);
    part.fin("white", az, [...box(1.35), [R - 0.02, tail]], 0.3, dark ? BLACK : WHITE, 0.8);
    part.fin("engine-metal", az, [[R + 0.52, 0.2], [R + 1.06, 0.2], [R + 1.06, 0.95], [R + 0.52, 0.95]], 0.17, "#c9cac8", 0.5);
  }
  part.engine({ at: [0, 0], y: 0.12, exit: 0.44, length: 1.3, hoops: 3, colour: "#4a4643", pump: false });
  // the ring the spacecraft sits in, which hides its retrorockets until they part, and the clamp round it
  part.turn("white", { profile: [[R, H], [R + 0.02, H + 0.62]], colour: "#26282b", segs: 64 });
  part.turn("soot", { profile: [[R + 0.01, H + 0.62], [R - 0.02, H]], colour: "#1b1c1e", segs: 48 });
  part.band("white", R + 0.01, H + 0.56, H + 0.65, 0.03, RED, { segs: 64 });
  part.turn("soot", { profile: [[R - 0.02, H], [0.001, H]], colour: "#4a4b4e", segs: 48 });
}

/** The escape rocket on its lattice of three legs, red as in the photographs. */
function tower(part: Part): void {
  const top = 4.6;
  const legs = [60, 180, 300];
  const at = (az: number, y: number): V3 => polar(0.3 - (0.13 * y) / 2.55, y, az);
  for (const az of legs) {
    part.pipe("white", [at(az, 0), at(az, 2.55)], 0.026, RED, 8);
    for (let i = 0; i < 4; i++) {
      const [low, high] = [0.05 + i * 0.62, 0.05 + (i + 1) * 0.62];
      part.pipe("white", [at(az, low), at(az + 120, low)], 0.016, RED, 6);
      part.pipe("white", [at(az, low), at(az + 120, high)], 0.016, RED, 6);
    }
  }
  part.turn("white", { profile: [[0.001, 2.5], [0.19, 2.5], [0.19, 2.62], [0.2, 2.66], [0.2, 4.05], [0.17, 4.12], [0.17, 4.2], [0.1, 4.3], [0.04, 4.32], [0.018, 4.36], [0.018, top - 0.02], [0.001, top]], colour: (_, y) => (y > 4.31 ? "#c9cac8" : RED), rows: [4.31], segs: 32 });
  for (const y of [2.68, 4.03]) part.band("white", 0.2, y - 0.02, y + 0.02, 0.01, RED, { segs: 32 });
  // its three canted nozzles
  for (const az of [0, 120, 240]) part.pipe("bell", [polar(0.17, 2.66, az), polar(0.24, 2.54, az), polar(0.34, 2.36, az)], 0.04, "#4a4643", 14, 0.095);
}

const GLV = FUTURE_STAGE_LENGTHS["titan-ii-glv"];
const TITAN = (GLV.diameters.glv.value ?? 0) / 2;
const FIRST = GLV.parts["stage-1"].value ?? 0;
const SECOND = GLV.parts["stage-2"].value ?? 0;
const METAL = "#b4b6b5";

/** The bare metal hull with its fine upright ribs. */
function metal(part: Part, y0: number, y1: number): void {
  part.turn("blasted", { profile: [[TITAN, y0], [TITAN, y1]], colour: METAL, segs: 72 });
  part.ribs("blasted", TITAN, y0 + 0.08, TITAN, y1 - 0.08, 72, 0.012, "#a3a5a4", 0.3);
}

/** Titan II's first stage. Its length and width are sourced; the paint, the openings and the engines' size are judged from photographs of the first and third Gemini launches. */
function first(part: Part): void {
  const [foot, white, bare, vents, band] = [1.2, 7.7, 10.8, 18.1, 19.1];
  // two black bands, each with white squares let into it
  const squares = [20, 200];
  const inset = (low: number, high: number) => (az: number, y: number) => (y > low && y < high && squares.some((c) => Math.abs(((az - c + 540) % 360) - 180) < 30) ? WHITE : BLACK);
  part.turn("white", { profile: [[TITAN, foot], [TITAN, white]], colour: inset(foot + 0.9, white - 1.6), segs: 72, cuts: edges(squares, 30), rows: [foot + 0.9, white - 1.6] });
  part.turn("white", { profile: [[TITAN, white], [TITAN, bare]], colour: WHITE, segs: 72 });
  metal(part, bare, vents);
  part.turn("blasted", { profile: [[TITAN, vents], [TITAN, band]], colour: METAL, segs: 72 });
  part.turn("white", { profile: [[TITAN, band], [TITAN, FIRST]], colour: inset(band + 0.15, FIRST - 0.25), segs: 72, cuts: edges(squares, 30), rows: [band + 0.15, FIRST - 0.25] });
  // the openings the second stage's engine blows through as it lights
  for (let i = 0; i < 20; i++) {
    const corner = (az: number, y: number) => polar(TITAN + 0.006, y, i * 18 + az);
    part.flat("soot", [corner(-6, vents + 0.3), corner(6, vents + 0.3), corner(6, band - 0.15), corner(-6, band - 0.15)], "#141416", polar(1, 0, i * 18));
  }
  for (const y of [foot + 0.04, 4.4, white, bare, vents, band, FIRST - 0.04]) part.seam(TITAN, y, "#6d6f70", 0.03);
  part.tunnel("white", TITAN, foot + 0.3, TITAN, vents - 0.1, 285, 0.32, 0.12, WHITE);
  part.tunnel("white", TITAN, foot + 0.3, TITAN, vents - 0.1, 105, 0.2, 0.1, WHITE);
  well(part, TITAN, foot, foot + 0.6);
  crown(part, TITAN, FIRST, "#a9aaa4", 2.4);
  for (const x of [-0.62, 0.62]) {
    part.engine({ at: [x, 0], y: 0, exit: 0.52, length: 2, hoops: 4, colour: "#57534e", face: x > 0 ? 90 : 270 });
    for (const z of [-0.5, 0.5]) part.pipe("engine-metal", [[x * 1.5, foot + 0.5, z * 1.5], [x, 0.95, z * 0.5]], 0.04, "#8e9195", 8);
  }
}

/** Titan II's second stage: bare metal with darker rings and a few small fittings. */
function second(part: Part): void {
  metal(part, 0, 3.1);
  part.turn("blasted", { profile: [[TITAN, 3.1], [TITAN, SECOND]], colour: "#bfc0be", segs: 72 });
  for (const y of [0.05, 0.9, 2.2, 3.1, 3.75, 4.6, SECOND - 0.05]) part.seam(TITAN, y, "#6d6f70", 0.035);
  part.tunnel("white", TITAN, 0.1, TITAN, SECOND - 0.1, 285, 0.32, 0.12, WHITE);
  part.boxes("white", TITAN, 4.1, [10, 40, 130, 220], 0.32, 0.3, 0.04, "#d3d3ce");
  part.boxes("white", TITAN, 2.6, [25, 205], 0.2, 0.2, 0.04, BLACK);
  part.turn("soot", { profile: [[0.001, 0.02], [TITAN, 0.02]], colour: "#2a2a2c", segs: 48 });
  part.engine({ at: [0, 0], y: -0.05, exit: 0.45, length: 1.4, hoops: 3, colour: "#4b4844", pump: false });
  crown(part, TITAN, SECOND, "#a9aaa4", 0.7);
}

const STEEL = "#c3c6c8";
const ATLAS_R = 1.524;

/** Mercury-Atlas's booster section, which drops off in flight: a skirt, ribbed above and smooth below, with a slanted nacelle over each of its two engines. The width over the nacelles is sourced; the shape is judged from photographs of the sixth and ninth flights. */
function atlasSection(part: Part): void {
  const [foot, middle, top] = [0.6, 2.5, 4.3];
  part.turn("satin", { profile: [[ATLAS_R, foot], [ATLAS_R, top]], colour: STEEL, segs: 40, rows: [middle] });
  part.ribs("satin", ATLAS_R, middle + 0.06, ATLAS_R, top - 0.14, 48, 0.035, "#aeb1b3");
  for (const y of [middle, top - 0.06]) part.band("satin", ATLAS_R, y - 0.05, y + 0.05, 0.03, STEEL, { segs: 40 });
  part.turn("bell", { profile: [[0.42, foot + 0.4], [ATLAS_R * 0.98, foot + 0.35], [ATLAS_R * 0.98, foot]], colour: "#4c4b49", segs: 32 });
  part.turn("bell", { profile: [[ATLAS_R * 0.98, top], [ATLAS_R * 0.98, foot + 0.5]], colour: "#6d6e6e", segs: 32 });
  const round = 2.438 - 1.32;
  for (const side of [-1, 1]) {
    const lean = [-side * 0.06, 0] as const;
    const at = [side * (1.32 + 0.06 * foot), 0] as const;
    const rAt = (y: number) => (y < 1.2 ? round : round + ((0.5 - round) * (y - 1.2)) / 3);
    part.turn("satin", { at, lean, profile: [[round, foot], [round, 1.2], [0.5, 4.2], [0.001, top]], colour: STEEL, segs: 28 });
    for (const y of [0.68, 1.6, middle, 3.4]) part.turn("satin", { at, lean, profile: [[rAt(y - 0.03), y - 0.03], [rAt(y) + 0.02, y], [rAt(y + 0.03), y + 0.03]], colour: "#a3a6a8", segs: 28 });
    part.turn("bell", { at, lean, profile: [[0.001, foot + 0.3], [round * 0.97, foot + 0.25], [round * 0.97, foot]], colour: "#4c4b49", segs: 28 });
    part.engine({ at: [side * 1.32, 0], y: 0, exit: 0.58, length: 1.9, segs: 20, hoops: 2, colour: "#6d6359", pump: false });
  }
}

/** The Atlas itself, a balloon of bare steel with the engine that burns all the way, its two small steering engines, the long side pods, and the dark ring the spacecraft sits in. */
function atlasBody(part: Part): void {
  const [joint, cone, ring, top] = [3.95, 16.05, 19.65, 20.81];
  const rTop = 0.889;
  const rAt = (y: number) => (y < cone ? ATLAS_R : ATLAS_R + ((rTop - ATLAS_R) * (y - cone)) / (ring - cone));
  // each plate of the skin catches the light its own way
  part.turn("satin", { profile: [[ATLAS_R, joint], [ATLAS_R, cone], [rTop, ring]], colour: (az, y) => ["#c3c6c8", "#bcbfc1", "#c9cccd", "#bfc2c5"][(Math.floor(y / 0.82) + Math.floor(az / 90) * 2) % 4], segs: 48, step: 0.82, cuts: [0, 90, 180, 270] });
  for (let y = joint + 0.82; y < ring; y += 0.82) part.turn("satin", { profile: [[rAt(y) + 0.006, y - 0.01], [rAt(y) + 0.006, y + 0.01]], colour: "#a0a3a5", segs: 48 });
  part.band("satin", ATLAS_R, joint, joint + 0.12, 0.025, "#a3a6a8", { segs: 48 });
  // the ring stands round the spacecraft's retrorockets and hides them until they part
  part.turn("satin", { profile: [[rTop, ring], [0.95, top + 0.52]], colour: "#26282b", segs: 40 });
  part.ribs("satin", rTop, ring + 0.05, 0.925, top + 0.42, 40, 0.02, "#303338");
  part.band("satin", rTop, ring - 0.05, ring + 0.05, 0.02, "#a3a6a8", { segs: 40 });
  part.turn("bell", { profile: [[0.945, top + 0.52], [0.925, top], [0.001, top - 0.02]], colour: "#3b3d40", segs: 32 });
  part.turn("bell", { profile: [[0.34, 1.7], [0.55, 2.6], [1.3, joint - 0.05], [ATLAS_R, joint]], colour: "#7d7f80", segs: 28 });
  // the two pods of guidance and radio gear, on the engines' sides, each with a pointed nose
  for (const [az, long, wide] of [[90, 4.1, 0.6], [270, 6.6, 0.6]] as const) {
    part.tunnel("satin", ATLAS_R, joint + 0.05, ATLAS_R, joint + long, az, wide, 0.42, "#bfc1bd", 1);
    part.tunnel("satin", ATLAS_R, joint + 0.6 + long, ATLAS_R, cone - 0.2, az + 9, 0.16, 0.08, "#a9acae");
  }
  // the small steering engines, front and back, under their cones
  for (const az of [0, 180]) {
    part.tunnel("satin", ATLAS_R, joint - 0.1, ATLAS_R, joint + 0.95, az, 0.46, 0.34, "#b2b5b7", 0.7);
    part.pipe("bell", [polar(ATLAS_R + 0.22, joint + 0.2, az), polar(ATLAS_R + 0.34, joint - 0.42, az)], 0.07, "#5f5a54", 12, 0.16);
  }
  part.engine({ at: [0, 0], y: 0, exit: 0.6, length: 2.3, segs: 20, hoops: 2, colour: "#6d6359", pump: false });
}

const NONE = "Drawn here from the sourced sizes and judged from photographs. No lettering, flag or name is drawn.";
export const EARLY: readonly Detail[] = [
  { file: "mercury-redstone-booster", title: "Mercury-Redstone booster", changes: NONE, make: redstone },
  { file: "mercury-redstone-tower", title: "Mercury escape tower", changes: NONE, make: tower },
  { file: "titan-ii-glv-first-stage", title: "Titan II GLV first stage", changes: NONE, make: first },
  { file: "titan-ii-glv-second-stage", title: "Titan II GLV second stage", changes: NONE, make: second },
  { file: "atlas-lv-3b-booster-section", title: "Atlas LV-3B booster section", changes: NONE, make: atlasSection },
  { file: "atlas-lv-3b-first-stage", title: "Atlas LV-3B", changes: NONE, make: atlasBody },
];
