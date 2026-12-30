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

The 3D view needs `three`. It loads when the element is on screen. In a browser without WebGL the reader flies the launch on a flat picture of its path around the Earth, with the same controls and the same score.

| Attribute | Values | Default |
| --- | --- | --- |
| `assist` | `both`, `tilt`, `power`, `none` | `both` |
| `speed` | `1`, `2`, `4`, `8`: how many times faster than real time the clock runs | `2` |
| `slow` | `on`, `off`: back to 1× shortly before each thing to do | `on` |
| `hints` | `on`, `off`: a line that says what to do next | `on` |
| `camera` | `chase`, `ground`, `board` | `chase` |
| `build`, `payload` | a rocket from parts and its load: see [Fly a rocket of your own](fly-your-own-rocket.md) | the Falcon 9 |
| `lang` | `en`, `ja` | the page's language |
| `assets` | a folder URL | the package's `assets` folder |
| `earth-texture` | a folder URL | flat land and sea colours |

## How it is flown

| Control | Keys | On the picture |
| --- | --- | --- |
| Lean the nose over (→) or raise it (←) | ← and → | the dial |
| The highest power that the engines may use | W for more, S for less | the lever |
| Drop the first stage | Space | the **Drop stage** button |
| Pause and continue | P | |
| Start again | R | |
| Look around the rocket | | drag the picture |

The gauge beside the lever is the fuel left in the stage that is burning, as a part of what it held on the pad. The exact kilograms are in the numbers at the top.

Each control does the same thing at every moment and with every assist. **The lever always sets the highest power that the engines may use. The computer can only reduce it.** At the bottom of the lever the engines are off. The keys work when the picture has the focus, which `play()` gives it.

1. **Go straight up**, then lean over a little at a time. The white needle is the nose. The yellow mark is where the computer would point it.
2. **Drop the first stage** when it is empty, after about two and a half minutes. The second engine lights 8 seconds later by itself.
3. **Stop the engine** when the lowest point of the path is over 150 km. That is an orbit, and the flight ends there.

The small picture shows the way the rocket would go if its engines stopped now. Below the ground it is dashed. It grows as the rocket gets faster, and turns green when it no longer meets the air.

**Highest point** and **Lowest point** are those of that same path. On the pad the lowest point is deep in the Earth, and until it comes up the panel says "Under the ground" instead of a number. It comes up only when the rocket flies fast sideways. That speed, not the height, keeps a rocket in orbit.

**Air load** shows how close the push of the air is to breaking the rocket. At 100% it breaks.

## Go back

**−30 s** and **−10 s** take the launch back, and the slider takes it to any moment. The launch then waits there. Continue, and you fly on from that moment: what came after it is gone. **Play back** shows the flight so far again and changes nothing.

On a narrow or low picture these controls appear only while the launch is paused or over.

A flight that you continued after going back still gets its points, but it is not kept as the best score.

## Choose the assist

| `assist` | The computer | The reader |
| --- | --- | --- |
| `both` | leans the rocket, reduces the power, drops the empty stage | can steer against it |
| `tilt` | leans the rocket | sets the power, drops the stage, stops the engine |
| `power` | reduces the power in thick air, stops the engine in orbit | leans the rocket, drops the stage |
| `none` | does nothing | does everything |

With `both` the flight reaches orbit on its own. The score names the assist, and the best score is kept for each assist in the reader's browser.

With `speed` above 1, the clock goes back to 1× by itself for the first lean, the empty stage, the start of the second engine and the last seconds before orbit. `slow="off"` leaves it at the chosen speed.

## What counts

Only a flight that reaches orbit gets points.

| What | Points | All | None |
| --- | --- | --- | --- |
| Lowest point | 30 | 180 km | 120 km |
| How round the orbit is: the highest point minus the lowest | 30 | 40 km | 1,500 km |
| Propellant left in the second stage | 25 | 6,000 kg | 0 kg |
| Greatest air load | 15 | 62% | 100% |

The points fall evenly between the two. For the roundness of the orbit, they fall with the square root of the difference.

The real flight's orbit is shown beside the reader's: 298 by 300 km, for the first of its 60 satellites on 14 November 2019. The real second stage lit its engine a second time to make the orbit round. This one does not.

## When it is lost

| How it is lost | Why | What to try |
| --- | --- | --- |
| It falls back | not enough power to hold it up | leave the lever at the top until it is well clear of the pad |
| It breaks up in the air | it turned its side to the air, or went too fast too low | lean a little at a time, or reduce the power between 5 and 15 km up |
| It runs out of propellant | it climbed too steeply, leaned over too soon, dropped the first stage too soon, or flew long at low power | the words after the flight say which |
| It comes down again before orbit | the engine stopped too soon, or the empty first stage was never dropped | burn until the lowest point is over 150 km, or drop the stage |

A rocket that runs out of propellant or comes down again first falls whole and tumbling. The way up and down again can take an hour, and is shown in a few seconds. It breaks where the air pushes with 4 kPa from the side, the same limit as in the flight, or at 20 km at the latest. A path that stays above the thick air goes round the Earth for longer than is shown here, and the result says so.

When the rocket breaks up, the picture follows its pieces until they fall to the sea or the ground. A long fall is shown faster than it is, in 14 seconds. The X closes the result, to see the picture behind it. Once the flight is over, the wheel, the arrows, Space and a swipe on the picture move the page again.

## The figures

| Figure | Basis |
| --- | --- |
| Gravity, the turning of the Earth, the air at each height | [Flight physics](flight-physics.md) |
| First stage: 25,600 kg empty, 395,700 kg of propellant, 7,607 kN at sea level, 8,227 kN and 312 s in space | Wikipedia, Falcon 9 |
| Second stage: 3,900 kg empty, 92,670 kg of propellant, 981 kN and 348 s in space | Wikipedia, Falcon 9 |
| Least power: 57% for the first stage, 39% for the second | Wikipedia, Falcon 9 Block 5 and SpaceX Merlin |
| Fairing: 1,700 kg | Wikipedia, Falcon 9 Full Thrust |
| 60 satellites: 15,600 kg | Wikipedia, List of Falcon 9 and Falcon Heavy launches (2010–2019) |
| 8 seconds from the separation to the start of the second engine | Spaceflight Now, the timeline of the launch of 11 November 2019 |
| The real orbit | GCAT, the satellite catalogue. Data from GCAT (J. McDowell, planet4589.org/space/gcat) |
| How big a fire is, from the propellant left | J. B. Gayle and J. W. Bransford, NASA TM X-53314, 1965 |
| The drag, how fast the rocket turns, how fast the engines answer | no source: this package's own choice |
| The limits at which it breaks: an air push of 50 kPa, or 4 kPa of it from the side | no source: this package's own choice |
| The height at which the fairing separates (110 km), the direction of the flight (north-east), and the 150 km that count as an orbit | no source: this package's own choice |
| How it tumbles and comes apart, how the air slows the pieces, and the points | no source: this package's own choice |

There is no wind. The first stage uses all of its propellant here. The real one kept some to land. The dropped stage simply falls.

The flight moves in steps of 1/30 of a second. The same steering at the same steps always gives the same flight, on a slow screen and on a fast one.

## Control it from a script

`play()`, `pause()` and `restart()` control the launch, and `centre()` turns the view back to the rocket. `back(seconds)` goes back that far, `seek(seconds)` goes to a moment of the flight so far, and `watchBack()` plays it back. `playing`, `watching` and `score` give its current state. The element dispatches `uchusen-launch` when a launch is ready, starts, pauses or is over, not on every frame.

```ts no-run
import type { LaunchState, UchusenLaunch } from "@johnmorrisdotca/uchusen-rockets/launch";

const launch = document.querySelector<UchusenLaunch>("uchusen-launch")!;
launch.addEventListener("uchusen-launch", (event) => {
  const { phase, end, score } = (event as CustomEvent<LaunchState>).detail;
  if (phase === "over") console.log(end === "orbit" ? `${score} of 100` : `lost: ${end}`);
});
```

`end` is `orbit`, or `fell`, `broke`, `dry` or `back` where the rocket was lost. A rocket from parts can also be too heavy to leave: `heavy`. `retried` is true once the reader has gone back and flown on.

The launch pauses when it is off screen or in a hidden tab, and draws nothing while it is paused. A reader who prefers less motion sees one still picture of how it was lost.
