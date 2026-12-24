// The Atlas LV-3B with a Mercury spacecraft as its article gives it: the whole and the two widths. It gives no stage lengths, so the Atlas is what the whole leaves under the spacecraft, whose lengths are its own article's. The capsule and the escape tower are the parts already drawn for Mercury.
import { blank, type Figure, type Variant } from "./types.ts";

const S = "wikipedia-atlas-lv-3b" as const;
const SHIP = "wikipedia-mercury" as const;
const m = (value: number, source: Figure["source"], extra: Partial<Figure> = {}): Figure => ({ value, source, ...extra });

export const ATLAS_LV_3B_VARIANTS: readonly Variant[] = [
  {
    id: "mercury",
    rocket: "atlas-lv-3b",
    name: "Atlas LV-3B with Mercury",
    status: "flown",
    firstFlight: { value: "1960-07-29", source: S, note: "Mercury-Atlas 1, which failed. The first crewed flight was Friendship 7, on 1962-02-20." },
    slots: ["booster-section", "first-stage", "capsule", "escape-tower"],
    partIds: { capsule: "atlas-lv-3b-capsule", "escape-tower": "atlas-lv-3b-escape-tower" },
    note: "The rocket that put the first Americans in orbit. All its engines light on the ground; the two outer ones then drop off with their skirt and the middle one burns on, so it is called one and a half stages. The whole, with the spacecraft and its tower, is sourced. The Atlas is what the whole leaves after the spacecraft's 7.9 m, and where its cone and its booster section begin are judged from photographs, as are the engines' size, the side pods and the bare steel. No name or mark is drawn.",
    facts: {
      height: m(29.06, S, { note: "95.33 feet, with the spacecraft and its escape tower." }),
      diameter: m(3.05, S, { note: "10.0 feet. Over the two booster engines' fairings it is 16 feet." }),
      parts: {
        "booster-section": blank("No source read here gives its length: 4.3 m is drawn, judged from photographs."),
        "first-stage": blank("Not given: the 29.06 m leaves 21.16 m for the Atlas after the spacecraft's 7.9 m."),
        capsule: m(3.3, SHIP, { note: "10.8 feet, the spacecraft without its escape tower, from the spacecraft's own article." }),
        "escape-tower": blank("No source read here gives the tower's length: the spacecraft's article gives 7.9 m with the tower and 3.3 m without it, and their difference, 4.6 m, is drawn."),
      },
      engines: { "booster-section": { value: "2 XLR-89-5", source: S }, "first-stage": { value: "1 XLR-105-5", source: S, note: "And two small steering engines on its sides." } },
      more: {},
      sizes: { "Across the booster fairings": m(4.88, S, { note: "16 feet." }) },
    },
  },
];
