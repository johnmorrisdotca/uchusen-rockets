// JAXA's first cargo ship, HTV or Kounotori. The sizes are the dimensions table of JAXA's press kit for the first flight, read 2026-12-23.
import type { Figure, Variant } from "./types.ts";

const J = "jaxa-htv1-press-kit" as const;
const m = (value: number, source: Figure["source"], extra: Partial<Figure> = {}): Figure => ({ value, source, ...extra });

export const HTV_LONG = 9.8;
export const HTV_WIDE = 4.4;

export const HTV: Variant = {
  id: "htv",
  rocket: "htv",
  name: "HTV (Kounotori)",
  status: "flown",
  firstFlight: { value: "2009-09-10", source: "jaxa-htv1-launch", note: "17:01 UTC, which was 11 September in Japan." },
  slots: ["craft"],
  facts: {
    height: m(HTV_LONG, J, { note: "With the main thrusters.", others: [{ value: 10, source: "jaxa-htv-overview", note: "Approximate." }, { value: 9.2, source: "nasa-iss-guide-2015", note: "Close to the sum of the four modules without the thrusters." }] }),
    diameter: m(HTV_WIDE, J),
    parts: { craft: m(HTV_LONG, J) },
    engines: { craft: { value: "4 main thrusters, 28 small thrusters", source: J, note: "12 of the small ones are round the pressurized carrier." } },
    more: {
      dryMass: m(10500, J, { note: "Without cargo, in kilograms." }),
    },
    sizes: {
      "Pressurized carrier length": m(3.14, J),
      "Unpressurized carrier length": m(3.5, J),
      "Avionics module length": m(1.25, J),
      "Propulsion module length": m(1.27, J),
    },
  },
  note: "Kounotori in flight, the hatch up as it stood on its rocket: solar panels round one side, bare foil and the open cargo bay on the other, with the pallet inside. The length, the width and the four modules are JAXA's figures. The number of panels, the bay's opening, the pallet, the thrusters' places and all the paint are judged from NASA's photographs, most of them of the fifth ship. No name, flag or mark is drawn.",
};

export const HTV_VARIANTS: readonly Variant[] = [HTV];
