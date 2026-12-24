// Where each part stands for a choice of what to show: together on one axis, apart side by side on the ground, or one alone. Pure: the drawing and the 3D view both ask here, so they agree.
import { deg, type Vec3 } from "./framing.ts";
import type { PartRecord, Stand } from "./parts.ts";

/**
 * What to show of a rocket: `together`, `apart`, or the slot of one part, such as `booster`.
 *
 * @example
 * ```ts
 * import type { ShowName } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const shows: ShowName[] = ["together", "apart", "booster"];
 * console.log(shows);
 * ```
 */
export type ShowName = "together" | "apart" | (string & {});

/** A part's own width from the axis, for keeping apart parts clear of each other. */
export type WidthOf = (part: PartRecord) => number;

/** Seen square-on to the diagonal the parts take the whole distance; from the front or the side, seven tenths of it. */
const APART_SPREAD = 1.45;

/**
 * Where one part stands for a choice of what to show: its slot, its position in metres and whether it is shown at all.
 *
 * @example
 * ```ts
 * import { placesFor, type Place } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const places: Place[] = placesFor([], "together", () => 1);
 * console.log(places.length);
 * ```
 */
export interface Place {
  slot: string;
  at: Vec3;
  shown: boolean;
  /** How it is turned, in degrees about x, then y, then z. Left out: as it is drawn. */
  turn?: Vec3;
}

/** A point turned by degrees about x, then y, then z, or with `back` the other way round. */
export function turnPoint(turn: Stand["turn"], point: Vec3, back = false): Vec3 {
  if (!turn) return point;
  let p = point;
  for (const axis of back ? [2, 1, 0] : [0, 1, 2]) {
    const angle = deg(back ? -turn[axis] : turn[axis]);
    const [b, c] = [(axis + 1) % 3, (axis + 2) % 3];
    const next: Vec3 = [...p];
    next[b] = p[b] * Math.cos(angle) - p[c] * Math.sin(angle);
    next[c] = p[b] * Math.sin(angle) + p[c] * Math.cos(angle);
    p = next;
  }
  return p;
}

/**
 * The first choices of `show`, then one per slot.
 *
 * @param slots A variant's slots, from the bottom.
 * @returns What can be shown: together and apart first when there is more than one slot, then one for each slot.
 * @example
 * ```ts
 * import { showsOf, variantOf } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(showsOf(variantOf("falcon-9", "block-5")?.slots ?? []));
 * ```
 */
export const showsOf = (slots: readonly string[]): string[] => (slots.length > 1 ? ["together", "apart", ...slots] : [...slots]);

/**
 * A value from outside as something that can be shown.
 *
 * @param value Anything.
 * @param slots The variant's slots.
 * @returns The value if it can be shown, and the first choice (together) for anything else.
 * @example
 * ```ts
 * import { cleanShow, variantOf } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const slots = variantOf("falcon-9", "block-5")?.slots ?? [];
 * console.log(cleanShow("first-stage", slots), cleanShow("nonsense", slots));
 * ```
 */
export function cleanShow(value: unknown, slots: readonly string[]): string {
  const shows = showsOf(slots);
  return typeof value === "string" && shows.includes(value) ? value : shows[0];
}

/**
 * Where each part stands: up the stack joint to joint, or spread apart on a diagonal of the ground, or one part alone.
 *
 * @param parts The parts with their slots, from the bottom.
 * @param show What to show.
 * @param widthOf The width of a part, for spacing when they are apart.
 * @returns A place for each part.
 * @example
 * ```ts
 * import { build } from "@johnmorrisdotca/uchusen-rockets/build";
 * import { placesFor } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const rocket = build({ rocket: "falcon-9", variant: "block-5" });
 * const parts = rocket.parts.map((part) => ({ slot: part.slot, part: part.record }));
 * console.log(placesFor(parts, "apart", (part) => part.diameter / 2).map((place) => place.slot));
 * ```
 */
export function placesFor(parts: readonly { slot: string; part: PartRecord }[], show: string, widthOf: WidthOf): Place[] {
  if ((show === "together" || show === "apart") && parts.some(({ part }) => part.stands)) {
    const stacked = stackOrRow(parts.filter(({ part }) => part.stands?.[show] === undefined), show, widthOf);
    return parts.map(({ slot, part }): Place => {
      const stand = part.stands?.[show];
      if (stand === undefined) return stacked.find((place) => place.slot === slot) as Place;
      return { slot, at: stand ? [...stand.at] : [0, 0, 0], shown: stand !== null, ...(stand?.turn ? { turn: [...stand.turn] } : {}) };
    });
  }
  return stackOrRow(parts, show, widthOf);
}

function stackOrRow(parts: readonly { slot: string; part: PartRecord }[], show: string, widthOf: WidthOf): Place[] {
  if (show === "apart") {
    const widths = parts.map(({ part }) => widthOf(part));
    const total = widths.reduce((sum, width) => sum + width * 2, 0) + (parts.length - 1) * 3;
    let x = -total / 2;
    // along a diagonal of the ground, so they stand clear of each other from the front, the back and the side alike
    return parts.map(({ slot }, i) => {
      const along = (x + widths[i]) * APART_SPREAD;
      const at: Vec3 = [along * Math.SQRT1_2, 0, -along * Math.SQRT1_2];
      x += widths[i] * 2 + 3;
      return { slot, at, shown: true };
    });
  }
  // up the stack, joint to joint; a side booster stands on the ground beside it
  let y = 0;
  return parts.map(({ slot, part }) => {
    const together = show === "together";
    if (part.strapOn) return { slot, at: [together ? part.strapOn.x : 0, together ? (part.strapOn.y ?? 0) : 0, together ? part.strapOn.z : 0] as Vec3, shown: together || show === slot };
    const base = y - (part.joints.bottom?.y ?? 0);
    const at: Vec3 = [0, together ? base : 0, 0];
    y = base + (part.joints.top ? part.joints.top.y : part.height);
    return { slot, at, shown: together || show === slot };
  });
}
