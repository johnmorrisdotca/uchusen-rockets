// A swing past Jupiter on the way out. The first leg is the Hohmann the page already flies. At Jupiter the craft turns, unpowered, and the second leg is the ellipse that turn leaves it on. The turn is the one that comes closest to the destination. Nothing here changes a departure from the Moon.
import type { BodySource } from "./bodies.ts";
import { DAY_S, GM_KM3_S2, YEAR_S } from "./constants.ts";
import type { Conic } from "./lunar.ts";
import { conicPoint } from "./lunar.ts";
import { circularSpeed, hohmann, wrapPi } from "./physics.ts";
import { positionKm, windows } from "./trip.ts";

/** How close the flyby is allowed, in Jupiter radii. Voyager 1 passed about this close. It is an estimate, and the plan says so. */
const RADII = 5;
/** A swing is flown only when the destination is this close to the end of the path, in radians (about three degrees). */
const MISS = 0.05;
const BEYOND = new Set(["saturn", "uranus", "neptune"]);
const TAU = 2 * Math.PI;

/**
 * The two coasts of a swing, and where the second one ends relative to the destination.
 * `leg1S` is the coast from the Earth to Jupiter. The drawing asks `swingPoint` for a moment on either coast.
 */
export interface Swing {
  by: "jupiter";
  leg1S: number;
  leg2S: number;
  leg1: Conic;
  leg2: Conic;
  radii: number;
  /** How far the arrival longitude misses the destination, radians. */
  miss: number;
  /** Heliocentric speed change at the Earth, km/s. */
  vInfDepart: number;
  /** Speed relative to the destination at arrival, km/s. */
  vInfArrive: number;
}

/** Where one moment of a swing is: the same fields `conicPoint` returns. */
export function swingPoint(muKm3s2: number, swing: Swing, tau: number): { r: number; theta: number; v: number; x: number; y: number } {
  if (tau <= swing.leg1S) return conicPoint(muKm3s2, swing.leg1, Math.max(0, tau));
  return conicPoint(muKm3s2, swing.leg2, tau - swing.leg1S);
}

/** A Jupiter swing is offered for a rocket leaving the Earth for a planet beyond Jupiter. A ship that burns all the way, and a departure from the Moon, are not offered one. */
export function assistApplies(from: string, to: string, drive: "ballistic" | "continuous"): boolean {
  return drive === "ballistic" && from === "earth" && BEYOND.has(to);
}

const flat = (p: readonly [number, number, number]): number => Math.hypot(p[0], p[1]);
const lon = (p: readonly [number, number, number]): number => Math.atan2(p[1], p[0]);

const meanOf = (nu: number, e: number): number => {
  const wrapped = wrapPi(nu);
  const E = 2 * Math.atan2(Math.sqrt(1 - e) * Math.sin(wrapped / 2), Math.sqrt(1 + e) * Math.cos(wrapped / 2));
  return E - e * Math.sin(E);
};

/** Seconds from the craft's place on an ellipse until it reaches `rStop` on the way out, or null when that radius is outside the ellipse. */
function timeOut(mu: number, conic: Conic, rStop: number): number | null {
  const ra = conic.a * (1 + conic.e);
  const rp = conic.a * (1 - conic.e);
  if (rStop > ra + 1 || rStop < rp - 1) return null;
  const p = conic.a * (1 - conic.e * conic.e);
  const cosT = (p / rStop - 1) / conic.e;
  if (cosT > 1 || cosT < -1) return null;
  const nuT = Math.acos(Math.max(-1, Math.min(1, cosT)));
  const dnu = nuT - wrapPi(conic.nu0);
  if (dnu < -1e-6) return null;
  if (dnu <= 1e-6) return 0;
  const n = Math.sqrt(mu / (conic.a * conic.a * conic.a));
  let dM = meanOf(wrapPi(conic.nu0) + dnu, conic.e) - meanOf(conic.nu0, conic.e);
  if (dM < 0) dM += TAU;
  return dM / n;
}

/** The ellipse of a craft at `r` km, longitude `angle`, with radial and tangential speed in km/s. Null when the path is not a bound ellipse. */
function conicFrom(mu: number, r: number, angle: number, vt: number, vr: number): Conic | null {
  const v2 = vt * vt + vr * vr;
  const energy = v2 / 2 - mu / r;
  if (energy >= -1e-6) return null;
  const h = r * vt;
  if (h <= 0) return null;
  const a = -mu / (2 * energy);
  const e2 = 1 + (2 * energy * h * h) / (mu * mu);
  if (e2 <= 0 || e2 >= 1) return null;
  const e = Math.sqrt(e2);
  const cosNu = (h * h) / (mu * r * e) - 1 / e;
  const sinNu = (vr * h) / (mu * e);
  const nu = Math.atan2(sinNu, cosNu);
  return { a, e, nu0: nu, periLon: angle - nu, dir: 1 };
}

function hohmannConic(r1: number, r2: number, theta0: number): Conic {
  return {
    a: (r1 + r2) / 2,
    e: Math.abs(r2 - r1) / (r1 + r2),
    nu0: r2 >= r1 ? 0 : Math.PI,
    periLon: theta0,
    dir: 1,
  };
}

function radiusOf(source: BodySource, id: string): number {
  return source.stops.find((stop) => stop.id === id)?.radiusKm || 71_492;
}

/**
 * The swing that leaves at `t0`, or null when Jupiter is not at the end of the first leg, or no turn at five radii can reach the destination, or the closest arrival misses it by more than the gate.
 */
export function swingAt(source: BodySource, to: string, t0: number): { swing: Swing; r1: number; r2: number; theta0: number } | null {
  if (!BEYOND.has(to)) return null;
  const mu = GM_KM3_S2.sun!;
  const muJ = GM_KM3_S2.jupiter!;
  const earth = positionKm(source, "earth", t0, "sun");
  const r1 = flat(earth);
  const theta0 = lon(earth);
  let leg1S = hohmann(mu, r1, flat(positionKm(source, "jupiter", t0, "sun"))).seconds;
  let jupiter = positionKm(source, "jupiter", t0, "sun");
  for (let i = 0; i < 4; i += 1) {
    jupiter = positionKm(source, "jupiter", t0 + leg1S * 1000, "sun");
    leg1S = hohmann(mu, r1, flat(jupiter)).seconds;
  }
  const rJ = flat(jupiter);
  const meet = lon(jupiter);
  if (Math.abs(wrapPi(meet - theta0 - Math.PI)) > 0.08) return null;
  const h = hohmann(mu, r1, rJ);
  const vArr = Math.sqrt(mu * (2 / rJ - 1 / h.a));
  const vJ = circularSpeed(mu, rJ);
  const vInf = vJ - vArr;
  if (vInf <= 0.2) return null;
  const rp = RADII * radiusOf(source, "jupiter");
  const eHyp = 1 + (rp * vInf * vInf) / muJ;
  const delta = 2 * Math.asin(Math.min(1, 1 / eHyp));
  const leg1 = hohmannConic(r1, rJ, theta0);

  const held: { best: { swing: Swing; r2: number; sign: 1 | -1; theta: number } | null } = { best: null };
  const consider = (sign: 1 | -1, theta: number): void => {
    if (theta < 0 || theta > delta + 1e-9) return;
    const vt = vJ - vInf * Math.cos(theta);
    const vr = sign * vInf * Math.sin(theta);
    const leg2 = conicFrom(mu, rJ, meet, vt, vr);
    if (!leg2) return;
    let flight = hohmann(mu, rJ, flat(positionKm(source, to, t0, "sun"))).seconds;
    let dest = positionKm(source, to, t0, "sun");
    for (let n = 0; n < 5; n += 1) {
      dest = positionKm(source, to, t0 + (leg1S + flight) * 1000, "sun");
      const next = timeOut(mu, leg2, flat(dest));
      if (next === null || next > 40 * 365.25 * DAY_S) return;
      flight = next;
    }
    const arrive = conicPoint(mu, leg2, flight);
    const miss = wrapPi(arrive.theta - lon(dest));
    if (held.best && Math.abs(miss) >= Math.abs(held.best.swing.miss)) return;
    const ang = Math.sqrt(mu * leg2.a * (1 - leg2.e * leg2.e));
    const nu = wrapPi(arrive.theta - leg2.periLon);
    const vrOut = (mu / ang) * leg2.e * Math.sin(nu);
    const vtOut = (mu / ang) * (1 + leg2.e * Math.cos(nu));
    held.best = {
      r2: flat(dest),
      sign,
      theta,
      swing: {
        by: "jupiter",
        leg1S,
        leg2S: flight,
        leg1,
        leg2,
        radii: RADII,
        miss,
        vInfDepart: h.dv1,
        vInfArrive: Math.hypot(vrOut, vtOut - circularSpeed(mu, arrive.r)),
      },
    };
  };
  for (const sign of [1, -1] as const) {
    for (let k = 0; k <= 24; k += 1) consider(sign, (delta * k) / 24);
  }
  if (held.best) {
    const sign = held.best.sign;
    const theta = held.best.theta;
    const span = delta / 24;
    for (let k = -8; k <= 8; k += 1) consider(sign, theta + (k * span) / 8);
  }
  if (!held.best || Math.abs(held.best.swing.miss) > MISS) return null;
  return { swing: held.best.swing, r1, r2: held.best.r2, theta0 };
}

/**
 * The next dates a rocket can leave the Earth so that a swing past Jupiter arrives near `to`. Soonest first.
 * @param source Where the planets are.
 * @param to The destination's id. A planet inside Jupiter's orbit yields no dates.
 * @param afterMs The earliest departure, milliseconds since 1970.
 * @param count How many dates.
 */
export function assistWindows(source: BodySource, to: string, afterMs: number, count: number): { dateMs: number; days: number; miss: number }[] {
  if (!BEYOND.has(to) || count < 1) return [];
  const found: { dateMs: number; days: number; miss: number }[] = [];
  for (const date of windows(source, "earth", "jupiter", afterMs, 18)) {
    const swing = swingAt(source, to, date.dateMs);
    if (!swing) continue;
    found.push({ dateMs: date.dateMs, days: (swing.swing.leg1S + swing.swing.leg2S) / DAY_S, miss: swing.swing.miss });
    if (found.length >= count) break;
  }
  return found;
}

export interface Encounter {
  id: string;
  seconds: number;
  changeMs: number;
  radiusKm: number;
  excessKmS: number;
}

export interface Route {
  legs: { orbit: Conic; endS: number }[];
  encounters: Encounter[];
  departure: number;
  arrival: number;
}

const sun = GM_KM3_S2.sun!;

/** Peak coast speed relative to the Sun, m/s. A turn can change speed at either end of a leg. */
export function routePeakSpeed(route: Route): number {
  let start = 0;
  let peak = 0;
  for (const { orbit, endS } of route.legs) {
    const duration = endS - start;
    peak = Math.max(peak, conicPoint(sun, orbit, 0).v, conicPoint(sun, orbit, duration).v);
    // The speed is greatest at perihelion, where the mean anomaly is a multiple of 2π.
    const m = meanOf(orbit.nu0, orbit.e);
    const toPeri = (m <= 0 ? -m : TAU - m) / Math.sqrt(sun / orbit.a ** 3);
    if (toPeri <= duration) peak = Math.max(peak, conicPoint(sun, orbit, toPeri).v);
    start = endS;
  }
  return peak * 1000;
}

export function routePoint(route: Route, seconds: number) {
  let start = 0;
  for (const leg of route.legs) {
    if (seconds <= leg.endS) return conicPoint(sun, leg.orbit, Math.max(0, seconds - start));
    start = leg.endS;
  }
  const last = route.legs.at(-1)!;
  return conicPoint(sun, last.orbit, last.endS - (route.legs.at(-2)?.endS ?? 0));
}

// The turn conserves speed in the planet's frame. Its motion matters even at the same radius.
function motion(source: BodySource, id: string, ms: number, angle: number) {
  const before = positionKm(source, id, ms - 60_000, "sun");
  const after = positionKm(source, id, ms + 60_000, "sun");
  const x = (after[0] - before[0]) / 120;
  const y = (after[1] - before[1]) / 120;
  return { radial: x * Math.cos(angle) + y * Math.sin(angle), tangent: y * Math.cos(angle) - x * Math.sin(angle) };
}

function relative(source: BodySource, id: string, ms: number, orbit: Conic, seconds: number) {
  const p = conicPoint(sun, orbit, seconds);
  const planet = motion(source, id, ms, p.theta);
  const h = Math.sqrt(sun * orbit.a * (1 - orbit.e ** 2));
  const radial = (sun / h) * orbit.e * Math.sin(p.theta - orbit.periLon) - planet.radial;
  const tangent = h / p.r - planet.tangent;
  return { p, planet, radial, tangent, excess: Math.hypot(radial, tangent) };
}

// On the first outward or inward crossing, solve for the moving target's radius.
function crossing(source: BodySource, id: string, ms: number, orbit: Conic, outward: boolean) {
  const n = Math.sqrt(sun / orbit.a ** 3);
  const m0 = meanOf(orbit.nu0, orbit.e);
  const end = (outward ? Math.PI : 0) - m0;
  const limit = (end > 0 ? end : end + TAU) / n;
  let seconds = Math.min(limit, hohmann(sun, conicPoint(sun, orbit, 0).r, flat(positionKm(source, id, ms, "sun"))).seconds);
  for (let i = 0; i < 16; i += 1) {
    const dest = positionKm(source, id, ms + seconds * 1000, "sun");
    const cosE = (1 - flat(dest) / orbit.a) / orbit.e;
    if (Math.abs(cosE) > 1) return null;
    const E = (outward ? 1 : -1) * Math.acos(cosE);
    const dm = E - orbit.e * Math.sin(E) - m0;
    const next = (dm > 0 ? dm : dm + TAU) / n;
    if (next > limit + 1 || next > 40 * YEAR_S) return null;
    if (Math.abs(next - seconds) < 1) {
      const p = conicPoint(sun, orbit, next);
      return { orbit, seconds: next, miss: wrapPi(p.theta - lon(dest)) };
    }
    seconds = next;
  }
  return null;
}

// Try both sides of the planet. Refine a crossing in longitude, rejecting a wrap at ±π.
function turn(source: BodySource, id: string, to: string, ms: number, incoming: Conic, seconds: number) {
  const stop = source.stops.find((s) => s.id === id);
  const gm = stop?.muKm3s2 ?? GM_KM3_S2[id];
  if (!stop || !gm || !stop.radiusKm) return null;
  const { p, planet, radial, tangent, excess } = relative(source, id, ms, incoming, seconds);
  if (!(excess > 0)) return null;
  const max = 2 * Math.asin(1 / (1 + (RADII * stop.radiusKm * excess ** 2) / gm));
  const outward = flat(positionKm(source, to, ms, "sun")) > p.r;
  const tryAngle = (angle: number) => {
    const vr = planet.radial + radial * Math.cos(angle) - tangent * Math.sin(angle);
    const vt = planet.tangent + tangent * Math.cos(angle) + radial * Math.sin(angle);
    const orbit = conicFrom(sun, p.r, p.theta, vt, vr);
    if (!orbit) return null;
    const hit = crossing(source, to, ms, orbit, outward);
    if (!hit) return null;
    const radiusKm = (gm / excess ** 2) * (1 / Math.sin(Math.abs(angle) / 2) - 1);
    return { ...hit, angle, radiusKm, excessKmS: excess, changeMs: (Math.hypot(vr, vt) - p.v) * 1000 };
  };
  let previous: ReturnType<typeof tryAngle> = null;
  for (let i = -48; i <= 48; i += 1) {
    const current = i === 0 ? null : tryAngle((max * i) / 48);
    if (current && Math.abs(current.miss) < 1e-6) return current;
    if (current && previous && previous.miss * current.miss < 0 && Math.abs(previous.miss - current.miss) < Math.PI) {
      let lo = previous;
      let hi = current;
      for (let k = 0; k < 24; k += 1) {
        const mid = tryAngle((lo.angle + hi.angle) / 2);
        if (!mid) break;
        if (Math.abs(mid.miss) < 1e-6) return mid;
        if (mid.miss * lo.miss > 0) lo = mid;
        else hi = mid;
      }
    }
    previous = current;
  }
  return null;
}

/** A chain of unpowered turns, starting at an Earth departure window. */
export function routeAt(source: BodySource, to: string, via: string[], dateMs: number): Route | null {
  const first = via[0];
  if (!first) return null;
  const earth = positionKm(source, "earth", dateMs, "sun");
  const r = flat(earth);
  let next = positionKm(source, first, dateMs, "sun");
  let seconds = hohmann(sun, r, flat(next)).seconds;
  for (let i = 0; i < 8; i += 1) {
    next = positionKm(source, first, dateMs + seconds * 1000, "sun");
    seconds = hohmann(sun, r, flat(next)).seconds;
  }
  if (Math.abs(wrapPi(lon(next) - lon(earth) - Math.PI)) > 0.001) return null;
  let orbit = hohmannConic(r, flat(next), lon(earth));
  if (flat(next) < r) orbit.periLon -= Math.PI;
  const departure = relative(source, "earth", dateMs, orbit, 0).excess;
  const legs = [{ orbit, endS: seconds }];
  const encounters: Encounter[] = [];
  let elapsed = seconds;
  for (const [i, id] of via.entries()) {
    const leg = turn(source, id, via[i + 1] ?? to, dateMs + elapsed * 1000, orbit, seconds);
    if (!leg) return null;
    encounters.push({ id, seconds: elapsed, changeMs: leg.changeMs, radiusKm: leg.radiusKm, excessKmS: leg.excessKmS });
    orbit = leg.orbit;
    seconds = leg.seconds;
    elapsed += seconds;
    legs.push({ orbit, endS: elapsed });
  }
  const arrival = relative(source, to, dateMs + elapsed * 1000, orbit, seconds).excess;
  return { legs, encounters, departure, arrival };
}
