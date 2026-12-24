// ESA's Automated Transfer Vehicle. The sizes and the first flight are ESA's own page, read 2026-12-23; the length with the probe out and the engines are NASA's ISS Utilization Guide of 2015.
import type { Figure, Variant } from "./types.ts";

const E = "esa-atv" as const;
const N = "nasa-iss-guide-2015" as const;
const m = (value: number, source: Figure["source"], extra: Partial<Figure> = {}): Figure => ({ value, source, ...extra });

export const ATV_LONG = 9.794;
export const ATV_OUT = 10.3;
export const ATV_WIDE = 4.48;
export const ATV_SPAN = 22.281;

export const ATV: Variant = {
  id: "atv",
  rocket: "atv",
  name: "ATV",
  status: "flown",
  firstFlight: { value: "2008-03-09", source: E, note: "The first of five, named after Jules Verne." },
  slots: ["craft"],
  facts: {
    height: m(ATV_LONG, E, { note: "With the docking probe in.", others: [{ value: ATV_OUT, source: N, note: "Drawn with the probe out this far." }] }),
    diameter: m(ATV_WIDE, E),
    parts: { craft: m(ATV_LONG, E, { note: "With the docking probe in." }) },
    engines: { craft: { value: "4 main engines, 20 attitude engines", source: N } },
    more: {
      mass: m(19357, E, { note: "Mass at launch in kilograms." }),
      cargo: m(7667, E, { note: "Cargo upload capacity in kilograms." }),
    },
    sizes: {
      "Span with solar wings": m(ATV_SPAN, E),
    },
  },
  note: "Europe's cargo ship in flight, its docking probe out and its four solar wings open. The length, the width and the span are ESA's. The heights of its bands, the wings' width and places, the antenna and all the paint are judged from NASA's photographs of the ships at the station. The wings turned to follow the Sun; here they stand halfway between the front and one side. No name, flag or mark is drawn.",
};

export const ATV_VARIANTS: readonly Variant[] = [ATV];
