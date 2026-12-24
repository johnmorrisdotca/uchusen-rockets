// The X-37B, the US Air Force's uncrewed spaceplane, built by Boeing. The sizes are the Air Force's own, in feet and inches, read 2026-12-23.
import type { Figure, Variant } from "./types.ts";

const D = "dvids-x-37b" as const;
const m = (value: number, source: Figure["source"], extra: Partial<Figure> = {}): Figure => ({ value, source, ...extra });

export const X_37B_LONG = 8.92;
export const X_37B_WIDE = 4.55;

export const X_37B: Variant = {
  id: "x-37b",
  rocket: "x-37b",
  name: "X-37B",
  status: "flown",
  firstFlight: { value: "2010-04-22", source: D, note: "OTV-1, on an Atlas V 501 from Cape Canaveral. It landed by itself at Vandenberg." },
  slots: ["craft"],
  facts: {
    height: m(X_37B_LONG, D, { note: "The spaceplane's length, 29 feet 3 inches, because it stands on its tail here as on its rocket." }),
    diameter: m(X_37B_WIDE, D, { note: "The wingspan, 14 feet 11 inches." }),
    parts: { craft: m(X_37B_LONG, D) },
    engines: { craft: { value: null, source: null, note: "One bell is seen in the photographs. The Air Force's sheet does not name its engine." } },
    more: {
      mass: m(4990, D, { note: "Its launch weight in kilograms, 11,000 pounds." }),
    },
    sizes: {
      "Height on its wheels": m(2.9, D, { note: "9 feet 6 inches." }),
    },
  },
  note: "The X-37B as it is in space with its cargo bay shut, standing on its tail. The length and the wingspan are the Air Force's. The outline of the body, the wings, the two tail fins and the flap, and where the dark tiles end, are measured on the Air Force's photographs of the landings of 2017 and 2019. The engine's bell is drawn to end at the sourced length. The solar array that it opens in space is not drawn, because no photograph that was read shows it. No name, flag or mark is drawn.",
};

export const X_37B_VARIANTS: readonly Variant[] = [X_37B];
