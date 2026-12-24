// The Proton-M with a Breeze M upper stage. The widths, the Breeze M and the fairing are the launch company's planner's guide's; the three lower stages' lengths are its article's, which quotes the same company.
import type { Figure, Variant } from "./types.ts";

const G = "ils-proton-guide" as const;
const W = "wikipedia-proton-m" as const;
const m = (value: number, source: Figure["source"], extra: Partial<Figure> = {}): Figure => ({ value, source, ...extra });
const said = (value: string, extra: Partial<Figure<string>> = {}): Figure<string> => ({ value, source: G, ...extra });

export const PROTON_CORE = m(4.1, G, { note: "The second and third stages, and the first stage's central tank." });
export const PROTON_FAIRING = m(4.35, G, { note: "The fairing's outside, on its layout drawing." });
export const PROTON_BREEZE = m(4, G, { note: "The Breeze M's own width. The ring under it is 4.1 m, widening to the fairing's 4.35 m." });

export const PROTON_VARIANTS: readonly Variant[] = [
  {
    id: "breeze-m",
    rocket: "proton",
    name: "Proton-M with Breeze M",
    status: "flown",
    firstFlight: { value: "2001-04-07", source: W },
    slots: ["first-stage", "second-stage", "third-stage", "fourth-stage", "fairing"],
    note: "Six fuel tanks stand round one oxidizer tank and look like boosters, but they never come off: each has an engine under it. The second stage begins in an open frame, and the Breeze M rides inside the foot of the standard 15.255 m fairing. The sourced lengths add up to 58.18 m, 2 cm short of the whole. The tanks' noses, the frame, the engines' size and the paint are judged from photographs. No name, flag or mark is drawn.",
    facts: {
      height: m(58.2, W, { others: [{ value: 60, source: G, note: "\"Approximately 60 m\", in its description." }] }),
      diameter: m(7.4, G, { note: "Over the six outer tanks. The body above is 4.1 m." }),
      parts: {
        "first-stage": m(21.18, W),
        "second-stage": m(17.05, W),
        "third-stage": m(4.11, W),
        "fourth-stage": m(2.65, G, { note: "The Breeze M." }),
        fairing: m(15.255, G, { note: "PLF-BR-15255, the standard fairing. The shorter one is 13.305 m." }),
      },
      engines: { "first-stage": said("6 RD-276"), "second-stage": said("3 RD-0210 and 1 RD-0211"), "third-stage": said("1 RD-0213", { note: "And one RD-0214, a steering engine with four nozzles." }), "fourth-stage": { value: "1 S5.98M", source: W } },
      more: {},
    },
  },
];
