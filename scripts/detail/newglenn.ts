// New Glenn in detail: the bronze blankets on its aft section, the strakes, the forward fins and the seven engines, judged from NASA's photographs of its second flight. No lettering, no feather.
import { NEW_GLENN_FOOT, NEW_GLENN_LIFT } from "../../src/model/newglenn.ts";
import { along, chance, type Part, polar, shade, type V3 } from "./kit.ts";
import { crown, type Detail, fairing, GREY, LINE, mottle, patch, WHITE, well } from "./paint.ts";

const R = 3.5;
const [FIRST, SECOND] = [57.5, 23.4];
const FAIRING = 98 - FIRST - SECOND;
const BRONZE = "#5b4a30";
const NIGHT = "#211d17";
const AFT = 4.3;

function firstStage(part: Part): void {
  const [foot, hip, aft, fore] = [0.3, 4.5, 10, FIRST - 8.8];
  const at = (y: number) => (y < hip ? AFT : AFT + ((R - AFT) * (y - hip)) / (aft - hip));
  // the aft section wears blankets, each a little different in shade
  const cuts = Array.from({ length: 24 }, (_, i) => i * 15);
  const blanket = (az: number, y: number) => shade(BRONZE, 0.82 + 0.36 * chance(Math.floor(az / 15), Math.floor(y / 1.25), 4));
  part.turn("white", { profile: [[AFT, foot], [AFT, hip], [R, aft]], segs: 72, cuts, rows: Array.from({ length: 7 }, (_, i) => (i + 1) * 1.25), colour: blanket });
  for (let i = 0; i < 6; i++) for (const side of [-13, 13]) part.beam("white", polar(AFT + 0.015, foot + 0.15, i * 60 + 30 + side), polar(AFT + 0.015, hip, i * 60 + 30 + side), 0.09, 0.05, polar(1, 0, i * 60 + 120 + side), "#b3a78c");
  for (let i = 0; i < 6; i++) for (const side of [-13, 13]) part.beam("white", polar(AFT + 0.015, hip, i * 60 + 30 + side), polar(at(7) + 0.015, 7, i * 60 + 30 + side), 0.09, 0.05, polar(1, 0, i * 60 + 120 + side), "#b3a78c");
  for (let i = 0; i < 6; i++) part.turn("white", { profile: [[at(6.92) + 0.03, 6.92], [at(7) + 0.03, 7]], arc: [i * 60 + 17, i * 60 + 43], segs: 6, colour: "#b3a78c" });
  for (let i = 0; i < 48; i++) if (i % 8 < 4) part.boxes("soot", at(8.4) + 0.02, 8.4, [i * 7.5], 0.22, 0.22, 0.04, NIGHT);
  part.turn("white", { profile: [[R, aft], [R, fore]], segs: 72, step: 5, colour: WHITE, tone: mottle(41, 0.018, 30, 5) });
  for (const y of [aft, 17.4, 24.8, 32.2, 39.6]) part.seam(R, y, LINE, 0.05, { segs: 72 });
  part.tunnel("white", R, aft - 0.2, R, fore + 0.4, 20, 0.85, 0.34, BRONZE);
  for (let y = aft + 1; y < fore; y += 1.9) part.boxes("white", R, y, [20], 0.92, 0.1, 0.38, shade(BRONZE, 1.4));
  part.tunnel("white", R, aft - 0.2, R, fore + 0.4, 200, 0.5, 0.2, BRONZE);
  // the forward section and its four fins
  part.turn("white", { profile: [[R, fore], [R, FIRST]], segs: 72, step: 2, colour: NIGHT, tone: mottle(42, 0.2, 20, 2) });
  for (const y of [fore + 0.1, FIRST - 0.15]) part.band("white", R, y - 0.1, y + 0.1, 0.05, "#2a2825", { segs: 72 });
  for (const az of [45, 135, 225, 315]) {
    const y = fore + 3.1;
    part.fin("white", az, [[R - 0.05, y - 1.7], [R + 0.8, y - 1.35], [R + 1.55, y - 0.4], [R + 1.55, y + 0.75], [R + 0.8, y + 1.6], [R - 0.05, y + 1.9]], 0.62, "#25231f", 0.3);
    part.egg("white", polar(R + 0.02, y, az), [0.5, 0.95, 0.5], "#2d2a26", 14, 8);
  }
  // the two long strakes, which give it lift on the way down
  for (const az of [90, 270]) {
    part.fin("white", az, [[R - 0.1, 6.2], [R + 1.25, 7.2], [R + 1.75, 9.4], [R + 1.75, 17.4], [R + 1.35, 20], [R - 0.1, 24.6]], 0.75, shade(BRONZE, 1.1), 0.35);
    part.fin("white", az, [[R + 1.66, 9.4], [R + 1.8, 9.4], [R + 1.8, 17.4], [R + 1.66, 17.4]], 0.36, "#a89a7c", 0.9);
  }
  crown(part, R, FIRST - 1.8, "#a9aaa4", 1.2);
  part.turn("soot", { profile: [[R * 0.985, FIRST], [R * 0.985, FIRST - 1.9]], colour: "#3b3a38", segs: 48 });
  part.turn("white", { profile: [[AFT * 0.94, foot], [AFT, foot]], colour: "#a2a19b", segs: 60 });
  well(part, AFT * 0.955, foot, 2.6);
  const bell = { y: 0, exit: 0.95, length: 3.6, hoops: 4, colour: "#77736d", inside: "#3a3432" };
  part.engine({ at: [0, 0], ...bell });
  for (let i = 0; i < 6; i++) {
    const [x, , z] = polar(2.3, 0, 30 + i * 60);
    part.engine({ at: [x, z], ...bell, face: 30 + i * 60 });
  }
}

/** The first stage standing on its six legs, as pictures of its second flight's landing show them: each a wide lower beam and a strut that meet at the foot, folded out of a bay in the aft section. */
function landed(part: Part): void {
  firstStage(part);
  part.lift(NEW_GLENN_LIFT);
  const LEG = "#c3c2bb";
  for (let i = 0; i < 6; i++) {
    const az = i * 60 + 30;
    const side = polar(1, 0, az + 90);
    const [low, high] = [NEW_GLENN_LIFT + 0.7, NEW_GLENN_LIFT + 4.9];
    const across = (at: V3, by: number): V3 => [at[0] + side[0] * by, at[1], at[2] + side[2] * by];
    part.beam("soot", polar(AFT - 0.06, low - 0.3, az), polar(AFT - 0.06, high + 0.3, az), 1.75, 0.2, side, "#191816");
    const foot = polar(NEW_GLENN_FOOT, 0.35, az);
    // the lower beam: two rails, a plate between them, and cross members
    for (const by of [-0.55, 0.55]) part.beam("white", across(polar(AFT, low, az), by), across(foot, by * 0.45), 0.26, 0.4, side, LEG);
    part.beam("white", polar(AFT + 0.2, low - 0.05, az), foot, 1, 0.12, side, shade(LEG, 0.8), 0.5);
    for (let k = 1; k < 5; k++) {
      const at = along(polar(AFT, low, az), [foot[0] - polar(AFT, low, az)[0], foot[1] - low, foot[2] - polar(AFT, low, az)[2]], k / 5);
      part.beam("white", across(at, -0.55 * (1 - k * 0.11)), across(at, 0.55 * (1 - k * 0.11)), 0.16, 0.44, [0, 1, 0], LEG);
    }
    // the strut: two arms from the hull that join and run on as one to the foot
    const top = polar(AFT, high, az);
    const joint = along(top, [foot[0] - top[0], foot[1] - top[1], foot[2] - top[2]], 0.5);
    for (const by of [-0.7, 0.7]) part.beam("white", across(top, by), joint, 0.24, 0.26, side, LEG);
    part.pipe("white", [joint, along(foot, [0, 1, 0], 0.15)], 0.17, "#d8d8d4", 10);
    part.beam("white", across(along(top, [0, -0.9, 0], 1), -0.45), across(along(top, [0, -0.9, 0], 1), 0.45), 0.16, 0.3, [0, 1, 0], LEG);
    // the foot
    part.beam("white", polar(NEW_GLENN_FOOT - 0.55, 0.14, az), polar(NEW_GLENN_FOOT + 0.45, 0.14, az), 1.05, 0.28, side, shade(LEG, 0.7));
  }
}

function secondStage(part: Part): void {
  part.turn("white", { profile: [[R, 0], [R, SECOND]], segs: 72, step: 4, colour: WHITE, tone: mottle(43, 0.018, 30, 5) });
  for (const y of [0.12, SECOND - 0.12]) part.band("white", R, y - 0.1, y + 0.1, 0.04, shade(WHITE, 0.92), { segs: 72 });
  for (const y of [2.4, SECOND * 0.4, SECOND * 0.7, SECOND - 2]) part.seam(R, y, LINE, 0.045, { segs: 72 });
  part.tunnel("white", R, 1.4, R, SECOND - 0.8, 20, 0.6, 0.22, shade(WHITE, 0.95));
  for (let i = 0; i < 6; i++) part.boxes("white", R, SECOND - 1.1, [i * 60 + 45], 0.55, 0.4, 0.06, shade(WHITE, 0.88));
  for (const az of [70, 160, 250, 340]) patch(part, R, 1.2, 1.5, az, 0.3, "#3a3a3c");
  crown(part, R, SECOND, "#a9aaa4", 1.2);
  well(part, R, 0, 1.6);
  for (const x of [-1.5, 1.5]) part.engine({ at: [x, 0], y: -0.05, exit: 0.9, length: 2.6, hoops: 3, colour: "#4c4a49", inside: "#2d2a29", face: x > 0 ? 90 : 270 });
}

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from photographs, and no lettering or emblem is drawn.";
export const NEW_GLENN: readonly Detail[] = [
  { file: "new-glenn-first-stage", title: "First stage, New Glenn", changes, make: firstStage },
  { file: "new-glenn-landed", title: "First stage, New Glenn, landed", changes, make: landed },
  { file: "new-glenn-second-stage", title: "Second stage, New Glenn", changes, make: secondStage },
  {
    file: "new-glenn-fairing",
    title: "Fairing, New Glenn",
    changes,
    make: (part) => {
      fairing(part, { r: R, height: FAIRING, straight: FAIRING * 0.5, blunt: 1.12, seams: [0, 180], vents: 24 });
      part.boxes("white", R, 3.6, [60, 150, 240, 330], 0.9, 1.1, 0.05, shade(WHITE, 0.92));
      part.band("white", R, 0.5, 0.62, 0.03, GREY, { segs: 64 });
    },
  },
];
