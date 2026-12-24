// The decks that a stage can land on, with what a landing flown by hand needs of each: the same measures as `stands` of a landing in `src/land/landings.ts`, so that one can be put there as it is, with the stage's own legs beside it.
// The lengths and widths have a source. The rest is measured from the ships as they are drawn, against those sizes. Hardly any source says how deep a ship lies in the water, so most heights over the sea are judged.
import type { Deck } from "../land/landings.ts";
import { CHINA_RECOVERY_SHIP_VARIANTS, DRONESHIP_VARIANTS } from "./landing.ts";
import { blank, type Figure } from "./types.ts";

/** How high a stage's engines are over the deck once it stands, and how far out its feet are, metres, as it is drawn. */
export const FEET = {
  "falcon-9": { legs: 2, foot: 10.2 },
  "new-glenn": { legs: 0.9, foot: 9.2 },
  neutron: { legs: 1.05, foot: 7.1 },
} as const;

export interface LandingDeck extends Omit<Deck, "legs" | "foot"> {
  /** The stage that lands on it, where this package has one. */
  stage: keyof typeof FEET | null;
  /** How deep the hull lies in the water, metres. */
  draught: Figure;
  /** Where the middle of `clear` and `hull` is along the ship as it is drawn: the middle of its rings, or of its free deck when it has none. */
  middle: number;
  /** What stands at the two ends of the free deck, first where `clear` begins: how high it reaches over the deck within the first three metres. */
  ends: readonly [number, number];
}

const size = (id: string, name: string): Figure => [...DRONESHIP_VARIANTS, ...CHINA_RECOVERY_SHIP_VARIANTS].find((ship) => ship.id === id)?.facts.sizes?.[name] ?? blank();
const BARGE = blank("No source read here gives it. The flight view lays the ship 3 m deep in the water.");
/** Half the width of the drone ships' hull. */
const H = 15.24;
const barge = (id: string, own: Pick<LandingDeck, "clear" | "ends"> & Partial<LandingDeck>): LandingDeck => ({ kind: "deck", stage: "falcon-9", deck: 3.92, draught: BARGE, long: size(id, "Hull length"), wide: size(id, "Deck width"), hull: [-40.5, 50.94, H], middle: 0, ...own });

export const DECKS = {
  // a leaning shield at each end, and at +x the canopy of the robot's shelter, which reaches 2.6 m out over the deck
  ocisly: barge("ocisly", { clear: [[-28.4, H], [-18, 23], [18, 23], [31, H], [32.6, H]], ends: [2.8, 3.9] }),
  // a leaning shield at each end
  jrti: barge("jrti", { clear: [[-28.4, H], [-28.4, 23], [32.8, 23], [35.3, H]], ends: [3.5, 3.7] }),
  // a ribbed shield with a box at each side, and the black housing
  asog: barge("asog", { clear: [[-34.5, H], [-24, H], [-13.2, 22.2], [13.2, 22.2], [25.5, H], [25.7, H]], ends: [6.4, 5] }),
  // a yellow kerb 0.4 m high all round, and containers behind it at both ends
  "jrti-2015": barge("jrti-2015", { deck: 3.17, clear: [[-35.6, 11.9], [-33.1, 14.5], [-29.4, 14.5], [-29.4, 22.6], [32.8, 22.6], [32.8, 14.5], [35, 14.5], [36.2, 11.9]], hull: [-44.95, 46.49, H], ends: [4.3, 3.3] }),
  // low yellow boxes and a dark screen before the after houses, and the front of the bow house with a taller block at each side
  jacklyn: {
    kind: "deck",
    stage: "new-glenn",
    deck: 4.6,
    draught: blank("No source read here gives it. In a photograph at the quay the deck is about 4.6 m over the water."),
    long: size("jacklyn", "Hull length"),
    wide: size("jacklyn", "Hull width"),
    clear: [[-33.6, 21.4], [31.5, 21.4], [31.5, 13.5], [35.1, 13.5]],
    hull: [-57.95, 57.95, 22.86],
    middle: 0,
    ends: [3.6, 15.3],
  },
  // the after house, its front leaning back, and two low shields at the bow with a way between them
  roi: {
    kind: "deck",
    stage: "neutron",
    deck: 4.47,
    draught: blank("No source read here gives it. In the maker's picture the deck is about 4.5 m over the water."),
    long: size("roi", "Hull length"),
    wide: size("roi", "Hull width"),
    clear: [[-38.9, 15.9], [32, 15.9]],
    hull: [-68.26, 53.66, 16],
    middle: 0,
    ends: [9.7, 4.5],
  },
  // the after wall with a store at each end, and the bow's wall with its ends swept back
  "xingji-guihang": {
    kind: "deck",
    stage: null,
    deck: 3.6,
    draught: blank("No source read here gives it. In a photograph of it at the shipyard, with nothing aboard, the deck is about 3.6 m over the water."),
    long: size("xingji-guihang", "Hull length"),
    wide: size("xingji-guihang", "Hull width"),
    clear: [[-25.8, 20.6], [25.8, 20.6], [25.8, 17], [29.4, 12.4]],
    hull: [-51.3, 48.7, 21],
    middle: 1.3,
    ends: [6.3, 11.5],
  },
  // a row of walls at each end, their sloping faces turned to the deck
  tianju: {
    kind: "deck",
    stage: null,
    deck: 5.1,
    draught: { value: 4.5, source: "sohu-tianju", note: "Under way. Fully loaded it is 6.1 metres." },
    long: size("tianju", "Hull length"),
    wide: size("tianju", "Deck width"),
    clear: [[-27.2, 19.7], [-19.2, 19.7], [-19.2, 25.7], [18, 25.7], [27.2, 20.7]],
    hull: [-58.5, 81.5, 20],
    middle: -11.5,
    ends: [4.2, 4.2],
  },
} as const satisfies Readonly<Record<string, LandingDeck>>;
