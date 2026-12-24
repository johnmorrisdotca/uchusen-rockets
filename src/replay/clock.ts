// The flight view's clock. A coast in orbit is hours long with nothing burning, so the clock runs through it fast on its own, easing in and out, and says so; the rest runs as it was flown. Pure: no DOM, no timers.
import { craftOf } from "../flightpath/state.ts";
import type { FlightPath, Track, Vehicle } from "../flightpath/types.ts";

/** Seconds before liftoff that the view opens at. */
export const LEAD_IN = 8;
/** Seconds the view stays with a craft after its path ends. */
export const RUN_OUT = 8;
/** Below this height a craft is in the air, and nothing is hurried. */
const AIR_TOP = 100_000;
/** A shorter coast is played as flown. */
const LEAST_COAST = 90;

/** A stretch of the flight and how long it takes to watch, in seconds. A `coast` is played fast. */
export interface Stretch {
  from: number;
  to: number;
  seen: number;
  watch: number;
  coast: boolean;
}

/** The flight of one craft laid out for watching, with what the others do in the meantime. */
export interface Timeline {
  from: number;
  to: number;
  stretches: readonly Stretch[];
  /** Seconds it takes to watch all of it at the plain speed. */
  watch: number;
}

/** How long a coast of so many seconds is watched for. */
export const coastWatch = (seconds: number): number => 8 + 3 * Math.log(Math.max(1, seconds / 60));

/** Later than any flight ends. */
const NEVER = 1e9;

/** A flight as the view needs it: where the stages never parted they stay joined to the end. */
export const watched = (path: FlightPath): FlightPath => (path.tracks.booster || path.tracks.ship ? path : { ...path, parted: NEVER });

/** The track of a craft: its own, or the stack's where the stages never parted. Undefined for a craft that is not followed. */
export const trackOf = (path: FlightPath, craft: Vehicle): Track | undefined => path.tracks[craft] ?? (path.tracks.booster || path.tracks.ship ? undefined : path.tracks.stack);

/** The tracks a craft flies along from the pad on: those of what carries it, and then its own. */
export function tracksOf(path: FlightPath, craft: Vehicle): Track[] {
  const out: Track[] = [];
  for (let id: Vehicle | undefined = craft; id; id = craftOf(path, id)?.from) if (path.tracks[id]) out.unshift(path.tracks[id]!);
  return out;
}

/** The craft that fly on their own at some time: none where the stages never parted. */
export const flyers = (path: FlightPath): string[] => path.crafts.filter((one) => one.parted !== null).map((one) => one.id);

/** When a craft's own path ends: with the stack's while it has none of its own. */
export const endOf = (path: FlightPath, follow: Vehicle): number => {
  const track = path.tracks[follow] ?? path.tracks.stack;
  return track.t[track.t.length - 1]!;
};

/** The times between which a craft has no engine burning and no air round it. */
export function coastsOf(track: Track): [from: number, to: number][] {
  const out: [number, number][] = [];
  track.engines.forEach(([from, burning], i) => {
    if (burning > 0) return;
    const to = track.engines[i + 1]?.[0] ?? track.t[track.t.length - 1]!;
    let start = Number.NaN;
    let last = Number.NaN;
    for (let k = 0; k < track.t.length; k++) {
      const t = track.t[k]!;
      if (t < from || t > to || track.height[k]! < AIR_TOP) continue;
      if (Number.isNaN(start)) start = t;
      last = t;
    }
    if (last > start) out.push([start, last]);
  });
  return out;
}

type Times = [from: number, to: number][];

/** The times that are in both lists. */
const shared = (a: Times, b: Times): Times => a.flatMap(([from, to]) => b.map(([start, end]): [number, number] => [Math.max(from, start), Math.min(to, end)])).filter(([from, to]) => to > from);

/** The times at which nothing happens to a craft that is only looked at: before it separates, in its coasts, and once its end has been shown. */
const idle = (path: FlightPath, craft: Vehicle): Times => [[Number.NEGATIVE_INFINITY, craftOf(path, craft)?.parted ?? Number.POSITIVE_INFINITY], ...coastsOf(path.tracks[craft] ?? path.tracks.stack), [endOf(path, craft) + RUN_OUT, Number.POSITIVE_INFINITY]];

/** Lays a craft's flight out for watching. Its own events, and those of the `others` that are in sight, are passed at the speed they were flown. It ends no sooner than `least`. */
export function timelineOf(path: FlightPath, follow: Vehicle, others: readonly Vehicle[] = [], least = 0): Timeline {
  const track = path.tracks[follow] ?? path.tracks.stack;
  const from = -LEAD_IN;
  const to = Math.max(endOf(path, follow) + RUN_OUT, least);
  const stretches: Stretch[] = [];
  let at = from;
  let seen = 0;
  const add = (until: number, coast: boolean) => {
    if (until <= at) return;
    const watch = coast ? coastWatch(until - at) : until - at;
    stretches.push({ from: at, to: until, seen, watch, coast });
    seen += watch;
    at = until;
  };
  const own = path.events.filter((event) => event.vehicle === follow || others.includes(event.vehicle)).map((event) => event.t);
  for (const [start, end] of others.reduce((times, craft) => shared(times, idle(path, craft)), coastsOf(track) as Times)) {
    const knots = [start, ...own.filter((t) => t > start && t < end), end];
    for (let i = 1; i < knots.length; i++) {
      if (knots[i]! - knots[i - 1]! < LEAST_COAST) continue;
      add(knots[i - 1]!, false);
      add(knots[i]!, true);
    }
  }
  add(to, false);
  return { from, to, stretches, watch: seen };
}

const smooth = (x: number) => x * x * x * (10 - 15 * x + 6 * x * x);
const smoothRate = (x: number) => 30 * x * x * (1 - x) * (1 - x);

const stretchAt = (line: Timeline, t: number): Stretch => line.stretches.find((one) => t < one.to) ?? line.stretches[line.stretches.length - 1]!;

/** Seconds of the flight at so many seconds of watching. */
export function flightAt(line: Timeline, seen: number): number {
  const at = Math.min(Math.max(seen, 0), line.watch);
  const one = line.stretches.find((stretch) => at < stretch.seen + stretch.watch) ?? line.stretches[line.stretches.length - 1]!;
  const x = Math.min(1, (at - one.seen) / one.watch);
  const [long, watch] = [one.to - one.from, one.watch];
  return one.coast ? one.from + watch * x + (long - watch) * smooth(x) : one.from + long * x;
}

/** Seconds of watching at a time of the flight: the other way round. */
export function seenAt(line: Timeline, t: number): number {
  const at = Math.min(Math.max(t, line.from), line.to);
  const one = stretchAt(line, at);
  if (!one.coast) return one.seen + (at - one.from) * (one.watch / (one.to - one.from));
  let [low, high] = [0, 1];
  for (let i = 0; i < 48; i++) {
    const x = (low + high) / 2;
    if (one.from + one.watch * x + (one.to - one.from - one.watch) * smooth(x) < at) low = x;
    else high = x;
  }
  return one.seen + ((low + high) / 2) * one.watch;
}

/** How many times faster than flown the clock runs at a time, before the reader's own speed. */
export function hurryAt(line: Timeline, t: number): number {
  const one = stretchAt(line, Math.min(Math.max(t, line.from), line.to));
  if (!one.coast) return 1;
  const x = (seenAt(line, t) - one.seen) / one.watch;
  return 1 + ((one.to - one.from) / one.watch - 1) * smoothRate(x);
}

/** The time so many seconds of watching later. With `hurry` off the coasts are played as flown too. It never passes the end. */
export function step(line: Timeline, t: number, seconds: number, hurry: boolean): number {
  return Math.min(line.to, hurry ? flightAt(line, seenAt(line, t) + seconds) : t + seconds);
}

/** Milliseconds between two pictures at 60 a second and at 30: a little under, as frames come unevenly. */
const GAP = { full: 12, half: 28 };

/** Follows how far apart the pictures come. If they are late for a second and a half, the rate drops from 60 a second to 30. If that is not enough, the view should draw fewer pixels. */
export class Pace {
  half = false;
  private sum = 0;
  private count = 0;
  private late = 0;

  /** Milliseconds to leave between two pictures. */
  get least(): number {
    return this.half ? GAP.half : GAP.full;
  }

  /** Adds the time since the last picture, in milliseconds. Returns true when the view should draw fewer pixels. */
  add(gap: number): boolean {
    // a long stop is a tab that was away, not a slow picture
    if (gap > 200) return false;
    this.sum += gap;
    this.count++;
    if (gap > (this.half ? 42 : 21)) this.late++;
    if (this.sum < 1500) return false;
    // most of the pictures late, and not a few very late ones: those are something being loaded
    const slow = this.late > this.count / 2;
    this.sum = this.count = this.late = 0;
    if (this.half) return slow;
    this.half = slow;
    return false;
  }
}

/** Room each stretch between two marks takes on the time bar: a long wait takes more than a short one, but not as much more as it is longer. */
const roomOf = (watch: number): number => Math.max(1.5, watch) ** 0.72;

/** Where the time bar puts times: the flight runs along it unevenly, so that ten busy minutes are wider than a day in orbit. */
export interface Bar {
  t: readonly number[];
  x: readonly number[];
}

/** The time bar of a flight, 0 to 1 along it, with a knot at every event of the craft and every end of a coast. */
export function barOf(line: Timeline, events: readonly number[]): Bar {
  const t = [...new Set([line.from, line.to, ...line.stretches.map((one) => one.from), ...events.filter((one) => one > line.from && one < line.to)])].sort((a, b) => a - b);
  const x = [0];
  for (let i = 1; i < t.length; i++) x.push(x[i - 1]! + roomOf(seenAt(line, t[i]!) - seenAt(line, t[i - 1]!)));
  const all = x[x.length - 1]!;
  return { t, x: x.map((one) => one / all) };
}

const between = (from: readonly number[], to: readonly number[], at: number): number => {
  if (at <= from[0]!) return to[0]!;
  for (let i = 1; i < from.length; i++) if (at <= from[i]!) return to[i - 1]! + ((at - from[i - 1]!) / (from[i]! - from[i - 1]!)) * (to[i]! - to[i - 1]!);
  return to[to.length - 1]!;
};

/** Where a time stands on the bar, 0 to 1. */
export const barAt = (bar: Bar, t: number): number => between(bar.t, bar.x, t);
/** The time at a place on the bar. */
export const timeOnBar = (bar: Bar, x: number): number => between(bar.x, bar.t, x);
