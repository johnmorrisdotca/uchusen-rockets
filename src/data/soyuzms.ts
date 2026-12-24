// The Soyuz MS crew ship. The sizes are the Soyuz page of NASA's ISS Utilization Guide of 2015, one year before the MS flew: the MS changed the antennas, the solar cells and the electronics, and kept the hull. The guide's side drawing gives the heights of the modules. Read 2026-12-23.
import type { Figure, Variant } from "./types.ts";

const N = "nasa-iss-guide-2015" as const;
const M = "nasa-sp-4225" as const;
const m = (value: number, source: Figure["source"], extra: Partial<Figure> = {}): Figure => ({ value, source, ...extra });

export const SOYUZ_MS_LONG = 7;
export const SOYUZ_MS_WIDE = 2.72;
export const SOYUZ_MS_CABIN = 2.2;
export const SOYUZ_MS_SPAN = 10.6;

export const SOYUZ_MS: Variant = {
  id: "soyuz-ms",
  rocket: "soyuz-ms",
  name: "Soyuz MS",
  status: "flown",
  firstFlight: { value: "2016-07-07", source: "russianspaceweb-soyuz-ms", note: "Soyuz MS-01, with a crew of three." },
  slots: ["craft"],
  facts: {
    height: m(SOYUZ_MS_LONG, N, { note: "7 m, for the Soyuz that flies to the station. In the guide's side drawing this is the hull from the skirt to the docking ring, without the probe.", others: [{ value: 6.98, source: M, note: "Soyuz-TM, the form of 1986." }] }),
    diameter: m(SOYUZ_MS_WIDE, M, { note: "Soyuz-TM's largest diameter, at the skirt. The guide of 2015 rounds it to 2.7 m." }),
    parts: { craft: m(SOYUZ_MS_LONG, N, { note: "Without the docking probe." }) },
    engines: {},
    more: {
      mass: m(7190, N, { note: "Launch mass in kilograms, in the guide of 2015." }),
      cabinDiameter: m(SOYUZ_MS_CABIN, N, { note: "The orbital module and the descent module." }),
    },
    sizes: {
      "Span with solar wings": m(SOYUZ_MS_SPAN, N),
    },
  },
  note: "Soyuz MS in flight, its docking probe out. The length, the widths and the span are NASA's figures for the Soyuz just before the MS, whose hull is the same. The heights of the three modules and the probe are measured on NASA's side drawing. The wings' width, the antennas, the windows, the periscope and all the paint are judged from NASA's photographs of MS ships. No name, flag or mark is drawn.",
};

export const SOYUZ_MS_VARIANTS: readonly Variant[] = [SOYUZ_MS];
