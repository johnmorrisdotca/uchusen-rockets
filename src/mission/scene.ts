// The two stages as the flight view draws them: the first by hand, from its fall to the deck, and the second on its path, or in pieces once it is lost. Pure.
import { type Fly as Falling, noseOf, speedOf, timeOf, turnBack, type Way, windOf } from "../entry/fly.ts";
import { metresToPlace, RAD } from "../flightpath/earth.ts";
import type { CraftState, FlightPath, Track } from "../flightpath/types.ts";
import { shotOf, VIEWS } from "../land/camera.ts";
import { remainsOf, type Wreck } from "../land/crash.ts";
import { clearance, type Pair, restOf, turnOf, upTo } from "../land/places.ts";
import { type Breakup, fallingAt, lostAt } from "../launch/breakup.ts";
import type { Coast } from "../launch/coast.ts";
import type { Fly as Rising } from "../launch/fly.ts";
import { between, chase, moved, type Reader, type Shot, sideAt, sidesOf } from "../replay/cameras.ts";
import { add, ease, frameAt, mix, outOf, turned, turnInto } from "../replay/place.ts";
import type { Rocket } from "../replay/vehicles.ts";
import type { ByHand } from "../replay/view.ts";
import type { Home } from "./home.ts";

/** What has become of a stage since its end, seconds. */
export interface Gone {
  since: number;
  wreck: Wreck | null;
  broken: Breakup | null;
  /** The second stage, out of propellant or stopped too soon: how it falls before the air breaks it, where it is on that way, and when it broke. */
  coast: Coast | null;
  low: Rising | null;
  fell: number;
}
export const nothingGone = (): Gone => ({ since: 0, wreck: null, broken: null, coast: null, low: null, fell: 0 });

export interface FirstStage {
  path: FlightPath;
  rocket: Rocket;
  way: Way;
  home: Home;
  gone: Gone;
  /** The bearing that it comes in on, degrees. */
  bearing: number;
  /** How long the whole rocket was, metres. */
  joined: number;
  reader: Reader;
  /** The picture that it is drawn in: how wide for its height, and what the numbers cover at its upper and its lower end, for a gap in metres under the stage. */
  aspect: number;
  covered(gap: number): readonly [number, number];
}

/** Where it is in the picture's own axes, and how its nose points there. */
function placed(way: Way, fly: Falling) {
  const t = timeOf(way, fly);
  const [latitude, longitude, high] = metresToPlace(turnBack(fly.position, t));
  const here = frameAt(latitude / RAD, longitude / RAD, high);
  return { here, at: { t, latitude: latitude / RAD, longitude: longitude / RAD, height: high }, wind: turnInto(here, turnBack(windOf(fly.position, fly.velocity), t)), nose: turnInto(here, turnBack(noseOf(fly), t)) };
}

/** What is left of a stage that broke up falls, and the camera goes with it. */
function flownOn(state: CraftState, broken: Breakup, since: number): number {
  const { latitude, longitude, height, speed, tall } = fallingAt(broken, since);
  Object.assign(state, { latitude, longitude, height, speed, base: height, engines: 0 });
  return tall;
}

/** The first stage where it is now, for the view: how it moves is written into the state. */
export function firstStage({ path, rocket, way, home: { fall, land, end }, gone: { since, wreck, broken }, bearing, joined, reader, aspect, covered }: FirstStage, state: CraftState): ByHand {
  const { field, parted } = way;
  const time = timeOf(way, fall) + (land?.n ?? 0) / 60 + since;
  const { landing, home, pivot, stood } = field;
  const { height: tall } = rocket[landing.craft];
  const side = sideAt(sidesOf(path, landing.craft), time);
  const { here, at, wind: [u, climb, v], nose } = placed(way, fall);
  Object.assign(state, at, { base: at.height - pivot * nose[1], speed: speedOf(fall), climb, heading: (Math.atan2(u, -v) / RAD + 360) % 360, turn: upTo(nose, stood), engines: fall.power > 0 && !end ? way.stage.engines.value! : 0, phase: "flying" });
  // the camera comes nearer over a few seconds, now that the stage is shorter than the rocket was
  const long = mix(tall, joined, ease(parted + 7, parted + 0.4, at.t));
  const far = chase({ state, length: long, middle: long / 2 - pivot }, side, 0, aspect);
  const pose = { finsOut: ease(parted, parted + 12, time), fins: 0, legs: 0 };
  const none = { arms: 0, dust: null, legs: null, lost: null };
  if (!land) {
    if (!broken) return { state, pose: { ...pose, fins: [1, -1, 1, -1].map((one, i) => one * 90 * fall.lean[i % 2]!) }, shot: moved(far, reader, here), ...none };
    flownOn(state, broken, since);
    const back = 1 + ease(0, 1.2, since) * mix(1.5, 0.7, ease(3, 6, since));
    return { state, pose, shot: moved({ ...far, eye: add(far.look, add(far.eye, far.look, -1), back) }, reader, here), ...none, lost: lostAt(broken, since) };
  }
  const left = wreck && remainsOf(wreck, field, since);
  const settled = end === "landed" ? ease(0, 0.7, since) : 0;
  const lean = land.lean.map((one) => mix(one, 0, settled)) as unknown as Pair;
  const position = left ? left.at : ([land.position[0], mix(land.position[1], restOf(field, land.position), settled), land.position[2]] as const);
  const turn = left ? left.turn : turnOf(field, { lean, lie: 0 });
  const stands = turned(turn, [0, 1, 0]);
  const [latitude, longitude, high] = metresToPlace(outOf(home, position));
  const [east, rise, south] = end ? [0, 0, 0] : land.velocity;
  Object.assign(state, { t: time, latitude: latitude / RAD, longitude: longitude / RAD, height: high, base: high - pivot * stands[1], speed: Math.hypot(east, rise, south), climb: rise, heading: null, turn, engines: land.power > 0 && !end ? 1 : 0 });
  const there = frameAt(latitude / RAD, longitude / RAD, high);
  const gap = Math.max(0, clearance(field, { ...land, position, lean }));
  const near: Shot = shotOf({ at: position, nose: stands, gap, view: VIEWS.deck, length: tall, pivot, side: bearing + 180, aspect, covered: covered(gap), aside: 0 });
  const s = ease(0, 240, land.n);
  return { state, pose: { ...pose, legs: ease(190, 70, gap), fins: [1, -1, 1, -1].map((one, i) => one * 60 * land.swing[i % 2]!) }, shot: moved(s < 1 ? between(near, far, 1 - s) : near, reader, there), ...none, legs: wreck?.legs.length ? wreck.legs.map(({ out }) => out) : null, lost: left && left.lost };
}

/** Puts a stage that is flown by hand on its path, so that the other one's picture has it where it is. */
export function onPath(track: Track, { latitude, longitude, height, turn, engines }: CraftState, t: number): void {
  track.t.set([t - 1, t]);
  track.latitude.fill(latitude);
  track.longitude.fill(longitude);
  track.height.fill(height);
  for (const rate of [track.latitudeRate, track.longitudeRate, track.climb]) rate.fill(0);
  track.turn.set([...turn, ...turn]);
  (track as { engines: Track["engines"] }).engines = [[-1e9, engines]];
}


/** The second stage while it falls whole. */
export const whole = (state: CraftState, tall: number): ByHand => ({ state, pose: { fins: 0, finsOut: 0, legs: 0 }, shot: null, tall: 2.5 * tall, arms: 0, dust: null, legs: null, lost: null });

/** What is left of the rocket or of the second stage, from where it broke up. */
export function inPieces(state: CraftState, broken: Breakup, since: number): ByHand {
  const tall = flownOn(state, broken, since);
  return { state, pose: { fins: 0, finsOut: 0, legs: 0 }, shot: null, tall, arms: 0, dust: null, legs: null, lost: lostAt(broken, since) };
}
