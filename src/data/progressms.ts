// The Progress MS cargo ship. The sizes are the Progress page of NASA's ISS Utilization Guide of 2015, the year the MS first flew, and the module widths NASA SP-4225. Read 2026-12-23.
import type { Figure, Variant } from "./types.ts";

const N = "nasa-iss-guide-2015" as const;
const M = "nasa-sp-4225" as const;
const m = (value: number, source: Figure["source"], extra: Partial<Figure> = {}): Figure => ({ value, source, ...extra });

export const PROGRESS_MS_LONG = 7.4;
export const PROGRESS_MS_WIDE = 2.72;
export const PROGRESS_MS_CARGO = 2.2;
export const PROGRESS_MS_SPAN = 10.7;

export const PROGRESS_MS: Variant = {
  id: "progress-ms",
  rocket: "progress-ms",
  name: "Progress MS",
  status: "flown",
  firstFlight: { value: "2015-12-21", source: "russianspaceweb-progress-ms", note: "Progress MS-01." },
  slots: ["craft"],
  facts: {
    height: m(PROGRESS_MS_LONG, N, { note: "Drawn as the hull without the docking probe, as on the Soyuz page's drawing.", others: [{ value: 7.23, source: M, note: "Progress-M, the form of 1989." }] }),
    diameter: m(PROGRESS_MS_WIDE, M, { note: "Progress-M's largest diameter, at the skirt. The guide of 2015 rounds it to 2.7 m." }),
    parts: { craft: m(PROGRESS_MS_LONG, N, { note: "Without the docking probe." }) },
    engines: { craft: { value: "Main engine, 2942 N", source: N } },
    more: {
      mass: m(7440, N, { note: "Launch mass in kilograms." }),
      cargo: m(2250, N, { note: "Cargo upload capacity in kilograms." }),
      cargoModuleDiameter: m(PROGRESS_MS_CARGO, M, { note: "Progress-M's cargo modules." }),
    },
    sizes: {
      "Span with solar wings": m(PROGRESS_MS_SPAN, N),
    },
  },
  note: "Progress MS in flight, its docking probe out: the cargo module in front, the tanks for the station's fuel behind it, and the same engine section as Soyuz. The length and the span are NASA's figures of 2015, and the widths are NASA's for Progress-M. The heights of the three modules, the wings' width, the antennas and all the paint are judged from NASA's photographs of MS ships. No name, flag or mark is drawn.",
};

export const PROGRESS_MS_VARIANTS: readonly Variant[] = [PROGRESS_MS];
