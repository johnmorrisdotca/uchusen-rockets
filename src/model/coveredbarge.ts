// You'll Thank Me Later, the barge that takes Starships and boosters from Texas to Florida under a white cover. Its length and width are sourced; the cover and the rest are measured from two photographs at once, one from each side. Its stern is known only from a distant photograph, as one dark wall.
// No name or mark is drawn. The part's axis is the middle of the barge, y = 0 is the keel, +x is the bow and +z the starboard side.
import { beam } from "./droneship.ts";
import { cyl, span } from "./fleet/solids.ts";
import type { MaterialName } from "./materials.ts";
import type { Frame, Piece } from "./pieces.ts";

type Point = readonly [number, number];
const SIDES = [1, -1] as const;
const DEPTH = 4.88;
/** Heights are measured from the water, 3.74 m under the deck. */
const WATER = DEPTH - 3.74;
export const COVERED_BARGE = { length: 79.25, beam: 21.95, top: WATER + 20.6 };
const L = COVERED_BARGE.length / 2;
const W = COVERED_BARGE.beam / 2;
const WALL = 10.7;
const y = (over: number): number => WATER + over;

/** A slice of the cover, seen along the barge: straight walls to `spring` and an arch over them to `ridge`. */
const slice = (material: MaterialName, x0: number, x1: number, from: number, spring: number, ridge: number, by = 0): Piece => {
  const arch = Array.from({ length: 25 }, (_, i): Point => [(WALL + by) * Math.cos((i / 24) * Math.PI), y(spring) + (ridge - spring + by) * Math.sin((i / 24) * Math.PI)]);
  const frame: Frame = { o: [(x0 + x1) / 2, 0, 0], u: [0, 0, 1], v: [0, 1, 0], w: [1, 0, 0] };
  return { kind: "plate", material, frame, outline: from < spring ? [[-WALL - by, y(from)], [WALL + by, y(from)], ...arch] : arch, thickness: x1 - x0, plain: true };
};

/** The hull from the side, between two heights: an upright stern and a bow raked up from the water. */
const hull = (material: MaterialName, y0: number, y1: number): Piece => {
  const bow = (at: number): number => Math.min(L, 30.3 + (at / (DEPTH - 0.7)) * (L - 30.3));
  const top: Point[] = y1 > DEPTH - 0.7 ? [[L, DEPTH - 0.7], [L, y1]] : [[bow(y1), y1]];
  return { kind: "plate", material, frame: { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, outline: [[-L, y0], [bow(y0), y0], ...top, [-L, y1]], thickness: W * 2, plain: material === "ship-red" };
};

export function coveredBarge(): Piece[] {
  const out: Piece[] = [
    hull("ship-red", 0, WATER + 0.1),
    hull("hull-ink", WATER + 0.1, DEPTH),
    span("deck-worn", 38.2, L - 0.1, DEPTH, DEPTH + 0.05, -W + 0.1, W - 0.1),
    // the dark wall that the cover stands on goes round three sides, flush with the hull
    span("hull-ink", 37.9, 38.2, DEPTH, y(6.4), -W, W, true),
    slice("hull-white-worn", -38.7, 33.1, 3.8, 13.4, 13.4 + 0.02),
    slice("blanket", -38.7, 33.1, 13.4, 13.4, 19, 0.04),
    slice("hull-white-worn", 33.1, 38, 3.8, 13.6, 13.6 + 0.02),
    slice("blanket", 33.1, 38, 13.6, 13.6, 17.6),
    // the tall wall across the stern, dark on its after side
    span("blanket", -39.35, -38.7, y(6.4), y(20.6), -W, W, true),
    span("hull-black", -L, -39.35, DEPTH, y(20.45), -W + 0.15, W - 0.15, true),
  ];
  // the seams between the sheets, and a wider one amidships
  for (const x of [26, 19.8, 13.5, 9.5, 3.4, -8.5, -14.6, -20.7, -27.1, -32.9]) out.push(slice("hull-white-worn", x - 0.06, x + 0.06, 3.8, 13.4, 19, 0.09));
  out.push(slice("blanket", -3.2, -2.8, 3.8, 13.4, 19, 0.16), slice("blanket", 32.9, 33.15, 3.8, 13.4, 19, 0.1), slice("blanket", 37.85, 38.05, 3.8, 13.6, 17.6, 0.08));
  for (const s of SIDES) {
    out.push(span("hull-ink", -L, 38.2, DEPTH, y(6.4), s * (W - 0.15) - 0.15, s * (W - 0.15) + 0.15, true));
    out.push(span("blanket", -38.7, 38.1, y(6.4), y(6.75), s * 10.85 - 0.08, s * 10.85 + 0.08));
    // the windows, in two panes each
    for (const [x, at, wide, tall] of [[23.3, 12.7, 2.4, 1.2], [7.6, 12.7, 2.4, 1.2], [-10.5, 12.7, 2.4, 1.2], [-29.5, 12.7, 2.4, 1.2], [34.9, 10.3, 1.9, 1.25]] as const)
      for (const half of SIDES) out.push(span("dark", x + half * wide * 0.25 - wide * 0.235, x + half * wide * 0.25 + wide * 0.235, y(at - tall / 2), y(at + tall / 2), s * WALL - 0.16, s * WALL + 0.16));
    // a brace on each side holds the tall wall
    out.push(beam("hull-black", [-38.9, y(19.9), s * (W - 0.1)], [-26.5, y(13.35), s * (WALL + 0.12)], 0.26, true));
    out.push(cyl("hull-black", [-L - 0.1, s * (W - 1.2)], 0.45, y(1.6), y(3.6), 14));
    for (const x of [38.6, 39.2]) out.push(cyl("hull-black", [x, s * 8.4], 0.2, DEPTH, DEPTH + 0.8, 10));
    for (const z of [1.6, 4.8, 8]) out.push(beam("blanket", [-38.8, y(20.4), s * z], [-35.4, y(13.4 + 5.6 * Math.sqrt(1 - (z / WALL) ** 2)), s * z], 0.16));
  }
  // the lamp on its leaning post at the bow
  out.push(beam("hull-black", [38.6, DEPTH, 0], [39.8, y(6.9), 0], 0.2, true), beam("hull-black", [38.1, y(6.5), 0], [39.8, y(6.9), 0], 0.14), beam("hull-black", [39.75, y(6.9), 0], [39.75, y(9.1), 0], 0.1), cyl("hull-black", [39.75, 0], 0.22, y(8.5), y(9), 10));
  return out;
}
