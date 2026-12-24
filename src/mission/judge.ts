// One result for both stages: a hundred points, half of them from the first stage's landing and half from the second stage's orbit. Pure.
import { scoreOf as landed } from "../land/judge.ts";
import type { Landing } from "../land/landings.ts";
import type { End, Launch, Fly as Rising } from "../launch/fly.ts";
import { POINTS, scoreOf as raised } from "../launch/judge.ts";
import type { Home } from "./home.ts";

export interface Part<End> {
  end: End;
  /** Out of 50. */
  points: number;
}

export interface Result {
  first: Part<Exclude<Home["end"], null>> | null;
  second: Part<End>;
  /** Out of 100. */
  total: number;
}

/** Each stage has half of the points. */
export const HALF = 50;
/** Kilograms left in the second stage that have all of their points. The rocket gives up speed so that the first stage can come home, so there is far less left than after a launch alone: this is what the computer has left on this flight. */
const LEAVES = 1_600;

/** The score of the way to orbit, out of 100: as a launch alone is judged, with this flight's own measure of what is left. */
export function orbitScore(launch: Launch, up: Rising): number {
  const { end, total, points, values } = raised(launch, up);
  return end === "orbit" ? total - points.left + Math.round(POINTS.left.most * Math.min(1, values.left / LEAVES)) : 0;
}

export function resultOf(launch: Launch, landing: Landing, up: Rising, home: Home | null): Result {
  const half = (score: number): number => Math.round((score * HALF) / 100);
  const first = home?.end ? { end: home.end, points: home.land?.touch ? half(landed(home.land.touch, landing).total) : 0 } : null;
  const second = { end: up.end!, points: half(orbitScore(launch, up)) };
  return { first, second, total: (first?.points ?? 0) + second.points };
}
