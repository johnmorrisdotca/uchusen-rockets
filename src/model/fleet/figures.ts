// The figures every SPX ship publishes, worked from a few numbers of each: masses, thrust, exhaust speed and jet power. One set of rows, so the ships can be compared, and two example trips flown with the journey's
// own arithmetic. Every figure is a design of this package's fictional programme. Pure: no three.js and no DOM.
import { AU_M, C, DAY_S, G0, LY_M, PERIOD_DAYS, YEAR_S } from "../../journey/constants.ts";
import { PROXIMA_LY } from "../../journey/coast.ts";
import { flipAndBurn } from "../../journey/physics.ts";
import { rangeLightYears } from "./ship-02/journey.ts";

/** What a ship is, for the figures. Tonnes, newtons, watts and fractions of the speed of light. */
export interface Figures {
  /** Everything that is neither propellant nor cargo. */
  dryT: number;
  /** Cargo, and people where the design weighs them apart. */
  payloadT: number;
  propellantT: number;
  /** The part of the propellant that no trip may plan on. */
  reserveT: number;
  thrustN: number;
  exhaustOfC: number;
  jetPowerW: number;
  /** Rest mass leaving the tanks per second at full thrust, where the design specifies it. */
  flowKgS?: number;
  /** The fastest the bow's dust shield allows, where the design says. */
  shieldOfC?: number;
  /** Why the ship lists no cargo. */
  noCargo?: string;
}

/** The time a ship takes to turn end for end, seconds: ten minutes, as taken for the first Kaminari. */
export const FLIP_S = 600;

/** From the Earth's orbit to Mars's, metres: the gap between the two mean distances from the Sun, by Kepler's third law from the two periods. */
export const MARS_M = ((PERIOD_DAYS.mars! / PERIOD_DAYS.earth!) ** (2 / 3) - 1) * AU_M;

export function relativisticFlow(thrustN: number, exhaustOfC: number): number {
  const gamma = 1 / Math.sqrt(1 - exhaustOfC * exhaustOfC);
  return thrustN / (gamma * exhaustOfC * C);
}

/** The power an exhaust carries for a thrust, by the relativistic arithmetic ISV Hanabusa's cards use: the rest mass that leaves each second, times c^2, times (gamma - 1). */
export function jetPowerFor(thrustN: number, exhaustOfC: number): number {
  const gamma = 1 / Math.sqrt(1 - exhaustOfC * exhaustOfC);
  const flow = relativisticFlow(thrustN, exhaustOfC);
  return flow * (gamma - 1) * C * C;
}

/** The thrust a jet power gives: `jetPowerFor` the other way round. */
export const thrustFor = (jetPowerW: number, exhaustOfC: number): number => jetPowerW / jetPowerFor(1, exhaustOfC);

export const fullMassT = (f: Figures): number => f.dryT + f.payloadT + f.propellantT;

/** The rated acceleration in g: the thrust on the full mass, to three figures. */
export const ratedG = (f: Figures): number => Number((f.thrustN / (fullMassT(f) * 1000 * G0)).toPrecision(3));

/** The rapidity (the on-board change of speed over c) of burning this much of the propellant. */
const rapidityOf = (f: Figures, burnT: number): number => f.exhaustOfC * Math.log(fullMassT(f) / (fullMassT(f) - burnT));

/** The highest speed of a trip that starts and ends at rest, as a fraction of c. */
export function topSpeed(f: Figures): number {
  return Math.min(Math.tanh(rapidityOf(f, f.propellantT - f.reserveT) / 2), f.shieldOfC ?? 1);
}

/** A trip between two places at rest: burning all the way where the propellant and the shield allow it, and with a coast between two burns where they do not. */
export function exampleTrip(f: Figures, distanceM: number): { burnsAllTheWay: boolean; neededT: number; properS: number; frameS: number; peakOfC: number } {
  const a = ratedG(f) * G0;
  const plan = flipAndBurn(distanceM, a, FLIP_S);
  const neededT = fullMassT(f) * (1 - Math.exp((-2 * plan.rapidity) / f.exhaustOfC));
  const usableT = f.propellantT - f.reserveT;
  if (neededT <= usableT && plan.peakSpeed <= (f.shieldOfC ?? 1) * C) return { burnsAllTheWay: true, neededT, properS: plan.properSeconds, frameS: plan.frameSeconds, peakOfC: plan.peakSpeed / C };
  const rapidity = Math.min(rapidityOf(f, usableT) / 2, Math.atanh(f.shieldOfC ?? 1));
  const speed = C * Math.tanh(rapidity);
  const coastM = distanceM - ((2 * C * C) / a) * (Math.cosh(rapidity) - 1) - speed * FLIP_S;
  return {
    burnsAllTheWay: false,
    neededT,
    properS: (2 * C * rapidity) / a + (coastM / speed + FLIP_S) / Math.cosh(rapidity),
    frameS: (2 * C * Math.sinh(rapidity)) / a + coastM / speed + FLIP_S,
    peakOfC: speed / C,
  };
}

/** One row of a specification. */
export interface FigureRow {
  name: string;
  value: string;
  note?: string;
}

const tonnes = (value: number): string => `${Math.round(value).toLocaleString("en-US")} t`;
const long = (seconds: number): string => (seconds < YEAR_S ? `${(seconds / DAY_S).toFixed(1)} days` : `${(seconds / YEAR_S).toFixed(1)} years`);

function tripRow(f: Figures, name: string, distanceM: number, distance: string): FigureRow {
  const trip = exampleTrip(f, distanceM);
  const home = `${long(trip.frameS)} on Earth's clocks`;
  if (trip.burnsAllTheWay) return { name, value: `${long(trip.properS)} on board`, note: `${distance}; ${home}; ${tonnes(trip.neededT)} of propellant` };
  const usableT = f.propellantT - f.reserveT;
  const why = trip.neededT > usableT ? `it would need ${tonnes(trip.neededT)} of propellant and can spend ${tonnes(usableT)}` : `it would pass the ${f.shieldOfC} c the dust shield allows`;
  return { name, value: `cannot burn all the way; ${long(trip.properS)} on board with a coast at ${trip.peakOfC.toFixed(3)} c`, note: `${distance}; ${why}; ${home}` };
}

/**
 * A ship's specification with the figures every SPX ship has: the rows it already states are kept as they are, and the ones it does not are added after them.
 */
export function withFigures(stated: readonly FigureRow[], f: Figures): FigureRow[] {
  const full = fullMassT(f);
  const g = ratedG(f);
  const usableT = f.propellantT - f.reserveT;
  const speed = f.exhaustOfC * C;
  const flow = f.flowKgS ?? f.thrustN / speed;
  const all = rapidityOf(f, f.propellantT);
  const fuelled = rangeLightYears(full / (full - usableT), f.exhaustOfC, g);
  const shielded = f.shieldOfC === undefined ? Infinity : (2 * C * C * (Math.cosh(Math.atanh(f.shieldOfC)) - 1)) / (g * G0) / LY_M;
  const rows: FigureRow[] = [
    { name: "Dry mass", value: tonnes(f.dryT) },
    { name: "Propellant", value: tonnes(f.propellantT), ...(f.reserveT ? { note: `${tonnes(f.reserveT)} of it protected reserve` } : {}) },
    { name: "Full mass", value: tonnes(full) },
    f.payloadT ? { name: "Cargo", value: tonnes(f.payloadT) } : { name: "Cargo", value: "none listed", ...(f.noCargo ? { note: f.noCargo } : {}) },
    { name: "Main thrust", value: `${(f.thrustN / 1e6).toFixed(1)} MN` },
    { name: "Exhaust speed", value: `${f.exhaustOfC} c`, note: `${Math.round(speed / 1000).toLocaleString("en-US")} km/s` },
    { name: "Specific impulse", value: `${(speed / G0 / 1e6).toFixed(1)} million seconds` },
    { name: "Jet power", value: `${(f.jetPowerW / 1e15).toPrecision(3)} PW` },
    { name: "Propellant flow", value: `${flow.toPrecision(3)} kg/s`, note: "out of the tanks at full thrust" },
    { name: "Acceleration", value: `${g} g` },
    { name: "Acceleration, tanks empty", value: `${(f.thrustN / ((full - f.propellantT) * 1000 * G0)).toPrecision(3)} g`, note: "at full thrust" },
    { name: "Delta-v, all propellant", value: `${all.toFixed(2)} c`, note: `added up on board; from rest that is a speed of ${Math.tanh(all).toFixed(2)} c` },
    { name: "Top speed", value: `${topSpeed(f).toFixed(3)} c`, note: `of a trip that ends at rest${f.reserveT ? ", with the reserve kept" : ""}${topSpeed(f) === f.shieldOfC ? "; the dust shield's limit" : ""}` },
    { name: "Range", value: `${Math.min(fuelled, shielded).toFixed(2)} light years`, note: `the longest trip that burns all the way, at ${g} g` },
    { name: "Burn time", value: `${long(usableT * 1000 / flow)} at full thrust`, note: "longer when throttled to hold the acceleration" },
    tripRow(f, "Earth to Mars", MARS_M, `${(MARS_M / AU_M).toFixed(2)} AU, between the two mean orbits`),
    tripRow(f, "Earth to Proxima Centauri", PROXIMA_LY * LY_M, `${PROXIMA_LY} light years`),
  ];
  const have = new Set(stated.map((row) => row.name));
  return [...stated, ...rows.filter((row) => !have.has(row.name))];
}
