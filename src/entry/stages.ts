// The stages that are flown home by hand from where they part, in figures: each has the page that it comes from, or says that this package chose it. The mass, the engine and the air on it are its landing's own. Pure.
import type { Figure } from "../data/types.ts";
import type { LandingId } from "../land/landings.ts";

export interface Homeward {
  /** The landing at the end of its way. */
  landing: LandingId;
  /** Engines that burn on the way into the air. */
  engines: Figure;
  /** Kilograms where the stages part, with what it still has in its tanks. */
  mass: number;
  /** The real burn: seconds after liftoff. */
  burn: readonly [start: number, end: number];
  /** The part of full power that the computer burns with, and the height at which it begins, metres. */
  power: number;
  below: number;
  /** Half as wide as the end that meets the air, metres. */
  blunt: number;
  /** What it stands: the push of the air, the part of that from the side, both pascals, and the heat at the middle of its end, watts a square metre. */
  limits: { push: number; bend: number; heat: number };
}

export const HOMEWARD = [
  {
    landing: "falcon-9",
    engines: { value: 3, source: "nasa-retropropulsion", note: "Three were lit for the first burn on the stage's first way back, in September 2013." },
    // no source: what its landing starts with, what the burn takes, and a little more
    mass: 44_300,
    burn: [380, 401],
    // no source: with three engines at this power the burn slows it as much as the replay of this flight has it
    power: 0.53,
    below: 59_500,
    blunt: 1.83,
    // no source gives any of these. They let the real way through, and not one without the burn
    limits: { push: 90_000, bend: 15_000, heat: 130_000 },
  },
] as const satisfies readonly Homeward[];
