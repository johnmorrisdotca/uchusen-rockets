// Reads the state of a craft from a loaded flight. A state passed in is filled and returned, so a frame loop allocates nothing.
import { curvature, RAD } from "./earth.ts";
import type { CraftState, FlightCraft, FlightPath, Track, Vehicle } from "./types.ts";

/**
 * An empty state for `craftAt` to fill, one for each craft that is followed.
 *
 * @returns A state at 0 seconds, waiting on the pad.
 * @example
 * ```ts
 * import { craftAt, emptyState, loadFlightPath } from "@johnmorrisdotca/uchusen-rockets/flightpath";
 *
 * const path = await loadFlightPath("starship-flight-16");
 * const booster = emptyState();
 * for (let t = 0; t < 400; t++) craftAt(path, "booster", t, booster);
 * console.log(booster.phase);
 * ```
 */
export const emptyState = (): CraftState => ({ t: 0, latitude: 0, longitude: 0, height: 0, base: 0, speed: 0, climb: 0, heading: null, turn: [0, 0, 0, 1], engines: 0, event: null, basis: "calculated", phase: "waiting" });

/** A craft of a flight by its id. Undefined for the stack. */
export function craftOf(path: FlightPath, id: Vehicle): FlightCraft | undefined {
  for (const one of path.crafts) if (one.id === id) return one;
  return undefined;
}

/** Whether a craft is still joined to the one that carries it. */
const held = (craft: FlightCraft | undefined, t: number): craft is FlightCraft => craft !== undefined && (craft.parted === null || t < craft.parted);

/** What carries a craft at a time: the stack or another craft while it is joined, and itself once it has separated. */
export function carrierAt(path: FlightPath, id: Vehicle, t: number): Vehicle {
  let at = id;
  for (let craft = craftOf(path, id); held(craft, t); craft = craftOf(path, at)) at = craft.from;
  return at;
}

/**
 * A craft's state at a time, in seconds after liftoff. Until a craft separates it is where the craft it is joined to has it. Before liftoff and after a path's end the craft stays where it is; after the end `phase` is `ended`, and the track's `ending` says whether there is still a craft to draw. Pass a state to fill and it allocates nothing.
 *
 * @param path The flight, from `loadFlightPath`.
 * @param vehicle The craft to follow.
 * @param t Seconds after liftoff.
 * @param out The state to fill; a new one if left out.
 * @returns `out`, filled.
 * @example
 * ```ts
 * import { craftAt, loadFlightPath } from "@johnmorrisdotca/uchusen-rockets/flightpath";
 *
 * const path = await loadFlightPath("starship-flight-16");
 * const { height, speed, engines, basis } = craftAt(path, "stack", 100);
 * console.log(Math.round(height / 1000), Math.round(speed * 3.6), engines, basis);
 * ```
 */
export function craftAt(path: FlightPath, vehicle: Vehicle, t: number, out: CraftState = emptyState()): CraftState {
  let [mx, my, mz, share] = [0, 0, 0, 1];
  let carrier = vehicle;
  for (let craft = craftOf(path, vehicle); held(craft, t); craft = craftOf(path, carrier)) {
    [mx, my, mz, share] = [mx + craft.mount[0], my + craft.mount[1], mz + craft.mount[2], share * craft.share];
    carrier = craft.from;
  }
  const joined = carrier !== vehicle;
  const track: Track = path.tracks[carrier] ?? path.tracks.stack;
  const last = track.t.length - 1;
  const at = Math.min(Math.max(t, track.t[0]!), track.t[last]!);
  let low = 0;
  let high = last;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (track.t[middle]! <= at) low = middle;
    else high = middle;
  }
  const h = track.t[high]! - track.t[low]!;
  const s = (at - track.t[low]!) / h;
  // the cubic through both points with their rates, and its own rate
  const [a, b, c] = [s * s * (3 - 2 * s), h * s * (1 - s) * (1 - s), h * s * s * (s - 1)];
  const [da, db, dc] = [(6 * s * (1 - s)) / h, (1 - s) * (1 - 3 * s), s * (3 * s - 2)];
  const { latitude, longitude, height, latitudeRate, longitudeRate, climb, turn } = track;
  const north = latitude[high]! - latitude[low]!;
  const east = longitude[high]! - longitude[low]!;
  const up = height[high]! - height[low]!;
  out.latitude = latitude[low]! + a * north + b * latitudeRate[low]! + c * latitudeRate[high]!;
  out.longitude = longitude[low]! + a * east + b * longitudeRate[low]! + c * longitudeRate[high]!;
  out.height = height[low]! + a * up + b * climb[low]! + c * climb[high]!;
  const still = at !== t;
  const northRate = still ? 0 : da * north + db * latitudeRate[low]! + dc * latitudeRate[high]!;
  const eastRate = still ? 0 : da * east + db * longitudeRate[low]! + dc * longitudeRate[high]!;
  out.climb = still ? 0 : da * up + db * climb[low]! + dc * climb[high]!;

  const [i, j] = [4 * low, 4 * high];
  let x = turn[i]! + s * (turn[j]! - turn[i]!);
  let y = turn[i + 1]! + s * (turn[j + 1]! - turn[i + 1]!);
  let z = turn[i + 2]! + s * (turn[j + 2]! - turn[i + 2]!);
  let w = turn[i + 3]! + s * (turn[j + 3]! - turn[i + 3]!);
  const { tumble } = track;
  if (tumble && at > tumble.from) {
    const { from, turns, ramp, axis } = tumble;
    const since = at - from;
    const half = (Math.PI * turns * (since < ramp ? (since * since) / (2 * ramp) : since - ramp / 2)) / (track.t[last]! - from - ramp / 2);
    const sin = Math.sin(half);
    const [p, q, r, c] = [sin * axis[0], sin * axis[1], sin * axis[2], Math.cos(half)];
    [x, y, z, w] = [w * p + x * c + y * r - z * q, w * q - x * r + y * c + z * p, w * r + x * q - y * p + z * c, w * c - x * p - y * q - z * r];
  }
  const size = Math.sqrt(x * x + y * y + z * z + w * w);
  out.turn[0] = x / size;
  out.turn[1] = y / size;
  out.turn[2] = z / size;
  out.turn[3] = w / size;
  const noseUp = 1 - (2 * (x * x + z * z)) / (size * size);

  const [meridian, prime] = curvature(out.latitude * RAD);
  const metresNorth = (meridian + out.height) * RAD;
  const metresEast = (prime + out.height) * Math.cos(out.latitude * RAD) * RAD;
  const [vn, ve] = [northRate * metresNorth, eastRate * metresEast];
  const flat = Math.sqrt(vn * vn + ve * ve);
  out.speed = Math.sqrt(flat * flat + out.climb * out.climb);
  out.heading = flat < 0.5 ? null : (Math.atan2(ve, vn) / RAD + 360) % 360;

  let pivot = track.pivot;
  if (mx || my || mz) {
    const whole = size * size;
    out.latitude += (-2 * (mx * (x * z - w * y) + my * (y * z + w * x)) - mz * (whole - 2 * (x * x + y * y))) / whole / metresNorth;
    out.longitude += (mx * (whole - 2 * (y * y + z * z)) + 2 * (my * (x * y - w * z) + mz * (x * z + w * y))) / whole / metresEast;
    out.height += my * noseUp + (2 * (mx * (x * y + w * z) + mz * (y * z - w * x))) / whole;
    pivot = path.tracks[vehicle]?.pivot ?? pivot;
  }
  out.longitude -= 360 * Math.round(out.longitude / 360);
  out.base = out.height - pivot * noseUp;

  out.t = t;
  out.engines = 0;
  if (share && at === t) for (let k = 0; k < track.engines.length && track.engines[k]![0] <= t; k++) out.engines = Math.round(track.engines[k]![1] * share);
  out.basis = "calculated";
  for (let k = 0; k < track.basis.length && track.basis[k]![0] <= at; k++) out.basis = track.basis[k]![1];
  out.event = null;
  for (let k = 0; k < path.events.length && path.events[k]!.t <= t; k++) {
    const event = path.events[k]!;
    if (event.vehicle === vehicle || event.vehicle === carrierAt(path, vehicle, event.t - 0.01)) out.event = event;
  }
  out.phase = t < track.t[0]! ? "waiting" : t > track.t[last]! || (vehicle === "stack" && t === track.t[last]!) ? "ended" : joined && vehicle !== "stack" ? "joined" : "flying";
  return out;
}
