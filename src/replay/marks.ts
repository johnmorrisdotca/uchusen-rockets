// Where the name tags of the craft stand on the picture, and which craft a press on it is for. Pure: no DOM, no three.js.
import { craftAt, emptyState } from "../flightpath/state.ts";
import type { CraftState, FlightPath } from "../flightpath/types.ts";
import { add, frameAt, sizeOf } from "./place.ts";

/** Where a craft is on the picture: in parts of it, from its top left corner. */
export interface Mark {
  craft: string;
  x: number;
  y: number;
  /** Its engines' end and its nose. */
  ends: readonly [x: number, y: number, x: number, y: number];
  /** How long the craft is, in dots. */
  tall: number;
  /** It is inside the picture's edges. Then `x` and `y` are its place; else only `way` counts. */
  seen: boolean;
  /** The Earth is in front of it. */
  hidden: boolean;
  /** The way to it from the middle of the picture. */
  way: readonly [x: number, y: number];
  /** Metres from the followed craft. */
  away: number;
  /** The place where a craft was lost. */
  lost: boolean;
}

/** A rectangle of the picture, in dots from its top left corner. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const COLOURS = ["#ffc46b", "#7fd0ff", "#9fe39a", "#e3a8ff", "#ff9f9f"] as const;
/** The colour of a craft's way and tag, by its place in the list of craft. */
export const colourOf = (index: number): string => COLOURS[index % COLOURS.length]!;

const placeOf = ({ latitude, longitude, height }: CraftState) => frameAt(latitude, longitude, height).at;

/** Metres between two craft. */
export function awayFrom(path: FlightPath, one: string, other: string, t: number): number {
  const state = emptyState();
  const from = placeOf(craftAt(path, one, t, state));
  return sizeOf(add(placeOf(craftAt(path, other, t, state)), from, -1));
}

/** Where on the edge of a picture a tag stands for something in this direction from its middle. */
export function edgeAt([x, y]: readonly [number, number], { width, height }: Pick<Box, "width" | "height">, inset: number): [x: number, y: number] {
  const [w, h] = [width / 2 - inset, height / 2 - inset];
  const size = Math.max(Math.abs(x) / w, Math.abs(y) / h) || 1;
  return [width / 2 + x / size, height / 2 + y / size];
}

const over = (a: Box, b: Box): boolean => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** Moves a box off the others by the shortest way that keeps it in the picture. */
export function clearOf(box: Box, others: readonly Box[], { width, height }: Pick<Box, "width" | "height">): Box {
  let out = box;
  for (let round = 0; round < 3; round++) {
    const hit = others.find((one) => over(out, one));
    if (!hit) return out;
    const places = [
      { ...out, x: hit.x - out.width - 1 },
      { ...out, x: hit.x + hit.width + 1 },
      { ...out, y: hit.y - out.height - 1 },
      { ...out, y: hit.y + hit.height + 1 },
    ].filter(({ x, y }) => x >= 0 && y >= 0 && x + box.width <= width && y + box.height <= height);
    const far = (one: Box): number => Math.hypot(one.x - box.x, one.y - box.y) + (others.some((other) => over(one, other)) ? 1e4 : 0);
    if (!places.length) return out;
    out = places.reduce((best, one) => (far(one) < far(best) ? one : best));
  }
  return out;
}

/** The craft under a press, within so many dots of its hull: the nearest one. */
export function craftUnder(marks: readonly Mark[], x: number, y: number, { width, height }: Pick<Box, "width" | "height">, reach: number): string | null {
  let [best, least]: [string | null, number] = [null, reach];
  for (const { craft, ends, seen, hidden, lost } of marks) {
    if (!seen || hidden || lost) continue;
    const [ax, ay, bx, by] = [ends[0] * width, ends[1] * height, ends[2] * width, ends[3] * height];
    const [dx, dy] = [bx - ax, by - ay];
    const s = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    // the hull is about a ninth as wide as it is long
    const away = Math.max(0, Math.hypot(x - ax - s * dx, y - ay - s * dy) - Math.hypot(dx, dy) / 14);
    if (away < least) [best, least] = [craft, away];
  }
  return best;
}
