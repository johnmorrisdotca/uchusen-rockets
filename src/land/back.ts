// The look back after a craft was lost: from when on was it too late, and which one thing would have saved it. Nothing here is guessed: the same flight is flown again from earlier and earlier steps, once with the computer at all the controls and once with it at each of them alone, while the reader's own hands do the rest as they did. It works in small pieces, so that a picture can be drawn between them. Pure.
import { advance, comesDown, type Fly, type Help, type Input, STANDS, STEP, standsUp, wanted } from "./fly.ts";
import { roughAt, type Sides, scoreOf, sideOf } from "./judge.ts";
import { placeOf } from "./landings.ts";
import { clearance, type Field, leftIn, type Pair } from "./places.ts";
import { kiloText, type Language, metresText, sayAt, secondsText, type WordKey } from "./words.ts";

/** Every step of a landing, as it was flown: how the craft was at each, and what was asked for from then on. */
export interface Log {
  flies: Fly[];
  inputs: Input[];
  help: Help;
}

/** One of the controls. */
export type Control = "power" | "steer" | "stand";

export interface Look {
  /** The step from which it could still be saved. */
  n: number;
  /** What the computer had to do there: one control, or all of them. */
  by: Control | "all";
  /** What it did otherwise, in the seconds after: more power or less, and which way it steered, east and south. */
  power: number;
  steer: Pair;
  /** Seconds that the engine was lit sooner than the computer lights it, over the whole flight: below 0 it was later. Null where either never lit it. */
  sooner: number | null;
  /** Kilograms of propellant that the whole flight took over what the computer uses for it. */
  over: number;
  /** Seconds that the computer stands the ship up sooner than the reader did from there on, or null. */
  flips: number | null;
}

/** Steps between two decisions of the computer, near the end and high up, and for a craft that glides down; and how much of the work is one piece. */
const [EVERY, SELDOM, SLOWLY, PIECE] = [12, 36, 30, 40];
/** Steps after which a flight that has not come down is given up. */
const LONGEST = 240 / STEP;
/** Steps after the moment over which its hands are compared with the reader's. */
const AFTER = 120;
/** The moment is known to so many steps. */
const FINE = 6;
/** A single control says more than all of them, where it could still save the craft so many steps before the last moment or later. */
const CLOSE = 300;

/** Steers against the way it is going to miss a place, metres east and south of the middle. */
function home(field: Field, fly: Fly, to: Pair): Pair {
  const [east, south] = comesDown(field, fly).map((one, i) => one - to[i]!) as unknown as Pair;
  const most = Math.max(4, Math.min(60, clearance(field, fly) / 8));
  return [Math.max(-1, Math.min(1, -east / most)), Math.max(-1, Math.min(1, -south / most))];
}

/** Where the computer brings it: the middle of the place to land, or on open ground the nearest place without blocks or a slope to where it would come down by itself. */
function goalOf(field: Field, fly: Fly): Pair {
  if (field.landing.stands.kind !== "ground") return [0, 0];
  const [east, south] = comesDown(field, fly);
  for (let i = 0; i < 60; i++) {
    // on a spiral, a few metres farther out each time round
    const place = [east + 1.2 * i * Math.cos(i * 0.9), south + 1.2 * i * Math.sin(i * 0.9)] as const;
    if (!roughAt(field, place)) return place;
  }
  return [east, south];
}

/** Flies on from a step with the computer at some of the controls. Gives back what it did, step by step. */
function* flown(field: Field, log: Log, from: number, takes: readonly Control[]): Generator<undefined, Fly[]> {
  const has = (one: Control) => takes.includes(one);
  const help: Help = { upright: has("steer") || has("power") || log.help.upright, power: has("power") || log.help.power };
  const flies = [log.flies[from]!];
  // with other power the reader's steering no longer fits: then it is brought to where the reader brought it, or was bringing it
  const steers = has("steer") || has("power");
  const { position } = log.flies.at(-1)!;
  const to = has("steer") ? goalOf(field, flies[0]!) : [[position[0], position[2]] as const, comesDown(field, flies[0]!)].sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0]!;
  let steer: Pair = [0, 0];
  let next = 0;
  for (let i = 0; !flies.at(-1)!.touch && i < LONGEST; i++) {
    const fly = flies.at(-1)!;
    const own = log.inputs[Math.min(from + i, log.inputs.length - 1)]!;
    if (steers && i >= next) {
      steer = home(field, fly, to);
      next = i + (field.landing.brakes.glides ? SLOWLY : clearance(field, fly) > 300 ? SELDOM : EVERY);
      yield;
    }
    const late = Boolean(field.landing.flip) && clearance(field, fly) < field.landing.flip!.at;
    // where the computer has the power but not the flip, it gives what the ship needs once it stands up
    const power = has("power") ? (fly.lie > STANDS && fly.flips ? wanted(field, fly) : 0) : own.power;
    flies.push(advance(field, fly, { steer: steers ? steer : from + i < log.inputs.length ? own.steer : [0, 0], power, stand: has("stand") ? late : Boolean(own.stand) && !(standsUp(help) && has("power")) }, help));
    if (i % PIECE === 0) yield;
  }
  return flies;
}

/** A craft that the reader brought down leaning too far is not saved by the power alone. */
function saves(field: Field, log: Log, takes: readonly Control[], flies: readonly Fly[]): boolean {
  const [{ touch }, own] = [flies.at(-1)!, log.flies.at(-1)!.touch];
  return Boolean(touch) && scoreOf(touch!, field.landing).result === "landed" && (takes.includes("steer") || !takes.includes("power") || !own || own.tilt <= field.landing.limits.tilt);
}

/** The last step from which it is saved with the computer at some controls, not before `first`, or null. */
function* lastFor(field: Field, log: Log, takes: readonly Control[], first: number): Generator<undefined, { n: number; flies: Fly[] } | null> {
  let late = log.flies.length - 1;
  let found: { n: number; flies: Fly[] } | null = null;
  // back in longer and longer strides, and then between the last two
  for (let stride = 15; !found; stride = Math.min(field.landing.brakes.glides ? 900 : 240, stride * 1.7)) {
    const n = Math.max(first, Math.floor(late - stride));
    const flies = yield* flown(field, log, n, takes);
    if (saves(field, log, takes, flies)) found = { n, flies };
    else if (n === first) return null;
    else late = n;
  }
  while (late - found.n > FINE) {
    const n = Math.floor((late + found.n) / 2);
    const flies = yield* flown(field, log, n, takes);
    if (saves(field, log, takes, flies)) found = { n, flies };
    else late = n;
  }
  return found;
}

const mean = (list: readonly number[]): number => list.reduce((sum, one) => sum + one, 0) / Math.max(1, list.length);

/** Looks for the moment and the control. Each step of it is a small piece of work. */
export function* lookBack(field: Field, log: Log): Generator<undefined, Look | null> {
  // a ship cannot stand up without its engines
  const controls: Readonly<Partial<Record<Control, readonly Control[]>>> = { power: ["power"], steer: ["steer"], ...(field.landing.flip ? { stand: ["stand", "power"] } : {}) };
  const all = yield* lastFor(field, log, ["power", "steer", "stand"], 0);
  if (!all) return null;
  let best = { ...all, by: "all" as Look["by"] };
  let one = null as typeof best | null;
  for (const [by, takes] of Object.entries(controls) as [Control, readonly Control[]][]) {
    const found: { n: number; flies: Fly[] } | null = yield* lastFor(field, log, takes, Math.max(0, one?.n ?? all.n - CLOSE));
    if (found && (!one || found.n > one.n)) one = { ...found, by };
  }
  if (one) best = one;
  const { n, by, flies } = best;
  const span = Math.min(field.landing.brakes.glides ? 3 * AFTER : AFTER, log.inputs.length - n, flies.length - 1);
  const over = <T>(pick: (i: number) => T): T[] => Array.from({ length: span }, (_, i) => pick(i));
  const power = mean(over((i) => flies[i + 1]!.power - log.flies[n + i + 1]!.power));
  const steer = [0, 1].map((k) => mean(over((i) => flies[i + 1]!.position[2 * k]! - log.flies[n + i + 1]!.position[2 * k]!))) as unknown as Pair;
  // when the computer would have lit the engine, had it had the power from the start and the reader all the rest
  const lit = (list: readonly Fly[]): number => list.findIndex((fly) => fly.power > 0);
  const whole = yield* flown(field, log, 0, ["power"]);
  const [mine, its] = [lit(log.flies), lit(whole)];
  const stood = (list: readonly Fly[], from: number): number => list.findIndex((fly, i) => i >= from && fly.flips);
  const [flipped, would] = [stood(log.flies, 0), stood(flies, 0)];
  return { n, by, power, steer, sooner: mine < 0 || its < 0 ? null : (its - mine) * STEP, over: whole.at(-1)!.mass - log.flies.at(-1)!.mass, flips: by === "stand" && would >= 0 ? (flipped < 0 ? null : (flipped - n - would) * STEP) : null };
}

/** The propellant that the computer would need to bring the craft down from here, against what is left: below 1 it runs dry on the way. */
export function enough(field: Field, fly: Fly): number {
  const full: Field = { ...field, landing: { ...field.landing, empty: { ...field.landing.empty, value: field.landing.empty.value! / 2 } } };
  let now = fly;
  const help: Help = { upright: true, power: true };
  for (let i = 0; i < 900 && !now.touch && clearance(full, now) > 0; i++) now = advance(full, now, { steer: [0, 0], power: now.lie > STANDS && now.flips ? wanted(full, now) : 0 }, help, field.landing.brakes.glides || (i > 30 && clearance(full, now) > 200) ? 0.2 : 0.1);
  return leftIn(field.landing, fly) / Math.max(1, fly.mass - now.mass);
}

/** Seconds between the computer's hand and the reader's that are worth telling. */
const TELLS = 1;

/** What the look back found, in sentences: until when it could still be saved, the one thing that would have done it, and what had brought it so far. */
export function lookText(field: Field, log: Log, look: Look | null, dry: boolean, sides: Sides, language: Language): string[] {
  const words = (key: WordKey, put?: Readonly<Record<string, string>>): string => sayAt(language, placeOf(field.landing), key, put);
  if (!look) return [words("look-none")];
  const { n, by, power, steer, sooner, over, flips } = look;
  const seconds = (s: number): string => secondsText(s, language);
  const from = log.flies[n]!;
  const lies = Boolean(field.landing.flip) && !from.flips;
  const fixes: Readonly<Record<Look["by"], () => string>> = {
    power: () => words(power > 0 ? "by-more" : "by-less"),
    steer: () => words("by-steer", { way: words(`way-${sideOf(sides, steer)}`) }),
    stand: () => (flips ? words("by-stand", { s: seconds(flips) }) : words("by-flip")),
    all: () => words(lies ? "by-all-flip" : "by-all"),
  };
  // what used the propellant up is an early engine or a wasteful one, never a late one
  const off = sooner !== null && (dry ? sooner >= TELLS : by === "power" && Math.abs(sooner) >= TELLS);
  const why = off ? words(sooner > 0 ? "why-early" : "why-late", { s: seconds(Math.abs(sooner)) }) : dry && over > 0 ? words("why-over", { k: kiloText(over, language) }) : null;
  return [words("look-when", { s: seconds((log.inputs.length - n) * STEP), m: metresText(Math.max(0, clearance(field, from)), language) }), fixes[by](), ...(why ? [why] : [])];
}
