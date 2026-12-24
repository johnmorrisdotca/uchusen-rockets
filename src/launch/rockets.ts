// The rocket that is flown to orbit by hand, in figures: each has the page that it comes from, or says that this package chose it. Pure.
import type { Figure } from "../data/types.ts";
import { type Engine, exhaustSpeedOf } from "../physics/rocket.ts";

/** One stage. Kilograms, metres and seconds. */
export interface Stage {
  empty: Figure;
  propellant: Figure;
  engine: Engine;
  engines: number;
  /** The least part of full power that keeps the engines burning. */
  least: Figure;
  /** Seconds from no power to full power. */
  spool: number;
  /** A solid motor: once lit it burns until it is empty. */
  solid?: true;
  /** Seconds after the start that it is lit, where that is not at once. */
  lights?: number;
}

/** Boosters of one kind that stand beside the first stage, are lit together, and leave when they are empty. */
export interface Sides {
  stage: Stage;
  count: number;
  lights: number;
}

export interface LaunchRocket {
  id: string;
  flight: string;
  first: Stage;
  second: Stage;
  /** The stages over the second one, from below. */
  more?: readonly Stage[];
  sides?: readonly Sides[];
  /** The reader built it from parts: there is no real flight to set beside it. */
  own?: true;
  fairing: Figure;
  payload: Figure;
  /** Seconds from the parting of the stages to the second one's engine. */
  coasts: Figure;
  /** How the air takes hold of it, square metres: the widest part from the front, and a side for each stage. */
  body: { front: number; side: number; flank: number };
  /** The air's push that it stands, pascals, and the part of that push that comes from the side, from the angle between its nose and the way it flies. No source gives the real limits. */
  limits: { push: number; bend: number };
  /** The fairing leaves on its own over this height, metres. */
  bare: number;
  /** The way it leaves: degrees from north by east. */
  heading: number;
  /** The lowest point of an orbit that counts, and the height that the computer flies to, metres over the equator's radius. */
  orbit: { least: number; aims: number };
  /** The orbit in which the real flight let its satellites go, metres over the equator's radius. */
  real?: { low: Figure; high: Figure };
}

/** Sea level. */
const SEA = 101_325;
/** An engine by its thrust in space and at sea level, newtons, and its specific impulse in space, seconds. */
export const engineOf = (space: number, sea: number, spaceSeconds: number): Engine => ({ thrust: space, exhaustSpeed: exhaustSpeedOf(spaceSeconds), reference: { exhaustSpeed: (exhaustSpeedOf(spaceSeconds) * sea) / space, pressure: SEA } });

const FALCON = "wikipedia-falcon-9";

export const LAUNCH_ROCKETS = [
  {
    id: "falcon-9",
    flight: "falcon-9-starlink-2019",
    first: {
      empty: { value: 25_600, source: FALCON },
      propellant: { value: 395_700, source: FALCON },
      // 7,607 kN at sea level, 8,227 kN and 312 s in space, all three from the same table
      engine: engineOf(8_227_000, 7_607_000, 312),
      engines: 9,
      least: { value: 0.57, source: "wikipedia-falcon-9-block-5", note: "108,300 of 190,000 pounds of force, for each engine." },
      spool: 1.5,
    },
    second: {
      empty: { value: 3_900, source: FALCON },
      propellant: { value: 92_670, source: FALCON },
      engine: { thrust: 981_000, exhaustSpeed: exhaustSpeedOf(348) },
      engines: 1,
      least: { value: 0.39, source: "wikipedia-merlin" },
      spool: 2,
    },
    fairing: { value: 1_700, source: "wikipedia-falcon-9-ft" },
    payload: { value: 15_600, source: "wikipedia-falcon-launches-2010s", note: "60 satellites, on the flight of 11 November 2019." },
    coasts: { value: 8, source: "sfn-starlink-2019", note: "Planned: the stages part at 156 s, and the engine lights at 164 s." },
    body: { front: 21.2, side: 42, flank: 250 },
    limits: { push: 50_000, bend: 4_000 },
    bare: 110_000,
    heading: 45,
    orbit: { least: 150_000, aims: 200_000 },
    real: { low: { value: 298_000, source: "gcat-satcat" }, high: { value: 300_000, source: "gcat-satcat", note: "The first of its 60 satellites, on 14 November 2019. A second burn of 2 seconds had made the orbit round." } },
  },
] as const satisfies readonly LaunchRocket[];
