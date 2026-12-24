---
title: Watch a real flight
section: how-to
order: 6
description: Show a real Starship or Falcon 9 flight in 3D, from the launch to the landing, and control it from a page.
---

`<uchusen-replay>` shows a real flight in 3D: the launch, the separation, the coast, the re-entry and the landing. It has a time bar and shows the height, the speed, the distance from the pad and the engines that burn.

```html
<uchusen-replay flight="starship-flight-16" camera="chase" playing style="height: 480px"></uchusen-replay>

<script type="module">
  import "@johnmorrisdotca/uchusen-rockets/replay";
</script>
```

The 3D view needs `three`. It loads when the element is on screen. In a browser without WebGL the element shows the path on a flat map, with the same numbers and events.

## Choose a flight

`FLIGHT_PATHS` lists the flights: Starship's flights 1 to 16, a Falcon 9 that lands on a drone ship, and a Falcon Heavy whose three boosters all land.

```ts
import { FLIGHT_PATHS } from "@johnmorrisdotca/uchusen-rockets/flightpath";

console.log(FLIGHT_PATHS.map((flight) => flight.id));
```

| Attribute | Values | Default |
| --- | --- | --- |
| `flight` | an id from `FLIGHT_PATHS` | `starship-flight-16` |
| `follow` | the id of a craft, such as `ship` or `booster` | the flight's first craft |
| `camera` | `chase`, `ground`, `tower`, `board`, `map`, or `board:` and the id of a camera on the hull, such as `board:grid-fin` | `chase` |
| `second` | the id of the craft in the small picture | another craft than `follow` |
| `second-camera` | the same as `camera` | `chase` |
| `inset` | `off` hides the small picture | the small picture opens |
| `inset-size` | `small`, `medium`, `large` | `small` |
| `inset-side` | `right`, `left` | `right` |
| `at` | seconds from liftoff: `390`, `T+390`, `T-5` | `0` |
| `speed` | a number, such as `0.5` or `10` | `1` |
| `coast` | `fast`, `flown` | `fast` |
| `playing` | present or not | not present |
| `lang` | `en`, `ja` | the page's language |
| `assets` | a folder URL | the package's `assets` folder |
| `earth-texture` | a folder URL | flat land and sea colours |

With `coast="fast"`, long coasts with no engine burning are played fast. `coast="flown"` plays them in real time.

On a Falcon 9 landing, the `tower` camera stands on the drone ship.

The Falcon Heavy flight, `falcon-heavy-arabsat-6a`, has four craft: the side boosters `side-left` and `side-right`, the centre core `booster` and the upper stage `ship`. The side boosters land at the same time on two pads, and the two pictures show one each. Their `tower` camera stands beside the landing pad.

## Ride on the hull

`board` looks from a camera fixed to the followed craft. It stays on its mount for the whole ride, through every roll, flip and landing. Each craft has several, and the large and the small picture can each use another. `hullCameras(rocket, variant)` lists them for every rocket of this package, and `replay.hullCameras` lists those on the followed craft at this moment. A camera on the fairing is gone soon after the fairing is.

A filled dot (●) marks a camera that a source shows or tells of on the real craft, on that part and looking that way. An open dot (○) marks a place that this package chose. No source gives such a place in metres, so the heights, the angles and the width of every view are this package's own, fitted to its models.

```ts no-run
import type { UchusenReplay } from "@johnmorrisdotca/uchusen-rockets/replay";

const replay = document.querySelector("uchusen-replay") as UchusenReplay;
for (const { id, name, basis } of replay.hullCameras) console.log(id, name.en, basis);
replay.setAttribute("camera", "board:grid-fin");
replay.setAttribute("second-camera", "board:ship-engines");
```

The `<uchusen-rocket>` element has the same cameras for every rocket: `aboard="grid-fin"`.

## Follow each craft

When the craft separate, a small picture opens in the lower right corner of the main one and shows another craft live, with its height and speed. The two arrows in its corner swap the two pictures at the same moment of the flight. If a flight has three or more craft, a row of names under the small picture chooses the one it shows. The cross hides the small picture, and the button in the same place brings it back.

Each craft has a name tag. Press the tag, or the craft itself, to follow that craft. The tag of a craft outside the picture stands at the edge on the side where the craft is, with the distance to it.

A coast is played fast only while no craft in either picture has an engine burning or air around it. The small picture shows the end of a flight for some seconds, and then closes. If the flight of the followed craft ends first, a button offers to go on with another craft from that moment.

`crafts` lists the craft that can be followed. `swap()` swaps the two pictures.

```ts no-run
import type { UchusenReplay } from "@johnmorrisdotca/uchusen-rockets/replay";

const replay = document.querySelector("uchusen-replay") as UchusenReplay;
for (const { id, name, parted, ending } of replay.crafts) console.log(id, name, parted, ending);
replay.setAttribute("follow", "booster");
replay.setAttribute("second", "ship");
```

## Turn, move and zoom each picture

The two pictures are separate. What you do in one changes neither the other nor the page.

| In a picture | What it does |
| --- | --- |
| Drag, or the arrow keys | Moves the camera around the craft |
| Drag with two fingers, or with the right button | Moves the picture |
| Pinch, the wheel, or `+` and `-` | Zooms |
| Drag with Shift, or Shift and the left and right arrow keys | Rolls the picture |
| `0` | Goes back to the craft |

The small picture has its own controls. They appear over it when the pointer is on it, when it has the focus, or after a tap: zoom, the camera, the size, the corner, and a button back to its craft. When you swap the pictures, each craft takes its camera and its view with it.

If a `<kazoku-view-controls>` bar is bound to the element, the bar controls the main picture.

A button such as "Back to the ship" is on the main picture while its view is turned, moved or zoomed.

From a script, `look()` moves the camera of the main picture. `yaw` and `tilt` move it around the craft. `pan` and `nod` turn it where it is, so that it can look away from the followed craft while it flies along with it. `roll` turns the picture, and `zoom` makes everything larger. The angles are in degrees. `centre()` goes back to the followed craft. For the small picture, add `"small"`.

```ts no-run
import type { UchusenReplay } from "@johnmorrisdotca/uchusen-rockets/replay";

const replay = document.querySelector("uchusen-replay") as UchusenReplay;
replay.look({ pan: -90, nod: 10, zoom: 3 });
replay.look({ yaw: 45, zoom: 2 }, "small");
replay.centre();
replay.centre({}, "small");
```

## Control it from a script

`play()`, `pause()`, `seek(seconds)` and `jump(eventId)` control playback. `events` lists the events of every craft, and `jump()` follows the craft of its event.

```ts no-run
import type { ReplayState, UchusenReplay } from "@johnmorrisdotca/uchusen-rockets/replay";

const replay = document.querySelector("uchusen-replay") as UchusenReplay;
replay.addEventListener("uchusen-replay", (event) => {
  const { ready, playing, ended } = (event as CustomEvent<ReplayState>).detail;
  console.log(ready, playing, ended);
});
replay.jump("booster-caught");
```

The element dispatches `uchusen-replay` when its state changes, not on every frame. `jump()` needs a loaded flight, so wait for `ready`.

## Use pictures of the Earth

`earth-texture` is a folder with three pictures: `day-2048.webp`, `night-2048.webp` and `clouds-2048.webp`. The package `@johnmorrisdotca/chikyu-earth` includes them. On small and touch screens the element loads the `-1024` versions.

## What is recorded, and what is calculated

A label on the picture shows the basis of the numbers at each moment, and the time bar shows it for the whole flight.

| Label | Meaning |
| --- | --- |
| Recorded | From the webcast or a published record |
| Planned time | From the timeline published before launch |
| Calculated | Calculated between known points |

The heights and speeds match the published readings to within the limits in each path's `within`. The clouds, flames, steam, the angles of the flaps, fins and legs, and the tumbling of a craft that lost attitude control are illustrative, not recorded. The Falcon 9's launch pad is a simple stand, not a model of the real one.

No reading of the Falcon 9's second stage was published. Its path is calculated from the times in the launch timeline and from the orbit where the satellites were released, 298 by 303 km high and inclined by 53.0 degrees. The path ends soon after the stage reaches its first orbit. The halves of the fairing that fall away are drawn, and the satellites are not shown.

A lost flight ends where contact was lost, with a sentence saying so.

## Performance

The element draws up to 60 frames a second, and drops to 30 if the device cannot keep up. It draws nothing while it is paused, off screen, in a hidden tab or at the end of the flight. If the reader prefers reduced motion, `playing` is ignored and the element shows a still picture until the reader presses play.
