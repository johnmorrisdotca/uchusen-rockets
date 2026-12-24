// What the computer would do with the rocket at this moment: where it would point the nose and how much power it would give. It flies with this where it helps, and the mark on the picture shows it where it does not. Pure.
import { EARTH, EQUATOR_M, RAD, SPIN } from "../flightpath/earth.ts";
import { massFlow } from "../physics/rocket.ts";
import { cross, dot, length, sub } from "../physics/vector.ts";
import { clamp, countOf, type Fly, groundSpeed, heightOf, type Launch, massOf, orbitOf, secondsOf, stageAt, stageOf, type Wish, waysAt } from "./fly.ts";

const GM = EARTH[0]!.gm;
/** The way up in the air: at each speed against the ground, metres a second, how far the nose leans, degrees. Chosen so that it keeps to the way it flies while the air is thick. */
const LEAN = [[60, 0], [100, 3], [200, 14], [300, 24], [450, 36], [700, 47], [1_000, 55], [1_500, 62], [2_300, 67]] as const;
/** Less power than all while the air pushes harder than this, pascals, and the least that it goes down to there. */
const [EASES, EASED] = [28_000, 0.62];

const between = (table: readonly (readonly [number, number])[], at: number): number => {
  const k = table.findIndex(([x]) => at < x);
  if (k === 0) return table[0]![1];
  if (k < 0) return table[table.length - 1]![1];
  const [[a, low], [b, high]] = [table[k - 1]!, table[k]!];
  return low + ((at - a) / (b - a)) * (high - low);
};

/** The speed of a round orbit at a height over the equator's radius, metres a second. */
export const roundAt = (height: number): number => Math.sqrt(GM / (EQUATOR_M + height));

/** Seconds that the second stage still has to burn to be as fast as an orbit asks. For a rocket from parts it is all the stages from this one up. */
export function secondsToGo(launch: Launch, fly: Fly): number {
  const { rocket: { own, second, orbit } } = launch;
  if (own) return steer(launch, fly).seconds;
  const { along } = waysAt(launch, fly.position);
  const missing = Math.max(0, roundAt(orbit.aims) - dot(fly.velocity, along));
  const { exhaustSpeed, thrust } = second.engine;
  return (massOf(launch, { ...fly, stage: 2 }) * exhaustSpeed * (1 - Math.exp(-missing / exhaustSpeed))) / thrust;
}

/** Seconds of one look ahead, and how often it looks: the way it leans changes how long it burns. */
const [AHEAD, LOOKS] = [6, 4];

/**
 * How a rocket from parts goes on once it is out of the air: the part of its push that goes up changes evenly from now to the end, so that it comes level at the height of the orbit when it is fast enough. The two numbers of that line come from adding up the push of every stage left, the pull, and what the speed along the Earth takes from it. A weak last stage is thrown high by those under it in this way, because it cannot hold itself up.
 */
function steer(launch: Launch, fly: Fly): { up: number; seconds: number } {
  const { rocket } = launch;
  const { up, along } = waysAt(launch, fly.position);
  const [climb, flat] = [dot(fly.velocity, up), dot(fly.velocity, along)];
  const r = length(fly.position);
  const round = roundAt(rocket.orbit.aims);
  let [a, b, t] = [0.3, 0, 0];
  for (let look = 0; look < LOOKS; look++) {
    let [speed, pushed, pushedT, pushedTT, pulled, pulledT] = [flat, 0, 0, 0, 0, 0];
    t = 0;
    const step = (push: number, h: number): void => {
      const [m, sine] = [t + h / 2, clamp(a + b * (t + h / 2), -0.9, 0.9)];
      const pull = GM / r ** 2 - speed ** 2 / r;
      pushed += push * h;
      pushedT += push * m * h;
      pushedTT += push * m * m * h;
      pulled += pull * h;
      pulledT += pull * m * h;
      speed += push * Math.sqrt(1 - sine * sine) * h;
      t += h;
    };
    // the boosters that still burn beside the first stage, and what it burns meanwhile
    let burned = 0;
    for (const [i, { left, out }] of (fly.sides ?? []).entries()) {
      if (out !== null) continue;
      const { stage: { engine }, count } = rocket.sides![i]!;
      const [flow, own] = [massFlow(engine), fly.power * massFlow(rocket.first.engine)];
      const lasts = Math.min(left / flow, own ? (fly.left[0] - burned) / own : 1e9);
      const mass = massOf(launch, fly) - burned;
      for (let s = 0; s < lasts && speed < round; s += AHEAD) step((count * engine.thrust + fly.power * rocket.first.engine.thrust) / (mass - (count * flow + own) * Math.min(lasts, s + AHEAD / 2)), Math.min(AHEAD, lasts - s));
      burned += own * lasts;
    }
    for (let k = fly.stage; speed < round && k <= countOf(rocket); k++) {
      const { engine } = stageAt(rocket, k);
      const flow = massFlow(engine);
      const left = fly.left[k - 1]! - (k === 1 ? burned : 0);
      const mass = massOf(launch, { ...fly, stage: k, sides: undefined }) - (k === 1 ? burned : 0);
      const lasts = left / flow;
      if (k > fly.stage) step(0, rocket.coasts.value!);
      for (let s = 0; s < lasts && speed < round; s += AHEAD) {
        const push = engine.thrust / (mass - flow * Math.min(lasts, s + AHEAD / 2));
        // the last of it only until it is fast enough
        step(push, Math.min(AHEAD, lasts - s, (round - speed) / push + 0.01));
      }
    }
    const [climbs, rises] = [pulled - climb, rocket.orbit.aims - (r - EQUATOR_M) - climb * t + (t * pulled - pulledT)];
    const [c, d] = [t * pushed - pushedT, t * pushedT - pushedTT];
    const whole = pushed * d - pushedT * c;
    // too near the end for a line: it only levels off
    if (t < 12 || Math.abs(whole) < 1e-6) [a, b] = [climbs / Math.max(1, pushed), 0];
    else [a, b] = [(climbs * d - pushedT * rises) / whole, (pushed * rises - c * climbs) / whole];
  }
  return { up: clamp(a, -0.5, 0.95), seconds: t };
}

/** A rocket from parts is held near the way it flies while the air can bend it: up to this part of what breaks it. */
const BENDS = 0.3;
/** Over this height, metres, the air is too thin to matter, and the nose goes where the orbit asks. */
const CLEAR = 45_000;

/** The way up in the air for a rocket from parts: the same table of speeds, but never far from the way it flies. */
function leanOf(launch: Launch, fly: Fly): number {
  const { up, along } = waysAt(launch, fly.position);
  const over = sub(fly.velocity, cross([0, 0, SPIN], fly.position));
  const way = Math.atan2(dot(over, along), dot(over, up));
  const off = Math.asin(Math.min(1, (BENDS * launch.rocket.limits.bend) / Math.max(1, fly.push)));
  return clamp(between(LEAN, groundSpeed(fly)) * RAD, way - off, way + off);
}

/** The first stage saves its propellant while boosters with liquid propellants lift it. */
const savesOf = ({ rocket }: Launch, fly: Fly): boolean => secondsOf(fly) > 30 && Boolean(fly.sides?.some(({ out }, i) => out === null && !rocket.sides![i]!.stage.solid));

export function wishAt(launch: Launch, fly: Fly): Wish {
  const { rocket } = launch;
  const eased = fly.push > EASES ? clamp(1 - (fly.push - EASES) / 9_000, EASED, 1) : 1;
  if (rocket.own && (heightOf(fly) < CLEAR || fly.push > 1_500)) {
    return { tilt: leanOf(launch, fly), power: savesOf(launch, fly) ? stageOf(launch, fly).least.value! : eased, sides: eased };
  }
  if (fly.stage === 1 && !rocket.own) {
    const power = eased;
    return { tilt: between(LEAN, groundSpeed(fly)) * RAD, power };
  }
  const { low } = orbitOf(fly);
  const power = low >= rocket.orbit.least + 25_000 ? 0 : savesOf(launch, fly) ? stageOf(launch, fly).least.value! : 1;
  if (rocket.own) return { tilt: Math.PI / 2 - Math.asin(steer(launch, fly).up), power };
  const { up, along } = waysAt(launch, fly.position);
  const [climb, flat] = [dot(fly.velocity, up), dot(fly.velocity, along)];
  const r = length(fly.position);
  const height = r - EQUATOR_M;
  // to be at the right height, and no longer climbing, when it is fast enough: the climb it needs falls evenly to nothing
  const togo = Math.max(20, secondsToGo(launch, fly));
  const need = (6 * (rocket.orbit.aims - height)) / togo ** 2 - (4 * climb) / togo;
  const heavy = GM / r ** 2 - flat ** 2 / r;
  const drive = stageOf(launch, fly).engine.thrust / massOf(launch, fly);
  const rise = Math.asin(clamp((need + heavy) / drive, -0.5, 0.85));
  return { tilt: Math.PI / 2 - rise, power };
}
