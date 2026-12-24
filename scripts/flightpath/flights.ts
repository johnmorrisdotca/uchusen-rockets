// What is known of each flight, for the flight path scripts only. A time is seconds after liftoff. `r` was flown, `p` was published before the launch, `c` is calculated; the source says from what.
import type { ClimbFacts, Craft, Reading } from "./ascent.ts";
import type { ReturnFacts } from "./booster.ts";
import type { DescentFacts } from "./ship.ts";
import type { PackedFlight } from "../../src/flightpath/decode.ts";
import type { Tumble } from "../../src/flightpath/types.ts";

type Letter = "r" | "p" | "c";
export type Side = "side-left" | "side-right";
export type EventFact = readonly [id: string, t: number, vehicle: "k" | "b" | "s" | Side, basis: Letter, source: string, planned?: number];
type Steps = readonly (readonly [number, number])[];

export interface FlightFacts {
  id: string;
  liftoffAt: string;
  /** The webcast's readings, where there are any. */
  readings?: string;
  /** Single points from other sources: seconds, km/h and km, the stack's under the booster. */
  points?: { booster: readonly Reading[]; ship: readonly Reading[] };
  /** The flight whose climb the fit starts from. */
  like?: string;
  /** The same for the climb alone, where another flight's is nearer. */
  climbLike?: string;
  /** Readings of another flight of the same kind, to start the climb from where this one has none. They are no source for this flight. */
  guide?: string;
  climb: Omit<ClimbFacts, "stack" | "shipReadings" | "from" | "log">;
  /** The last reading of the ship that its climb is fitted to. */
  shipReadingsTo?: number;
  back?: Omit<ReturnFacts, "start" | "heading" | "elevation" | "readings" | "from" | "log"> & { ending: "caught" | "landed" | "splashdown" | "lost" };
  /** The way home of each side booster. */
  sides?: Record<Side, NonNullable<FlightFacts["back"]>>;
  descent?: Omit<DescentFacts, "start" | "readings" | "from" | "log"> & { ending: "caught" | "splashdown" | "lost" };
  /** The ship was lost in its climb, or soon after its engines had stopped: when. It coasts from the one to the other. */
  lost?: number;
  /** The upper stage reaches an orbit, and its path stops there: when. */
  inOrbit?: number;
  /** What the craft are called, where they are not a booster and a ship. */
  crafts?: PackedFlight["crafts"];
  /** How a craft that lost its steering turned over, only where a source says that it did. */
  tumble?: Tumble & { vehicle: "stack" | "booster" | "ship" };
  events: readonly EventFact[];
  engines: { k: Steps; b?: Steps; s?: Steps } & Partial<Record<Side, Steps>>;
}

export const NAMES: Record<string, string> = {
  liftoff: "Liftoff",
  "max-q": "Max q",
  meco: "Most engines cut off",
  "hot-staging": "Hot staging",
  boostback: "Boostback burn",
  "boostback-end": "Boostback ends",
  "booster-landing": "Booster's landing burn",
  "booster-caught": "Booster caught",
  "booster-splashdown": "Booster splashdown",
  "booster-lost": "Booster lost",
  seco: "Ship's engines cut off",
  insertion: "Orbit insertion burn",
  "insertion-end": "Insertion burn ends",
  payload: "Satellites deployed",
  "payload-end": "Deployment ends",
  relight: "Engine relight",
  deorbit: "Deorbit burn",
  "deorbit-end": "Deorbit burn ends",
  entry: "Entry",
  "ship-burn": "Ship's landing burn",
  flip: "Landing flip",
  splashdown: "Splashdown",
  "ship-caught": "Ship caught",
  "steering-lost": "Steering lost",
  "not-parted": "Stages do not part",
  terminated: "Flight termination set off",
  "stack-lost": "Stack lost",
  "engines-fail": "Engines begin to fail",
  "signal-lost": "Contact lost",
  "ship-lost": "Ship lost",
  cutoff: "First stage's engines cut off",
  separation: "Stages part",
  "entry-burn": "Entry burn",
  "entry-burn-end": "Entry burn ends",
  "landing-burn": "Landing burn",
  landing: "Landing",
  "second-ignition": "Second stage's engine lights",
  fairing: "Fairing drops away",
  "in-orbit": "Engine cuts off, in orbit",
  "upper-ignition": "Upper stage's engine lights",
  "side-cutoff": "Side boosters' engines cut off",
  "side-separation": "Side boosters separate",
  "side-turn": "Burn back to land",
  "side-turn-end": "Burn back ends",
  "side-entry": "Entry burn",
  "side-entry-end": "Entry burn ends",
  "side-burn": "Landing burn",
  "side-landing": "Landing on land",
  "core-cutoff": "Core's engines cut off",
  "core-separation": "Upper stage separates",
};

const mission = (flight: number) => `https://content.spacex.com/api/spacex-website/missions/starship-flight-${flight}`;
const webcast = (flight: number) => `https://github.com/egnaro9/flight-replay/blob/master/site/data/ss${flight}.json`;
const wikipedia = (flight: number) => `https://en.wikipedia.org/wiki/Starship_flight_test_${flight}`;
const jonathan = (issue: number) => `https://planet4589.org/space/jsr/back/news.${issue}.txt`;
const FLIGHT_14 = "https://en.wikipedia.org/wiki/Starship_flight_14";
const STARLINK = "https://spaceflightnow.com/2019/11/11/launch-timeline-for-falcon-9-launch-of-starlink-satellites/";
const HEAVY = "https://spaceflightnow.com/2019/04/10/launch-timeline-for-falcon-heavys-second-flight/";
const later = (seconds: number) => `The planned time, moved ${seconds} s later to fit the times that were flown`;
const sooner = (seconds: number) => `The planned time, moved ${seconds} s earlier to fit the times that were flown`;
/** End over end, with some roll: where a source says only that a ship tumbled. */
const MIXED = [0.8, 0.6, 0] as const;
/** Where the ship's last readings are close enough to its end to say when it lit its engines. */
const FROM_END = "Calculated from the last heights read and the time of the splashdown";

const PAD_1 = { latitude: 25.9961, longitude: -97.1544, base: 21 };
const PAD_2 = { latitude: 25.9971, longitude: -97.1581, base: 21 };
/** The tracked points: 0.36 of the booster's length up and 0.48 of the ship's, near the middle of the mass when little propellant is left. */
const V3: { booster: Craft; ship: Craft } = { booster: { length: 72.3, pivot: 26 }, ship: { length: 52.1, pivot: 25 } };
const V1_V2: { booster: Craft; ship: Craft } = { booster: { length: 71, pivot: 25.6 }, ship: { length: 52.1, pivot: 25 } };
const V1: { booster: Craft; ship: Craft } = { booster: { length: 71, pivot: 25.6 }, ship: { length: 50.3, pivot: 24.1 } };
/** Flight 1's booster had no ring on top for hot staging. */
const FLIGHT_1: { booster: Craft; ship: Craft } = { booster: { length: 69, pivot: 24.8 }, ship: { length: 50.3, pivot: 24.1 } };
/** The heights of the tracked points when the arms hold them: the engines' ends stand 58 m and 86.5 m up. */
const CAUGHT = { booster: 84, ship: 111.5 };
/** Where a booster is brought down when no source says how far out: about 30 km from the pad. Flight 6's was given as 32 km, and the readings of flights 11, 13 and 14 lead to 28 to 50 km. */
const AT_SEA = { latitude: 25.96, longitude: -96.85, within: 5 };
const V3_BOOSTER = { mass: 340e3, base: 63.6, flank: 650 };
const V1_BOOSTER = { mass: 310e3, base: 63.6, flank: 640 };

/** Between the middles of a Falcon Heavy's core and of each side booster, metres: the shapes stand so far apart. */
export const SIDE_BY_SIDE = 4.25;
/** The Cape's landing pads stand 0.4 m over the flat ground, which counts as the sea's height, and the legs hold the engines 2 m over them. */
const PAD_TOP = 18.4;
const SIDE_ENGINES: Steps = [[154, 0], [171, 3], [225, 0], [371, 3], [389, 0], [444, 1], [471, 0]];
const HOME = { back: { start: 171, most: 224, end: 225, idle: 0, push: [34, 54], turn: [60, 110, 150, 160, 160] }, brake: { start: 371, end: 389 }, landing: { start: 444, end: 471, burn: [18, 18, 18, 18, 18, 18], least: 15 }, mass: 30e3, base: 10.5, flank: 165, ending: "landed" } as const;

export const FLIGHTS: readonly FlightFacts[] = [
  {
    id: "starship-flight-16",
    liftoffAt: "2026-12-21T21:13:57Z",
    readings: "flight-16.json",
    like: "starship-flight-16",
    climb: { pad: PAD_2, ...V3, liftoff: 0, cutoff: 138, staging: 140, shipCutoff: 488, orbit: { apogee: 278, perigee: -40, inclination: 30.5, within: 2 } },
    back: { back: { start: 145, most: 178, end: 188 }, landing: { start: 376, few: 386, end: 392 }, goal: { ...PAD_2, height: CAUGHT.booster }, ...V3_BOOSTER, ending: "caught" },
    descent: {
      pushes: [{ key: "raise", start: 1556, end: 1576, change: 92, spread: 3 }, { key: "lower", start: 77727, end: 77737, change: -57, spread: 4 }],
      air: 79500, entry: 79813, landing: { burn: 81123, flip: 81124, end: 81141 }, goal: { ...PAD_2, height: CAUGHT.ship }, heights: [{ t: 79813, km: 100, within: 3 }], bank: Array(10).fill(45), ending: "caught",
    },
    events: [
      ["liftoff", 0, "k", "r", "https://planet4589.org/space/gcat/tsv/launch/launch.tsv", 0],
      ["max-q", 58, "k", "p", mission(16)],
      ["meco", 138, "k", "r", webcast(16), 138],
      ["hot-staging", 140, "k", "p", mission(16)],
      ["boostback", 145, "b", "r", webcast(16), 145],
      ["boostback-end", 188, "b", "r", webcast(16), 182],
      ["booster-landing", 376, "b", "r", webcast(16), 364],
      ["booster-caught", 392, "b", "r", webcast(16), 389],
      ["seco", 488, "s", "r", webcast(16), 488],
      ["insertion", 1556, "s", "p", mission(16)],
      ["insertion-end", 1576, "s", "p", mission(16)],
      ["payload", 2087, "s", "p", mission(16)],
      ["payload-end", 4510, "s", "p", mission(16)],
      ["deorbit", 77727, "s", "p", mission(16)],
      ["deorbit-end", 77737, "s", "p", mission(16)],
      ["entry", 79813, "s", "c", later(12), 79801],
      ["ship-burn", 81123, "s", "c", later(12), 81111],
      ["flip", 81124, "s", "c", later(12), 81112],
      ["ship-caught", 81141, "s", "r", "https://en.wikipedia.org/wiki/Starship_flight_16", 81129],
    ],
    engines: { k: [[0, 33], [138, 3]], b: [[140, 3], [145, 13], [178, 3], [188, 0], [376, 13], [386, 3], [392, 0]], s: [[140, 6], [487, 3], [488, 0], [1556, 1], [1576, 0], [77727, 1], [77737, 0], [81123, 3], [81141, 0]] },
  },
  {
    id: "starship-flight-15",
    liftoffAt: "2026-11-13T22:47:36Z",
    readings: "flight-15.json",
    like: "starship-flight-16",
    climb: { pad: PAD_2, ...V3, liftoff: 0, cutoff: 139, staging: 141, shipCutoff: 491.5, orbit: { apogee: 275, perigee: -40, inclination: 30.5, within: 8 } },
    back: { back: { start: 146, most: 178, end: 188 }, landing: { start: 376, few: 388, end: 396 }, goal: { height: 60 }, ...V3_BOOSTER, ending: "lost" },
    descent: {
      pushes: [{ key: "raise", start: 1570, end: 1590, change: 90, spread: 3 }, { key: "lower", start: 77757, end: 77767, change: -57, spread: 4 }],
      air: 79540, entry: 79844, landing: { burn: 81134, flip: 81136, end: 81152 }, goal: { ...PAD_2, height: CAUGHT.ship }, heights: [{ t: 79844, km: 100, within: 3 }], bank: Array(10).fill(45), ending: "caught",
    },
    events: [
      ["liftoff", 0, "k", "r", "https://planet4589.org/space/gcat/tsv/launch/launch.tsv", 0],
      ["max-q", 58, "k", "p", mission(15)],
      ["meco", 139, "k", "r", webcast(15), 139],
      ["hot-staging", 141, "k", "p", mission(15)],
      ["boostback", 146, "b", "p", mission(15)],
      ["boostback-end", 188, "b", "r", webcast(15), 182],
      ["booster-landing", 376, "b", "r", webcast(15), 370],
      ["booster-lost", 396, "b", "r", webcast(15)],
      ["seco", 491.5, "s", "r", webcast(15), 489],
      ["insertion", 1570, "s", "p", mission(15)],
      ["insertion-end", 1590, "s", "p", mission(15)],
      ["payload", 2101, "s", "p", mission(15)],
      ["payload-end", 4660, "s", "p", mission(15)],
      ["deorbit", 77757, "s", "p", mission(15)],
      ["deorbit-end", 77767, "s", "p", mission(15)],
      ["entry", 79844, "s", "c", sooner(2), 79846],
      ["ship-burn", 81134, "s", "c", sooner(2), 81136],
      ["flip", 81136, "s", "c", sooner(2), 81138],
      ["ship-caught", 81152, "s", "r", "https://en.wikipedia.org/wiki/Starship_flight_15", 81154],
    ],
    engines: { k: [[0, 33], [139, 5]], b: [[141, 5], [152, 6], [162, 13], [178, 13], [184, 5], [188, 0], [376, 13], [388, 3], [396, 0]], s: [[141, 6], [491.5, 0], [1570, 1], [1590, 0], [77757, 1], [77767, 0], [81134, 3], [81152, 0]] },
  },
  {
    id: "starship-flight-14",
    liftoffAt: "2026-09-28T12:48:59Z",
    readings: "flight-14.json",
    like: "starship-flight-13",
    climb: { pad: PAD_2, ...V3, liftoff: 0, cutoff: 143, staging: 145, shipFew: 497, shipCutoff: 505.5, orbit: { apogee: 278, perigee: -40, inclination: 30.5, within: 3 } },
    back: { back: { start: 150, most: 182, end: 190 }, landing: { start: 396, few: 411, end: 421 }, goal: { height: V3.booster.pivot }, loose: { kmh: 20, km: 0.3 }, ...V3_BOOSTER, ending: "splashdown" },
    descent: {
      pushes: [{ key: "raise", start: 1528, end: 1547, change: 92, spread: 3 }, { key: "lower", start: 7920, end: 7931, change: -57, spread: 4 }],
      after: [{ push: "raise", apogee: 276, perigee: 275, within: 2 }, { push: "lower", apogee: 267, perigee: 81, within: 8 }],
      air: 9700, entry: 10016, landing: { burn: 11291, flip: 11293, end: 11310 }, goal: { latitude: 25.5, longitude: -155.4167, height: V3.ship.pivot, within: 2 }, ending: "splashdown",
    },
    events: [
      ["liftoff", 0, "k", "r", "https://planet4589.org/space/gcat/tsv/launch/launch.tsv", 0],
      ["max-q", 58, "k", "p", mission(14)],
      ["meco", 143, "k", "r", webcast(14), 140],
      ["hot-staging", 145, "k", "c", later(3), 142],
      ["boostback", 150, "b", "c", later(3), 147],
      ["boostback-end", 190, "b", "c", later(3), 187],
      ["booster-landing", 396, "b", "p", mission(14)],
      ["booster-splashdown", 421, "b", "r", FLIGHT_14, 421],
      ["seco", 505.5, "s", "r", webcast(14), 491],
      ["insertion", 1528, "s", "r", FLIGHT_14, 1517],
      ["insertion-end", 1547, "s", "r", FLIGHT_14, 1536],
      ["payload", 2058, "s", "r", FLIGHT_14, 2047],
      ["payload-end", 3890, "s", "r", FLIGHT_14, 3879],
      ["deorbit", 7920, "s", "r", FLIGHT_14, 31957],
      ["deorbit-end", 7931, "s", "r", FLIGHT_14, 31968],
      ["entry", 10016, "s", "c", sooner(24120), 34136],
      ["ship-burn", 11291, "s", "c", sooner(24120), 35411],
      ["flip", 11293, "s", "c", sooner(24120), 35413],
      ["splashdown", 11310, "s", "r", FLIGHT_14, 35430],
    ],
    engines: { k: [[0, 33], [76, 32], [143, 3]], b: [[145, 3], [150, 31], [190, 0], [396, 11], [404, 5], [411, 3], [421, 0]], s: [[145, 6], [362, 5], [497, 3], [505.5, 0], [1528, 1], [1547, 0], [7920, 1], [7931, 0], [11291, 3], [11300, 2], [11306, 1], [11310, 0]] },
  },
  {
    id: "starship-flight-13",
    liftoffAt: "2026-07-24T22:51:00Z",
    readings: "flight-13.json",
    like: "starship-flight-16",
    climb: { pad: PAD_2, ...V3, liftoff: 0, cutoff: 140, staging: 143, shipFew: 480, shipCutoff: 487.5, orbit: { apogee: 195, perigee: 8, inclination: 26.5, within: 5 } },
    back: { back: { start: 147, most: 172, end: 175, push: [85, 70] }, landing: { start: 387, end: 402, hard: 45, burn: [30, 30, 25, 15, 10, 8] }, goal: { height: V3.booster.pivot }, ...V3_BOOSTER, ending: "lost" },
    descent: { pushes: [{ key: "relight", start: 2338, end: 2343, change: 18.6, spread: 3 }], after: [{ push: "relight", apogee: 217, perigee: 43, within: 3 }], air: 2600, entry: 2850, landing: { burn: 3901, flip: 3903, end: 3921 }, goal: { height: V3.ship.pivot }, ending: "splashdown" },
    events: [
      ["liftoff", 0, "k", "p", mission(13)],
      ["max-q", 58, "k", "p", mission(13)],
      ["meco", 140, "k", "r", webcast(13), 138],
      ["hot-staging", 143, "k", "c", later(2), 141],
      ["boostback", 147, "b", "c", later(2), 145],
      ["boostback-end", 175, "b", "r", wikipedia(13), 183],
      ["booster-landing", 387, "b", "p", mission(13)],
      ["booster-lost", 402, "b", "r", webcast(13)],
      ["seco", 487.5, "s", "r", webcast(13), 485],
      ["payload", 1000, "s", "p", mission(13)],
      ["payload-end", 1659, "s", "p", mission(13)],
      ["relight", 2338, "s", "p", mission(13)],
      ["entry", 2850, "s", "p", mission(13)],
      ["ship-burn", 3901, "s", "p", mission(13)],
      ["flip", 3903, "s", "p", mission(13)],
      ["splashdown", 3921, "s", "p", mission(13)],
    ],
    engines: { k: [[0, 33], [140, 3]], b: [[143, 3], [147, 33], [175, 0], [387, 10], [389, 4], [402, 0]], s: [[143, 6], [480, 3], [487.5, 0], [2338, 1], [2343, 0], [3901, 3], [3912, 2], [3919, 1], [3921, 0]] },
  },
  {
    id: "starship-flight-12",
    liftoffAt: "2026-05-22T22:30:20Z",
    readings: "flight-12.json",
    like: "starship-flight-15",
    climb: { pad: PAD_2, ...V3, liftoff: 0, cutoff: 144, staging: 146, shipFew: 552.7, shipCutoff: 557.5, orbit: { apogee: 194, perigee: -7, inclination: 28, within: 8 } },
    back: { back: { start: 152, most: 160, end: 169 }, landing: { start: 370, end: 375, hard: 8, burn: [4, 4, 4, 4, 4, 4] }, goal: { height: V3.booster.pivot }, ...V3_BOOSTER, ending: "lost" },
    shipReadingsTo: 2300,
    descent: { pushes: [], air: 2500, entry: 2780, down: [0, 0.08, 0.16, 0.24, 0.32, 0.4, 0.48, 0.54, 0.59, 0.64, 0.69, 0.74, 0.79, 0.84, 0.88, 0.92, 0.96, 1], loose: { kmh: 40, km: 0.6 }, landing: { burn: 3967, flip: 3969, end: 3982 }, goal: { height: V3.ship.pivot }, ending: "splashdown" },
    events: [
      ["liftoff", 0, "k", "p", mission(12)],
      ["max-q", 45, "k", "p", mission(12)],
      ["meco", 144, "k", "r", webcast(12), 142],
      ["hot-staging", 146, "k", "c", later(2), 144],
      ["boostback", 152, "b", "c", later(2), 150],
      ["boostback-end", 169, "b", "r", wikipedia(12), 210],
      ["booster-lost", 375, "b", "c", "Calculated: the webcast's last readings reach the water at this time, at about 1,160 km/h. Wikipedia gives 380 s and 1,450 km/h, which do not fit those readings"],
      ["seco", 557.5, "s", "r", webcast(12), 491],
      ["payload", 1057, "s", "p", mission(12)],
      ["payload-end", 1635, "s", "p", mission(12)],
      ["entry", 2867, "s", "p", mission(12)],
      ["ship-burn", 3967, "s", "c", FROM_END, 3906],
      ["flip", 3969, "s", "c", FROM_END, 3908],
      ["splashdown", 3982, "s", "r", wikipedia(12), 3926],
    ],
    engines: { k: [[0, 33], [102, 32], [144, 3]], b: [[146, 3], [152, 20], [162, 8], [169, 0], [370, 1], [375, 0]], s: [[146, 6], [182, 5], [552.7, 3], [557.5, 0], [3967, 2], [3982, 0]] },
  },
  {
    id: "starship-flight-11",
    liftoffAt: "2025-10-13T23:23:45Z",
    readings: "flight-11.json",
    like: "starship-flight-16",
    climb: { pad: PAD_1, ...V1_V2, liftoff: 2, cutoff: 159, staging: 161, shipFew: 526, shipCutoff: 542.5, orbit: { apogee: 192, perigee: -1, inclination: 26.5, within: 3 } },
    back: { back: { start: 171, most: 210, end: 220 }, landing: { start: 380, few: 390, end: 408, left: 15, burn: [40, 34, 12, 10, 10, 10] }, goal: { height: V1_V2.booster.pivot }, ...V1_BOOSTER, ending: "splashdown" },
    descent: {
      // the webcast's speed jumps by 18.6 m/s across it
      pushes: [{ key: "relight", start: 2269, end: 2274, change: 18.6, spread: 0.5 }],
      air: 2600, entry: 2863, landing: { burn: 3958, flip: 3960, end: 3985 }, goal: { latitude: -19, longitude: 107, height: V1_V2.ship.pivot, within: 10 }, ending: "splashdown",
    },
    events: [
      ["liftoff", 2, "k", "p", mission(11)],
      ["max-q", 62, "k", "p", mission(11)],
      ["meco", 159, "k", "r", webcast(11), 157],
      ["hot-staging", 161, "k", "c", later(2), 159],
      ["boostback", 171, "b", "c", later(2), 169],
      ["boostback-end", 220, "b", "c", later(2), 218],
      ["booster-landing", 380, "b", "p", mission(11)],
      ["booster-splashdown", 408, "b", "r", webcast(11), 396],
      ["seco", 542.5, "s", "r", webcast(11), 538],
      ["payload", 1108, "s", "p", mission(11)],
      ["payload-end", 1533, "s", "p", mission(11)],
      ["relight", 2269, "s", "p", mission(11)],
      ["entry", 2863, "s", "p", mission(11)],
      ["ship-burn", 3958, "s", "p", mission(11)],
      ["flip", 3960, "s", "p", mission(11)],
      ["splashdown", 3985, "s", "p", mission(11)],
    ],
    engines: { k: [[2, 33], [159, 3]], b: [[161, 3], [171, 13], [220, 0], [380, 13], [390, 3], [408, 0]], s: [[161, 6], [526, 3], [542.5, 0], [2269, 1], [2274, 0], [3958, 3], [3985, 0]] },
  },
  {
    // cutting off at 142 km is what brings the ship to 145 km at 2270 s on its orbit
    id: "starship-flight-10",
    liftoffAt: "2025-08-26T23:30:03Z",
    points: { booster: [[287, null, 70]], ship: [[2270, null, 145], [2820, null, 90]] },
    like: "starship-flight-11",
    climb: { pad: PAD_1, ...V1_V2, liftoff: 2, cutoff: 162, staging: 164, shipCutoff: 533, cutoffHeight: 142, orbit: { apogee: 192, perigee: 2, inclination: 26.5, within: 3 } },
    shipReadingsTo: 600,
    back: { back: { start: 170, most: 207, end: 217 }, landing: { start: 380, few: 391, end: 410 }, top: { km: 90, within: 0.3 }, goal: { ...AT_SEA, height: V1_V2.booster.pivot }, ...V1_BOOSTER, ending: "splashdown" },
    descent: {
      pushes: [{ key: "relight", start: 2270, end: 2275, change: 18.6, spread: 3 }], after: [{ push: "relight", apogee: 220, perigee: 47, within: 3 }],
      air: 2600, entry: 2849, landing: { flip: 3974, burn: 3980, end: 3990 }, goal: { latitude: -19, longitude: 107, height: V1_V2.ship.pivot, within: 10 }, ending: "splashdown",
    },
    events: [
      ["liftoff", 2, "k", "p", mission(10)],
      ["max-q", 62, "k", "p", mission(10)],
      ["meco", 162, "k", "c", later(6), 156],
      ["hot-staging", 164, "k", "r", jonathan(849), 158],
      ["boostback", 170, "b", "r", jonathan(849), 168],
      ["boostback-end", 217, "b", "r", jonathan(849), 218],
      ["booster-landing", 380, "b", "p", mission(10)],
      ["booster-splashdown", 410, "b", "r", jonathan(849), 400],
      ["seco", 533, "s", "r", jonathan(849), 537],
      ["payload", 1160, "s", "r", jonathan(849), 1107],
      ["payload-end", 1500, "s", "r", jonathan(849), 1532],
      ["relight", 2270, "s", "r", jonathan(849), 2268],
      ["entry", 2849, "s", "p", mission(10)],
      ["flip", 3974, "s", "p", mission(10)],
      ["ship-burn", 3980, "s", "p", mission(10)],
      ["splashdown", 3990, "s", "r", jonathan(849)],
    ],
    engines: { k: [[2, 33], [93, 32], [162, 3]], b: [[164, 3], [170, 12], [207, 3], [217, 0], [380, 12], [391, 3], [410, 0]], s: [[164, 6], [533, 0], [2270, 1], [2275, 0], [3980, 3], [3990, 0]] },
  },
  {
    // the ship lost its attitude control in the coast, and how it then lay is not known: it comes in broadside, with no lift.
    // its perigee is given as 5 km by the speeds and -15 km by the heights: -8 km brings it to its last height with the usual drag
    id: "starship-flight-9",
    liftoffAt: "2025-05-27T23:36:28Z",
    points: { booster: [], ship: [[2808, null, 59]] },
    like: "starship-flight-11",
    climb: { pad: PAD_1, ...V1_V2, liftoff: 2, cutoff: 158, staging: 160, shipCutoff: 540, orbit: { apogee: 189, perigee: -8, inclination: 26.5, within: 3 } },
    shipReadingsTo: 600,
    back: { back: { start: 170, most: 200, end: 210 }, landing: { start: 374, few: 384, end: 400 }, lost: { t: 376 }, top: { km: 95, within: 0.3 }, goal: { ...AT_SEA, height: V1_V2.booster.pivot }, ...V1_BOOSTER, ending: "lost" },
    descent: { pushes: [], air: 2550, entry: 2600, lost: 2808, adrift: true, goal: { height: 59e3 }, heights: [{ t: 2808, km: 59, within: 0.3 }], ending: "lost" },
    // its attitude "began to oscillate notably" at 22 minutes, and control "had been lost" by 26. No number is given: one turn every two minutes is chosen
    tumble: { vehicle: "ship", from: 1320, turns: 11, ramp: 240, axis: MIXED, chosen: true, source: jonathan(846) },
    events: [
      ["liftoff", 2, "k", "p", mission(9)],
      ["max-q", 62, "k", "p", mission(9)],
      ["meco", 158, "k", "c", later(3), 155],
      ["hot-staging", 160, "k", "r", jonathan(846), 157],
      ["boostback", 170, "b", "c", later(3), 167],
      ["boostback-end", 210, "b", "c", later(3), 207],
      ["booster-landing", 374, "b", "p", mission(9)],
      ["booster-lost", 376, "b", "r", wikipedia(9)],
      ["seco", 540, "s", "r", jonathan(846)],
      ["ship-lost", 2808, "s", "r", wikipedia(9)],
    ],
    engines: { k: [[2, 33], [158, 3]], b: [[160, 3], [170, 13], [200, 3], [210, 0], [374, 12], [376, 0]], s: [[160, 6], [540, 0]] },
  },
  {
    // four of the ship's engines failed and it spun out of control: from there it coasts, for what the last two gave it is not known, nor how it turned
    id: "starship-flight-8",
    liftoffAt: "2025-03-06T23:30:31Z",
    like: "starship-flight-11",
    climb: { pad: PAD_1, ...V1_V2, liftoff: 2, cutoff: 152, staging: 160, shipCutoff: 485, orbit: { apogee: 146, perigee: -3600, inclination: 26.4, within: 3 } },
    back: { back: { start: 165, most: 236, end: 246 }, landing: { start: 394, few: 404, end: 422, left: 25, burn: [40, 34, 14, 11, 10, 10] }, goal: { ...PAD_1, height: CAUGHT.booster }, ...V1_BOOSTER, ending: "caught" },
    lost: 575,
    // the engines that steer were all out four seconds after the first failed at 484 s, and it "tumbled for about a minute" before contact was lost. No number is given: one turn every 27 s is chosen
    tumble: { vehicle: "ship", from: 488, turns: 3, ramp: 10, axis: MIXED, chosen: true, source: "https://cosmiclog.com/2025/03/05/spacex-starship-test-falls-short-for-second-time-in-a-row/" },
    events: [
      ["liftoff", 2, "k", "p", wikipedia(8)],
      ["max-q", 62, "k", "p", wikipedia(8)],
      ["meco", 152, "k", "p", wikipedia(8)],
      ["hot-staging", 160, "k", "p", wikipedia(8)],
      ["boostback", 165, "b", "p", wikipedia(8)],
      ["boostback-end", 246, "b", "p", wikipedia(8)],
      ["booster-landing", 394, "b", "p", wikipedia(8)],
      ["booster-caught", 422, "b", "r", wikipedia(8)],
      ["engines-fail", 484, "s", "r", wikipedia(8)],
      ["ship-lost", 575, "s", "r", wikipedia(8)],
    ],
    engines: { k: [[2, 33], [152, 3]], b: [[160, 3], [165, 11], [236, 3], [246, 0], [394, 12], [404, 3], [422, 0]], s: [[160, 6], [484, 2], [485, 0]] },
  },
  {
    // contact was lost at 506 s and the ship was seen to break up at 683 s: it coasts from the one to the other
    id: "starship-flight-7",
    liftoffAt: "2025-01-16T22:37:00Z",
    points: { booster: [], ship: [[506, null, 146]] },
    like: "starship-flight-11",
    climb: { pad: PAD_1, ...V1_V2, liftoff: 2, cutoff: 152, staging: 160, shipFew: 483, shipCutoff: 505, orbit: { apogee: 146, perigee: -3170, inclination: 26.4, within: 3 } },
    back: { back: { start: 164, most: 208, end: 218 }, landing: { start: 391, few: 401, end: 415, left: 25, burn: [40, 34, 14, 11, 10, 10] }, top: { km: 91, within: 0.3 }, goal: { ...PAD_1, height: CAUGHT.booster }, ...V1_BOOSTER, ending: "caught" },
    lost: 683,
    events: [
      ["liftoff", 2, "k", "p", wikipedia(7)],
      ["max-q", 62, "k", "p", wikipedia(7)],
      ["meco", 152, "k", "p", wikipedia(7)],
      ["hot-staging", 160, "k", "r", jonathan(841), 160],
      ["boostback", 164, "b", "p", wikipedia(7)],
      ["boostback-end", 218, "b", "p", wikipedia(7)],
      ["booster-landing", 391, "b", "p", wikipedia(7)],
      ["booster-caught", 415, "b", "r", wikipedia(7)],
      ["engines-fail", 460, "s", "r", jonathan(841)],
      ["signal-lost", 506, "s", "r", jonathan(841)],
      ["ship-lost", 683, "s", "r", wikipedia(7)],
    ],
    engines: { k: [[2, 33], [152, 3]], b: [[160, 3], [164, 12], [208, 3], [218, 0], [391, 13], [401, 3], [415, 0]], s: [[160, 6], [460, 5], [482, 4], [484, 3], [498, 2], [504, 1], [506, 0]] },
  },
  {
    id: "starship-flight-6",
    liftoffAt: "2024-11-19T22:00:00Z",
    like: "starship-flight-5",
    climb: { pad: PAD_1, ...V1, liftoff: 2, cutoff: 152, staging: 159, shipCutoff: 507, orbit: { apogee: 190, perigee: 8, inclination: 26.3, within: 3 } },
    // 32 km from the pad along the launch heading
    back: { back: { start: 164, most: 208, end: 218 }, landing: { start: 394, few: 402, end: 411 }, goal: { latitude: 25.955, longitude: -96.835, within: 2, height: V1.booster.pivot }, ...V1_BOOSTER, ending: "splashdown" },
    descent: {
      pushes: [{ key: "relight", start: 2266, end: 2271, change: 24, spread: 3 }], after: [{ push: "relight", apogee: 228, perigee: 50, within: 3 }],
      air: 2600, entry: 2833, landing: { flip: 3896, burn: 3901, end: 3924 }, goal: { height: V1.ship.pivot }, ending: "splashdown",
    },
    events: [
      ["liftoff", 2, "k", "p", wikipedia(6)],
      ["max-q", 62, "k", "p", wikipedia(6)],
      ["meco", 152, "k", "p", wikipedia(6)],
      ["hot-staging", 159, "k", "p", wikipedia(6)],
      ["boostback", 164, "b", "p", wikipedia(6)],
      ["boostback-end", 218, "b", "p", wikipedia(6)],
      ["booster-landing", 394, "b", "p", wikipedia(6)],
      ["booster-splashdown", 411, "b", "r", wikipedia(6)],
      ["seco", 507, "s", "p", wikipedia(6)],
      ["relight", 2266, "s", "r", wikipedia(6)],
      ["entry", 2833, "s", "r", wikipedia(6)],
      ["flip", 3896, "s", "p", wikipedia(6)],
      ["ship-burn", 3901, "s", "p", wikipedia(6)],
      ["splashdown", 3924, "s", "r", wikipedia(6)],
    ],
    engines: { k: [[2, 33], [152, 3]], b: [[159, 3], [164, 13], [208, 3], [218, 0], [394, 13], [402, 3], [411, 0]], s: [[159, 6], [507, 0], [2266, 1], [2271, 0], [3901, 3], [3924, 0]] },
  },
  {
    id: "starship-flight-5",
    liftoffAt: "2024-10-13T12:25:00Z",
    points: { booster: [[160, null, 69]], ship: [] },
    like: "starship-flight-11",
    climb: { pad: PAD_1, ...V1, liftoff: 2, cutoff: 155, staging: 160, shipCutoff: 507, orbit: { apogee: 212, perigee: -15, inclination: 26.2, within: 3 } },
    back: { back: { start: 165, most: 211, end: 221 }, landing: { start: 390, few: 400, end: 416, left: 25, burn: [40, 34, 14, 11, 10, 10] }, goal: { ...PAD_1, height: CAUGHT.booster }, ...V1_BOOSTER, ending: "caught" },
    descent: { pushes: [], air: 2500, entry: 2883, landing: { flip: 3915, burn: 3920, end: 3940 }, goal: { height: V1.ship.pivot }, ending: "splashdown" },
    events: [
      ["liftoff", 2, "k", "p", wikipedia(5)],
      ["max-q", 62, "k", "p", wikipedia(5)],
      ["meco", 155, "k", "p", wikipedia(5)],
      ["hot-staging", 160, "k", "p", wikipedia(5)],
      ["boostback", 165, "b", "p", wikipedia(5)],
      ["boostback-end", 221, "b", "p", wikipedia(5)],
      ["booster-landing", 390, "b", "p", wikipedia(5)],
      ["booster-caught", 416, "b", "r", wikipedia(5), 414],
      ["seco", 507, "s", "p", wikipedia(5)],
      ["entry", 2883, "s", "p", wikipedia(5)],
      ["flip", 3915, "s", "p", wikipedia(5)],
      ["ship-burn", 3920, "s", "p", wikipedia(5)],
      ["splashdown", 3940, "s", "r", mission(5)],
    ],
    engines: { k: [[2, 33], [155, 3]], b: [[160, 3], [165, 13], [211, 3], [221, 0], [390, 13], [400, 3], [416, 0]], s: [[160, 6], [507, 0], [3920, 3], [3940, 0]] },
  },
  {
    id: "starship-flight-4",
    liftoffAt: "2024-06-06T12:50:00Z",
    like: "starship-flight-5",
    climbLike: "starship-flight-3",
    climb: { pad: PAD_1, ...V1, liftoff: 2, cutoff: 166, staging: 171, shipCutoff: 517, orbit: { apogee: 213, perigee: -15, inclination: 26.8, within: 3 } },
    back: { back: { start: 177, most: 217, end: 227 }, landing: { start: 429, few: 437, end: 444 }, goal: { ...AT_SEA, height: V1.booster.pivot }, ...V1_BOOSTER, ending: "splashdown" },
    descent: { pushes: [], air: 2500, entry: 2694, landing: { flip: 3936, burn: 3939, end: 3957 }, goal: { height: V1.ship.pivot }, ending: "splashdown" },
    events: [
      ["liftoff", 2, "k", "p", wikipedia(4)],
      ["max-q", 62, "k", "p", wikipedia(4)],
      ["meco", 166, "k", "p", wikipedia(4)],
      ["hot-staging", 171, "k", "p", wikipedia(4)],
      ["boostback", 177, "b", "p", wikipedia(4)],
      ["boostback-end", 227, "b", "p", wikipedia(4)],
      ["booster-landing", 429, "b", "p", wikipedia(4)],
      ["booster-splashdown", 444, "b", "r", mission(4)],
      ["seco", 517, "s", "p", wikipedia(4)],
      ["entry", 2694, "s", "p", wikipedia(4)],
      ["flip", 3936, "s", "p", wikipedia(4)],
      ["ship-burn", 3939, "s", "p", wikipedia(4)],
      ["splashdown", 3957, "s", "r", wikipedia(4), 3956],
    ],
    engines: { k: [[2, 33], [3, 32], [166, 3]], b: [[171, 3], [177, 13], [217, 3], [227, 0], [429, 12], [437, 3], [444, 0]], s: [[171, 6], [517, 0], [3939, 3], [3957, 0]] },
  },
  {
    // the boostback burn stopped early, when is not said; two engines lit again for the landing. The ship rolled out of control in its coast: it comes in broadside, with no lift.
    // its perigee is given as -50 and -54 km: -39 km brings it to its last height with the usual drag
    id: "starship-flight-3",
    liftoffAt: "2024-03-14T13:25:00Z",
    points: { booster: [[169, null, 72], [421, null, 0.462]], ship: [[515, null, 150], [2981, null, 65]] },
    like: "starship-flight-5",
    climb: { pad: PAD_1, ...V1, liftoff: 2, cutoff: 167, staging: 169, shipCutoff: 515, orbit: { apogee: 234, perigee: -39, inclination: 26.5, within: 3 } },
    shipReadingsTo: 600,
    back: { back: { start: 180, most: 225, end: 235 }, landing: { start: 406, end: 421, hard: 8, burn: [6, 6, 6, 6, 6, 6] }, top: { km: 106, within: 0.3 }, goal: { ...AT_SEA, height: 462 }, ...V1_BOOSTER, ending: "lost" },
    descent: { pushes: [], air: 2650, entry: 2750, lost: 2981, adrift: true, goal: { height: 65e3 }, heights: [{ t: 2981, km: 65, within: 0.3 }], ending: "lost" },
    // it began to roll "several minutes" after its engines stopped at 515 s, and still did in the entry. No number is given: from five minutes after, one turn every two minutes is chosen
    tumble: { vehicle: "ship", from: 815, turns: 15, ramp: 600, axis: [0, 1, 0], chosen: true, source: wikipedia(3) },
    events: [
      ["liftoff", 2, "k", "p", wikipedia(3)],
      ["max-q", 52, "k", "p", wikipedia(3)],
      ["meco", 167, "k", "c", later(5), 162],
      ["hot-staging", 169, "k", "r", jonathan(831), 164],
      ["boostback", 180, "b", "c", later(5), 175],
      ["boostback-end", 235, "b", "c", later(5), 230],
      ["booster-landing", 406, "b", "p", wikipedia(3)],
      ["booster-lost", 421, "b", "r", wikipedia(3)],
      ["seco", 515, "s", "r", jonathan(831), 515],
      ["entry", 2945, "s", "r", wikipedia(3)],
      ["ship-lost", 2981, "s", "r", wikipedia(3)],
    ],
    engines: { k: [[2, 33], [167, 3]], b: [[169, 3], [180, 13], [225, 3], [235, 0], [406, 2], [421, 0]], s: [[169, 6], [515, 0]] },
  },
  {
    // the boostback burn died away after it began; the debris was seen by weather radars, and says how fast the booster was still going when it broke up
    id: "starship-flight-2",
    liftoffAt: "2023-11-18T13:02:50Z",
    points: { booster: [[165, null, 70], [200, null, 90]], ship: [[484, 24124, 149]] },
    like: "starship-flight-3",
    climb: { pad: PAD_1, ...V1, liftoff: 2, cutoff: 165, staging: 168, shipCutoff: 484, orbit: { apogee: 149, perigee: -1750, inclination: 26.5, within: 3 } },
    back: { back: { start: 173, most: 215, end: 227 }, landing: { start: 390, end: 408 }, lost: { t: 201, falls: { latitude: 25.6, longitude: -94.35, within: 15 } }, goal: { height: V1.booster.pivot }, ...V1_BOOSTER, ending: "lost" },
    lost: 485,
    events: [
      ["liftoff", 2, "k", "p", wikipedia(2)],
      ["max-q", 52, "k", "p", wikipedia(2)],
      ["meco", 165, "k", "r", jonathan(826), 159],
      ["hot-staging", 168, "k", "r", jonathan(826), 161],
      ["boostback", 173, "b", "p", wikipedia(2)],
      ["booster-lost", 201, "b", "r", wikipedia(2)],
      ["seco", 484, "s", "r", jonathan(826), 513],
      ["ship-lost", 485, "s", "r", wikipedia(2)],
    ],
    engines: { k: [[2, 33], [165, 3]], b: [[168, 3], [173, 12], [201, 0]], s: [[168, 6], [484, 0]] },
  },
  {
    // the stages never parted. Three engines did not light, one more was lost at 27 s and others later: how many is not clear.
    // it was still burning as it turned over, and how it turned was not recorded: it falls with its nose the way it moves
    // its orbit is given as 39 by -6340 km, which is 436 m/s over the ground at the top. It left the pad with 30/33 of flight 5's push
    id: "starship-flight-1",
    liftoffAt: "2023-04-20T13:33:09Z",
    points: { booster: [[241, null, 29]], ship: [] },
    like: "starship-flight-5",
    climb: { pad: PAD_1, ...FLIGHT_1, liftoff: 5, cutoff: 172, staging: 172, kept: 1, orbit: { apogee: 39, perigee: -6340, inclination: 26.4, within: 3 }, push: 10.9, fall: { t: 241, km: 29, top: 39, speed: 436 } },
    // it began its arc at 2:40, which "continued into a loop", and made "over 3" loops before it was destroyed
    tumble: { vehicle: "stack", from: 160, turns: 3, ramp: 20, axis: [1, 0, 0], chosen: false, source: "https://www.americaspace.com/2023/04/21/starship-orbital-test-flight-raises-serious-questions/" },
    events: [
      ["liftoff", 5, "k", "p", wikipedia(1)],
      ["max-q", 55, "k", "p", wikipedia(1)],
      ["steering-lost", 85, "k", "r", wikipedia(1)],
      ["not-parted", 172, "k", "p", wikipedia(1)],
      ["terminated", 190, "k", "r", wikipedia(1)],
      ["stack-lost", 241, "k", "r", wikipedia(1)],
    ],
    engines: { k: [[5, 30], [27, 29], [241, 0]] },
  },
  {
    id: "falcon-9-starlink-2019",
    liftoffAt: "2019-11-11T14:56:00Z",
    guide: "koreasat-5a.json",
    climb: {
      pad: { latitude: 28.562, longitude: -80.5772, base: 6 }, booster: { length: 47.7, pivot: 16 }, ship: { length: 22.3, pivot: 8 },
      liftoff: 0, cutoff: 153, staging: 156, kept: 0, heading: 45, guided: 4, coastTo: { t: 380, km: 60, far: 554, within: 2 },
      // the satellites were let go at 298 x 303 km and 53.0 degrees. The burn that made that orbit round lasts 2 s, which lifts its low point by about 140 km
      shipCutoff: 529, cutoffHeight: 165, orbit: { apogee: 300, perigee: 160, inclination: 53, within: 10 },
    },
    inOrbit: 540,
    crafts: [{ id: "ship", name: "Second stage", nameJa: "第2段" }, { id: "booster", name: "First stage", nameJa: "第1段" }],
    // the drone ship held about 650 km from the pad, roughly due east of Charleston; its deck is 3.9 m above the water, as photographs show it, and the legs are taken as holding the engines 2 m over it
    back: { brake: { start: 380, end: 401 }, landing: { start: 477, end: 504, burn: [18, 18, 18, 18, 18, 18], least: 15 }, goal: { latitude: 32.7, longitude: -75.78, height: 21.9, within: 25 }, mass: 34e3, base: 10.5, flank: 175, ending: "landed" },
    events: [
      ["liftoff", 0, "k", "r", "https://planet4589.org/space/gcat/tsv/launch/launch.tsv", 0],
      ["max-q", 74, "k", "p", STARLINK],
      ["cutoff", 153, "k", "p", STARLINK],
      ["separation", 156, "k", "p", STARLINK],
      ["second-ignition", 164, "s", "p", STARLINK],
      ["fairing", 204, "s", "p", STARLINK],
      ["entry-burn", 380, "b", "c", "The planned end of the burn, less the 21 s the same burn took on other flights to a drone ship"],
      ["entry-burn-end", 401, "b", "p", STARLINK],
      ["landing-burn", 477, "b", "c", "The planned landing, less the 27 s that stopping with one engine takes"],
      ["landing", 504, "b", "p", STARLINK],
      ["in-orbit", 529, "s", "p", STARLINK],
    ],
    engines: { k: [[0, 9], [153, 0]], b: [[156, 0], [380, 3], [401, 0], [477, 1], [504, 0]], s: [[156, 0], [164, 1], [529, 0]] },
  },
  {
    id: "falcon-heavy-arabsat-6a",
    liftoffAt: "2019-04-11T22:35:00Z",
    guide: "falcon-heavy-2018.json",
    climb: {
      pad: { latitude: 28.60839, longitude: -80.60433, base: 6 }, booster: { length: 47.7, pivot: 16 }, ship: { length: 22.3, pivot: 8 },
      // the core meets the air at about 70 km, so far out that three engines can slow it down on the way that is left to its ship
      liftoff: 0, cutoff: 211, staging: 215, kept: 0, heading: 90, guided: 2, sides: { cutoff: 150, parted: 154 }, coastTo: { t: 420, km: 66, far: 820, within: 4 },
      // no source gives the first orbit it reached: a low one, nearly round, as it takes to coast to the equator
      shipCutoff: 528, cutoffHeight: 170, orbit: { apogee: 200, perigee: 170, inclination: 28.6, within: 15 },
    },
    inOrbit: 600,
    crafts: [
      { id: "side-left", name: "Side booster 1", nameJa: "横のブースター1", mount: [-SIDE_BY_SIDE, 0, 0], share: 1 / 3, pad: "lz-1" },
      { id: "side-right", name: "Side booster 2", nameJa: "横のブースター2", mount: [SIDE_BY_SIDE, 0, 0], share: 1 / 3, pad: "lz-2" },
      { id: "booster", name: "Centre core", nameJa: "中央のブースター", share: 1 / 3 },
      { id: "ship", name: "Upper stage", nameJa: "上段", from: "booster", parted: 215, share: 0 },
    ],
    // the drone ship held 990 km east of the Cape. Others give 967 and 970 km
    back: { brake: { start: 420, end: 448 }, landing: { start: 561, end: 588, burn: [18, 18, 18, 18, 18, 18], least: 15 }, goal: { latitude: 28.18, longitude: -70.52, height: 21.9, within: 2 }, mass: 34e3, base: 10.5, flank: 175, ending: "landed" },
    sides: {
      "side-left": { ...HOME, goal: { latitude: 28.48583, longitude: -80.54444, height: PAD_TOP } },
      "side-right": { ...HOME, goal: { latitude: 28.4878, longitude: -80.54668, height: PAD_TOP } },
    },
    events: [
      ["liftoff", 0, "k", "r", "https://en.wikipedia.org/wiki/Arabsat-6A"],
      ["max-q", 69, "k", "p", HEAVY],
      ["side-cutoff", 150, "k", "p", HEAVY],
      ["side-separation", 154, "k", "p", HEAVY],
      ...(["side-left", "side-right"] as const).flatMap((side): EventFact[] => [
        ["side-turn", 171, side, "p", HEAVY],
        ["side-turn-end", 225, side, "c", "Calculated: the burn that turns it round and brings it to the pad with three engines"],
        ["side-entry", 371, side, "p", HEAVY],
        ["side-entry-end", 389, side, "c", "Calculated, from the speed it can have in the air below"],
        ["side-burn", 444, side, "c", "The planned landing, less the 27 s that stopping with one engine takes"],
        ["side-landing", 471, side, "p", HEAVY],
      ]),
      ["core-cutoff", 211, "b", "p", HEAVY],
      ["core-separation", 215, "b", "p", HEAVY],
      ["upper-ignition", 222, "s", "p", HEAVY],
      ["fairing", 247, "s", "p", HEAVY],
      ["entry-burn", 420, "b", "p", HEAVY],
      ["entry-burn-end", 448, "b", "c", "Calculated, from the way it still has to go to the ship"],
      ["in-orbit", 528, "s", "p", HEAVY],
      ["landing-burn", 561, "b", "c", "The planned landing, less the 27 s that stopping with one engine takes"],
      ["landing", 588, "b", "p", HEAVY],
    ],
    engines: { k: [[0, 27], [150, 9]], b: [[154, 9], [211, 0], [420, 3], [448, 0], [561, 1], [588, 0]], s: [[215, 0], [222, 1], [528, 0]], "side-left": SIDE_ENGINES, "side-right": SIDE_ENGINES },
  },
];
