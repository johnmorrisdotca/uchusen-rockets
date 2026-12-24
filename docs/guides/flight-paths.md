---
title: Flight paths
section: how-to
order: 8
description: Position, height, speed and attitude of the booster and the ship at any second of each Starship flight. Heights and speeds are marked as recorded, planned or calculated.
---

The `flightpath` entry has the paths of Starship's 16 test flights of one Falcon 9 landing on a drone ship, and of one Falcon Heavy whose three boosters all landed. For any second of a flight, it returns the position, height, speed, direction and attitude of each craft, and how many engines are burning. It also returns what the height and speed are based on.

It uses no DOM, no clock and no other package, so it runs in a browser, in Node and in a test. It draws nothing.

## Read a path

`FLIGHT_PATHS` lists the flights. `loadFlightPath` loads one of them (1 to 7 KB gzipped). `craftAt` returns the state of a craft at a time, in seconds after liftoff.

```ts
import { craftAt, FLIGHT_PATHS, loadFlightPath } from "@johnmorrisdotca/uchusen-rockets/flightpath";

console.log(FLIGHT_PATHS.map((flight) => flight.id));

const path = await loadFlightPath("starship-flight-16");
const booster = craftAt(path, "booster", 220);
console.log((booster.height / 1000).toFixed(0), "km up,", Math.round(booster.speed * 3.6), "km/h,", booster.basis);
console.log("booster", path.tracks.booster?.ending, "and ship", path.tracks.ship?.ending);
```

The craft are `stack`, `booster` and `ship`. `path.crafts` lists the craft that separate from the stack, with their names in English and Japanese, when they separate and how they end. On flight 1 the stages never parted, so only `stack` has a path. On the Falcon 9 `booster` is the first stage and `ship` is the second stage, whose path ends just after it reaches orbit. The Falcon Heavy has two more, the side boosters `side-left` and `side-right`: there `booster` is the centre core and `ship` is the upper stage. `path.crafts` also says which landing pad a craft comes down on (`pad`).

| Field | What it is |
| --- | --- |
| `latitude`, `longitude` | Degrees north and east |
| `height` | Metres above the WGS 84 ellipsoid, measured at the tracked point near the middle of the craft |
| `base` | The same for the lower end of the engines |
| `speed`, `climb` | Metres a second over the ground, and upwards. `speed` includes the climb, as on the webcast |
| `heading` | Direction of travel over the ground, in degrees from north towards east. `null` when the craft stands still or moves straight up or down |
| `turn` | The attitude, as a quaternion (x, y, z, w) |
| `engines` | How many engines are burning |
| `event` | The latest event of this craft |
| `basis` | What the height and speed are based on: `recorded`, `planned` or `calculated` |
| `phase` | `waiting` on the pad, `joined` to the stack, `flying` or `ended` |

After the end of its path a craft stays at its last point, and `phase` is `ended`. The track's `ending` is `caught`, `landed`, `splashdown`, `lost`, `orbit` or `parted`. The path of a `lost` craft stops at the last moment that a source describes. Its fall after that is not included.

The same on a server, as a plain script (`examples/node/flight.mjs`):

```js
import { craftAt, loadFlightPath } from "@johnmorrisdotca/uchusen-rockets/flightpath";

// Starship flight 16's ship at each of its events: height, speed, engines burning, and what the height and speed are based on.
const path = await loadFlightPath("starship-flight-16");
for (const event of path.events.filter((one) => one.vehicle !== "booster")) {
  const ship = craftAt(path, "ship", event.t);
  console.log(`T+${event.t} s`, event.name, `${(ship.height / 1000).toFixed(1)} km`, `${Math.round(ship.speed * 3.6)} km/h`, ship.engines, ship.basis);
}
console.log(path.tracks.ship.ending, "at", path.end, "s");
```

## Move a 3D model

`turn` rotates a model of this package, whose nose points along +y and whose heat shield faces +z. The scene has east along +x, up along +y and south along +z. Put the model's tracked point at the returned position. It is `track.pivot` metres above the lower end of the engines, along the body.

In a frame loop, pass a state from `emptyState` as the last argument. `craftAt` then fills that object and allocates nothing. One call takes about 0.2 microseconds on a desktop computer.

```ts
import { craftAt, emptyState, loadFlightPath } from "@johnmorrisdotca/uchusen-rockets/flightpath";

const path = await loadFlightPath("starship-flight-8");
const ship = emptyState();
for (let t = 0; t < 600; t += 1 / 60) craftAt(path, "ship", t, ship);
console.log(ship.phase, path.tracks.ship?.ending);
```

## Recorded, planned or calculated

| `basis` | When |
| --- | --- |
| `recorded` | Between webcast readings of the height or the speed that are at most 25 seconds apart, and within half a second of an event whose flown time is reported |
| `planned` | Within half a second of an event that has only the time published before the launch |
| `calculated` | Everywhere else. The thrust, gravity and air between the known points give the height and speed |

`basis` is about the height and speed only. **The track over the ground and the attitude are always calculated**, because no source gives them second by second. No wind is included.

Each event in `path.events` has its own `basis` and a `source`: the page its time comes from, or how the time was calculated. When a flown time replaces a planned one, `planned` has the earlier figure.

## What is known and what is assumed

Flights 11 to 16 have readings of height and speed from the webcast, about one a second while the picture shows them. After stage separation there are no booster readings for 50 to 75 seconds, and no readings of the ship's height for about 4.5 minutes. On flights 11 to 15 the booster's speed is not shown for its last 5 to 38 seconds. The other flights have a few reported heights or none. Every flight also has the times of its events, and every Starship flight has a published orbit, which in most cases is an estimate.

Each path is calculated so that it passes through the known points and ends as reported. Where that was not enough, something had to be assumed:

| Flight | Known heights and speeds | Assumed | Why |
| --- | --- | --- | --- |
| 16 | Webcast: the booster all the way, the ship for 10 minutes | None | |
| 15 | Webcast: the booster all the way, the ship for 11 minutes | The booster ends 60 m above the water | SpaceX reports it destroyed just above the water, without a height. Wikipedia's launch list calls it a controlled splashdown |
| 14 | Webcast: the booster all the way, the ship for 11 minutes | None | |
| 13 | Webcast: the booster all the way, the ship for 11 minutes | The ship's splashdown was on time. Its place is calculated | Only the ocean is reported |
| 12 | Webcast: the booster all the way, the ship almost to the end | The booster ends at 375 s, not at the reported 380 s. The ship's place is calculated | The booster's readings reach the water at 375 s. Only the ocean is reported for the ship |
| 11 | Webcast: the booster all the way, the ship for 40 minutes | The ship's splashdown was on time, in the middle of its target area | Only the area is reported |
| 10 | Three heights, and the booster's highest point | The booster came down 30 km from the pad, and the ship in the middle of its target area. The climb's engines stopped at 142 km | The booster's place is not reported. The ship was at 145 km later, and 142 km fits that |
| 9 | One height, and the booster's highest point | The booster flew as planned, towards a point 30 km from the pad, until it was lost. The ship's path is that of a ship falling side-on, without lift. From 1,320 s it is shown tumbling, one turn every 2 minutes | The booster's place is not reported. The ship lost attitude control between 22 and 26 minutes, and no rate is reported |
| 8 | None | The ship coasted from 485 s until it was lost at 575 s. From 488 s it is shown tumbling, one turn every 27 seconds | Four of its six engines had failed, and the effect of the other two is not known. It was seen tumbling, and no rate is reported |
| 7 | One height, and the booster's highest point | The ship coasted from 506 s until it was lost at 683 s | Contact ended at 506 s |
| 6 | None | The ship's place is calculated | Only the ocean is reported |
| 5 | One height, at stage separation | The ship's place is calculated | Only the ocean is reported |
| 4 | None | The booster came down 30 km from the pad. The ship's place is calculated | The booster's place is not reported. The ship's is reported only as north-west of Australia |
| 3 | Four heights, and the booster's highest point | The booster came down 30 km from the pad. The ship's path is that of a ship falling side-on, without lift. From 815 s it is shown rolling, one turn every 2 minutes | The booster's place is not reported. The ship began to roll several minutes after engine cutoff, and no rate is reported |
| 2 | Three heights and one speed | How hard the booster was still burning when it broke up | It is set by where weather radar saw the debris |
| 1 | One height, and the highest point with its speed | From 172 s the stack's path is that of a stack falling nose first, without thrust. From 160 s it is shown making three loops | It was turning over with engines still burning. One report gives "over 3" loops, from 160 s until it was destroyed |
| Falcon 9 | None. The shape of its climb comes from another flight's readings | The drone ship was 650 km from the pad, east of Charleston. The flight was on time. The second stage's engine stopped at a height of 165 km, in an orbit of 160 by 300 km | Only the rough place and the planned times are published. The satellites were released at 298 by 303 km, after a second burn of 2 seconds |
| Falcon Heavy | None. The shape of its climb comes from the first Falcon Heavy's figures of 2018 | The flight was on time, and both side boosters landed at the one time that the plan gives. The drone ship was 990 km from the pad. The upper stage's engine stopped at a height of 170 km, in an orbit of 170 by 200 km | Only the planned times and the places are published. Other reports put the drone ship 967 to 970 km away. No source gives the first orbit |

The distance of 30 km for a booster comes from other flights. Flight 6's booster came down 32 km from the pad, and the readings of flights 11, 13 and 14 give 28 to 50 km.

The stack of flight 1 and the ships of flights 3, 8 and 9 had lost their steering, and sources say that they turned over. `craftAt` adds the turning to `turn`, and the track's `tumble` has its start, number of turns, axis and source. The turning starts slowly and does not change the path. Except on flight 1, the number of turns is chosen, and `tumble.chosen` is `true`.

On flights 3 and 9 the lowest point of the ship's orbit was also changed, so that the ship passes through the height where it was lost. It is −39 km on flight 3, where the sources give −50 and −54 km. It is −8 km on flight 9, where they give 5 and −15 km.

## How accurate it is

- **Flights 11 to 16:** the path is within 101 km/h and 1.2 km of the readings it was fitted to. They are all the readings of the first 640 seconds, and one every 20 seconds after that. Compared with all 9,621 readings, the largest differences are 110 km/h and 1.2 km. Below a height of 10 km the path is within 0.4 km. Above it the webcast shows whole kilometres only.
- **Flights 1 to 10:** the path is within 1.6 km of every reported height. Between those heights there is nothing to compare it with, so its error is not known.
- **Where a flight ends:** a craft that was caught ends at the tower's arms. For the others, see the table above.

`path.within` has the largest differences for each flight. The tests limit them to 120 km/h and 1.3 km. The exception is the booster of flight 2, which may be 1.6 km from a height that is reported as "about 90 km".

Use the paths for pictures, teaching and comparison. They are not tracking data.

## How a path is made

`scripts/make-flightpaths.ts` calculates the paths before a release. It flies each craft with this package's [flight physics](flight-physics.md): the Earth's gravity with its flattening, the air, the drag and the thrust. It adjusts the thrust and the steering until the path passes through the known points.

The result is stored as points with a cubic curve between them. A long coast in orbit is stored as one point, and the rest of it is calculated when the flight loads. That takes a few milliseconds. All 18 flights together are about 83 KB gzipped, and a page loads only the flights it asks for.

The times and orbits come from SpaceX, Jonathan's Space Report, GCAT, Wikipedia and Spaceflight Now. Each event's `source` names its page. The webcast readings come from the MIT-licensed [flight-replay](https://github.com/egnaro9/flight-replay) project, which read them from the picture. SpaceX has not published them as data. [NOTICE.md](../../NOTICE.md) has the licences.
