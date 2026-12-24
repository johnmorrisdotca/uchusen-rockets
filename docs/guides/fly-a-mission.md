---
title: Fly a mission by hand
section: how-to
order: 7
description: Put a mission on a page in which the reader brings a rocket's first stage home by hand, choose what the computer helps with, and know what counts in the score.
---

`<uchusen-mission>` lets a reader bring the first stage of a Falcon 9 home, from the separation of the stages down onto its drone ship, and gives a score out of 100.

```html
<uchusen-mission assist="both" style="height: 480px"></uchusen-mission>

<script type="module">
  import "@johnmorrisdotca/uchusen-rockets/mission";
</script>
```

The 3D view needs `three`. It loads when the element is on screen.

| Attribute | Values | Default |
| --- | --- | --- |
| `assist` | `both`, `upright`, `power`, `none` | `both` |
| `speed` | `1`, `2`, `4`, `8`: how many times faster than real the clock runs | `4` |
| `slow` | `on`, `off`: back to 1× shortly before each thing to do | `on` |
| `hints` | `on`, `off`: a line that says what to do next | `on` |
| `lang` | `en`, `ja` | the page's language |
| `assets` | a folder URL | the package's `assets` folder |
| `earth-texture` | a folder URL | flat land and sea colours |

## How it is flown

| Control | Keys | On the picture |
| --- | --- | --- |
| Turn the stage round, engines first | T | the **Turn round** button |
| Engine power | W for more, S for less | the lever |
| Steer | the arrow keys | the stick |
| Pause and continue | P | |
| Start again | R | |
| Look around a craft | | drag either picture |

Each control does the same thing at every moment and with every assist. The keys work when the picture has the focus, which `play()` gives it.

1. **Turn it round** soon after the stages separate, so that the engines point the way it falls.
2. **Light the engines** about 60 km up. This is the entry burn. It slows the stage down before the thick air, and brings it back towards its ship.
3. **Stop the engines** when the mark is on the ship.
4. **Steer through the air** with the fins, a little at a time.
5. **Land it** on the deck, as in [Land a rocket by hand](land-by-hand.md).

**The square on the stick is the ship. The mark shows where the stage comes down if the engines stay off from now on.** It is green when that is near enough. Each step away from the middle of the stick is a longer distance than the last, so that both 30 km and 30 m can be seen.

**Air and heat** shows how close the air is to destroying the stage. At 100% it is lost.

The small picture shows the second stage on the path of the real flight.

## Choose the assist

| `assist` | The computer | The reader |
| --- | --- | --- |
| `both` | turns the stage round, holds it upright, sets the power | steers |
| `upright` | holds the stage upright | turns it round, sets the power, steers |
| `power` | sets the power | turns it round, steers, brings it upright |
| `none` | does nothing | does everything |

The computer never steers for the reader: with any assist, a stage that nobody steers misses its ship. The score names the assist, and the best score is kept for each assist in the reader's browser.

With `speed` above 1, the clock goes back to 1× by itself for the turn, the entry burn and the start of the landing. `slow="off"` leaves it at the chosen speed. The landing always runs at 1×.

## What counts

A stage that comes down on its ship gets the points of the Falcon 9 landing: speed at touchdown 40, distance from the centre 25, tilt 20, propellant left 15. [Land a rocket by hand](land-by-hand.md) gives the limits. A stage that is lost in the air gets 0.

## When it is lost

| How it is lost | Why | What to try |
| --- | --- | --- |
| It burns up in the air | it met thick air too fast, or without its engines in front | turn it round early, and burn until the mark is on the ship |
| The air crushes it | the entry burn was too short or too late | light the engines when the line says so |
| It breaks up in the air | it leaned too far in thick air | steer a little at a time |
| It misses its ship | the mark was not on the ship | steer sooner, while there is still height |
| It is lost on the deck | too fast, leaning too far, or out of propellant | see [Land a rocket by hand](land-by-hand.md) |

## The figures

It starts on the calculated path of the real flight of 11 November 2019, where the stages separate. The ship is at its real place.

| Figure | Basis |
| --- | --- |
| Gravity, the turning of the Earth, the air at each height | [Flight physics](flight-physics.md) |
| The stage, its engines and its ship | the Falcon 9 landing in [Land a rocket by hand](land-by-hand.md) |
| The heat at the middle of the end that meets the air | K. Sutton and R. A. Graves, NASA TR R-376, 1971 |
| Three engines for the entry burn | R. D. Braun, B. Sforzo and C. Campbell, NASA (NTRS 20170008535), 2017 |
| Mass where the stages separate: 44,300 kg | no source: what the landing starts with, and what the burn uses |
| Power of the entry burn: 53% | no source: at this power the burn slows the stage as much as the real path does |
| The limits at which it is lost: an air push of 90 kPa, 15 kPa of it from the side, 130 kW of heat on a square metre | no source: this package's own choice. The real path stays inside them, and no fall without the burn does |
| How fast the stage turns, and how strongly the fins steer | no source: this package's own choice |

There is no wind. Flown by the computer alone, the stage comes down like the real one: its burn lasts from T+6:20 to T+6:40, and the real one from T+6:20 to T+6:41.

The flight moves in steps of 1/30 of a second, and the landing in steps of 1/60. The same steering at the same steps always gives the same flight, on a slow screen and on a fast one.

## Control it from a script

`play()`, `pause()` and `restart()` control the flight, and `centre()` turns both pictures back to their craft. `playing` and `score` give its current state. The element dispatches `uchusen-mission` when a flight is ready, starts, pauses or is over, not on every frame.

```ts no-run
import type { MissionState, UchusenMission } from "@johnmorrisdotca/uchusen-rockets/mission";

const mission = document.querySelector<UchusenMission>("uchusen-mission")!;
mission.addEventListener("uchusen-mission", (event) => {
  const { phase, end, score } = (event as CustomEvent<MissionState>).detail;
  if (phase === "over") console.log(end === "landed" ? `${score} of 100` : `lost: ${end}`);
});
```

`end` is `landed`, or how the stage was lost: `hot`, `broke` or `bent` in the air, and the ends of a hand landing on the deck.

The flight pauses when it is off screen or in a hidden tab, and draws nothing while it is paused. A reader who prefers less motion sees one still picture of how it ended.
