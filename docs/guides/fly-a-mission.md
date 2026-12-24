---
title: Fly a mission by hand
section: how-to
order: 7
description: Put a whole mission on a page. The reader flies one stage of a rocket and the computer flies the other. Choose what the computer helps with, and see how the score is calculated.
---

`<uchusen-mission>` lets a reader fly a whole Falcon 9 mission: the launch, the first stage back down onto its drone ship and the second stage into orbit. The reader flies one of the two stages, and the computer flies the other in the small picture. One score out of 100 covers both.

```html
<uchusen-mission assist="both" style="height: 480px"></uchusen-mission>

<script type="module">
  import "@johnmorrisdotca/uchusen-rockets/mission";
</script>
```

The 3D view needs `three`. It loads when the element is on screen.

| Attribute | Values | Default |
| --- | --- | --- |
| `start` | `pad`, or `separation` for the way home only | `pad` |
| `craft` | `first`, `second`: the stage that the reader flies once the two have separated. A swap changes it | `first` |
| `assist` | `both`, `upright`, `power`, `none` | `both` |
| `speed` | `1`, `2`, `4`, `8`: how many times faster than real time the clock runs | `4` |
| `slow` | `on`, `off`: goes back to 1× shortly before each thing the reader has to do | `on` |
| `hints` | `on`, `off`: a line that says what to do next | `on` |
| `lang` | `en`, `ja` | the page's language |
| `assets` | a folder URL | the package's `assets` folder |
| `earth-texture` | a folder URL | flat land and sea colours |

## How it is flown

| Control | Keys | On the picture |
| --- | --- | --- |
| Engine power | W for more, S for less | the lever |
| Lean the nose, on the way to orbit | the left and right arrow keys | the dial |
| Drop the first stage | Space | the **Drop stage** button |
| Turn the first stage around, engines first | T | the **Turn around** button |
| Steer the first stage | the arrow keys | the stick |
| Fly the other stage | X | the two arrows on the small picture |
| Pause and continue | P | |
| Start again | R | |
| Look around a craft | | drag either picture |

Each control does the same thing at every moment and with every assist. The keys work when the picture has the focus, which `play()` gives it.

**The launch** is flown as in [Launch a rocket by hand](launch-by-hand.md), until the first stage has only the propellant it needs for the way home and is dropped.

**The first stage** comes home in five steps:

1. **Turn it around** soon after the stages separate, so that the engines point in the direction it is falling.
2. **Light the engines** about 60 km up. This is the entry burn. It slows the stage down before it reaches thick air and brings its path back towards the ship.
3. **Stop the engines** when the mark is on the ship.
4. **Steer through the air** with the fins, a little at a time.
5. **Land it** on the deck, as in [Land a rocket by hand](land-by-hand.md).

**The square on the stick is the ship. The mark shows where the stage will come down if the engines stay off.** It is green when that is near enough. Distances are squeezed towards the edge of the stick, so that both 30 m and 30 km can be seen.

**Air and heat** shows how close the stage is to being destroyed by the air. At 100% it is lost.

**The second stage** flies on to orbit. Its engine lights by itself. It has to be stopped when the lowest point of the path is high enough.

A swap changes nothing about the flight itself. The lever stays where the computer had it, and each picture keeps the view the reader chose. When one stage has finished, the other flies on until it has finished too.

With `start="separation"`, the small picture shows the second stage on the path of the real flight, and there is nothing to swap.

## Choose the assist

| `assist` | The computer | The reader |
| --- | --- | --- |
| `both` | leans the rocket, sets the power, drops the first stage and turns it around | steers the first stage |
| `upright` | leans the rocket on the way up, holds the first stage upright on the way down | sets the power, drops the first stage, turns it around, steers |
| `power` | sets the power | leans the rocket, drops the first stage, turns it around, steers, brings it upright |
| `none` | does nothing | does everything |

The assist is for the stage that the reader flies. The computer flies the other one by itself. It never steers the first stage for the reader, so a stage that nobody steers misses its ship, whatever the assist. The score names the assist, and the best score is kept for each start and each assist in the reader's browser.

With `speed` above 1, the clock goes back to 1× by itself for each thing that the reader has to do. `slow="off"` leaves it at the chosen speed. A landing by the reader always runs at 1×.

## What counts

The landing of the first stage counts for 50 points and the orbit of the second for 50. Each is scored as in its own guide, and half of those points count here:

- the landing: speed at touchdown 40, distance from the centre 25, tilt 20, propellant left 15. [Land a rocket by hand](land-by-hand.md) gives the limits.
- the orbit: lowest point 30, difference between highest and lowest point 30, propellant left 25, greatest air load 15. [Launch a rocket by hand](launch-by-hand.md) gives the limits. Only the limit for propellant is different: 1.6 t left gives full points, because the first stage keeps some of the rocket's propellant for its way home. That is also what the computer has left on this flight.

A lost stage scores 0, whoever was flying it. With `start="separation"`, the landing counts for all 100 points.

## When it is lost

| How it is lost | Why | What to try |
| --- | --- | --- |
| It burns up in the air | it reached thick air too fast, or without its engines pointing forward | turn it around early, and burn until the mark is on the ship |
| The air crushes it | the entry burn was too short or too late | light the engines when the line says so |
| It breaks up in the air | it leaned too far in thick air | steer a little at a time |
| It misses its ship | the mark was not on the ship | steer sooner, while there is still height |
| The rocket is lost on the way up | see [Launch a rocket by hand](launch-by-hand.md). Before separation, both stages are lost | |
| It is lost on the deck | too fast, leaning too far, or out of propellant | see [Land a rocket by hand](land-by-hand.md) |

## The figures

The rocket, its pad and the place of its ship are those of the real flight of 11 November 2019. With `start="separation"` the flight begins on the calculated path of that flight, where the stages separate.

| Figure | Basis |
| --- | --- |
| Gravity, the turning of the Earth, the air at each height | [Flight physics](flight-physics.md) |
| The rocket, its engines and its pad | [Launch a rocket by hand](launch-by-hand.md) |
| Propellant that the first stage keeps for its way home, from the pad: 28,700 kg | no source: this package's own estimate, see below |
| The stage, its engines and its ship | the Falcon 9 landing in [Land a rocket by hand](land-by-hand.md) |
| Heating at the centre of the end that faces the air | K. Sutton and R. A. Graves, NASA TR R-376, 1971 |
| Three engines for the entry burn | R. D. Braun, B. Sforzo and C. Campbell, NASA (NTRS 20170008535), 2017 |
| Mass where the stages separate: 54,300 kg from the pad, 44,300 kg with `start="separation"` | no source: from the pad, the empty stage plus the propellant it keeps; from separation, the mass at the start of the landing plus what the burn uses |
| Power of the entry burn: 65% from the pad, 53% with `start="separation"` | no source: at this power the burn slows the stage as much as the real path does |
| The limits at which it is lost: an air pressure of 90 kPa, or 15 kPa from the side, 130 kW of heat on a square metre | no source: this package's own choice. The real path stays within them; a fall without the burn never does |
| How fast the stage turns, and how strongly the fins steer | no source: this package's own choice |

There is no wind.

**Why 28,700 kg.** It is the propellant that three engines burn at full power in the 21 seconds of the real entry burn, plus the propellant that the landing starts with. With it, the stages separate at 2,340 m/s, about 1% faster than on the real flight, and the first stage comes back to the real place of its ship.

**The burn is longer than the real one.** Flown by the computer alone from the pad, the entry burn lasts 31 seconds, from T+6:08 to T+6:40, and the real one lasted 21. The stage is heavier where it separates than on the calculated path of the real flight, so slowing it down takes longer. With `start="separation"` the burn is close to the real one: T+6:20 to T+6:40, against T+6:20 to T+6:41.

The flight moves in steps of 1/30 of a second, and the landing in steps of 1/60. The same steering always gives the same flight, on a slow computer or a fast one.

## Control it from a script

`play()`, `pause()` and `restart()` control the flight, `swap()` changes the two stages, and `centre()` points both pictures back at their craft. `playing` and `score` give its current state. The element sends `uchusen-mission` when a flight is ready, starts, pauses or ends, when the stages separate, and when one stage has finished or is taken over. It does not send it on every frame.

```ts no-run
import type { MissionState, UchusenMission } from "@johnmorrisdotca/uchusen-rockets/mission";

const mission = document.querySelector<UchusenMission>("uchusen-mission")!;
mission.addEventListener("uchusen-mission", (event) => {
  const { phase, first, second, score } = (event as CustomEvent<MissionState>).detail;
  if (phase === "over") console.log(`${score} of 100: ${first}, ${second}`);
});
```

`first` is `landed`, or how the first stage was lost: `hot`, `broke` or `bent` in the air, or one of the ways a landing by hand can fail. `second` is `orbit`, or how the second stage was lost, as in a launch by hand. Each is `null` until then. If the rocket is lost before separation, `second` says how, and `first` stays `null`.

The flight pauses when it is off screen or in a hidden tab, and draws nothing while it is paused. A reader who prefers less motion sees one still picture of how it ended.
