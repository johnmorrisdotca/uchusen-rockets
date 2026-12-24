// Saturn V in detail: the ribbed skirts, the fairings and fins at its foot, its engines and its paint, judged from NASA's photographs of Apollo 10 and Apollo 11 on the way to the pad and at launch. No flag, no lettering.
import { type Part, polar, shade } from "./kit.ts";
import { BLACK, columns, CREAM, crown, type Detail, edges, GREY, LINE, WHITE, well } from "./paint.ts";

const R1 = 5.03;
const R3 = 3.3;
const RC = 1.955;
const NEST = 7.49 - 4.52;
const HS = 4.52;
const HC = 3.48;
const COVER = HC * 0.92;
const TOWER = 110.64 - (42.06 + 24.87 + 17.86 + 9.45 + HS + HC);
const FACES = [0, 90, 180, 270];
const CORNERS = [45, 135, 225, 315];
const HALF = 22.5;
const TANK = "#d8d8d3";

function firstStage(part: Part): void {
  const foot = 5;
  const [thrust, fuel, inter, lox, top] = [12.2, 18.2, 26.1, 38.5, 42.06];
  const painted = columns(BLACK, CREAM, FACES, HALF);
  const cuts = edges(FACES, HALF);
  part.turn("white", { profile: [[R1, foot], [R1, top]], segs: 80, cuts, rows: [thrust, fuel, inter, lox], step: 4, colour: (az, y) => (y < fuel || y > lox ? (painted as (az: number) => string)(az) : y < inter ? CREAM : TANK) });
  part.ribs("white", R1, foot + 0.35, R1, thrust - 0.1, 112, 0.07, painted);
  part.ribs("white", R1, fuel + 0.15, R1, inter - 0.15, 112, 0.09, CREAM);
  part.ribs("white", R1, lox + 0.15, R1, top - 0.3, 112, 0.07, painted);
  for (const y of [foot + 0.18, thrust, top - 0.16]) part.band("white", R1, y - 0.13, y + 0.13, 0.1, painted, { segs: 80, cuts });
  for (const y of [fuel, inter, lox]) part.seam(R1, y, LINE, 0.08, { segs: 80 });
  for (const y of [30.2, 34.4]) part.seam(R1, y, shade(TANK, 0.9), 0.04, { segs: 80 });
  // the two pressure tunnels up the tanks
  for (const az of [28, 208]) part.tunnel("white", R1, thrust - 0.4, R1, lox + 1.2, az, 0.55, 0.22, shade(CREAM, 0.96));
  part.boxes("white", R1, inter - 1.6, [45, 135, 225, 315], 0.9, 1.3, 0.14, shade(CREAM, 0.9));
  crown(part, R1, top);
  // the heat shield, and a cone over each outer engine with its fin
  part.turn("soot", { profile: [[0.001, foot + 0.1], [R1, foot]], colour: "#77736a", segs: 48 });
  part.engine({ at: [0, 0], y: 0, exit: 1.86, length: 5.64, hoops: 4, collar: 0.52, colour: "#46443f", pump: false });
  for (const az of CORNERS) {
    const [x, , z] = polar(4.62, 0, az);
    part.engine({ at: [x, z], y: 0, exit: 1.86, length: 5.64, hoops: 4, collar: 0.52, colour: "#46443f", face: az + 180 });
    const cone: [number, number][] = [[2.32, 2.3], [2.3, 3.4], [1.62, 6.3], [0.5, 10.4], [0.02, 10.9]];
    part.turn("white", { at: [x, z], profile: cone, segs: 28, arc: [az - 100, az + 100], rows: [3.1], colour: (_, y) => (y < 3.1 ? GREY : CREAM) });
    part.turn("soot", { at: [x, z], profile: [[1.6, 6.2], [2.26, 3.4], [2.28, 2.3]], segs: 28, arc: [az - 100, az + 100], colour: "#55534e" });
    for (const y of [3.4, 5, 7]) part.turn("white", { at: [x, z], profile: [[(y < 6.3 ? 2.3 - ((y - 3.4) / 2.9) * 0.68 : 1.42) + 0.02, y], [(y < 6.3 ? 2.3 - ((y - 3.4) / 2.9) * 0.68 : 1.42) + 0.01, y + 0.06]], segs: 28, arc: [az - 90, az + 90], colour: LINE });
    part.fin("white", az, [[5.6, 7.3], [6.4, 6.6], [9.23, 3.9], [9.23, 2.5], [6.4, 2.5], [5.6, 2.9]], 0.42, WHITE, 0.35);
  }
}

function secondStage(part: Part): void {
  const [skirt, aft, fore, top] = [5.5, 7.7, 21.4, 24.87];
  const gap = [45, 225];
  const painted = columns(BLACK, CREAM, FACES, HALF);
  const ring = columns(CREAM, BLACK, gap, 9);
  const cuts = [...edges(FACES, HALF), ...edges(gap, 9)];
  part.turn("white", { profile: [[R1, 0], [R1, top]], segs: 80, cuts, rows: [skirt, aft, fore], step: 4, colour: (az, y) => ((y < skirt ? painted : y < aft ? ring : () => (y < fore ? TANK : CREAM)) as (az: number) => string)(az) });
  part.ribs("white", R1, 0.35, R1, skirt - 0.15, 108, 0.07, painted);
  part.ribs("white", R1, skirt + 0.15, R1, aft - 0.1, 108, 0.06, ring);
  part.ribs("white", R1, fore + 0.12, R1, top - 0.25, 108, 0.06, CREAM);
  for (const y of [0.15, top - 0.12]) part.band("white", R1, y - 0.12, y + 0.12, 0.09, y < 1 ? painted : CREAM, { segs: 80, cuts });
  part.band("white", R1, skirt - 0.09, skirt + 0.09, 0.09, shade(CREAM, 0.95), { segs: 80 });
  for (const y of [aft, 11.2, 14.7, 18.2, fore]) part.seam(R1, y, shade(TANK, 0.86), 0.05, { segs: 80 });
  crown(part, R1, top);
  // the five fuel lines come out under covers, and the cable tunnel runs the length of the tank
  for (const az of [15, 87, 159, 231, 303]) part.tunnel("white", R1, skirt + 0.3, R1, 10.4, az, 0.95, 0.5, TANK, 1.6);
  part.tunnel("white", R1, aft, R1, top - 0.6, 66, 0.6, 0.24, shade(TANK, 0.96));
  // the small motors that settle the fuel
  for (const az of CORNERS) part.tunnel("white", R1, 1, R1, 4.4, az, 0.42, 0.36, WHITE, 0.6);
  well(part, R1, 0, skirt);
  part.engine({ at: [0, 0], y: 2.1, exit: 1.036, length: 3.383, hoops: 2, colour: "#5b5c60", inside: "#2e2d2e", pump: false });
  for (const az of CORNERS) {
    const [x, , z] = polar(R1 * 0.64, 0, az);
    part.engine({ at: [x, z], y: 2.1, exit: 1.036, length: 3.383, hoops: 2, colour: "#5b5c60", inside: "#2e2d2e", face: az + 90 });
  }
}

function thirdStage(part: Part): void {
  const [flare, aft, fore, ring, white, top] = [5.8, 7.9, 14.4, 15.9, 17.45, 17.86];
  const sides = [0, 180];
  const rAt = (y: number) => R1 + ((R3 - R1) * y) / flare;
  const panel = (az: number, y: number) => ((az % 180 < 48 || az % 180 > 132) && y > 0.7 && y < 3.4 ? BLACK : CREAM);
  part.turn("white", { profile: [[R1, 0], [R3, flare]], segs: 72, cuts: edges(sides, 48), rows: [0.7, 3.4], colour: panel });
  part.ribs("white", rAt(0.3), 0.3, rAt(0.65), 0.65, 96, 0.05, CREAM);
  part.ribs("white", rAt(0.75), 0.75, rAt(3.35), 3.35, 96, 0.05, (az) => panel(az, 2));
  part.ribs("white", rAt(3.45), 3.45, rAt(flare - 0.15), flare - 0.15, 96, 0.05, CREAM);
  part.turn("white", { profile: [[R3, flare], [R3, top]], segs: 64, rows: [aft, fore, ring, white], step: 3, colour: (_, y) => (y > ring && y < white ? BLACK : y > aft && y < fore ? WHITE : CREAM) });
  part.ribs("white", R3, flare + 0.15, R3, aft - 0.1, 72, 0.05, CREAM);
  part.ribs("white", R3, fore + 0.1, R3, ring - 0.05, 72, 0.05, CREAM);
  part.ribs("white", R3, ring + 0.05, R3, white - 0.05, 72, 0.05, BLACK);
  part.band("white", R1, 0, 0.22, 0.05, CREAM, { segs: 72 });
  part.band("white", R3, flare - 0.1, flare + 0.1, 0.07, CREAM, { segs: 64 });
  part.band("white", R3, top - 0.12, top, 0.04, CREAM, { segs: 64 });
  for (const y of [aft, 11.1, fore]) part.seam(R3, y, shade(WHITE, 0.86), 0.045, { segs: 64 });
  part.tunnel("white", R3, aft - 0.6, R3, fore + 0.9, 22, 0.45, 0.2, shade(WHITE, 0.96));
  part.tunnel("white", R3, flare + 0.2, R3, 9.6, 200, 0.8, 0.42, WHITE, 0.9);
  crown(part, R3, top);
  // the two attitude motors' pods, and the settling and braking motors on the flare
  for (const az of [90, 270]) {
    part.tunnel("white", R3, 6, R3, 8.7, az, 1.05, 0.62, WHITE, 0.8);
    for (const [dy, turn] of [[-0.55, 0], [0, -22], [0, 22]] as const) part.pipe("bell", [polar(R3 + 0.5, 6.9 + dy, az + turn * 0.4), polar(R3 + 0.6, 6.9 + dy * 1.3, az + turn * 0.62)], 0.06, "#54555a", 8, 0.11);
  }
  for (const az of [45, 135, 225, 315]) part.tunnel("white", rAt(2.2), 2.2, rAt(4.6), 4.6, az + 12, 0.36, 0.32, WHITE, 0.5);
  well(part, R1, 0, flare, R3);
  part.engine({ at: [0, 0], y: flare - 3.383 + 0.4, exit: 1.036, length: 3.383, hoops: 2, colour: "#5b5c60", inside: "#2e2d2e" });
}

function adapter(part: Part): void {
  const iu = 36 * 0.0254;
  const split = iu + 7 * 0.3048;
  const top = 9.45;
  const rAt = (y: number) => R3 + ((RC - R3) * (y - iu)) / (top - iu);
  const gaps = [40, 130, 250];
  part.turn("white", { profile: [[R3, 0], [R3, iu]], segs: 64, cuts: edges(gaps, 9), rows: [0.1, iu - 0.1], colour: (az, y) => (y < 0.1 || y > iu - 0.1 ? CREAM : (columns(WHITE, BLACK, gaps, 9) as (az: number) => string)(az)) });
  part.boxes("white", R3, iu / 2, [20, 75, 160, 215, 300], 0.4, 0.45, 0.09, shade(WHITE, 0.92));
  part.turn("white", { profile: [[R3, iu], [RC, top]], segs: 64, step: 3, colour: WHITE });
  for (const y of [split, split + 3.2]) part.seam(rAt(y), y, shade(WHITE, 0.8), 0.06, { segs: 64 });
  part.band("white", R3, iu - 0.05, iu + 0.05, 0.04, CREAM, { segs: 64 });
  part.band("white", RC, top - 0.12, top, 0.05, CREAM, { segs: 48 });
  for (const az of CORNERS) part.beam("white", polar(rAt(iu + 0.1) + 0.01, iu + 0.1, az), polar(RC + 0.01, top - 0.15, az), 0.09, 0.05, polar(1, 0, az + 90), shade(WHITE, 0.82));
  for (const az of CORNERS) part.boxes("white", rAt(split), split, [az - 4, az + 4], 0.16, 0.5, 0.09, GREY);
  part.turn("soot", { profile: [[0.001, 0.06], [R3 * 0.98, 0.05]], colour: "#2c2d30", segs: 32 });
}

function serviceModule(part: Part): void {
  const [y0, y1] = [NEST, NEST + HS];
  const silver = "#c4c8cc";
  const cooling = [20, 200];
  part.turn("steel", { profile: [[RC, y0], [RC, y1]], segs: 56, cuts: edges(cooling, 58), rows: [y0 + 0.35, y0 + 1.75, y0 + 3.55, y0 + 4.15], colour: (_, y) => (y < y0 + 0.35 ? "#8a8e93" : silver) });
  // the radiators: two broad ones low down, eight small ones round the top
  for (const az of cooling) {
    part.turn("white", { profile: [[RC + 0.012, y0 + 0.4], [RC + 0.012, y0 + 1.7]], segs: 20, arc: [az - 58, az + 58], colour: "#dcdcd6" });
    for (let i = 1; i < 5; i++) part.turn("white", { profile: [[RC + 0.018, y0 + 0.4 + i * 0.26], [RC + 0.018, y0 + 0.42 + i * 0.26]], segs: 20, arc: [az - 58, az + 58], colour: "#a9aaa8" });
  }
  for (let i = 0; i < 8; i++) part.turn("white", { profile: [[RC + 0.012, y0 + 3.62], [RC + 0.012, y0 + 4.12]], segs: 6, arc: [i * 45 + 4, i * 45 + 41], colour: "#dcdcd6" });
  for (const y of [y0 + 0.35, y0 + 3.58, y0 + 4.18]) part.seam(RC, y, "#7d8186", 0.035, { segs: 56 });
  for (let i = 0; i < 6; i++) part.beam("steel", polar(RC, y0 + 0.4, i * 60 + 12), polar(RC, y1 - 0.4, i * 60 + 12), 0.04, 0.03, polar(1, 0, i * 60 + 102), "#8d9195");
  part.band("steel", RC, y1 - 0.12, y1, 0.02, silver, { segs: 56 });
  part.turn("steel", { profile: [[RC, y1], [0.001, y1 + 0.01]], colour: "#8e9296", segs: 40 });
  // four clusters of four small motors
  for (const az of CORNERS) {
    const y = y0 + 2.75;
    part.beam("steel", polar(RC + 0.02, y - 0.62, az), polar(RC + 0.02, y + 0.62, az), 0.7, 0.05, polar(1, 0, az + 90), silver);
    part.beam("steel", polar(RC + 0.13, y - 0.17, az), polar(RC + 0.13, y + 0.17, az), 0.34, 0.24, polar(1, 0, az + 90), "#9a9ea3");
    const side = polar(1, 0, az + 90);
    const mid = polar(RC + 0.27, y, az);
    for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
      const go = (t: number): [number, number, number] => [mid[0] + side[0] * a * t, mid[1] + b * t, mid[2] + side[2] * a * t];
      part.pipe("bell", [go(0.12), go(0.42)], 0.035, "#6b6a68", 10, 0.09);
    }
  }
  part.turn("soot", { profile: [[0.001, y0 + 0.02], [RC * 0.985, y0]], colour: "#6f7175", segs: 40 });
  part.engine({ at: [0, 0], y: 0, exit: 1.1, length: NEST * 1.02, neck: 0.84, hoops: 4, colour: "#4b4a4b", inside: "#33302e", pump: false });
}

function capsule(part: Part): void {
  const foil = "#c9ccd0";
  const profile: [number, number][] = [[RC, 0.3], [RC * 0.98, 0.5], [RC * 0.22, HC * 0.88], [0.25, HC * 0.94], [0.001, HC]];
  part.turn("steel", { profile, segs: 56, colour: (az, y) => (y < 0.5 ? "#8f8a80" : shade(foil, 0.94 + 0.1 * ((Math.floor(az / 30) + Math.floor(y / 0.7)) % 2))), rows: [0.7, 1.4, 2.1, 2.8], cuts: Array.from({ length: 12 }, (_, i) => i * 30) });
  part.turn("soot", { profile: [[0.001, 0], [RC * 0.45, 0.02], [RC * 0.82, 0.08], [RC, 0.3]], colour: "#7a7469", segs: 48 });
  const rAt = (y: number) => RC * (0.98 + ((0.22 - 0.98) * (y - 0.5)) / (HC * 0.88 - 0.5));
  // the hatch window, two side windows and two for docking
  for (const [az, y, w, h] of [[0, 1.75, 0.3, 0.3], [-38, 1.5, 0.32, 0.32], [38, 1.5, 0.32, 0.32], [-20, 2.05, 0.2, 0.32], [20, 2.05, 0.2, 0.32]] as const) {
    part.beam("steel", polar(rAt(y - h / 2) + 0.012, y - h / 2, az), polar(rAt(y + h / 2) + 0.012, y + h / 2, az), w + 0.08, 0.02, polar(1, 0, az + 90), "#85888c");
    part.beam("soot", polar(rAt(y - h / 2) + 0.028, y - h / 2 + 0.03, az), polar(rAt(y + h / 2) + 0.028, y + h / 2 - 0.03, az), w, 0.02, polar(1, 0, az + 90), "#15181d");
  }
}

function escapeTower(part: Part): void {
  const top = COVER + TOWER;
  const motor = COVER + TOWER * 0.26;
  const rAt = (y: number) => RC + 0.03 + ((RC * 0.24 - RC - 0.03) * (y - 0.3)) / (COVER - 0.3);
  part.turn("white", { profile: [[RC + 0.03, 0.3], [RC * 0.24, COVER], [0.3, COVER + 0.3], [0.001, COVER + 0.32]], segs: 56, rows: [0.62], colour: WHITE });
  for (const y of [0.62, 1.5, 2.5]) part.seam(rAt(y), y, shade(WHITE, 0.82), 0.03, { segs: 56 });
  for (let i = 0; i < 8; i++) part.beam("white", polar(rAt(0.35) + 0.006, 0.35, i * 45 + 22), polar(rAt(COVER - 0.05) + 0.006, COVER - 0.05, i * 45 + 22), 0.035, 0.02, polar(1, 0, i * 45 + 112), shade(WHITE, 0.84));
  part.beam("soot", polar(rAt(1.6) + 0.01, 1.6, 0), polar(rAt(1.9) + 0.01, 1.9, 0), 0.3, 0.03, polar(1, 0, 90), "#1b1e23");
  // the open frame, crossed twice on each side
  const leg = (az: number, t: number) => polar(0.62 + (0.36 - 0.62) * t, COVER + 0.05 + (motor - COVER - 0.05) * t, az);
  for (const az of CORNERS) {
    part.pipe("white", [leg(az, 0), leg(az, 1)], 0.055, WHITE, 8);
    for (const [a, b] of [[0, 0.5], [0.5, 1]] as const) {
      part.pipe("white", [leg(az, a), leg(az + 90, b)], 0.035, WHITE, 6);
      part.pipe("white", [leg(az + 90, a), leg(az, b)], 0.035, WHITE, 6);
      part.pipe("white", [leg(az, b), leg(az + 90, b)], 0.035, WHITE, 6);
    }
    // the motor's four nozzles, turned outwards
    part.pipe("bell", [polar(0.26, motor + 0.35, az + 45), polar(0.62, motor - 0.28, az + 45)], 0.08, "#5a5a5d", 12, 0.21);
  }
  const r = 0.33;
  part.turn("white", { profile: [[0.001, motor], [r + 0.05, motor], [r + 0.05, motor + 0.4], [r, motor + 0.45], [r, top - 2.6], [0.3, top - 2.5], [0.3, top - 1.75], [0.12, top - 0.55], [0.1, top - 0.3], [0.05, top - 0.05], [0.001, top]], segs: 28, colour: WHITE });
  for (const y of [motor + 1.6, motor + 2.9, top - 2.6, top - 1.75]) part.seam(y > top - 2 ? 0.3 : r, y, shade(WHITE, 0.72), 0.04, { segs: 28 });
  for (const az of [0, 180]) part.pipe("bell", [polar(0.28, top - 1.95, az), polar(0.4, top - 2.05, az)], 0.05, "#5a5a5d", 8, 0.08);
}

/** Saturn IB's first stage with the ribbed interstage that stays on it: eight tanks round a ninth, eight fins and eight engines. The heights are from the stations in NASA's flight manual, in metres above station 0. */
function clusterStage(part: Part): void {
  const [foot, tail, tanks, beam, joint, top] = [1.9, 5.2, 5.85, 23.45, 24.443, 30.145];
  const [tailR, ring, small] = [3.474, 2.372, 0.889];
  const eight = [0, 45, 90, 135, 180, 225, 270, 315];
  // the tail: a ribbed skirt, black between every other pair of fins
  const dark = columns(BLACK, WHITE, [22.5, 112.5, 202.5, 292.5], HALF);
  part.turn("white", { profile: [[tailR, foot], [tailR, tail], [2.9, tanks + 0.1]], segs: 48, cuts: edges([22.5, 112.5, 202.5, 292.5], HALF), rows: [2.9], colour: (az, y) => (y < tail && y > 2.9 ? (dark as (az: number) => string)(az) : y > tail ? GREY : WHITE) });
  part.ribs("white", tailR, foot + 0.05, tailR, 2.85, 64, 0.05, WHITE);
  part.seam(tailR, 2.9, LINE, 0.06, { segs: 48 });
  part.turn("soot", { profile: [[0.001, foot + 0.3], [tailR * 0.98, foot + 0.25], [tailR * 0.98, foot]], colour: "#4b4c4e", segs: 32 });
  // the tanks: a wide one in the middle and eight round it
  part.turn("white", { profile: [[1.334, tanks], [1.334, beam]], segs: 20, colour: shade(WHITE, 0.8) });
  for (const [i, az] of eight.entries()) {
    const [x, , z] = polar(ring, 0, az + 22.5);
    const oxygen = i % 2 === 0;
    part.turn("white", { at: [x, z], profile: [[0.3, tanks - 0.35], [0.66, tanks - 0.15], [small, tanks + 0.35], [small, beam]], segs: 22, step: 6, rows: oxygen ? [8.2] : [8.2, 21.2], colour: (_, y) => (!oxygen && (y < 8.2 || y > 21.2) ? shade(WHITE, 0.94) : WHITE) });
    for (const y of oxygen ? [9.5, 14.2, 18.9] : [8.2, 12.6, 17, 21.2]) part.turn("white", { at: [x, z], profile: [[small + 0.008, y - 0.03], [small + 0.008, y + 0.03]], segs: 22, colour: LINE });
  }
  for (const az of [0, 180]) part.beam("white", polar(3.2, 7, az), polar(3.2, beam - 0.6, az), 0.42, 0.16, polar(1, 0, az + 90), shade(WHITE, 0.95));
  // the spider beam's ring, and the interstage over it
  part.turn("white", { profile: [[1, beam - 0.02], [R3, beam], [R3, top]], segs: 60, rows: [joint], colour: (_, y) => (y < joint ? shade(WHITE, 0.94) : WHITE) });
  part.ribs("white", R3, joint + 0.1, R3, top - 0.12, 72, 0.05, WHITE);
  for (const y of [joint, top - 0.06]) part.band("white", R3, y - 0.06, y + 0.06, 0.07, shade(WHITE, 0.92), { segs: 60 });
  for (const az of CORNERS) part.tunnel("white", R3, joint + 0.5, R3, joint + 3, az, 0.42, 0.36, WHITE, 0.7);
  part.turn("soot", { profile: [[R3 * 0.98, top], [R3 * 0.98, joint], [0.001, joint - 0.05]], colour: "#6d6e6e", segs: 36 });
  // eight swept fins
  for (const az of eight) part.fin("white", az, [[tailR - 0.05, 3], [6.05, 1.75], [6.2, 1.8], [6.2, 2.6], [tailR + 1.05, 5.1], [tailR - 0.05, 6.4]], 0.34, WHITE, 0.35);
  // four engines still in the middle, four turning outside
  for (const [r, start] of [[0.813, 0], [2.413, 45]] as const)
    for (const quarter of FACES) {
      const [x, , z] = polar(r, 0, start + quarter);
      part.engine({ at: [x, z], y: r > 1 ? 0 : 0.35, exit: 0.579, length: 2.188, segs: 16, hoops: 1, colour: "#6b6862", pump: false });
    }
}

/** Saturn IB's S-IVB: the Saturn V's third stage without the flare, its engine hanging clear below the joint. */
function shortStage(part: Part): void {
  const [joint, height] = [5.6, 12.092];
  const [aft, fore, top] = [joint + 2.35, joint + height - 3.1, joint + height];
  part.turn("white", { profile: [[R3, joint], [R3, top]], segs: 60, rows: [joint + 0.6, aft, fore, top - 1.3], step: 4, colour: (_, y) => ((y > joint + 0.6 && y < aft) || y > top - 1.3 ? BLACK : WHITE) });
  part.ribs("white", R3, joint + 0.1, R3, joint + 0.55, 72, 0.05, WHITE);
  part.ribs("white", R3, joint + 0.65, R3, aft - 0.1, 72, 0.05, BLACK);
  part.ribs("white", R3, fore + 0.1, R3, top - 1.35, 72, 0.05, WHITE);
  part.ribs("white", R3, top - 1.25, R3, top - 0.1, 72, 0.05, BLACK);
  for (const y of [aft, aft + 3, fore]) part.seam(R3, y, shade(WHITE, 0.86), 0.045, { segs: 60 });
  part.tunnel("white", R3, aft - 1.6, R3, fore + 1.6, 22, 0.45, 0.2, shade(WHITE, 0.96));
  part.tunnel("white", R3, joint + 0.2, R3, aft + 1.4, 200, 0.8, 0.42, WHITE, 0.9);
  crown(part, R3, top);
  for (const az of [90, 270]) {
    part.tunnel("white", R3, joint + 0.2, R3, aft + 0.5, az, 1.05, 0.62, WHITE, 0.8);
    for (const [dy, turn] of [[-0.55, 0], [0, -22], [0, 22]] as const) part.pipe("bell", [polar(R3 + 0.5, joint + 1.1 + dy, az + turn * 0.4), polar(R3 + 0.6, joint + 1.1 + dy * 1.3, az + turn * 0.62)], 0.06, "#54555a", 8, 0.11);
  }
  // the hull's open foot, the tank's dome and the cone that carries the engine
  part.turn("soot", { profile: [[1.05, 2.9], [1.9, joint + 0.9], [R3 * 0.98, joint + 1], [R3 * 0.98, joint]], colour: "#8c8e8c", segs: 36 });
  part.engine({ at: [0, 0], y: 0, exit: 1.036, length: 3.383, hoops: 2, colour: "#5b5c60", inside: "#2e2d2e", pump: false });
}

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from NASA's photographs, and no flag or lettering is drawn.";
export const SATURN: readonly Detail[] = [
  { file: "saturn-v-first-stage", title: "S-IC, first stage, Saturn V", changes, make: firstStage },
  { file: "saturn-v-second-stage", title: "S-II, second stage, Saturn V", changes, make: secondStage },
  { file: "saturn-v-third-stage", title: "S-IVB, third stage, Saturn V", changes, make: thirdStage },
  { file: "saturn-v-adapter", title: "Instrument unit and spacecraft adapter, Saturn V", changes, make: adapter },
  { file: "saturn-v-service-module", title: "Apollo service module", changes, make: serviceModule },
  { file: "saturn-v-capsule", title: "Apollo command module", changes, make: capsule },
  { file: "saturn-v-escape-tower", title: "Launch escape tower and its cover", changes, make: escapeTower },
  { file: "saturn-ib-first-stage", title: "S-IB, first stage with the interstage, Saturn IB", changes, make: clusterStage },
  { file: "saturn-ib-second-stage", title: "S-IVB, second stage, Saturn IB", changes, make: shortStage },
];
