// The Antares as the 230, from the maker's guide of 2018. The whole is the article's.
import { blank, type Figure, type Variant } from "./types.ts";

const G = "northrop-grumman-antares-guide" as const;
const W = "wikipedia-antares" as const;
const m = (value: number, source: Figure["source"], extra: Partial<Figure> = {}): Figure => ({ value, source, ...extra });
const said = (value: string, extra: Partial<Figure<string>> = {}): Figure<string> => ({ value, source: G, ...extra });

export const ANTARES_SECOND_DIAMETER = blank("No source read here gives its widest: the ring on top is drawn 2.6 m, judged from the guide's figure. The CASTOR 30XL motor below it is 2.3 m in the guide.");

export const ANTARES_VARIANTS: readonly Variant[] = [
  {
    id: "230",
    rocket: "antares",
    name: "Antares 230",
    status: "flown",
    firstFlight: said("2016-10-17", { source: W, note: "The 230's first flight. The Antares itself first flew on 2013-04-21." }),
    slots: ["first-stage", "adapter", "second-stage", "fairing"],
    note: "Two engines burn kerosene in the first stage, and the solid second stage hides inside the white cylinder under the fairing. The Antares 330 that is to follow has another first stage and is not drawn. The fairing's outline is turned from the guide's drawing. The engines' size, the second stage's small parts and the paint are judged from the guide's figures and photographs. No name, flag or mark is drawn.",
    facts: {
      height: m(42.5, W),
      diameter: m(3.9, G),
      parts: {
        "first-stage": m(27.6, G),
        adapter: blank("No source read here gives it: it is what the 42.5 m leaves between the first stage and the fairing, 6.6 m."),
        "second-stage": blank("No source read here gives its length: 6.2 m is drawn, judged from the guide's figure."),
        fairing: m(8.3, G),
      },
      engines: { "first-stage": said("2 RD-181"), "second-stage": said("1 CASTOR 30XL solid motor") },
      more: {},
    },
  },
];
