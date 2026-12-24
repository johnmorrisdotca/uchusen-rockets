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

`FLIGHT_PATHS` lists the flights: Starship's flights 1 to 16, and a Falcon 9 that lands on a drone ship.

```ts
import { FLIGHT_PATHS } from "@johnmorrisdotca/uchusen-rockets/flightpath";

console.log(FLIGHT_PATHS.map((flight) => flight.id));
```

| Attribute | Values | Default |
| --- | --- | --- |
| `flight` | an id from `FLIGHT_PATHS` | `starship-flight-16` |
| `follow` | `ship`, `booster` | `ship`, or `booster` if the flight has no path for a ship |
| `camera` | `chase`, `ground`, `tower`, `board`, `map` | `chase` |
| `at` | seconds from liftoff: `390`, `T+390`, `T-5` | `0` |
| `speed` | a number, such as `0.5` or `10` | `1` |
| `coast` | `fast`, `flown` | `fast` |
| `playing` | present or not | not present |
| `lang` | `en`, `ja` | the page's language |
| `assets` | a folder URL | the package's `assets` folder |
| `earth-texture` | a folder URL | flat land and sea colours |

With `coast="fast"`, long coasts with no engine burning are played fast. `coast="flown"` plays them in real time.

On a Falcon 9 landing, the `tower` camera stands on the drone ship.

## Control it from a script

`play()`, `pause()`, `seek(seconds)` and `jump(eventId)` control playback. `events` lists the events, and `look()` turns, tilts and zooms the camera.

```ts no-run
import type { ReplayState, UchusenReplay } from "@johnmorrisdotca/uchusen-rockets/replay";

const replay = document.querySelector("uchusen-replay") as UchusenReplay;
replay.addEventListener("uchusen-replay", (event) => {
  const { ready, playing, ended } = (event as CustomEvent<ReplayState>).detail;
  console.log(ready, playing, ended);
});
replay.jump("booster-caught");
replay.look({ yaw: 30, zoom: 2 });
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

A lost flight ends where contact was lost, with a sentence saying so.

## Performance

The element draws up to 60 frames a second, and drops to 30 if the device cannot keep up. It draws nothing while it is paused, off screen, in a hidden tab or at the end of the flight. If the reader prefers reduced motion, `playing` is ignored and the element shows a still picture until the reader presses play.
