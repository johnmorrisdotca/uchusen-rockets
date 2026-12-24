// Energia: its height, its width and its two kinds of block, as the Buran-Energia site's table of the rocket gives them.
import type { Figure, Variant } from "./types.ts";

const B = "buran-energia-table" as const;
const Z = "russianspaceweb-energia" as const;
const m = (value: number, extra: Partial<Figure> = {}): Figure => ({ value, source: B, ...extra });
const said = (value: string, extra: Partial<Figure<string>> = {}): Figure<string> => ({ value, source: B, ...extra });
const BOOSTER = m(39.46, { note: "Block A, one of four, 3.92 m across.", others: [{ value: 40, source: Z, note: "Its rounded length." }] });

export const ENERGIA_BOOSTER_DIAMETER = m(3.92);
export const ENERGIA_CORE_DIAMETER = m(7.75);

export const ENERGIA_VARIANTS: readonly Variant[] = [
  {
    id: "energia",
    rocket: "energia",
    name: "Energia",
    status: "flown",
    firstFlight: { value: "1987-05-15", source: "wikipedia-energia", note: "With Polyus on its side. Its second and last flight, on 1988-11-15, carried Buran." },
    slots: ["first-stage", "booster-1", "booster-2", "booster-3", "booster-4"],
    note: "The core and its four boosters, two on each side. It carried its load on its back, where Buran or a cargo container stood: that place is empty here. All eight engines burn from the ground, and each booster's one engine has four nozzles. Where the boosters stand, their slanted tops, the covers over their parachutes, the core's nose and the paint are judged from photographs and drawings. No name or mark is drawn.",
    facts: {
      height: m(58.765),
      diameter: m(17.65, { note: "Over the boosters. The core is 7.75 m." }),
      parts: { "first-stage": m(58.765, { note: "Block Ts, the core, which the table counts as the second stage. It burns from the ground with the boosters." }), "booster-1": BOOSTER, "booster-2": BOOSTER, "booster-3": BOOSTER, "booster-4": BOOSTER },
      engines: { "first-stage": said("4 RD-0120"), "booster-1": said("1 RD-170"), "booster-2": said("1 RD-170"), "booster-3": said("1 RD-170"), "booster-4": said("1 RD-170") },
      more: {},
    },
  },
];
