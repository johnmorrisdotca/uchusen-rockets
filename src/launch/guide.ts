// What the computer would do with the rocket at this moment: where it would point the nose and how much power it would give. It flies with this where it helps, and the mark on the picture shows it where it does not. Pure.
import { EARTH, EQUATOR_M, RAD } from "../flightpath/earth.ts";
import { dot, length } from "../physics/vector.ts";
import { clamp, type Fly, groundSpeed, type Launch, massOf, orbitOf, stageOf, type Wish, waysAt } from "./fly.ts";

const GM = EARTH[0]!.gm;
/** The way up in the air: at each speed against the ground, metres a second, how far the nose leans, degrees. Chosen so that it keeps to the way it flies while the air is thick. */
const LEAN = [[60, 0], [100, 3], [200, 14], [300, 24], [450, 36], [700, 47], [1_000, 55], [1_500, 62], [2_300, 67]] as const;
/** Less power than all while the air pushes harder than this, pascals, and the least that it goes down to there. */
const [EASES, EASED] = [28_000, 0.62];

const between = (table: readonly (readonly [number, number])[], at: number): number => {
  const k = table.findIndex(([x]) => at < x);
  if (k === 0) return table[0]![1];
  if (k < 0) return table[table.length - 1]![1];
  const [[a, low], [b, high]] = [table[k - 1]!, table[k]!];
  return low + ((at - a) / (b - a)) * (high - low);
};

/** The speed of a round orbit at a height over the equator's radius, metres a second. */
export const roundAt = (height: number): number => Math.sqrt(GM / (EQUATOR_M + height));

/** Seconds that the second stage still has to burn to be as fast as an orbit asks. */
export function secondsToGo(launch: Launch, fly: Fly): number {
  const { rocket: { second, orbit } } = launch;
  const { along } = waysAt(launch, fly.position);
  const missing = Math.max(0, roundAt(orbit.aims) - dot(fly.velocity, along));
  const { exhaustSpeed, thrust } = second.engine;
  return (massOf(launch, { ...fly, stage: 2 }) * exhaustSpeed * (1 - Math.exp(-missing / exhaustSpeed))) / thrust;
}

export function wishAt(launch: Launch, fly: Fly): Wish {
  const { rocket } = launch;
  if (fly.stage === 1) {
    const power = fly.push > EASES ? clamp(1 - (fly.push - EASES) / 9_000, EASED, 1) : 1;
    return { tilt: between(LEAN, groundSpeed(fly)) * RAD, power };
  }
  const { up, along } = waysAt(launch, fly.position);
  const [climb, flat] = [dot(fly.velocity, up), dot(fly.velocity, along)];
  const { low } = orbitOf(fly);
  const r = length(fly.position);
  const height = r - EQUATOR_M;
  // to be at the right height, and no longer climbing, when it is fast enough: the climb it needs falls evenly to nothing
  const togo = Math.max(20, secondsToGo(launch, fly));
  const need = (6 * (rocket.orbit.aims - height)) / togo ** 2 - (4 * climb) / togo;
  const heavy = GM / r ** 2 - flat ** 2 / r;
  const drive = stageOf(launch, fly).engine.thrust / massOf(launch, fly);
  const rise = Math.asin(clamp((need + heavy) / drive, -0.5, 0.85));
  return { tilt: Math.PI / 2 - rise, power: low >= rocket.orbit.least + 25_000 ? 0 : 1 };
}
