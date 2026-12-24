// The landings that can be flown by hand: each is a real one, and starts on its real path. The masses and the engine have a source; what has none is said to be this package's own.
import { DECKS, FEET, type ShipId } from "../data/decks.ts";
import type { Figure } from "../data/types.ts";
import type { FlightPathId } from "../flightpath/catalogue.ts";
import { G0 } from "../journey/constants.ts";
import { type Engine, exhaustSpeedOf } from "../physics/rocket.ts";
import type { Vec3 } from "../physics/vector.ts";

/** What is measured when it is down. */
export type Measure = "speed" | "distance" | "tilt" | "left";

/** The deck of a drone ship. Metres: how high its engines and how far out its feet are, which way round the craft each foot is (degrees), and the height of the deck above the sea. `clear` is half the outline of the deck between the walls at its ends, along the ship and across it from the middle of the rings, and `hull` is where the hull begins and ends and half its width: both as the ship is drawn. `ends` is what stands at the two ends of the free deck, first where `clear` begins: how high it reaches over the deck within the first 2.8 metres. `house` is a higher house behind that: where it begins and ends along the ship, and how high its roof is over the deck. */
export interface Deck {
  kind: "deck";
  legs: number;
  foot: number;
  round: readonly number[];
  deck: number;
  clear: readonly (readonly [number, number])[];
  hull: readonly [number, number, number];
  ends: readonly [number, number];
  house?: readonly [number, number, number];
  /** It is no ship but a pad on land: only the words change. */
  pad?: true;
}

/** The arms of a launch tower, as they are drawn. Metres from the craft's own axis when it hangs there: no source gives the arms' size. */
export interface Tower {
  kind: "tower";
  /** The height of the rails that the catch pins come to rest on, over the ground, and of the pins over the engines' end. */
  rails: number;
  pins: number;
  /** Half the width of the craft between the arms, and its length. */
  hull: number;
  tall: number;
  /** How far behind the axis the arms swing, how far in front of it their rails end, and how wide each swings, degrees. */
  hinge: number;
  reach: number;
  open: number;
  /** The arms close while the pins come down from this high over the rails to this high. */
  closes: readonly [number, number];
  /** How far behind the axis the tower's face is, half its width and its height. */
  wall: readonly [number, number, number];
  /** Half the width of the launch mount under the arms, and its height. */
  mount: readonly [number, number];
}

/** Open ground: the craft stands wherever it comes down. Metres: how high its engine hangs over its feet, how far out they are and which way round the craft (degrees), and the highest thing that may stand under it. */
export interface Open {
  kind: "ground";
  legs: number;
  foot: number;
  round: readonly number[];
  rise: number;
}

export interface Landing {
  id: string;
  /** The flight whose path it starts on. Null where this package has no path of it: `loadWay` then has one of its own, and a landing on open ground has a start alone. */
  flight: FlightPathId | null;
  craft: "booster" | "ship";
  /** How long before the end of the real path it starts, seconds. */
  from: number;
  /** Kilograms without propellant. */
  empty: Figure;
  /** Kilograms at the start. No source gives it. */
  start: number;
  /** All the engines that land it, together. */
  engine: Engine;
  /** How many engines that is, and how many of them burn while that is enough: for the flames. */
  burning: readonly [all: number, few: number];
  /** The least they can be turned down to while any burns, as a part of their full power together. A plain number has no source. */
  least: Figure | number;
  /** The most it can be set to, where that is not full power, and a range below that in which it must not run. */
  most?: { power: number; skips: readonly [number, number] };
  /** Seconds from no power to full power. */
  spool: number;
  /** How the air takes hold of it: square metres of its end and of its side, and the drag that the real path was fitted with. */
  body: { base: number; side: number; flank: number; drag: number };
  /** Where it comes to rest. */
  stands: Deck | Tower | Open;
  /** How the computer brakes: the part of full power at which it lights the engines, and how high over the end and how slow it wants to be before the last slow part, metres and metres a second (0 where it brakes all the way). Under `steadies` metres, holding it upright also takes its sideways speed off: 0 is never. Where the engine burns all the way, `glides` has how fast it comes down at the end, metres a second, how much faster for each metre over that, and the most. `grip` is the push at which steering has its whole effect, metres a second squared a radian, and `leans` the most it leans to take its sideways speed off, radians. */
  brakes: { lights: number; slow: readonly [number, number]; steadies: number; glides?: readonly [last: number, more: number, most: number]; grip?: number; leans?: number };
  /** A ship that falls lying flat, and stands up over its engines near the end: how far it still has to go down when the computer starts that, metres, and the part of full power that it gives meanwhile. */
  flip?: { at: number; power: number };
  /** Faster than this when it is down, metres a second, or leaning more than this, degrees, it is lost. No source gives the real limits of a rocket. `side` is the most sideways alone; of a craft that comes down faster than that leaves room for, less. */
  limits: { speed: number; tilt: number; side?: number };
  /** How far from the middle still counts as on course, metres. */
  near: number;
  /** What counts, how much of the hundred it is, where it has them all and where it has none left. */
  points: Readonly<Record<Measure, { most: number; best: number; none: number }>>;
  /** Metres a second, east, up and south. */
  wind: Vec3;
  /** What is known of the real landing, metres a second, metres, degrees and kilograms. Empty where nothing is. */
  real: Partial<Record<Measure, Figure>>;
  /** How long the real landing burn took, seconds: calculated, not recorded. 0 where nothing tells it: then nothing is said of it. */
  burn: number;
}

/** Merlin 1D, full power (wikipedia-merlin): 311 s and 981 kN in space, 845 kN at sea level. */
const MERLIN_SPEED = exhaustSpeedOf(311);
/** Raptor 2: 230 tonnes-force at sea level (wikipedia-raptor), 327 s there and 347 s in space (wikipedia-super-heavy). The push in space follows from these three. */
const RAPTOR_2 = { thrust: (230_000 * G0 * 347) / 327, exhaustSpeed: exhaustSpeedOf(347), reference: { exhaustSpeed: exhaustSpeedOf(327), pressure: 101_325 } } as const;

/** Raptor 3: 250 tonnes-force at sea level (wikipedia-raptor), 330 s there and 350 s in space (wikipedia-super-heavy). */
const RAPTOR_3 = { thrust: (250_000 * G0 * 350) / 330, exhaustSpeed: exhaustSpeedOf(350), reference: { exhaustSpeed: exhaustSpeedOf(330), pressure: 101_325 } } as const;

/** BE-4 as it was in 2025: 2,446 kN at sea level, and 340 s in space (wikipedia-be-4). No source read gives its speed of exhaust at sea level: 310 s is judged, and the push in space follows from it. */
const BE_4 = { thrust: (2_446_000 * 340) / 310, exhaustSpeed: exhaustSpeedOf(340), reference: { exhaustSpeed: exhaustSpeedOf(310), pressure: 101_325 } } as const;

/** A stage's own feet on a ship's deck. */
const deckOf = (ship: ShipId): Deck => ({ ...FEET[DECKS[ship].stage], ...DECKS[ship] });

export const LANDINGS = [
  {
    id: "falcon-9",
    flight: "falcon-9-starlink-2019",
    craft: "booster",
    from: 40,
    empty: { value: 25_600, source: "wikipedia-falcon-9", others: [{ value: 22_200, source: "wikipedia-falcon-9-ft", note: "The Full Thrust article's table, from a French magazine of 2017." }] },
    start: 34_000,
    engine: { thrust: 981_000, exhaustSpeed: MERLIN_SPEED, reference: { exhaustSpeed: (MERLIN_SPEED * 845) / 981, pressure: 101_325 } },
    burning: [1, 1],
    least: { value: 0.4, source: "wikipedia-merlin", note: "The first stage's engine. The 39% on the same page is the second stage's." },
    spool: 1.5,
    body: { base: 10.5, side: 76.25, flank: 175, drag: 1.867 },
    stands: deckOf("ocisly"),
    brakes: { lights: 0.8, slow: [0, 0], steadies: 0 },
    limits: { speed: 6, tilt: 10 },
    near: 10,
    points: { speed: { most: 40, best: 2, none: 10 }, distance: { most: 25, best: 1, none: 26 }, tilt: { most: 20, best: 0.5, none: 10 }, left: { most: 15, best: 5_000, none: 0 } },
    wind: [0, 0, 0],
    real: {},
    burn: 27,
  },
  {
    id: "super-heavy",
    flight: "starship-flight-5",
    craft: "booster",
    from: 40,
    empty: { value: 275_000, source: "wikipedia-super-heavy", note: "The article's figure for the 71 m booster." },
    // what the real burn takes by the figures here, about 48 t, and some 17 t more
    start: 340_000,
    engine: { ...RAPTOR_2, thrust: 13 * RAPTOR_2.thrust },
    burning: [13, 3],
    // three of the thirteen, each at 40%: no source read here says how far a Raptor can be turned down
    least: (3 * 0.4) / 13,
    spool: 1.5,
    body: { base: 63.6, side: 209, flank: 640, drag: 1.973 },
    stands: { kind: "tower", rails: 123, pins: 64.6, hull: 4.5, tall: 71, hinge: 15.6, reach: 11, open: 26, closes: [16, 2], wall: [21.5, 6.5, 146.3], mount: [14, 21] },
    brakes: { lights: 0.34, slow: [220, 18], steadies: 260 },
    limits: { speed: 4, tilt: 5 },
    near: 2.5,
    points: { speed: { most: 40, best: 2, none: 6 }, distance: { most: 25, best: 0.5, none: 8 }, tilt: { most: 20, best: 0.5, none: 5 }, left: { most: 15, best: 16_000, none: 0 } },
    wind: [0, 0, 0],
    real: {},
    burn: 26,
  },
  {
    id: "starship",
    flight: "starship-flight-16",
    craft: "ship",
    from: 40,
    empty: { value: 100_000, source: "wikipedia-ship", note: "The article's figure for the first ships. It has none for this one." },
    start: 127_000,
    engine: { ...RAPTOR_3, thrust: 3 * RAPTOR_3.thrust },
    burning: [3, 1],
    least: 0.4 / 3,
    spool: 1.5,
    body: { base: 63.6, side: 0, flank: 330, drag: 0.25 },
    stands: { kind: "tower", rails: 123, pins: 36.5, hull: 4.5, tall: 52.1, hinge: 15.6, reach: 11, open: 26, closes: [16, 2], wall: [21.5, 6.5, 146.3], mount: [14, 21] },
    brakes: { lights: 0.3, slow: [80, 12], steadies: 260 },
    flip: { at: 800, power: 0.4 },
    limits: { speed: 4, tilt: 5 },
    near: 2.5,
    points: { speed: { most: 40, best: 2, none: 6 }, distance: { most: 25, best: 0.5, none: 8 }, tilt: { most: 20, best: 0.5, none: 5 }, left: { most: 15, best: 15_000, none: 0 } },
    wind: [0, 0, 0],
    real: {},
    burn: 18,
  },
  {
    id: "new-glenn",
    flight: null,
    craft: "booster",
    from: 50,
    empty: { value: 100_000, source: "wikipedia-be-4", estimate: true, derivation: "No source gives it. This is what one BE-4 at its least power holds up at sea level: 40% of 2,446 kN." },
    start: 130_000,
    engine: BE_4,
    burning: [1, 1],
    least: { value: 0.4, source: "wikipedia-be-4" },
    spool: 1.5,
    // the aft end is 8.6 m across as it is drawn; the drag lies between what the paths of a Falcon 9 and a Super Heavy were fitted with
    body: { base: 58, side: 150, flank: 410, drag: 1.9 },
    stands: deckOf("jacklyn"),
    brakes: { lights: 0.55, slow: [0, 0], steadies: 260 },
    limits: { speed: 6, tilt: 10 },
    near: 10,
    points: { speed: { most: 40, best: 2, none: 10 }, distance: { most: 25, best: 1, none: 30 }, tilt: { most: 20, best: 0.5, none: 10 }, left: { most: 15, best: 5_000, none: 0 } },
    wind: [0, 0, 0],
    real: {},
    burn: 42,
  },
  {
    id: "apollo-11",
    flight: null,
    craft: "ship",
    from: 138,
    empty: { value: 7_127, source: "apollo-11-mission-report", estimate: true, derivation: "Its weight on the Moon, 7,327 kg (table A-I), less what could still be burned: 50 seconds of hovering, worked out after the flight." },
    // what the real crew burned by the figures here, and what they had left
    start: 7_890,
    engine: { thrust: 46_706, exhaustSpeed: exhaustSpeedOf(305) },
    burning: [1, 1],
    least: { value: 0.1, source: "nasa-lm-descent-engine" },
    most: { power: 0.925, skips: [0.65, 0.925] },
    spool: 1.2,
    body: { base: 0, side: 0, flank: 0, drag: 0 },
    stands: { kind: "ground", legs: 0.43, foot: 4.24, round: [0, 90, 180, 270], rise: 0.61 },
    brakes: { lights: 0.06, slow: [0, 0], steadies: 200, glides: [0.45, 0.018, 2.8], grip: 1.2, leans: 0.2 },
    limits: { speed: 3.05, tilt: 12, side: 1.22 },
    near: 40,
    points: { speed: { most: 40, best: 0.9, none: 3.05 }, distance: { most: 25, best: 10, none: 300 }, tilt: { most: 20, best: 5, none: 12 }, left: { most: 15, best: 200, none: 0 } },
    wind: [0, 0, 0],
    real: {
      speed: { value: 0.82, source: "apollo-11-mission-report", derivation: "1.7 feet a second down and 2.1 to the left." },
      distance: { value: 0, source: "lroc-human-features" },
      tilt: { value: 4.5, source: "apollo-11-mission-report" },
      left: { value: 200, source: "apollo-11-mission-report", estimate: true, derivation: "50 seconds of hovering at 4 kg a second." },
    },
    burn: 138,
  },
] as const satisfies readonly Landing[];

export type LandingId = (typeof LANDINGS)[number]["id"];

/** The least part of full power that keeps the engines burning. */
export const leastOf = ({ least }: Landing): number => (typeof least === "number" ? least : least.value!);
/** The power that an engine gives where it is asked for this much: never in a range where it must not run. */
export const givenAt = ({ most }: Landing, power: number): number => (!most || power <= most.skips[0] ? power : power * power < most.skips[0] * most.skips[1] ? most.skips[0] : most.power);
/** The power for a part of the lever's way, 0 (the least) to 1 (all): each step up makes it stronger by the same factor, so that a small power can be set as finely as a big one. */
export const powerAt = (landing: Landing, way: number): number => leastOf(landing) ** (1 - way);
/** The lever's way for a power, back from {@link powerAt}. */
export const wayTo = (landing: Landing, power: number): number => 1 - Math.log(Math.min(1, power)) / Math.log(leastOf(landing));

/** Whose words are said of a place to land. */
export type Place = Landing["stands"]["kind"] | "pad";
export const placeOf = ({ stands }: Landing): Place => (stands.kind === "deck" && stands.pad ? "pad" : stands.kind);

/** The ships that a landing can end on, the one that it begins with first. A tower has none. */
export const shipsOf = (id: string): ShipId[] => (Object.keys(DECKS) as ShipId[]).filter((ship) => DECKS[ship].stage === id);

/** A landing, on one of its ships if that is given. */
export const landingOf = (id: string | null, ship?: ShipId | null): Landing => {
  const landing = LANDINGS.find((one) => one.id === id) ?? LANDINGS[0];
  return ship ? { ...landing, stands: deckOf(ship) } : landing;
};
