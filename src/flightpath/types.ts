// What a flight path is made of: the shapes the loader hands out and the reader fills in.

/**
 * What a figure rests on: `recorded` was read or reported as flown, `planned` comes from the times published before the launch, and `calculated` comes from the physics between those points.
 *
 * @example
 * ```ts
 * import type { Basis } from "@johnmorrisdotca/uchusen-rockets/flightpath";
 *
 * const words: Record<Basis, string> = { recorded: "as flown", planned: "as planned", calculated: "calculated" };
 * console.log(words.planned);
 * ```
 */
export type Basis = "recorded" | "planned" | "calculated";

/**
 * What can be followed: the whole `stack` until it parts, and each craft of `FlightPath.crafts` from the pad to its own end. On a Falcon 9 the `booster` is the first stage and the `ship` the second.
 *
 * @example
 * ```ts
 * import type { Vehicle } from "@johnmorrisdotca/uchusen-rockets/flightpath";
 *
 * const followed: Vehicle = "ship";
 * console.log(followed);
 * ```
 */
export type Vehicle = "stack" | "booster" | "ship" | (string & {});

/**
 * How a craft's path ended. A `lost` craft's path stops where and when it was lost. The path of one that ends in `orbit` stops there, and the craft flies on.
 *
 * @example
 * ```ts
 * import { FLIGHT_PATHS } from "@johnmorrisdotca/uchusen-rockets/flightpath";
 *
 * console.log(FLIGHT_PATHS.filter((one) => one.ends.booster === "caught").map((one) => one.id));
 * ```
 */
export type Ending = "caught" | "landed" | "splashdown" | "lost" | "orbit" | "parted";

/**
 * Something that happened: when, to which craft, and what the time rests on. `planned` is the time published before the launch, kept beside a flown one.
 *
 * @example
 * ```ts
 * import { loadFlightPath } from "@johnmorrisdotca/uchusen-rockets/flightpath";
 *
 * const path = await loadFlightPath("starship-flight-16");
 * for (const event of path.events) console.log(event.t, event.name, event.basis);
 * ```
 */
export interface FlightEvent {
  id: string;
  name: string;
  /** Seconds after liftoff. */
  t: number;
  vehicle: Vehicle;
  basis: Basis;
  planned?: number;
  /** The page the time comes from, or how it was calculated. */
  source: string;
}

/**
 * How a craft turned over after its steering was lost: about one axis of its own body, on top of the attitude in `turn`, from `from` to the end of its path. `craftAt` adds it.
 *
 * @example
 * ```ts
 * import { loadFlightPath } from "@johnmorrisdotca/uchusen-rockets/flightpath";
 *
 * const { tumble } = (await loadFlightPath("starship-flight-1")).tracks.stack;
 * console.log(tumble?.from, tumble?.turns);
 * ```
 */
export interface Tumble {
  /** Seconds after liftoff. */
  from: number;
  /** Whole turns and parts of one, from `from` to the end of the path. */
  turns: number;
  /** Seconds in which it speeds up from no turning to its steady rate. */
  ramp: number;
  /** Of length 1, along the model's axes: x is end over end, y is a roll. */
  axis: readonly [x: number, y: number, z: number];
  /** True where no source gives a number of turns, and it was chosen. */
  chosen: boolean;
  /** The page that says it turned over. */
  source: string;
}

/**
 * A craft's path as columns, one row a point: degrees and metres, and how fast each changes in a second. Between two points the path is a cubic curve through both. `turn` holds four numbers a point.
 *
 * @example
 * ```ts
 * import { loadFlightPath } from "@johnmorrisdotca/uchusen-rockets/flightpath";
 *
 * // the ground track, for a line on a map
 * const { latitude, longitude } = (await loadFlightPath("starship-flight-16")).tracks.ship!;
 * console.log(Array.from(latitude, (one, i) => [one, longitude[i]]).length);
 * ```
 */
export interface Track {
  t: Float64Array;
  latitude: Float64Array;
  /** Never wrapped: it runs on past 180, so that a line drawn through it does not cross the map. */
  longitude: Float64Array;
  height: Float64Array;
  latitudeRate: Float64Array;
  longitudeRate: Float64Array;
  climb: Float64Array;
  turn: Float32Array;
  /** The tracked point's distance above the engines' end, metres along the body. */
  pivot: number;
  /** Seconds from which the basis changes, and what it changes to. */
  basis: readonly (readonly [from: number, basis: Basis])[];
  /** Seconds from which the number of burning engines changes, and what it changes to: from a source, from the flight's plan, or from the calculated thrust. */
  engines: readonly (readonly [from: number, burning: number])[];
  /** Only where the craft lost its steering and a source says that it turned over. */
  tumble?: Tumble;
  ending: Ending;
}

/**
 * One craft of a flight: what it is called, when it separates and from what, and how its path ends.
 *
 * @example
 * ```ts
 * import { type FlightCraft, loadFlightPath } from "@johnmorrisdotca/uchusen-rockets/flightpath";
 *
 * const { crafts } = await loadFlightPath("starship-flight-16");
 * console.log(crafts.map((one: FlightCraft) => `${one.name} separates at T+${one.parted} s: ${one.ending}`));
 * ```
 */
export interface FlightCraft {
  /** What `craftAt` and `FlightPath.tracks` know it by. */
  id: string;
  name: string;
  nameJa: string;
  /** What it is joined to until it separates: the `stack`, or another craft. */
  from: Vehicle;
  /** Seconds after liftoff that it separates. Null where it never did. */
  parted: number | null;
  ending: Ending;
  /** The landing pad on land that it came down on, by its id in `landing-zone`. Left out for a tower, a ship or the sea. */
  pad?: string;
  /** Where its tracked point is while it is joined: metres from the tracked point of what it is joined to, along the model's axes. All 0 for a craft that is tracked by the same point. */
  mount: readonly [x: number, y: number, z: number];
  /** Its part of the engines that burn while it is joined, 0 to 1. */
  share: number;
}

/**
 * One flight, ready to read with `craftAt`.
 *
 * @example
 * ```ts
 * import { type FlightPath, loadFlightPath } from "@johnmorrisdotca/uchusen-rockets/flightpath";
 *
 * const path: FlightPath = await loadFlightPath("starship-flight-16");
 * console.log(path.liftoff, path.end);
 * ```
 */
export interface FlightPath {
  id: string;
  /** Liftoff, in UTC. */
  liftoff: string;
  /** Seconds after liftoff that the stack parts, or is lost if it never does. */
  parted: number;
  /** Seconds after liftoff that the last craft's path ends. */
  end: number;
  /** Distance from the stack's tracked point to the ship's while they are joined, metres along the body. */
  shipOnStack: number;
  /** Every craft of the flight, the one to follow first at the front. */
  crafts: readonly FlightCraft[];
  tracks: Readonly<Record<"stack", Track>> & Readonly<Partial<Record<"booster" | "ship", Track>>> & Readonly<Record<string, Track | undefined>>;
  events: readonly FlightEvent[];
  /** The furthest the path lies from any sourced speed (km/h) and height (km). `speed` is 0 where no speed is known. */
  within: { speed: number; height: number } | null;
}

/**
 * Where a craft is and how it is turned at a moment. `craftAt` fills the same one again and again, so following a craft allocates nothing.
 *
 * @example
 * ```ts
 * import { type CraftState, craftAt, loadFlightPath } from "@johnmorrisdotca/uchusen-rockets/flightpath";
 *
 * const path = await loadFlightPath("starship-flight-16");
 * const ship: CraftState = craftAt(path, "ship", 80_900);
 * console.log(ship.latitude, ship.longitude, ship.height, ship.speed);
 * ```
 */
export interface CraftState {
  /** Seconds after liftoff. */
  t: number;
  /** Degrees north, of the tracked point. */
  latitude: number;
  /** Degrees east, -180 to 180. */
  longitude: number;
  /** Of the tracked point, metres above the WGS 84 ellipsoid, which is taken as sea level. */
  height: number;
  /** Of the engines' end, metres. */
  base: number;
  /** Over the ground, climbing counted, metres a second: what a webcast shows. */
  speed: number;
  /** Upwards, metres a second. */
  climb: number;
  /** The way it moves over the ground, degrees from north by east. Null when it stands or moves straight up or down. */
  heading: number | null;
  /** The turn (x, y, z, w) that stands a model of this package (nose along +y, heat shield towards +z) in a scene with east along +x, up along +y and south along +z. */
  turn: [x: number, y: number, z: number, w: number];
  /** Engines burning: from a source, from the flight's plan, or from the calculated thrust. */
  engines: number;
  /** The last thing that happened to it. */
  event: FlightEvent | null;
  /** What its height and speed rest on. */
  basis: Basis;
  /** `waiting` on the pad, `joined` in the stack, `flying` on its own, or `ended`. */
  phase: "waiting" | "joined" | "flying" | "ended";
}
