// Sierra Space's cargo spaceplane Dream Chaser with its cargo module Shooting Star, as the pair stands for launch. The sizes are NASA's of 9 May 2024, read 2026-12-23, in feet.
import type { Figure, Variant } from "./types.ts";

const N = "nasa-dream-chaser" as const;
const m = (value: number, source: Figure["source"], extra: Partial<Figure> = {}): Figure => ({ value, source, ...extra });

export const DREAM_CHASER_LONG = 9.14;
export const DREAM_CHASER_WIDE = 4.57;
export const SHOOTING_STAR_LONG = 4.57;
export const DREAM_CHASER_HIGH = 13.71;

export const DREAM_CHASER: Variant = {
  id: "dream-chaser",
  rocket: "dream-chaser",
  name: "Dream Chaser",
  status: "announced",
  firstFlight: { value: null, source: null, note: "Built and tested on the ground. It has not flown to orbit." },
  slots: ["craft"],
  facts: {
    height: m(DREAM_CHASER_HIGH, N, { note: "NASA's two lengths added: the 30-foot spaceplane on the 15-foot Shooting Star." }),
    diameter: m(DREAM_CHASER_WIDE, N, { note: "The spaceplane with its wings folded, 15 feet." }),
    parts: { craft: m(DREAM_CHASER_HIGH, N, { note: "NASA's two lengths added." }) },
    engines: { craft: { value: null, source: null, note: "No source read gives its engines." } },
    more: {
      cargo: m(3538, N, { note: "Kilograms planned for the first flight, 7,800 pounds." }),
    },
    sizes: {
      "Spaceplane length": m(DREAM_CHASER_LONG, N, { note: "30 feet." }),
      "Shooting Star length": m(SHOOTING_STAR_LONG, N, { note: "15 feet." }),
    },
  },
  note: "Dream Chaser on its cargo module Shooting Star, wings folded and solar arrays stowed, as the first one, Tenacity, stood in NASA's test hall in 2024. The three sizes are NASA's. The outline, the tiles, the wings' fold and every fitting are judged from NASA's photographs. Many of the belly's tiles were not fitted yet in 2024, and they are drawn dark all over, as on the craft that glided in 2017. No name, flag or mark is drawn.",
};

export const DREAM_CHASER_VARIANTS: readonly Variant[] = [DREAM_CHASER];
