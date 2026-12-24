// Where a landing ends: the deck of a drone ship, the arms of a launch tower, or open ground. How far it still is to there, and what the craft meets. Pure.
import { curvature, EARTH, RAD, SPIN } from "../flightpath/earth.ts";
import { craftAt } from "../flightpath/state.ts";
import type { FlightPath } from "../flightpath/types.ts";
import { gravityAt } from "../physics/gravity.ts";
import type { Vec3 } from "../physics/vector.ts";
import { dot, ease, type Frame, frameAt, turned, turnInto } from "../replay/place.ts";
import type { Fly } from "./fly.ts";
import type { Landing, Open, Tower } from "./landings.ts";

export type { Open };

export type Pair = readonly [number, number];

export interface Touch {
  /** On the deck, or with a foot over its side; in the arms; on open ground; against an arm, the tower, what stands at the ends of a deck or a block; or beside it all, in the sea or on the ground. */
  on: "deck" | "edge" | "arms" | "open" | "struck" | "sea" | "ground";
  /** Metres a second: all of it, downwards, and sideways. */
  speed: number;
  down: number;
  side: number;
  /** Metres from the middle of the deck. In the arms: how far from their middle the catch pins met them, with what the arms had to push. */
  distance: number;
  /** Degrees from upright. On open ground, how it leaned or how it stands there, whichever is more. */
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
  /** Where its feet are when it stands on a deck, metres east and south of its middle. */
  feet: readonly Pair[];
  /** Which way the deck's length lies, or the arms point, away from their tower: a unit vector, east and south. */
  along: Pair;
  /** The pull at sea level there, less what the Earth's turning takes off, metres a second squared. */
  pull: number;
  /** The Earth's turning in the place's own axes, radians a second. */
  spin: Vec3;
  radius: number;
  /** Open ground: how high it is at a place, metres east and south of the middle, and the blocks on it. */
  ground?: { heightAt: (east: number, south: number) => number; rocks: readonly Block[] };
}

/** A block on open ground: where it is, how wide and how high, metres. */
export interface Block {
  east: number;
  south: number;
  wide: number;
  tall: number;
}

/** Where the feet are when it stands, metres east and south of its middle. */
export const feetOf = ({ foot, round }: { foot: number; round: readonly number[] }, turn: Field["stood"]): Pair[] => round.map((az) => turned(turn, [foot * Math.sin(az * RAD), 0, foot * Math.cos(az * RAD)])).map(([east, , south]) => [east, south]);

export function fieldOf(landing: Landing, path: FlightPath, along: Pair): Field {
  const track = path.tracks[landing.craft]!;
  const last = craftAt(path, landing.craft, track.t[track.t.length - 1]!);
  const home = frameAt(last.latitude, last.longitude, 0);
  const out = Math.hypot(home.at[0], home.at[1]);
  const pull = -dot(gravityAt(home.at, EARTH), home.up) - SPIN * SPIN * out * Math.cos(last.latitude * RAD);
  const { stands } = landing;
  const feet = stands.kind === "tower" ? [] : feetOf(stands, [...last.turn]);
  return { landing, home, stood: [...last.turn], feet, pivot: track.pivot, along, pull, spin: turnInto(home, [0, 0, SPIN]), radius: curvature(last.latitude * RAD)[0] };
}

/** Which way the arms of the tower that a rocket left from point, away from it: the rocket's tiles face that way on the pad. */
export function awayFromTower(path: FlightPath): Pair {
  const [east, , south] = turned(craftAt(path, "stack", 0).turn, [0, 0, 1]);
  const size = Math.hypot(east, south);
  return [east / size, south / size];
}

/** The way of a craft's own axis when it stands: a ship that lies flat has its back there. */
export const axisOf = ([x, z]: Pair): Vec3 => [x, Math.sqrt(Math.max(0, 1 - x * x - z * z)), z];
/** Where the nose points. A ship that lies flat has it out over the arms, away from the tower, and leans as one piece. */
export function noseOf({ along: [east, south] }: Field, { lean, lie }: Pick<Fly, "lean" | "lie">): Vec3 {
  const up = axisOf(lean);
  if (!lie) return up;
  const [c, s] = [Math.cos(lie), Math.sin(lie)];
  const k = (up[0] * east + up[2] * south) / (1 + up[1]);
  return [up[0] * c + (east - up[0] * k) * s, up[1] * c - (1 + up[1]) * k * s, up[2] * c + (south - up[2] * k) * s];
}
/** The shortest turn from upright to a direction, after another turn. */
export function upTo([x, y, z]: Vec3, [p, q, r, s]: Field["stood"]): Field["stood"] {
  const size = Math.hypot(z, x, 1 + y);
  const [a, b, c] = [z / size, -x / size, (1 + y) / size];
  return [c * p + a * s - b * q, c * q + b * p - a * r, c * r + b * s + a * q, c * s - a * p - b * r];
}
/** How the craft is turned, from the axes it is drawn in. */
export const turnOf = ({ along: [east, south], stood }: Field, { lean, lie }: Pick<Fly, "lean" | "lie">): Field["stood"] => upTo(axisOf(lean), upTo([east * Math.sin(lie), Math.cos(lie), south * Math.sin(lie)], stood));
/** Degrees from upright. */
export function tiltOf(field: Field, fly: Pick<Fly, "lean" | "lie">): number {
  const [x, up, z] = noseOf(field, fly);
  return Math.atan2(Math.hypot(x, z), up) / RAD;
}
/** Kilograms of propellant left. */
export const leftIn = (landing: Landing, fly: Fly): number => Math.max(0, fly.mass - landing.empty.value!);

/** Metres still to go down: from the lowest foot to the deck, or from the catch pins to the rails of the arms. */
export function clearance(field: Field, fly: Fly): number {
  const { landing: { stands }, pivot } = field;
  const [x, up, z] = noseOf(field, fly);
  if (stands.kind === "tower") return fly.position[1] + (stands.pins - pivot) * up - stands.rails;
  if (stands.kind === "ground") {
    const [at, high, to] = [fly.position[0] - (pivot + stands.legs) * x, fly.position[1] - (pivot + stands.legs) * up, fly.position[2] - (pivot + stands.legs) * z];
    return Math.min(...field.feet.map(([east, south]) => high - east * x - south * z - field.ground!.heightAt(at + east, to + south)));
  }
  return fly.position[1] - (pivot + stands.legs) * up - stands.foot * Math.hypot(x, z) - stands.deck;
}

/** How a craft stands on open ground at a place: which way its nose leans, as the ground slopes under its feet, how many degrees that is, and how high the tracked point then is. */
export function standsAt({ feet, ground, pivot, landing: { stands } }: Field, east: number, south: number): { lean: Pair; tilt: number; high: number } {
  const heights = feet.map(([x, z]) => ground!.heightAt(east + x, south + z));
  const slope = (i: 0 | 1): number => feet.reduce((sum, foot, k) => sum + foot[i] * heights[k]!, 0) / feet.reduce((sum, foot) => sum + foot[i] ** 2, 0);
  const [x, z] = [slope(0), slope(1)];
  const size = Math.hypot(1, x, z);
  return { lean: [-x / size, -z / size], tilt: Math.atan(Math.hypot(x, z)) / RAD, high: heights.reduce((sum, one) => sum + one, 0) / heights.length + (pivot + (stands as Open).legs) / size };
}

/** A block at a place that is too high to stand over, or under a foot. */
export const blockAt = ({ ground, landing: { stands } }: Field, east: number, south: number): Block | undefined => (stands.kind === "ground" ? ground!.rocks.find((one) => Math.hypot(one.east - east, one.south - south) < stands.foot + one.wide / 2) : undefined);

/** How high the tracked point is over the sea when the craft has come to rest. */
export const restOf = (field: Field, [x, , z]: Vec3 = [0, 0, 0]): number => {
  const { landing: { stands }, pivot } = field;
  return stands.kind === "tower" ? stands.rails - stands.pins + pivot : stands.kind === "ground" ? standsAt(field, x, z).high : stands.deck + stands.legs + pivot;
};

/** A place, metres east and south of the middle, as metres along the deck or the arms and across them. */
export const split = ({ along }: Field, east: number, south: number): [number, number] => [east * along[0] + south * along[1], south * along[0] - east * along[1]];

/** Whether a place is on the deck, between the walls at its ends, metres east and south of its middle. */
export function onDeck(field: Field, east: number, south: number): boolean {
  const { stands } = field.landing;
  if (stands.kind !== "deck") return false;
  const [x, across] = split(field, east, south);
  return stands.clear.some(([b, q], i) => {
    const [a, p] = stands.clear[i - 1] ?? [b, 0];
    return x >= a && x <= b && Math.abs(across) <= p + ((q - p) * (x - a)) / (b - a || 1);
  });
}

/** Whether a place is over any part of the ship. */
export function onShip(field: Field, east: number, south: number): boolean {
  const { stands } = field.landing;
  if (stands.kind !== "deck") return false;
  const [x, across] = split(field, east, south);
  const [from, to, half] = stands.hull;
  return (x >= from && x <= to && Math.abs(across) <= half) || onDeck(field, east, south);
}

/** What stands at the ends of a deck, at a place: how high it reaches over the deck, and how far that place is behind its face, along the ship. Nothing on the free deck or beside the ship. */
export function wallAt(field: Field, east: number, south: number): readonly [high: number, behind: number] {
  const { stands } = field.landing;
  if (stands.kind !== "deck" || !onShip(field, east, south) || onDeck(field, east, south)) return [0, 0];
  const [x, across] = split(field, east, south);
  const outline = x > 0 ? stands.clear : [...stands.clear].reverse();
  // the free deck goes on to here at this distance from its middle line
  const off = Math.min(Math.abs(across), Math.max(...outline.map(([, half]) => half)));
  const face = outline.reduce((far, [b, q], i) => {
    const [a, p] = outline[i - 1] ?? [b, q];
    return q >= off ? b : p > off ? a + ((b - a) * (p - off)) / (p - q) : far;
  }, 0);
  // a hull that is wider than its free deck has only a low edge beside it
  if ((x - face) * x <= 0) return [0, 0];
  const [from, to, high] = stands.house ?? [0, 0, 0];
  return x > from && x < to ? [high, x > 0 ? x - from : x - to] : [stands.ends[x > 0 ? 1 : 0], x - face];
}

/** How far the arms have closed, 0 to 1: the computer closes them while the pins come down the last metres to the rails. */
export function closedAt(field: Field, fly: Fly): number {
  const { stands } = field.landing;
  if (stands.kind !== "tower") return 0;
  const [along, across] = pinsAt(field, stands, fly);
  const gap = clearance(field, fly);
  const between = gap > -2 && along <= stands.reach && Math.abs(across) < roomAt(stands, along, 0);
  return between ? ease(stands.closes[0], stands.closes[1], gap) : 0;
}

/** How far the craft can be to either side between the arms, that far along them. */
export const roomAt = ({ hinge, open }: Tower, along: number, closed: number): number => Math.max(0, along + hinge) * Math.tan((1 - closed) * open * RAD);

/** Where the middle between the catch pins is, metres along the arms and across them. */
const pinsAt = (field: Field, { pins }: Tower, fly: Fly): [number, number] => {
  const [east, , south] = noseOf(field, fly);
  return split(field, fly.position[0] + east * (pins - field.pivot), fly.position[2] + south * (pins - field.pivot));
};

const touchOf = (field: Field, fly: Fly, on: Touch["on"], distance: number): Touch => {
  const [u, v, w] = fly.velocity;
  return { on, speed: Math.hypot(u, v, w), down: Math.max(0, -v), side: Math.hypot(u, w), distance, tilt: tiltOf(field, fly), left: leftIn(field.landing, fly), burned: fly.burned };
};

/** Sideways against an arm faster than this, metres a second, or this far into it, metres, is a blow. No source gives a limit. */
const [BLOW, DEEP] = [2, 0.5];
/** How wide an arm is, metres. */
const ARM = 2;

/** What the craft meets where it is now: it is held, pushed or stopped by it. */
export function meet(field: Field, fly: Fly): void {
  const { stands } = field.landing;
  const [x, y, z] = fly.position;
  const gap = clearance(field, fly);
  if (stands.kind === "ground") {
    // what it needs to clear a block is what the block has over the highest that its legs can stand over
    const block = gap < 3 ? blockAt(field, x, z) : undefined;
    if (gap > (block ? block.tall - stands.rise : 0)) return;
    fly.touch = touchOf(field, fly, block ? "struck" : "open", Math.hypot(x, z));
    fly.touch.tilt = Math.max(fly.touch.tilt, standsAt(field, x, z).tilt);
    return;
  }
  if (stands.kind === "deck") {
    if (gap > Math.max(...stands.ends, stands.house?.[2] ?? 0)) return;
    const wall = Math.max(...field.feet.map(([east, south]) => wallAt(field, x + east, z + south)[0]));
    if (gap > wall) return;
    // beside the deck it goes on down to the water; it meets the deck only from above
    const ship = (wall > 0 || onShip(field, x, z)) && gap > -3 - Math.max(0, -fly.velocity[1]) * 0.1;
    if (!ship && y - field.pivot > 0) return;
    const on = !ship ? "sea" : wall > 0 ? "struck" : field.feet.every(([east, south]) => onDeck(field, x + east, z + south)) ? "deck" : "edge";
    fly.touch = touchOf(field, fly, on, Math.hypot(x, z));
    return;
  }

  const { rails, pins, hull, hinge, reach, wall, mount, tall } = stands;
  const nose = noseOf(field, fly);
  const [foot, top] = [y - field.pivot * nose[1], y + (tall - field.pivot) * nose[1]];
  if (Math.min(foot, top) > wall[2]) return;
  /** A place on the craft's own axis, metres from the tracked point towards the nose: how high it is, and how far along the arms and across them. */
  const axis = (from: number) => [y + nose[1] * from, ...split(field, x + nose[0] * from, z + nose[2] * from)] as const;
  // still more lying than standing, it can only strike the arms
  const lying = nose[1] < 0.5;
  const [, along, across] = axis(lying ? 0 : (rails - y) / nose[1]);
  let struck = [0, 0.25, 0.5, 0.75, 1].some((part) => {
    const [high, a, b] = axis(part * tall - field.pivot);
    if (high > wall[2]) return false;
    return (a < hull - wall[0] && a > -wall[0] - 2 * wall[1] - hull && Math.abs(b) < wall[1] + hull) || (lying && Math.abs(high - rails) < hull && a > -hinge && a < reach && Math.abs(b) < 2 * hull + roomAt(stands, a, 0));
  });
  const over = Math.abs(across) - roomAt(stands, along, closedAt(field, fly));
  if (!lying && foot < rails && top > rails && along > -hinge && along < reach + ARM && over > 0 && over < 2 * hull + ARM) {
    const way = Math.sign(across);
    const [, east, , south] = [0, -field.along[1] * way, 0, field.along[0] * way];
    const out = fly.velocity[0] * east + fly.velocity[2] * south;
    if (over > DEEP || out > BLOW) struck = true;
    else {
      // the arm stops it from leaning further that way and stands it up again, and takes it along towards the middle
      const less = ([a, b]: Pair, by: number): Pair => [a - east * by, b - south * by];
      const above = pins - field.pivot;
      const turns = Math.min(Math.max(0, fly.lean[0] * east + fly.lean[1] * south), over / above);
      const moves = over - turns * above;
      fly.lean = less(fly.lean, turns);
      fly.swing = less(fly.swing, Math.max(0, fly.swing[0] * east + fly.swing[1] * south));
      fly.pushed += moves;
      fly.position = [x - east * moves, y, z - south * moves];
      if (out > 0) fly.velocity = [fly.velocity[0] - east * out, fly.velocity[1], fly.velocity[2] - south * out];
    }
  }
  const off = Math.hypot(along, Math.abs(across) + fly.pushed);
  const [, ...under] = axis(-field.pivot);
  const floor = Math.hypot(...under) < mount[0] + hull ? mount[1] : 0;
  if (struck) fly.touch = touchOf(field, fly, "struck", off);
  else if (!lying && gap <= 0 && gap > -1 - Math.max(0, -fly.velocity[1]) * 0.1 && along <= reach && over < DEEP) fly.touch = touchOf(field, fly, "arms", off);
  else if (Math.min(foot, top) <= floor) fly.touch = touchOf(field, fly, "ground", off);
}
