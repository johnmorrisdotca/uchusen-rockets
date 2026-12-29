// The small craft's design figures: the dry mass from the space each craft takes up, the propellant from its drawn tanks or as a multiple of the dry mass, and an engine of its kind. No source gives any of them: every
// number here is a design choice of this package's fictional programme. Pure: no three.js and no DOM.
import { G0 } from "../../../journey/constants.ts";
import { PROPELLANT_T_PER_M3, tankVolumeM3 } from "../kaminari-concepts/dims.ts";
import type { Envelope } from "./clearance.ts";
import type { AtcId } from "./names.ts";

/**
 * A craft's kind of engine, by its specific impulse in seconds.
 * - chemical: a good vacuum engine of today, so a craft can refuel at any port.
 * - cold gas: what the pulsed jets of a work pod or a drone give, and safe beside a hull.
 */
export const ISP_S = { chemical: 360, coldGas: 70 } as const;

/** The dry mass of a cubic metre of the space a craft takes up, tonnes: a cabin's thin pressure shell and fittings, an open frame, and a packed instrument drum. */
export const DRY_T_PER_M3 = { cabin: 0.04, frame: 0.01, instruments: 0.15 } as const;

/** The tug's two drawn tanks: radius and length, metres. */
export const TUG_TANKS = { count: 2, r: 2.3, length: 9.4 } as const;

interface Design {
  build: keyof typeof DRY_T_PER_M3;
  engine: keyof typeof ISP_S;
  thrustN: number;
  /** Propellant as a multiple of the dry mass; the tug's comes from its drawn tanks instead. */
  load: number | "tanks";
}

/** What was chosen for each craft: its build, its engine, the thrust of all of it, and its load. */
export const CRAFT_DESIGN: Readonly<Record<AtcId, Design>> = {
  // a transfer craft between ships, with about the reach of a service module
  "crew-shuttle": { build: "cabin", engine: "chemical", thrustN: 100_000, load: 0.6 },
  // hauls containers, so it carries what its two tanks hold
  "cargo-tug": { build: "frame", engine: "chemical", thrustN: 400_000, load: "tanks" },
  // reaches a casualty sooner and comes back heavier than it went
  "rescue-cutter": { build: "cabin", engine: "chemical", thrustN: 300_000, load: 1 },
  // lands on a moon and leaves it again: the descent engine of the Lunar Module's order of thrust
  "survey-lander": { build: "frame", engine: "chemical", thrustN: 45_000, load: 1.5 },
  "survey-drone": { build: "instruments", engine: "coldGas", thrustN: 20, load: 0.15 },
  "eva-pod": { build: "cabin", engine: "coldGas", thrustN: 100, load: 0.1 },
};

/** One craft's figures: tonnes, newtons, metres a second, watts and kilograms a second. */
export function craftFigures(id: AtcId, envelope: Envelope) {
  const design = CRAFT_DESIGN[id];
  const dryT = (Math.PI / 4) * envelope.across * envelope.deep * envelope.long * DRY_T_PER_M3[design.build];
  const propellantT = design.load === "tanks" ? TUG_TANKS.count * tankVolumeM3(TUG_TANKS.r, TUG_TANKS.length) * PROPELLANT_T_PER_M3 : dryT * design.load;
  const exhaustMs = ISP_S[design.engine] * G0;
  const fullT = dryT + propellantT;
  return {
    dryT,
    propellantT,
    fullT,
    thrustN: design.thrustN,
    ispS: ISP_S[design.engine],
    exhaustMs,
    jetPowerW: (design.thrustN * exhaustMs) / 2,
    flowKgS: design.thrustN / exhaustMs,
    accelerationG: design.thrustN / (fullT * 1000 * G0),
    emptyAccelerationG: design.thrustN / (dryT * 1000 * G0),
    deltaVMs: exhaustMs * Math.log(fullT / dryT),
  };
}
