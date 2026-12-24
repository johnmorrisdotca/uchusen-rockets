// Saturn IB as NASA's Skylab flight manual gives it: every length is worked from the stations of its figure 1-1, in inches, and the widths are the figure's. The Apollo spacecraft on top is the Saturn V entry's, not a second drawing.
import { blank, type Figure, type Variant } from "./types.ts";

const S = "nasa-saturn-ib-manual" as const;
const m = (value: number, extra: Partial<Figure> = {}): Figure => ({ value, source: S, ...extra });
const said = (value: string, extra: Partial<Figure<string>> = {}): Figure<string> => ({ value, source: S, ...extra });

export const SATURN_IB_VARIANTS: readonly Variant[] = [
  {
    id: "skylab",
    rocket: "saturn-ib",
    name: "Saturn IB (Skylab)",
    status: "flown",
    firstFlight: { value: "1966-02-26", source: "wikipedia-saturn-ib", note: "AS-201, uncrewed. The Skylab form drawn here flew in 1973, and the last one in 1975 for Apollo-Soyuz." },
    slots: ["first-stage", "second-stage", "adapter", "service-module", "capsule", "escape-tower"],
    note: "The rocket that took three crews to Skylab. Its lengths are worked from the stations in NASA's flight manual for these flights. The interstage stays on the first stage when the stages part, so it is drawn with it. The adapter, the Apollo spacecraft and its escape tower are the Saturn V entry's own parts, which come to 3 cm less than the manual's stations. The black and white paint and the small parts are judged from photographs. No flag or lettering is drawn.",
    facts: {
      height: m(68.12, { note: "Station 0 to 2681.859 inches, with the Apollo spacecraft and its escape tower." }),
      diameter: m(6.61, { note: "21.7 feet, the second stage. The first stage is 21.4 feet across its tanks and 22.8 feet across its tail, and 40.7 feet across its fins." }),
      parts: {
        "first-stage": m(30.14, { note: "To station 1186.804, where the stages part, with the interstage. The S-IB alone is 80.2 feet, 24.44 m." }),
        "second-stage": blank("The S-IVB is 12.09 m from station 1186.804 to 1662.859 of the flight manual. It is drawn with its engine, which hangs 5.6 m below that inside the interstage.", "12.09 m without its engine"),
        adapter: m(9.45, { note: "The instrument unit and the spacecraft's adapter, station 1662.859 to 2034.859." }),
        "service-module": m(7.49, { source: "wikipedia-apollo-csm", note: "24 feet 7 inches with its engine's nozzle, which nests in the adapter; 14 feet 10 inches without." }),
        capsule: m(3.48, { source: "wikipedia-apollo-csm", note: "11 feet 5 inches, with its docking probe and heat shield." }),
        "escape-tower": blank("The manual gives the stations of its ends but not where the drawn part begins: it is the Saturn V entry's."),
      },
      engines: { "first-stage": said("8 H-1"), "second-stage": said("1 J-2"), "service-module": { value: "1 service propulsion engine", source: "wikipedia-apollo-csm" } },
      more: {},
      sizes: { "First stage across its tanks": m(6.52, { note: "21.4 feet." }), "First stage across its fins": m(12.41, { note: "40.7 feet." }) },
    },
  },
];
