// The Pegasus XL, from the maker's own guide: a figure of its stations, from the nozzle to the nose, and a table of its motors.
import type { Figure, Variant } from "./types.ts";

const G = "northrop-grumman-pegasus-guide" as const;
const W = "wikipedia-pegasus" as const;
const m = (value: number, extra: Partial<Figure> = {}): Figure => ({ value, source: G, ...extra });
const said = (value: string, extra: Partial<Figure<string>> = {}): Figure<string> => ({ value, source: G, ...extra });

export const PEGASUS_SECOND_DIAMETER = m(1.27, { note: "The rocket, in the figure of its stations.", others: [{ value: 1.28, source: "northrop-grumman-pegasus-guide", note: "The motor, in the guide's table." }] });
export const PEGASUS_THIRD_DIAMETER = m(0.97, { note: "The motor." });

export const PEGASUS_VARIANTS: readonly Variant[] = [
  {
    id: "pegasus-xl",
    rocket: "pegasus",
    name: "Pegasus XL",
    status: "flown",
    firstFlight: said("1994-06-27", { source: W, note: "The XL's first flight, which failed. The first Pegasus flew on 1990-04-05." }),
    slots: ["first-stage", "adapter", "second-stage", "third-stage", "fairing"],
    note: "A winged rocket that an aircraft carries up and drops: it falls for five seconds and then lights its first stage. It is drawn standing on its nozzle, like the others here, with its wing and three fins and without the aircraft. Its lengths are the guide's stations. The wing's and the fins' outlines are read from the guide's three views. The nozzles' size, the hidden stages' small parts and the paint are judged from photographs. No name, flag or mark is drawn.",
    facts: {
      height: m(16.939, { note: "The figure's total length. The guide's text rounds it to 16.9 m.", others: [{ value: 17.6, source: W, note: "The article's length of the XL." }] }),
      diameter: m(1.27),
      parts: {
        "first-stage": m(9.535, { note: "From the nozzle to where it first parts, station 1000.5. The motor alone is 10.27 m." }),
        adapter: m(0.805, { note: "The ring between the first and the second separation, stations 1000.5 and 1081." }),
        "second-stage": m(3.11, { note: "The Orion 50 XL motor." }),
        "third-stage": m(1.899, { note: "The Orion 38 motor, 1.34 m, and the avionics structure on it, 22 inches." }),
        fairing: m(4.413, { note: "From its separation plane, station 1299.7, to the nose at 1741." }),
      },
      engines: { "first-stage": said("1 Orion 50S XL solid motor"), "second-stage": said("1 Orion 50 XL solid motor"), "third-stage": said("1 Orion 38 solid motor") },
      more: { wingSpan: m(6.706) },
    },
  },
];
