// Which flights have a path, and the loader that fetches one.
import { openFlight, type PackedFlight } from "./decode.ts";
import type { Ending, FlightPath } from "./types.ts";

/**
 * A flight that has a path: its id (the same as in `FLIGHTS` where that has it), the rocket and variant that flew it, and how its craft ended. `stack` is there only when the stages never parted. On a Falcon 9 the `ship` is the second stage.
 *
 * @example
 * ```ts
 * import { FLIGHT_PATHS, type FlightPathEntry } from "@johnmorrisdotca/uchusen-rockets/flightpath";
 *
 * const caught = FLIGHT_PATHS.filter((one: FlightPathEntry) => one.ends.ship === "caught");
 * console.log(caught.map((one) => one.name));
 * ```
 */
export interface FlightPathEntry {
  id: string;
  name: string;
  rocket: string;
  variant: string;
  ends: { stack?: Ending; booster?: Ending; ship?: Ending; "side-left"?: Ending; "side-right"?: Ending };
}

const STARSHIP = { rocket: "starship" } as const;

const PATHS = [
  { id: "starship-flight-16", name: "Starship flight 16", ...STARSHIP, variant: "v3", ends: { booster: "caught", ship: "caught" } },
  { id: "starship-flight-15", name: "Starship flight 15", ...STARSHIP, variant: "v3", ends: { booster: "lost", ship: "caught" } },
  { id: "starship-flight-14", name: "Starship flight 14", ...STARSHIP, variant: "v3", ends: { booster: "splashdown", ship: "splashdown" } },
  { id: "starship-flight-13", name: "Starship flight 13", ...STARSHIP, variant: "v3", ends: { booster: "lost", ship: "splashdown" } },
  { id: "starship-flight-12", name: "Starship flight 12", ...STARSHIP, variant: "v3", ends: { booster: "lost", ship: "splashdown" } },
  { id: "starship-flight-11", name: "Starship flight 11", ...STARSHIP, variant: "v2", ends: { booster: "splashdown", ship: "splashdown" } },
  { id: "starship-flight-10", name: "Starship flight 10", ...STARSHIP, variant: "v2", ends: { booster: "splashdown", ship: "splashdown" } },
  { id: "starship-flight-9", name: "Starship flight 9", ...STARSHIP, variant: "v2", ends: { booster: "lost", ship: "lost" } },
  { id: "starship-flight-8", name: "Starship flight 8", ...STARSHIP, variant: "v2", ends: { booster: "caught", ship: "lost" } },
  { id: "starship-flight-7", name: "Starship flight 7", ...STARSHIP, variant: "v2", ends: { booster: "caught", ship: "lost" } },
  { id: "starship-flight-6", name: "Starship flight 6", ...STARSHIP, variant: "v1", ends: { booster: "splashdown", ship: "splashdown" } },
  { id: "starship-flight-5", name: "Starship flight 5", ...STARSHIP, variant: "v1", ends: { booster: "caught", ship: "splashdown" } },
  { id: "starship-flight-4", name: "Starship flight 4", ...STARSHIP, variant: "v1", ends: { booster: "splashdown", ship: "splashdown" } },
  { id: "starship-flight-3", name: "Starship flight 3", ...STARSHIP, variant: "v1", ends: { booster: "lost", ship: "lost" } },
  { id: "starship-flight-2", name: "Starship flight 2", ...STARSHIP, variant: "v1", ends: { booster: "lost", ship: "lost" } },
  { id: "starship-flight-1", name: "Starship flight 1", ...STARSHIP, variant: "v1-flight1", ends: { stack: "lost" } },
  { id: "falcon-9-starlink-2019", name: "Falcon 9 on a drone ship", rocket: "falcon-9", variant: "block-5", ends: { booster: "landed", ship: "orbit" } },
  { id: "falcon-heavy-arabsat-6a", name: "Falcon Heavy, three boosters home", rocket: "falcon-heavy", variant: "falcon-heavy", ends: { "side-left": "landed", "side-right": "landed", booster: "landed", ship: "orbit" } },
] as const satisfies readonly FlightPathEntry[];

/**
 * The id of a flight that has a path.
 *
 * @example
 * ```ts
 * import type { FlightPathId } from "@johnmorrisdotca/uchusen-rockets/flightpath";
 *
 * const id: FlightPathId = "starship-flight-16";
 * console.log(id);
 * ```
 */
export type FlightPathId = (typeof PATHS)[number]["id"];

type Listed = FlightPathEntry & { id: FlightPathId };

/**
 * Every flight with a path, Starship's newest first. Small: the paths themselves come with `loadFlightPath`.
 *
 * @example
 * ```ts
 * import { FLIGHT_PATHS } from "@johnmorrisdotca/uchusen-rockets/flightpath";
 *
 * console.log(FLIGHT_PATHS.map((one) => `${one.name}: booster ${one.ends.booster}, ship ${one.ends.ship}`));
 * ```
 */
export const FLIGHT_PATHS: readonly [Listed, ...Listed[]] = PATHS;

const TRACKS: Record<FlightPathId, () => Promise<{ FLIGHT: PackedFlight }>> = {
  "starship-flight-16": () => import("./tracks/starship-flight-16.ts"),
  "starship-flight-15": () => import("./tracks/starship-flight-15.ts"),
  "starship-flight-14": () => import("./tracks/starship-flight-14.ts"),
  "starship-flight-13": () => import("./tracks/starship-flight-13.ts"),
  "starship-flight-12": () => import("./tracks/starship-flight-12.ts"),
  "starship-flight-11": () => import("./tracks/starship-flight-11.ts"),
  "starship-flight-10": () => import("./tracks/starship-flight-10.ts"),
  "starship-flight-9": () => import("./tracks/starship-flight-9.ts"),
  "starship-flight-8": () => import("./tracks/starship-flight-8.ts"),
  "starship-flight-7": () => import("./tracks/starship-flight-7.ts"),
  "starship-flight-6": () => import("./tracks/starship-flight-6.ts"),
  "starship-flight-5": () => import("./tracks/starship-flight-5.ts"),
  "starship-flight-4": () => import("./tracks/starship-flight-4.ts"),
  "starship-flight-3": () => import("./tracks/starship-flight-3.ts"),
  "starship-flight-2": () => import("./tracks/starship-flight-2.ts"),
  "starship-flight-1": () => import("./tracks/starship-flight-1.ts"),
  "falcon-9-starlink-2019": () => import("./tracks/falcon-9-starlink-2019.ts"),
  "falcon-heavy-arabsat-6a": () => import("./tracks/falcon-heavy-arabsat-6a.ts"),
};

/**
 * Loads one flight's path, about 6 KB over the wire, and opens it. A day in orbit is calculated here from where it starts, which takes a few milliseconds.
 *
 * @param id A flight in `FLIGHT_PATHS`.
 * @returns The path, ready for `craftAt`.
 * @example
 * ```ts
 * import { craftAt, loadFlightPath } from "@johnmorrisdotca/uchusen-rockets/flightpath";
 *
 * const path = await loadFlightPath("starship-flight-16");
 * console.log(craftAt(path, "ship", path.end).phase, path.tracks.ship?.ending);
 * ```
 */
export async function loadFlightPath(id: FlightPathId): Promise<FlightPath> {
  return openFlight((await TRACKS[id]()).FLIGHT);
}
