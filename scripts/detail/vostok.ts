// The Vostok-K in detail: the family's core and boosters from soyuz.ts with this rocket's lengths, the long open frame with Block E's engine in it, and the fairing with the round opening over the hatch, judged from photographs of the rocket shown in Moscow. No flag, no lettering, no emblem.
import { type Part, polar, shade } from "./kit.ts";
import { type Detail, LINE, WHITE } from "./paint.ts";
import { booster, core, type Family } from "./soyuz.ts";

const PAINT = "#c6c7c1";
const FAMILY: Omit<Family, "segs"> = { core: 28.75, boost: 19.8, open: 2.8, paint: PAINT, bands: WHITE, frame: "#7d8180" };
const R = 2.56 / 2;
const NEST = 1.7;
const BODY = 1.86;

/** Block E: the short tank ring over its one engine, which hangs in the frame below. */
function blockE(part: Part): void {
  const top = NEST + BODY;
  part.turn("white", { profile: [[R, NEST], [R, top - 0.12], [2.66 / 2, top - 0.06], [2.66 / 2, top]], segs: 40, rows: [NEST + 0.3], colour: (_, y) => (y < NEST + 0.3 ? "#2b2c30" : PAINT) });
  for (const y of [NEST + 0.3, NEST + 0.9, NEST + 1.5]) part.band("white", R, y - 0.03, y + 0.03, 0.03, shade(PAINT, 0.85), { segs: 40 });
  part.boxes("white", R, NEST + 1.2, [20, 65, 110, 155, 200, 245, 290, 335], 0.34, 0.3, 0.09, shade(PAINT, 1.05));
  part.boxes("white", R, NEST + 0.6, [40, 130, 220, 310], 0.22, 0.3, 0.12, shade(PAINT, 0.9));
  part.turn("bell", { profile: [[0.001, NEST - 0.35], [0.5, NEST - 0.3], [1.0, NEST - 0.08], [R * 0.98, NEST]], colour: "#8d8f8e", segs: 32 });
  part.turn("white", { profile: [[2.66 / 2, top], [0.001, top + 0.01]], colour: "#6d7071", segs: 32 });
  part.engine({ at: [0, 0], y: 0, exit: 0.46, length: 1.5, segs: 18, hoops: 2, colour: "#6b6056", inside: "#33292a", pump: false });
  for (const az of [45, 135, 225, 315]) part.pipe("bell", [polar(0.72, NEST - 0.1, az), polar(0.78, NEST - 0.62, az)], 0.05, "#6b6056", 8, 0.1);
}

/** The fairing: a straight barrel, a cone and a small pointed cap, with the round opening the cosmonaut's seat would leave through. */
function shroud(part: Part): void {
  const [r, low, high, cap] = [1.35, 4.45, 7.05, 7.75];
  part.turn("white", { profile: [[2.66 / 2, 0], [r, 0.08], [r, low], [0.36, high], [0.33, high + 0.05], [0.2, cap - 0.24], [0.001, cap]], segs: 48, step: 1.6, rows: [0.5], colour: (_, y) => (y > high ? shade(PAINT, 0.9) : PAINT) });
  for (const y of [0.5, 1.9, low]) part.seam(r, y, LINE, 0.035, { segs: 48 });
  part.seam(0.85, low + (r - 0.85) / ((r - 0.36) / (high - low)), LINE, 0.035, { segs: 40 });
  part.turn("white", { profile: [[1.3, 0.02], [0.001, 0.02]].map(([a, b]) => [a, b] as const).reverse(), colour: "#3b3d3f", segs: 32 });
  // the round opening, its rim and the hatch of the ball behind it
  const y = 3.25;
  part.pipe("white", [polar(r - 0.16, y, 0), polar(r + 0.07, y, 0)], 0.72, shade(PAINT, 0.82), 28);
  part.disc("bell", polar(r + 0.075, y, 0), [0, 0, 1], 0.62, "#8f9290", { sides: 28 });
  part.disc("bell", polar(r + 0.08, y, 0), [0, 0, 1], 0.62, "#2c2d30", { sides: 28, inner: 0.53 });
  for (let i = 0; i < 10; i++) part.disc("bell", [0.46 * Math.sin((i * Math.PI) / 5), y + 0.46 * Math.cos((i * Math.PI) / 5), r + 0.085], [0, 0, 1], 0.035, "#4a4c4d", { sides: 6 });
  for (const az of [70, 110, 250, 290]) part.tunnel("white", r, 0.2, r, low - 0.3, az, 0.12, 0.06, shade(PAINT, 0.94));
  part.boxes("white", r, 1.2, [30, 150, 210, 330], 0.4, 0.34, 0.06, shade(PAINT, 0.9));
}

const changes = "Made by this package's own code. No model was used. Its paint and small parts are judged from photographs, and no flag, lettering or emblem is drawn.";
export const VOSTOK: readonly Detail[] = [
  { file: "vostok-k-first-stage", title: "Block A, the core, Vostok-K", changes, make: (part) => core(part, { ...FAMILY, segs: [36, 12] }) },
  ...[45, 135, 225, 315].map((az, i) => ({ file: `vostok-k-booster-${i + 1}`, title: `Booster ${i + 1}, Vostok-K`, changes, make: booster(az, { ...FAMILY, segs: [24, 10] }) })),
  { file: "vostok-k-third-stage", title: "Block E, third stage, Vostok-K", changes, make: blockE },
  { file: "vostok-k-fairing", title: "Fairing, Vostok-K", changes, make: shroud },
];
