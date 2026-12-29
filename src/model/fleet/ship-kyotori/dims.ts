// Kyotori's sizes in metres and counts, with no drawing code: the geometry is built from them, and so are the masses in performance.ts, which the journey reads. Pure: no three.js and no DOM.
import type { QuarterKind } from "./quarters.ts";

/** A quarter's tower: its radius, its decks and a deck's height, and the sides of its shell. */
export const TOWER = { r: 9.5, floors: 8, fh: 3.1, sides: 16 } as const;
export const TOWER_H = TOWER.floors * TOWER.fh;

export const STATION = { y: 362, hubR: 19, hubHalf: 15, base: 62, rim: 60, kinds: ["control", "lab", "observatory", "engineering"] as readonly QuarterKind[] } as const;

/** A ship's tank bouquet: three long framed tanks close in and four shorter ones outside them. */
export const TANKS = [{ count: 3, r: 4.5, length: 60 }, { count: 4, r: 3.6, length: 44 }] as const;

/** The truss shaft of each hull, metres. */
export const TRUSS = { long: 188, runner: 144 } as const;

export const BOW = { height: 36, diameter: 16 } as const;
