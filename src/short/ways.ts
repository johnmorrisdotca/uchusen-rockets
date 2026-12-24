// Where a short mission begins. A flight whose path this package has begins on that path. One without begins as the Falcon 9 of 11 November 2019 did, moved to that flight's ship, day and hour: that is an estimate, and the page says so.
import type { ShipId } from "../data/decks.ts";
import { FLIGHT_PATHS, loadFlightPath } from "../flightpath/catalogue.ts";
import { curvature, RAD } from "../flightpath/earth.ts";
import { craftAt } from "../flightpath/state.ts";
import type { FlightPath, Track } from "../flightpath/types.ts";
import type { Given } from "../land/element.ts";
import { type Landing, landingOf } from "../land/landings.ts";
import { loadWay } from "../land/way.ts";
import type { Rocket } from "../replay/vehicles.ts";

/** A landing whose start is estimated. Degrees; metres and metres a second to the east and the south, on top of the real start that it is taken from. */
export interface Moved {
  id: string;
  variant: string;
  liftoff: string;
  pad: readonly [latitude: number, longitude: number];
  /** Where the ship lay. */
  at: readonly [latitude: number, longitude: number];
  ship: ShipId;
  aside: readonly [east: number, south: number];
  slides: readonly [east: number, south: number];
  /** Kilograms at the start. */
  start: number;
  /** What a source gives of the real landing. */
  real?: Landing["real"];
}

const REAL = "falcon-9-starlink-2019";
/** The drawings are big: they come only with a mission that is flown. */
const drawn = async (...which: Parameters<typeof import("../replay/vehicles.ts")["loadRocket"]>): Promise<Rocket> => (await import("../replay/vehicles.ts")).loadRocket(...which);

/** The same place, metres to the east and the south of it. */
const beside = (latitude: number, longitude: number, east: number, south: number): readonly [number, number] => {
  const [meridian, prime] = curvature(latitude * RAD);
  return [latitude - south / meridian / RAD, longitude + east / (prime * Math.cos(latitude * RAD)) / RAD];
};

/** A path of two moments, from a real one: how the craft stood and moved then, at two other places. */
function twoOf(path: FlightPath, craft: "stack" | "booster", times: readonly [number, number], places: readonly (readonly [number, number])[], slides: readonly [number, number]): Track {
  const states = times.map((t) => craftAt(path, craft, t));
  const over = states.map(({ speed, climb, heading, height }, i) => {
    const flat = i || craft === "stack" ? 0 : Math.sqrt(Math.max(0, speed ** 2 - climb ** 2));
    const [east, south] = i || craft === "stack" ? [0, 0] : [flat * Math.sin((heading ?? 0) * RAD) + slides[0], -flat * Math.cos((heading ?? 0) * RAD) + slides[1]];
    const [latitude] = places[i]!;
    const [meridian, prime] = curvature(latitude * RAD);
    return { north: -south / (meridian + height) / RAD, east: east / ((prime + height) * Math.cos(latitude * RAD)) / RAD };
  });
  return {
    t: Float64Array.from(times),
    latitude: Float64Array.from(places, ([latitude]) => latitude),
    longitude: Float64Array.from(places, ([, longitude]) => longitude),
    height: Float64Array.from(states, ({ height }) => height),
    latitudeRate: Float64Array.from(over, ({ north }) => north),
    longitudeRate: Float64Array.from(over, ({ east }) => east),
    climb: Float64Array.from(states, ({ climb }, i) => (i || craft === "stack" ? 0 : climb)),
    turn: Float32Array.from(states.flatMap(({ turn }) => [...turn])),
    pivot: path.tracks[craft]!.pivot,
    basis: [[0, "calculated"]],
    engines: craft === "stack" ? [[0, 9]] : path.tracks.booster!.engines,
    ending: craft === "stack" ? "parted" : "landed",
  };
}

export function movedWay(real: FlightPath, { id, liftoff, pad, at, aside, slides }: Moved, from: number): FlightPath {
  const down = real.tracks.booster!.t.at(-1)!;
  const [last, start] = [down, down - from].map((t) => craftAt(real, "booster", t));
  const [north, prime] = curvature(last!.latitude * RAD);
  const [east, south] = [(start!.longitude - last!.longitude) * RAD * prime * Math.cos(last!.latitude * RAD), (last!.latitude - start!.latitude) * RAD * north];
  const begins = beside(...at, east + aside[0], south + aside[1]);
  return {
    ...real,
    id,
    liftoff,
    end: down,
    crafts: real.crafts.filter((craft) => craft.id === "booster"),
    tracks: { stack: twoOf(real, "stack", [0, 1], [pad, pad], [0, 0]), booster: twoOf(real, "booster", [down - from, down], [begins, at], slides) },
    events: [],
    within: null,
  };
}

/** The landing of a moved flight: the same stage, engine and air as on the flight that it is taken from. */
export function movedLanding(moved: Moved): Given {
  const landing: Landing = { ...landingOf("falcon-9", moved.ship), id: moved.id, start: moved.start, real: moved.real ?? {}, burn: 0 };
  return { landing, load: async () => Promise.all([loadFlightPath(REAL).then((real) => movedWay(real, moved, landing.from)), drawn("falcon-9", moved.variant, moved.ship)]) };
}

const HEAVY = "falcon-heavy-arabsat-6a";
/** Half the width of a landing pad at Cape Canaveral, metres: 282 feet across (wikipedia-lz). */
export const PAD_RADIUS = 43;
/** The ground round a pad is flat and free for so many metres each way: this package's own choice. */
const FREE = 2_000;

/** A side booster of a Falcon Heavy, alone, down to its own pad on land. */
export function sideLanding(side: "side-left" | "side-right"): Given {
  const base = landingOf("falcon-9");
  const { stands } = base;
  if (stands.kind !== "deck") throw new Error("a stage with legs stands on a deck");
  const top = 0.4;
  const landing: Landing = {
    ...base,
    id: `falcon-heavy-${side}`,
    flight: null,
    from: 45,
    burn: 27,
    stands: { kind: "deck", legs: stands.legs, foot: stands.foot, round: stands.round, deck: top, clear: [[-FREE, FREE], [FREE, FREE]], hull: [-FREE, FREE, FREE], ends: [0, 0], pad: true },
  };
  return {
    landing,
    load: async () => {
      const entry = FLIGHT_PATHS.find(({ id }) => id === HEAVY)!;
      const [path, rocket] = await Promise.all([loadFlightPath(HEAVY), drawn(entry.rocket, entry.variant)]);
      const craft = path.crafts.find(({ id }) => id === side)!;
      const alone: Rocket = { ...rocket, booster: rocket.others![side]!, others: {} };
      return [{ ...path, crafts: [{ ...craft, id: "booster" }], tracks: { stack: path.tracks.stack, booster: path.tracks[side]! }, events: [], within: null }, alone];
    },
  };
}

/** A landing that this package has with its whole path, just as the page for landing by hand flies it. */
export const realLanding = (id: string): Given => {
  const landing = landingOf(id);
  return { landing, load: () => loadWay(landing) };
};
