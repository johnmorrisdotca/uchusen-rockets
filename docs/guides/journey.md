---
title: Journey mode
section: how-to
order: 7
description: Fly a real rocket or an SPX fleet ship from the Earth to the Moon or a planet. Launch windows from real positions, burns, the flip and the trip's figures, as plain functions.
---

Journey mode plans a trip between two places in the solar system and plays it. The demo page is `journey.html`. The calculations are in this package's `journey` entry, with no DOM and no dependencies, so you can use it on a server, in a test or in your own page.

## Plan a flight

Choose **Plan a flight** to pause on the map. Pick a date in UTC and choose a departure from the dates offered. For a rocket leaving Earth, choose Direct or select the planets to pass on the way to your destination. The page tries the next 18 launch windows for the first planet. If it finds no route, change the date or the planets.

The craft coasts between planets on ellipses in the plane of the orbits. At each pass it turns without a burn. Its speed relative to the planet stays the same. The map shows how much its speed relative to the Sun changes. The closest distance is an estimate of at least five planet radii. The trip figures give the flight time and the fuel for braking where the craft's data allows it. Press **Play** to follow the selected route.

**Real** uses the planets' positions on each date. For a planned pass, it estimates the distance in the plane of the orbit. You may see no other planet close by. **Demo** lines up the other planets along the route and shortens their distances for viewing. It only changes the view. The address keeps your choice.

## Two kinds of craft

A **ballistic** craft is a real rocket. It flies a Hohmann transfer: a burn from a parking orbit, a long coast along half an ellipse, and a braking burn at the destination. It can only leave on certain dates, the launch windows, which the page calculates from the planets' real positions.

A **continuous-thrust** craft is an SPX fleet ship. It accelerates to the halfway point, turns around and decelerates at the same rate (flip and burn). The formulas are relativistic, so they also work for the interstellar trips planned for a later phase. Within the solar system they reduce to `2 sqrt(d / a)`. All seven SPX ships can be chosen, on the figures their specifications print ([the fleet's figures](../fleet/figures.md)), and so can the first Kaminari design.

## The calculations

```ts
import { circularSpeed, flipAndBurn, G0, GM_KM3_S2, hohmann, synodicPeriod } from "@johnmorrisdotca/uchusen-rockets/journey";

const AU = 149_597_870.7;
const mars = hohmann(GM_KM3_S2.sun!, AU, 1.52371034 * AU);
console.log((mars.seconds / 86_400).toFixed(1), "days,", mars.dv1.toFixed(2), "and", mars.dv2.toFixed(2), "km/s");
console.log(synodicPeriod(365.256, 686.98).toFixed(1), "days between windows");
console.log(circularSpeed(GM_KM3_S2.earth!, 6378.137 + 185).toFixed(2), "km/s in a 185 km orbit");

const ship = flipAndBurn(0.5 * AU * 1000, 0.015 * G0, 600);
console.log((ship.frameSeconds / 86_400).toFixed(1), "days at 0.015 g, half an AU");
```

These results are checked against NASA's published figures: about 259 days to Mars, 2.94 and 2.65 km/s, 779.9 days between windows.

## Destinations

The core includes no ephemeris. You provide a `BodySource`: the destinations and their positions at a given time. The demo builds one from [wakusei-planets](https://github.com/johnmorrisdotca/wakusei-planets) (`demo/journey-bodies.ts`), whose positions come from NASA JPL's approximate orbit elements. A simple source with circular orbits is enough to try the planner:

```ts
import { craftOf, planTrip, type BodySource } from "@johnmorrisdotca/uchusen-rockets/journey";

const AU = 149_597_870.7;
const day = 86_400_000;
const circle = (au: number, days: number) => (ms: number) => [au * Math.cos((2 * Math.PI * ms) / day / days), au * Math.sin((2 * Math.PI * ms) / day / days), 0] as const;
const source: BodySource = {
  stops: [
    { id: "earth", name: { en: "Earth", ja: "地球" }, kind: "planet", radiusKm: 6378.137, colour: "#4c88c4" },
    { id: "mars", name: { en: "Mars", ja: "火星" }, kind: "planet", radiusKm: 3396.19, colour: "#c76a3f" },
  ],
  positionAu: (id, ms) => (id === "earth" ? circle(1, 365.256)(ms) : circle(1.52371034, 686.98)(ms)),
  offsetKm: () => [0, 0, 0],
};

const trip = planTrip(source, craftOf("kaminari")!, "earth", "mars", Date.UTC(2026, 10, 4));
console.log(trip.verdict.line);
console.log(Math.round(trip.frameS / 86_400), "days,", Math.round(AU), "km to an AU");
```

## Verdicts

`planTrip` returns a result for every craft. It includes a one-line verdict, and `playable` says whether Play is offered:

| Verdict | Meaning |
| --- | --- |
| `rated` | A published payload figure or an actual flight covers this trip, and the verdict line names it. |
| `at-least` | No figure for this trip, but there is one for a harder trip: a rocket that can put 16.8 t on a Mars transfer can send at least that much toward the Moon. |
| `not-rated` | No figure covers it. The burns are calculated from the physics, and no source says the craft can perform them. |
| `flyby` | It can get there, but the spacecraft's own fuel cannot brake it into orbit: Orion has 1,050 m/s, and Mars capture needs 2.2 km/s. |
| `cannot` | The trip is not possible, and the line gives the reason: not enough fuel, a rocket that can only leave from the Earth or the Moon, or a straight path through the Sun. |
| `ok` | A continuous-thrust ship with enough fuel. |

Every figure for a craft has a source, or is marked as an estimate with an explanation of how it was calculated. The page shows estimates with "est.".

## Playing a trip

A trip is a list of phases (preheat, ignition, ascent, burn, coast, flip, brake, arrival). A real coast takes months, so each phase maps mission time to playback time separately. `stateAt(trip, source, playbackSeconds)` returns the complete state at that moment from only the trip and the time, so any frame can be drawn independently and tests need no clock.

```ts
import { CRAFTS, duration } from "@johnmorrisdotca/uchusen-rockets/journey";

for (const craft of CRAFTS) console.log(craft.name, craft.drive);
console.log(duration(258.8 * 86_400));
```

## What the page draws

The page uses one 2D canvas for the stars, SVG for the map and route, and the package's own line drawing of the craft turned on its side. It uses no WebGL, so there is no context to release. It requests frames only while a trip is playing and the page is on screen, at most 30 a second. The URL keeps your choices (`?from=earth&to=mars&craft=falcon-heavy`). The page opens playing from the start at 1x (the first speed step, about a minute for a trip), with the date and day counting. With reduced motion it opens paused, with Play available. Pause is saved in the URL as `play=0`, and `speed=0` or `play=0` in a link opens it paused.

## What is left after each burn

The side view shows only the parts still attached. A rocket is drawn whole during the countdown and ascent, then as the upper stage with its payload for the departure burn and coast, then as the payload alone from the flip onwards. Saturn V becomes the S-IVB with the Apollo spacecraft, then the command and service module. The Space Launch System becomes its upper stage with Orion, then Orion alone. Falcon Heavy becomes its upper stage with the payload, then the payload in its fairing. Nothing new is drawn: each stage consists of the rocket's own parts (`stageOf` says which), closed up into one stack and fitted to the whole rocket's size, so the scale never changes. A rocket with side boosters, such as Falcon Heavy at liftoff, is drawn from the front so that all its cores are visible.

The trip figures include a Fuel row, showing the propellant used (or n/a with the reason: for most rockets no source gives the engine's specific impulse), and a payload row, "Payload to" the destination.
