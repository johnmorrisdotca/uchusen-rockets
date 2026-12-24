// Flies a landing by hand: a point with a direction, moved in even steps, so that the same keys at the same steps always give the same landing. The Earth's pull and turning, the air by height and the engine are the package's own physics. Pure.
// The way the air holds a long body at any angle to it (a force along it, and two across it) is adapted from William Jacobs's Starship-Simulator (https://github.com/wjacobs20301/Starship-Simulator, src/sim/aero.ts), MIT licence, Copyright (c) 2026 William Jacobs (LICENSES/Starship-Simulator-MIT.txt).
// Changed: accelerations of a point, engines first only, and no turning forces of the air, the fins or the engine: how fast it can turn is this package's own choice.
import { RAD } from "../flightpath/earth.ts";
import { craftAt } from "../flightpath/state.ts";
import type { FlightPath } from "../flightpath/types.ts";
import { standardAtmosphere } from "../physics/atmosphere.ts";
import { step as move } from "../physics/propagate.ts";
import { massFlow, thrustAt } from "../physics/rocket.ts";
import type { Vec3 } from "../physics/vector.ts";
import { dot, ease, frameAt, into, sizeOf, turned, turnInto } from "../replay/place.ts";
import { givenAt, type Landing, leastOf } from "./landings.ts";
import { clearance, type Field, leftIn, meet, noseOf, type Pair, type Touch } from "./places.ts";

/** Seconds of one step. */
export const STEP = 1 / 60;

/** What the reader asks for. `steer` is to the east and to the south, up to 1 together: where to push the craft. `power` is 0 (off) or a part of full power. */
export interface Input {
  steer: readonly [east: number, south: number];
  power: number;
  /** Stands a ship up that lies flat. Once asked it goes on by itself. */
  stand?: boolean;
}

/** What the computer adds: it brings the craft upright, and gives the power to stop in time. With both it also stands a ship up. */
export interface Help {
  upright: boolean;
  power: boolean;
  /** Brings it upright, but leaves its sideways speed to the reader. */
  loose?: boolean;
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
  /** How far a ship still lies: radians, a quarter turn when it is flat and 0 once it stands. How fast it stands up, radians a second, and whether that has begun. */
  lie: number;
  rise: number;
  flips: boolean;
  /** The engine's power now, 0 to 1. */
  power: number;
  mass: number;
  /** Seconds that the engine has burned. */
  burned: number;
  /** The computer has its engine lit. */
  lit: boolean;
  /** Metres that the closing arms of a tower have pushed it to their middle. */
  pushed: number;
  /** Set once it has met the deck, the arms, the ground or the sea. */
  touch: Touch | null;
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
  const axis = turned(state.turn, landing.flip ? [0, 0, -1] : [0, 1, 0]);
  return { n: 0, position: into(home, here.at), velocity, lean: [axis[0], axis[2]], swing: [0, 0], lie: landing.flip ? Math.PI / 2 : 0, rise: 0, flips: false, power: 0, mass: landing.start, burned: 0, lit: false, pushed: 0, touch: null };
}

const clamp = (x: number, low: number, high: number): number => Math.min(high, Math.max(low, x));
/** Height above sea level: the ground bends away under a straight line. */
const heightOf = (field: Field, p: Vec3): number => p[1] + (p[0] * p[0] + p[2] * p[2]) / (2 * field.radius);
/** Drag of a body falling engines first, by Mach number. Its fall below Mach 3 is read off how Super Heavy slowed. */
const DRAG = [[0, 0.8], [0.8, 0.9], [1, 1.05], [1.5, 1.1], [2, 1.17], [3, 1.38], [3.6, 1.5], [6, 1.4], [25, 1.3]] as const;
function dragOf(mach: number): number {
  for (let i = 1; i < DRAG.length; i++) {
    const [[a, low], [b, high]] = [DRAG[i - 1]!, DRAG[i]!];
    if (mach < b) return low + ((mach - a) / (b - a)) * (high - low);
  }
  return DRAG[DRAG.length - 1]![1];
}

/** What the air does to a craft at a height and a speed, as three areas times the push of the air, newtons: along it, and across it with the sine of the angle and with its square. */
export function airOn({ landing }: Pick<Field, "landing">, height: number, speed: number): { along: number; side: number; flat: number } {
  const air = standardAtmosphere(Math.max(0, height))!;
  const { base, side, flank, drag } = landing.body;
  const q = 0.5 * air.density * speed * speed;
  return { along: q * drag * base * dragOf(speed / air.speedOfSound), side: q * side, flat: q * 0.72 * flank };
}

/** How hard a small lean pushes the craft to that side, metres a second squared for a whole radian. Below 0 the air is stronger than the engine, and the craft goes the other way. */
export function bite(field: Field, fly: Fly): number {
  const { landing } = field;
  const height = heightOf(field, fly.position);
  const air = airOn(field, height, sizeOf(fly.velocity));
  const engine = thrustAt(landing.engine, standardAtmosphere(Math.max(0, height))!.pressure, fly.power);
  return ((engine + air.along - air.side) * Math.cos(fly.lie) + air.flat * Math.sin(fly.lie)) / fly.mass;
}

/** How fast it can be made to lean, and how soon it does, in a second. */
const TURN = 0.2;
const QUICK = 0.6;
/** How hard the computer brings it upright: held over, the reader's steering and this meet at about 13 degrees. */
const RIGHTS = 0.9;
/** How hard the same help slows the sideways speed near a tower: metres a second squared for each metre a second, and the most it leans for it. */
const [STEADY, LEANS] = [0.45, 0.16];
/** Metres a second squared a radian at which steering has its whole effect. */
const GRIP = 6;
/** How fast a ship stands up at most, radians a second, how soon it does, in a second, and how it slows down near the end of that. */
const [RISE, SOON, LATE] = [0.35, 0.2, 0.8];
/** Under this it stands well enough for its engines to brake it, radians. */
export const STANDS = 0.5;
/** The speed the computer aims to touch down at, metres a second. */
const SOFT = 1.2;

/** The part of full power that would slow the craft to a pace over so many metres, if it burned from now on. The air helps, and over the whole way down about half as much as it does now. */
function brake(field: Field, fly: Fly, metres: number, pace: number): number {
  const down = -fly.velocity[1];
  const slow = down > pace ? (down * down - pace * pace) / (2 * metres) : 0;
  const air = airOn(field, heightOf(field, fly.position), Math.max(0, down)).along / 2;
  return Math.max(0, fly.mass * (slow + field.pull) - air) / thrustAt(field.landing.engine, 101_325) / Math.max(0.5, noseOf(field, fly)[1]);
}

/** The part of full power that would stop the craft just above the end: over 1 it is too late. */
export const needed = (field: Field, fly: Fly): number => brake(field, fly, Math.max(0.2, clearance(field, fly)), SOFT);

/** The power that brings it down in good time: what stops it, or what slows it before the last slow part where that is more. For a ship that does not stand yet, the power for its flip. */
export function wanted(field: Field, fly: Fly): number {
  if (fly.lie > STANDS) return field.landing.flip!.power;
  const { glides, slow: [over, pace] } = field.landing.brakes;
  if (glides) {
    // an engine that burns all the way: enough to hold it up, and as much more or less as brings it to its pace within a second or two
    const [last, more, most] = glides;
    const rate = Math.min(most, last + more * Math.max(0, clearance(field, fly)));
    const hold = (fly.mass * Math.max(0, field.pull + (-fly.velocity[1] - rate) / 1.5)) / field.landing.engine.thrust / Math.max(0.5, noseOf(field, fly)[1]);
    return Math.max(needed(field, fly), hold);
  }
  const above = clearance(field, fly) - over;
  return Math.max(needed(field, fly), over && above > 0 ? brake(field, fly, Math.max(40, above), pace) : 0);
}

/** The power the computer asks for. */
function helped(field: Field, fly: Fly): number {
  const want = wanted(field, fly);
  if (fly.lie > STANDS) return fly.flips ? want : 0;
  const least = leastOf(field.landing);
  if (field.landing.brakes.glides) return clamp(want, least, 1);
  const gap = clearance(field, fly);
  if (fly.velocity[1] > 0.3 || gap < 0) return 0;
  if (!fly.lit && want < field.landing.brakes.lights) return 0;
  if (fly.lit && want < least * 0.9 && gap > 25) return 0;
  return clamp(want, least, 1);
}

/** The computer stands a ship up only where it helps with everything. */
export const standsUp = (help: Help): boolean => help.upright && help.power;

/** Moves the craft on by `h` seconds. The input is held for the whole step. */
export function advance(field: Field, fly: Fly, input: Input, help: Help, h = STEP): Fly {
  if (fly.touch) return fly;
  const { landing } = field;
  const flips = fly.flips || Boolean(landing.flip && (input.stand || (standsUp(help) && clearance(field, fly) < landing.flip.at)));
  const rise = flips ? fly.rise + clamp(Math.min(RISE, LATE * fly.lie + 0.03) - fly.rise, -QUICK * h, SOON * h) : 0;
  const lie = Math.max(0, fly.lie - rise * h);
  const least = leastOf(landing);
  const asked = input.power > 0 ? clamp(input.power, least, 1) : 0;
  const own = help.power ? helped(field, fly) : 0;
  const dry = leftIn(landing, fly) <= 0;
  const want = dry ? 0 : givenAt(landing, Math.max(asked, own));
  const power = dry ? 0 : fly.power + clamp(want - fly.power, -h / landing.spool, h / landing.spool);

  // the steering says where to push it. While the air is stronger than the engine, that takes a lean the other way
  const push = bite(field, fly);
  const { steadies, grip: whole = GRIP, leans = LEANS } = landing.brakes;
  const grip = clamp(push / whole, -1, 1);
  const size = Math.max(1, Math.hypot(...input.steer));
  const steady = help.loose || !steadies ? 0 : (STEADY * ease(steadies, steadies * 0.75, clearance(field, fly))) / Math.max(whole, push);
  const swing = fly.swing.map((now, i) => {
    const upright = clamp(-fly.velocity[2 * i]! * steady, -leans, leans);
    const wanted = (input.steer[i]! / size) * TURN * grip - (help.upright ? RIGHTS * (fly.lean[i]! - upright) : 0);
    return now + clamp(wanted - now, -QUICK * h, QUICK * h);
  }) as [number, number];
  const lean = fly.lean.map((now, i) => now + swing[i]! * h) as [number, number];
  const over = Math.hypot(...lean) / 0.98;
  if (over > 1) [lean[0], lean[1]] = [lean[0] / over, lean[1] / over];

  const nose = noseOf(field, { lean, lie });
  const { along } = field;
  /** How far a ship that lies has rolled over its side, across the arms. */
  const roll = (lean[1] * along[0] - lean[0] * along[1]) * Math.sin(lie);
  const { spin, radius, pull } = field;
  const mass = Math.max(landing.empty.value!, fly.mass - massFlow(landing.engine, power) * h);
  const { position, velocity } = move({ t: 0, position: fly.position, velocity: fly.velocity }, h, (_, p, v) => {
    const height = heightOf(field, p);
    const down = pull * (radius / (radius + height)) ** 2;
    const drive = power > 0 ? thrustAt(landing.engine, standardAtmosphere(Math.max(0, height))!.pressure, power) / mass : 0;
    // the pull is to the Earth's middle, and the turning Earth bends the way of what moves over it
    const a: [number, number, number] = [
      (-down * p[0]) / radius - 2 * (spin[1] * v[2] - spin[2] * v[1]) + nose[0] * drive,
      -down - 2 * (spin[2] * v[0] - spin[0] * v[2]) + nose[1] * drive,
      (-down * p[2]) / radius - 2 * (spin[0] * v[1] - spin[1] * v[0]) + nose[2] * drive,
    ];
    const air: Vec3 = [v[0] - landing.wind[0], v[1] - landing.wind[1], v[2] - landing.wind[2]];
    const speed = sizeOf(air);
    if (speed < 0.01) return a;
    const force = airOn(field, height, speed);
    const c = dot(air, nose) / speed;
    const across = [0, 1, 2].map((i) => nose[i]! * c - air[i]! / speed) as unknown as Vec3;
    const flat = sizeOf(across);
    const side = (force.side * Math.abs(c) + force.flat * flat) / mass;
    for (let i = 0; i < 3; i++) a[i] = a[i]! + across[i]! * side - (nose[i]! * force.along * c) / mass;
    // the air pushes a ship that has rolled to that side
    a[0] -= (along[1] * roll * force.flat * flat * flat) / mass;
    a[2] += (along[0] * roll * force.flat * flat * flat) / mass;
    return a;
  }, "rk4");
  const next: Fly = { n: fly.n + 1, position, velocity, lean, swing, lie, rise, flips, power, mass, burned: fly.burned + (power > 0 ? h : 0), lit: own > 0, pushed: fly.pushed, touch: null };
  meet(field, next);
  return next;
}

const NOTHING: Input = { steer: [0, 0], power: 0 };

/** Where it comes down at its present course, metres east and south of the middle of the place to land: if from now on nobody steers, it is brought upright, and it brakes in time. `loose` is for a reader who has to take the sideways speed off alone. */
export function comesDown(given: Field, from: Fly, loose = false): Pair {
  const { landing } = given;
  const { stands } = landing;
  // the closing arms would push it to their middle, and so hide how far off it is
  const field: Field = stands.kind === "tower" ? { ...given, landing: { ...landing, stands: { ...stands, closes: [-8, -9] } } } : given;
  const help: Help = { upright: true, power: true, loose };
  let fly = from;
  const slow = Boolean(landing.brakes.glides);
  for (let i = 0; i < 900 && !fly.touch && clearance(field, fly) > 0; i++) fly = advance(field, fly, NOTHING, help, slow || (i > 30 && clearance(field, fly) > 200) ? 0.2 : 0.1);
  return [fly.position[0], fly.position[2]];
}
