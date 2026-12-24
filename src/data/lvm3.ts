// The LVM3 as it flies now, with the brochure of its fifth operational flight for the stages' lengths. ISRO's page of the rocket gives the same whole and rounds the stages.
import { blank, type Figure, type Variant } from "./types.ts";

const S = "isro-lvm3-m5" as const;
const P = "isro-lvm3" as const;
const m = (value: number, extra: Partial<Figure> = {}): Figure => ({ value, source: S, ...extra });
const said = (value: string, extra: Partial<Figure<string>> = {}): Figure<string> => ({ value, source: P, ...extra });
const BOOSTER = m(26.22, { note: "The S200. Two of them, 3.2 m across.", others: [{ value: 25, source: P, note: "25 m, on the rocket's page." }] });

export const LVM3_BOOSTER_DIAMETER = m(3.2);
export const LVM3_FAIRING_DIAMETER = m(5, { source: P });

export const LVM3_VARIANTS: readonly Variant[] = [
  {
    id: "lvm3",
    rocket: "lvm3",
    name: "LVM3",
    status: "flown",
    firstFlight: { value: "2017-06-05", source: "wikipedia-lvm3", note: "To orbit. A flight without a working upper stage came first, on 2014-12-18, when it was called the GSLV Mark III." },
    slots: ["first-stage", "srb-left", "srb-right", "second-stage", "fairing"],
    note: "The two S200 solid boosters lift it alone, and the core's two engines, hung 1.75 m above the boosters' feet, start in flight. The upper stage's engine hangs in the core's open top. How high the core hangs is read from ISRO's drawing of the 2014 rocket; how much of the upper stage shows, the fairing's length and outline, the engines' size and the paint are judged from that drawing and photographs. No name, flag or mark is drawn.",
    facts: {
      height: m(43.5),
      diameter: m(4, { note: "The core and the upper stage. The fairing is 5 m." }),
      parts: {
        "first-stage": { ...blank("21.4 m by itself. Its engines hang 1.75 m above the boosters' feet, so its top is drawn at 23.15 m."), others: [{ value: 21.4, source: S, note: "21.4 m, the L110 stage by itself." }] },
        "srb-left": BOOSTER,
        "srb-right": BOOSTER,
        "second-stage": m(13.5),
        fairing: blank("No source read here gives its length: 10.9 m is drawn, judged from a drawing and photographs."),
      },
      engines: { "first-stage": said("2 Vikas"), "srb-left": said("1 S200 solid motor"), "srb-right": said("1 S200 solid motor"), "second-stage": said("1 CE-20") },
      more: {},
    },
  },
];
