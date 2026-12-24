// The landings that can be flown by hand: each is a real one, and starts on its real path. The masses and the engine have a source; what has none is said to be this package's own.
import type { Figure } from "../data/types.ts";
import type { FlightPathId } from "../flightpath/catalogue.ts";
import { type Engine, exhaustSpeedOf } from "../physics/rocket.ts";
import type { Vec3 } from "../physics/vector.ts";

/** What is measured when it is down. */
export type Measure = "speed" | "distance" | "tilt" | "left";

export interface Landing {
  id: string;
  flight: FlightPathId;
  craft: "booster" | "ship";
  /** How long before the end of the real path it starts, seconds. */
  from: number;
  /** Kilograms without propellant. */
  empty: Figure;
  /** Kilograms at the start. No source gives it: it is the mass that the real path was calculated with. */
  start: number;
  engine: Engine;
  /** The least an engine that burns can be turned down to, as a part of its full power. */
  least: Figure;
  /** Seconds from no power to full power. */
  spool: number;
  /** How the air takes hold of it: square metres of its end and of its side, and the drag that the real path was fitted with. */
  body: { base: number; flank: number; drag: number };
  /** What it stands on, metres: how high its engines and how far out its feet are, the height of the deck above the sea, the hull's length and the deck's width. `clear` is half the outline of the deck between the walls at its ends, along the ship and across it from the middle of the rings, and `hull` is where the hull begins and ends and half its width: both as the ship is drawn. */
  stands: { legs: number; foot: number; deck: number; long: Figure; wide: Figure; clear: readonly (readonly [number, number])[]; hull: readonly [number, number, number] };
  /** Metres a second, east, up and south. */
  wind: Vec3;
  /** What is known of the real landing, metres a second, metres, degrees and kilograms. Empty where nothing is. */
  real: Partial<Record<Measure, Figure>>;
  /** How long the real landing burn took, seconds: calculated, not recorded. */
  burn: number;
}

/** Merlin 1D, full power (wikipedia-merlin): 311 s and 981 kN in space, 845 kN at sea level. */
const MERLIN_SPEED = exhaustSpeedOf(311);

export const LANDINGS = [
  {
    id: "falcon-9",
    flight: "falcon-9-starlink-2019",
    craft: "booster",
    from: 40,
    empty: { value: 25_600, source: "wikipedia-falcon-9", others: [{ value: 22_200, source: "wikipedia-falcon-9-ft", note: "The Full Thrust article's table, from a French magazine of 2017." }] },
    start: 34_000,
    engine: { thrust: 981_000, exhaustSpeed: MERLIN_SPEED, reference: { exhaustSpeed: (MERLIN_SPEED * 845) / 981, pressure: 101_325 } },
    least: { value: 0.4, source: "wikipedia-merlin", note: "The first stage's engine. The 39% on the same page is the second stage's." },
    spool: 1.5,
    body: { base: 10.5, flank: 175, drag: 1.867 },
    stands: { legs: 2, foot: 10.2, deck: 3.92, long: { value: 91.44, source: "mcdonough-barges" }, wide: { value: 46, source: "space-offshore-ocisly" }, clear: [[-28.4, 15.24], [-18, 23], [18, 23], [31, 15.24], [35.3, 15.24]], hull: [-40.5, 50.94, 15.24] },
    wind: [0, 0, 0],
    real: {},
    burn: 27,
  },
] as const satisfies readonly Landing[];

export type LandingId = (typeof LANDINGS)[number]["id"];

export const landingOf = (id: string | null): Landing => LANDINGS.find((one) => one.id === id) ?? LANDINGS[0];
