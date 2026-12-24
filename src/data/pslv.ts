// The PSLV in its XL form, with six long strap-on motors. ISRO's page of the C30 flight has the table of the stages; the fairing is the article's.
import { blank, type Figure, type Variant } from "./types.ts";

const S = "isro-pslv-c30" as const;
const P = "isro-pslv" as const;
const W = "wikipedia-pslv" as const;
const m = (value: number, extra: Partial<Figure> = {}): Figure => ({ value, source: S, ...extra });
const said = (value: string, extra: Partial<Figure<string>> = {}): Figure<string> => ({ value, source: P, ...extra });
const STRAPS = [1, 2, 3, 4, 5, 6].map((i) => `booster-${i}`);
const each = <T>(value: T) => Object.fromEntries(STRAPS.map((slot) => [slot, value]));

export const PSLV_STRAP_DIAMETER = m(1);
export const PSLV_THIRD_DIAMETER = m(2);
export const PSLV_FOURTH_DIAMETER = m(1.34);
export const PSLV_FAIRING_DIAMETER = m(3.2, { source: W });

export const PSLV_VARIANTS: readonly Variant[] = [
  {
    id: "xl",
    rocket: "pslv",
    name: "PSLV-XL",
    status: "flown",
    firstFlight: { value: "2008-10-22", source: W, note: "The XL's first flight. The PSLV itself first flew on 1993-09-20." },
    slots: ["first-stage", ...STRAPS, "second-stage", "adapter", "third-stage", "fourth-stage", "fairing"],
    note: "Four stages, solid and liquid by turns, with six strap-on motors round the first. The third stage hides in the ring above the second, and the fourth stands inside the fairing. The two slim tanks on the first stage hold the liquid that steers its exhaust. The ring's length is what the whole leaves; where the motors stand, the engines' size, the fairing's outline and the dark red bands are judged from photographs. No name, flag or mark is drawn.",
    facts: {
      height: m(44.4, { others: [{ value: 44, source: P, note: "44 m, on the rocket's page." }] }),
      diameter: m(2.8),
      parts: {
        "first-stage": m(20),
        ...each(m(12, { note: "The strap-on motors, 1 m across. Four are lit on the ground and two in flight." })),
        "second-stage": m(12.8),
        "third-stage": m(3.6, { note: "2 m across." }),
        adapter: blank("No source read here gives it: it is what the 44.4 m leaves between the second stage and the fairing, 3.3 m."),
        "fourth-stage": m(3, { note: "1.34 m across." }),
        fairing: m(8.3, { source: W }),
      },
      engines: { "first-stage": said("1 S139 solid motor"), ...each(said("1 S12 solid motor")), "second-stage": said("1 Vikas"), "third-stage": said("1 S7 solid motor"), "fourth-stage": said("2 PS-4") },
      more: {},
    },
  },
];
