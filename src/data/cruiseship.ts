// The three largest cruise ships of 2026, sisters of one class. Each ship's figures are from its own article; how wide the ship is over its bridge and how high it stands are given for the class.
import { blank, type Figure, type Variant } from "./types.ts";

const CLASS = "wikipedia-icon-class" as const;
type ShipSource = "wikipedia-icon-of-the-seas" | "wikipedia-star-of-the-seas" | "wikipedia-legend-of-the-seas";
const m = (value: number, source: Figure["source"], extra: Partial<Figure> = {}): Figure => ({ value, source, ...extra });
const NO_HEIGHT = "The class's source gives 75.6 m and does not say from where it is measured, so the ship's height is left blank.";

const cruise = (id: string, name: string, first: string, source: ShipSource, sizes: { length: number; width: number; draught: number }, note: string, facts: { launched: string; delivered: string }): Variant => ({
  id,
  rocket: "cruise-ship",
  name,
  status: "support",
  firstWord: "In service",
  firstFlight: { value: first, source, brief: "maiden voyage" },
  slots: ["deck"],
  note: `${note} Its decks, its slides and everything else on its hull are judged by eye from a photograph and the published deck descriptions. No name or logo is drawn.`,
  facts: {
    height: blank(NO_HEIGHT),
    diameter: blank("A ship has a length and a width instead."),
    parts: { deck: blank(NO_HEIGHT) },
    engines: {},
    more: {
      launched: { value: facts.launched, source },
      delivered: { value: facts.delivered, source },
      decks: { value: 20, source },
      grossTonnage: { value: 248663, source },
      passengers: { value: 5610, source, note: "With two in each cabin." },
      crew: { value: 2350, source },
      classHeight: { value: 75.6, source: CLASS, note: "In metres, for the class. The source does not say from where it is measured." },
    },
    sizes: { "Hull length": m(sizes.length, source), "Hull width": m(sizes.width, source, { note: "The class's article gives 48.47 m, at the waterline." }), "Widest point": m(66, CLASS, { note: "Given for the class. It is drawn over the ends of the bridge." }), Draught: m(sizes.draught, source) },
  },
});

export const CRUISE_SHIP_VARIANTS: readonly Variant[] = [
  cruise("icon-of-the-seas", "Icon of the Seas", "2024-01-27", "wikipedia-icon-of-the-seas", { length: 364.75, width: 48.47, draught: 9.25 }, "The first of the class, with seven swimming pools, six water slides and a theatre under a glass dome.", { launched: "2022-12-09", delivered: "2023-11-27" }),
  cruise("star-of-the-seas", "Star of the Seas", "2025-08-16", "wikipedia-star-of-the-seas", { length: 364.83, width: 48.48, draught: 9.4 }, "The second of the class. It is drawn as its sister is, but for its own length and width and the colours of its slides, whose order is this package's choice.", { launched: "2024-09-24", delivered: "2025-07-10" }),
  cruise("legend-of-the-seas", "Legend of the Seas", "2026-07-04", "wikipedia-legend-of-the-seas", { length: 364.84, width: 48.49, draught: 8.8 }, "The third of the class. It is drawn as its sisters are, but for its own length and width and the colours of its slides, whose order is this package's choice.", { launched: "2025-09-02", delivered: "2026-06-10" }),
];
