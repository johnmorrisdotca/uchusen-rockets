import { bodySpan } from "../src/journey/forward.ts";
import type { BodySource, State, Stop } from "../src/journey/index.ts";
import { positionKm, type PlannedTrip } from "../src/journey/trip.ts";

export function passingPlanets(source: BodySource, trip: PlannedTrip) {
  const planets = source.stops.filter((stop) => stop.kind === "planet" && stop.id !== trip.from && stop.id !== trip.to);
  return planets.map((stop, index) => ({ stop, at: (index + 1) / (planets.length + 1), count: planets.length }));
}

export function passAt(
  source: BodySource,
  trip: PlannedTrip,
  state: Pick<State, "dateMs" | "positionKm" | "progress">,
  planet: { stop: Stop; at: number; count: number },
  demo: boolean,
) {
  const { stop, at, count } = planet;
  const radius = stop.radiusKm;
  const encounter = demo ? undefined : trip.route?.encounters.find((one) => one.id === stop.id);
  let distanceKm: number;
  if (demo) {
    // Compress the gaps so each planet is in view for part of the trip.
    const along = (state.progress - at) * (count + 1);
    if (Math.abs(along) > 0.45) return null;
    distanceKm = radius * Math.hypot(5, 100 * along);
  } else {
    const p = positionKm(source, stop.id, state.dateMs, trip.frame);
    const [x, y, z] = state.positionKm;
    distanceKm = Math.hypot(p[0] - x, p[1] - y, encounter ? 0 : p[2] - z);
    // The two ellipses meet at the planet's centre, but the turn itself stays outside it.
    if (encounter) distanceKm = Math.max(distanceKm, encounter.radiusKm);
    if (distanceKm > radius * 1000) return null;
  }
  return { distanceKm, span: bodySpan(radius, distanceKm), projected: !!encounter };
}
