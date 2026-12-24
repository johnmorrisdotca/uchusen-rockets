// Cygnus in its enhanced form. The height, the mass and the volume are Northrop Grumman's mission profile for NG-21, and the width NASA's ISS Utilization Guide of 2015. Read 2026-12-23.
import type { Figure, Variant } from "./types.ts";

const G = "northrop-ng21" as const;
const N = "nasa-iss-guide-2015" as const;
const m = (value: number, source: Figure["source"], extra: Partial<Figure> = {}): Figure => ({ value, source, ...extra });

export const CYGNUS_LONG = 6.39;
export const CYGNUS_WIDE = 3.05;

export const CYGNUS: Variant = {
  id: "cygnus",
  rocket: "cygnus",
  name: "Cygnus (enhanced)",
  status: "flown",
  firstFlight: { value: "2015-12-06", source: "nssdca-cygnus-crs4", note: "The first of the enhanced form, on an Atlas V." },
  slots: ["craft"],
  facts: {
    height: m(CYGNUS_LONG, G, { note: "21 feet, the cargo module and the service module together." }),
    diameter: m(CYGNUS_WIDE, N, { note: "Without the solar arrays." }),
    parts: { craft: m(CYGNUS_LONG, G) },
    engines: { craft: { value: null, source: null, note: "The maker's papers read here do not name its engine." } },
    more: {
      mass: m(8455, G, { note: "Launch mass in kilograms." }),
      volume: m(27, G, { note: "Cubic metres under pressure." }),
    },
  },
  note: "The longer Cygnus in flight, its two round solar arrays open. The height is Northrop Grumman's and the width NASA's. The arrays' maker says only that they are more than 11 feet across: here they are 3.7 m, measured against the hull on NASA's photographs, as are the join of the two modules, the bands of the cargo module and all the paint. No name, flag or mark is drawn.",
};

export const CYGNUS_VARIANTS: readonly Variant[] = [CYGNUS];
