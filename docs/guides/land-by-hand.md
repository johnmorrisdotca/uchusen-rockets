---
title: Land a rocket by hand
section: how-to
order: 7
description: Put a landing on a page that the reader flies, choose what the computer helps with, and know what counts in the score.
---

`<uchusen-land>` lets a reader fly the last part of a real landing and gives a score out of 100.

```html
<uchusen-land assist="both" style="height: 480px"></uchusen-land>

<script type="module">
  import "@johnmorrisdotca/uchusen-rockets/land";
</script>
```

The 3D view needs `three`. It loads when the element is on screen. In a browser without WebGL the landing is flown on two flat pictures, from the side and from above, with the same controls and the same score.

| `landing` | What lands | Where |
| --- | --- | --- |
| `falcon-9` | the first stage of a Falcon 9 | on a drone ship |
| `super-heavy` | Super Heavy, the booster of Starship | in the arms of its launch tower |

| Attribute | Values | Default |
| --- | --- | --- |
| `landing` | `falcon-9`, `super-heavy` | `falcon-9` |
| `assist` | `both`, `upright`, `power`, `none` | `both` |
| `lang` | `en`, `ja` | the page's language |
| `assets` | a folder URL | the package's `assets` folder |
| `earth-texture` | a folder URL | flat land and sea colours |

## Fly it

| Control | Keys | On the picture |
| --- | --- | --- |
| Steer: push the rocket left, right, away or nearer | arrow keys | the round stick |
| Engine power | W for more, S for less | the lever |
| Pause and go on | P | |
| Start again | R | |

Each control does the same thing at every moment, with every assist and in every landing. Each step up on the lever makes the engine stronger by the same part. The keys work when the picture has the focus, which `play()` gives it.

- **Lands here** (over a tower: **Comes down here**) marks where the rocket comes down if nobody steers any more, it stands upright and it brakes in time.
- **Needed to stop**, beside the lever, shows how much power would bring the rocket down in time if the engine burned from now on. At the top it is almost too late.
- The line at the top says the most urgent thing: "Too fast", "Too far left", "More power".

While the rocket falls fast with a weak engine, the air pushes harder than the engine does, and a rocket that leans left moves right. The steering allows for that: left is always left, and the rocket leans whichever way takes it there.

## Choose the assist

| `assist` | The computer | The reader |
| --- | --- | --- |
| `both` | holds the rocket upright and gives the power | steers |
| `upright` | holds the rocket upright | steers and gives the power |
| `power` | gives the power | steers and brings the rocket upright |
| `none` | does nothing | does everything |

Near a tower, `both` and `upright` also take the sideways speed off, so the rocket comes to a stop between the arms. With `power` and `none` that is the reader's.

The computer only adds. With `upright` it pulls the rocket back towards upright. With `power` the engine runs at the lever's power or at the computer's, whichever is higher. The score names the assist, and the best score is kept for each assist.

## What counts

| What | Points | `falcon-9`: all, none | `super-heavy`: all, none |
| --- | --- | --- | --- |
| Speed at the end | 40 | 2 m/s, 10 m/s | 2 m/s, 6 m/s |
| Distance from the centre of the deck, or of the catch pins from the middle of the arms | 25 | 1 m, 26 m | 0.5 m, 8 m |
| Tilt | 20 | 0.5°, 10° | 0.5°, 5° |
| Propellant left | 15 | 5,000 kg, 0 kg | 16,000 kg, 0 kg |

The points fall evenly between the two. A rocket is lost if it is faster than 6 m/s (`falcon-9`) or 4 m/s (`super-heavy`), or leans more than 10° or 5°, or stands with a foot over the edge of the deck: tilt and propellant then count for nothing. A rocket that misses the deck or the arms, or hits an arm or the tower, gets 0.

The best score stays in the reader's browser. Where the browser refuses to store it, it lasts until the page closes.

## The Falcon 9 landing

It starts on the calculated path of the real flight of 11 November 2019, 40 seconds before the end, with that path's height, speed and tilt.

| Figure | Basis |
| --- | --- |
| Gravity, the turning of the Earth, the air at each height | [Flight physics](flight-physics.md) |
| Engine: 981 kN in space, 845 kN at sea level, 311 s in space | Wikipedia, SpaceX Merlin |
| Least power of a burning engine: 40% | Wikipedia, SpaceX Merlin |
| Mass without propellant: 25,600 kg | Wikipedia, Falcon 9. Another article gives 22,200 kg |
| The drone ship: a hull 91.4 m long, a deck 46 m wide | McDonough Marine Service (a list read only through a search engine), Space Offshore |
| The walls at the ends of the deck, 63.7 m apart, and its cut corners | measured from photographs, as this package draws the ship |
| Mass at the start: 34,000 kg | no source: the mass the real path was calculated with |
| How fast the rocket turns, how fast the engine answers, the limits and the points | no source: this package's own choice |

## The Super Heavy catch

It starts on the calculated path of the fifth Starship flight, on 13 October 2024, 40 seconds before the first catch, with that path's height, speed and tilt.

The booster comes down between the two arms until its catch pins, near its top, rest on their rails. Height is counted from the pins to the rails. The computer closes the arms over the last 16 m, round a booster that is between them. They push a booster that is a little to one side to their middle, and the score counts the distance it had without that push.

The lever's full power is that of the 13 engines that landed the real booster. The computer chooses how many of them burn: the picture shows 3 or 13.

| Figure | Basis |
| --- | --- |
| Gravity, the turning of the Earth, the air at each height | [Flight physics](flight-physics.md) |
| Engines: 13, each with 230 tonnes of thrust at sea level, 327 s there and 347 s in space | Wikipedia, SpaceX Raptor and SpaceX Super Heavy |
| Mass without propellant: 275,000 kg | Wikipedia, SpaceX Super Heavy |
| Least power: three engines at 40% each | no source |
| Mass at the start: 340,000 kg | no source: what the real burn takes by these figures, and about 17,000 kg more |
| The size of the arms and the height of their rails | no source: as this package draws the tower, judged from photographs |
| How far the arms open, when they close and how hard they can be hit | no source: this package's own choice |
| How fast the booster turns, how fast the engines answer, the limits and the points | no source: this package's own choice |

## In every landing

The air's hold on a rocket at an angle is adapted from Starship-Simulator (MIT). There is no wind.

No record of the real landings' speed, place or tilt at the end was found, so the score shows none beside the reader's.

The flight moves in steps of 1/60 of a second. The same steering at the same steps always gives the same landing, on a slow screen and on a fast one.

## Control it from a script

`play()`, `pause()` and `restart()` control the landing. `playing` and `score` tell how it stands. The element dispatches `uchusen-land` when a landing is ready, starts, pauses or is over, not on every frame.

```ts no-run
import type { LandState, UchusenLand } from "@johnmorrisdotca/uchusen-rockets/land";

const land = document.querySelector("uchusen-land") as UchusenLand;
land.addEventListener("uchusen-land", (event) => {
  const { phase, assist, score, best } = (event as CustomEvent<LandState>).detail;
  if (phase === "over") console.log(assist, score, best);
});
land.play();
```

The element has no Start button of its own, so put one on the page that calls `play()`.

## Performance

The element draws up to 60 frames a second, and 30 if the screen cannot keep up. It draws nothing before the start, while it is paused, off screen or in a hidden tab, or once the smoke has cleared after the landing. It pauses by itself when it leaves the screen or the tab is hidden.
