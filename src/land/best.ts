// The best score of each landing with each kind of help, kept in the reader's own browser. A browser that refuses to store anything still plays: then the best is forgotten when the page closes.
const KEY = "uchusen-land.best";
const kept = new Map<string, number>();

function read(): Record<string, unknown> {
  try {
    const all: unknown = JSON.parse(globalThis.localStorage?.getItem(KEY) ?? "{}");
    return all && typeof all === "object" ? (all as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** The best score so far, or null. */
export function bestOf(landing: string, assist: string): number | null {
  const name = `${landing}:${assist}`;
  const stored = read()[name];
  const known = Math.max(typeof stored === "number" && stored >= 0 && stored <= 100 ? stored : -1, kept.get(name) ?? -1);
  return known < 0 ? null : known;
}

/** Keeps a score if it is the best. Returns whether it is. */
export function keepBest(landing: string, assist: string, score: number): boolean {
  const best = bestOf(landing, assist);
  if (best !== null && score <= best) return false;
  const name = `${landing}:${assist}`;
  kept.set(name, score);
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify({ ...read(), [name]: score }));
  } catch {
    // no storage: `kept` has it until the page closes
  }
  return true;
}
