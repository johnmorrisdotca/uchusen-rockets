// A damped least-squares solver (Levenberg and Marquardt) with the slopes measured by small steps, and the smooth curve the controls are drawn with. For the flight path scripts only.

export interface Knob {
  key: string;
  start: number;
  /** How far it may sensibly be from its start: the size of a trial step, and the pull back to the start. */
  spread: number;
  /** Leave the start out of the sum: a knob nothing is known about. */
  free?: boolean;
}

export type Values = Record<string, number>;

/** Finds the knobs that make the misses smallest. Each miss is in units of what is tolerable, so 1 is "just about right". */
export function solve(knobs: readonly Knob[], misses: (values: Values) => number[], options: { rounds?: number; log?: string; pull?: number } = {}): { values: Values; cost: number } {
  const n = knobs.length;
  const pull = options.pull ?? 1;
  const toValues = (x: readonly number[]): Values => Object.fromEntries(knobs.map((knob, i) => [knob.key, knob.start + x[i]! * knob.spread]));
  const all = (x: readonly number[]) => {
    const r = misses(toValues(x));
    for (const [i, knob] of knobs.entries()) r.push(knob.free ? 0 : x[i]! * pull);
    return r.map((one) => (Number.isFinite(one) ? one : 1e6));
  };
  const costOf = (r: readonly number[]) => r.reduce((sum, one) => sum + one * one, 0);
  let x = knobs.map(() => 0);
  let r = all(x);
  let cost = costOf(r);
  let damping = 1e-2;
  for (let round = 0; round < (options.rounds ?? 40); round++) {
    const slopes: number[][] = [];
    for (let i = 0; i < n; i++) {
      const moved = [...x];
      moved[i]! += 1e-4;
      const q = all(moved);
      slopes.push(q.map((one, k) => (one - r[k]!) / 1e-4));
    }
    const h = slopes.map((a) => slopes.map((b) => a.reduce((sum, one, k) => sum + one * b[k]!, 0)));
    const g = slopes.map((a) => a.reduce((sum, one, k) => sum + one * r[k]!, 0));
    let better = false;
    const before = cost;
    for (let attempt = 0; attempt < 12; attempt++) {
      const by = linear(h.map((row, i) => row.map((one, j) => (i === j ? one * (1 + damping) + 1e-12 : one))), g.map((one) => -one));
      const next = x.map((one, i) => one + by[i]!);
      const nextR = all(next);
      const nextCost = costOf(nextR);
      if (nextCost < cost) {
        [x, r, cost, better] = [next, nextR, nextCost, true];
        damping = Math.max(1e-9, damping / 5);
        break;
      }
      damping = Math.min(1e9, damping * 4);
    }
    if (!better || (before - cost) / before < 1e-7) break;
  }
  if (options.log) console.log(`${options.log}: cost ${cost.toFixed(3)}, ${knobs.map((knob, i) => `${knob.key} ${(knob.start + x[i]! * knob.spread).toPrecision(5)}`).join(", ")}`);
  return { values: toValues(x), cost };
}

function linear(a: number[][], b: number[]): number[] {
  const n = b.length;
  const m = a.map((row, i) => [...row, b[i]!]);
  for (let c = 0; c < n; c++) {
    let best = c;
    for (let i = c + 1; i < n; i++) if (Math.abs(m[i]![c]!) > Math.abs(m[best]![c]!)) best = i;
    [m[c], m[best]] = [m[best]!, m[c]!];
    const row = m[c]!;
    for (let i = c + 1; i < n; i++) {
      const k = m[i]![c]! / row[c]!;
      if (k !== 0) for (let j = c; j <= n; j++) m[i]![j]! -= k * row[j]!;
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = m[i]![n]!;
    for (let j = i + 1; j < n; j++) sum -= m[i]![j]! * x[j]!;
    x[i] = sum / m[i]![i]!;
  }
  return x;
}

/** A smooth curve through points, that never overshoots them (the slopes of Fritsch and Carlson). Flat beyond the ends. */
export function curve(at: readonly number[], value: readonly number[]): (t: number) => number {
  const n = at.length;
  const h = at.slice(1).map((one, i) => one - at[i]!);
  const d = value.slice(1).map((one, i) => (one - value[i]!) / h[i]!);
  const m = value.map((_, i) => {
    if (i === 0 || i === n - 1) return 0;
    const [a, b] = [d[i - 1]!, d[i]!];
    if (a * b <= 0) return 0;
    const w1 = 2 * h[i]! + h[i - 1]!;
    const w2 = h[i]! + 2 * h[i - 1]!;
    return (w1 + w2) / (w1 / a + w2 / b);
  });
  if (n > 2) {
    m[0] = d[0]! * 1;
    m[n - 1] = d[n - 2]! * 1;
  }
  return (t) => {
    if (t <= at[0]!) return value[0]!;
    if (t >= at[n - 1]!) return value[n - 1]!;
    let i = 0;
    while (t > at[i + 1]!) i++;
    const s = (t - at[i]!) / h[i]!;
    const s2 = s * s;
    const s3 = s2 * s;
    return value[i]! * (2 * s3 - 3 * s2 + 1) + m[i]! * h[i]! * (s3 - 2 * s2 + s) + value[i + 1]! * (3 * s2 - 2 * s3) + m[i + 1]! * h[i]! * (s3 - s2);
  };
}

/** How sharply a control bends at each of its inner points: its change of slope over `loose`, for the sum of misses. */
export const bends = (at: readonly number[], value: readonly number[], loose: number): number[] =>
  at.slice(1, -1).map((one, i) => ((value[i + 2]! - value[i + 1]!) / (at[i + 2]! - one) - (value[i + 1]! - value[i]!) / (one - at[i]!)) / loose);

/** Straight lines through points. Flat beyond the ends. */
export function lines(at: readonly number[], value: readonly number[]): (t: number) => number {
  return (t) => {
    if (t <= at[0]!) return value[0]!;
    if (t >= at[at.length - 1]!) return value[at.length - 1]!;
    let i = 0;
    while (t > at[i + 1]!) i++;
    return value[i]! + ((value[i + 1]! - value[i]!) * (t - at[i]!)) / (at[i + 1]! - at[i]!);
  };
}

/** 0 to 1 over a stretch of time, with no jump in rate. */
export const ease = (t: number, from: number, to: number): number => {
  const s = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return s * s * (3 - 2 * s);
};
