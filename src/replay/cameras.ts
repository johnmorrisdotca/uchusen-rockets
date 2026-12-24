// Where each camera stands and looks, worked out from the flight path alone: the same moment always gives the same picture, so nothing drifts and nothing shakes. Everything comes back in the frame of the followed craft (metres; x east, y up, z south), whose origin is the craft's tracked point. Pure.
import { craftAt, craftOf, emptyState } from "../flightpath/state.ts";
import type { CraftState, FlightPath, Vehicle } from "../flightpath/types.ts";
import type { Vec3 } from "../physics/vector.ts";
import type { Timeline } from "./clock.ts";
import { seenAt } from "./clock.ts";
import type { OnHull } from "./hull.ts";
import { add, dot, ease, type Frame, frameAt, heightOf, into, mix, outOf, RAD, sizeOf, sunAt, turned, turnInto, unit } from "./place.ts";

/** The cameras a reader can choose from. */
export const CAMERAS = ["chase", "ground", "tower", "board", "map"] as const;
/**
 * A camera of the flight view: behind the craft, on the ground, on the launch tower (or the drone ship), on the hull, or over the Earth.
 *
 * @example
 * ```ts no-run
 * import type { CameraName } from "@johnmorrisdotca/uchusen-rockets/replay";
 *
 * const camera: CameraName = "tower";
 * document.querySelector("uchusen-replay")?.setAttribute("camera", camera);
 * ```
 */
export type CameraName = (typeof CAMERAS)[number];

/** Where a camera stands, what it looks at, which way is up, and how much it takes in from top to bottom, degrees. */
export interface Shot {
  eye: Vec3;
  look: Vec3;
  up: Vec3;
  fov: number;
}

/**
 * How a reader has moved a camera, on top of what the camera does by itself. `yaw` and `tilt` move it round what it looks at, sideways and up, in degrees. `pan` and `nod` turn it where it is, to the right and up, and `roll` turns the picture round its middle, clockwise. `zoom` makes everything in the picture larger, where 1 is no zoom, and does not move the camera.
 *
 * @example
 * ```ts no-run
 * import type { Reader, UchusenReplay } from "@johnmorrisdotca/uchusen-rockets/replay";
 *
 * const reader: Partial<Reader> = { yaw: 40, zoom: 2 };
 * (document.querySelector("uchusen-replay") as UchusenReplay).look(reader);
 * ```
 */
export interface Reader {
  yaw: number;
  tilt: number;
  zoom: number;
  pan: number;
  nod: number;
  roll: number;
}

/** A camera that nobody has moved. */
export const UNMOVED: Readonly<Reader> = { yaw: 0, tilt: 0, zoom: 1, pan: 0, nod: 0, roll: 0 };

export const FOV = 34;
const EARTH_R = 6_371_000;

/** The craft as a camera needs it: how long it is, and how far its middle is from its tracked point, along the nose. */
export interface Subject {
  state: CraftState;
  length: number;
  middle: number;
}

/** The side each stretch of a path is watched from: a compass direction square to the way it flies, always the same side of the plane it flies in, so that a booster that turns back is not circled. */
export interface Sides {
  t: number[];
  side: number[];
}

/** The way a craft must be moving over the ground, metres a second, before it says which way it flies. */
const SURE = 250;
/** Where the camera stands from a craft that has come home, a compass direction: both launch coasts run about north and south. */
const ALONG = 179;
/** The same for one that comes down on a landing pad: the pad beside it is behind it in the picture. */
const PADS = 147;
/** How far the camera moves round behind a rocket with boosters at its sides, degrees: from square to the way it flies they stand in one line. */
const BESIDE = 40;

export function sidesOf(path: FlightPath, follow: Vehicle): Sides {
  const state = emptyState();
  const t: number[] = [];
  const side: number[] = [];
  // until they are clear of the rest
  const beside = Math.max(0, ...path.crafts.map(({ mount, parted }) => (mount[0] ? parted! + 15 : 0)));
  const tracks = follow === "stack" ? [path.tracks.stack] : [path.tracks.stack, path.tracks[follow] ?? path.tracks.stack];
  for (const track of new Set(tracks))
    for (const at of track.t) {
      craftAt(path, follow, at, state);
      if (state.heading === null || Math.sqrt(Math.max(0, state.speed ** 2 - state.climb ** 2)) < SURE) continue;
      const wanted = state.heading + 90 + (at < beside ? BESIDE : 0);
      const before = side[side.length - 1] ?? wanted;
      t.push(at);
      side.push(wanted + 180 * Math.round((before - wanted) / 180));
    }
  if (!t.length) return { t: [0], side: [180] };
  // back at the launch site it is watched looking north along the coast, land on one side and sea on the other, with the Sun behind the camera: it turns there while the craft falls
  const tracked = path.tracks[follow] ?? path.tracks.stack;
  const end = tracked.t[tracked.t.length - 1]!;
  const from = craftAt(path, follow, 0);
  const [north, east] = [from.latitude, from.longitude];
  const to = craftAt(path, follow, end, state);
  const last = side[side.length - 1]!;
  const [home, least] = craftOf(path, follow)?.pad ? [PADS, 5] : [ALONG, 25];
  const along = home + 360 * Math.round((last - home) / 360);
  if (Math.hypot(north - to.latitude, east - to.longitude) < 0.5 && Math.abs(last - along) > least) {
    while (t.length > 1 && t[t.length - 1]! > end - 230) [t.length, side.length] = [t.length - 1, side.length - 1];
    t.push(end - 90);
    side.push(along);
  }
  // evened out over its neighbours, so that a sharp turn is followed gently
  const even = side.map((_, i) => {
    let [sum, count] = [0, 0];
    for (let k = i; k >= 0 && t[i]! - t[k]! < 25; k--) [sum, count] = [sum + side[k]!, count + 1];
    for (let k = i + 1; k < t.length && t[k]! - t[i]! < 25; k++) [sum, count] = [sum + side[k]!, count + 1];
    return sum / count;
  });
  return { t, side: even };
}

export function sideAt({ t, side }: Sides, at: number): number {
  if (at <= t[0]!) return side[0]!;
  let [low, high] = [0, t.length - 1];
  if (at >= t[high]!) return side[high]!;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (t[middle]! <= at) low = middle;
    else high = middle;
  }
  const s = (at - t[low]!) / (t[high]! - t[low]!);
  return mix(side[low]!, side[high]!, s * s * (3 - 2 * s));
}

/** How far a drone ship is turned, radians: broadside, a little turned, to a camera on this side of the craft that lands on it. */
export const broadside = (side: number): number => (25 - side) * RAD;

/** A direction from a compass bearing and a height above the horizon, degrees. */
export const towards = (bearing: number, above: number): Vec3 => [Math.sin(bearing * RAD) * Math.cos(above * RAD), Math.sin(above * RAD), -Math.cos(bearing * RAD) * Math.cos(above * RAD)];

const UP: Vec3 = [0, 1, 0];

/** How far off something so tall and so wide fits the picture. */
export const fit = (tall: number, wide: number, aspect: number, fov = FOV): number => {
  const half = Math.tan((fov / 2) * RAD);
  return Math.max(tall / 2 / half, wide / 2 / (half * aspect));
};

const direction = (from: Vec3, to: Vec3, s: number): Vec3 => {
  const angle = Math.acos(Math.min(1, Math.max(-1, dot(from, to))));
  if (angle < 1e-4) return to;
  if (angle > 3.1) return unit([mix(from[0], to[0], s) + 0.01, mix(from[1], to[1], s) + 0.02, mix(from[2], to[2], s)]);
  const [a, b] = [Math.sin((1 - s) * angle) / Math.sin(angle), Math.sin(s * angle) / Math.sin(angle)];
  return [from[0] * a + to[0] * b, from[1] * a + to[1] * b, from[2] * a + to[2] * b];
};

/** Behind the craft and to its side. Close to the pad it stands back, so that the tower is in the picture. */
export function chase({ state, length, middle }: Subject, side: number, tower: number, aspect: number): Shot {
  const nose = turned(state.turn, UP);
  // the craft and some of its flame, and near the tower the tower too
  const near = tower * ease(1_600, 250, state.base);
  const tall = Math.max(length * 1.75, near);
  const flat = Math.sqrt(Math.max(0, state.speed ** 2 - state.climb ** 2));
  const back = state.heading === null ? 0 : 24 * ease(60, 700, flat) * Math.sign(Math.cos((state.heading + 90 - side) * RAD));
  // high enough over the craft for the ground to fill the lower half of the picture, with the horizon near its top
  const dip = Math.acos(EARTH_R / (EARTH_R + Math.max(0, state.height))) / RAD;
  const above = mix(1.5, mix(12.5 + 0.8 * dip, 13, ease(70_000, 130_000, state.height)), ease(600, 5_000, state.height));
  const away = fit(tall, Math.max(length * 1.25, near * 0.8), aspect);
  const low = Math.min(1, near / Math.max(tall, 1));
  const middleOf: Vec3 = [nose[0] * (middle - length * 0.12), nose[1] * (middle - length * 0.12), nose[2] * (middle - length * 0.12)];
  const look: Vec3 = [middleOf[0], mix(middleOf[1], Math.max(-state.height + tower * 0.47, middleOf[1] - tower * 0.12), low * 0.8), middleOf[2]];
  const [x, y, z] = add(look, towards(side + back, above), away);
  return { eye: [x, Math.max(y, 4 - state.height), z], look, up: UP, fov: FOV };
}

/** A place on the ground a craft is watched from, and until when. */
export interface Spot {
  until: number;
  frame: Frame;
}

const elevation = (spot: Frame, at: Vec3): number => {
  const p = into(spot, at);
  return Math.atan2(p[1], Math.hypot(p[0], p[2])) / RAD;
};

/** Where to watch a flight from the ground: from near the pad while the craft is well above the horizon there, then from places under its way, and at last from near where it comes down. */
export function spotsOf(path: FlightPath, follow: Vehicle, sides: Sides, end: number): Spot[] {
  const state = emptyState();
  const place = (t: number, off: number, further = 0): Frame => {
    craftAt(path, follow, t, state);
    const here = frameAt(state.latitude, state.longitude, 0);
    const side = towards(sideAt(sides, t) + further, 0);
    const spot = outOf(here, [side[0] * off, 0, side[2] * off]);
    const across = Math.hypot(spot[0], spot[1]);
    return frameAt(Math.atan2(spot[2] * 1.0067394967, across) / RAD, Math.atan2(spot[1], spot[0]) / RAD, 2.5);
  };
  const at = (t: number): Vec3 => {
    craftAt(path, follow, t, state);
    return frameAt(state.latitude, state.longitude, state.height).at;
  };
  const first = place(0, 1_900, 28);
  const last = place(end, 1_900, 28);
  let leave = 0;
  while (leave < end && elevation(first, at(leave)) > (leave < 30 ? -90 : 11)) leave += 2;
  if (leave >= end) return [{ until: Number.POSITIVE_INFINITY, frame: first }];
  let come = end;
  while (come > leave && elevation(last, at(come)) > (end - come < 30 ? -90 : 11)) come -= 2;
  const out: Spot[] = [{ until: leave, frame: first }];
  let t = leave;
  while (t < come) {
    craftAt(path, follow, t, state);
    const long = Math.min(600, Math.max(20, (7 * state.height) / Math.max(300, state.speed)));
    const until = come - t < long * 1.4 ? come : t + long;
    out.push({ until, frame: place((t + until) / 2, state.height * 0.55) });
    t = until;
  }
  out.push({ until: Number.POSITIVE_INFINITY, frame: last });
  return out;
}

/** From a fixed place, turning after the craft and drawing it closer the further it goes. */
function watch(spot: Frame, here: Frame, { state, length, middle }: Subject, widest: number, part: number): Shot {
  const eye = into(here, spot.at);
  const nose = turned(state.turn, UP);
  const look: Vec3 = [nose[0] * middle, nose[1] * middle, nose[2] * middle];
  const away = sizeOf(add(look, eye, -1));
  const wanted = (2 * Math.atan((length * part) / 2 / away)) / RAD;
  return { eye, look, up: turnInto(here, spot.up), fov: Math.min(widest, Math.max(0.7, wanted)) };
}

/** From the ground. `near` is how much of the ground stays in the picture, 0 to 1: just after liftoff and just before the end the horizon is kept, so that size and speed can be felt. */
export function ground(spots: readonly Spot[], here: Frame, subject: Subject, near = 0): Shot {
  const spot = spots.find((one) => subject.state.t < one.until) ?? spots[spots.length - 1]!;
  const shot = watch(spot.frame, here, subject, 40, 3.2);
  if (near <= 0) return shot;
  const ahead = into(spot.frame, outOf(here, shot.look));
  const flat = Math.hypot(ahead[0], ahead[2]);
  const up = Math.atan2(ahead[1], flat) / RAD;
  // from just under the horizon to a craft's length over its nose, or more where it is small: never at the very edge
  const [bottom, top] = [-1.2, up + Math.max((Math.atan(subject.length / sizeOf(ahead)) / RAD) * 1.1, up * 0.15)];
  near *= ease(55, 35, up);
  const middle = mix(up, (bottom + top) / 2, near);
  const look = into(here, outOf(spot.frame, [ahead[0], flat * Math.tan(middle * RAD), ahead[2]]));
  return { ...shot, look, fov: mix(shot.fov, Math.max(shot.fov, top - bottom), near) };
}

/** A camera close to burning engines trembles a little: up to about a tenth of a degree, the same at the same moment. */
export function tremble(shot: Shot, t: number, force: number): Shot {
  if (force <= 0.01) return shot;
  const off = sizeOf(add(shot.look, shot.eye, -1)) * 0.0021 * force;
  const wave = (k: number) => Math.sin(t * 37 + k) * 0.5 + Math.sin(t * 61.7 + k * 2.3) * 0.3 + Math.sin(t * 97.3 + k * 4.1) * 0.2;
  return { ...shot, look: [shot.look[0] + wave(1) * off, shot.look[1] + wave(2.7) * off, shot.look[2] + wave(5.2) * off] };
}

/** From the tower, above the arms, looking out at the craft: close by at the part that passes, or at `whole` of it. When it is out of sight from there, from the ground under it. */
export function fromTower(tower: Frame, spots: readonly Spot[], here: Frame, subject: Subject, whole = false): Shot {
  const away = sizeOf(into(tower, here.at));
  if (elevation(tower, here.at) < 1 && away > 20_000) return ground(spots, here, subject);
  // close by, the part of the craft that is passing the camera; far off, all of it. From right below only its width is to be seen
  const { length, middle } = subject;
  const nose = turned(subject.state.turn, UP);
  const eye = into(here, tower.at);
  const all = whole ? 1 : ease(150, 700, away);
  const along = Math.max(middle - length / 2, Math.min(middle + length / 2, dot(eye, nose) - 8));
  const seen = Math.sqrt(Math.max(0, 1 - dot(unit(eye), nose) ** 2));
  return watch(tower, here, { ...subject, middle: mix(along, middle, all), length: mix(length, Math.max(16, length * seen), ease(150, 700, away)) }, 78, 1.9);
}

/** On the hull, where one of its cameras is. `pivot` is how far the tracked point is over the craft's height 0. */
export function onBoard({ turn }: Pick<CraftState, "turn">, pivot: number, { camera, from, to, up }: OnHull): Shot {
  const place = (p: Vec3): Vec3 => turned(turn, [p[0], p[1] - pivot, p[2]]);
  return { eye: place(from), look: place(to), up: turned(turn, up), fov: camera.fov };
}

/** A direction turned to the right about the way up, and lifted, degrees. It stops short of straight up and straight down. */
function swung(way: Vec3, up: Vec3, right: number, lift: number): Vec3 {
  const sine = Math.max(-1, Math.min(1, dot(way, up)));
  const flat = unit(add(way, up, -sine));
  const side: Vec3 = [flat[1] * up[2] - flat[2] * up[1], flat[2] * up[0] - flat[0] * up[2], flat[0] * up[1] - flat[1] * up[0]];
  const level = Math.asin(sine) / RAD;
  const [a, b] = [Math.max(Math.min(level, -88), Math.min(Math.max(level, 88), level + lift)) * RAD, right * RAD];
  return add(add([0, 0, 0], add(add([0, 0, 0], flat, Math.cos(b)), side, Math.sin(b)), Math.cos(a)), up, Math.sin(a));
}

/** A shot as the reader has moved it: first round what it looks at, never under the ground, then turned where it stands, and last rolled and zoomed. */
export function moved(shot: Shot, { yaw, tilt, zoom, pan, nod, roll }: Reader, here: Frame): Shot {
  let { eye, look, up, fov } = shot;
  if (yaw || tilt) {
    const off = add(eye, look, -1);
    const lowest = Math.min(4, heightOf(outOf(here, eye)));
    const at = outOf(here, add(look, swung(unit(off), up, yaw, tilt), sizeOf(off)));
    eye = into(here, add(at, unit(at), Math.max(0, lowest - heightOf(at))));
  }
  if (pan || nod) {
    const off = add(look, eye, -1);
    look = add(eye, swung(unit(off), up, pan, nod), sizeOf(off));
  }
  if (roll) {
    const ahead = unit(add(look, eye, -1));
    const level = unit(add(up, ahead, -dot(up, ahead)));
    const side: Vec3 = [ahead[1] * level[2] - ahead[2] * level[1], ahead[2] * level[0] - ahead[0] * level[2], ahead[0] * level[1] - ahead[1] * level[0]];
    up = add(add([0, 0, 0], level, Math.cos(roll * RAD)), side, -Math.sin(roll * RAD));
  }
  if (zoom !== 1) fov = Math.min(100, (2 * Math.atan(Math.tan((fov / 2) * RAD) / zoom)) / RAD);
  return { eye, look, up, fov };
}

/** How far a craft's path reaches from the pad, metres over the ground, and the direction of its middle from the Earth's. */
function reachOf(path: FlightPath, follow: Vehicle): { far: number; middle: Vec3 } {
  const { stack } = path.tracks;
  const { latitude, longitude } = path.tracks[follow] ?? stack;
  const pad = unit(frameAt(stack.latitude[0]!, stack.longitude[0]!, 0).at);
  let [least, last] = [1, pad];
  for (let i = 0; i < latitude.length; i++) {
    const at = unit(frameAt(latitude[i]!, longitude[i]!, 0).at);
    const near = at[0] * pad[0] + at[1] * pad[1] + at[2] * pad[2];
    if (near < least) [least, last] = [near, at];
  }
  return { far: Math.acos(Math.max(-1, least)) * EARTH_R, middle: unit(add(pad, last)) };
}

/** A path that reaches less far than this is seen from close by, not on the whole Earth. */
const SHORT = 2_000_000;

/** The Earth with the track over it, and only the part under the path where that is short. While the clock runs through a coast the camera stands still among the stars and the craft goes around; otherwise it stays over the craft. */
export function map(path: FlightPath, follow: Vehicle, line: Timeline, here: Frame, t: number, aspect: number): Shot {
  const liftoff = Date.parse(path.liftoff);
  const state = emptyState();
  // a direction among the stars: the Earth's own, turned by how far it has turned
  const { sun, turn } = sunAt(liftoff + t * 1000);
  const still = (at: number): Vec3 => {
    craftAt(path, follow, at, state);
    const p = unit(frameAt(state.latitude, state.longitude, 0).at);
    const spin = sunAt(liftoff + at * 1000).turn - turn;
    return [Math.cos(spin) * p[0] - Math.sin(spin) * p[1], Math.sin(spin) * p[0] + Math.cos(spin) * p[1], p[2]];
  };
  const { far, middle } = reachOf(path, follow);
  if (far < SHORT) {
    const ground = frameAt(Math.asin(middle[2]) / RAD, Math.atan2(middle[1], middle[0]) / RAD, 0);
    const high = Math.min(far * 0.3, 60_000);
    // from the south and leaning north, so that the way up can be seen as well as the way along
    const away = Math.max(900_000, far * 2.9) / Math.min(1, aspect);
    const eye: Vec3 = [0, Math.sin(52 * RAD) * away, Math.cos(52 * RAD) * away];
    return { eye: into(here, outOf(ground, eye)), look: into(here, outOf(ground, [0, high, 0])), up: turnInto(here, ground.up), fov: FOV };
  }
  const one = line.stretches.find((stretch) => stretch.coast && t > stretch.from && t < stretch.to);
  let over: Vec3;
  if (one) {
    const x = (seenAt(line, t) - one.seen) / one.watch;
    over = direction(still(one.from), still(one.to), ease(0, 1, x));
    // a coast is watched from the day side
    over = add(over, sun, 1.1 * ease(0, 0.25, x) * ease(1, 0.75, x));
  } else over = unit(here.at);
  over = unit(add(over, sun, 0.45));
  const [lat, lon] = [Math.asin(over[2]) / RAD, Math.atan2(over[1], over[0]) / RAD];
  const [a, o] = [(lat * 0.75 + 12) * RAD, (lon - 14) * RAD];
  const from: Vec3 = [Math.cos(a) * Math.cos(o), Math.cos(a) * Math.sin(o), Math.sin(a)];
  const half = Math.atan(Math.tan((FOV / 2) * RAD) * Math.min(1, aspect));
  const away = EARTH_R / Math.sin(half * 0.9);
  const eye = into(here, [from[0] * away, from[1] * away, from[2] * away]);
  return { eye, look: into(here, [0, 0, 0]), up: turnInto(here, [0, 0, 1]), fov: FOV };
}

/** Somewhere between a near camera and the map, 0 to 1: the camera draws back from the craft and only then turns to the Earth's middle. */
export function between(near: Shot, far: Shot, s: number): Shot {
  if (s <= 0) return near;
  if (s >= 1) return far;
  const [a, b] = [sizeOf(near.eye), sizeOf(far.eye)];
  const away = Math.exp(mix(Math.log(a), Math.log(b), s));
  const out = direction(unit(near.eye), unit(far.eye), ease(0, 1, s));
  const eye: Vec3 = [out[0] * away, out[1] * away, out[2] * away];
  const toCraft = unit(add(near.look, eye, -1));
  const toMiddle = unit(add(far.look, eye, -1));
  const ahead = direction(toCraft, toMiddle, ease(0.72, 1, s));
  return { eye, look: add(eye, ahead, away), up: unit(direction(near.up, far.up, ease(0.3, 1, s))), fov: mix(near.fov, far.fov, s) };
}

/** How far the chase camera has drawn back to the map: it follows closely until the clock runs so fast that the ground would blur. */
export const drawnBack = (rate: number): number => ease(Math.log(40), Math.log(500), Math.log(Math.max(1, rate)));
