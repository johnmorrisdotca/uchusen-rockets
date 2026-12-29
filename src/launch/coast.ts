// What becomes of a rocket that is out of propellant, or whose engine stopped too soon: all of it falls, whole and tumbling, until the air breaks it. Where it breaks follows from the limits that the flight itself has; how fast it tumbles is this package's own choice. Pure.
import { metresToPlace, SPIN } from "../flightpath/earth.ts";
import { atmosphereAt, EARTH_ATMOSPHERE } from "../physics/atmosphere.ts";
import { cross, length, sub, type Vec3 } from "../physics/vector.ts";
import { add, mix } from "../replay/place.ts";
import { hurried, kept } from "./breakup.ts";
import { type Fly, type Launch, massOf, STEP } from "./fly.ts";
import { type Falling, fallOn } from "./live.ts";

export interface Coast {
  /** The rocket at moments of its fall, from where it was lost. */
  falls: readonly Fly[];
  /** Seconds that the fall is shown in, and how many times faster than real its middle is. */
  shown: number;
  hurry: number;
  /** The air breaks it. If not, it is still going round the Earth after `LONGEST`. */
  breaks: boolean;
}

/** Seconds between two moments, high up and in the air, and the longest that is followed. */
const [FAR, NEAR, LONGEST] = [2, 0.2, 8_000];
/** Here the air begins, and below this a rocket breaks however slowly it falls, metres. */
const [AIR, THICK] = [150_000, 20_000];
/** A thing that tumbles meets the air with this part of its broad side. */
const BROAD = 2 / Math.PI;
/** Radians that it turns in a second on the screen. */
const TUMBLES = 0.12;
const [FASTER, SLOWER] = [1.5, 2] as const;

const pushOn = ({ position, velocity }: Falling, height: number): number => (height > AIR ? 0 : 0.5 * atmosphereAt(EARTH_ATMOSPHERE, Math.max(0, height)).density * length(sub(velocity, cross([0, 0, SPIN], position))) ** 2);

export function coastOf(launch: Launch, fly: Fly): Coast {
  const { body, limits } = launch.rocket;
  const area = (BROAD * body.flank) / massOf(launch, fly);
  const falls = [fly];
  let [now, t, breaks] = [fly, 0, false];
  while (t < LONGEST && !breaks) {
    const h = metresToPlace(now.position)[2] > AIR ? FAR : NEAR;
    const next = fallOn(now, area, h);
    const height = metresToPlace(next.position)[2];
    const strain = pushOn(next, height) / limits.bend;
    breaks = strain >= 1 || height < THICK;
    t += h;
    now = { ...now, ...next, n: fly.n + t / STEP, power: 0, strain, top: Math.max(now.top, height) };
    falls.push(now);
  }
  const shown = Math.min(t, 3 * Math.log10(Math.max(10, t)));
  return { falls, shown, hurry: (t - shown) / (kept(shown, [0, FASTER]) - kept(shown, [shown - SLOWER, shown]) || 1), breaks };
}

const passed = ({ shown, hurry }: Coast, s: number): number => hurried(hurry, s, [0, FASTER], [shown - SLOWER, shown]);

/** The rocket after so many seconds on the screen, and how many times faster than real that is shown. */
export function coastAt(coast: Coast, s: number): { fly: Fly; pace: number } {
  const { falls, shown } = coast;
  const until = Math.min(s, shown);
  const n = falls[0]!.n + passed(coast, until) / STEP;
  let [low, high] = [0, falls.length - 1];
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (falls[mid]!.n <= n) low = mid;
    else high = mid;
  }
  const [a, b] = [falls[low]!, falls[high]!];
  const part = Math.min(1, (n - a.n) / (b.n - a.n || 1));
  const between = (from: Vec3, to: Vec3): Vec3 => add(from, sub(to, from), part);
  return {
    fly: { ...a, n, position: between(a.position, b.position), velocity: between(a.velocity, b.velocity), tilt: falls[0]!.tilt + TUMBLES * until, strain: mix(a.strain, b.strain, part), top: mix(a.top, b.top, part) },
    pace: Math.max(1, Math.round((passed(coast, until + 0.05) - passed(coast, until - 0.05)) / 0.1)),
  };
}
