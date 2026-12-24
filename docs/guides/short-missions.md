---
title: Fly short missions
section: how-to
order: 7
description: Put short parts of real flights on a page, each with one goal and three levels, and know where each one starts and what counts.
---

`<uchusen-short>` gives a reader one short part of a real flight to fly by hand, with one clear goal. There are twelve missions, the easiest first. A landing takes from half a minute to a minute, and a launch two to three minutes.

```html
<uchusen-short mission="bullseye" style="height: 480px"></uchusen-short>

<script type="module">
  import "@johnmorrisdotca/uchusen-rockets/short";
</script>
```

The element flies the mission with [`<uchusen-land>`](land-by-hand.md) or [`<uchusen-launch>`](launch-by-hand.md). The keys, the controls on the picture and the ways to crash are the ones in those guides. It needs `three` for the 3D picture, and is flown on flat pictures without WebGL.

The element shows the flight and its score. Your page shows the goal and the level, which it gets from the `uchusen-short` event.

| Attribute | Values | Default |
| --- | --- | --- |
| `mission` | one of the twelve below | `jacklyn` |
| `assist` | `both`, `lean`, `power`, `none` | `both` |
| `speed` | `1`, `2`, `4`, `8`: how many times faster than real time a launch flies. A landing always flies at 1× | `4` for `to-spare` and `eight`, `2` for `last-push` |
| `lang` | `en`, `ja` | the page's language |
| `assets` | a folder URL | the package's `assets` folder |
| `earth-texture` | a folder URL | flat land and sea colours |

## The twelve missions

| `mission` | Name | Goal | Reached | Good | Excellent | About |
| --- | --- | --- | --- | --- | --- | --- |
| `jacklyn` | New Glenn on Jacklyn | Land the first stage near the centre of the barge. | landed on the ship | within 12 m of the centre | within 4 m of the centre, touchdown at 8 km/h or slower | 1 min |
| `sixty` | Sixty satellites, one booster | Land the first stage near the centre of the drone ship. | landed on the ship | within 10 m of the centre | within 3 m of the centre, touchdown at 8 km/h or slower | 30 s |
| `last-push` | The last push | Fly the second stage to orbit, and make the orbit as round as you can. | in orbit | highest and lowest point within 130 km | highest and lowest point within 100 km | 3 min |
| `to-spare` | Propellant to spare | Fly from the pad to orbit, and save as much propellant as you can. | in orbit | at least 5,000 kg of propellant left | at least 6,500 kg of propellant left | 2 min |
| `first-ship` | The first one on a ship | Set the first stage down gently and upright on the drone ship. | landed on the ship | touchdown at 10 km/h or slower, leaning 3° or less | touchdown at 7 km/h or slower, leaning 1° or less | 30 s |
| `two-at-once` | Two at once | Land both side boosters, one after the other, near the centre of their pads. | landed on the pad | within 12 m of the centre | within 4 m of the centre | 1 min |
| `bullseye` | The bullseye | Land as near the centre of the drone ship as you can. | landed on the ship | within 5 m of the centre | within 1.3 m of the centre, as near as the real one | 30 s |
| `slide` | Stop the slide | Stop the sideways slide before the legs touch the deck. | landed on the ship | sideways at 6 km/h or slower | sideways at 3 km/h or slower | 30 s |
| `eight` | Eight engines | Reach orbit, although one of the nine engines stops after 79 seconds. | in orbit | at least 5,000 kg of propellant left | at least 6,200 kg of propellant left, highest and lowest point within 100 km | 3 min |
| `arms` | Into the arms | Bring Super Heavy down between the arms of the launch tower. | caught by the arms | within 2.5 m of the centre | within 1 m of the centre, caught at 6 km/h or slower | 40 s |
| `nearly-empty` | Nearly empty | Land before the propellant runs out, and save what you can. | landed on the ship | at least 700 kg of propellant left | at least 1,400 kg of propellant left | 30 s |
| `flip` | Flip and catch | Stand the ship up in time, and bring it down between the arms. | caught by the arms | within 2.5 m of the centre | within 1 m of the centre, caught at 6 km/h or slower | 40 s |

The length was measured on one flight with both helps, at the speed that the mission starts with.

Each level also asks for everything in the levels before it. A craft that is lost has no level.

`two-at-once` has two flights. After the first, `play()` starts the second. The level is that of the worse of the two.

Only `bullseye` is compared with the real landing, because it is the only one for which a source gives a measured figure: 1.3 m from the centre. The other limits are this package's own choice.

## Choose the assist

| `assist` | The computer | The reader |
| --- | --- | --- |
| `both` | leans the craft and sets the power | steers a landing, and can steer a launch |
| `lean` | leans the craft | sets the power, and steers a landing |
| `power` | sets the power | leans the craft |
| `none` | does nothing | does everything |

The best level is kept for each assist, in the reader's browser only.

## Where each one starts

| Missions | Start |
| --- | --- |
| `sixty`, `last-push`, `two-at-once`, `arms`, `flip` | On the calculated path of the real flight, from [Flight paths](flight-paths.md) |
| `to-spare`, `eight` | On the pad, with the published masses of the Falcon 9 of November 2019. The rocket of `eight` was a smaller one in 2012, and one of its engines stops after 79 seconds, as it did then |
| `jacklyn` | Judged. No record of the path was found, so the height, speed and mass are estimates |
| `first-ship`, `bullseye`, `slide`, `nearly-empty` | Judged. It is the fall of the Falcon 9 of November 2019, moved to that flight's ship. The slide of `slide` and the little propellant of `nearly-empty` are this package's own choice |

The real first stages of `bullseye`, `slide` and `nearly-empty` were lost.

## The sources of what really happened

| Missions | Source |
| --- | --- |
| `jacklyn` | Wikipedia, [New Glenn](https://en.wikipedia.org/wiki/New_Glenn) |
| `sixty`, `to-spare` | Wikipedia, [List of Falcon 9 and Falcon Heavy launches (2010–2019)](https://en.wikipedia.org/wiki/List_of_Falcon_9_and_Falcon_Heavy_launches_(2010%E2%80%932019)) |
| `last-push` | Spaceflight Now, [the timeline of the launch](https://spaceflightnow.com/2019/11/11/launch-timeline-for-falcon-9-launch-of-starlink-satellites/), and GCAT. Data from GCAT (J. McDowell, planet4589.org/space/gcat) |
| `first-ship` | Wikipedia, [SpaceX CRS-8](https://en.wikipedia.org/wiki/SpaceX_CRS-8) |
| `two-at-once` | Wikipedia, [Arabsat-6A](https://en.wikipedia.org/wiki/Arabsat-6A) |
| `bullseye` | Universe Today, [18 January 2016](https://www.universetoday.com/articles/watch-spacex-falcon-9-rocket-almost-stick-droneship-landing-tip-explode-video) |
| `slide` | Wikipedia, [SpaceX CRS-6](https://en.wikipedia.org/wiki/SpaceX_CRS-6) |
| `eight` | Wikipedia, [SpaceX CRS-1](https://en.wikipedia.org/wiki/SpaceX_CRS-1) |
| `arms` | Wikipedia, [Starship flight test 5](https://en.wikipedia.org/wiki/Starship_flight_test_5) |
| `nearly-empty` | Universe Today, [21 June 2016](https://www.universetoday.com/articles/pancaked-spacex-falcon-pulls-port-trio-spectacular-landings) |
| `flip` | Wikipedia, [List of Starship launches](https://en.wikipedia.org/wiki/List_of_Starship_launches) |

## Control it from a script

`play()`, `pause()` and `restart()` control the flight. `level` and `playing` give its current state. The element dispatches `uchusen-short` when a mission is ready, starts, pauses or is over, and between two flights, not on every frame.

```ts no-run
import type { ShortState } from "@johnmorrisdotca/uchusen-rockets/short";

const short = document.querySelector("uchusen-short")!;
short.addEventListener("uchusen-short", (event) => {
  const { mission, phase, level, measures } = (event as CustomEvent<ShortState>).detail;
  if (phase === "over") console.log(mission, level, measures);
});
```

`level` is 0 for not reached, 1 for reached, 2 for good and 3 for excellent. `measures` has what was measured in each flight, in metres, metres a second, degrees and kilograms.
