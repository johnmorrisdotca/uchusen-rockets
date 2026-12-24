// How well a short mission went: three levels, each with its own limits on what was measured. Pure.

/** What a level can ask for. Metres a second, metres, degrees, kilograms, and parts of what breaks the rocket. */
export type Measure = "speed" | "side" | "distance" | "tilt" | "left" | "low" | "round" | "strain";
/** The most that a level allows of each. For the propellant left and the lowest point it is the least. */
export type Bars = Readonly<Partial<Record<Measure, number>>>;
export type Levels = readonly [reached: Bars, good: Bars, excellent: Bars];
/** 0 is not reached, 1 reached, 2 good and 3 excellent. */
export type Level = 0 | 1 | 2 | 3;
export const LEVEL_NAMES = ["reached", "good", "excellent"] as const;

/** More is better. */
const MORE: readonly Measure[] = ["left", "low"];

export const meets = (key: Measure, bar: number, value: number | undefined): boolean => value !== undefined && (MORE.includes(key) ? value >= bar : value <= bar);

/** The highest level whose limits, and those of the levels under it, are all met. A craft that was lost, or never got to orbit, has none. */
export function levelOf(levels: Levels, safe: boolean, values: Bars): Level {
  if (!safe) return 0;
  const failed = levels.findIndex((bars) => (Object.entries(bars) as [Measure, number][]).some(([key, bar]) => !meets(key, bar, values[key])));
  return (failed < 0 ? 3 : failed) as Level;
}
