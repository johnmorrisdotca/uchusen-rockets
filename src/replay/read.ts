// The numbers of a moment, as the read-out shows them. Pure.
import { carrierAt, craftAt, emptyState } from "../flightpath/state.ts";
import type { Basis, CraftState, FlightPath, Vehicle } from "../flightpath/types.ts";
import { trackOf } from "./clock.ts";
import { frameAt, into } from "./place.ts";

export interface Reading {
  /** Metres above the point where the stack's engines stood on the pad, or above the sea for a craft that comes down there. */
  height: number;
  /** Metres a second. */
  speed: number;
  /** Metres over the ground from the pad. */
  away: number;
  /** Engines burning, and the craft they belong to: its own, or those of what carries it. */
  engines: number;
  of: readonly string[];
  basis: Basis;
  /** The craft was lost before this moment. */
  lost: boolean;
  /** Height of the lowest engines above sea level, metres. */
  low: number;
}

const EARTH_ROUND = 12_742_000;

/** What the read-out shows at `t`. `state` is the followed craft's state at that time. */
export function readingAt(path: FlightPath, follow: Vehicle, t: number, state: CraftState = craftAt(path, follow, t, emptyState())): Reading {
  const { stack } = path.tracks;
  const own = trackOf(path, follow);
  const carrier = carrierAt(path, follow, t);
  const joined = carrier !== follow;
  const lowest = joined ? craftAt(path, carrier, t, emptyState()) : state;
  // one zero for every craft, so that a booster in the arms reads 37 m and a ship beside it 65 m. What comes down at sea is counted from the sea, once the stack has parted
  const home = joined || own?.ending === "caught";
  const lost = state.phase === "ended" && own?.ending === "lost";
  const [x, y, z] = into(frameAt(stack.latitude[0]!, stack.longitude[0]!, 0), frameAt(lowest.latitude, lowest.longitude, 0).at);
  return {
    height: lowest.base - (home ? craftAt(path, "stack", 0, emptyState()).base : 0),
    // a lost craft did not stop there: its last speed stays
    speed: (lost ? craftAt(path, follow, own!.t.at(-1)! - 0.01, emptyState()) : state).speed,
    away: EARTH_ROUND * Math.asin(Math.min(1, Math.hypot(x, y, z) / EARTH_ROUND)),
    engines: lowest.engines,
    of: path.crafts.filter(({ id, share }) => (share > 0 || id === carrier) && carrierAt(path, id, t) === carrier).map(({ id }) => id),
    basis: state.basis,
    lost,
    low: lowest.base,
  };
}
