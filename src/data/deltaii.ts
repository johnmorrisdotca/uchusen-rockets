// The Delta II as the 7925-9.5, nine solid motors and three stages. The widths, the fairing and the third stage's motor are the maker's planner's guide's; the whole, the lower stages and the motors' length are its article's.
import { blank, type Figure, type Variant } from "./types.ts";

const G = "ula-delta-ii-guide" as const;
const W = "wikipedia-delta-ii" as const;
const m = (value: number, source: Figure["source"], extra: Partial<Figure> = {}): Figure => ({ value, source, ...extra });
const said = (value: string, extra: Partial<Figure<string>> = {}): Figure<string> => ({ value, source: G, ...extra });

const MOTORS = Array.from({ length: 9 }, (_, i) => `booster-${i + 1}`);
const MOTOR = m(13, W, { note: "The GEM-40 motor, 1.016 m across. Nine of them." });
const each = <T>(value: T) => Object.fromEntries(MOTORS.map((slot) => [slot, value]));

export const DELTA_II_MOTOR_DIAMETER = m(1.016, G, { note: "40 inches." });
export const DELTA_II_FAIRING_DIAMETER = m(2.896, G, { note: "Its middle. Its foot is 2.438 m." });
export const DELTA_II_KICK_DIAMETER = m(1.245, G, { note: "The Star-48B, 49 inches." });

export const DELTA_II_VARIANTS: readonly Variant[] = [
  {
    id: "7925-95",
    rocket: "delta-ii",
    name: "Delta II 7925-9.5",
    status: "flown",
    firstFlight: { value: "1990-11-26", source: W, note: "The first of the 7000 series. The Delta II itself first flew on 1989-02-14." },
    slots: ["first-stage", ...MOTORS, "adapter", "second-stage", "third-stage", "fairing"],
    note: "The name reads as 7000 series, nine motors, a second stage with the AJ10 engine and a Star-48B third stage, under the 9.5-foot fairing. The second stage stands inside the interstage and the foot of the fairing, and the third is wholly inside the fairing. The fairing's outline is the guide's drawing. Where the motors stand, the engines' size and the paint are judged from the guide's figures and photographs. The motors' nozzles lean out by 10 degrees and three of them are longer; both are drawn straight and alike. No name, flag or mark is drawn.",
    facts: {
      height: m(38.9, W, { note: "The guide's figure 1-2, read by its scale, puts this form at about 39.6 m." }),
      diameter: m(2.44, G),
      parts: {
        "first-stage": m(26.1, W),
        ...each(MOTOR),
        "second-stage": m(6, W),
        "third-stage": m(2.032, G, { note: "The Star-48B motor." }),
        adapter: blank("No source read here gives it: it is what the 38.9 m leaves between the first stage and the fairing, 4.312 m."),
        fairing: m(8.488, G),
      },
      engines: { "first-stage": said("1 RS-27A", { note: "And two small vernier engines beside it." }), ...each(said("1 GEM-40 solid motor", { note: "Six are lit on the ground and three in flight." })), "second-stage": said("1 AJ10-118K"), "third-stage": said("1 Star-48B solid motor") },
      more: {},
    },
  },
];
