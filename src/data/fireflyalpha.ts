// The Firefly Alpha, from the maker's own guide. The width of its body is the article's.
import type { Figure, Variant } from "./types.ts";

const G = "firefly-alpha-guide" as const;
const W = "wikipedia-firefly-alpha" as const;
const m = (value: number, source: Figure["source"] = G, extra: Partial<Figure> = {}): Figure => ({ value, source, ...extra });
const said = (value: string, extra: Partial<Figure<string>> = {}): Figure<string> => ({ value, source: G, ...extra });

export const FIREFLY_ALPHA_FAIRING_DIAMETER = m(2.2);

export const FIREFLY_ALPHA_VARIANTS: readonly Variant[] = [
  {
    id: "alpha",
    rocket: "firefly-alpha",
    name: "Firefly Alpha",
    status: "flown",
    firstFlight: said("2021-09-03", { source: W, note: "An engine failed during the climb and it did not reach orbit." }),
    slots: ["first-stage", "second-stage", "fairing"],
    note: "A small rocket with a black body of carbon fibre and four engines. The second stage's length takes in the ring that hides its engine, as the guide's figure measures it. The body's black, the pale fairing with its narrower foot, the engines' size and the small parts are judged from the guide's figure and photographs of the flight of July 2024. No name, flag or mark is drawn.",
    facts: {
      height: m(29.48, G, { note: "The guide's table and its figure of the rocket.", others: [{ value: 31.7, source: "firefly-alpha", note: "The overall length on the maker's page, read 2026-12-23. The page does not say for which form." }] }),
      diameter: m(1.82, W, { note: "The body. The fairing is 2.2 m." }),
      parts: { "first-stage": m(18.9), "second-stage": m(5.37), fairing: m(5.21, G, { note: "The payload segment: the fairing and the narrower cylinder it stands on." }) },
      engines: { "first-stage": said("4 Reaver"), "second-stage": said("1 Lightning") },
      more: {},
    },
  },
];
