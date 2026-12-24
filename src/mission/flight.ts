// Both stages of one flight in one clock: one rocket from the pad until its stages part, and then the first stage on its way home and the second on its way to orbit. The reader flies one of the two and the computer the other, and they can change at any step, because all that a stage is stands in its own numbers. Pure.
import { axesAt, begin as leave, STEP, type Way, windOf } from "../entry/fly.ts";
import type { FlightPath } from "../flightpath/types.ts";
import { begin, type Launch, type Input as Raised, type Fly as Rising, advance as rise, secondsOf, type Wish, waysAt } from "../launch/fly.ts";
import { fallOn } from "../launch/live.ts";
import { add, dot, scale } from "../physics/vector.ts";
import { ALONE, type Ask, goOn, type Help, type Home, homeFrom, homeOf } from "./home.ts";

/** One of the two stages. */
export type Craft = "first" | "second";

export interface Flight {
  /** Steps since the flight began. */
  n: number;
  /** The first stage's way home. */
  way: Way;
  /** The rocket, and from stage separation on its second stage. Null where the flight begins at stage separation: the second stage then goes its real way. */
  up: Rising | null;
  /** The first stage once it is on its own. */
  home: Home | null;
}

/** What a flight needs that does not change on the way. */
export interface Crew {
  path: FlightPath;
  launch: Launch | null;
}

/** What the computer wants of the stage that it flies, and of the reader's where it helps. */
export interface Mind {
  wish: Wish;
  home: Ask;
  /** The power that it wants for the first stage while the reader flies that. */
  own: number;
}

export interface Asks {
  up: Raised;
  home: Ask;
}

const FULL: Raised = { tilt: 0, power: 1, drop: false };
const STILL: Ask = { steer: [0, 0], power: 0, turn: false };

export const flightOf = ({ path, launch }: Crew, way: Way): Flight => ({ n: 0, way, up: launch && begin(launch), home: launch ? null : homeOf(way, path) });

/** The first stage as the rocket lets go of it: with its place, its speed and the way its nose points, and with the propellant that is still in it. */
function letGo({ path, launch }: Crew, way: Way, up: Rising): Pick<Flight, "way" | "home"> {
  const own = { ...way, parted: secondsOf(up) };
  const { position, velocity } = up;
  const { up: over, along } = waysAt(launch!, position);
  const nose = add(scale(over, Math.cos(up.tilt)), scale(along, Math.sin(up.tilt)));
  const { right, up: above } = axesAt(position, windOf(position, velocity));
  const fall = leave(own, path);
  return { way: own, home: homeFrom({ ...fall, position, velocity, lean: [-dot(nose, right), -dot(nose, above)], mass: fall.mass + up.left[0] }) };
}

/** In orbit, or out of propellant: it goes on with nothing but the Earth's pull. */
const drifts = (up: Rising): Rising => (up.end === "orbit" || up.end === "dry" ? { ...up, n: up.n + 1, ...fallOn(up, 0) } : up);

/** Moves both on by one step. `craft` is the stage that the reader flies: until they part that is the whole rocket. */
export function goBoth(crew: Crew, was: Flight, craft: Craft, asks: Asks, help: Help, mind: Mind): Flight {
  let { way, up, home } = was;
  const { launch, path } = crew;
  if (up && launch) {
    const mine = !home || craft === "second";
    const next = up.end ? drifts(up) : rise(launch, up, mine ? asks.up : FULL, { tilt: !mine || help.upright, power: !mine || help.power }, mind.wish);
    if (!home && next.stage === 2) ({ way, home } = letGo(crew, way, up));
    up = next;
  }
  // in the step in which it is let go nobody has its controls yet
  if (home && !was.home) home = goOn(way, path, home, STILL, help);
  else if (home) home = craft === "first" ? goOn(way, path, home, asks.home, help, mind.own) : goOn(way, path, home, mind.home, ALONE);
  return { n: was.n + 1, way, up, home };
}

/** Whether nothing more can happen: both have come to their ends, or the rocket was lost with both of its stages. */
export const isOver = ({ up, home }: Flight): boolean => (up === null || up.end !== null) && (home === null || home.end !== null);

/** Seconds after liftoff. */
export const secondsIn = ({ n, up, way }: Flight): number => (up ? 0 : way.parted) + n * STEP;
