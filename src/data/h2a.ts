// The H-IIA in the 202 form, as JAXA's pamphlet gives it. The lengths overlap: the second stage's engine and lower tank hang inside the first stage's black top.
import type { Figure, Variant } from "./types.ts";

const S = "jaxa-h2a-pamphlet" as const;
const W = "wikipedia-h2a" as const;
const m = (value: number, extra: Partial<Figure> = {}): Figure => ({ value, source: S, ...extra });
const said = (value: string, extra: Partial<Figure<string>> = {}): Figure<string> => ({ value, source: S, ...extra });
const BOOSTER = m(15.1, { note: "Its two SRB-A boosters, 2.5 m across." });

export const SRB_A_DIAMETER = m(2.5);
export const H2A_FAIRING_DIAMETER = m(4.07, { note: "The 4S fairing. The rocket itself is 4 m." });

export const H2A_VARIANTS: readonly Variant[] = [
  {
    id: "202",
    rocket: "h2a",
    name: "H-IIA 202",
    status: "flown",
    firstFlight: { value: "2001-08-29", source: W, note: "This form's first flight. It flew for the last time on 2025-06-28." },
    slots: ["first-stage", "srb-left", "srb-right", "second-stage", "fairing"],
    note: "The standard form: two SRB-A boosters and the 4S fairing. The first stage's length takes in its black top, where the second stage's engine and lower tank hang, so 3.8 m of the second stage shows. Where the boosters stand, their struts, the engines' size, the bands and the paint are judged from photographs and drawings. No name, flag or mark is drawn.",
    facts: {
      height: m(53),
      diameter: m(4, { note: "The first and second stages. The fairing is 4.07 m." }),
      parts: { "first-stage": m(37.2), "srb-left": BOOSTER, "srb-right": BOOSTER, "second-stage": m(9.2), fairing: m(12, { note: "The 4S." }) },
      engines: { "first-stage": said("1 LE-7A"), "second-stage": said("1 LE-5B"), "srb-left": said("1 solid motor, SRB-A"), "srb-right": said("1 solid motor, SRB-A") },
      more: {},
    },
  },
];
