// The Long March 3B in its longer form, the 3B/E, as its article gives it. The maker's manual could not be read, and the fairing has no size there.
import { blank, type Figure, type Variant } from "./types.ts";

const S = "wikipedia-long-march-3b" as const;
const m = (value: number, extra: Partial<Figure> = {}): Figure => ({ value, source: S, ...extra });
const said = (value: string, extra: Partial<Figure<string>> = {}): Figure<string> => ({ value, source: S, ...extra });
const BOOSTER = m(16.1, { note: "Four of them, 2.25 m across." });

export const LONG_MARCH_3B_BOOSTER_DIAMETER = m(2.25);
export const LONG_MARCH_3B_FAIRING_DIAMETER = blank("No source read here gives it: 4 m is drawn, judged from a drawing and photographs.");

export const LONG_MARCH_3B_VARIANTS: readonly Variant[] = [
  {
    id: "3b-e",
    rocket: "long-march-3b",
    name: "Long March 3B/E",
    status: "flown",
    firstFlight: said("2007-05-13", { note: "The 3B/E's first flight. The first 3B flew on 1996-02-14 and failed." }),
    slots: ["first-stage", "booster-1", "booster-2", "booster-3", "booster-4", "second-stage", "third-stage", "fairing"],
    note: "China's rocket for heavy communications and navigation satellites that go to high orbits, with four boosters and a third stage that burns hydrogen. The longer form, in use since 2007. The stages' lengths add up to more than the whole leaves under the fairing: 2.6 m of the second stage and 0.76 m of the third are drawn inside the stages below them, a share judged from a drawing. The fairing's size and outline, the boosters' place and fins, the engines' size and the paint are judged from a drawing and photographs. No name, flag or mark is drawn.",
    facts: {
      height: m(56.3, { note: "The 3B/E. The first 3B was 54.8 m." }),
      diameter: m(3.35, { note: "The core." }),
      parts: {
        "first-stage": m(24.76),
        "booster-1": BOOSTER,
        "booster-2": BOOSTER,
        "booster-3": BOOSTER,
        "booster-4": BOOSTER,
        "second-stage": m(12.92),
        "third-stage": m(12.38, { note: "3 m across." }),
        fairing: blank("No source read here gives its length: 9.6 m is drawn, judged from a drawing and photographs."),
      },
      engines: { "first-stage": said("4 YF-21C"), "booster-1": said("1 YF-25"), "booster-2": said("1 YF-25"), "booster-3": said("1 YF-25"), "booster-4": said("1 YF-25"), "second-stage": said("1 YF-24E", { note: "One main nozzle and four small steering ones." }), "third-stage": said("2 YF-75") },
      more: {},
    },
  },
];
