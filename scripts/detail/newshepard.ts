// New Shepard in detail: the booster with its ring fin, brakes, wedge fins and legs, and the crew capsule with its six windows, judged from photographs of a flown booster and capsule on show and in the desert after a flight. No lettering, no feather, no emblem.
import { along, type Finish, type Part, polar, shade } from "./kit.ts";
import { type Detail, LINE, WHITE } from "./paint.ts";

const R = 1.85;
const H = 15.8;
const CAPSULE = 3.4;
const CAP_R = 1.9;
const SKIN = "#cfcfc9";
const BLUE = "#2f5f9e";
const METAL = "#8b8f92";
const QUARTERS = [45, 135, 225, 315];

/** The booster, flying with its legs folded or standing on them. */
const booster = (landed: boolean) => (part: Part) => {
  // on its legs the foot of the hull is this far off the ground
  const up = landed ? 1.55 : 0;
  const y = (v: number) => v + up;
  const [foot, body, gap, crown] = [0.75, 13.45, 14.0, H];
  // a flown one is scorched from the foot up
  const soot = (h: number) => (landed ? 0.36 + 0.5 * Math.min(1, Math.max(0, (h - y(1.2)) / 9)) : 1);
  part.turn("white", { profile: [[1.0, y(0.28)], [1.45, y(0.42)], [1.72, y(foot)], [R, y(1.5)], [R, y(body)]], segs: 48, step: 3, colour: (_, h) => (h < y(foot) ? "#6e6f6e" : SKIN), tone: (_, h) => soot(h) });
  for (const h of [1.5, 4.4, 7.6, 10.4]) part.seam(R, y(h), LINE, 0.035, { segs: 48 });
  part.turn("bell", { profile: [[0.001, y(0.5)], [0.85, y(0.42)], [1.0, y(0.28)]], colour: "#4a4a49", segs: 28 });
  part.engine({ at: [0, 0], y: y(0), exit: 0.52, length: 1.2, segs: 24, hoops: 3, colour: "#55524d", pump: false });
  // the neck under the ring, and the ring fin on its struts
  part.turn("bell", { profile: [[R, y(body)], [1.62, y(body + 0.12)], [1.62, y(gap + 0.5)], [1.5, y(crown - 0.18)], [0.001, y(crown - 0.12)]], colour: "#5b5d5e", segs: 40 });
  part.turn("white", { profile: [[2.02, y(gap + 0.12)], [2.16, y(gap + 0.02)], [2.24, y(gap + 0.3)], [2.12, y(crown - 0.1)], [2.02, y(crown)], [1.94, y(crown - 0.08)], [1.92, y(gap + 0.3)], [2.02, y(gap + 0.12)]], segs: 48, colour: landed ? shade(SKIN, 0.92) : SKIN });
  for (let i = 0; i < 8; i++) part.beam("white", polar(1.6, y(gap + 0.35), i * 45), polar(1.98, y(gap + 0.75), i * 45), 0.16, 0.34, polar(1, 0, i * 45 + 90), shade(SKIN, 0.9));
  // the eight brakes: folded flush under the ring, or standing out
  for (let i = 0; i < 8; i++) {
    const az = i * 45 + 22.5;
    const out = landed ? 0.95 : 0.06;
    part.beam("white", polar(1.68, y(body + 0.12), az), polar(1.68 + out, y(landed ? body + 0.35 : gap - 0.05), az), 0.85, 0.07, polar(1, 0, az + 90), shade(SKIN, 0.86));
  }
  // four wedge fins at the foot, and the covers over the lines
  for (const az of [0, 90, 180, 270]) {
    part.fin("white", az, [[R - 0.05, y(1.0)], [2.55, y(1.15)], [2.55, y(2.25)], [R - 0.05, y(3.3)]], 0.42, shade(SKIN, landed ? 0.66 : 0.95), 0.75);
    part.fin("bell", az, [[2.56, y(1.18)], [2.62, y(1.2)], [2.62, y(2.2)], [2.56, y(2.22)]], 0.32, METAL, 1);
    part.tunnel("white", R, y(3.4), R, y(body - 0.1), az, 0.34, 0.15, landed ? shade(SKIN, 0.82) : SKIN);
  }
  // four legs, folded up into the hull or let down on their struts
  for (const az of QUARTERS) {
    const side = polar(1, 0, az + 90);
    if (!landed) {
      part.beam("white", polar(R + 0.05, 1.0, az), polar(R + 0.05, 4.9, az), 0.62, 0.2, side, shade(SKIN, 0.93), 0.86);
      part.boxes("bell", R + 0.13, 1.15, [az], 0.4, 0.24, 0.06, METAL);
      continue;
    }
    part.beam("bell", polar(R - 0.02, y(1.0), az), polar(R - 0.02, y(4.9), az), 0.62, 0.08, side, "#3d3e40", 0.86);
    const knee = polar(2.95, y(1.75), az);
    part.beam("white", polar(1.8, y(1.55), az), knee, 0.42, 0.26, side, shade(SKIN, 0.85), 0.9);
    part.beam("white", along(knee, [0, 1, 0], 0.16), polar(3.05, 0.1, az), 0.46, 0.32, side, shade(SKIN, 0.92), 0.7);
    for (const w of [-0.24, 0.24]) part.pipe("bell", [along(polar(1.8, y(3.0), az), side, w), along(knee, side, w * 0.4)], 0.07, "#3a3c3e", 8);
    part.pipe("bell", [polar(3.05, 0.12, az), polar(3.05, 0, az)], 0.3, METAL, 16, 0.36);
  }
};

/** The capsule's skin: its radius at a height. */
const SHAPE: readonly (readonly [number, number])[] = [[1.62, 0], [1.84, 0.12], [CAP_R, 0.32], [1.86, 0.75], [1.74, 1.3], [1.58, 1.8], [1.34, 2.3], [1.04, 2.72], [0.72, 3.02], [0.42, 3.2], [0.34, 3.23]];
const radius = (y: number) => {
  const i = Math.max(1, SHAPE.findIndex(([, h]) => h >= y));
  const [[r0, y0], [r1, y1]] = [SHAPE[i - 1], SHAPE[i]];
  return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
};

/** A window with round corners, laid on the skin: rows of flat strips. */
function pane(part: Part, finish: Finish, az: number, low: number, high: number, half: number, corner: number, out: number, colour: string): void {
  const rows = 12;
  const wide = (y: number) => {
    const d = Math.min(y - low, high - y);
    const lean = 1 - 0.16 * ((y - low) / (high - low));
    return (half - (d < corner ? corner - Math.sqrt(corner ** 2 - (corner - d) ** 2) : 0)) * lean;
  };
  const height = (i: number) => {
    const t = i / rows;
    return low + (high - low) * (0.5 - 0.5 * Math.cos(t * Math.PI));
  };
  const point = (y: number, across: number) => polar(radius(y) + out, y, az + (across / radius(y)) * (180 / Math.PI));
  for (let i = 0; i < rows; i++) {
    const [y0, y1] = [height(i), height(i + 1)];
    for (const s of [-1, 0, 1]) {
      const [a, b] = [(s - 0.5) / 1.5, (s + 0.5) / 1.5];
      part.flat(finish, [point(y0, a * wide(y0)), point(y0, b * wide(y0)), point(y1, b * wide(y1)), point(y1, a * wide(y1))], colour, polar(1, 0.3, az));
    }
  }
}

function capsule(part: Part): void {
  part.turn("white", { profile: SHAPE, segs: 64, rows: [0.5, 0.58], colour: (_, y) => (y > 0.5 && y < 0.58 ? BLUE : WHITE) });
  part.turn("bell", { profile: [[0.001, 0.06], [1.5, 0.04], [1.62, 0]], colour: "#4a4b4d", segs: 40 });
  part.turn("bell", { profile: [[0.34, 3.23], [0.36, CAPSULE], [0.26, CAPSULE], [0.24, 3.26], [0.001, 3.26]], colour: "#9a9d9f", segs: 24 });
  part.seam(radius(2.72), 2.72, LINE, 0.025, { segs: 48 });
  for (let i = 0; i < 6; i++) {
    const az = i * 60;
    pane(part, "white", az, 0.98, 2.42, 0.62, 0.3, 0.012, "#a3a7aa");
    pane(part, "bell", az, 1.08, 2.32, 0.52, 0.24, 0.024, "#12151b");
  }
  part.boxes("bell", radius(0.72), 0.72, [30, 90, 150, 210, 270, 330], 0.12, 0.08, 0.03, "#6d7072");
}

const changes = "Made by this package's own code. No model was used. Its shape between the sourced sizes, its paint and small parts are judged from photographs, and no lettering, feather or emblem is drawn.";
export const NEW_SHEPARD: readonly Detail[] = [
  { file: "new-shepard-first-stage", title: "New Shepard booster", changes, make: booster(false) },
  { file: "new-shepard-landed", title: "New Shepard booster, landed", changes, make: booster(true) },
  { file: "new-shepard-capsule", title: "New Shepard crew capsule", changes, make: capsule },
];
