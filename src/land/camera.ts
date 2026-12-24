// The camera of a landing flown by hand. It always looks the same way over the ground, so that left on the picture is always the same left; high up it looks down on the craft and the deck together, and it comes down with the craft. Pure.
import type { Vec3 } from "../physics/vector.ts";
import { fit, type Shot, towards } from "../replay/cameras.ts";
import { add, dot, mix, RAD, sizeOf, unit } from "../replay/place.ts";
import type { Sides } from "./judge.ts";

/** The reader's left and right and away and near, with the camera on this side of the craft (a compass direction, degrees). */
export function sidesFrom(side: number): Sides {
  const [east, south] = [Math.sin(side * RAD), -Math.cos(side * RAD)];
  return { away: [-east, -south], right: [south, -east] };
}

/** What a picture is made from. */
export interface Scene {
  /** The tracked point, metres from the middle of the place to land. */
  at: Vec3;
  nose: Vec3;
  /** How far it still has to go down, metres. */
  gap: number;
  /** The height over sea level that is kept near the lower end of the picture, how much farther off the camera stands than for a craft of 48 m on a deck, and how steeply it looks down at the end, degrees. */
  view: { low: number; far: number; steep: number };
  length: number;
  pivot: number;
  /** The side of the craft that the camera is on, a compass direction, degrees. */
  side: number;
  aspect: number;
  /** How much of the picture lies under words or controls, at its top and at its lower end, 0 to 1. */
  covered: readonly [top: number, foot: number];
  /** How far the craft is moved to the left, as a part of the picture's width. */
  aside: number;
}

const [CLOSE, WIDE] = [40, 84];
export const VIEWS = { deck: { low: 0, far: 1, steep: 7 }, tower: { low: 50, far: 1.5, steep: 14 }, ship: { low: 50, far: 1.15, steep: 14 } } as const;

/** Where the camera stands, in metres from the tracked point. */
export function shotOf({ at, nose, gap, view, length, pivot, side, aspect, covered, aside }: Scene): Shot {
  const [top, foot] = covered;
  const high = gap / (gap + 350);
  const middle = length / 2 - pivot;
  const craft: Vec3 = [nose[0] * middle, nose[1] * middle, nose[2] * middle];
  const away = fit(mix(108, 118, high), mix(104, 80, high), aspect, CLOSE) * (1 + (top + foot) * 0.4) * view.far;
  const eye = add(craft, towards(side, mix(view.steep, 50, high)), away);
  const toCraft = unit(add(craft, eye, -1));
  const deck = unit(add([-at[0], view.low - at[1], -at[2]], eye, -1));
  // the craft over a quarter of the way down the picture, the deck near its lower end, and as wide a view as that needs
  const wanted = Math.acos(Math.min(1, dot(toCraft, deck)));
  const [over, under] = [1 - 2 * mix(top, 1 - foot, 0.27), 2 * mix(top, 1 - foot, mix(0.7, 0.86, high)) - 1];
  let half = Math.tan((CLOSE / 2) * RAD);
  const widest = Math.tan((WIDE / 2) * RAD);
  while (half < widest && Math.atan(over * half) + Math.atan(under * half) < wanted) half *= 1.02;
  // where they are too far apart for that, the craft goes up the picture, but never out of it
  const apart = Math.min(wanted, Math.atan((1 - 2 * mix(top, 1 - foot, 0.14)) * half) + Math.atan(under * half));
  const cos = Math.cos(apart);
  const toDeck = apart < wanted ? add(add([0, 0, 0], toCraft, cos), unit(add(deck, toCraft, -Math.cos(wanted))), Math.sin(apart)) : deck;
  const down = Math.atan(under * half);
  const rise = unit(add(toCraft, toDeck, -cos));
  const look: Vec3 = [0, 1, 2].map((i) => toDeck[i]! * Math.cos(down) + rise[i]! * Math.sin(down)) as unknown as Vec3;
  const { right } = sidesFrom(side);
  const turn = 2 * aside * half * aspect;
  return { eye: [eye[0], Math.max(eye[1], 6 - at[1]), eye[2]], look: add(eye, add(look, [right[0], 0, right[1]], turn), away), up: [0, 1, 0], fov: (2 * Math.atan(half)) / RAD };
}

/** Where a point is on the picture, as parts of it from the top left corner, and whether it is ahead of the camera. */
export function onPicture({ eye, look, up, fov }: Shot, aspect: number, p: Vec3): { x: number; y: number; ahead: boolean } {
  const f = unit(add(look, eye, -1));
  const r = unit([f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]]);
  const u: Vec3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const d = add(p, eye, -1);
  const deep = Math.max(1e-6 * sizeOf(d), dot(d, f));
  const half = Math.tan((fov / 2) * RAD) * deep;
  return { x: 0.5 + dot(d, r) / (2 * half * aspect), y: 0.5 - dot(d, u) / (2 * half), ahead: dot(d, f) > 0 };
}
