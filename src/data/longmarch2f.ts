// The Long March 2F in the form that carries a crew, the CZ-2F/G, as its article gives it. The fairing and the escape tower have no lengths there: they are what the whole leaves above the second stage.
import { blank, type Figure, type Variant } from "./types.ts";

const S = "wikipedia-long-march-2f" as const;
const m = (value: number, extra: Partial<Figure> = {}): Figure => ({ value, source: S, ...extra });
const said = (value: string, extra: Partial<Figure<string>> = {}): Figure<string> => ({ value, source: S, ...extra });
const BOOSTER = m(15.33, { note: "Four of them, 2.25 m across." });

export const LONG_MARCH_2F_BOOSTER_DIAMETER = m(2.25);
export const LONG_MARCH_2F_FAIRING_DIAMETER = m(3.8, { note: "The fairing of the crewed form. The CZ-2F/T's is 4.2 m." });

export const LONG_MARCH_2F_VARIANTS: readonly Variant[] = [
  {
    id: "cz-2f",
    rocket: "long-march-2f",
    name: "Long March 2F with a crew",
    status: "flown",
    firstFlight: said("1999-11-19", { note: "Shenzhou 1, uncrewed. The first crew flew on 2003-10-15." }),
    slots: ["first-stage", "booster-1", "booster-2", "booster-3", "booster-4", "second-stage", "fairing", "escape-tower"],
    note: "The rocket that carries the Shenzhou spacecraft, with four boosters, four folded steadying panels on its fairing and the escape tower on top. How the 19.12 m above the second stage is shared between the fairing and the tower, the outline of both, where the boosters stand and the paint are judged from photographs. The spacecraft inside is not drawn, and no name, flag or mark is.",
    facts: {
      height: m(58.34, { note: "The CZ-2F/G. The CZ-2F/T, with no escape tower, is 52.03 m." }),
      diameter: m(3.35, { note: "The core. The fairing is 3.8 m." }),
      parts: {
        "first-stage": m(23.7),
        "booster-1": BOOSTER,
        "booster-2": BOOSTER,
        "booster-3": BOOSTER,
        "booster-4": BOOSTER,
        "second-stage": m(15.52),
        fairing: blank("No source read here gives its length: 12.5 m is drawn, judged from photographs."),
        "escape-tower": blank("No source read here gives its length: it is what the 58.34 m leaves above the fairing, 6.62 m."),
      },
      engines: { "first-stage": said("4 YF-20B"), "booster-1": said("1 YF-20B"), "booster-2": said("1 YF-20B"), "booster-3": said("1 YF-20B"), "booster-4": said("1 YF-20B"), "second-stage": said("1 YF-24B", { note: "One main nozzle and four small steering ones." }) },
      more: {},
    },
  },
];
