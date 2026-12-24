// The first stage's whole way home, in one clock: from where the stages part, through the air, to the deck. Whoever flies it can change at any step, because all that it is stands in its own numbers. Pure.
import { type Input as Asked, begin, clamp, type End, type Fly, advance as fall, landingFrom, STEP, type Way } from "../entry/fly.ts";
import { missOf, pilot } from "../entry/guide.ts";
import type { FlightPath } from "../flightpath/types.ts";
import { comesDown, STEP as FINE, type Input, type Fly as Landing, advance as land } from "../land/fly.ts";
import { type Result, scoreOf } from "../land/judge.ts";
import { clearance, type Pair } from "../land/places.ts";

/** What the reader or the computer asks for. In the fall `steer` is to the right of its way and along it, and in the landing to the east and the south. */
export type Ask = Asked;

export interface Home {
  /** The fall, and once that is over its last moment. */
  fall: Fly;
  /** The landing, once it has begun. */
  land: Landing | null;
  /** How it ended: on the deck or lost there, or lost on the way. */
  end: Result | Exclude<End, "landing"> | null;
}

export interface Help {
  upright: boolean;
  power: boolean;
}

export const homeFrom = (fall: Fly): Home => ({ fall, land: null, end: null });
export const homeOf = (way: Way, path: FlightPath): Home => homeFrom(begin(way, path));

/** Moves it on by one step of the fall, which is two of the landing. `own` is the power that the computer wants in the fall. */
export function goOn(way: Way, path: FlightPath, home: Home, ask: Ask, help: Help, own = 0): Home {
  if (home.end) return home;
  if (home.land) {
    const input: Input = { steer: ask.steer, power: ask.power };
    let now = home.land;
    for (let i = 0; i < Math.round(STEP / FINE); i++) now = land(way.field, now, input, help);
    return { ...home, land: now, end: now.touch && scoreOf(now.touch, way.field.landing).result };
  }
  const next = fall(way, home.fall, ask, help, own);
  return { fall: next, land: next.end === "landing" ? landingFrom(way, next, path) : null, end: next.end === "landing" ? null : next.end };
}

/** What the computer does with it, at all the controls: in the landing it leaves the power to the help that the landing has. */
export function askOf(way: Way, home: Home): Ask {
  if (!home.land) return pilot(way, home.fall, missOf(way, home.fall));
  const most = clamp(clearance(way.field, home.land) / 8, 4, 60);
  return { steer: comesDown(way.field, home.land).map((one) => clamp(-one / most, -1, 1)) as unknown as Pair, power: 0, turn: false };
}

/** The help that the computer flies with. */
export const ALONE: Help = { upright: true, power: true };
/** Steps between two decisions of the computer. */
export const THINKS = 6;
