// ISV Hanabusa's approved performance and masses, with no drawing code, so that the journey can read them. Pure.
import { G0 } from "../../../journey/constants.ts";
import { type Figures, jetPowerFor } from "../figures.ts";

/** The approved performance: 0.060 g sustained, 0.70 c effective exhaust, 0.55 c shield limit. */
export const DRIVE = { acceleration: 0.06, exhaustOfC: 0.7, shieldLimitOfC: 0.55, thrusters: 19, trimPods: 6 } as const;

/** Departure mass in tonnes: the ship empty, its propellant and the protected reserve of it kept for the brake. */
export const MASS = { inert: 60_000, propellant: 265_000, reserve: 12_000, full: 325_000, crew: 1_200 } as const;

const thrustN = MASS.full * 1000 * DRIVE.acceleration * G0;

/** Her figures: the dry mass is the ship empty; she lists no cargo. */
export const FIGURES: Figures = { dryT: MASS.inert, payloadT: 0, propellantT: MASS.propellant, reserveT: MASS.reserve, thrustN, exhaustOfC: DRIVE.exhaustOfC, jetPowerW: jetPowerFor(thrustN, DRIVE.exhaustOfC), shieldOfC: DRIVE.shieldLimitOfC, noCargo: "a habitat, not a carrier" };
