import { type Figures, jetPowerFor, relativisticFlow } from "../figures.ts";

const thrustN = 12e6;
const exhaustOfC = 0.4;

export const FIGURES: Figures = {
  dryT: 32000,
  payloadT: 2000,
  propellantT: 74000,
  reserveT: 4000,
  thrustN,
  exhaustOfC,
  jetPowerW: jetPowerFor(thrustN, exhaustOfC),
  flowKgS: relativisticFlow(thrustN, exhaustOfC),
  shieldOfC: 0.17,
};
