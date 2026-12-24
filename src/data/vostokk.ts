// The Vostok-K, the rocket of the first crewed flight, as Russian Space Web gives it: the whole, the core, the boosters and the width over the fins. Block E's visible length and the fairing's are what the whole leaves.
import { blank, type Figure, type Variant } from "./types.ts";

const S = "russianspaceweb-vostok" as const;
const W = "wikipedia-vostok-k" as const;
const m = (value: number, extra: Partial<Figure> = {}): Figure => ({ value, source: S, ...extra });
const said = (value: string): Figure<string> => ({ value, source: W });
const BOOSTER = m(19.8, { note: "Blocks B, V, G and D." });

export const VOSTOK_BOOSTER_DIAMETER = m(2.68);
export const VOSTOK_K_VARIANTS: readonly Variant[] = [
  {
    id: "vostok-k",
    rocket: "vostok-k",
    name: "Vostok-K",
    status: "flown",
    firstFlight: { value: "1960-12-22", source: W, note: "Uncrewed, and it failed. Yuri Gagarin flew on one on 1961-04-12." },
    slots: ["first-stage", "booster-1", "booster-2", "booster-3", "booster-4", "third-stage", "fairing"],
    note: "The rocket that carried the first people into space. Block A stands in the middle with four boosters round it; Block E sits on an open frame above, and the Vostok spacecraft is under the fairing, with a round opening over its hatch. The spacecraft is not drawn. How the 9.61 m above Block A is shared between Block E and the fairing, the core's waist, the boosters' lean and the paint are judged from photographs. No name or mark is drawn.",
    facts: {
      height: m(38.36, { others: [{ value: 41, source: S, note: "The page's second figure." }, { value: 30.84, source: W, note: "Its infobox." }] }),
      diameter: m(10.3, { note: "Across the boosters' fins. Block A is 2.95 m." }),
      parts: {
        "first-stage": m(28.75, { note: "Block A, the core, which burns from the ground with the boosters." }),
        "booster-1": BOOSTER,
        "booster-2": BOOSTER,
        "booster-3": BOOSTER,
        "booster-4": BOOSTER,
        "third-stage": blank("Block E. The page gives no length for it."),
        fairing: blank("No source read here gives its length. The page gives 2.7 m across."),
      },
      engines: { "first-stage": said("1 RD-108"), "booster-1": said("1 RD-107"), "booster-2": said("1 RD-107"), "booster-3": said("1 RD-107"), "booster-4": said("1 RD-107"), "third-stage": said("1 RD-0109") },
      more: {},
    },
  },
];
