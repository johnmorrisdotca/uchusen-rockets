// Calculates one flight: fits what has not been fitted yet, flies it, and packs it. For the flight path scripts only.
import { existsSync, readFileSync } from "node:fs";
import type { PackedFlight, PackedTrack } from "../../src/flightpath/decode.ts";
import { openFlight } from "../../src/flightpath/decode.ts";
import { RAD } from "../../src/flightpath/earth.ts";
import { craftAt } from "../../src/flightpath/state.ts";
import type { FlightPath, Vehicle } from "../../src/flightpath/types.ts";
import type { State } from "../../src/physics/propagate.ts";
import { addScaled, cross, dot, scale, type Vec3 } from "../../src/physics/vector.ts";
import { type ClimbFacts, fitClimb, flyFall, flyShip, flyStack, type Reading, shipOnStack, stackHeading } from "./ascent.ts";
import { fitReturn, flyReturn, type ReturnFacts } from "./booster.ts";
import { type FlightFacts, NAMES, SIDE_BY_SIDE, type Side } from "./flights.ts";
import { type AnyLeg, packLegs } from "./record.ts";
import { type DescentFacts, fitDescent, flyDescent, type Leg } from "./ship.ts";
import { type Control, fly, type Here, hereAt } from "./sim.ts";
import { ease, type Values } from "./solve.ts";

export interface Fitted extends Partial<Record<Side, Values>> {
  climb?: Values;
  back?: Values;
  descent?: Values;
}

export interface Readings {
  booster: readonly Reading[];
  ship: readonly Reading[];
}

const readingsIn = (file: string): Readings => JSON.parse(readFileSync(new URL(`./readings/${file}`, import.meta.url), "utf8"));

export function readingsOf(facts: FlightFacts): Readings {
  const read = facts.readings ? readingsIn(facts.readings) : { booster: [], ship: [] };
  const { points } = facts;
  return points ? { booster: [...read.booster, ...points.booster].sort((a, b) => a[0] - b[0]), ship: [...read.ship, ...points.ship].sort((a, b) => a[0] - b[0]) } : read;
}

/** The heat shield faces the Earth as the nose comes down along the launch heading. */
const downrange = (heading: number) => (here: Here): Vec3 => {
  const forward = addScaled(scale(here.east, Math.sin(heading)), here.north, Math.cos(heading));
  return addScaled(forward, here.up, -4);
};
const toAir = (here: Here): Vec3 => here.along;
const toEarth = (here: Here): Vec3 => scale(here.up, -1);

export function work(facts: FlightFacts, fitted: Fitted, log?: string, last: Fitted = {}, held?: FlightPath): { packed: PackedFlight; fitted: Fitted; kept: Record<string, number> } {
  const read = readingsOf(facts);
  const { climb } = facts;
  const climbFacts: ClimbFacts = {
    ...climb,
    stack: (facts.guide ? readingsIn(facts.guide) : read).booster.filter(([t]) => t >= climb.liftoff && t <= climb.staging),
    shipReadings: read.ship.filter(([t]) => t > climb.staging + 1 && t <= (facts.shipReadingsTo ?? Number.POSITIVE_INFINITY)),
    ...(log ? { log: `${log} climb` } : {}),
  };
  const fitOf = (id: string | undefined): Fitted => {
    const known = id && new URL(`./fitted/${id}.json`, import.meta.url);
    return known && existsSync(known) ? (JSON.parse(readFileSync(known, "utf8")) as Fitted) : {};
  };
  const like: Fitted = { ...fitOf(facts.like), ...(facts.climbLike ? { climb: fitOf(facts.climbLike).climb } : {}) };
  // with no readings of its own, its ways down start from the other flight's too
  const from: Fitted = { ...like, ...(facts.readings ? { back: undefined, descent: undefined } : {}), ...last };
  fitted.climb ??= fitClimb({ ...climbFacts, ...(from.climb ? { from: from.climb } : {}) });
  if (climb.shipCutoff !== undefined && fitted.climb.shipPush === undefined) fitted.climb = fitClimb({ ...climbFacts, from: fitted.climb }, true);
  const up = fitted.climb;
  const stack: State[] = [];
  const { state: parting, control, leanEnd } = flyStack(climbFacts, up, 1, (one) => stack.push(one));
  const heading = stackHeading(up);
  const kept: Record<string, number> = {};

  const near = climb.pad.longitude;
  const pack = (name: string, legs: AnyLeg[]) => {
    const made = packLegs(legs, near);
    kept[name] = made.kept;
    return made.legs;
  };
  /** The heat shield turns with the nose in the upright plane of a heading, and faces that way when the craft stands. */
  const steadied = (nose: Control["nose"], along: number) => (here: Here): Vec3 => cross(nose(here), addScaled(scale(here.east, Math.cos(along)), here.north, -Math.sin(along)));
  const apart = climb.sides ? stack.findIndex((one) => one.t >= climb.sides!.parted) : stack.length - 1;
  const together: AnyLeg[] = [{ kind: "flown", states: stack.slice(0, apart + 1), control, belly: steadied(control.nose, heading) }];
  if (climb.fall) {
    const states = [parting];
    const fall = flyFall(climbFacts, parting, control, 1, (one) => states.push(one));
    together.push({ kind: "flown", states, control: fall.control, belly: steadied(fall.control.nose, heading) });
  }
  const tracks: { stack: PackedTrack; booster?: PackedTrack; ship?: PackedTrack } & Partial<Record<Side, PackedTrack>> = {
    stack: { pivot: climb.booster.pivot, ending: climb.fall ? "lost" : "parted", basis: basisOf(facts, read, "k"), engines: facts.engines.k, legs: pack("stack", together) },
  };

  if (facts.back) {
    const { ending, ...rest } = facts.back;
    const back: ReturnFacts = { ...rest, ...(from.back ? { from: from.back } : {}), ...(held ? { held } : {}), start: parting, heading, elevation: (90 - leanEnd) * RAD, readings: read.booster.filter(([t]) => t > climb.staging + 1 && t <= (rest.lost?.t ?? rest.landing.end)), ...(log ? { log: `${log} booster` } : {}) };
    fitted.back ??= fitReturn(back);
    const v = fitted.back;
    const states: State[] = [parting];
    const flown = flyReturn(back, v, 1, (one) => states.push(one));
    tracks.booster = { pivot: climb.booster.pivot, ending, basis: basisOf(facts, read, "b"), engines: facts.engines.b ?? [], legs: pack("booster", [...(climb.sides ? [{ kind: "flown", states: stack.slice(apart), control, belly: steadied(control.nose, heading) } as const] : []), { kind: "flown", states, control: flown.control, belly: steadied(flown.control.nose, heading) }]) };
  }
  for (const [i, side] of (["side-left", "side-right"] as const).entries()) {
    const home = facts.sides?.[side];
    if (!home) continue;
    const { ending, ...rest } = home;
    const from0 = stack[apart]!;
    const here = hereAt(from0);
    const nose = control.nose(here);
    // it leaves sideways, at two metres a second, from where it hung on the core
    const out = scale(addScaled(scale(here.east, Math.cos(heading)), here.north, -Math.sin(heading)), i ? -1 : 1);
    const start: State = { t: from0.t, position: addScaled(from0.position, out, SIDE_BY_SIDE), velocity: addScaled(from0.velocity, out, 2) };
    const back: ReturnFacts = { ...rest, ...(last[side] ? { from: last[side] } : {}), start, heading, elevation: Math.asin(dot(nose, here.up)), readings: [], ...(log ? { log: `${log} ${side}` } : {}) };
    fitted[side] ??= fitReturn(back);
    const states: State[] = [start];
    const flown = flyReturn(back, fitted[side]!, 1, (one) => states.push(one));
    tracks[side] = { pivot: climb.booster.pivot, ending, basis: basisOf(facts, read, side), engines: facts.engines[side] ?? [], legs: pack(side, [{ kind: "flown", states, control: flown.control, belly: steadied(flown.control.nose, heading) }]) };
  }

  const upTo = facts.inOrbit;
  if (climb.shipCutoff !== undefined) {
    const start = shipOnStack(climb, parting, control.nose(hereAt(parting)));
    const rising: State[] = [start];
    const ship = flyShip(climbFacts, up, start, leanEnd, 2, (one) => rising.push(one));
    const legs: AnyLeg[] = [{ kind: "flown", states: rising, control: ship.control, belly: downrange(heading) }];
    if (facts.lost !== undefined) {
      if (facts.lost > ship.state.t) {
        // no engine and no control: it holds the way it lay, and feels the air as a ship that turns over in it would
        const control: Control = { ...ship.control, thrust: () => 0, body: () => ({ axial: 4e-4, side: 0, flat: 2e-3 }) };
        const states = [ship.state];
        fly(ship.state, facts.lost, 2, control, (one) => states.push(one));
        legs.push({ kind: "flown", states, control, belly: downrange(heading) });
      }
      tracks.ship = { pivot: climb.ship.pivot, ending: "lost", basis: basisOf(facts, read, "s"), engines: facts.engines.s ?? [], legs: pack("ship", legs) };
    }
    if (upTo) {
      const states = [ship.state];
      const coasting: Control = { ...ship.control, thrust: () => 0 };
      fly(ship.state, upTo, 2, coasting, (one) => states.push(one));
      legs.push({ kind: "flown", states, control: coasting, belly: downrange(heading) });
      tracks.ship = { pivot: climb.ship.pivot, ending: "orbit", basis: basisOf(facts, read, "s"), engines: facts.engines.s ?? [], legs: pack("ship", legs) };
    }
    if (facts.descent) {
      const { ending, ...rest } = facts.descent;
      const down: DescentFacts = { ...rest, ...(from.descent ? { from: from.descent } : {}), ...(ending === "caught" ? { facing: heading } : {}), start: ship.state, readings: read.ship.filter(([t]) => t > climb.shipCutoff! + 2), ...(log ? { log: `${log} ship` } : {}) };
      fitted.descent ??= fitDescent(down);
      const v = fitted.descent;
      const flown: Leg[] = [];
      flyDescent(down, v, 2, flown);
      for (const leg of flown) {
        if (leg.kind === "coast") {
          legs.push(leg);
          continue;
        }
        const { states, control } = leg;
        const first = hereAt(states[0]!);
        const nose = control.nose(first);
        const stood = steadied(control.nose, Math.atan2(dot(nose, first.east), dot(nose, first.north)));
        const flipped = (here: Here): Vec3 => {
          const s = ease(here.t, first.t, first.t + 5);
          return addScaled(scale(toAir(here), 1 - s), stood(here), s);
        };
        legs.push({ kind: "flown", states, control, belly: leg.name === "landing" ? flipped : leg.name === "entry" || leg.name === "fall" ? toAir : toEarth });
      }
      tracks.ship = { pivot: climb.ship.pivot, ending, basis: basisOf(facts, read, "s"), engines: facts.engines.s ?? [], legs: pack("ship", legs) };
    }
  }

  if (facts.tumble) {
    const { vehicle, ...tumble } = facts.tumble;
    tracks[vehicle] = { ...tracks[vehicle]!, tumble };
  }
  const sources = [...new Set(facts.events.map((one) => one[4]))];
  const packed: PackedFlight = {
    id: facts.id,
    liftoff: facts.liftoffAt,
    shipOnStack: climb.booster.length - climb.booster.pivot + climb.ship.pivot,
    ...(facts.crafts ? { crafts: facts.crafts } : {}),
    within: null,
    sources,
    events: [...facts.events].sort((a, b) => a[1] - b[1]).map(([id, t, vehicle, basis, source, planned]): PackedFlight["events"][number] => (planned === undefined ? [id, NAMES[id]!, t, vehicle, basis, sources.indexOf(source)] : [id, NAMES[id]!, t, vehicle, basis, sources.indexOf(source), planned])),
    tracks,
  };
  const found = missesOfPath(facts, read, openFlight(packed));
  const most = (what: "speed" | "height") => Math.max(...found.map((one) => Math.abs(one[what] ?? 0)));
  return { packed: found.length ? { ...packed, within: { speed: Math.ceil(most("speed")), height: Math.ceil(most("height") * 100) / 100 } } : packed, fitted, kept };
}

/** Where the height and the speed are read off the webcast at least every 25 s, or an end or a time is known: from when, and what they rest on. */
function basisOf(facts: FlightFacts, read: Readings, vehicle: "k" | "b" | "s" | Side): [number, "r" | "p" | "c"][] {
  const staging = facts.climb.fall?.t ?? facts.climb.staging;
  const list = (vehicle === "s" ? read.ship : read.booster).filter(([t]) => (vehicle === "k" ? t <= staging : t > staging));
  const spans: [from: number, to: number, basis: "r" | "p"][] = [];
  for (const [t] of list) {
    const last = spans.at(-1);
    if (last && t - last[1] <= 25) last[1] = t;
    else spans.push([t, t, "r"]);
  }
  for (const [, t, one, basis] of facts.events) if (one === vehicle && basis !== "c" && !spans.some(([from, to]) => t >= from && t <= to)) spans.push([t - 0.5, t + 0.5, basis]);
  const edges = [...new Set([0, ...spans.flatMap(([from, to]) => [from, to])])].filter((t) => t >= 0).sort((a, b) => a - b);
  const out: [number, "r" | "p" | "c"][] = [];
  for (const [i, from] of edges.entries()) {
    const middle = (from + (edges[i + 1] ?? from + 1)) / 2;
    const inside = spans.filter(([a, b]) => middle > a && middle < b);
    const basis = inside.some((one) => one[2] === "r") ? "r" : inside.length ? "p" : "c";
    if (out.at(-1)?.[1] !== basis) out.push([from, basis]);
  }
  return out;
}

export interface Miss {
  vehicle: Vehicle;
  t: number;
  speed?: number;
  height?: number;
}

/** How far the finished path is from each of the webcast's readings: km/h and km. */
export function missesOfPath(facts: FlightFacts, read: Readings, path: FlightPath): Miss[] {
  const out: Miss[] = [];
  const pad = facts.climb.pad.base + facts.climb.booster.pivot;
  const compare = (vehicle: Vehicle, list: readonly Reading[]) => {
    for (const [t, kmh, km] of list) {
      if (t > path.tracks[vehicle]!.t.at(-1)!) continue;
      const state = craftAt(path, vehicle, t);
      out.push({ vehicle, t, ...(kmh === null ? {} : { speed: state.speed * 3.6 - kmh }), ...(km === null ? {} : { height: (state.height - (vehicle === "stack" ? pad : 0)) / 1000 - km }) });
    }
  };
  compare("stack", read.booster.filter(([t]) => t <= path.parted));
  if (path.tracks.booster) compare("booster", read.booster.filter(([t]) => t > path.parted + 1));
  if (path.tracks.ship) compare("ship", read.ship.filter(([t]) => t > path.parted + 1));
  return out;
}
