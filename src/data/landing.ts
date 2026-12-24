// Where a booster comes down: the drone ships and the landing zones. A landing is drawn on each with Falcon 9 Block 5's first stage, its legs out. Only the first barge's deck and the Cape's pads have a size in a source read here.
import { blank, type Figure, type Variant } from "./types.ts";

const A = "wikipedia-asds" as const;
const L = "wikipedia-lz" as const;
const V = "wikipedia-slc-4" as const;
const m = (value: number, source: Figure["source"], extra: Partial<Figure> = {}): Figure => ({ value, source, ...extra });
const said = (value: string, source: Figure<string>["source"], extra: Partial<Figure<string>> = {}): Figure<string> => ({ value, source, ...extra });

const LANDED = blank("Falcon 9 Block 5's first stage, as its own part: its legs' span has no figure for this version in a source read here.");
const BARGE = "The barge it is built on, one of three the same. Its owner's list was read only through a search engine's quote of it.";

const ship = (id: string, name: string, firstUse: Figure<string>, note: string, deckWidth: Figure): Variant => ({
  id,
  rocket: "droneship",
  name,
  status: "support",
  firstWord: "In service",
  firstFlight: firstUse,
  slots: ["deck", "landed"],
  note: `${note} No name, target mark or logo is drawn: its deck carries only plain rings. The equipment is measured from photographs against the hull.`,
  facts: { height: blank("No source read here gives it."), diameter: blank("A ship has a length and a width instead."), parts: { deck: blank("No source read here gives its height."), landed: LANDED }, engines: {}, more: {}, sizes: { "Hull length": m(91.44, "mcdonough-barges", { note: `300 feet. ${BARGE}` }), "Hull width": m(30.48, "mcdonough-barges", { note: `100 feet. ${BARGE}` }), "Hull depth": m(6.02, "mcdonough-barges", { note: `19 feet 9 inches. ${BARGE}` }), "Deck width": deckWidth } },
});

export const DRONESHIP_VARIANTS: readonly Variant[] = [
  ship("ocisly", "Of Course I Still Love You", said("2015-06", A, { brief: "entered service", note: "On the Marmac 304 hull. It incorporated a steel blast wall." }), "The first drone ship to carry a rocket stage that landed on one, in 2016. It has been based at Long Beach since 2021. Its thrusters fold up along its sides, and the corners of its deck have been cut back since it moved.", m(46, "space-offshore-ocisly", { note: "150 feet.", others: [{ value: 51.82, source: A, note: "170 feet, for the first barge of this kind; this ship's size is said to be nearly identical." }] })),
  ship("jrti", "Just Read the Instructions", said("2016-01-17", A, { brief: "first use", note: "On the Marmac 303 hull, the third of these ships and the second of this name. Refitted with four larger thrusters in 2019 and 2020." }), "In April 2026 it was announced that it will move from Falcon to Starship work. Its deck has straight sides, and its thrusters stand in drums at its corners.", m(46, "space-offshore-jrti", { note: "150 feet." })),
  ship("asog", "A Shortfall of Gravitas", said("2021-07-09", A, { brief: "first sea trials", note: "On the Marmac 302 hull." }), "It needs no tug to reach the landing area. The robot that holds a landed stage lives with the ship's other equipment under one black housing.", m(40, "space-offshore-asog", { brief: "estimated by its source", note: "130 feet. Photographs from above show about 44 metres against the hull's sourced width, and it is drawn so." })),
];

export const LANDING_ZONE_VARIANTS: readonly Variant[] = [
  {
    id: "lz-1",
    rocket: "landing-zone",
    name: "Landing Zone 1, Cape Canaveral",
    status: "support",
    firstWord: "In service",
    firstFlight: said("2015-12-22", L, { brief: "first landing", note: "On the old Launch Complex 13." }),
    slots: ["pad", "landed"],
    note: "A plain round concrete pad. Its real pad is marked with a stylised letter from the company's logo, and that is not drawn.",
    facts: { height: blank("A pad on the ground."), diameter: m(85.95, L, { note: "282 feet." }), parts: { pad: blank("A pad on the ground."), landed: LANDED }, engines: {}, more: {} },
  },
  {
    id: "lz-4",
    rocket: "landing-zone",
    name: "Landing Zone 4, Vandenberg",
    status: "support",
    firstWord: "In service",
    firstFlight: said("2018", V, { brief: "landings began" }),
    slots: ["pad", "landed"],
    note: "On the old Space Launch Complex 4W. No source read here gives its size, so it is drawn at Landing Zone 1's size, and no mark is drawn.",
    facts: { height: blank("A pad on the ground."), diameter: blank("No source read here gives it.", "no source"), parts: { pad: blank("A pad on the ground."), landed: LANDED }, engines: {}, more: {} },
  },
];
