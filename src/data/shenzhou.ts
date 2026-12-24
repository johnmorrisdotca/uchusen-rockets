// Shenzhou, China's crew ship, in the form with a docking ring that has flown since 2011. No page of the agency that was read gives its sizes, so the whole length and width are those of China's state broadcaster, and the modules' widths are those released in 2002. Read 2026-12-23.
import type { Figure, Variant } from "./types.ts";

const H = "huanqiu-shenzhou" as const;
const P = "pietrobon-shenzhou" as const;
const m = (value: number, source: Figure["source"], extra: Partial<Figure> = {}): Figure => ({ value, source, ...extra });

export const SHENZHOU_LONG = 9;
export const SHENZHOU_WIDE = 2.8;
export const SHENZHOU_CABIN = 2.25;
export const SHENZHOU_SPAN = 17;

export const SHENZHOU: Variant = {
  id: "shenzhou",
  rocket: "shenzhou",
  name: "Shenzhou 神舟",
  status: "flown",
  firstFlight: { value: "2011-10-31", source: "space40-2011-063a", note: "Shenzhou 8, with nobody aboard, the first to dock with another craft. Shenzhou 1 flew on 19 November 1999, and Shenzhou 5 took the first crew up on 15 October 2003." },
  slots: ["craft"],
  facts: {
    height: m(SHENZHOU_LONG, H, { note: "\"9 metres high\". Drawn from the engines to the tips of the docking ring's petals.", others: [{ value: 9.25, source: "wikipedia-shenzhou", note: "Its infobox." }] }),
    diameter: m(SHENZHOU_WIDE, H, { note: "The largest diameter, at the skirt." }),
    parts: { craft: m(SHENZHOU_LONG, H) },
    engines: {},
    more: {
      mass: m(8082, "space40-2011-063a", { note: "Shenzhou 8's mass in kilograms." }),
      orbitalModuleDiameter: m(SHENZHOU_CABIN, P),
      descentModuleDiameter: m(2.5, P, { note: "The largest, at the heat shield." }),
      wingsArea: m(24, P, { note: "Square metres, the two wings of the propulsion module." }),
    },
    sizes: {
      "Span with solar wings": m(SHENZHOU_SPAN, "wikipedia-shenzhou", { note: "The agency's photograph of 2023 agrees with it: the wings are as long against the skirt there." }),
    },
  },
  note: "Shenzhou in flight, as it flies to the Tiangong station: the orbital module with its docking ring in front, the descent module, and the propulsion module with two wings. The whole length and width are the state broadcaster's round figures, and the span is Wikipedia's. The heights of the three modules, the wings' place and the fittings are measured on the agency's photograph of the station of October 2023 and on its picture of the ship. No name, flag or mark is drawn.",
};

export const SHENZHOU_VARIANTS: readonly Variant[] = [SHENZHOU];
