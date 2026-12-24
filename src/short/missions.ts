// The short missions: parts of real flights, each with one goal and three levels. A new one is one more record here, and its words in `words.ts`.
import type { SourceId } from "../data/sources.ts";
import type { FlightPathId } from "../flightpath/catalogue.ts";
import type { Given } from "../land/element.ts";
import type { GivenLaunch, SPEEDS } from "../launch/element.ts";
import type { Levels } from "./levels.ts";
import { movedLanding, PAD_RADIUS, realLanding, sideLanding } from "./ways.ts";

/** One flight of a mission: a landing or a launch. */
export type Flight = { land: Given; launch?: undefined } | { launch: GivenLaunch; land?: undefined };

export interface ShortMission {
  id: string;
  /** The day of the real flight. */
  date: string;
  /** How long it takes, in seconds of the reader's time: measured once in a browser, on a whole flight with both helps, at the speed that it starts with. */
  seconds: number;
  /** What is flown, one after the other. Its level is that of the worst of them. */
  flights: readonly Flight[];
  /** Where the whole real flight can be watched, if this package has its path. */
  path?: FlightPathId;
  /** How many times faster than real a launch flies until the page or the reader chooses: 2 unless it is said here. */
  speed?: (typeof SPEEDS)[number];
  /** Where it ends. */
  ends: "ship" | "pad" | "arms" | "orbit";
  levels: Levels;
  /** The pages that say what really happened, the most telling first. */
  sources: readonly SourceId[];
}

const CAPE = [28.5618, -80.5772] as const;
/** Kilometres an hour as metres a second. */
const kmh = (pace: number): number => pace / 3.6;

export const MISSIONS = [
  {
    id: "jacklyn",
    date: "2025-11-13",
    seconds: 56,
    flights: [{ land: realLanding("new-glenn") }],
    ends: "ship",
    levels: [{}, { distance: 12 }, { distance: 4, speed: kmh(8) }],
    sources: ["wikipedia-new-glenn"],
  },
  {
    id: "sixty",
    date: "2019-11-11",
    seconds: 32,
    path: "falcon-9-starlink-2019",
    flights: [{ land: realLanding("falcon-9") }],
    ends: "ship",
    levels: [{}, { distance: 10 }, { distance: 3, speed: kmh(8) }],
    sources: ["wikipedia-falcon-launches-2010s"],
  },
  {
    id: "last-push",
    date: "2019-11-11",
    seconds: 165,
    path: "falcon-9-starlink-2019",
    flights: [{ launch: { id: "last-push", from: 164 } }],
    ends: "orbit",
    levels: [{}, { round: 130_000 }, { round: 100_000 }],
    sources: ["sfn-starlink-2019", "gcat-satcat"],
  },
  {
    id: "to-spare",
    date: "2019-11-11",
    seconds: 148,
    path: "falcon-9-starlink-2019",
    flights: [{ launch: { id: "to-spare" } }],
    speed: 4,
    ends: "orbit",
    levels: [{}, { left: 5_000 }, { left: 6_500 }],
    sources: ["wikipedia-falcon-launches-2010s"],
  },
  {
    id: "first-ship",
    date: "2016-04-08",
    seconds: 32,
    // 300 km off the coast (wikipedia-crs-8). No source read says which way: it is put to the northeast, where the flight went
    flights: [{ land: movedLanding({ id: "falcon-9-crs-8", variant: "ft", liftoff: "2016-04-08T20:43:31Z", pad: CAPE, at: [30.4, -78.4], ship: "ocisly", aside: [0, 0], slides: [0, 0], start: 34_000 }) }],
    ends: "ship",
    levels: [{}, { speed: kmh(10), tilt: 3 }, { speed: kmh(7), tilt: 1 }],
    sources: ["wikipedia-crs-8"],
  },
  {
    id: "two-at-once",
    date: "2019-04-11",
    seconds: 82,
    path: "falcon-heavy-arabsat-6a",
    flights: [{ land: sideLanding("side-left") }, { land: sideLanding("side-right") }],
    ends: "pad",
    levels: [{ distance: PAD_RADIUS }, { distance: 12 }, { distance: 4 }],
    sources: ["wikipedia-arabsat-6a"],
  },
  {
    id: "bullseye",
    date: "2016-01-17",
    seconds: 32,
    // about 280 km southwest of Vandenberg (universe-today-jason-3)
    flights: [{ land: movedLanding({ id: "falcon-9-jason-3", variant: "v1.1", liftoff: "2016-01-17T18:42:18Z", pad: [34.632, -120.611], at: [32.85, -122.76], ship: "jrti", aside: [180, -140], slides: [0, 0], start: 34_000, real: { distance: { value: 1.3, source: "universe-today-jason-3" } } }) }],
    ends: "ship",
    levels: [{}, { distance: 5 }, { distance: 1.3 }],
    sources: ["universe-today-jason-3"],
  },
  {
    id: "slide",
    date: "2015-04-14",
    seconds: 32,
    // no source read says where the ship lay: it is put as far out as a year later
    flights: [{ land: movedLanding({ id: "falcon-9-crs-6", variant: "v1.1", liftoff: "2015-04-14T20:10:41Z", pad: CAPE, at: [30.4, -78.4], ship: "jrti-2015", aside: [-300, 120], slides: [14, -6], start: 34_000 }) }],
    ends: "ship",
    levels: [{}, { side: kmh(6) }, { side: kmh(3) }],
    sources: ["wikipedia-crs-6"],
  },
  {
    id: "eight",
    date: "2012-10-08",
    seconds: 158,
    flights: [{ launch: { id: "eight", stops: { at: 79, engines: 1 } } }],
    speed: 4,
    ends: "orbit",
    levels: [{}, { left: 5_000 }, { left: 6_200, round: 100_000 }],
    sources: ["wikipedia-crs-1"],
  },
  {
    id: "arms",
    date: "2024-10-13",
    seconds: 37,
    path: "starship-flight-5",
    flights: [{ land: realLanding("super-heavy") }],
    ends: "arms",
    levels: [{}, { distance: 2.5 }, { distance: 1, speed: kmh(6) }],
    sources: ["wikipedia-flight-5"],
  },
  {
    id: "nearly-empty",
    date: "2016-06-15",
    seconds: 31,
    // no source read says where the ship lay: it is put to the east, where the flight went
    flights: [{ land: movedLanding({ id: "falcon-9-flight-26", variant: "ft", liftoff: "2016-06-15T14:29:00Z", pad: CAPE, at: [28.2, -73.8], ship: "ocisly", aside: [0, 0], slides: [0, 0], start: 29_600 }) }],
    ends: "ship",
    levels: [{}, { left: 700 }, { left: 1_400 }],
    sources: ["universe-today-flight-26"],
  },
  {
    id: "flip",
    date: "2026-12-22",
    seconds: 42,
    path: "starship-flight-16",
    flights: [{ land: realLanding("starship") }],
    ends: "arms",
    levels: [{}, { distance: 2.5 }, { distance: 1, speed: kmh(6) }],
    sources: ["wikipedia-starship-launches"],
  },
] as const satisfies readonly ShortMission[];

/**
 * The id of a short mission.
 *
 * @example
 * ```ts no-run
 * import type { ShortMissionId } from "@johnmorrisdotca/uchusen-rockets/short";
 *
 * const mission: ShortMissionId = "bullseye";
 * document.querySelector("uchusen-short")?.setAttribute("mission", mission);
 * ```
 */
export type ShortMissionId = (typeof MISSIONS)[number]["id"];

export const missionOf = (id: string | null): ShortMission & { id: ShortMissionId } => MISSIONS.find((one) => one.id === id) ?? MISSIONS[0];
