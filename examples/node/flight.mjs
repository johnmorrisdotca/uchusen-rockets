import { craftAt, loadFlightPath } from "@johnmorrisdotca/uchusen-rockets/flightpath";

// Starship flight 16's ship at each of its events: height, speed, engines burning, and what the height and speed are based on.
const path = await loadFlightPath("starship-flight-16");
for (const event of path.events.filter((one) => one.vehicle !== "booster")) {
  const ship = craftAt(path, "ship", event.t);
  console.log(`T+${event.t} s`, event.name, `${(ship.height / 1000).toFixed(1)} km`, `${Math.round(ship.speed * 3.6)} km/h`, ship.engines, ship.basis);
}
console.log(path.tracks.ship.ending, "at", path.end, "s");
