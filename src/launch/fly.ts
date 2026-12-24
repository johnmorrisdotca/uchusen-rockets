// Flies a rocket from its pad to orbit by hand: a point with a direction, moved in even steps, so that the same keys at the same steps always give the same flight. The Earth's pull, its turning, the air by height and the engines are the package's own physics. Pure.
import { EARTH, EQUATOR_M, metresToPlace, placeToMetres, RAD, SPIN } from "../flightpath/earth.ts";
import { atmosphereAt, EARTH_ATMOSPHERE } from "../physics/atmosphere.ts";
import { elementsOf } from "../physics/elements.ts";
import { gravityAt } from "../physics/gravity.ts";
import { step as move } from "../physics/propagate.ts";
import { massFlow, thrustAt } from "../physics/rocket.ts";
import { add, addScaled, cross, dot, length, scale, sub, type Vec3 } from "../physics/vector.ts";
import type { LaunchRocket, Stage } from "./rockets.ts";

/** Seconds of one step. */
export const STEP = 1 / 30;

/** What the reader asks for: `tilt` leans the nose over, up to 1, or back up, down to -1. `power` is 0 (off) or a part of full power. `drop` lets go of the first stage. */
export interface Input {
  tilt: number;
  power: number;
  drop: boolean;
}

/** What the computer adds: it leans the nose over as the flight needs, or takes power off where there is too much and at the end. With both it also drops the stage once that is empty. */
export interface Help {
  tilt: boolean;
  power: boolean;
}

export type Loss = "fell" | "dry" | "broke" | "back" | "heavy";
export type End = "orbit" | Loss;

export interface Fly {
  /** Steps since the engines were lit. */
  n: number;
  /** Metres from the Earth's middle, in the frame that does not turn. */
  position: Vec3;
  velocity: Vec3;
  /** The angle between the nose and straight up, radians: a quarter turn is level, along the way it was sent. */
  tilt: number;
  /** How fast that changes in a second. */
  swing: number;
  /** The engines' power now, 0 to 1. */
  power: number;
  /** The stage whose engines push, from 1. */
  stage: number;
  /** Kilograms of propellant left in each stage. */
  left: readonly [number, number, ...number[]];
  /** The boosters beside it, kind by kind: kilograms left in each one, their power, and when they left. */
  sides?: readonly Beside[];
  /** It stands on the pad until the engines lift it. */
  held: boolean;
  /** Seconds after the start that the first stage was empty. */
  emptied: number | null;
  /** Seconds after the start that the stages parted and that the fairing left. */
  parted: number | null;
  bared: number | null;
  /** What the air does now: its push, pascals, and how near that and the bending are to breaking the rocket, where 1 breaks it. */
  push: number;
  strain: number;
  /** The most of that so far, and which of the two it was. */
  worst: { strain: number; bent: boolean; push: number };
  /** The highest it has been, metres. */
  top: number;
  end: End | null;
}

export interface Beside {
  left: number;
  power: number;
  out: number | null;
}

export interface Launch {
  rocket: LaunchRocket;
  /** Where its tracked point stands before it leaves. */
  pad: { latitude: number; longitude: number; height: number };
  /** How far the second stage's own tracked point is over the first one's, metres. */
  mate: number;
  /** Square to the plane that it is sent to fly in. */
  across: Vec3;
  /** Where the flight begins, if not on the pad. */
  from?: Fly;
  /** Some of the first stage's engines stop so many seconds after the start. */
  stops?: Stops;
}

/** Engines that stop: how many, and when. */
export interface Stops {
  at: number;
  engines: number;
}

export const clamp = (x: number, low: number, high: number): number => Math.min(high, Math.max(low, x));
export const secondsOf = (fly: Fly): number => fly.n * STEP;
export const stagesOf = ({ first, second, more = [] }: LaunchRocket): readonly Stage[] => [first, second, ...more];
/** How many stages it has. */
export const countOf = ({ more }: LaunchRocket): number => 2 + (more?.length ?? 0);
export const stageAt = (rocket: LaunchRocket, stage: number): Stage => (stage === 1 ? rocket.first : stage === 2 ? rocket.second : rocket.more![stage - 3]!);
export const stageOf = ({ rocket }: Launch, fly: Fly): Stage => stageAt(rocket, fly.stage);
/** How many engines of the stage that pushes can still burn. */
export const enginesOf = (launch: Launch, fly: Fly): number => stageOf(launch, fly).engines - (fly.stage === 1 && launch.stops && secondsOf(fly) >= launch.stops.at ? launch.stops.engines : 0);
export const leftNow = (fly: Fly): number => fly.left[fly.stage - 1]!;

/** The Earth turns under the still frame by this much. */
export const turnBack = (p: Vec3, t: number, way = -1): Vec3 => {
  const [c, s] = [Math.cos(SPIN * t), way * Math.sin(SPIN * t)];
  return [c * p[0] - s * p[1], s * p[0] + c * p[1], p[2]];
};

export function launchOf(rocket: LaunchRocket, pad: Launch["pad"], mate: number): Launch {
  const [a, o] = [pad.latitude * RAD, pad.longitude * RAD];
  const [east, north, up]: Vec3[] = [[-Math.sin(o), Math.cos(o), 0], [-Math.sin(a) * Math.cos(o), -Math.sin(a) * Math.sin(o), Math.cos(a)], [Math.cos(a) * Math.cos(o), Math.cos(a) * Math.sin(o), Math.sin(a)]] as Vec3[];
  const way = add(scale(east!, Math.sin(rocket.heading * RAD)), scale(north!, Math.cos(rocket.heading * RAD)));
  return { rocket, pad, mate, across: cross(up!, way) };
}

const unit = (a: Vec3): Vec3 => scale(a, 1 / length(a));

/** Straight up from the ground at a place, and level along the plane that it flies in. */
export function waysAt({ across }: Launch, position: Vec3): { up: Vec3; along: Vec3 } {
  const [latitude, longitude] = metresToPlace(position);
  const up: Vec3 = [Math.cos(latitude) * Math.cos(longitude), Math.cos(latitude) * Math.sin(longitude), Math.sin(latitude)];
  return { up, along: unit(cross(across, up)) };
}

export const heightOf = (fly: Fly): number => metresToPlace(fly.position)[2];

/** How fast it moves over the turning ground, metres a second. */
export const groundSpeed = ({ position, velocity }: Pick<Fly, "position" | "velocity">): number => length(sub(velocity, cross([0, 0, SPIN], position)));

export function begin({ rocket, pad, from }: Launch): Fly {
  if (from) return from;
  const position = placeToMetres(pad.latitude * RAD, pad.longitude * RAD, pad.height);
  return { n: 0, position, velocity: cross([0, 0, SPIN], position), tilt: 0, swing: 0, power: 0, stage: 1, left: [rocket.first.propellant.value!, rocket.second.propellant.value!, ...(rocket.more ?? []).map((one) => one.propellant.value!)], ...(rocket.sides ? { sides: rocket.sides.map(({ stage }) => ({ left: stage.propellant.value!, power: 0, out: null })) } : {}), held: true, emptied: null, parted: null, bared: null, push: 0, strain: 0, worst: { strain: 0, bent: false, push: 0 }, top: pad.height, end: null };
}

/** All that flies together, kilograms. */
export function massOf({ rocket }: Launch, { stage, left, bared, sides }: Fly): number {
  let mass = 0;
  for (let k = stage; k <= left.length; k++) mass = mass + stageAt(rocket, k).empty.value! + left[k - 1]!;
  if (stage === 1) sides?.forEach((side, i) => {
    const { stage: { empty }, count } = rocket.sides![i]!;
    if (side.out === null) mass += count * (empty.value! + side.left);
  });
  return mass + rocket.payload.value! + (bared === null ? rocket.fairing.value! : 0);
}

/** The highest and the lowest point of the way it would go with its engines off, metres over the equator's radius. The highest is endless where it leaves the Earth. */
export function orbitOf({ position, velocity }: Pick<Fly, "position" | "velocity">): { high: number; low: number; e: number; a: number } {
  const { a, e } = elementsOf(EARTH[0]!.gm, position, velocity);
  return { high: e < 1 ? a * (1 + e) - EQUATOR_M : Number.POSITIVE_INFINITY, low: a * (1 - e) - EQUATOR_M, e, a };
}

/** Drag with the nose first, by Mach number: this package's own choice for a slender rocket, as its flight paths have it. */
const DRAG = [[0, 0.32], [0.6, 0.34], [0.85, 0.42], [1, 0.72], [1.2, 0.82], [1.5, 0.74], [2, 0.6], [3, 0.46], [5, 0.36], [10, 0.3], [30, 0.28]] as const;
function dragAt(mach: number): number {
  const k = DRAG.findIndex(([at]) => mach < at);
  if (k < 0) return DRAG[DRAG.length - 1]![1];
  const [[from, low], [to, high]] = [DRAG[k - 1]!, DRAG[k]!];
  return low + ((mach - from) / (to - from)) * (high - low);
}

/** The air at a place and a speed: how hard it pushes, the angle at which it meets the nose, and its force on the whole craft, newtons. */
function airOn({ rocket: { body } }: Launch, position: Vec3, velocity: Vec3, nose: Vec3, height: number): { push: number; angle: number; force: Vec3 } {
  const wind = sub(velocity, cross([0, 0, SPIN], position));
  const speed = length(wind);
  if (height > 150_000 || speed < 0.5) return { push: 0, angle: 0, force: [0, 0, 0] };
  const air = atmosphereAt(EARTH_ATMOSPHERE, Math.max(0, height));
  const push = 0.5 * air.density * speed * speed;
  const way = scale(wind, 1 / speed);
  const c = dot(way, nose);
  const side = sub(scale(nose, c), way);
  const s = length(side);
  const along = -push * body.front * c * (c > 0 ? dragAt(speed / air.speedOfSound) : 1);
  return { push, angle: Math.acos(clamp(c, -1, 1)), force: addScaled(scale(nose, along), side, push * (body.side * Math.abs(c) + body.flank * s)) };
}

/** How fast it can be made to turn, radians a second, and how soon it does, in a second. */
const [TURN, QUICK] = [4 * RAD, 3 * RAD];
/** How hard the computer brings the nose to where it wants it: held over, the reader's steering and this meet at about ten degrees. */
const HOLDS = 0.4;
/** Seconds between an empty first stage and the computer dropping it. */
const WAITS = 3;
/** Under this height, on its way down, what is left of it burns up, metres. */
const BURNS = 80_000;

/** Seconds at full power on the pad before it is said that it is too heavy. */
const TRIES = 7;

/** What the computer wants now: which way the nose, and at most how much power, also for boosters beside the rocket that can be turned down. */
export interface Wish {
  tilt: number;
  power: number;
  sides?: number;
}

/** Moves the rocket on by one step. The input is held for the whole step. */
export function advance(launch: Launch, fly: Fly, input: Input, help: Help, wish: Wish): Fly {
  if (fly.end) return fly;
  const { rocket } = launch;
  const h = STEP;
  const t = (fly.n + 1) * h;
  let { stage, parted, bared, held } = fly;
  const last = countOf(rocket);
  let emptied = fly.emptied ?? (fly.left[Math.min(stage, last - 1) - 1]! <= 0 ? t : null);
  const alone = !fly.sides?.some(({ out }) => out === null);
  if (stage < last && !held && (input.drop || (help.tilt && help.power && emptied !== null && t - emptied >= WAITS && alone))) {
    [stage, parted] = [stage + 1, t];
    if (stage < last) emptied = null;
  }
  const now = stageAt(rocket, stage);
  const height = heightOf(fly);
  if (bared === null && height > rocket.bare) bared = t;
  const lit = stage === 1 ? t >= (now.lights ?? 0) : t - parted! >= rocket.coasts.value!;
  const lever = help.power ? Math.min(input.power, wish.power) : input.power;
  const asked = now.solid && fly.power > 0 && parted !== t ? 1 : lever;
  const least = now.least.value!;
  const want = lit && fly.left[stage - 1]! > 0 && asked > 0 ? clamp(asked, least, 1) : 0;
  const before = parted === t ? 0 : fly.power;
  const power = fly.left[stage - 1]! > 0 && lit ? before + clamp(want - before, -h / now.spool, h / now.spool) : 0;

  const turn = clamp(input.tilt, -1, 1) * TURN + (help.tilt ? clamp(HOLDS * (wish.tilt - fly.tilt), -TURN, TURN) : 0);
  const swing = held ? 0 : fly.swing + clamp(clamp(turn, -TURN, TURN) - fly.swing, -QUICK * h, QUICK * h);
  const tilt = clamp(fly.tilt + swing * h, -Math.PI, Math.PI);

  const share = enginesOf(launch, { ...fly, stage }) / now.engines;
  const burned = Math.min(fly.left[stage - 1]!, massFlow(now.engine, power) * share * h);
  const left = fly.left.map((x, k) => (k === stage - 1 ? x - burned : x)) as unknown as Fly["left"];
  const next: Fly = { ...fly, n: fly.n + 1, tilt, swing, power, stage, parted, bared, left, emptied };
  if (fly.sides) next.sides = fly.sides.map((side, i) => {
    if (side.out !== null) return side;
    if (stage > 1 || side.left <= 0) return { ...side, power: 0, out: t };
    const { stage: { engine, least: low, spool, solid }, lights } = rocket.sides![i]!;
    const open = help.power ? Math.min(input.power, wish.sides ?? 1) : input.power;
    const to = solid && side.power > 0 ? 1 : t >= lights && open > 0 ? clamp(open, low.value!, 1) : 0;
    const strong = side.power + clamp(to - side.power, -h / spool, h / spool);
    return { left: Math.max(0, side.left - massFlow(engine, strong) * h), power: strong, out: null };
  });
  const mass = massOf(launch, next);
  const noseAt = (p: Vec3): Vec3 => {
    const { up, along } = waysAt(launch, p);
    return add(scale(up, Math.cos(tilt)), scale(along, Math.sin(tilt)));
  };
  const pushes = next.sides?.some((side) => side.power > 0) ?? false;
  const drive = (p: Vec3, high: number): Vec3 => {
    const pressure = high < 150_000 ? atmosphereAt(EARTH_ATMOSPHERE, Math.max(0, high)).pressure : 0;
    let force = thrustAt(now.engine, pressure, power) * share;
    if (pushes) next.sides!.forEach((side, i) => {
      force += rocket.sides![i]!.count * thrustAt(rocket.sides![i]!.stage.engine, pressure, side.power);
    });
    return scale(noseAt(p), force / mass);
  };
  if (held) {
    const pull = length(gravityAt(fly.position, EARTH));
    if (length(drive(fly.position, height)) <= pull) {
      const position = turnBack(fly.position, h, 1);
      const heavy = rocket.own && t > TRIES && input.power >= 1;
      return { ...next, position, velocity: cross([0, 0, SPIN], position), end: heavy ? "heavy" : null };
    }
    held = false;
  }
  const from = parted === t ? addScaled(fly.position, noseAt(fly.position), launch.mate) : fly.position;
  const { position, velocity } = move({ t: 0, position: from, velocity: fly.velocity }, h, (_, p, v) => {
    const high = metresToPlace(p)[2];
    const nose = noseAt(p);
    return addScaled(add(gravityAt(p, EARTH), power > 0 || pushes ? drive(p, high) : [0, 0, 0]), airOn(launch, p, v, nose, high).force, 1 / mass);
  }, "rk4");
  const high = metresToPlace(position)[2];
  const { push, angle } = airOn(launch, position, velocity, noseAt(position), high);
  const [pushed, bent] = [push / rocket.limits.push, (push * Math.sin(angle)) / rocket.limits.bend];
  const strain = Math.max(pushed, bent);
  const worst = strain > fly.worst.strain ? { strain, bent: bent > pushed, push: Math.max(push, fly.worst.push) } : push > fly.worst.push ? { ...fly.worst, push } : fly.worst;
  const { up } = waysAt(launch, position);
  const climb = dot(velocity, up);
  const top = Math.max(fly.top, high);
  const { low } = orbitOf({ position, velocity });
  const dry = left[last - 1]! <= 0 && stage === last;
  let end: End | null = null;
  if (low >= rocket.orbit.least && power === 0) end = "orbit";
  else if (strain >= 1) end = "broke";
  else if (high < launch.pad.height - 2 - 8 * (stage - 1)) end = "fell";
  else if (climb < 0 && top > BURNS + 20_000 && high < BURNS) end = "back";
  else if (dry && power === 0 && low < rocket.orbit.least) end = "dry";
  return { ...next, held, position, velocity, push, strain, worst, top, end };
}
