// The Delta II in detail: the blue-green first stage with its white band, the ring of nine white motors, the interstage in the same colour, the bare second stage that hides in it and the riveted white fairing, judged from photographs on the pad and the figures in its planner's guide. No flag, no lettering, no emblem.
import { cover } from "./h2.ts";
import { type Part, polar, shade } from "./kit.ts";
import { bell, type Detail, flutes, ridge, WHITE } from "./paint.ts";

const R = 1.22;
const TEAL = "#275f66";
const METAL = "#a9adaf";
const BELL = "#5a5350";

function first(part: Part): void {
  const top = 26.1;
  const [low, high] = [17.6, 18.5];
  part.turn("white", { profile: [[R, 1.55], [R, top]], segs: 48, rows: [2.6, low, high], colour: (_, y) => (y > low && y < high ? WHITE : y < 2.6 ? "#c7c8c4" : TEAL) });
  for (const y of [1.6, 2.6, 6.2, 9.6, 14, 21.4, 24.2]) ridge(part, R, y, 0.03, 0.018, shade(TEAL, 0.8));
  flutes(part, R + 0.012, low + 0.06, R + 0.012, high - 0.06, 40, shade(WHITE, 0.94));
  for (const az of [20, 200]) part.tunnel("white", R, 2.8, R, 25.6, az, 0.22, 0.14, shade(TEAL, 1.12));
  part.pipe("white", [polar(R + 0.09, 3, 110), polar(R + 0.09, 17.4, 110)], 0.07, shade(TEAL, 0.86), 8);
  part.turn("white", { profile: [[R + 0.02, 18.9], [R + 0.02, 20.6]], arc: [51, 89], segs: 8, colour: WHITE });
  part.turn("white", { profile: [[0.001, 1.9], [R * 0.97, 1.7], [R, 1.55]], segs: 36, colour: "#55524d" });
  part.turn("white", { profile: [[R, top], [0.001, top + 0.001]], segs: 36, colour: "#7f8784" });
  bell(part, [0, 0], 0, 0.72, 2.2, BELL, 28);
  for (const az of [70, 250]) {
    const [x, , z] = polar(0.98, 0, az);
    bell(part, [x, z], 0.75, 0.13, 0.95, BELL, 10);
  }
}

function motor(part: Part): void {
  const r = 0.508;
  part.turn("white", { profile: [[r, 0.95], [r, 11.35], [0.1, 12.88], [0.06, 12.96], [0.001, 13]], segs: 28, colour: WHITE });
  for (const y of [1, 1.7, 6.2, 11.35]) ridge(part, r, y, 0.035, 0.02, shade(WHITE, 0.86));
  // one model stands in all nine places, so it has no side
  part.turn("white", { profile: [[0.36, 0], [0.33, 0.12], [0.24, 0.45], [0.2, 0.7], [0.3, 0.95], [r, 0.95]], segs: 24, colour: (_, y) => (y > 0.9 ? "#8a8984" : "#4d4a48") });
  part.turn("white", { profile: [[0.001, 0.5], [0.2, 0.45], [0.36, 0]], segs: 20, colour: "#1d1a19" });
}

function interstage(part: Part): void {
  const top = 4.312;
  part.turn("white", { profile: [[R, 0], [R, top], [R * 0.985, top], [R * 0.985, 0.02]], segs: 48, colour: TEAL });
  flutes(part, R + 0.012, 0.55, R + 0.012, 2.35, 48, shade(TEAL, 0.93));
  for (const y of [0.05, 0.5, 2.4, top - 0.05]) ridge(part, R, y, 0.04, 0.025, shade(TEAL, 0.82));
  part.boxes("white", R, 3.3, [60, 180, 300], 0.45, 0.5, 0.03, shade(TEAL, 0.86));
}

function second(part: Part): void {
  bell(part, [0, 0], 0.15, 0.84, 2.6, "#6b6360", 28);
  part.turn("white", { profile: [[0.3, 2.35], [0.86, 2.7], [0.86, 4], [0.6, 4.3]], segs: 40, colour: METAL });
  for (let i = 0; i < 4; i++) part.ball("bell", polar(0.8, 2.62, i * 90 + 45), 0.26, "#a5562c", 12);
  for (let i = 0; i < 12; i++) part.pipe("white", [polar(0.88, 3.2, i * 30), polar(1.14, 4.15, i * 30 + (i % 2 ? 14 : -14))], 0.03, "#d5d6d2", 4);
  part.turn("white", { profile: [[1.14, 4.12], [1.18, 4.12], [1.18, 4.32], [0.9, 4.34], [0.62, 5.4], [0.62, 6], [0.001, 6]], segs: 40, colour: "#3a4a48" });
  for (const az of [0, 72, 144, 216, 288]) part.boxes("white", 0.66, 4.85, [az], 0.34, 0.5, 0.18, "#c9cbc8");
}

function third(part: Part): void {
  const r = 1.245 / 2;
  part.turn("white", { profile: [[0.24, 0.5], [0.5, 0.62], [r, 0.95], [r, 1.45], [0.48, 1.85], [0.25, 2.01], [0.001, 2.032]], segs: 36, colour: "#b9bab4" });
  for (const y of [0.98, 1.42]) ridge(part, r, y, 0.03, 0.02, "#7f8280");
  bell(part, [0, 0], 0, 0.36, 0.72, "#3c3a3a", 24);
}

function fairing(part: Part): void {
  const r = 1.448;
  cover(part, [[R - 0.001, 0], [R - 0.001, 3.157], [r, 3.553], [r, 5.585], [1.22, 6.438], [0.635, 8.044], [0.52, 8.25], [0.3, 8.42], [0.12, 8.48], [0.001, 8.488]], [0.06, 1.05, 2.1, 3.157, 3.553, 4.2, 4.9, 5.585, 6.438]);
  flutes(part, r + 0.012, 3.62, r + 0.012, 5.5, 60, shade(WHITE, 0.95));
  part.boxes("white", R, 0.85, [44, 224], 0.46, 0.46, 0.025, shade(WHITE, 0.84));
}

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from photographs, and no flag, lettering or emblem is drawn.";
export const DELTA_II: readonly Detail[] = [
  { file: "delta-ii-first-stage", title: "First stage, Delta II", changes, make: first },
  { file: "delta-ii-motor", title: "GEM-40 motor, Delta II", changes, make: motor },
  { file: "delta-ii-interstage", title: "Interstage, Delta II", changes, make: interstage },
  { file: "delta-ii-second-stage", title: "Second stage, Delta II", changes, make: second },
  { file: "delta-ii-third-stage", title: "Star-48B third stage, Delta II", changes, make: third },
  { file: "delta-ii-fairing", title: "9.5-foot fairing, Delta II", changes, make: fairing },
];
