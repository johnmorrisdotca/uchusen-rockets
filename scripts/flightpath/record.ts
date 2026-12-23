// Turns a flown stretch into the few points it can be drawn from again, and into the whole numbers it is stored as. For the flight path scripts only.
import type { State } from "../../src/physics/propagate.ts";
import { addScaled, cross, dot, type Vec3 } from "../../src/physics/vector.ts";
import { headingOf, type PackedLeg, rowOf, STEPS } from "../../src/flightpath/decode.ts";
import { type Control, type Here, hereAt, unit } from "./sim.ts";

/** Which way the heat shield faces: straight at a given direction as far as the nose lets it, or simply carried along with the nose. */
export type Belly = ((here: Here) => Vec3) | "carried";

export interface FlownLeg {
  kind: "flown";
  states: readonly State[];
  control: Control;
  belly: Belly;
}
export interface CoastLeg {
  kind: "coast";
  from: State;
  until: number;
}
export type AnyLeg = FlownLeg | CoastLeg;

type Quat4 = [number, number, number, number];

/** The turn that takes a model (nose +y, heat shield +z) to a nose and a belly given in east, up and south. */
function turnOf(nose: Vec3, belly: Vec3): Quat4 {
  const x = cross(nose, belly);
  const m = [x, nose, belly];
  const trace = x[0] + nose[1] + belly[2];
  const at = (row: number, column: number) => m[column]![row]!;
  if (trace > 0) {
    const s = 2 * Math.sqrt(trace + 1);
    return [(at(2, 1) - at(1, 2)) / s, (at(0, 2) - at(2, 0)) / s, (at(1, 0) - at(0, 1)) / s, s / 4];
  }
  const i = x[0] > nose[1] && x[0] > belly[2] ? 0 : nose[1] > belly[2] ? 1 : 2;
  const [j, k] = [(i + 1) % 3, (i + 2) % 3];
  const s = 2 * Math.sqrt(Math.max(1e-12, 1 + at(i, i) - at(j, j) - at(k, k)));
  const q: Quat4 = [0, 0, 0, (at(k, j) - at(j, k)) / s];
  q[i] = s / 4;
  q[j] = (at(j, i) + at(i, j)) / s;
  q[k] = (at(k, i) + at(i, k)) / s;
  return q;
}

const local = (here: Here, v: Vec3): Vec3 => [dot(v, here.east), dot(v, here.up), -dot(v, here.north)];
const square = (v: Vec3, to: Vec3): Vec3 => unit(addScaled(v, to, -dot(v, to)));

export type Row = number[];

/** Every state of a flown stretch as a row: time, place, rates and turn. `belly` is where the heat shield faced before, in east, up and south. */
export function rowsOf(leg: FlownLeg, near: number, belly: Vec3 | undefined): { rows: Row[]; belly: Vec3 } {
  let held = belly;
  let last = near;
  const rows = leg.states.map((state) => {
    const here = hereAt(state);
    const nose = local(here, leg.control.nose(here));
    held = square(leg.belly === "carried" ? held! : local(here, leg.belly(here)), nose);
    const row = [...rowOf(state, last), ...turnOf(nose, held)];
    last = row[2]!;
    return row;
  });
  return { rows, belly: held! };
}

const M_PER_DEGREE = 111_200;
/** How far the drawn curve may lie from the flown one: metres by height, metres a second by speed, and the turn's half angle. */
const near = (row: Row): readonly [number, number, number] => [Math.max(0.04, Math.min(15, row[3]! * 2e-4)), 0.15 + 5e-4 * M_PER_DEGREE * Math.hypot(row[4]!, row[5]!), 0.0025];

function holds(rows: readonly Row[], i: number, j: number): boolean {
  const [a, b] = [rows[i]!, rows[j]!];
  const h = b[0]! - a[0]!;
  const sign = a[7]! * b[7]! + a[8]! * b[8]! + a[9]! * b[9]! + a[10]! * b[10]! < 0 ? -1 : 1;
  for (let k = i + 1; k < j; k++) {
    const row = rows[k]!;
    const s = (row[0]! - a[0]!) / h;
    const [far, fast, turned] = near(row);
    for (const [column, size] of [[1, M_PER_DEGREE], [2, M_PER_DEGREE], [3, 1]] as const) {
      const place = a[column]! + s * s * (3 - 2 * s) * (b[column]! - a[column]!) + h * s * (1 - s) ** 2 * a[column + 3]! + h * s * s * (s - 1) * b[column + 3]!;
      const rate = ((6 * s * (1 - s)) / h) * (b[column]! - a[column]!) + (1 - s) * (1 - 3 * s) * a[column + 3]! + s * (3 * s - 2) * b[column + 3]!;
      if (Math.abs(place - row[column]!) * size > far || Math.abs(rate - row[column + 3]!) * size > fast) return false;
    }
    const q = [7, 8, 9, 10].map((c) => a[c]! + s * (sign * b[c]! - a[c]!));
    const size = Math.hypot(...q);
    if (Math.abs(q.reduce((sum, one, c) => sum + one * row[7 + c]!, 0)) / size < Math.cos(turned)) return false;
  }
  return true;
}

/** The fewest rows that the rest can be drawn from. */
export function thin(rows: readonly Row[]): Row[] {
  const kept = [rows[0]!];
  let i = 0;
  while (i < rows.length - 1) {
    let j = i + 1;
    let reach = 2;
    while (j < rows.length - 1 && holds(rows, i, Math.min(rows.length - 1, i + reach))) {
      j = Math.min(rows.length - 1, i + reach);
      reach *= 2;
    }
    let top = Math.min(rows.length - 1, i + reach);
    while (top - j > 1) {
      const middle = (j + top) >> 1;
      if (holds(rows, i, middle)) j = middle;
      else top = middle;
    }
    kept.push(rows[j]!);
    i = j;
  }
  return kept;
}

/** Rows as columns of whole steps, each as its change from the row before. */
export function packRows(rows: readonly Row[]): number[][] {
  let before: Row | undefined;
  const level = rows.map((row) => {
    const sign = before && before[7]! * row[7]! + before[8]! * row[8]! + before[9]! * row[9]! + before[10]! * row[10]! < 0 ? -1 : 1;
    before = row.map((one, k) => (k > 6 ? sign * one : one));
    return before.map((one, k) => Math.round(one / STEPS[k]!));
  });
  return STEPS.map((_, k) => level.map((row, i) => row[k]! - (i ? level[i - 1]![k]! : 0)));
}

/** A turn as seen from the way the craft moves over the ground, which is how a coast's turns are stored. */
function fromTravel(row: Row): Quat4 {
  const half = headingOf(row[1]!, row[4]!, row[5]!) / 2;
  const [hy, hw] = [Math.sin(half), Math.cos(half)];
  const [x, y, z, w] = row.slice(7) as Quat4;
  return [hw * x + hy * z, hw * y + hy * w, hw * z - hy * x, hw * w - hy * y];
}

/** Nose the way it moves, heat shield to the Earth, as seen from the way it moves. */
const CRUISE: Quat4 = turnOf([0, 0, -1], [0, -1, 0]);

/** The coast between two flown stretches: from the turn the first ends with to a level cruise, and to the turn the next begins with. */
export function packCoast(leg: CoastLeg, before: Row, after: Row | undefined): PackedLeg {
  const { t, position, velocity } = leg.from;
  const span = leg.until - t;
  const wait = Math.min(300, span / 3);
  const turns: [number, Quat4][] = [[t, fromTravel(before)], [t + wait, CRUISE]];
  if (after) turns.push([leg.until - wait, CRUISE], [leg.until, fromTravel(after)]);
  else turns.push([leg.until, CRUISE]);
  let last: Quat4 | undefined;
  const turn = turns.map(([at, q]) => {
    const sign = last && last.reduce((sum, one, i) => sum + one * q[i]!, 0) < 0 ? -1 : 1;
    last = q.map((one) => one * sign) as Quat4;
    return [Math.round(at * 100) / 100, ...last.map((one) => Math.round(one * 1e4) / 1e4)];
  });
  return { from: [t, ...position, ...velocity], until: leg.until, turn };
}

/** Packs a craft's whole path. */
export function packLegs(legs: readonly AnyLeg[], near: number, belly: Vec3 | undefined): { legs: PackedLeg[]; belly: Vec3 | undefined; kept: number } {
  let held = belly;
  let last = near;
  let kept = 0;
  const rows = legs.map((leg) => {
    if (leg.kind === "coast") return undefined;
    const made = rowsOf(leg, last, held);
    held = made.belly;
    last = made.rows.at(-1)![2]!;
    return made.rows;
  });
  const packed = legs.map((leg, i): PackedLeg => {
    if (leg.kind === "coast") return packCoast(leg, rows[i - 1]!.at(-1)!, rows[i + 1]?.[0]);
    const thinned = thin(rows[i]!);
    kept += thinned.length;
    return packRows(thinned);
  });
  return { legs: packed, belly: held, kept };
}
