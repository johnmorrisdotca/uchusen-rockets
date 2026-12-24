// The N1 in detail: the long covers over the fuel lines, the open frames between the blocks, the thirty bells at its foot, the shroud and the escape tower, judged from photographs of the vehicles on the pad and at launch. No flag, no lettering.
import { type Part, polar, shade } from "./kit.ts";
import { crown, DARK, type Detail, lattice, LINE, mottle, WHITE, well } from "./paint.ts";

const [A, B, V, G, D] = [30.09, 20.461, 11.51, 7.91, 5.5];
const [RA, RB, RV, RS, RG, RD] = [16.875 / 2, 10.3 / 2, 7.6 / 2, 5.92 / 2, 4.1 / 2, 3.7 / 2];
const PAYLOAD = 105.3 - A - B - V;
const PAINT = "#666860";
const BELL = "#5c5148";

interface Block {
  r: number;
  height: number;
  next: number;
  well: number;
  truss: number;
  bays: number;
  /** The covers over the fuel lines: how many, from and to which height, how wide and how deep. */
  covers?: readonly [number, number, number, number, number];
  seams: readonly number[];
  /** How high the paler skirt at its foot reaches. */
  foot?: number;
  seed: number;
}

/** A block that narrows from its foot to the next block's width, with an open frame at its top. */
function block(part: Part, o: Block): (y: number) => number {
  const at = (y: number) => o.r + ((o.next - o.r) * y) / o.height;
  const deck = o.height - o.truss;
  part.turn("white", { profile: [[o.r, 0], [at(deck), deck]], segs: 72, step: 2, colour: (_, y) => (o.foot && y < o.foot ? shade(PAINT, 1.35) : PAINT), rows: o.foot ? [o.foot] : [], tone: mottle(o.seed, 0.07, 24, 3) });
  for (const y of [0.12, ...o.seams, deck - 0.1]) part.band("white", at(y) - 0.01, y - 0.07, y + 0.07, 0.05, shade(PAINT, 0.88), { segs: 72 });
  if (o.covers) {
    const [count, from, to, wide, deep] = o.covers;
    for (let i = 0; i < count; i++) {
      const az = ((i + 0.5) * 360) / count;
      part.tunnel("white", at(from), from, at(to), to, az, wide, deep, shade(PAINT, 1.08), deep * 1.5);
    }
  }
  if (o.truss) {
    const [r0, r1] = [at(deck) - 0.12, o.next - 0.12];
    const mid = deck + o.truss * 0.48;
    lattice(part, r0, deck - 0.05, r1, o.height - 0.25, o.bays, o.r * 0.0125, shade(PAINT, 1.1));
    part.turn("white", { profile: [[at(mid) - 0.24, mid - 0.09], [at(mid) - 0.06, mid - 0.09], [at(mid) - 0.06, mid + 0.09], [at(mid) - 0.24, mid + 0.09]], segs: 60, colour: shade(PAINT, 1.05) });
    part.turn("white", { profile: [[o.next * 0.94, o.height - 0.35], [o.next, o.height - 0.35], [o.next, o.height], [o.next * 0.94, o.height]], segs: 72, colour: PAINT });
    // the round top of the tank below shows through the frame
    const dome = Array.from({ length: 9 }, (_, i): [number, number] => [Math.max(0.001, at(deck) * 0.995 * Math.cos((i / 8) * (Math.PI / 2))), deck + o.truss * 0.42 * Math.sin((i / 8) * (Math.PI / 2))]);
    part.turn("white", { profile: dome, segs: 48, colour: "#55574f" });
    for (let i = 0; i < 12; i++) part.egg("white", polar(at(deck) * 0.72, deck + o.truss * 0.33, i * 30), [0.32, 0.32, 0.32], "#7d7c72", 8, 6);
  } else crown(part, o.next, o.height, "#8e8f88", 0.6);
  well(part, o.r, 0, o.well, at(o.well));
  return at;
}

const ring = (count: number, r: number, start = 0) => Array.from({ length: count }, (_, i) => polar(r, 0, start + (i * 360) / count)).map(([x, , z]): [number, number] => [x, z]);

function blockA(part: Part): void {
  const at = block(part, { r: RA, height: A, next: RB, well: 3, truss: 6.6, bays: 24, covers: [12, 7.6, 18.4, 1.25, 0.72], seams: [3, 9.9, 19.6], foot: 3, seed: 31 });
  for (const at2 of ring(24, RA * 0.82)) part.engine({ at: at2, y: 0, exit: 0.8, length: 2.6, segs: 16, hoops: 2, colour: BELL, inside: "#2c2523", pump: false });
  for (const at2 of ring(6, RA * 0.4, 30)) part.engine({ at: at2, y: 0, exit: 0.8, length: 2.6, segs: 16, hoops: 2, colour: BELL, inside: "#2c2523", pump: false });
  // the four grid fins at its foot, folded out
  for (const az of [45, 135, 225, 315]) {
    const y = 5.6;
    part.beam("white", polar(at(y) - 0.1, y, az), polar(at(y) + 0.55, y, az), 0.3, 0.3, [0, 1, 0], shade(PAINT, 0.9));
    const [side, mid] = [polar(1, 0, az + 90), polar(at(y) + 0.6, 0, az)];
    const spot = (a: number, h: number): [number, number, number] => [mid[0] + side[0] * a, y + h, mid[2] + side[2] * a];
    for (const h of [-1.4, -0.7, 0, 0.7, 1.4]) part.beam("white", spot(-1.2, h), spot(1.2, h), 0.06, 0.34, [0, 1, 0], shade(PAINT, 1.12));
    for (const a of [-1.2, -0.6, 0, 0.6, 1.2]) part.beam("white", spot(a, -1.4), spot(a, 1.4), 0.06, 0.34, side, shade(PAINT, 1.12));
  }
  // the small round ports between the covers
  for (let i = 0; i < 12; i++) part.egg("white", polar(at(18.1), 18.1, i * 30), [0.18, 0.18, 0.18], "#b9b9b1", 8, 6);
}

function blockB(part: Part): void {
  block(part, { r: RB, height: B, next: RV, well: 2.4, truss: 4.4, bays: 24, covers: [8, 5.6, 12.4, 1.05, 0.55], seams: [3.4, 7, 13.2], seed: 32 });
  for (const at of ring(8, RB * 0.7)) part.engine({ at, y: 0, exit: 0.75, length: 2.2, segs: 18, hoops: 2, colour: BELL, inside: "#2c2523", pump: false });
}

function blockV(part: Part): void {
  const at = block(part, { r: RV, height: V, next: RS, well: 1.8, truss: 0, bays: 0, seams: [2.6, 6.6], seed: 33 });
  for (let i = 0; i < 4; i++) part.tunnel("white", at(7.2), 7.2, at(10.6), 10.6, i * 90 + 30, 0.42, 0.2, shade(PAINT, 1.05));
  for (const at2 of ring(4, RV * 0.5)) part.engine({ at: at2, y: 0, exit: 0.6, length: 1.6, segs: 18, hoops: 2, colour: BELL, inside: "#2c2523", pump: false });
  part.turn("soot", { profile: [[RS, V], [RG, V + 0.005]], colour: "#5a5b56", segs: 48 });
}

function blockG(part: Part): void {
  part.turn("white", { profile: [[RG * 0.7, 1.2], [RG, 2.4], [RG, G]], segs: 48, colour: "#a5a69d", tone: mottle(34, 0.04, 30, 2) });
  for (const y of [2.4, 4.4, 6.2, G - 0.1]) part.band("white", RG, y - 0.05, y + 0.05, 0.04, "#8b8c84", { segs: 48 });
  part.turn("soot", { profile: [[RG, G], [0.001, G + 0.005]], colour: "#5a5b56", segs: 40 });
  part.turn("soot", { profile: [[0.001, 1.25], [RG * 0.7, 1.2]], colour: "#4b4a47", segs: 40 });
  part.engine({ at: [0, 0], y: 0, exit: 0.45, length: 1.2, hoops: 2, colour: BELL, inside: "#2c2523" });
}

function blockD(part: Part): void {
  part.turn("white", { profile: [[RD, 1], [RD, D]], segs: 48, colour: "#a5a69d", tone: mottle(35, 0.04, 30, 2) });
  for (const y of [1.08, 2.6, 4.1, D - 0.08]) part.band("white", RD, y - 0.05, y + 0.05, 0.04, "#8b8c84", { segs: 48 });
  part.turn("soot", { profile: [[RD, D], [0.001, D + 0.005]], colour: "#5a5b56", segs: 40 });
  part.turn("soot", { profile: [[0.001, 1.05], [RD, 1]], colour: "#4b4a47", segs: 40 });
  // the round oxygen tank and its small settling motors
  part.egg("white", [0, 1.35, 0], [1.2, 0.5, 1.2], "#b3b3aa", 20, 8);
  part.engine({ at: [0, 0], y: 0, exit: 0.4, length: 1.2, hoops: 2, colour: BELL, inside: "#2c2523" });
}

function payload(part: Part): void {
  const [cyl, cone, neck, tower] = [19.2, 27.2, 32, 33.4];
  const body: [number, number][] = [[RS, 0], [RS, cyl], [1.5, cone], [1.56, cone + 0.1], [1.2, neck], [0.45, tower]];
  part.turn("white", { profile: body, segs: 64, step: 3, colour: WHITE, tone: mottle(36, 0.02, 30, 4) });
  for (const y of [0.15, 6.2, 12.4, cyl]) part.band("white", RS, y - 0.06, y + 0.06, 0.045, shade(WHITE, 0.9), { segs: 64 });
  for (const y of [3.1, 9.3, 15.8]) part.seam(RS, y, LINE, 0.04, { segs: 64 });
  for (const az of [20, 200]) part.tunnel("white", RS, 0.4, RS, cyl - 0.3, az, 0.3, 0.1, shade(WHITE, 0.94));
  for (const az of [110, 290]) part.beam("white", polar(RS + 0.01, 0.2, az), polar(RS + 0.01, cyl, az), 0.1, 0.05, polar(1, 0, az + 90), shade(WHITE, 0.84));
  // the small motors that steer and settle the shroud
  for (let i = 0; i < 4; i++) {
    part.boxes("white", RS, 18.4, [i * 90 + 45], 0.5, 0.6, 0.2, shade(WHITE, 0.92));
    part.boxes("white", 1.52, cone + 0.8, [i * 90 + 45], 0.35, 0.45, 0.16, shade(WHITE, 0.92));
    part.boxes("soot", RS, 1.3, [i * 90 + 70], 0.3, 0.3, 0.05, DARK);
  }
  // the escape tower: a neck, eight large nozzles, the motor, twelve small nozzles and the cap
  part.turn("white", { profile: [[0.45, tower], [0.45, 36.8], [0.55, 37], [0.55, 40.6], [0.32, 41.2], [0.32, 42.4], [0.42, 42.5], [0.42, PAYLOAD - 0.02], [0.001, PAYLOAD]], segs: 28, colour: WHITE });
  for (const y of [37.05, 38.8, 40.55]) part.band("white", 0.55, y - 0.03, y + 0.03, 0.025, shade(WHITE, 0.86), { segs: 28 });
  for (let i = 0; i < 8; i++) part.pipe("bell", [polar(0.5, 37.1, i * 45 + 22.5), polar(0.84, 36.32, i * 45 + 22.5)], 0.1, "#5f5346", 12, 0.21);
  for (let i = 0; i < 12; i++) part.pipe("bell", [polar(0.32, 42.45, i * 30), polar(0.46, 42.2, i * 30)], 0.03, "#5f5346", 8, 0.07);
  part.turn("soot", { profile: [[RS * 0.98, 6], [RS * 0.985, 0]], colour: "#4a4b48", segs: 40 });
}

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from photographs, and no flag or lettering is drawn.";
export const N1: readonly Detail[] = [
  { file: "n1-first-stage", title: "Block A, N1", changes, make: blockA },
  { file: "n1-second-stage", title: "Block B, N1", changes, make: blockB },
  { file: "n1-third-stage", title: "Block V, N1", changes, make: blockV },
  { file: "n1-fourth-stage", title: "Block G, N1", changes, make: blockG },
  { file: "n1-fifth-stage", title: "Block D, N1", changes, make: blockD },
  { file: "n1-payload", title: "Shroud and escape tower, N1", changes, make: payload },
];
