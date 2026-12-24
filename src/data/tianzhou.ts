// Tianzhou, China's cargo ship. The length and the width are given alike by the export company of its maker's group and by China's state broadcaster, which adds the span and the propulsion module's width. Read 2026-12-23.
import type { Figure, Variant } from "./types.ts";

const C = "cgtn-tianzhou-2" as const;
const G = "cgwic-tianzhou-1" as const;
const m = (value: number, source: Figure["source"], extra: Partial<Figure> = {}): Figure => ({ value, source, ...extra });

export const TIANZHOU_LONG = 10.6;
export const TIANZHOU_WIDE = 3.35;
export const TIANZHOU_TAIL = 2.8;
export const TIANZHOU_SPAN = 14.9;

export const TIANZHOU: Variant = {
  id: "tianzhou",
  rocket: "tianzhou",
  name: "Tianzhou 天舟",
  status: "flown",
  firstFlight: { value: "2017-04-20", source: G, note: "Tianzhou 1, to the space laboratory Tiangong-2. Tianzhou 2 was the first to supply the Tiangong station, in May 2021." },
  slots: ["craft"],
  facts: {
    height: m(TIANZHOU_LONG, G),
    diameter: m(TIANZHOU_WIDE, G, { note: "The cargo module." }),
    parts: { craft: m(TIANZHOU_LONG, G) },
    engines: {},
    more: {
      mass: m(13500, C, { note: "The most it weighs at launch, in kilograms." }),
      cargo: m(6900, C, { note: "The most it carries, in kilograms: Tianzhou 2." }),
      propulsionModuleDiameter: m(TIANZHOU_TAIL, C),
      cargoVolume: m(40, C, { note: "About 40 cubic metres." }),
    },
    sizes: {
      "Span with solar wings": m(TIANZHOU_SPAN, C),
    },
  },
  note: "Tianzhou in flight, in the form that flew to the Tiangong station from 2021: the cargo module in front with its docking ring, and the narrower propulsion module with two wings of three panels. The length, the two widths and the span are sourced. Where one module ends, the wings' place, the antenna and the fittings are measured on the agency's photograph of the station of October 2023 and on its picture of the ship. No name, flag or mark is drawn.",
};

export const TIANZHOU_VARIANTS: readonly Variant[] = [TIANZHOU];
