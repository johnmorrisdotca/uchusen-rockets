// The decks that a stage can land on, with what a landing flown by hand needs of each: `src/land/landings.ts` puts one there as it is, with the stage's own legs beside it. The first ship of a stage is the one that its landing begins with.
// All is measured from the ships as they are drawn, against the lengths and widths that their sources give: those are in `landing.ts`. Hardly any source says how deep a ship lies in the water, so most heights over the sea are judged. A page that lands a stage loads this file, so it brings no other with it.
import type { Deck } from "../land/landings.ts";
import { blank, type Figure } from "./types.ts";

/** How high a stage's engines are over the deck once it stands, and how far out its feet are, metres, as it is drawn. */
export const FEET = {
  "falcon-9": { legs: 2, foot: 10.2, round: [45, 135, 225, 315] },
  "new-glenn": { legs: 0.9, foot: 9.2, round: [30, 90, 150, 210, 270, 330] },
  neutron: { legs: 1.05, foot: 7.1, round: [45, 135, 225, 315] },
} as const;

export interface LandingDeck extends Omit<Deck, "legs" | "foot" | "round"> {
  /** The stage that lands on it, where this package has one. */
  stage: keyof typeof FEET | null;
  /** How deep the hull lies in the water, metres. */
  draught: Figure;
  /** Where the middle of `clear` and `hull` is along the ship as it is drawn: the middle of its rings, or of its free deck when it has none. */
  middle: number;
}

const BARGE = blank("No source read here gives it. The flight view lays the ship 3 m deep in the water.");
/** Half the width of the drone ships' hull. */
const H = 15.24;
const barge = (own: Pick<LandingDeck, "clear" | "ends"> & Partial<Pick<LandingDeck, "deck" | "hull">>): LandingDeck & { stage: "falcon-9" } => ({ kind: "deck", stage: "falcon-9", deck: 3.92, draught: BARGE, hull: [-40.5, 50.94, H], middle: 0, ...own });

export const DECKS = {
  // a leaning shield at each end, and at +x the canopy of the robot's shelter, which reaches 2.6 m out over the deck
  ocisly: barge({ clear: [[-28.4, H], [-18, 23], [18, 23], [31, H], [32.6, H]], ends: [2.8, 3.9] }),
  // a leaning shield at each end
  jrti: barge({ clear: [[-28.4, H], [-28.4, 23], [32.8, 23], [35.3, H]], ends: [3.5, 3.7] }),
  // a ribbed shield with a box at each side, and the black housing
  asog: barge({ clear: [[-34.5, H], [-24, H], [-13.2, 22.2], [13.2, 22.2], [25.5, H], [25.7, H]], ends: [6.4, 5] }),
  // a yellow kerb 0.4 m high all round, and containers behind it at both ends
  "jrti-2015": barge({ deck: 3.17, clear: [[-35.6, 11.9], [-33.1, 14.5], [-29.4, 14.5], [-29.4, 22.6], [32.8, 22.6], [32.8, 14.5], [35, 14.5], [36.2, 11.9]], hull: [-44.95, 46.49, H], ends: [4.3, 3.3] }),
  // low yellow boxes and a dark screen, the after houses 4 m behind them, and the front of the bow house with a box as high at each side
  jacklyn: {
    kind: "deck",
    stage: "new-glenn",
    deck: 4.6,
    draught: blank("No source read here gives it. In a photograph at the quay the deck is about 4.6 m over the water."),
    clear: [[-33.6, 21.4], [31.5, 21.4], [31.5, 13.5], [35.1, 13.5]],
    hull: [-57.95, 57.95, 22.86],
    middle: 0,
    ends: [3.6, 9.3],
    house: [-54.8, -37.9, 14.9],
  },
  // the after house, its front leaning back, and two low shields at the bow with a way between them
  roi: {
    kind: "deck",
    stage: "neutron",
    deck: 4.47,
    draught: blank("No source read here gives it. In the maker's picture the deck is about 4.5 m over the water."),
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
    clear: [[-27.2, 19.7], [-19.2, 19.7], [-19.2, 25.7], [18, 25.7], [27.2, 20.7]],
    hull: [-58.5, 81.5, 20],
    middle: -11.5,
    ends: [4.2, 4.2],
  },
} as const satisfies Readonly<Record<string, LandingDeck>>;

/** The ships that a stage of this package can land on. */
export type ShipId = { [K in keyof typeof DECKS]: (typeof DECKS)[K]["stage"] extends null ? never : K }[keyof typeof DECKS];
