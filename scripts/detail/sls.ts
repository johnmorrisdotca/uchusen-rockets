// The Space Launch System in detail: the foam on its core and the cone above it, the feed lines, the boosters' bands and survey marks, Orion's covers and abort tower, judged from NASA's photographs of Artemis I. No flag, no lettering, no emblem.
import { type Part, polar, shade } from "./kit.ts";
import { BLACK, crown, type Detail, GREY, LINE, mottle, patch, WHITE, well } from "./paint.ts";

const R = 4.205;
const SRB_R = 3.71 / 2;
const ORION = 5.03 / 2;
const UPPER_R = 2.55;
const CREW = 3.3;
const COVER = CREW * 0.9;
const TOWER = 98.15 - 64.6 - 3.96 - CREW - 15.4;
const FOAM = "#b75f27";
const YOUNG = "#c47c34";
const CONE = "#c06d2e";
const PALE = "#d5cfb4";

function core(part: Part): void {
  const [foot, skirt, ring, inter, fore, top] = [3.2, 8.8, 44, 51.6, 61.6, 64.6];
  const tone = mottle(3, 0.1, 12, 2.4);
  part.turn("white", { profile: [[R * 0.94, foot], [R, foot + 1.2], [R, skirt]], segs: 64, colour: PALE });
  // the sprayed foam, yellower where it was closed out by hand
  const hand = (y: number) => (y > skirt && y < skirt + 1.1) || (y > inter - 0.5 && y < inter + 0.7) || (y > fore - 0.4 && y < fore + 0.6);
  part.turn("foam", { profile: [[R, skirt], [R, top - 0.35]], segs: 72, step: 1.5, rows: [skirt + 1.1, inter - 0.5, inter + 0.7, fore - 0.4, fore + 0.6], tone, colour: (_, y) => (hand(y) ? YOUNG : FOAM) });
  part.ribs("foam", R, ring + 0.6, R, inter - 0.6, 120, 0.035, shade(FOAM, 0.97));
  part.band("white", R, ring - 0.45, ring + 0.45, 0.03, PALE, { segs: 72 });
  part.band("white", R, top - 0.4, top, 0.05, WHITE, { segs: 72 });
  part.band("foam", R, skirt - 0.05, skirt + 0.3, 0.05, YOUNG, { segs: 72 });
  for (const y of [15, 22, 29, 36, 56]) part.turn("foam", { profile: [[R + 0.004, y], [R + 0.012, y + 0.09], [R + 0.004, y + 0.18]], segs: 72, colour: shade(FOAM, 1.12) });
  for (const y of [5.4, 7.2]) part.seam(R, y, shade(PALE, 0.85), 0.05, { segs: 64 });
  // the two oxygen lines outside the hydrogen tank, on their brackets, and the cable tunnel beside one
  for (const az of [0, 180]) {
    const r = R + 0.42;
    part.pipe("foam", [polar(r, 7.4, az), polar(r, 46.2, az)], 0.27, YOUNG, 14);
    part.egg("white", polar(R + 0.3, 46.6, az), [0.42, 1.15, 0.42], PALE, 14, 8);
    part.egg("white", polar(R + 0.28, 7.1, az), [0.5, 1.2, 0.42], PALE, 14, 8);
    for (let y = 10; y < 44; y += 3.55) {
      part.turn("foam", { at: [polar(r, 0, az)[0], polar(r, 0, az)[2]], profile: [[0.27, y - 0.16], [0.33, y - 0.12], [0.33, y + 0.12], [0.27, y + 0.16]], segs: 14, colour: shade(YOUNG, 1.1) });
      part.boxes("foam", R, y, [az], 1.05, 0.34, 0.2, shade(YOUNG, 1.05));
    }
  }
  part.tunnel("foam", R, 7, R, 62.8, 166, 0.95, 0.24, YOUNG, 1.2);
  for (const az of [17, 19.5]) part.pipe("steel", [polar(R + 0.16, 6.6, az), polar(R + 0.16, 43.4, az)], 0.035, "#c9ccd0", 6);
  for (let y = 8; y < 43; y += 3.55) part.boxes("foam", R, y, [18.2], 0.5, 0.3, 0.12, YOUNG);
  // where the boosters are held, front and back
  for (const az of [90, 270]) {
    part.boxes("white", R, 47.6, [az], 1.5, 2.6, 0.5, PALE);
    for (const side of [-24, 24]) part.boxes("white", R, 8.2, [az + side], 0.6, 0.9, 0.3, PALE);
  }
  // the small square targets the cameras follow
  for (const az of [10, 190]) for (const [dx, dy] of [[0, 0], [1, 1]] as const) for (const y of [23.5, 60]) patch(part, R, y + dy * 0.45, y + dy * 0.45 + 0.45, az + dx * 6.1, 0.45, BLACK);
  crown(part, R, top, YOUNG);
  part.turn("soot", { profile: [[0.001, foot + 0.25], [R * 0.8, foot + 0.1], [R * 0.94, foot]], colour: "#8a8578", segs: 48 });
  for (const az of [45, 135, 225, 315]) {
    const [x, , z] = polar(1.9, 0, az);
    part.turn("soot", { at: [x, z], profile: [[1, 2.35], [1.22, 3.3]], colour: "#b9b4a2", segs: 24 });
    part.engine({ at: [x, z], y: 0, exit: 1.152, length: 4.267, hoops: 5, collar: 0.86, colour: "#8d8a86", inside: "#3a3330", face: az });
  }
}

function booster(part: Part): void {
  const [aft, shoulder, top] = [3.3, 47.6, 53.95];
  const r = SRB_R;
  part.turn("white", { profile: [[r * 1.4, 1], [r * 1.4, 1.25], [r * 1.02, aft], [r, aft + 0.05], [r, shoulder], [r * 0.93, shoulder + 1.4], [r * 0.36, top - 0.75], [r * 0.2, top - 0.2], [0.001, top]], segs: 48, colour: WHITE, tone: mottle(9, 0.025, 30, 4) });
  part.band("white", r * 1.36, 1.25, 1.4, 0.08, shade(WHITE, 0.94), { segs: 48 });
  for (let i = 0; i < 24; i++) part.beam("white", polar(r * 1.38, 1.4, i * 15), polar(r * 1.04, aft - 0.1, i * 15), 0.06, 0.09, polar(1, 0, i * 15 + 90), shade(WHITE, 0.92));
  // the steel cases' joints and the black bands
  for (const y of [aft + 0.1, 5.6, 8.8, 16.2, 24.5, 32.75, 41, 45.1]) part.turn("white", { profile: [[r, y - 0.09], [r + 0.03, y - 0.07], [r + 0.03, y + 0.07], [r, y + 0.09]], segs: 48, colour: BLACK });
  for (const y of [12.5, 20.4, 28.6, 36.9]) part.seam(r, y, LINE, 0.05, { segs: 48 });
  part.turn("white", { profile: [[r + 0.012, shoulder + 0.05], [r * 0.985 + 0.012, shoulder + 0.45]], segs: 48, colour: BLACK });
  // the survey marks that the cameras follow in flight
  for (const az of [0, 180]) {
    for (const y of [14, 30.6, 43.1]) for (let i = 0; i < 8; i++) patch(part, r, y + (i % 2) * 0.3, y + (i % 2) * 0.3 + 0.3, az - 32 + i * 9.27, 0.3, BLACK);
    for (const [from, to] of [[17, 23.6], [25.4, 31], [33.6, 40]] as const) for (let i = 0; i < 4; i++) patch(part, r, from + ((to - from) * i) / 4, from + ((to - from) * (i + 0.8)) / 4, az + 18 + (i % 2 ? 8 : 0), 0.26, BLACK);
  }
  part.tunnel("white", r, aft + 0.4, r, shoulder - 0.4, 60, 0.32, 0.14, shade(WHITE, 0.95));
  part.tunnel("white", r, aft + 0.4, r, shoulder - 0.4, 240, 0.32, 0.14, shade(WHITE, 0.95));
  // the small motors that push the empty case away, at the tip and the skirt
  for (const az of [-12, 12, 168, 192]) for (const y of [51.1, 51.45]) part.boxes("soot", r * 0.72, y, [az], 0.17, 0.2, 0.05, "#3a3b3e");
  for (const az of [30, 75, 285, 330]) part.pipe("white", [polar(r * 1.12, 2.1, az), polar(r * 1.12, 3.2, az)], 0.13, WHITE, 8);
  part.turn("soot", { profile: [[r * 1.0, 2.6], [r * 1.37, 1]], colour: "#55534e", segs: 40 });
  part.turn("soot", { profile: [[0.001, 2.6], [r, 2.6]], colour: "#3a3937", segs: 32 });
  part.engine({ at: [0, 0], y: 0, exit: r * 1.02, length: 3.6, neck: 0.95, hoops: 1, colour: "#3b3a3a", inside: "#4a4541", pump: false });
}

function upperStage(part: Part): void {
  const [cone, mid, top] = [8.2, 12.4, 15.4];
  const rAt = (y: number) => R + ((UPPER_R - R) * y) / cone;
  part.turn("foam", { profile: [[R, 0.3], [rAt(0.6), 0.6], [UPPER_R, cone]], segs: 72, step: 1, tone: mottle(5, 0.08, 15, 1.6), colour: CONE });
  part.band("white", R - 0.03, 0, 0.32, 0.05, WHITE, { segs: 72 });
  // the panels' joints show through the foam
  for (let i = 0; i < 16; i++) part.beam("foam", polar(rAt(0.6) + 0.01, 0.6, i * 22.5), polar(UPPER_R + 0.01, cone - 0.1, i * 22.5), 0.16, 0.05, polar(1, 0, i * 22.5 + 90), shade(CONE, 1.13));
  for (const y of [2.8, 5.6]) part.turn("foam", { profile: [[rAt(y), y], [rAt(y) + 0.02, y + 0.1], [rAt(y + 0.2), y + 0.2]], segs: 72, colour: shade(CONE, 1.1) });
  part.turn("white", { profile: [[UPPER_R, cone], [UPPER_R, mid], [ORION, mid + 0.4], [ORION, top]], segs: 60, colour: WHITE });
  for (const y of [cone + 0.12, mid - 0.1, top - 0.08]) part.band("white", y > mid ? ORION : UPPER_R, y - 0.08, y + 0.08, 0.05, shade(WHITE, 0.94), { segs: 60 });
  part.ribs("white", UPPER_R, cone + 1.4, UPPER_R, cone + 2.3, 90, 0.03, shade(WHITE, 0.96));
  for (const y of [cone + 1.3, cone + 2.4, mid + 1.5]) part.seam(UPPER_R - 0.01, y, LINE, 0.04, { segs: 60 });
  part.tunnel("white", UPPER_R, cone + 0.3, UPPER_R, mid - 0.3, 35, 0.5, 0.16, shade(WHITE, 0.95));
  part.boxes("white", UPPER_R, 10.8, [80, 160, 250, 320], 0.5, 0.5, 0.08, shade(WHITE, 0.9));
  well(part, R, 0, cone, UPPER_R);
}

function service(part: Part): void {
  part.turn("white", { profile: [[ORION, 0], [ORION, 3.96]], segs: 60, colour: WHITE });
  for (const az of [30, 150, 270]) part.beam("white", polar(ORION + 0.01, 0.1, az), polar(ORION + 0.01, 3.86, az), 0.14, 0.06, polar(1, 0, az + 90), shade(WHITE, 0.86));
  for (const y of [0.1, 3.86]) part.band("white", ORION, y - 0.1, y + 0.1, 0.04, shade(WHITE, 0.92), { segs: 60 });
  for (const y of [1.3, 2.6]) part.seam(ORION, y, shade(WHITE, 0.88), 0.03, { segs: 60 });
  for (const az of [60, 180, 300]) part.boxes("white", ORION, 2.9, [az], 0.55, 0.35, 0.07, shade(WHITE, 0.9));
  part.turn("soot", { profile: [[0.001, 0.05], [ORION * 0.99, 0]], colour: "#4a4b4e", segs: 40 });
  part.turn("soot", { profile: [[ORION, 3.96], [0.001, 3.97]], colour: "#55565a", segs: 40 });
}

function crew(part: Part): void {
  const wall = (y: number) => ORION * (0.98 + ((0.42 - 0.98) * (y - 0.45)) / (CREW * 0.92 - 0.45));
  const cuts = Array.from({ length: 24 }, (_, i) => i * 15);
  part.turn("steel", { profile: [[ORION, 0.25], [ORION * 0.98, 0.45], [ORION * 0.42, CREW * 0.92], [0.5, CREW], [0.001, CREW]], segs: 48, cuts, step: 0.32, colour: (az, y) => shade("#b9bcc1", 0.9 + 0.14 * ((Math.floor(az / 15) + Math.floor((y - 0.45) / 0.3)) % 2)) });
  part.turn("soot", { profile: [[0.001, 0], [ORION * 0.5, 0.025], [ORION * 0.86, 0.1], [ORION, 0.25]], colour: "#6b5d4d", segs: 48 });
  for (const [az, y] of [[-24, 1.75], [-9, 1.9], [9, 1.9], [24, 1.75]] as const) {
    part.beam("steel", polar(wall(y - 0.22) + 0.01, y - 0.22, az), polar(wall(y + 0.22) + 0.01, y + 0.22, az), 0.42, 0.03, polar(1, 0, az + 90), "#7b7e83");
    part.beam("soot", polar(wall(y - 0.17) + 0.03, y - 0.17, az), polar(wall(y + 0.17) + 0.03, y + 0.17, az), 0.32, 0.02, polar(1, 0, az + 90), "#14171c");
  }
}

function tower(part: Part): void {
  const top = COVER + TOWER;
  const curve: [number, number][] = [[ORION * 1.02, 0.25], [2.5, 0.95], [2.26, 1.8], [1.85, 2.65], [1.35, 3.55], [0.94, 4.5], [0.7, 5.5], [0.56, 6.6]];
  part.turn("white", { profile: curve, segs: 60, step: 0.5, colour: WHITE });
  for (const i of [1, 3, 5]) part.seam(curve[i][0], curve[i][1], shade(WHITE, 0.84), 0.035, { segs: 60 });
  for (const az of [45, 135, 225, 315]) for (let i = 0; i < 6; i++) part.beam("white", polar(curve[i][0] + 0.006, curve[i][1], az), polar(curve[i + 1][0] + 0.006, curve[i + 1][1], az), 0.05, 0.03, polar(1, 0, az + 90), shade(WHITE, 0.84));
  part.boxes("soot", 2.28, 1.72, [0], 0.45, 0.5, 0.05, "#1b1e23");
  const r = 0.46;
  part.turn("white", { profile: [[0.56, 6.6], [r + 0.04, 6.9], [r + 0.04, 8.5], [r, 8.55], [r, top - 2.3], [0.36, top - 1.5], [0.22, top - 0.6], [0.13, top - 0.25], [0.001, top]], segs: 36, rows: [top - 0.5], colour: (_, y) => (y > top - 0.5 ? GREY : WHITE) });
  for (const y of [6.95, 8.5, 10.4, top - 2.3]) part.band("white", y > 8.5 ? r : r + 0.04, y - 0.04, y + 0.04, 0.025, shade(WHITE, 0.86), { segs: 36 });
  // the abort motor's four nozzles, turned out and down, and the steering motor's small ones near the tip
  for (const az of [45, 135, 225, 315]) {
    part.pipe("white", [polar(r * 0.9, 8.2, az), polar(0.78, 7.75, az)], 0.2, WHITE, 12);
    part.pipe("bell", [polar(0.76, 7.78, az), polar(1.02, 7.36, az)], 0.16, "#5a5a5d", 14, 0.27);
    part.tunnel("white", r, 8.7, r, top - 2.5, az + 45, 0.16, 0.08, shade(WHITE, 0.93));
  }
  for (let i = 0; i < 8; i++) part.boxes("soot", 0.4, top - 1.75, [i * 45], 0.12, 0.16, 0.05, "#3c3d41");
}

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from NASA's photographs, and no flag, lettering or emblem is drawn.";
export const SLS: readonly Detail[] = [
  { file: "sls-first-stage", title: "Core stage, Space Launch System", changes, make: core },
  { file: "sls-srb", title: "Five-segment booster", changes, make: booster },
  { file: "sls-upper-stage", title: "Upper stage and its adapters, Space Launch System", changes, make: upperStage },
  { file: "sls-service-module", title: "Orion's service module under its covers", changes, make: service },
  { file: "sls-capsule", title: "Orion's crew module", changes, make: crew },
  { file: "sls-escape-tower", title: "Orion's abort tower and its cover", changes, make: tower },
];
