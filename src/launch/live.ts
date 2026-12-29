// The flight that is being flown, in the shape that the flight view draws: tracks of two moments each, written again at every step. Pure.
import { curvature, EARTH, metresToPlace, placeToMetres, RAD, SPIN } from "../flightpath/earth.ts";
import { craftAt } from "../flightpath/state.ts";
import type { FlightCraft, FlightEvent, FlightPath, Track } from "../flightpath/types.ts";
import { atmosphereAt, EARTH_ATMOSPHERE } from "../physics/atmosphere.ts";
import { quatFromAxisAngle } from "../physics/attitude.ts";
import { gravityAt } from "../physics/gravity.ts";
import { step as move } from "../physics/propagate.ts";
import { add, addScaled, cross, length, scale, sub, type Vec3 } from "../physics/vector.ts";
import { frameAt, turned, turnInto } from "../replay/place.ts";
import { begin, enginesOf, type Fly, type Launch, STEP, secondsOf, turnBack, waysAt } from "./fly.ts";

export type Open<T> = { -readonly [K in keyof T]: T[K] };
export type Turn = readonly [number, number, number, number];
/** Later than any flight ends. */
export const NEVER = 1e9;

/** A dropped stage, or what is left after the end: a body that only falls. */
export interface Falling {
  position: Vec3;
  velocity: Vec3;
}

/** One more step of a body that only falls: the pull and the drag, with so many square metres for each kilogram. */
export function fallOn({ position, velocity }: Falling, area: number, h = STEP): Falling {
  return move({ t: 0, position, velocity }, h, (_, p, v) => {
    const high = metresToPlace(p)[2];
    const wind = sub(v, cross([0, 0, SPIN], p));
    const air = high < 150_000 ? atmosphereAt(EARTH_ATMOSPHERE, Math.max(0, high)).density : 0;
    return addScaled(gravityAt(p, EARTH), wind, -0.5 * air * length(wind) * area);
  }, "rk4");
}

/** The first stage of a real flight at a time, in the frame that does not turn. */
export function fallingAt(path: FlightPath, t: number, craft = "booster"): Falling {
  const { latitude, longitude, height, speed, climb, heading } = craftAt(path, craft, t);
  const position = placeToMetres(latitude * RAD, longitude * RAD, height);
  const { east, up, south } = frameAt(latitude, longitude, 0);
  const flat = Math.sqrt(Math.max(0, speed ** 2 - climb ** 2));
  const [e, s] = [flat * Math.sin((heading ?? 0) * RAD), -flat * Math.cos((heading ?? 0) * RAD)];
  const over = [0, 1, 2].map((i) => east[i]! * e + up[i]! * climb + south[i]! * s) as unknown as Vec3;
  return { position: turnBack(position, t, 1), velocity: turnBack(add(over, cross([0, 0, SPIN], position)), t, 1) };
}

/** A launch that begins on the way up, at a time of the real flight after the stages have parted. Its second stage is full. */
export function launchFrom(launch: Launch, path: FlightPath, t: number): Launch {
  const { position, velocity } = fallingAt(path, t, "ship");
  const { rocket: { second }, pad } = launch;
  const { height, turn } = craftAt(path, "ship", t);
  const [x, up, z] = turned(turn, [0, 1, 0]);
  const across = cross(position, velocity);
  const from: Fly = { ...begin(launch), n: Math.round(t / STEP), position, velocity, tilt: Math.atan2(Math.hypot(x, z), up), stage: 2, left: [0, second.propellant.value!], held: false, emptied: path.parted, parted: path.parted, top: Math.max(height, pad.height) };
  return { ...launch, across: scale(across, 1 / length(across)), from };
}

export const product = (a: Turn, b: Turn): Turn => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];

export function blank(pivot: number, t: number): Open<Track> {
  const two = (): Float64Array => new Float64Array(2);
  return { t: Float64Array.of(t - STEP, t), latitude: two(), longitude: two(), height: two(), latitudeRate: two(), longitudeRate: two(), climb: two(), turn: new Float32Array(8), pivot, basis: [[-NEVER, "calculated"]], engines: [[-NEVER, 0]], ending: "orbit" };
}

export class Live {
  readonly path: Open<FlightPath>;
  /** What the view sees of the craft has changed: one has left another, or has lost its shells. */
  changed = false;
  protected launch: Launch;
  private stood: Turn;
  protected crafts: Open<FlightCraft>[];
  private booster: Falling | null = null;
  protected source: FlightPath;

  /** `real` is the flight that it is based on: its craft, its pad and its day. */
  constructor(launch: Launch, real: FlightPath, stood: Turn) {
    this.launch = launch;
    this.stood = stood;
    this.source = real;
    this.crafts = real.crafts.map((craft) => ({ ...craft, ending: "orbit" as const }));
    this.path = { ...real, crafts: this.crafts, within: null };
  }

  /** The real path again, for as long as the view takes its cameras' places from it. */
  real(): void {
    const { tracks, parted, end, crafts } = this.source;
    Object.assign(this.path, { tracks, parted, end, events: [] });
    for (const [i, craft] of this.crafts.entries()) craft.parted = crafts[i]!.parted;
  }

  /** Puts a flight at its start in place of the real one. Where the stages have parted by then, the first one falls from where the real one was. */
  start(fly: Fly): void {
    const { path, crafts, source } = this;
    const at = secondsOf(fly);
    const parted = fly.parted ?? NEVER;
    for (const craft of crafts) craft.parted = parted;
    path.parted = parted;
    path.end = NEVER;
    path.events = [];
    const pivots = Object.fromEntries(crafts.map(({ id }) => [id, source.tracks[id]!.pivot]));
    path.tracks = { stack: blank(source.tracks.stack.pivot, at), ...Object.fromEntries(crafts.map(({ id }) => [id, blank(pivots[id]!, at)])) };
    this.booster = fly.stage === 1 ? null : fallingAt(source, at);
    this.changed = true;
    for (const track of Object.values(path.tracks)) for (const i of [0, 1] as const) this.write(track!, i, track === path.tracks.booster && this.booster ? this.booster : fly, at + (i - 1) * STEP, this.turnOf(fly, at));
  }

  /** The turn that stands a model as the rocket is: leaned over from how it stood on the pad. */
  protected turnOf(fly: Fly, t: number): Turn {
    const place = this.frame(fly.position, t);
    const { up, along } = waysAt(this.launch, fly.position);
    const axis = turnInto(place, turnBack(cross(up, along), t));
    // the physics keeps the turn's own part first, the view last
    const [w, x, y, z] = quatFromAxisAngle(axis, fly.tilt);
    return product([x, y, z, w], this.stood);
  }

  /** All that moves, as it is now: calling what comes back puts it there again. */
  keep(): () => void {
    const { path, crafts, booster } = this;
    const { parted, events } = path;
    const tracks = structuredClone(path.tracks);
    const each = crafts.map((craft) => ({ parted: craft.parted, share: craft.share }));
    return () => {
      Object.assign(path, { parted, events, tracks: structuredClone(tracks) });
      for (const [i, craft] of crafts.entries()) Object.assign(craft, each[i]);
      this.booster = booster;
      this.changed = true;
    };
  }

  private frame(position: Vec3, t: number): ReturnType<typeof frameAt> {
    const [latitude, longitude] = metresToPlace(turnBack(position, t));
    return frameAt(latitude / RAD, longitude / RAD, 0);
  }

  protected write(track: Track, i: 0 | 1, { position, velocity }: Falling, t: number, turn: Turn): void {
    const [latitude, longitude, height] = metresToPlace(turnBack(position, t));
    const over = turnInto(frameAt(latitude / RAD, longitude / RAD, 0), turnBack(sub(velocity, cross([0, 0, SPIN], position)), t));
    const [meridian, prime] = curvature(latitude);
    track.t[i] = t;
    track.latitude[i] = latitude / RAD;
    track.longitude[i] = longitude / RAD;
    track.height[i] = height;
    track.latitudeRate[i] = -over[2] / (meridian + height) / RAD;
    track.longitudeRate[i] = over[0] / ((prime + height) * Math.cos(latitude)) / RAD;
    track.climb[i] = over[1];
    // the same turn has two signs: the one next to the last, or it would go the long way round
    const before = track.turn.subarray(i ? 0 : 4, i ? 4 : 8);
    const same = turn.reduce((sum, x, k) => sum + x * before[k]!, 0) < 0 ? -1 : 1;
    track.turn.set(turn.map((x) => x * same), 4 * i);
  }

  /** The step from `was` to `fly`. */
  follow(was: Fly, fly: Fly): void {
    const { path, crafts, launch } = this;
    const [from, to] = [secondsOf(was), secondsOf(fly)];
    const parts = fly.stage === 2 && was.stage === 1;
    if (parts) {
      for (const craft of crafts) craft.parted = from;
      path.parted = from;
      this.booster = { position: was.position, velocity: was.velocity };
      this.changed = true;
    }
    this.bares(was, fly);
    const track = (fly.stage === 1 ? path.tracks.stack : path.tracks.ship!) as Open<Track>;
    const start = parts ? { ...was, position: addScaled(was.position, this.noseOf(was), launch.mate) } : was;
    this.write(track, 0, start, from, this.turnOf(was, from));
    this.write(track, 1, fly, to, this.turnOf(fly, to));
    track.engines = [[-NEVER, fly.power > 0.02 && !fly.end ? enginesOf(launch, fly) : 0]];
    const { booster } = this;
    if (!booster) return;
    const dropped = path.tracks.booster as Open<Track>;
    this.booster = this.falls(dropped, booster, 18 / launch.rocket.first.empty.value!, from, to, parts ? this.turnOf(was, from) : (Array.from(dropped.turn.subarray(4)) as unknown as Turn));
  }

  /** The fairing leaves. */
  protected bares(was: Fly, fly: Fly): void {
    if (fly.bared === null || was.bared !== null) return;
    this.path.events = [{ id: "fairing", name: "", t: secondsOf(was), vehicle: "ship", basis: "calculated", source: "" } satisfies FlightEvent];
    this.changed = true;
  }

  /** One more step of what has been dropped. */
  protected falls(track: Track, body: Falling, area: number, from: number, to: number, turn: Turn): Falling {
    const next = metresToPlace(body.position)[2] > 0 ? fallOn(body, area) : body;
    this.write(track, 0, body, from, turn);
    this.write(track, 1, next, to, turn);
    return next;
  }

  private noseOf(fly: Fly): Vec3 {
    const { up, along } = waysAt(this.launch, fly.position);
    return addScaled(up.map((x) => x * Math.cos(fly.tilt)) as unknown as Vec3, along, Math.sin(fly.tilt));
  }
}
