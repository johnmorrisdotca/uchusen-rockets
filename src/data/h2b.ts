// The H-IIB, which carried the HTV cargo ship, as JAXA's table of its test flight gives it. The lengths overlap, as the H-IIA's do.
import type { Figure, Variant } from "./types.ts";

const S = "jaxa-h2b" as const;
const m = (value: number, extra: Partial<Figure> = {}): Figure => ({ value, source: S, ...extra });
const said = (value: string, extra: Partial<Figure<string>> = {}): Figure<string> => ({ value, source: S, ...extra });
const BOOSTER: Figure = { value: 15.1, source: "jaxa-h2a-pamphlet", note: "The SRB-A in the H-IIA's pamphlet. Four of them.", others: [{ value: 15, source: S, note: "15 m, in the H-IIB's own table." }] };
const motor = said("1 solid motor, SRB-A");

export const H2B_SECOND_DIAMETER = m(4);
export const H2B_FAIRING_DIAMETER = m(5.1, { note: "The 5S-H fairing." });

export const H2B_VARIANTS: readonly Variant[] = [
  {
    id: "h2b",
    rocket: "h2b",
    name: "H-IIB",
    status: "flown",
    firstFlight: { value: "2009-09-10", source: "wikipedia-h2b", note: "Nine flights, each with an HTV." },
    slots: ["first-stage", "srb-left", "srb-right", "srb-near", "srb-far", "second-stage", "fairing"],
    note: "A wider first stage than the H-IIA's with two engines, four SRB-A boosters and the 5S-H fairing over the HTV. The first stage's length takes in its black top, where most of the second stage hangs, so 3.6 m of the second stage shows. Where the boosters stand, their struts, the engines' size, the fairing's outline, the bands and the paint are judged from photographs and drawings. The HTV inside is not drawn, and no name, flag or mark is.",
    facts: {
      height: m(56.6),
      diameter: m(5.2, { note: "The first stage. The second is 4 m." }),
      parts: { "first-stage": m(38), "srb-left": BOOSTER, "srb-right": BOOSTER, "srb-near": BOOSTER, "srb-far": BOOSTER, "second-stage": m(11), fairing: m(15, { note: "The 5S-H, for the HTV." }) },
      engines: { "first-stage": said("2 LE-7A"), "second-stage": said("1 LE-5B"), "srb-left": motor, "srb-right": motor, "srb-near": motor, "srb-far": motor },
      more: {},
    },
  },
];
