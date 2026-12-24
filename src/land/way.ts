// What a landing flown by hand begins with: the path that it starts on, and the rocket that is drawn.
import type { ShipId } from "../data/decks.ts";
import type { FlightPath } from "../flightpath/types.ts";
import type { Rocket } from "../replay/vehicles.ts";
import type { Landing } from "./landings.ts";

export async function loadWay({ flight }: Landing, ship?: ShipId): Promise<readonly [FlightPath, Rocket]> {
  const { loadRocket } = await import("../replay/vehicles.ts");
  if (!flight) return Promise.all([import("./newglenn.ts").then(({ newGlennWay }) => newGlennWay()), loadRocket("new-glenn", "7x2", ship)]);
  const { FLIGHT_PATHS, loadFlightPath } = await import("../flightpath/catalogue.ts");
  const entry = FLIGHT_PATHS.find((one) => one.id === flight)!;
  return Promise.all([loadFlightPath(entry.id), loadRocket(entry.rocket, entry.variant, ship)]);
}
