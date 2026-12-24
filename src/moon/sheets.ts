// The three sheets of heights round the place where Eagle landed, one inside the other. scripts/make-moon-ground.ts writes them, and the view and the landing read them. Pure.

/** Where the Apollo 11 lunar module stands, degrees (lroc-human-features). Heights and distances of the sheets are from there. */
export const EAGLE = { latitude: 0.67416, longitude: 23.47314 } as const;

export interface Sheet {
  name: "near" | "middle" | "wide";
  /** Metres from Eagle to its first dot, its north-west corner. */
  west: number;
  north: number;
  /** Dots along a row, and rows. */
  across: number;
  down: number;
  /** Metres between two dots, and metres of height in one step of its numbers. */
  step: number;
  unit: number;
}

/** Measured from orbit: the first two by a camera in stereo, the last by laser. */
export const SHEETS: readonly Sheet[] = [
  { name: "near", west: -512, north: 512, across: 768, down: 512, step: 2, unit: 0.05 },
  { name: "middle", west: -3072, north: 3584, across: 520, down: 896, step: 8, unit: 0.25 },
  { name: "wide", west: -30_720, north: 30_720, across: 256, down: 256, step: 240, unit: 0.5 },
];
