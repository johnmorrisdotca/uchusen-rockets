---
title: Launch a rocket by hand
section: how-to
order: 7
description: Put a launch on a page that the reader flies from the pad to orbit, choose what the computer helps with, and know what counts in the score.
---

`<uchusen-launch>` lets a reader fly a Falcon 9 with 60 satellites from its pad to orbit, and gives a score out of 100.

```html
<uchusen-launch assist="both" style="height: 480px"></uchusen-launch>

<script type="module">
  import "@johnmorrisdotca/uchusen-rockets/launch";
</script>
```

The 3D view needs `three`. It loads when the element is on screen. In a browser without WebGL the launch is flown on the picture of its way round the Earth, with the same controls and the same score.

| Attribute | Values | Default |
| --- | --- | --- |
| `assist` | `both`, `tilt`, `power`, `none` | `both` |
| `speed` | `1`, `2`, `4`, `8`: how many times faster than real the clock runs | `2` |
| `slow` | `on`, `off`: back to 1× shortly before each thing to do | `on` |
| `hints` | `on`, `off`: a line that says what to do next | `on` |
| `camera` | `chase`, `ground`, `board` | `chase` |
| `lang` | `en`, `ja` | the page's language |
| `assets` | a folder URL | the package's `assets` folder |
| `earth-texture` | a folder URL | flat land and sea colours |

## How it is flown

| Control | Keys | On the picture |
| --- | --- | --- |
| Lean the nose over (right), or raise it (left) | ← and → | the dial |
| The most power that the engines may give | W for more, S for less | the lever |
| Drop the first stage | Space | the **Drop stage** button |
| Pause and go on | P | |
| Start again | R | |
| Look round the rocket | | drag the picture |

Each control does the same thing at every moment and with every assist. **The lever is always the most power that the engines may give. The computer only takes some off.** At its lower end the engines are off. The keys work when the picture has the focus, which `play()` gives it.

1. **Go straight up**, then lean over a little at a time. The white needle is the nose. The yellow mark is where the computer would point it.
2. **Drop the first stage** when it is empty, after about two and a half minutes. The second engine lights 8 seconds later by itself.
3. **Stop the engine** when the lowest point of the path is over 150 km. That is an orbit, and the flight ends there.

The small picture shows the way the rocket would go if its engines stopped now. Below the ground it is dashed. It grows as the rocket gets faster, and turns green when it no longer meets the air.

**Highest point** and **Lowest point** are those of that same path. On the pad the lowest point is deep in the Earth, and as long as it is there the panel says "Under the ground" in place of a number. It comes up only when the rocket flies fast along the ground: that speed keeps it in orbit, not the height.

**Air load** says how near the air is to breaking the rocket. At 100% it breaks.

## Choose the assist

| `assist` | The computer | The reader |
| --- | --- | --- |
| `both` | leans the rocket, takes power off, drops the empty stage | can steer against it |
| `tilt` | leans the rocket | sets the power, drops the stage, stops the engine |
| `power` | takes power off in thick air, stops the engine in orbit | leans the rocket, drops the stage |
| `none` | does nothing | does everything |

With `both` the flight reaches orbit on its own. The score names the assist, and the best score is kept for each assist in the reader's browser.

With `speed` over 1, the clock comes back to 1× by itself for the first lean, the empty stage, the start of the second engine and the last seconds before orbit. `slow="off"` leaves it at the chosen speed.

## What counts

Only a flight that reaches orbit has points.

| What | Points | All | None |
| --- | --- | --- | --- |
| Lowest point | 30 | 180 km | 120 km |
| How round the orbit is: highest less lowest point | 30 | 40 km | 1,500 km |
| Propellant left in the second stage | 25 | 6,000 kg | 0 kg |
| Greatest air load | 15 | 62% | 100% |

The points fall evenly between the two. For how round it is, they fall with the square root of the distance.

Beside the reader's orbit stands that of the real flight: 298 by 300 km, for the first of its 60 satellites on 14 November 2019. The real second stage lit its engine a second time to make the orbit round. This one does not.

## When it is lost

| How it is lost | Why | What to try |
| --- | --- | --- |
| It falls back | not enough power to hold it up | leave the lever at the top until it is well clear of the pad |
| It breaks up in the air | it turned across the air, or went too fast too low | lean a little at a time, or take power off between 5 and 15 km up |
| It runs out of propellant | it went up too much, leaned over too soon, dropped the first stage too soon, or flew long at low power | the words after the flight say which |
| It comes down again before orbit | the engine stopped too soon, or the empty first stage was never dropped | burn until the lowest point is over 150 km, or drop the stage |

## The figures

| Figure | Basis |
| --- | --- |
| Gravity, the turning of the Earth, the air at each height | [Flight physics](flight-physics.md) |
| First stage: 25,600 kg empty, 395,700 kg of propellant, 7,607 kN at sea level, 8,227 kN and 312 s in space | Wikipedia, Falcon 9 |
| Second stage: 3,900 kg empty, 92,670 kg of propellant, 981 kN and 348 s in space | Wikipedia, Falcon 9 |
| Least power: 57% for the first stage, 39% for the second | Wikipedia, Falcon 9 Block 5 and SpaceX Merlin |
| Fairing: 1,700 kg | Wikipedia, Falcon 9 Full Thrust |
| 60 satellites: 15,600 kg | Wikipedia, List of Falcon 9 and Falcon Heavy launches (2010–2019) |
| 8 seconds from the parting to the second engine | Spaceflight Now, the timeline of the launch of 11 November 2019 |
| The real orbit | GCAT, the satellite catalogue. Data from GCAT (J. McDowell, planet4589.org/space/gcat) |
| How big a fire is, from the propellant left | J. B. Gayle and J. W. Bransford, NASA TM X-53314, 1965 |
| The drag, how fast the rocket turns, how fast the engines answer | no source: this package's own choice |
| The limits at which it breaks: an air push of 50 kPa, or 4 kPa of it from the side | no source: this package's own choice |
| The fairing leaves at 110 km, the way it flies (north-east), and the 150 km that count as an orbit | no source: this package's own choice |
| How it comes apart, and the points | no source: this package's own choice |

There is no wind. The first stage uses all of its propellant here. The real one kept some to land. The dropped stage only falls.

The flight moves in steps of 1/30 of a second. The same steering at the same steps always gives the same flight, on a slow screen and on a fast one.

## Control it from a script

`play()`, `pause()` and `restart()` control the launch, and `centre()` turns the view back to the rocket. `playing` and `score` tell how it stands. The element dispatches `uchusen-launch` when a launch is ready, starts, pauses or is over, not on every frame.

```ts no-run
import type { LaunchState, UchusenLaunch } from "@johnmorrisdotca/uchusen-rockets/launch";

const launch = document.querySelector<UchusenLaunch>("uchusen-launch")!;
launch.addEventListener("uchusen-launch", (event) => {
  const { phase, end, score } = (event as CustomEvent<LaunchState>).detail;
  if (phase === "over") console.log(end === "orbit" ? `${score} of 100` : `lost: ${end}`);
});
```

`end` is `orbit`, or `fell`, `broke`, `dry` or `back` where the rocket was lost.

The launch pauses when it is off screen or in a hidden tab, and draws nothing while it stands still. A reader who prefers less motion sees one still picture of how it was lost.
