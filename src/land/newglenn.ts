// The way down of New Glenn's first stage on 13 November 2025, for the landing that is flown by hand. No flight path of it has been worked out: only its times are published, and where it starts here is this package's own. Pure.
import { curvature, RAD } from "../flightpath/earth.ts";
import type { FlightPath, Track } from "../flightpath/types.ts";

/** NASA's times (nasa-escapade-timeline), seconds after liftoff: the stages part, the landing burn begins, and it is down. */
export const [PARTS, BURNS, DOWN] = [189, 507, 549] as const;
/** Launch Complex 36. */
const PAD = [28.4716, -80.5382] as const;
/** The ship was about 604 km off the coast (wikipedia-new-glenn). No source read says which way: it is put straight east. */
const SHIP = [28.4716, -74.36] as const;
/** How far up the stage the tracked point is, as far as on a Falcon 9 for its length, and how high over the sea that is when it stands on the deck. */
const PIVOT = 19.3;
const RESTS = PIVOT + 0.9 + 4.6;

/** Where the stage is `before` seconds before it is down: metres short of the ship and over the sea, and metres a second towards the ship and down. Judged: as fast as the air lets it fall at that height, and so high that the computer's landing burn takes NASA's time. */
const START = { before: 50, short: 700, height: 4_250, along: 18, down: 202 } as const;

const blank = { ending: "landed", pivot: PIVOT, basis: [[0, "calculated"]] } as const;
const zeros = (): Float64Array => new Float64Array(2);

export function newGlennWay(): FlightPath {
  const [latitude, longitude] = SHIP;
  const east = 1 / ((curvature(latitude * RAD)[1] + START.height) * Math.cos(latitude * RAD) * RAD);
  // engines first, along its way
  const lean = Math.atan2(START.along, START.down) / 2;
  const booster: Track = {
    ...blank,
    t: Float64Array.of(DOWN - START.before, DOWN),
    latitude: Float64Array.of(latitude, latitude),
    longitude: Float64Array.of(longitude - START.short * east, longitude),
    height: Float64Array.of(START.height, RESTS),
    latitudeRate: zeros(),
    longitudeRate: Float64Array.of(START.along * east, 0),
    climb: Float64Array.of(-START.down, 0),
    turn: Float32Array.of(0, 0, Math.sin(lean), Math.cos(lean), 0, 0, 0, 1),
    engines: [[PARTS, 0], [BURNS, 1], [DOWN, 0]],
  };
  // it is never shown before it falls: the whole rocket only marks the place that it left
  const stack: Track = { ...blank, ending: "parted", t: Float64Array.of(0, PARTS), latitude: Float64Array.of(PAD[0], PAD[0]), longitude: Float64Array.of(PAD[1], PAD[1]), height: Float64Array.of(PIVOT + 6, PIVOT + 6), latitudeRate: zeros(), longitudeRate: zeros(), climb: zeros(), turn: Float32Array.of(0, 0, 0, 1, 0, 0, 0, 1), engines: [[0, 7]] };
  return {
    id: "new-glenn-2",
    liftoff: "2025-11-13T20:55:00Z",
    parted: PARTS,
    end: DOWN,
    shipOnStack: 0,
    crafts: [{ id: "booster", name: "First stage", nameJa: "第1段", from: "stack", parted: PARTS, ending: "landed", mount: [0, 0, 0], share: 1 }],
    tracks: { stack, booster },
    events: [],
    within: null,
  };
}
