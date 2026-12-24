// What becomes of a craft that is lost: it goes on from the state it touched down in, as a stiff rod that falls over, falls on, breaks and burns. How it moves follows from its speed, its lean and its place. Where a hull breaks and how the pieces fly is this package's own drawing: no source tells it. Pure, in even steps, so that the same landing is always lost the same way.
import { cross, type Vec3 } from "../physics/vector.ts";
import { add, dot, mix, sizeOf, turned, unit } from "../replay/place.ts";
import type { Lost } from "../replay/wreck.ts";
import type { Fly } from "./fly.ts";
import type { Loss } from "./judge.ts";
import { type Field, leftIn, noseOf, onDeck, onShip, type Pair, standsAt, turnOf, wallAt } from "./places.ts";

/** A part of the hull that moves as one piece. Metres, seconds and radians, from the middle of the place to land at sea level. */
export interface Chunk {
  /** Which part of the craft it is, metres over the engines' end. */
  from: number;
  to: number;
  /** How far up the craft its own middle of mass is, where that is now, and how the piece is turned. */
  mid: number;
  at: Vec3;
  turn: readonly [number, number, number, number];
  speed: Vec3;
  spin: Vec3;
}

/** A burst of fire, or of water where it falls into the sea. */
export interface Burst {
  kind: "fire" | "water";
  at: Vec3;
  /** Seconds after the touchdown. */
  t: number;
  /** How wide it gets, metres, and how long it lasts, seconds. */
  wide: number;
  lasts: number;
}

export interface Wreck {
  field: Field;
  loss: Loss;
  tall: number;
  radius: number;
  /** Steps since the touchdown. */
  n: number;
  chunks: Chunk[];
  bursts: Burst[];
  /** How far each leg still stands out, 1 to 0, and whether it has given way. A tower's craft has none. */
  legs: { out: number; broken: boolean }[];
  /** Propellant that has not burned yet, kilograms. */
  fuel: number;
  /** Where it burns on, or null. */
  fire: { at: Vec3; t: number; wide: number } | null;
}

/** Seconds of one step. */
export const BEAT = 1 / 120;
/** How wide a fireball of so many kilograms of propellant gets, metres, and how long it lasts, seconds: Gayle and Bransford 1965 (nasa-fireballs), their equations 1 and 7, made metric. Their standard errors are about 28% and 84%. */
export const fireballOf = (kilos: number): { wide: number; lasts: number } => ({ wide: 3.933 * kilos ** 0.316, lasts: 0.2583 * kilos ** 0.349 });
/** What a tank that has run dry still gives: a small fire, metres and seconds. No source. */
const DRY = { wide: 9, lasts: 1.6 } as const;
/** Where a hull breaks, as parts of its length. The lunar module does where its two stages meet. */
const BREAKS = [0.24, 0.6] as const;
const STAGES = [0.38] as const;
/** The middle of mass of an empty craft with its engines, as a part of its length. */
const HEAVY = 0.38;
/** It breaks where it hits something faster than this, metres a second. */
const BRITTLE = 6;
/** What tips over does so on its lower end, which holds up to this speed: it breaks where the rest of it comes down. */
const HOLDS = 14;
/** A hull that comes in faster than the first is crushed from its end on, and at the second hardly any of it is left. */
const [CRUSHED, GONE] = [40, 260];
/** How much of its speed it keeps as it bounces, and how it drags over a deck or hard ground, and through loose soil. */
const [BOUNCE, DRAGS, DIGS] = [0.06, 0.55, 1.2];
/** What is left of a piece's speed and turning after each step that it lies in the soil. */
const SOAKS = 0.8;

/** An even spread of numbers from 0 to 1, always the same. */
const part = (i: number): number => Math.abs((Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1);

/** How high what is under a place is: the deck or what stands at its ends, open ground, the launch mount, the ground, or no floor where the sea is. */
function floorAt(field: Field, [x, y, z]: Vec3): number {
  const { stands } = field.landing;
  if (stands.kind === "deck") {
    const top = stands.deck + wallAt(field, x, z)[0];
    return y < top + 1 && y > stands.deck - 2.5 && onShip(field, x, z) ? top : Number.NEGATIVE_INFINITY;
  }
  if (stands.kind === "ground") return field.ground!.heightAt(x, z);
  return Math.hypot(x, z) < stands.mount[0] && y > stands.mount[1] - 2.5 ? stands.mount[1] : 0;
}

/** The craft as it is lost: `before` is the step before the touchdown. */
export function wreckOf(field: Field, before: Fly, fly: Fly, loss: Loss, { tall, radius }: { tall: number; radius: number }): Wreck {
  const { stands } = field.landing;
  const nose = noseOf(field, fly);
  const mid = HEAVY * tall;
  // how it was already turning
  let spin = cross(noseOf(field, before), nose).map((one) => one * 60) as unknown as Vec3;
  const over: Vec3 = [nose[0], 0, nose[2]];
  let speed = fly.velocity;
  const open = stands.kind === "ground";
  const hard = stands.kind !== "tower" && (loss === "too-fast" || (loss === "struck" && sizeOf(speed) > field.landing.limits.speed));
  // all the legs give way when it comes down too hard, those on the side to which it leans, and half of them when all stand on the roof of a house: it is no place to stand
  const roof = loss === "struck" && field.feet.every(([east, south]) => wallAt(field, fly.position[0] + east, fly.position[2] + south)[0] > 0);
  // on open ground it goes over to the side that it slides or leans to, or where the ground falls away
  const falls = open ? add(add([0, 0, 0], speed, 0.3), [standsAt(field, fly.position[0], fly.position[2]).lean[0] + nose[0], 0, standsAt(field, fly.position[0], fly.position[2]).lean[1] + nose[2]], 3) : over;
  const legs = stands.kind !== "tower" && loss !== "missed" ? field.feet.map(([east, south], i) => ({ out: 1, broken: hard || (roof && i < field.feet.length / 2) || ((loss === "tipped" || loss === "slid" || (open && loss === "struck")) && east * falls[0] + south * falls[2] > 0) })) : [];
  if (open && !hard) spin = add(spin, cross([0, 1, 0], unit([falls[0], 0, falls[2]])), 0.55);
  if (hard) {
    // the legs take what they are made for
    const left = Math.sqrt(Math.max(4, speed[1] ** 2 - field.landing.limits.speed ** 2));
    speed = [speed[0] * 0.6, -left, speed[2] * 0.6];
  } else if (loss === "tipped" && stands.kind === "tower") {
    // one pin slips off its rail, and the other turns the craft over it
    spin = add(spin, cross([0, 1, 0], unit(over)), 0.35);
  } else if (loss === "edge") {
    const missing = field.feet.filter(([east, south]) => !onDeck(field, fly.position[0] + east, fly.position[2] + south));
    const out = missing.reduce<Vec3>((sum, [east, south]) => [sum[0] + east, 0, sum[2] + south], [0, 0, 0]);
    spin = add(spin, cross([0, 1, 0], unit(out)), 0.25);
    speed = [speed[0], Math.max(-1, speed[1]), speed[2]];
  }
  const whole: Chunk = { from: 0, to: tall, mid, at: add(fly.position, nose, mid - field.pivot), turn: turnOf(field, fly), speed, spin };
  const wreck: Wreck = { field, loss, tall, radius, n: 0, chunks: [whole], bursts: [], legs, fuel: leftIn(field.landing, fly), fire: null };
  if (loss === "struck" && stands.kind === "tower") {
    // it breaks where the arm or the tower met it
    const up = (stands.rails - (fly.position[1] - field.pivot * nose[1])) / Math.max(0.2, nose[1]);
    const at = Math.min(0.82, Math.max(0.2, up / tall));
    burst(wreck, add(whole.at, nose, at * tall - mid), 0.45);
    split(wreck, whole, [at], 2.5);
  }
  return wreck;
}

/** A fireball from a part of the propellant that is left. */
function burst(wreck: Wreck, at: Vec3, share: number): number {
  const kilos = wreck.fuel * share;
  wreck.fuel -= kilos;
  const { wide, lasts } = kilos < 50 ? DRY : fireballOf(kilos);
  wreck.bursts.push({ kind: "fire", at, t: wreck.n * BEAT, wide, lasts });
  return wide;
}

/** Breaks a piece at some heights, each a part of its own length, and throws the parts asunder. */
function split(wreck: Wreck, whole: Chunk, breaks: readonly number[], push: number): void {
  const cuts = [whole.from, ...breaks.map((one) => mix(whole.from, whole.to, one)), whole.to];
  const nose = turned(whole.turn, [0, 1, 0]);
  const chunks = cuts.slice(1).map((to, i): Chunk => {
    const from = cuts[i]!;
    const mid = (from + to) / 2;
    const off = add([0, 0, 0], nose, mid - whole.mid);
    const seed = 10 * i + whole.from;
    const way = (part(seed + 1) - 0.5 + i) * Math.PI * 1.3;
    const [out, up] = [push * (0.35 + 0.5 * part(seed + 2)), push * (0.25 + 0.45 * i * part(seed + 3))];
    const speed = add(add(whole.speed, cross(whole.spin, off)), [Math.sin(way) * out, up, Math.cos(way) * out]);
    const spin = add(whole.spin, unit(cross(nose, [Math.sin(way), 0.2, Math.cos(way)])), (0.05 + 0.09 * part(seed + 4)) * push);
    return { from, to, mid, at: add(whole.at, off), turn: whole.turn, speed, spin };
  });
  wreck.chunks.splice(wreck.chunks.indexOf(whole), 1, ...chunks);
}

/** One push on a piece at a place, as metres a second for its whole mass. */
function shove(chunk: Chunk, off: Vec3, by: Vec3, ease2: number): void {
  chunk.speed = add(chunk.speed, by);
  chunk.spin = add(chunk.spin, cross(off, by), 1 / ease2);
}

/** Moves one piece on by a step. Returns how fast it hit something, metres a second, where, and how far up the piece that was, 0 to 1, and how fast it came down on the water. */
function fall(wreck: Wreck, chunk: Chunk): { hit: number; where: Vec3; high: number; wet: number } {
  const { field, radius, legs } = wreck;
  const long = chunk.to - chunk.from;
  /** The square of how far from its middle its mass is, on the average. */
  const ease2 = (long * long) / 12 + (radius * radius) / 2;
  chunk.speed = add(chunk.speed, [0, -field.pull * BEAT, 0]);
  const nose = turned(chunk.turn, [0, 1, 0]);
  const flat = Math.hypot(nose[0], nose[2]);
  // the lowest point of the rim of a round hull
  const low: Vec3 = flat < 0.02 ? [0, 0, 0] : [(nose[0] * nose[1] * radius) / flat, -flat * radius, (nose[2] * nose[1] * radius) / flat];
  const points: Vec3[] = [0, 0.25, 0.5, 0.75, 1].map((one) => add(add([0, 0, 0], nose, mix(chunk.from, chunk.to, one) - chunk.mid), low));
  const { stands } = field.landing;
  let [hit, wet, high] = [0, 0, 0];
  let where: Vec3 = chunk.at;
  if (stands.kind === "deck") {
    // the sea holds an empty hull up less and less, and slows it at once
    for (const off of points.map((one) => add(one, low, -1))) {
      const under = Math.min(1, Math.max(0, (radius - chunk.at[1] - off[1]) / (2 * radius)));
      if (!under || floorAt(field, add(chunk.at, off)) > 0) continue;
      const moves = add(chunk.speed, cross(chunk.spin, off));
      if (moves[1] < -wet) [wet, where] = [-moves[1], add(chunk.at, off)];
      const slows = -under * Math.min(0.9 / BEAT, 0.9 + 0.11 * sizeOf(moves)) * BEAT;
      const lift = under * field.pull * Math.max(0.9, 1.9 - wreck.n * BEAT * 0.09) * BEAT;
      shove(chunk, off, [(moves[0] * slows) / 5, (moves[1] * slows + lift) / 5, (moves[2] * slows) / 5], ease2);
    }
  }
  if (stands.kind !== "tower" && chunk.from === 0) for (const [i, { out, broken }] of legs.entries()) if (!broken && out > 0.04) points.push(turned(chunk.turn, foot(field, i, out, chunk.mid)));
  let [sunk, into] = [0, 0];
  const [east, south] = field.along;
  for (const [i, off] of points.entries()) {
    const p = add(chunk.at, off);
    const floor = floorAt(field, p);
    if (p[1] > floor) continue;
    const moves = add(chunk.speed, cross(chunk.spin, off));
    // what comes along the deck against the face of what stands at its end is stopped there
    const [, behind] = wallAt(field, p[0], p[2]);
    if (behind && Math.abs(behind) < floor - p[1]) {
      if (Math.abs(behind) > Math.abs(into)) into = behind;
      const on = (moves[0] * east + moves[2] * south) * Math.sign(behind);
      if (on <= 0) continue;
      if (i < 5 && on > hit) [hit, where, high] = [on, p, i / 4];
      const back = (-(1 + BOUNCE) * on * Math.sign(behind)) / (1 + (off[1] ** 2 + (off[2] * east - off[0] * south) ** 2) / ease2);
      shove(chunk, off, [back * east, 0, back * south], ease2);
      continue;
    }
    sunk = Math.max(sunk, floor - p[1]);
    if (moves[1] >= 0) continue;
    if (i < 5 && -moves[1] > hit) [hit, where, high] = [-moves[1], p, i / 4];
    const up = (-(1 + BOUNCE) * moves[1]) / (1 + (off[0] ** 2 + off[2] ** 2) / ease2);
    const slides = Math.hypot(moves[0], moves[2]);
    const holds = slides > 0.01 ? -Math.min((stands.kind === "ground" ? DIGS : DRAGS) * up, slides * 0.4) / slides : 0;
    shove(chunk, off, [moves[0] * holds, up, moves[2] * holds], ease2);
  }
  // loose soil gives way under a broken piece and takes the turning and the speed out of it
  if (stands.kind === "ground" && sunk && wreck.chunks.length > 1) [chunk.spin, chunk.speed] = [add([0, 0, 0], chunk.spin, SOAKS), add([0, 0, 0], chunk.speed, SOAKS)];
  // it does not turn about its own length
  chunk.spin = add(chunk.spin, nose, -dot(chunk.spin, nose));
  chunk.at = add(add(chunk.at, chunk.speed, BEAT), [-into * east, sunk, -into * south], 0.25);
  const [x, y, z, w] = chunk.turn;
  const [a, b, c] = chunk.spin.map((one) => (one * BEAT) / 2) as [number, number, number];
  const turn = [x + a * w + b * z - c * y, y + b * w + c * x - a * z, z + c * w + a * y - b * x, w - a * x - b * y - c * z] as const;
  const size = Math.hypot(...turn);
  chunk.turn = [turn[0] / size, turn[1] / size, turn[2] / size, turn[3] / size];
  return { hit, where, high, wet };
}

/** Takes off a piece what is crushed as its lower end hits something very fast. The rest comes on, slower. */
function crush(chunk: Chunk, hit: number, came: Vec3): void {
  const [from, mid] = [mix(chunk.from, chunk.to, Math.min(0.85, (hit - CRUSHED) / (GONE - CRUSHED))), chunk.mid];
  chunk.from = from;
  chunk.mid = Math.max(mid, (from + chunk.to) / 2);
  chunk.at = add(chunk.at, turned(chunk.turn, [0, 1, 0]), chunk.mid - mid);
  chunk.speed = [came[0] * 0.6, came[1] * 0.6, came[2] * 0.6];
}

/** Where a foot is on the craft itself, from its middle of mass, as far as its leg still stands out. */
function foot({ landing: { stands }, feet, stood }: Field, i: number, out: number, mid: number): Vec3 {
  const [east, south]: Pair = feet[i]!;
  // the feet are known as they stand: turned back to the craft's own axes
  const [x, , z] = turned([-stood[0], -stood[1], -stood[2], stood[3]], [east, 0, south]);
  return [x * mix(0.3, 1, out), -(stands.kind === "tower" ? 0 : stands.legs) * out - mid, z * mix(0.3, 1, out)];
}

/** Goes on to so many seconds after the touchdown. */
export function wreckAt(wreck: Wreck, seconds: number): Wreck {
  while (wreck.n * BEAT < seconds) beat(wreck);
  return wreck;
}

function beat(wreck: Wreck): void {
  const { field, loss, legs } = wreck;
  const { stands } = field.landing;
  const open = stands.kind === "ground";
  wreck.n++;
  const t = wreck.n * BEAT;
  if (legs.length) {
    const whole = wreck.chunks[0]!;
    for (const [i, leg] of legs.entries()) {
      if (!leg.broken) continue;
      // it folds as the hull comes down on it, and does not come back out
      const root = add(whole.at, turned(whole.turn, foot(field, i, 0, whole.mid)));
      leg.out = Math.min(leg.out, Math.max(0, (root[1] - floorAt(field, [root[0], stands.kind === "deck" ? stands.deck : 0, root[2]])) / (stands.kind === "deck" ? stands.legs : 1)));
    }
  }
  for (const chunk of [...wreck.chunks]) {
    const came = chunk.speed;
    const { hit, where, high, wet } = fall(wreck, chunk);
    const first = wreck.chunks.length === 1;
    const breaks = loss === "too-fast" && stands.kind === "deck" ? hit > 0 : hit > (loss === "tipped" && high < 0.5 ? HOLDS : BRITTLE) && !(loss === "edge" && where[1] > 1);
    if (breaks && (first || (wreck.fuel > 50 && !open)) && !wreck.fire) {
      const wide = burst(wreck, where, 1);
      // with no air nothing burns on
      if (!open) wreck.fire = { at: where, t, wide: Math.max(3, wide * 0.16) };
      if (first) {
        split(wreck, chunk, open ? STAGES : BREAKS, Math.min(open ? 4 : 9, 1.5 + 0.09 * wide + 0.12 * hit));
        // only its lower end is stopped by the hit: the rest still comes on
        if (hit > CRUSHED) for (const above of wreck.chunks.slice(1)) above.speed = came;
      }
    }
    if (hit > CRUSHED && high < 0.5) crush(first ? wreck.chunks[0]! : chunk, hit, came);
    // what falls into the sea throws up water, once for each piece and for the whole craft
    if (wet > 4 && wreck.bursts.filter(({ kind }) => kind === "water").length < 1 + Number(!first) * 2 && !wreck.bursts.some((one) => one.kind === "water" && t - one.t < 0.6)) {
      wreck.bursts.push({ kind: "water", at: [where[0], 0, where[2]], t, wide: Math.min(60, (0.5 + wet / 40) * (chunk.to - chunk.from) * 0.8), lasts: 1.2 + wet / 20 });
      if (first && loss === "missed" && wet > 25) {
        const wide = burst(wreck, [where[0], 2, where[2]], 0.5);
        split(wreck, chunk, BREAKS, Math.min(8, 1.5 + 0.07 * wide));
      }
    }
  }
}

/** The mark that the fire leaves on the deck or on the ground: where, and how wide it has got. */
export function scarOf({ field, fire, n }: Wreck): { at: Vec3; wide: number } | null {
  if (!fire) return null;
  const { stands } = field.landing;
  return { at: [fire.at[0], stands.kind === "deck" ? stands.deck : 0, fire.at[2]], wide: Math.min(16, fire.wide * 1.7) * Math.min(1, (n * BEAT - fire.t) / 1.5) };
}

/** What is left of a lost craft so many seconds after the end, where that is and how it is turned, and the middle of it all. In pieces it has no place of its own any more: then that is their middle. */
export function remainsOf(wreck: Wreck, { landing: { stands }, home, along, pivot }: Field, since: number): { lost: Lost; at: Vec3; turn: Field["stood"]; middle: Vec3 } {
  const { chunks, bursts, fire, tall, radius } = wreck;
  const [whole, more] = chunks as [Chunk, Chunk?];
  // a part of the hull that was crushed is in none of them
  const long = chunks.reduce((sum, { from, to }) => sum + to - from, 0);
  const middle = chunks.reduce<Vec3>((sum, { at, turn, from, to, mid }) => add(sum, add(at, turned(turn, [0, 1, 0]), (from + to) / 2 - mid), (to - from) / long), [0, 0, 0]);
  const scar = scarOf(wreck);
  const deck = stands.kind === "deck" ? { along, hull: stands.hull, clear: stands.clear } : null;
  return { lost: { home, t: since, tall, radius, chunks, bursts, fire, scar: scar && { ...scar, deck } }, at: more ? middle : add(whole.at, turned(whole.turn, [0, 1, 0]), pivot - whole.mid), turn: whole.turn, middle };
}
