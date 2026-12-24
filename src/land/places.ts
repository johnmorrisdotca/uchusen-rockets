// Where a landing ends: the deck of a drone ship, or the arms of a launch tower. How far it still is to there, and what the craft meets. Pure.
import { curvature, EARTH, RAD, SPIN } from "../flightpath/earth.ts";
import { craftAt } from "../flightpath/state.ts";
import type { FlightPath } from "../flightpath/types.ts";
import { gravityAt } from "../physics/gravity.ts";
import type { Vec3 } from "../physics/vector.ts";
import { dot, ease, type Frame, frameAt, turned, turnInto } from "../replay/place.ts";
import type { Fly } from "./fly.ts";
import type { Landing, Tower } from "./landings.ts";

export type Pair = readonly [number, number];

export interface Touch {
  /** On the deck, or with a foot over its side; in the arms, or against one of them or the tower; or beside it all, in the sea or on the ground. */
  on: "deck" | "edge" | "arms" | "struck" | "sea" | "ground";
  /** Metres a second: all of it, downwards, and sideways. */
  speed: number;
  down: number;
  side: number;
  /** Metres from the middle of the deck. In the arms: how far from their middle the catch pins met them, with what the arms had to push. */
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
  /** Where its feet are when it stands on a deck, metres east and south of its middle. */
  feet: readonly Pair[];
  /** Which way the deck's length lies, or the arms point, away from their tower: a unit vector, east and south. */
  along: Pair;
  /** The pull at sea level there, less what the Earth's turning takes off, metres a second squared. */
  pull: number;
  /** The Earth's turning in the place's own axes, radians a second. */
  spin: Vec3;
  radius: number;
}

export function fieldOf(landing: Landing, path: FlightPath, along: Pair): Field {
  const track = path.tracks[landing.craft]!;
  const last = craftAt(path, landing.craft, track.t[track.t.length - 1]!);
  const home = frameAt(last.latitude, last.longitude, 0);
  const out = Math.hypot(home.at[0], home.at[1]);
  const pull = -dot(gravityAt(home.at, EARTH), home.up) - SPIN * SPIN * out * Math.cos(last.latitude * RAD);
  const { stands } = landing;
  const feet = stands.kind === "tower" ? [] : [45, 135, 225, 315].map((az) => turned(last.turn, [stands.foot * Math.sin(az * RAD), 0, stands.foot * Math.cos(az * RAD)])).map(([east, , south]) => [east, south] as const);
  return { landing, home, stood: [...last.turn], feet, pivot: track.pivot, along, pull, spin: turnInto(home, [0, 0, SPIN]), radius: curvature(last.latitude * RAD)[0] };
}

/** Which way the arms of the tower that a rocket left from point, away from it: the rocket's tiles face that way on the pad. */
export function awayFromTower(path: FlightPath): Pair {
  const [east, , south] = turned(craftAt(path, "stack", 0).turn, [0, 0, 1]);
  const size = Math.hypot(east, south);
  return [east / size, south / size];
}

export const noseOf = ([x, z]: Pair): Vec3 => [x, Math.sqrt(Math.max(0, 1 - x * x - z * z)), z];
/** Degrees from upright. */
export const tiltOf = ([x, z]: Pair): number => Math.asin(Math.min(1, Math.hypot(x, z))) / RAD;
/** Kilograms of propellant left. */
export const leftIn = (landing: Landing, fly: Fly): number => Math.max(0, fly.mass - landing.empty.value!);

/** Metres still to go down: from the lowest foot to the deck, or from the catch pins to the rails of the arms. */
export function clearance({ landing: { stands }, pivot }: Field, fly: Fly): number {
  const across = Math.min(1, Math.hypot(...fly.lean));
  const up = Math.sqrt(1 - across * across);
  if (stands.kind === "tower") return fly.position[1] + (stands.pins - pivot) * up - stands.rails;
  return fly.position[1] - (pivot + stands.legs) * up - stands.foot * across - stands.deck;
}

/** How high the tracked point is over the sea when the craft has come to rest. */
export const restOf = ({ landing: { stands }, pivot }: Field): number => (stands.kind === "tower" ? stands.rails - stands.pins + pivot : stands.deck + stands.legs + pivot);

/** A place, metres east and south of the middle, as metres along the deck or the arms and across them. */
export const split = ({ along }: Field, east: number, south: number): [number, number] => [east * along[0] + south * along[1], south * along[0] - east * along[1]];

/** Whether a place is on the deck, between the walls at its ends, metres east and south of its middle. */
export function onDeck(field: Field, east: number, south: number): boolean {
  const { stands } = field.landing;
  if (stands.kind === "tower") return false;
  const [x, across] = split(field, east, south);
  return stands.clear.some(([b, q], i) => {
    const [a, p] = stands.clear[i - 1] ?? [b, 0];
    return x >= a && x <= b && Math.abs(across) <= p + ((q - p) * (x - a)) / (b - a || 1);
  });
}

/** Whether a place is over any part of the ship. */
export function onShip(field: Field, east: number, south: number): boolean {
  const { stands } = field.landing;
  if (stands.kind === "tower") return false;
  const [x, across] = split(field, east, south);
  const [from, to, half] = stands.hull;
  return (x >= from && x <= to && Math.abs(across) <= half) || onDeck(field, east, south);
}

/** How far the arms have closed, 0 to 1: the computer closes them while the pins come down the last metres to the rails. */
export function closedAt(field: Field, fly: Fly): number {
  const { stands } = field.landing;
  if (stands.kind === "deck") return 0;
  const [along, across] = pinsAt(field, stands, fly);
  const gap = clearance(field, fly);
  const between = gap > -2 && along <= stands.reach && Math.abs(across) < roomAt(stands, along, 0);
  return between ? ease(stands.closes[0], stands.closes[1], gap) : 0;
}

/** How far the craft can be to either side between the arms, that far along them. */
export const roomAt = ({ hinge, open }: Tower, along: number, closed: number): number => Math.max(0, along + hinge) * Math.tan((1 - closed) * open * RAD);

/** Where the middle between the catch pins is, metres along the arms and across them. */
const pinsAt = (field: Field, { pins }: Tower, { position: [x, , z], lean }: Fly): [number, number] => split(field, x + lean[0] * (pins - field.pivot), z + lean[1] * (pins - field.pivot));

const touchOf = (field: Field, fly: Fly, on: Touch["on"], distance: number): Touch => {
  const [u, v, w] = fly.velocity;
  return { on, speed: Math.hypot(u, v, w), down: Math.max(0, -v), side: Math.hypot(u, w), distance, tilt: tiltOf(fly.lean), left: leftIn(field.landing, fly), burned: fly.burned };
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
  if (stands.kind === "deck") {
    if (gap > 0) return;
    // beside the deck it goes on down to the water; it meets the deck only from above
    const ship = onShip(field, x, z) && gap > -3 - Math.max(0, -fly.velocity[1]) * 0.1;
    if (!ship && y - field.pivot > 0) return;
    const on = !ship ? "sea" : field.feet.every(([east, south]) => onDeck(field, x + east, z + south)) ? "deck" : "edge";
    fly.touch = touchOf(field, fly, on, Math.hypot(x, z));
    return;
  }

  const { rails, pins, hull, hinge, reach, wall, mount, tall } = stands;
  const up = noseOf(fly.lean)[1];
  const [foot, top] = [y - field.pivot * up, y + (tall - field.pivot) * up];
  if (foot > wall[2]) return;
  /** Where the craft's own axis is at a height, metres along the arms and across them. */
  const axis = (height: number) => split(field, x + (fly.lean[0] * (height - y)) / up, z + (fly.lean[1] * (height - y)) / up);
  const [along, across] = axis(rails);
  let struck = [foot, Math.min(top, wall[2])].some((height) => {
    const [a, b] = axis(height);
    return a < hull - wall[0] && a > -wall[0] - 2 * wall[1] - hull && Math.abs(b) < wall[1] + hull;
  });
  const over = Math.abs(across) - roomAt(stands, along, closedAt(field, fly));
  if (foot < rails && top > rails && along > -hinge && along < reach + ARM && over > 0 && over < 2 * hull + ARM) {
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
  const floor = Math.hypot(...axis(foot)) < mount[0] + hull ? mount[1] : 0;
  if (struck) fly.touch = touchOf(field, fly, "struck", off);
  else if (gap <= 0 && gap > -1 - Math.max(0, -fly.velocity[1]) * 0.1 && along <= reach && over < DEEP) fly.touch = touchOf(field, fly, "arms", off);
  else if (foot <= floor) fly.touch = touchOf(field, fly, "ground", off);
}
