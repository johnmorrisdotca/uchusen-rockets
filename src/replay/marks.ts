// Where the name tags of the craft stand on the picture, and which craft a press on it is for. Pure: no DOM, no three.js.
import { craftAt, emptyState } from "../flightpath/state.ts";
import type { CraftState, FlightPath } from "../flightpath/types.ts";
import { add, frameAt, mix, sizeOf } from "./place.ts";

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

/** Where the followed craft stands in a picture: how far from its middle, to the right and up, in parts of its width and height, and how many times more of the scene the picture shows. */
export interface Aside {
  x: number;
  y: number;
  wide: number;
}
export const MIDDLE: Aside = { x: 0, y: 0, wide: 1 };

/** The followed craft takes up about so much of the picture on each side of its middle, as a part of the shorter side. */
const REACH = 0.22;

/** Puts the followed craft in the middle of what a small picture in a corner leaves free: beside it or over it, whichever is nearer. It stays in the middle of the picture while the small one is clear of it. `top` is where the free part over the small picture begins. */
export function asideOf(box: Box | null, top: number, { width, height }: Pick<Box, "width" | "height">): Aside {
  if (!box) return MIDDLE;
  const reach = REACH * Math.min(width, height);
  const right = box.x > width - box.x - box.width;
  const [beside, over] = [right ? width / 2 + reach - box.x : box.x + box.width - width / 2 + reach, height / 2 + reach - box.y];
  const covers = Math.min(beside, over);
  if (covers <= 0) return MIDDLE;
  // it moves more and more as more of it is covered, but no farther than to the middle of the free part
  const to = (most: number): number => Math.min(Math.max(0, most), covers * 2.2);
  if (beside <= over) return { x: ((right ? -1 : 1) * to((right ? width - box.x : box.x + box.width) / 2)) / width, y: 0, wide: 1 };
  const free = [Math.min(top, box.y / 2), box.y] as const;
  return { x: 0, y: to(height / 2 - (free[0] + free[1]) / 2) / height, wide: Math.max(1, (2.6 * reach) / (free[1] - free[0])) };
}

/** Between two places in the picture. */
export const asideAt = (from: Aside, to: Aside, s: number): Aside => ({ x: mix(from.x, to.x, s), y: mix(from.y, to.y, s), wide: mix(from.wide, to.wide, s) });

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
