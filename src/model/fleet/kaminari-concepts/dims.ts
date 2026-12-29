// The three concepts' numbers in metres and counts, with no drawing code: the geometry is built from them, and so are the masses in specs.ts, which the journey reads. Pure: no three.js and no DOM.
import type { ThrusterRing } from "./drive.ts";

/** Concept A's numbers, metres: where each station starts, tail to bow. */
export const A = {
  plane: 12,
  deck: [12, 14.5],
  bay: [14.5, 40],
  roof: [40, 44],
  coil: { y: [44, 104], r: 7.5, rings: 12 },
  reactors: { y: 106, rows: 3, count: 4, r: 17 },
  shield: { y: [154, 180], rBack: 28, rFront: 12 },
  truss: { half: 12, bay: 24, y: [180, 1692] },
  fins: { y: [200, 500], r0: 13.5, reach: 78, bays: 5 },
  quiver: { y: 520, pitch: 96, count: 6, tank: { count: 8, ringR: 27, tankR: 9, length: 80 } },
  cargo: { y: 1112, pitch: 44, rings: 8, count: 8, ringR: 33 },
  carousel: { y: [1488, 1612], ringR: 118, drumR: 14, drumL: 54, count: 6, hub: 15 },
  bow: { y: 1692 },
  length: 1818,
} as const;

/** The thrusters: one on the axis, six round it and twelve round those, 19 in all. */
export const THRUSTERS: readonly ThrusterRing[] = [{ count: 12, r: 28, s: 2.0 }, { count: 6, r: 12.5, s: 1.7, start: 30 }, { count: 1, r: 0, s: 1.7 }];

/** The hull's numbers, metres. */
export const B = {
  H: 48,
  y0: 64,
  yNose: 1560,
  length: 1700,
  w0: 82,
  w1: 20,
  rib: 30,
  tank: { R: 9, L: 84, pitch: 90, y: 130, groups: 8 },
  cargo: { y: 946, cells: 3, deep: 82 },
  gallery: [1236, 1500] as const,
  plated: [1192, 1560] as const,
  reactors: { y: 70, rows: 3, cols: 8, pitch: 18 },
  grid: { cols: 9, rows: [-15, 0, 15], pitch: 16, s: 1.4, plane: 46 },
} as const;

/** Half the width of the hull at y, metres: the plan is a wedge. */
export const halfWidth = (y: number): number => (y >= B.yNose ? Math.max(4, B.w1 - ((y - B.yNose) / (B.length - B.yNose)) * (B.w1 - 4)) : B.w0 + ((y - B.y0) * (B.w1 - B.w0)) / (B.yNose - B.y0));

/** How many tanks stand across the hull at y, and in how many layers. */
export const tanksAcross = (y: number): number => Math.max(1, Math.floor((2 * halfWidth(y) * 0.78) / 21));

/** How many containers stand across the hull in a row of the cargo cell starting at y. */
export const containersAcross = (y: number): number => Math.max(1, Math.floor((2 * halfWidth(y) * 0.8) / 24));

export const C = {
  centre: { s: 3.2, plane: 40 },
  pod: { r: 62, plane: 22, s: 1.5, hex: 11.5 },
  coil: { y: [46, 150] as const, r: 14, rings: 10 },
  reactors: { y: 152, rows: 2, count: 4, r: 25 },
  shield: { y: [186, 214] as const, rBack: 34, rFront: 14 },
  truss: { half: 18, bay: 36, y: [214, 1510] as const },
  barrels: { y: [250, 392], count: 6, ringR: 40, R: 15, L: 110 },
  craft: { rKeel: 34, slots: [{ az: 0, y: 560, ship: "miyamoto" }, { az: 180, y: 560, ship: "ariake" }, { az: 90, y: 980, ship: "miyamoto" }, { az: 270, y: 980, ship: "ariake" }] as const },
  ring: { scale: 0.62, y: [1380, 1430] as const },
  bow: { y: 1510 },
  length: 1790,
} as const;

/** The standard conceptual density of a propellant mix in the tanks, tonnes a cubic metre (a dense solid-hydrogen and deuterium slush with a metal-hydride carrier: 0.85, as the shipped design's tanks hold). */
export const PROPELLANT_T_PER_M3 = 0.85;

/** How many tonnes a cylindrical tank with domed ends holds: the straight part plus two 2:1 domes. */
export const tankVolumeM3 = (r: number, length: number): number => Math.PI * r * r * (length - r) + (2 * Math.PI * r * r * r) / 3;
