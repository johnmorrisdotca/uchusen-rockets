---
title: Land a rocket by hand
section: how-to
order: 7
description: Put a landing on a page that the reader flies, choose the ship and what the computer helps with, and know what counts in the score.
---

`<uchusen-land>` lets a reader fly the last part of a real landing and gives a score out of 100.

```html
<uchusen-land assist="both" style="height: 480px"></uchusen-land>

<script type="module">
  import "@johnmorrisdotca/uchusen-rockets/land";
</script>
```

The 3D view needs `three`. It loads when the element is on screen. In a browser without WebGL the reader flies the landing on two flat pictures, from the side and from above, with the same controls and the same score.

| `landing` | What lands | Where |
| --- | --- | --- |
| `falcon-9` | the first stage of a Falcon 9 | on a drone ship, one of four |
| `super-heavy` | Super Heavy, the booster of Starship | in the arms of its launch tower |
| `starship` | Starship itself, which falls lying flat and flips | in the arms of its launch tower |
| `new-glenn` | the first stage of a New Glenn | on the barge Jacklyn |
| `apollo-11` | Apollo 11's Lunar Module | on the Moon, near the place where Eagle stands |

| Attribute | Values | Default |
| --- | --- | --- |
| `landing` | `falcon-9`, `super-heavy`, `starship`, `new-glenn`, `apollo-11` | `falcon-9` |
| `ship` | `ocisly`, `jrti`, `asog`, `jrti-2015` (with `falcon-9`) | `ocisly` |
| `assist` | `both`, `upright`, `power`, `none` | `both` |
| `lang` | `en`, `ja` | the page's language |
| `assets` | a folder URL | the package's `assets` folder |
| `earth-texture` | a folder URL | flat land and sea colours |

## Fly it

| Control | Keys | On the picture |
| --- | --- | --- |
| Steer: push the rocket left, right, away or nearer | arrow keys | the round stick |
| Engine power | W for more, S for less | the lever |
| Flip: stand the ship up (`starship`) | F | the Flip button |
| Pause and continue | P | |
| Start again | R | |

Each control does the same thing at every moment, with every assist and in every landing. Each step up on the lever raises the power by the same percentage. The keys work when the picture has the focus, which `play()` gives it.

- **Lands here** (over a tower: **Comes down here**) marks where the rocket comes down if nobody steers any more. It assumes that the rocket stands upright (or, for a ship that lies flat, flips in time) and that it brakes in time.
- **Needed to stop**, beside the lever, shows how much power would bring the rocket down in time if the engine burned from now on. At the top it is almost too late.
- The line at the top says the most urgent thing: "Too fast", "Flip now", "Too far left", "More power". It also says "Low on propellant" while there is still time. It appears when the propellant left is less than 1.2 times what the package calculates for the rest of the way down.

While the rocket falls fast with a weak engine, the air pushes harder than the engine does, and a rocket that leans left moves right. The steering allows for that: left is always left, and the rocket leans whichever way takes it there.

## Choose the ship

`falcon-9` lands on one of four ships. Each has its own deck, with different equipment at its ends.

| `ship` | Ship | Free deck |
| --- | --- | --- |
| `ocisly` | Of Course I Still Love You | 61 m long, 46 m wide, narrower towards its ends |
| `jrti` | Just Read the Instructions | 64 m long, 46 m wide, with straight sides |
| `asog` | A Shortfall of Gravitas | 60 m long, 44 m wide, narrower towards its ends |
| `jrti-2015` | the first Just Read the Instructions, of 2015 | 72 m long, 45 m wide, narrow at its ends |

The real stage of this landing came down on Of Course I Still Love You. The ship of 2015 was used for two landing attempts with an earlier Falcon 9, and neither stage stayed upright.

## Choose the assist

| `assist` | The computer | The reader |
| --- | --- | --- |
| `both` | holds the rocket upright and sets the power | steers |
| `upright` | holds the rocket upright | steers and sets the power |
| `power` | sets the power | steers and brings the rocket upright |
| `none` | does nothing | does everything |

`starship` falls lying flat. `both` and `upright` hold it flat, and only `both` also starts the flip. With the other three the reader does.

Near a tower, near Jacklyn and over the Moon, `both` and `upright` also remove the sideways speed, so the rocket comes to a stop over the landing place (over the Moon: wherever it is then). With `power` and `none` the reader does that.

The computer only adds. With `upright` it pulls the rocket back towards upright. With `power` the engine runs at the lever's power or at the computer's, whichever is higher. The score names the assist, and the best score is kept for each ship and each assist.

## What counts

| What | Points | `falcon-9` and `new-glenn`: all, none | `super-heavy` and `starship`: all, none |
| --- | --- | --- | --- |
| Speed at the end | 40 | 2 m/s, 10 m/s | 2 m/s, 6 m/s |
| Distance from the centre of the deck, or of the catch pins from the middle of the arms | 25 | 1 m, 26 m (`new-glenn`: 30 m) | 0.5 m, 8 m |
| Tilt | 20 | 0.5°, 10° | 0.5°, 5° |
| Propellant left | 15 | 5,000 kg, 0 kg | 16,000 kg (`starship`: 15,000 kg), 0 kg |

[The Apollo 11 landing](#the-apollo-11-landing) has its own points and limits.

The points fall evenly between the two. A rocket is lost if it is faster than 6 m/s (`falcon-9` and `new-glenn`) or 4 m/s (the other two), or leans more than 10° or 5°, or stands with a foot over the edge of the deck: tilt and propellant then count for nothing. A rocket that misses the deck or the arms, or hits an arm, the tower or the equipment at the end of a deck, gets 0.

A rocket whose propellant runs out before the end, and that is then lost, is reported as "Lost: it ran out of propellant". If the engine goes out just above the deck and the rocket still comes down slowly enough, it has landed.

The best score stays in the reader's browser. Where the browser refuses to store it, it lasts until the page closes.

## When it is lost

The picture goes on from the state the rocket came down in: its speed, its lean, its place and the propellant left.

| How it is lost | What happens |
| --- | --- |
| Too fast | the legs fold, the hull breaks on the deck, or falls through the arms, and burns |
| Leaning too far | it falls over the way it leaned, and burns once it is lying down |
| A foot over the edge of the deck | it tips off the deck into the sea |
| On the walls or the equipment at the end of a deck | it topples off them, or breaks there |
| Beside the deck or the arms | it falls into the sea, or on the ground |
| Against an arm or the tower | it breaks there |

The fire burns on, and its mark stays on the deck or the ground until the next try. Without propellant there is only a small fire. A reader who prefers less motion sees one still picture of the end.

Then a short look back says when the last moment to save the rocket was, and which single action would have saved it: the power, the steering or the flip. The package calculates this by flying the same landing again from earlier and earlier steps, with the computer at that one control and everything else as the reader did it. If the engine was lit much too early or too late, it says that too.

**Try again from here** starts 3 seconds before that moment. A score made that way is marked, and never becomes the best score.

| Figure | Basis |
| --- | --- |
| How the rocket falls, tips, slides and floats | calculated: a stiff rod with the rocket's length, width and speed |
| How wide the ball of fire gets and how long it burns, from the mass of the propellant left | J. B. Gayle and J. W. Bransford, Size and Duration of Fireballs from Propellant Explosions, NASA TM X-53314, 1965. They give a standard error of about 28% for the width and 84% for the time |
| Where the hull breaks, how fast the pieces fly, the smoke, and the small fire of an empty rocket | no source: this package's own choice |

## The Falcon 9 landing

It starts on the calculated path of the real flight of 11 November 2019, 40 seconds before the end, with that path's height, speed and tilt.

| Figure | Basis |
| --- | --- |
| Gravity, the turning of the Earth, the air at each height | [Flight physics](flight-physics.md) |
| Engine: 981 kN in space, 845 kN at sea level, 311 s in space | Wikipedia, SpaceX Merlin |
| Least power of a burning engine: 40% | Wikipedia, SpaceX Merlin |
| Mass without propellant: 25,600 kg | Wikipedia, Falcon 9. Another article gives 22,200 kg |
| The drone ships: hulls 91.4 m long, and decks 46 m wide on Of Course I Still Love You and the second Just Read the Instructions | McDonough Marine Service (a list read only through a search engine), Space Offshore |
| The free deck of each ship, and how high the walls and the equipment at its ends are | measured from photographs, as this package draws the ships |
| How high the decks are over the sea: 3.9 m, and 3.2 m on the ship of 2015 | no source: this package lays the ships 3 m deep in the water |
| The ship that the real stage came down on | Wikipedia, List of Falcon 9 and Falcon Heavy launches |
| Mass at the start: 34,000 kg | no source: the mass the real path was calculated with |
| How fast the rocket turns, how fast the engine answers, the limits and the points | no source: this package's own choice |

## The Super Heavy catch

It starts on the calculated path of the fifth Starship flight, on 13 October 2024, 40 seconds before the first catch, with that path's height, speed and tilt.

The booster comes down between the two arms until its catch pins, near its top, rest on their rails. Height is counted from the pins to the rails. The computer closes the arms over the last 16 m, around a booster that is between them. They push a booster that is a little to one side to their middle, and the score counts the distance it had without that push.

The lever's full power is that of the 13 engines that landed the real booster. The computer chooses how many of them burn: the picture shows 3 or 13.

The Sun was only just rising at the real catch. So that you can see the arms and the gap between them from the start, the picture is brighter than that morning was, the arms are drawn in a lighter colour and each carries a row of lamps.

| Figure | Basis |
| --- | --- |
| Gravity, the turning of the Earth, the air at each height | [Flight physics](flight-physics.md) |
| Engines: 13, each with 230 tonnes of thrust at sea level, 327 s there and 347 s in space | Wikipedia, SpaceX Raptor and SpaceX Super Heavy |
| Mass without propellant: 275,000 kg | Wikipedia, SpaceX Super Heavy |
| Least power: three engines at 40% each | no source |
| Mass at the start: 340,000 kg | no source: the mass without propellant, plus what the real burn takes by these figures, plus about 17,000 kg more |
| The size of the arms and the height of their rails | no source: as this package draws the tower, judged from photographs |
| How far the arms open, when they close and how hard they can be hit | no source: this package's own choice |
| How bright the picture is, the colour of the arms and their lamps | no source: this package's own choice |
| How fast the booster turns, how fast the engines answer, the limits and the points | no source: this package's own choice |

## The Starship flip

On the [landing page](https://johnmorrisdotca.github.io/uchusen-rockets/land.html?landing=starship&start=orbit), choose **Fly from orbit** to begin two seconds before the burn that takes the ship out of orbit. With **Both** or **Power**, the computer fires at zero. Otherwise press W or raise the lever at zero. If you wait two seconds too long, the clock stops until you fire.

The burn lasts ten seconds. The coast and entry run faster. Firing early or late puts you off course. Steer in the direction of the arrows during entry and let go early enough for the drift to die away. The ship carries the remaining error and drift into the last 40 seconds. The best score for this flight is kept separately.

It starts on the calculated path of the sixteenth Starship flight, 40 seconds before the tower caught the ship on 22 December 2026, with that path's height, speed and tilt.

The ship falls lying flat, its nose pointing away from the tower. The air pushes on it from below as on a board: tip the ship to one side, and it slides that way. Steering tips it, so a push to the left is still a push to the left.

To land, it has to stand up over its engines: the flip. Once begun, the flip goes on by itself and takes about 7 seconds. The computer starts it 800 m above the arms.

- Under about 600 m it is too late to stop between the arms.
- Much higher, the engines burn longer, and less propellant is left at the end.
- While the ship still lies, its engines push it the way its nose points, away from the tower. So it has to come in with some speed towards the tower. The **Comes down here** mark counts that.

The flaps and the engines turn the real ship. Here it always turns at the same pace, whatever the engines do. With `both` and `power` the computer lights them for the flip.

The arms, their closing and the height are those of the Super Heavy catch. The picture shows one engine burning, or three.

| Figure | Basis |
| --- | --- |
| Gravity, the turning of the Earth, the air at each height | [Flight physics](flight-physics.md) |
| Engines: 3, each with 250 tonnes of thrust at sea level, 330 s there and 350 s in space | Wikipedia, SpaceX Raptor and SpaceX Super Heavy |
| Mass without propellant: 100,000 kg | Wikipedia, SpaceX Starship (spacecraft), for the first ships. It has no figure for this one |
| How hard the air holds the ship while it lies | fitted, with the real path, to the speed and height read off the webcast |
| Least power: one engine at 40% | no source |
| Mass at the start: 127,000 kg | no source: the mass without propellant, plus what the real burn takes by these figures, about 11,000 kg, plus 16,000 kg more |
| When the flip starts and how fast it is, how far the ship tips, how fast the engines answer, the limits and the points | no source: this package's own choice |

## The New Glenn landing

It is the landing of 13 November 2025, the first of a New Glenn stage. Its times are published, but no record of its path was found. So the start is an estimate: 50 seconds before the end, 4,250 m high and 700 m to the side of the ship, falling as fast as the air lets it at that height.

One engine lands the stage, as it did the real one. With an empty stage its least power is about what holds the stage up, so it comes down slowly and burns for a long time.

| Figure | Basis |
| --- | --- |
| Gravity, the turning of the Earth, the air at each height | [Flight physics](flight-physics.md) |
| The landing burn: one engine, from 8 min 27 s to the landing at 9 min 9 s | NASA, Important Launch Milestones for NASA's ESCAPADE, 13 November 2025. It calls all its times approximate |
| Engine: 2,446 kN at sea level, specific impulse 340 s in space, least power 40% | Wikipedia, BE-4. The engine has been made stronger since |
| Specific impulse at sea level: 310 s | no source: an estimate |
| Mass without propellant: 100,000 kg | no source: what one engine at its least power holds up |
| Mass at the start: 130,000 kg | no source: the mass without propellant, plus what the burn takes by these figures, plus about 10,000 kg more |
| Height, speed and place at the start | no source: an estimate, chosen so that the computer's burn takes as long as the real one |
| Where the ship was | about 604 km off the coast: Wikipedia, New Glenn. No source says in which direction: it is put straight east |
| The free deck, its height of 4.6 m over the sea, and the house at its bow | measured from photographs, as this package draws the ship |
| The legs, and how they fold | measured from photographs, as this package draws the stage |
| How fast the stage turns, how fast the engine answers, the limits and the points | no source: this package's own choice |

## The Apollo 11 landing

You fly the Lunar Module over the Moon from the place where its commander took over from the computer, 125 m up, to the ground. The picture has a black sky, and long shadows from the Sun 10.65° above the horizon, as on that morning. The Earth stood almost 60° up, above the top edge of the picture.

What the crew flew, and what you fly:

| | The real landing | Here |
| --- | --- | --- |
| Tilt, which moves it across the ground | the commander, by hand; the computer held the tilt he had set | the stick |
| Rate of descent | the commander set it with a switch, in small steps | depends on the power |
| Engine power | the computer | the lever, or the computer with `both` and `power` |

The engine could not run between 65% and 92.5% of its full power, because that range wore it out. If the lever is set between the two, the engine uses the nearer one.

With no steering at all, `both` and `upright` remove the sideways speed, and the craft comes down about 350 m short of Eagle's place, near West Crater and its blocks. The real one would have done much the same: NASA's report says that flying by hand took Eagle about 1,100 feet (335 m) farther than the automatic landing would have.

**Eagle's place** marks where the real craft stands. The distance in the score is counted from there. The line at the top says "Blocks or a slope there: fly on" when the craft would come down on ground that is not safe.

| How it is lost | Limit |
| --- | --- |
| Too fast | more than 3.05 m/s downwards |
| Still moving sideways | more than 1.22 m/s; the limit is lower when it comes down faster than 2.1 m/s |
| Leaning too far, or on a slope | more than 12° |
| On a block | a block higher than 0.61 m under the craft or one of its feet |

| What | Points | All, none |
| --- | --- | --- |
| Speed at the end | 40 | 0.9 m/s, 3.05 m/s |
| Distance from Eagle's place | 25 | 10 m, 300 m |
| Tilt | 20 | 5°, 12° |
| Propellant left | 15 | 200 kg, 0 kg |

The score shows the real landing beside yours: 0.8 m/s, 4.5° and about 200 kg.

With no air, nothing burns on after a crash and nothing slows the pieces that fly off. The dust that the engine blows up is gone soon after the engine stops.

### What is measured and what is made up

| Part of the ground | Basis |
| --- | --- |
| Its shape | measured from orbit, by the camera and the laser of NASA's Lunar Reconnaissance Orbiter: a height every 2 m near the landing, every 8 m around that and every 240 m to the horizon |
| How bright it is | measured from orbit: a mosaic of pictures taken when the Sun was high |
| West Crater, its place and its size | taken from those heights |
| Craters smaller than the measured heights can show, stones, and the grain of the ground | made up by this package, the same each time |
| The blocks around West Crater | their size and distance from the crater: Apollo 11 Mission Report. The position of each one is made up |

The picture and the score use the same ground and the same blocks, so what you see is what you land on.

| Figure | Basis |
| --- | --- |
| Where Eagle stands: 0.67416° north, 23.47314° east | Lunar Reconnaissance Orbiter Camera team, 2016 |
| Start: 125 m up, 17.5 m/s forwards, 3 m/s down | NASA TN D-6846, figures 23 to 25 |
| Start: 813 m from Eagle's place | calculated from the speeds on the way down |
| The Moon's gravity: 1.62 m/s² | calculated from its mass and its radius |
| Engine: 46.7 kN at its full power, at least 10%, none between 65% and 92.5% | NASA TN D-7143 |
| Mass without usable propellant: 7,127 kg | calculated from the Apollo 11 Mission Report: the mass after landing, less the propellant for 50 seconds of hovering |
| Mass at the start: 7,890 kg | calculated: that mass, plus the propellant the real landing used by these figures, plus what it had left |
| The fastest it can come down and slide, the slope and the blocks that its legs can take | NASA TN D-6850: what the legs were designed for |
| The Sun and the Earth in the sky | Apollo Lunar Surface Journal |
| Its centre of mass, how fast it turns, how it falls over and breaks, the dust, and the points | no source: this package's own choice |

The Lunar Module is NASA's own 3D model, in the public domain, without its flag and its country's name.

## In every landing

The air's hold on a rocket at an angle is adapted from Starship-Simulator (MIT). There is no wind.

No record of the speed, the place or the tilt at the end was found for the four landings on Earth, so their score shows none beside the reader's.

The flight moves in steps of 1/60 of a second. The same steering at the same steps always gives the same landing, on a slow screen and on a fast one.

## Control it from a script

`play()`, `pause()` and `restart()` control the landing. `playing` and `score` give its current state. The element dispatches `uchusen-land` when a landing is ready, starts, pauses or is over, not on every frame.

```ts no-run
import type { LandState, UchusenLand } from "@johnmorrisdotca/uchusen-rockets/land";

const land = document.querySelector("uchusen-land") as UchusenLand;
land.addEventListener("uchusen-land", (event) => {
  const { phase, ship, assist, score, best, retried } = (event as CustomEvent<LandState>).detail;
  if (phase === "over") console.log(ship, assist, score, best, retried);
});
land.play();
```

`ship` is the ship's id, and null at a tower and on the Moon. `retried` is true for a landing that was started again from a look back. `retry()` does what **Try again from here** does.

The element has no Start button of its own, so put one on the page that calls `play()`.

## Performance

The element draws up to 60 frames a second, and 30 if the screen cannot keep up. It draws nothing before the start, while it is paused, off screen or in a hidden tab, or a few seconds after the score appears. It pauses by itself when it leaves the screen or the tab is hidden.
