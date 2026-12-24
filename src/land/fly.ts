// Flies a landing by hand: a point with a direction, moved in even steps, so that the same keys at the same steps always give the same landing. The Earth's pull and turning, the air by height and the engine are the package's own physics. Pure.
// The way the air holds a long body at any angle to it (a force along it, and two across it) is adapted from William Jacobs's Starship-Simulator (https://github.com/wjacobs20301/Starship-Simulator, src/sim/aero.ts), MIT licence, Copyright (c) 2026 William Jacobs (LICENSES/Starship-Simulator-MIT.txt).
// Changed: accelerations of a point, engines first only, and no turning forces of the air, the fins or the engine: how fast it can turn is this package's own choice.
import { curvature, EARTH, RAD, SPIN } from "../flightpath/earth.ts";
import { craftAt } from "../flightpath/state.ts";
import type { FlightPath } from "../flightpath/types.ts";
import { standardAtmosphere } from "../physics/atmosphere.ts";
import { gravityAt } from "../physics/gravity.ts";
import { step as move } from "../physics/propagate.ts";
import { massFlow, thrustAt } from "../physics/rocket.ts";
import type { Vec3 } from "../physics/vector.ts";
import { dot, type Frame, frameAt, into, sizeOf, turned, turnInto } from "../replay/place.ts";
import type { Landing } from "./landings.ts";

/** Seconds of one step. */
export const STEP = 1 / 60;

/** What the reader asks for. `steer` is to the east and to the south, up to 1 together: where to push the craft. `power` is 0 (off) or a part of full power. */
export interface Input {
  steer: readonly [east: number, south: number];
  power: number;
}

/** What the computer adds: it brings the craft upright, and gives the power to stop in time. */
export interface Help {
  upright: boolean;
  power: boolean;
}

export interface Fly {
  /** Steps since the start. */
  n: number;
  /** Metres from the middle of the place to land, at sea level: east, up, south. Of the tracked point. */
  position: Vec3;
  velocity: Vec3;
  /** Which way the nose leans, east and south: the sine of the angle from upright. */
  lean: readonly [number, number];
  /** How fast that changes in a second. */
  swing: readonly [number, number];
  /** The engine's power now, 0 to 1. */
  power: number;
  mass: number;
  /** Seconds that the engine has burned. */
  burned: number;
  /** The computer has its engine lit. */
  lit: boolean;
  /** Set once it has met the deck or the sea. */
  touch: Touch | null;
}

export interface Touch {
  /** `edge` is the deck with a foot over the side. */
  on: "deck" | "edge" | "sea";
  /** Metres a second: all of it, downwards, and sideways. */
  speed: number;
  down: number;
  side: number;
  /** Metres from the middle of the deck. */
  distance: number;
  /** Degrees from upright. */
  tilt: number;
  /** Kilograms of propellant. */
  left: number;
  burned: number;
}

/** The place to land, and what the flight there needs of it. */
export interface Field {
  landing: Landing;
  /** The middle of the place to land, at sea level. */
  home: Frame;
  /** How the craft is turned about its own length when it stands there. */
  stood: readonly [number, number, number, number];
  /** Distance from the engines' end to the tracked point, metres. */
  pivot: number;
  /** Where its feet are when it stands there, metres east and south of its middle. */
  feet: readonly (readonly [number, number])[];
  /** Which way the deck's length lies: a unit vector, east and south. */
  along: readonly [number, number];
  /** The pull at sea level there, less what the Earth's turning takes off, metres a second squared. */
  pull: number;
  /** The Earth's turning in the place's own axes, radians a second. */
  spin: Vec3;
  radius: number;
}

export function fieldOf(landing: Landing, path: FlightPath, along: readonly [number, number]): Field {
  const track = path.tracks[landing.craft]!;
  const last = craftAt(path, landing.craft, track.t[track.t.length - 1]!);
  const home = frameAt(last.latitude, last.longitude, 0);
  const out = Math.hypot(home.at[0], home.at[1]);
  const pull = -dot(gravityAt(home.at, EARTH), home.up) - SPIN * SPIN * out * Math.cos(last.latitude * RAD);
  const feet = [45, 135, 225, 315].map((az) => turned(last.turn, [landing.stands.foot * Math.sin(az * RAD), 0, landing.stands.foot * Math.cos(az * RAD)])).map(([east, , south]) => [east, south] as const);
  return { landing, home, stood: [...last.turn], feet, pivot: track.pivot, along, pull, spin: turnInto(home, [0, 0, SPIN]), radius: curvature(last.latitude * RAD)[0] };
}

/** The craft where the real path has it, so many seconds before its end. */
export function begin({ landing, home }: Field, path: FlightPath): Fly {
  const track = path.tracks[landing.craft]!;
  const state = craftAt(path, landing.craft, track.t[track.t.length - 1]! - landing.from);
  const here = frameAt(state.latitude, state.longitude, state.height);
  const flat = Math.sqrt(Math.max(0, state.speed ** 2 - state.climb ** 2));
  const heading = (state.heading ?? 0) * RAD;
  const [east, south] = [flat * Math.sin(heading), -flat * Math.cos(heading)];
  const velocity = turnInto(home, [0, 1, 2].map((i) => here.east[i]! * east + here.up[i]! * state.climb + here.south[i]! * south) as unknown as Vec3);
  const nose = turned(state.turn, [0, 1, 0]);
  return { n: 0, position: into(home, here.at), velocity, lean: [nose[0], nose[2]], swing: [0, 0], power: 0, mass: landing.start, burned: 0, lit: false, touch: null };
}

const clamp = (x: number, low: number, high: number): number => Math.min(high, Math.max(low, x));
export const noseOf = ([x, z]: readonly [number, number]): Vec3 => [x, Math.sqrt(Math.max(0, 1 - x * x - z * z)), z];
/** Degrees from upright. */
export const tiltOf = ([x, z]: readonly [number, number]): number => Math.asin(Math.min(1, Math.hypot(x, z))) / RAD;
/** Kilograms of propellant left. */
export const leftIn = (landing: Landing, fly: Fly): number => Math.max(0, fly.mass - landing.empty.value!);
/** Height above sea level: the ground bends away under a straight line. */
const heightOf = (field: Field, p: Vec3): number => p[1] + (p[0] * p[0] + p[2] * p[2]) / (2 * field.radius);
/** Metres from the lowest foot down to the deck. */
export const clearance = (field: Field, fly: Fly): number => {
  const { legs, foot, deck } = field.landing.stands;
  const across = Math.min(1, Math.hypot(...fly.lean));
  return fly.position[1] - (field.pivot + legs) * Math.sqrt(1 - across * across) - foot * across - deck;
};

/** Drag of a body falling engines first, by Mach number. Its fall below Mach 3 is read off how Super Heavy slowed. */
const DRAG = [[0, 0.8], [0.8, 0.9], [1, 1.05], [1.5, 1.1], [2, 1.17], [3, 1.38]] as const;
function dragOf(mach: number): number {
  for (let i = 1; i < DRAG.length; i++) {
    const [[a, low], [b, high]] = [DRAG[i - 1]!, DRAG[i]!];
    if (mach < b) return low + ((mach - a) / (b - a)) * (high - low);
  }
  return DRAG[DRAG.length - 1]![1];
}

/** What the air does to a craft at a height and a speed, as three areas times the push of the air, newtons: along it, and across it with the sine of the angle and with its square. */
function airOn({ landing }: Field, height: number, speed: number): { along: number; side: number; flat: number } {
  const air = standardAtmosphere(Math.max(0, height))!;
  const { base, flank, drag } = landing.body;
  const q = 0.5 * air.density * speed * speed;
  return { along: q * drag * base * dragOf(speed / air.speedOfSound), side: q * (2.5 * base + 50), flat: q * 0.72 * flank };
}

/** How hard a small lean pushes the craft to that side, metres a second squared for a whole radian. Below 0 the air is stronger than the engine, and the craft goes the other way. */
export function bite(field: Field, fly: Fly): number {
  const { landing } = field;
  const height = heightOf(field, fly.position);
  const air = airOn(field, height, sizeOf(fly.velocity));
  return (thrustAt(landing.engine, standardAtmosphere(Math.max(0, height))!.pressure, fly.power) + air.along - air.side) / fly.mass;
}

/** How fast it can be made to lean, and how soon it does, in a second. */
const TURN = 0.2;
const QUICK = 0.6;
/** How hard the computer brings it upright: held over, the reader's steering and this meet at about 13 degrees. */
const RIGHTS = 0.9;
/** Metres a second squared a radian at which steering has its whole effect. */
const GRIP = 6;
/** The speed the computer aims to touch down at, metres a second. */
const SOFT = 1.2;
/** The part of full power at which the computer lights the engine. */
const LIGHTS = 0.8;

/** The part of full power that would stop the craft just above the deck, if it burned from now on: over 1 it is too late. The air helps, and over the whole way down about half as much as it does now. */
export function needed(field: Field, fly: Fly): number {
  const { landing } = field;
  const down = -fly.velocity[1];
  const gap = Math.max(0.2, clearance(field, fly));
  const slow = down > SOFT ? (down * down - SOFT * SOFT) / (2 * gap) : 0;
  const air = airOn(field, heightOf(field, fly.position), Math.max(0, down)).along / 2;
  return Math.max(0, fly.mass * (slow + field.pull) - air) / thrustAt(landing.engine, 101_325) / noseOf(fly.lean)[1];
}

/** The power the computer asks for. */
function helped(field: Field, fly: Fly): number {
  const want = needed(field, fly);
  const least = field.landing.least.value!;
  if (fly.velocity[1] > 0.3 || clearance(field, fly) < 0) return 0;
  if (!fly.lit && want < LIGHTS) return 0;
  if (fly.lit && want < least * 0.9 && clearance(field, fly) > 25) return 0;
  return clamp(want, least, 1);
}

/** Moves the craft on by `h` seconds. The input is held for the whole step. */
export function advance(field: Field, fly: Fly, input: Input, help: Help, h = STEP): Fly {
  if (fly.touch) return fly;
  const { landing } = field;
  const least = landing.least.value!;
  const asked = input.power > 0 ? clamp(input.power, least, 1) : 0;
  const own = help.power ? helped(field, fly) : 0;
  const dry = leftIn(landing, fly) <= 0;
  const want = dry ? 0 : Math.max(asked, own);
  const power = dry ? 0 : fly.power + clamp(want - fly.power, -h / landing.spool, h / landing.spool);

  // the steering says where to push it. While the air is stronger than the engine, that takes a lean the other way
  const grip = clamp(bite(field, fly) / GRIP, -1, 1);
  const size = Math.max(1, Math.hypot(...input.steer));
  const swing = fly.swing.map((now, i) => {
    const wanted = (input.steer[i]! / size) * TURN * grip - (help.upright ? RIGHTS * fly.lean[i]! : 0);
    return now + clamp(wanted - now, -QUICK * h, QUICK * h);
  }) as [number, number];
  const lean = fly.lean.map((now, i) => now + swing[i]! * h) as [number, number];
  const over = Math.hypot(...lean) / 0.98;
  if (over > 1) [lean[0], lean[1]] = [lean[0] / over, lean[1] / over];

  const nose = noseOf(lean);
  const { spin, radius, pull } = field;
  const mass = Math.max(landing.empty.value!, fly.mass - massFlow(landing.engine, power) * h);
  const { position, velocity } = move({ t: 0, position: fly.position, velocity: fly.velocity }, h, (_, p, v) => {
    const height = heightOf(field, p);
    const down = pull * (radius / (radius + height)) ** 2;
    const push = power > 0 ? thrustAt(landing.engine, standardAtmosphere(Math.max(0, height))!.pressure, power) / mass : 0;
    // the pull is to the Earth's middle, and the turning Earth bends the way of what moves over it
    const a: [number, number, number] = [
      (-down * p[0]) / radius - 2 * (spin[1] * v[2] - spin[2] * v[1]) + nose[0] * push,
      -down - 2 * (spin[2] * v[0] - spin[0] * v[2]) + nose[1] * push,
      (-down * p[2]) / radius - 2 * (spin[0] * v[1] - spin[1] * v[0]) + nose[2] * push,
    ];
    const air: Vec3 = [v[0] - landing.wind[0], v[1] - landing.wind[1], v[2] - landing.wind[2]];
    const speed = sizeOf(air);
    if (speed < 0.01) return a;
    const force = airOn(field, height, speed);
    const c = dot(air, nose) / speed;
    const across = [0, 1, 2].map((i) => nose[i]! * c - air[i]! / speed) as unknown as Vec3;
    const side = (force.side * Math.abs(c) + force.flat * sizeOf(across)) / mass;
    for (let i = 0; i < 3; i++) a[i] = a[i]! + across[i]! * side - (nose[i]! * force.along * c) / mass;
    return a;
  }, "rk4");
  const next: Fly = { n: fly.n + 1, position, velocity, lean, swing, power, mass, burned: fly.burned + (power > 0 ? h : 0), lit: own > 0, touch: null };
  next.touch = touching(field, next);
  return next;
}

/** A place, metres east and south of the middle of the deck, as metres along the ship and to either side of it. */
const aboard = ({ along }: Field, east: number, south: number): [number, number] => [east * along[0] + south * along[1], Math.abs(south * along[0] - east * along[1])];
/** Whether a place is on the deck, between the walls at its ends, metres east and south of its middle. */
export function onDeck(field: Field, east: number, south: number): boolean {
  const [x, z] = aboard(field, east, south);
  const { clear } = field.landing.stands;
  return clear.some(([b, q], i) => {
    const [a, p] = clear[i - 1] ?? [b, 0];
    return x >= a && x <= b && z <= p + ((q - p) * (x - a)) / (b - a || 1);
  });
}
/** Whether a place is over any part of the ship. */
export function onShip(field: Field, east: number, south: number): boolean {
  const [x, z] = aboard(field, east, south);
  const [from, to, half] = field.landing.stands.hull;
  return (x >= from && x <= to && z <= half) || onDeck(field, east, south);
}

function touching(field: Field, fly: Fly): Touch | null {
  const gap = clearance(field, fly);
  const [x, y, z] = fly.position;
  if (gap > 0) return null;
  // beside the deck it goes on down to the water; it meets the deck only from above
  const ship = onShip(field, x, z) && gap > -3 - Math.max(0, -fly.velocity[1]) * 0.1;
  if (!ship && y - field.pivot > 0) return null;
  const [u, v, w] = fly.velocity;
  return { on: !ship ? "sea" : field.feet.every(([east, south]) => onDeck(field, x + east, z + south)) ? "deck" : "edge", speed: Math.hypot(u, v, w), down: Math.max(0, -v), side: Math.hypot(u, w), distance: Math.hypot(x, z), tilt: tiltOf(fly.lean), left: leftIn(field.landing, fly), burned: fly.burned };
}

const HELPED: Help = { upright: true, power: true };
const NOTHING: Input = { steer: [0, 0], power: 0 };

/** Where it comes down at its present course, metres east and south of the middle of the deck: if from now on nobody steers, it is brought upright, and it brakes in time. */
export function comesDown(field: Field, from: Fly): readonly [number, number] {
  let fly = from;
  for (let i = 0; i < 900 && !fly.touch && clearance(field, fly) > 0; i++) fly = advance(field, fly, NOTHING, HELPED, i > 30 && clearance(field, fly) > 200 ? 0.2 : 0.1);
  return [fly.position[0], fly.position[2]];
}
