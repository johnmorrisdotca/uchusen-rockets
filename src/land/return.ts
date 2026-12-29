// A guided return along Flight 16's calculated path. The player chooses when to fire
// and steers relative to that path. The final approach uses the ordinary landing physics.
import { curvature, RAD } from "../flightpath/earth.ts";
import { craftAt } from "../flightpath/state.ts";
import type { CraftState, FlightPath } from "../flightpath/types.ts";
import { endOf } from "../replay/clock.ts";
import { add, ease, frameAt, turnInto } from "../replay/place.ts";
import { scale } from "../physics/vector.ts";
import type { Fly, Input } from "./fly.ts";
import { landingOf } from "./landings.ts";
import type { Field, Pair } from "./places.ts";

export const RETURN = { ...landingOf("starship"), id: "starship-return" };

export interface Approach {
  path: FlightPath;
  state: CraftState;
  burn: number;
  duration: number;
  entry: number;
  end: number;
  fired: number | null;
  offset: Pair;
  drift: Pair;
}

export function approachOf(path: FlightPath, field: Field): Approach {
  const time = (id: string) => path.events.find((event) => event.vehicle === "ship" && event.id === id)!.t;
  const burn = time("deorbit");
  return {
    path,
    burn,
    duration: time("deorbit-end") - burn,
    entry: time("entry"),
    end: endOf(path, "ship") - field.landing.from,
    state: craftAt(path, "ship", burn - 2),
    fired: null,
    offset: [0, 0],
    drift: [0, 0],
  };
}

/** A fixed burn. A second early or late shifts the approach by a second of travel.
 * The air gives steering authority and damps the change in speed as the ship slows. */
export function flyHome(way: Approach, field: Field, input: Input, assist: boolean, seconds: number): void {
  const { state, burn, entry, end, path } = way;
  if (way.fired === null && (assist ? state.t >= burn : input.power > 0)) {
    way.fired = assist ? burn : state.t;
    const heading = (state.heading ?? 0) * RAD;
    const here = frameAt(state.latitude, state.longitude, state.height);
    const [east, , south] = turnInto(field.home, add(scale(here.east, Math.sin(heading)), here.south, -Math.cos(heading)));
    const error = (way.fired - burn) * state.speed;
    way.offset = [east * error, south * error];
  }
  if (way.fired === null) {
    craftAt(path, "ship", Math.min(assist ? burn : burn + 2, state.t + seconds), state);
    state.engines = 0;
    return;
  }
  const cutoff = way.fired + way.duration;
  // Leave the burn in real time, fit the coast into 15 seconds and slow down for the last minute.
  let rate = 4;
  let limit = end;
  if (state.t < cutoff) {
    rate = 1;
    limit = cutoff;
  } else if (state.t < entry) {
    rate = (entry - cutoff) / 15;
    limit = entry;
  } else if (state.t < end - 60) {
    rate = 20;
    limit = end - 60;
  }
  const next = Math.min(limit, state.t + rate * seconds);
  const dt = next - state.t;
  craftAt(path, "ship", next, state);
  state.engines = next < cutoff ? 1 : 0;
  if (next <= entry) return;
  const grip = ease(entry, entry + 60, next);
  const speed = state.speed * 0.012 * grip;
  const turn = 1 - Math.exp(-dt / 12);
  const [x, z] = input.steer;
  const size = Math.max(1, Math.hypot(x, z));
  const [u, v] = way.drift;
  way.drift = [u + (speed * x / size - u) * turn, v + (speed * z / size - v) * turn];
  way.offset = [way.offset[0] + way.drift[0] * dt, way.offset[1] + way.drift[1] * dt];
  // Move the picture with the steering. Each step starts afresh on the flight path.
  const latitude = state.latitude * RAD;
  const [meridian, prime] = curvature(latitude);
  state.latitude -= way.offset[1] / ((meridian + state.height) * RAD);
  state.longitude += way.offset[0] / ((prime + state.height) * Math.cos(latitude) * RAD);
}

/** Carry both the error and its rate into the first step of the landing. */
export function handover(way: Approach, first: Fly): Fly {
  const { position: [x, y, z], velocity: [u, v, w] } = first;
  return {
    ...first,
    position: [x + way.offset[0], y, z + way.offset[1]],
    velocity: [u + way.drift[0], v, w + way.drift[1]],
  };
}
