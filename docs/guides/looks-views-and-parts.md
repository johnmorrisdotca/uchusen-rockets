---
title: Looks, views and parts
section: how-to
order: 3
description: Choose a rocket's drawing style, viewing angle and visible parts, with the same names in HTML, React and code.
---

Three independent settings control what you see: **look** (the drawing style), **view** (the angle) and **show** (the parts). Every look works for every variant: assembled, separated or one part at a time.

![The same rocket as a light line drawing on night blue, its tiled side a mosaic of hexagons.](../images/main-line.jpg)

## Looks

| `look` | What it is |
| --- | --- |
| `line` | Thin light lines on night blue. The default. |
| `thick` | The same drawing with heavier lines, for small sizes and for print. |
| `painted` | Materials and lighting. Uses a licensed model if there is one, and this package's own paint otherwise. |

Changing the look keeps the angle: it changes materials, not the camera. A look is one entry in a table (`LOOKS`) that changes lines, colours and fills, never shapes.

```ts
import { LOOKS, LOOK_NAMES, cleanLook } from "@johnmorrisdotca/uchusen-rockets";

console.log(LOOK_NAMES, LOOKS.thick.outline, cleanLook("glossy"));
```

`cleanLook` converts any input into a look name and returns the default for unknown values. `cleanView` and `cleanShow` do the same, so a malicious or misspelled attribute draws the default.

A craft in space can be lit as it would be there: `sun="1, 0.2, -0.5"`, the direction to the Sun in the craft's own frame, lights it from that side only, with the far side dark. Without it, the showroom lighting is used. `parseSun` reads the attribute, and anything other than three numbers is ignored.

The open chute arrays and solar kits on Miyamoto and Kaminari turn and tilt toward that Sun. `sun-track="on"` also makes them follow the showroom's main light. `sun-track="off"` holds the current angle, and so does reduced motion. The demo's **Solar tracking** setting is under **Motion**, and "off" is kept in the URL as `sun-track=off`.

## Views

![The booster from below: 33 engines in their rings, three grid fins and the long chines.](../images/booster-below.jpg)

`view` is `three-quarter` (the default), `front`, `back`, `side` or `below`. **Front is the windward, tiled side; back is the steel side.** Each name is an angle:

```ts
import { VIEWS, VIEW_NAMES, directionOf } from "@johnmorrisdotca/uchusen-rockets";

for (const name of VIEW_NAMES) console.log(name, VIEWS[name], directionOf(VIEWS[name]).map((n) => n.toFixed(2)).join(" "));
```

Dragging or the arrow keys turn the view from the chosen angle. Zoom with the mouse wheel over the view, a pinch, or `+` and `-`. Home or a double-click resets it. `spin` sets an automatic spin: `off`, `slow`, `medium`, `fast` or seconds per turn, and `way` is `cw` or `ccw`. With the family's view controls, they control the turning instead: their speed buttons (0.5×, 1× and 2×) set the speed, and `spin` is ignored while they drive the element.

## Zoom and Wide in the demo

The demo's view bar shows the zoom level between the minus and plus buttons (1×, 2.4×, 19×), in the family's format. It updates with the buttons, the wheel and pinches, and a polite live region announces it once the zoom settles. The poster's zoom slider shows the same readout.

The Wide button (or the T key) widens the view to the full page, at 16:9 and at most 80% of the window height, and moves the side panel below it as a row of boxes. It is on every demo page with a side panel (the rocket, the fleet record, the yard, the journey, the code builder and the embed page). The setting is saved in the URL as `?wide=on` and on the device. Phones already use one column, so the button is hidden there.

## Motion in the demo

The demo's views start in motion, at the lowest speed where the motion is visible, and stay still for readers who prefer reduced motion. The rocket's 3D view stops animating 90 seconds after the last touch; `idle-stop="4"` changes that to 4 seconds. Nothing is drawn off screen or in a hidden tab, and no view draws more than 30 frames a second. The journey plays its trip from the start at 1x, with the date and day counting. Pause is saved in the URL as `play=0`, and `speed=0` in a link also opens it paused. The yard and the compare page use the view bar's auto-turn (`autoplay`, 5 degrees a second, for one minute, as on the first page). The line-up turns its ships about their vertical axis at 12 degrees a second, and its Turn button is saved in the URL as `turn=0`; `<uchusen-lineup turn="40">` draws a row at any angle. On the swarm page the drones fly in to their slots and back. On the beam page the rings of the beam move down to the part, while the line and reduced-motion styles stay still. Both pages have a Pause button (Play when paused), saved in the URL as `play=0`. While paused, nothing is drawn and no frames are requested. With reduced motion the page opens paused, with Play available.

## The Earth behind the rocket, in the demo

The demo's Background setting is None by default. Choose Earth to show the rocket in front of the turning Earth, as it would look in orbit. The choice is saved in the URL (`?background=earth`). It is a feature of the demo page only: the embed page and the code that the demo copies show the rocket without it, and say so, and the published package does not include it.

The Earth comes from `@johnmorrisdotca/chikyu-earth`, which only the demo depends on. It matches the look: a line-drawn globe behind Line drawing and Thick lines (one SVG, no extra WebGL context), and a painted Earth behind Painted (a second WebGL context, created only while Earth is selected and released when you turn it off or change the look). A page that never selects it loads none of its code or images.

It has the same performance limits as the rocket: one frame request per page frame for each, two to four draws a second while turning, nothing drawn off screen or in a hidden tab, and no turning with reduced motion or after five minutes without input. `pnpm test:freeze` tests all of this, including that contexts, GPU objects and memory do not grow over many on and off cycles.

## Showing parts

`show` is `together`, `apart` or the slot of one part. The slots depend on the variant.

```ts
import { showsOf, variantOf } from "@johnmorrisdotca/uchusen-rockets";

console.log(showsOf(variantOf("falcon-9", "block-5-dragon-2")?.slots ?? []));
```

![Falcon 9 Block 5 with Dragon 2, taken apart and painted.](../images/falcon-9-apart.jpg)

Changing `show` animates the parts, or switches at once with reduced motion. A single part fills the frame and lists its own size.

## In HTML, React and code

The attributes, React props and options use the same names.

```html
<uchusen-rocket rocket="falcon-heavy" look="thick" view="below" show="apart"></uchusen-rocket>
```

```ts
import { attributesFromOptions, optionsFromAttributes } from "@johnmorrisdotca/uchusen-rockets";

const attributes = attributesFromOptions({ rocket: "falcon-heavy", look: "thick", view: "below", show: "apart" });
console.log(attributes, optionsFromAttributes((name) => attributes[name] ?? null));
```

## Highlight one part

`part="zarya"` draws that part at full strength and dims the rest. The property is `picked` (HTML already uses `part` for its own token list). `parts()` returns each part's id, English and Japanese names, and launch date and length when a source gives them. Pressing a part fires `uchusen-part` with `{ id }` as its detail. The change redraws one frame, and nothing more is drawn.

```js
import { partsOf } from "@johnmorrisdotca/uchusen-rockets";
import { build } from "@johnmorrisdotca/uchusen-rockets/build";

const zarya = partsOf("iss").find((part) => part.id === "zarya");
const svg = build({ rocket: "iss", variant: "iss" }).svg({ look: "line", part: "zarya" });
const picked = svg.includes('data-slot="zarya" opacity="1"') && svg.includes('opacity="0.28"');
console.log(`${zarya.name} ${zarya.nameJa} ${zarya.launched} ${zarya.height} ${picked}`);
```

```html
<uchusen-rocket rocket="iss" variant="iss" part="zarya"></uchusen-rocket>
```

## Read the state from a script

`element.state` is `picture`, `loading`, `3d`, `fallback` or `error`, and `element.angle` is the current `{ az, el }`. The element sends `uchusen-ready`, `uchusen-change`, `uchusen-painted`, `uchusen-fallback` and `uchusen-error` events. See the [element reference](api:element.UchusenRocket).
