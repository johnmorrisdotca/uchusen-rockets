// How a craft's moving parts stand along its flight. No source gives a flap's or a fin's angle second by second: all of it is worked out here to be believable, from where the craft is and what it is doing, and counts as calculated. The same moment always gives the same pose. Pure.
import type { CraftState, FlightPath, Vehicle } from "../flightpath/types.ts";
import { standardAtmosphere } from "../physics/atmosphere.ts";
import type { RocketPose } from "../pose.ts";
import { ease, mix } from "./place.ts";

/** Air density, kilograms a cubic metre, thinning evenly above the standard atmosphere's top. */
export const densityAt = (height: number): number => standardAtmosphere(Math.max(0, height))?.density ?? 6.96e-6 * Math.exp(-(height - 86_000) / 6_600);
/** Air pressure as a part of sea level's. */
export const pressureAt = (height: number): number => (standardAtmosphere(Math.max(0, height))?.pressure ?? 0.373 * Math.exp(-(height - 86_000) / 6_600)) / 101_325;

/** How brightly the air round a craft glows, 0 to 1: with the square root of the air's density and the cube of the speed, as heating goes. Slower than a few times the speed of sound there is nothing to see. */
export const glowAt = (height: number, speed: number): number => Math.min(1, (Math.sqrt(densityAt(height)) * speed ** 3) / 2.6e9) * ease(1_900, 4_200, speed);

/** A small steady wandering, between -1 and 1, different for each `k`. */
const wander = (t: number, k: number): number => 0.5 * Math.sin(t * 0.83 + k * 2.4) + 0.3 * Math.sin(t * 1.71 + k * 4.1) + 0.2 * Math.sin(t * 3.13 + k * 1.3);

const timeOf = (path: FlightPath, id: string): number | undefined => path.events.find((event) => event.id === id)?.t;

/** How hard the air pushes, 0 to 1. */
const push = (state: CraftState): number => Math.min(1, (0.5 * densityAt(state.height) * state.speed ** 2) / 12_000);

function shipPose(path: FlightPath, state: CraftState): RocketPose {
  const { t } = state;
  const entry = timeOf(path, "entry");
  if (entry === undefined || t < entry - 90) return { flaps: { fore: 0, aft: 0 } };
  // a ship that was lost on the way in never turned upright
  const flip = timeOf(path, "flip") ?? 1e9;
  const out = ease(entry - 90, entry - 60, t);
  // steering, harder where the air is thick
  const trim = 2 + 8 * push(state);
  const fold = ease(flip - 0.6, flip + 2.6, t);
  const angle = (rest: number, k: number) => mix(out * rest + out * trim * wander(t, k), 60, fold);
  return { flaps: { fore: [angle(38, 1), angle(38, 2)], aft: [angle(30, 3), angle(30, 4)] } };
}

function boosterPose(path: FlightPath, craft: Vehicle, state: CraftState, folding: boolean): RocketPose {
  const { t } = state;
  if (state.phase === "joined" || state.phase === "waiting") return folding ? { fins: 0, finsOut: 0, legs: 0 } : { fins: 0 };
  const track = path.tracks[craft];
  const end = track ? track.t[track.t.length - 1]! : path.end;
  const force = push(state) * ease(-20, -200, state.climb);
  const fins = [1, 2, 3, 4].map((k) => (2 + 12 * force) * force * wander(t * 0.9, k));
  if (!folding) return { fins };
  return { fins, finsOut: ease((track?.t[0] ?? path.parted) + 12, (track?.t[0] ?? path.parted) + 24, t), legs: track?.ending === "landed" ? ease(end - 7, end - 3.5, t) : 0 };
}

/** The pose of a craft: flaps on a Starship's ship, and fins and legs on the others. `folding` is for a first stage whose fins and legs lie along the hull until they are needed. */
export const poseAt = (path: FlightPath, craft: Vehicle, state: CraftState, folding: boolean): RocketPose => (craft === "ship" ? shipPose(path, state) : boosterPose(path, craft, state, folding));

/** How far the tower's arms have closed, 0 to 1: shut on a caught craft over its last seconds, and wide again while nothing hangs in them. */
export function armsAt(path: FlightPath, t: number): number {
  let closed = 0;
  for (const { id } of path.crafts) {
    const track = path.tracks[id];
    if (track?.ending !== "caught") continue;
    const end = track.t[track.t.length - 1]!;
    closed = Math.max(closed, ease(end - 7.5, end - 1.2, t) * (1 - ease(end + HELD, end + HELD + 20, t)));
  }
  return closed;
}

/** How long a caught craft is shown in the arms, seconds, before it has been taken away. */
export const HELD = 1_200;
