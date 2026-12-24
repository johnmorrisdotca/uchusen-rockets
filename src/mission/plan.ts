// One flight with both of its stages brought to where they belong, in figures: the launch's own rocket, less what its first stage keeps for its way home, and that stage as heavy as it then is. Pure.
import { HOMEWARD, type Homeward } from "../entry/stages.ts";
import { LAUNCH_ROCKETS, type LaunchRocket } from "../launch/rockets.ts";

export interface Plan {
  /** The rocket as it is launched: what the first stage keeps counts as a part of its empty weight. */
  rocket: LaunchRocket;
  /** The first stage on its way home. */
  stage: Homeward;
  /** Kilograms of propellant that the first stage keeps. */
  keeps: number;
}

/**
 * Kilograms that the first stage keeps. No source gives it. It is what three engines at full power burn in the 21 seconds of the real burn, and what the landing starts with.
 * With it the stages part 30 metres a second faster than the real ones did, about 1%, and the stage comes back to the real ship's place.
 */
const KEEPS = 28_700;

export function planOf(): Plan {
  const [rocket] = LAUNCH_ROCKETS;
  const [stage] = HOMEWARD;
  const { first } = rocket;
  const heavy = first.empty.value! + KEEPS;
  return {
    rocket: { ...rocket, first: { ...first, propellant: { ...first.propellant, value: first.propellant.value! - KEEPS }, empty: { ...first.empty, value: heavy } } },
    // the same burn for a heavier stage
    stage: { ...stage, mass: heavy, power: (stage.power * heavy) / stage.mass },
    keeps: KEEPS,
  };
}
