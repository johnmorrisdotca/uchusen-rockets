// A stretch with no engine and no air worth counting: calculated from where it starts, with the package's own propagation, so that a day in orbit is stored as six numbers. Pure.
import { gravityAt } from "../physics/gravity.ts";
import { propagate, type State } from "../physics/propagate.ts";
import { EARTH } from "./earth.ts";

/** Seconds between the points a coast is calculated at. */
export const COAST_STEP = 60;

/** Coasts to a time, handing over every point on the way, the start and the end among them. */
export function coast(start: State, until: number, seen?: (state: State) => void): State {
  seen?.(start);
  let state = start;
  const count = Math.max(1, Math.ceil((until - start.t) / COAST_STEP - 1e-9));
  const h = (until - start.t) / count;
  for (let i = 1; i <= count; i++) {
    state = propagate(state, h, { step: COAST_STEP, method: "sy6", acceleration: (_t, position) => gravityAt(position, EARTH) });
    state = { ...state, t: i === count ? until : start.t + i * h };
    seen?.(state);
  }
  return state;
}
