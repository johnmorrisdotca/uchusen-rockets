// Flies a stage home by hand from where the stages part to where its landing begins: a point with a direction, moved in even steps, so that the same keys at the same steps always give the same flight. The Earth's pull, its turning, the air by height and the engines are the package's own physics, and the air holds the stage as it does in its landing. Pure.
// The heat at the middle of a blunt end is the formula of K. Sutton and R. A. Graves (NASA TR R-376, 1971), with their figure for air.
import { EARTH, metresToPlace, SPIN } from "../flightpath/earth.ts";
import { craftAt } from "../flightpath/state.ts";
import type { FlightPath } from "../flightpath/types.ts";
import { airOn, begin as beginLanding, type Fly as Landing } from "../land/fly.ts";
import { leastOf } from "../land/landings.ts";
import type { Field, Pair } from "../land/places.ts";
import { standardAtmosphere } from "../physics/atmosphere.ts";
import { gravityAt } from "../physics/gravity.ts";
import { step as move } from "../physics/propagate.ts";
import { type Engine, massFlow, thrustAt } from "../physics/rocket.ts";
import { addScaled, cross, dot, length, scale, sub, type Vec3 } from "../physics/vector.ts";
import { frameAt, into, outOf, turnInto } from "../replay/place.ts";
import type { Homeward } from "./stages.ts";

/** Seconds of one step. */
export const STEP = 1 / 30;

/** What the reader asks for. `steer` is where to push the stage: to the right of its way and further along it, up to 1 together. `power` is 0 (off) or a part of full power. `turn` turns it round, engines first: once asked it goes on by itself. */
export interface Input {
  steer: Pair;
  power: number;
  turn: boolean;
}

/** What the computer adds: it holds the engines' end into the air, or gives the power for the burn. With both it also turns the stage round. */
export interface Help {
  upright: boolean;
  power: boolean;
}

export type Loss = "hot" | "broke" | "bent";
export type End = "landing" | Loss;

export interface Fly {
  /** Steps since the stages parted. */
  n: number;
  /** Metres from the Earth's middle, in the frame that does not turn. */
  position: Vec3;
  velocity: Vec3;
  /** How far it still has to turn until its engines go first, radians: half a turn where the stages part. How fast it turns, and whether that has begun. */
  round: number;
  rate: number;
  turns: boolean;
  /** How far the nose leans away from the airflow, to the right of its way and up from it: the sine of the angle. */
  lean: Pair;
  power: number;
  mass: number;
  /** Seconds that the engines have burned. */
  burned: number;
  /** What the air does now: its push, pascals, the heat, watts a square metre, and how near that is to its end, where 1 is the end. */
  push: number;
  heat: number;
  strain: number;
  worst: { strain: number; push: number; heat: number };
  end: End | null;
}

/** The way home of one stage, and what the flight there needs of it. */
export interface Way {
  stage: Homeward;
  /** The landing at its end. */
  field: Field;
  engine: Engine;
  /** Seconds after liftoff that the stages part. */
  parted: number;
  /** The height at which its landing begins, metres, and for how many seconds of its speed there it drifts on: on the real path that ends over the place to land. */
  ends: number;
  drifts: number;
}

export const clamp = (x: number, low: number, high: number): number => Math.min(high, Math.max(low, x));
const unit = (a: Vec3): Vec3 => scale(a, 1 / (length(a) || 1));
/** The Earth turns under the still frame by this much. */
export const turnBack = (p: Vec3, t: number, way = -1): Vec3 => {
  const [c, s] = [Math.cos(SPIN * t), way * Math.sin(SPIN * t)];
  return [c * p[0] - s * p[1], s * p[0] + c * p[1], p[2]];
};
/** Seconds after liftoff. */
export const timeOf = ({ parted }: Way, fly: Fly): number => parted + fly.n * STEP;

export function wayOf(stage: Homeward, field: Field, path: FlightPath): Way {
  const { engine } = field.landing;
  const { position: [east, , south], velocity: [u, , v] } = beginLanding(field, path);
  const real = craftAt(path, field.landing.craft, path.tracks[field.landing.craft]!.t.at(-1)! - field.landing.from);
  return { stage, field, engine: { ...engine, thrust: engine.thrust * stage.engines.value! }, parted: path.parted, ends: real.height, drifts: -(east * u + south * v) / (u * u + v * v) };
}

export function begin({ stage, field, parted }: Way, path: FlightPath): Fly {
  const { latitude, longitude, height, speed, climb, heading } = craftAt(path, field.landing.craft, parted);
  const here = frameAt(latitude, longitude, height);
  const flat = Math.sqrt(speed ** 2 - climb ** 2);
  const way = (heading! * Math.PI) / 180;
  const position = turnBack(here.at, parted, 1);
  const over = sub(outOf(here, [flat * Math.sin(way), climb, -flat * Math.cos(way)]), here.at);
  const velocity = addScaled(turnBack(over, parted, 1), cross([0, 0, SPIN], position), 1);
  return { n: 0, position, velocity, round: Math.PI, rate: 0, turns: false, lean: [0, 0], power: 0, mass: stage.mass, burned: 0, push: 0, heat: 0, strain: 0, worst: { strain: 0, push: 0, heat: 0 }, end: null };
}

/** The way it moves through the air, and square to that: to its right, and up. */
export function axesAt(position: Vec3, wind: Vec3): { way: Vec3; right: Vec3; up: Vec3 } {
  const way = unit(wind);
  const right = unit(cross(way, position));
  return { way, right, up: cross(right, way) };
}

export const windOf = (position: Vec3, velocity: Vec3): Vec3 => sub(velocity, cross([0, 0, SPIN], position));

/** Where the nose points, in the still frame. It turns round over the top. */
export function noseOf({ position, velocity, round, lean }: Pick<Fly, "position" | "velocity" | "round" | "lean">): Vec3 {
  const { way, right, up } = axesAt(position, windOf(position, velocity));
  const back = Math.sqrt(Math.max(0, 1 - lean[0] ** 2 - lean[1] ** 2));
  const nose = addScaled(addScaled(scale(way, -back), right, lean[0]), up, lean[1]);
  return round ? unit(addScaled(scale(nose, Math.cos(round)), up, Math.sin(round))) : nose;
}

export const heightOf = (fly: Fly): number => metresToPlace(fly.position)[2];
export const speedOf = (fly: Fly): number => length(windOf(fly.position, fly.velocity));
export const leftIn = ({ field }: Way, fly: Fly): number => Math.max(0, fly.mass - field.landing.empty.value!);

/** The air is not felt over this height, metres. */
const AIR = 84_000;
/** Sutton and Graves, for air: watts, kilograms and metres. */
const HEATS = 1.74e-4;

/** What the air does to it at a height and a speed: its push, pascals, and the heat at the middle of its end, watts a square metre. */
export function airAt({ stage }: Way, height: number, speed: number): { push: number; heat: number } {
  const density = height < AIR ? standardAtmosphere(Math.max(0, height))!.density : 0;
  return { push: 0.5 * density * speed ** 2, heat: HEATS * Math.sqrt(density / stage.blunt) * speed ** 3 };
}

/** How fast it can be made to turn round, radians a second, and how soon it does, in a second. */
const [TURN, SOON] = [0.07, 0.012];
/** How fast the steering makes it lean, in a second, and how hard the computer brings it back into the airflow: held over, the two meet at about ten degrees. */
const [LEANS, RIGHTS] = [0.085, 0.5];

/** Newtons to the side for a small lean, for a whole radian: below 0 the air is stronger than the engines, and the stage goes the other way. */
function bite(way: Way, fly: Fly): number {
  const height = heightOf(fly);
  if (height > AIR) return fly.power * way.engine.thrust;
  const air = airOn(way.field, height, speedOf(fly));
  return thrustAt(way.engine, standardAtmosphere(Math.max(0, height))!.pressure, fly.power) + air.along - air.side;
}

/** Moves the stage on by `h` seconds. The input is held for the whole step. `own` is the power that the computer wants, for where it has that. */
export function advance(way: Way, fly: Fly, input: Input, help: Help, own: number, h = STEP): Fly {
  if (fly.end) return fly;
  const { stage, field, engine } = way;
  const { landing } = field;
  const turns = fly.turns || input.turn || (help.upright && help.power);
  const rate = turns ? clamp(Math.min(TURN, 0.12 * fly.round + 0.002) - fly.rate, -SOON * 4 * h, SOON * h) + fly.rate : 0;
  const round = Math.max(0, fly.round - rate * h);
  const dry = leftIn(way, fly) <= 0;
  const asked = Math.max(input.power, help.power ? own : 0);
  const want = dry || asked <= 0 ? 0 : clamp(asked, leastOf(landing), 1);
  const power = dry ? 0 : fly.power + clamp(want - fly.power, -h / landing.spool, h / landing.spool);
  // the steering says where to push it. While the air is stronger than the engines, that takes a lean the other way
  const sign = bite(way, fly) < 0 ? -1 : 1;
  const size = Math.max(1, Math.hypot(...input.steer));
  const lean = fly.lean.map((now, i) => clamp(now + ((input.steer[i]! / size) * LEANS * sign - (help.upright ? RIGHTS * now : 0)) * h, -0.7, 0.7)) as unknown as Pair;
  const mass = Math.max(landing.empty.value!, fly.mass - massFlow(engine, power) * h);

  const { position, velocity } = move({ t: 0, position: fly.position, velocity: fly.velocity }, h, (_, p, v) => {
    const height = metresToPlace(p)[2];
    const nose = noseOf({ position: p, velocity: v, round, lean });
    const thin = height > AIR;
    const pulled = addScaled(gravityAt(p, EARTH), nose, power > 0 ? thrustAt(engine, thin ? 0 : standardAtmosphere(Math.max(0, height))!.pressure, power) / mass : 0);
    if (thin) return pulled;
    const wind = windOf(p, v);
    const speed = length(wind);
    const force = airOn(field, height, speed);
    const c = dot(wind, nose) / speed;
    const across = addScaled(scale(nose, c), wind, -1 / speed);
    return addScaled(addScaled(pulled, across, (force.side * Math.abs(c) + force.flat * length(across)) / mass), nose, (-force.along * c) / mass);
  }, "rk4");

  const next: Fly = { ...fly, n: fly.n + 1, position, velocity, round, rate, turns, lean, power, mass, burned: fly.burned + (power > 0 ? h : 0) };
  const height = heightOf(next);
  const { push, heat } = airAt(way, height, speedOf(next));
  const { limits } = stage;
  const c = dot(noseOf(next), unit(windOf(position, velocity)));
  const strains = [heat / limits.heat, push / limits.push, (push * Math.sqrt(Math.max(0, 1 - c * c))) / limits.bend];
  const strain = Math.max(...strains);
  const { worst } = fly;
  next.push = push;
  next.heat = heat;
  next.strain = strain;
  next.worst = { strain: Math.max(worst.strain, strain), push: Math.max(worst.push, push), heat: Math.max(worst.heat, heat) };
  if (strain >= 1) next.end = (["hot", "broke", "bent"] as const)[strains.indexOf(strain)]!;
  else if (height <= way.ends) next.end = "landing";
  return next;
}

/** The start of its landing, as the stage comes to it. */
export function landingFrom(way: Way, fly: Fly, path: FlightPath): Landing {
  const { field } = way;
  const t = timeOf(way, fly);
  const near = (v: Vec3): Vec3 => turnInto(field.home, turnBack(v, t));
  const nose = near(noseOf(fly));
  return { ...beginLanding(field, path), position: into(field.home, turnBack(fly.position, t)), velocity: near(windOf(fly.position, fly.velocity)), lean: [nose[0], nose[2]], mass: fly.mass, power: 0 };
}
