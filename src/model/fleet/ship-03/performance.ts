// The Romurusu class's approved performance, with no drawing code, so that the journey can read it. The masses are in dims.ts. Pure.
import { G0 } from "../../../journey/constants.ts";
import { type Figures, jetPowerFor } from "../figures.ts";
import { MASS, MASS_ARIAKE } from "./dims.ts";

/** The approved performance: 0.040 g sustained, 0.63 c effective exhaust, 0.400 c shield limit. */
export const DRIVE = { acceleration: 0.04, exhaustOfC: 0.63, shieldLimitOfC: 0.4, briefPeakG: 0.05, briefPeakSeconds: 120 } as const;

// The same two drives on both ships, so the thrust is Miyamoto's on either and the heavier Ariake accelerates more slowly. The dry mass of the class table has the cargo inside it; the figures count it apart.
const thrustN = MASS.full * 1000 * DRIVE.acceleration * G0;
const figuresOf = (mass: { inert: number; propellant: number; cargo: number; reserve: number }): Figures => ({ dryT: mass.inert - mass.cargo, payloadT: mass.cargo, propellantT: mass.propellant, reserveT: mass.reserve, thrustN, exhaustOfC: DRIVE.exhaustOfC, jetPowerW: jetPowerFor(thrustN, DRIVE.exhaustOfC), shieldOfC: DRIVE.shieldLimitOfC });

/** The two sisters' figures. */
export const FIGURES = { miyamoto: figuresOf(MASS), ariake: figuresOf(MASS_ARIAKE) } as const;
