// The Pegasus XL in detail: the white first stage with its wide dark nozzle, the wing on its smooth cover and the three fins, the white upper stages and the dark motor under the fairing, judged from its guide's three views and photographs of it on its trailer. No flag, no lettering, no emblem.
import { FIN, FIN_PLACES, PEGASUS_OUTLINE, WING, WING_OUT } from "../../src/model/pegasus.ts";
import { cover } from "./h2.ts";
import { type Part, polar, shade, type V3 } from "./kit.ts";
import { bell, DARK, type Detail, ridge, WHITE } from "./paint.ts";

const R = 0.635;
const SEAM = shade(WHITE, 0.8);

/** The wing: flat underneath, a wedge at the front and thinner to its tips. */
function wing(part: Part): void {
  const thick = (across: number) => 0.2 - (0.13 * Math.abs(across)) / 3.353;
  for (const side of [1, -1]) {
    const under = WING.map(([x, y]): V3 => [side * x, y, WING_OUT - 0.04]);
    // the top steps in from the leading edge, so the edge is a wedge
    const top = WING.map(([x, y], i): V3 => [side * x, i > 1 ? y - 0.28 : y, WING_OUT - 0.04 + thick(x)]);
    part.flat("white", under, shade(WHITE, 0.9), [0, 0, -1]);
    part.flat("white", top, WHITE, [0, 0, 1]);
    for (let i = 0; i < 4; i++) {
      const [a, b] = [i, i + 1];
      part.flat("white", [under[a], under[b], top[b], top[a]], shade(WHITE, i === 0 ? 0.82 : 0.96), i === 0 ? [0, -1, 0.1] : i === 1 ? [side, 0, 0.1] : [side * 0.5, 0.7, 0.6]);
    }
  }
}

/** The cover between the hull and the wing: it rises, runs level and runs out ahead. */
function saddle(part: Part): void {
  const rows: readonly (readonly [number, number, number])[] = [[2.6, 0.1, 0.62], [4.4, 0.55, 0.8], [5.2, 0.62, WING_OUT], [8.4, 0.55, WING_OUT], [9.2, 0.3, 0.76], [9.5, 0.06, 0.62]];
  for (let i = 0; i + 1 < rows.length; i++) {
    const [[y0, w0, z0], [y1, w1, z1]] = [rows[i], rows[i + 1]];
    for (const s of [1, -1]) part.flat("white", [[s * w0, y0, z0], [s * w1, y1, z1], [s * R * 0.99, y1, 0.12], [s * R * 0.99, y0, 0.12]], shade(WHITE, 0.95), [s, 0, 0.5]);
    part.flat("white", [[-w0, y0, z0], [w0, y0, z0], [w1, y1, z1], [-w1, y1, z1]], shade(WHITE, 0.98), [0, 0, 1]);
  }
  for (const y of [6, 6.7, 7.5]) for (const s of [1, -1]) part.flat("white", [[s * 0.645, y, 0.36], [s * 0.645, y + 0.36, 0.36], [s * 0.62, y + 0.36, 0.68], [s * 0.62, y, 0.68]], "#4a4b4d", [s, 0, 0.2]);
}

function first(part: Part): void {
  const top = 9.535;
  part.turn("white", { profile: [[R, 0.42], [R, top]], segs: 40, colour: WHITE });
  for (const y of [0.46, 1.435, 2.3, 9.2, top - 0.04]) ridge(part, R, y, 0.03, 0.015, SEAM, 32);
  // the nozzle, as wide as the hull
  part.turn("white", { profile: [[0.7, 0], [0.665, 0.2], [0.62, 0.42]], segs: 40, colour: "#c2c2bc" });
  part.turn("bell", { profile: [[0.001, 0.9], [0.2, 0.8], [0.52, 0.34], [0.67, 0.005], [0.7, 0]], segs: 36, colour: "#201d1c" });
  part.turn("white", { profile: [[R, top], [0.001, top + 0.001]], segs: 32, colour: "#77766f" });
  saddle(part);
  wing(part);
  for (const az of FIN_PLACES) {
    part.fin("white", az, FIN.map(([out, y]) => [out + R - 0.02, y] as const), 0.17, WHITE, 0.35);
    part.pipe("white", [polar(R - 0.04, 1.05, az), polar(R + 0.06, 1.05, az)], 0.16, shade(WHITE, 0.85), 12);
  }
  for (const az of [57, 180, 303]) part.boxes("white", R, 0.95, [az], 0.42, 0.42, 0.012, shade(WHITE, 0.72));
}

function ring(part: Part): void {
  part.turn("white", { profile: [[R, 0], [R, 0.805], [R * 0.97, 0.805], [R * 0.97, 0.01]], segs: 40, colour: WHITE });
  for (const y of [0.04, 0.765]) ridge(part, R, y, 0.03, 0.015, SEAM, 32);
  part.boxes("white", R, 0.4, [90, 270], 0.3, 0.3, 0.012, shade(WHITE, 0.78));
}

function second(part: Part): void {
  const [foot, top] = [0.379, 3.11];
  part.turn("white", { profile: [[R, foot], [R, top], [R * 0.97, top], [R * 0.97, top - 0.4]], segs: 40, colour: WHITE });
  part.turn("white", { profile: [[R * 0.97, top - 0.4], [0.3, top - 0.25], [0.001, top - 0.22]], segs: 32, colour: DARK });
  for (const y of [foot + 0.04, 0.9, 2.566, top - 0.04]) ridge(part, R, y, 0.03, 0.015, SEAM, 32);
  part.tunnel("white", R, 0.95, R, 2.5, 90, 0.16, 0.07, WHITE);
  part.turn("white", { profile: [[0.001, 0.5], [0.5, 0.45], [R, foot]], segs: 32, colour: "#4a4744" });
  bell(part, [0, 0], 0, 0.42, 0.55, "#38363a", 26);
}

function third(part: Part): void {
  part.turn("white", { profile: [[0.2, 0.42], [0.4, 0.5], [0.47, 0.6], [0.485, 0.7], [0.485, 1.1], [0.4, 1.3], [0.2, 1.36]], segs: 36, colour: DARK });
  bell(part, [0, 0], 0, 0.27, 0.5, "#4a4240", 22);
  part.turn("white", { profile: [[0.485, 1.34], [0.485, 1.86], [0.45, 1.899], [0.001, 1.899]], segs: 36, colour: "#a5a08c" });
  part.turn("white", { profile: [[0.001, 1.33], [0.485, 1.34]], segs: 28, colour: "#6d6a60" });
  for (let i = 0; i < 6; i++) part.boxes("white", 0.485, 1.6, [i * 60], 0.3, 0.32, 0.09, i % 2 ? "#3a3b3d" : "#8f8f8a");
}

function fairing(part: Part): void {
  cover(part, PEGASUS_OUTLINE, [0.05, 1.6, 3.1], WHITE, 44);
  part.boxes("white", R, 2.2, [45, 225], 0.26, 0.34, 0.012, "#6d6e6e");
}

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from photographs, and no flag, lettering or emblem is drawn.";
export const PEGASUS: readonly Detail[] = [
  { file: "pegasus-first-stage", title: "First stage with its wing and fins, Pegasus XL", changes, make: first },
  { file: "pegasus-ring", title: "Ring over the first stage, Pegasus XL", changes, make: ring },
  { file: "pegasus-second-stage", title: "Second stage, Pegasus XL", changes, make: second },
  { file: "pegasus-third-stage", title: "Third stage, Pegasus XL", changes, make: third },
  { file: "pegasus-fairing", title: "Fairing, Pegasus XL", changes, make: fairing },
];
