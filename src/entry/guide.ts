// What the computer would do with the stage at this moment: where it comes down at its present course, how long it burns for, and how it steers. It flies the whole way with this, or the part that the reader leaves to it. Pure.
import type { Pair } from "../land/places.ts";
import type { Vec3 } from "../physics/vector.ts";
import { into, turnInto } from "../replay/place.ts";
import { advance, axesAt, clamp, type Fly, heightOf, type Input, timeOf, turnBack, type Way, windOf } from "./fly.ts";

const NOTHING: Input = { steer: [0, 0], power: 0, turn: false };
const HOLDS = { upright: true, power: false } as const;

/** Where it is over the place to land, turning with the Earth: metres east, up and south of its middle. */
export const placeOf = (way: Way, fly: Fly): Vec3 => into(way.field.home, turnBack(fly.position, timeOf(way, fly)));

/** Its course if from now on the engines stayed off and nobody steered: where it would come down, metres east and south of the middle of its place, and how near to its end the air would bring it, where 1 is the end. */
export function courseOf(way: Way, from: Fly): { lands: Pair; strain: number } {
  let fly: Fly = { ...from, turns: true, worst: { strain: 0, push: 0, heat: 0 } };
  let t = timeOf(way, fly);
  // it is asked where it goes, not whether it lives to get there
  while (fly.end !== "landing" && t < way.parted + 900) {
    const h = heightOf(fly) > 60_000 ? 2 : fly.power > 0 ? 0.25 : 0.5;
    fly = advance(way, { ...fly, end: null }, NOTHING, HOLDS, 0, h);
    t += h;
  }
  const [east, , south] = into(way.field.home, turnBack(fly.position, t));
  const [u, , v] = turnInto(way.field.home, turnBack(windOf(fly.position, fly.velocity), t));
  return { lands: [east + u * way.drifts, south + v * way.drifts], strain: fly.worst.strain };
}
export const comesDown = (way: Way, fly: Fly): Pair => courseOf(way, fly).lands;

/** Which way it moves over the place to land, and what is to the right of that: unit vectors, east and south. */
export function sidesOf(way: Way, fly: Fly): { along: Pair; right: Pair } {
  const [east, , south] = turnInto(way.field.home, turnBack(axesAt(fly.position, windOf(fly.position, fly.velocity)).right, timeOf(way, fly)));
  const size = Math.hypot(east, south) || 1;
  return { along: [south / size, -east / size], right: [east / size, south / size] };
}

/** How far it comes down beside the place, metres: to the right of its way, and further along it. */
export function missOf(way: Way, fly: Fly, [east, south] = comesDown(way, fly)): Pair {
  const { along, right } = sidesOf(way, fly);
  return [east * right[0] + south * right[1], east * along[0] + south * along[1]];
}

/** The power that the computer wants: it lights the engines at their height, or sooner where it has farther to come back, and burns until the stage comes down at its place and the air no longer endangers it. */
export function powerAt({ stage }: Way, fly: Fly, miss: Pair, strain: number): number {
  const sooner = clamp((miss[1] - FAR) * SOONER, 0, 12_000);
  if (fly.round > 0.3 || heightOf(fly) > stage.below + sooner) return 0;
  const lit = fly.power > 0;
  return miss[1] > (lit ? 0 : LEAST) || strain > (lit ? SAFE : 0.95) ? stage.power * clamp(miss[1] / FAR, 1, 1 / stage.power) : 0;
}
/** Metres too far that its usual burn takes back, how much sooner it lights for each metre more, and metres that are worth lighting the engines for. */
const [FAR, SOONER, LEAST] = [16_000, 0.6, 2_000];
/** It burns until the air will bring it no nearer to its end than this. */
const SAFE = 0.85;

/** The computer at all the controls. */
export function pilot(way: Way, fly: Fly): Input {
  const { lands, strain } = courseOf(way, fly);
  const miss = missOf(way, fly, lands);
  // from the height where the air holds it, and gently: what is left to put right gets smaller with the height
  const most = clamp(heightOf(fly) / 12, 300, 3_000);
  const steer = heightOf(fly) < 45_000 && fly.power === 0 ? (miss.map((one) => clamp(-one / most, -1, 1)) as unknown as Pair) : ([0, 0] as const);
  return { steer, power: powerAt(way, fly, miss, strain), turn: timeOf(way, fly) - way.parted > WAITS };
}
/** Seconds after stage separation that it begins to turn. */
const WAITS = 4;
