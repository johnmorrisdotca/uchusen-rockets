// What a landing on the Moon begins with: the ground, the place and the state of the craft. Its numbers are read off the reports, or said to be worked out here. Pure but for the loading.
import type { Fly } from "../land/fly.ts";
import type { Landing } from "../land/landings.ts";
import { type Field, feetOf, type Open } from "../land/places.ts";
import { frameAt, RAD } from "../replay/place.ts";
import { type Ground, groundOf, heightAt, MOON_RADIUS, tallOf } from "./ground.ts";
import { EAGLE } from "./sheets.ts";

/** The Moon's pull at its surface, metres a second squared: its mass times the constant of gravity (4.9028 million million) over the square of its radius. */
export const PULL = 4.9028e12 / MOON_RADIUS ** 2;

/** Eagle as it was when its commander took over, 125 metres up (nasa-lm-descent, figures 23 to 25): its speed down and forwards, metres a second, and how far it leaned back, degrees. How far it still had to go is worked out from its speeds on the way, which the crew called out. */
export const START = { high: 125, east: 813, south: -40, down: 3, forward: 17.5, back: 5 } as const;
/** It stood turned 13 degrees to the left of due west (apollo-11-mission-report). */
const HEADING = -90 + 13;
/** The size of the hull that is drawn: its height over the engine's end and half its width, metres. */
export const SIZE = { height: 6.6, radius: 2.1 } as const;
/** How far up from the engine's end its middle of mass is, metres. No source read gives it for a craft so nearly empty: it is judged. */
const PIVOT = 2.6;

const cache = new Map<string, Promise<Ground>>();

/** The ground, unpacked once for every landing on a page. `assets` is the folder with this package's assets. */
export function loadGround(assets: string): Promise<Ground> {
  const url = `${assets}ground/tranquility.bin`;
  let ground = cache.get(url);
  if (!ground) {
    ground = fetch(url).then(async (got) => {
      if (!got.ok || !got.body) throw new Error(`${url}: ${got.status}`);
      return groundOf(new Uint8Array(await new Response(got.body.pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer()));
    });
    ground.catch(() => cache.delete(url));
    cache.set(url, ground);
  }
  return ground;
}

/** The place to land, on ground that is already there. */
export function moonField(landing: Landing, ground: Ground): Field {
  const stood = [0, Math.sin((HEADING * RAD) / 2), 0, Math.cos((HEADING * RAD) / 2)] as const;
  // the ground bends away from a straight line as the Moon does
  const high = (east: number, south: number): number => heightAt(ground, east, south) - (east * east + south * south) / (2 * MOON_RADIUS);
  const zero = high(0, 0);
  const { rise } = landing.stands as Open;
  return {
    landing,
    home: frameAt(EAGLE.latitude, EAGLE.longitude, 0),
    stood,
    feet: feetOf(landing.stands as Open, stood),
    pivot: PIVOT,
    along: [-1, 0],
    pull: PULL,
    spin: [0, 0, 0],
    radius: MOON_RADIUS,
    ground: { heightAt: (east, south) => high(east, south) - zero, rocks: ground.rocks.map((rock) => ({ ...rock, tall: tallOf(rock) })).filter(({ tall }) => tall > rise) },
  };
}

export function moonStart({ landing, pivot }: Field): Fly {
  const { high, east, south, down, forward, back } = START;
  const way = Math.hypot(east, south);
  const { legs } = landing.stands as Open;
  const weight = (landing.start * PULL) / landing.engine.thrust;
  return { n: 0, position: [east, high + pivot + legs, south], velocity: [(-forward * east) / way, -down, (-forward * south) / way], lean: [Math.sin(back * RAD), 0], swing: [0, 0], lie: 0, rise: 0, flips: false, power: weight, mass: landing.start, burned: 0, lit: false, pushed: 0, touch: null };
}
