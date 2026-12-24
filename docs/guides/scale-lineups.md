---
title: Rockets to scale
section: how-to
order: 6
description: Draw rockets on one baseline at one scale beside a ruler, a person and a building, as an element or as SVG text.
---

`<uchusen-lineup>` draws rockets side by side at one scale. You can see that Block 4 is taller than Block 3, or that a Falcon 9 would fit inside Starship's booster twice over.

![Block 1, 2, 3 and 4 side by side at one scale, with a ruler to 140 metres, a ten-storey building and a person.](../images/compare.jpg)

## The element

```html
<uchusen-lineup items="starship:v1,starship:v2,starship:v3,starship:v4,building,person" unit="3" ruler labels></uchusen-lineup>
```

| Attribute | What |
| --- | --- |
| `items` | A list of `rocket:variant` keys and the comparison shapes `person`, `building`, `liberty`, `jet` and `tower`. Unknown items are ignored. |
| `unit` | Pixels per metre. |
| `look`, `view`, `show` | As on `<uchusen-rocket>`. |
| `ruler`, `labels` | Boolean attributes: a scale ruler, and a name under each item. |
| `real` | `on` adds Starship with Super Heavy, Saturn V, SLS and the ISS, lying sideways in the fleet band at the same scale as the ships, each labelled with its name and length. Without it, or with `off`, they are not drawn. They appear only when the lineup includes a fleet ship. |

It shows the front unless `view` says otherwise. The stacked Space Shuttle is turned to show its orbiter, and an all-black rocket gets a thin light outline in the painted look so that it stays visible on a dark background.

## As SVG text

`lineupSvg` from the `build` entry makes the same picture with no DOM, for a server or a build step.

```ts
import { lineupSvg } from "@johnmorrisdotca/uchusen-rockets/build";

const picture = lineupSvg({ items: ["starship:v3", "falcon-9:block-5", "person"], unit: 4, ruler: true, labels: true });
console.log(picture.width, picture.height, picture.svg.startsWith("<svg"));
console.log(picture.items.map((item) => `${item.label}: ${item.height} m`));
```

## Real craft for scale

If the lineup includes a fleet ship, `real="on"` (`real: true` in `lineupSvg`, which also returns them as `real`) adds four real craft to the fleet band, one per row, at the same scale and on the same ruler: Starship with Super Heavy, Saturn V, SLS Block 1 and the ISS. Rockets point their noses to the right, and the station lies along its long axis. Each label has the name and the sourced length. They are the package's own models at true size. `REAL_CRAFT` lists them.

```ts
import { lineupSvg } from "@johnmorrisdotca/uchusen-rockets/build";

const picture = lineupSvg({ items: ["fleet-02:fleet-02"], unit: 3, filter: "fleet", labels: true, real: true });
console.log(picture.real.map((craft) => `${craft.label}: ${craft.height} m`));
```

## Comparison shapes

The person (1.8 m) and the ten-storey building (30 m) use round sizes for scale. Three silhouettes use published heights.

- `liberty` is 93 m from the ground to the torch, rounded from 92.99 m. [National Park Service, Statue Statistics](https://www.nps.gov/stli/learn/historyculture/statue-statistics.htm)
- `jet` is 19.6 m to the tail of a 747-200B, rounded from 19.58 m. [Boeing, FAA Reference Code and Approach Speeds](https://www.boeing.com/content/dam/boeing/v2/airports/faq/arcandapproachspeeds.pdf#page=2)
- `tower` is 330 m to the top of the Eiffel Tower's antenna installed in 2022. [The Eiffel Tower, The Story of the Tower’s Height](https://www.toureiffel.paris/en/news/history-and-culture/300-330-meters-story-towers-height)

```ts
import { COMPARES } from "@johnmorrisdotca/uchusen-rockets/build";

console.log(COMPARES);
```

## Every rocket at one scale

![Every rocket at one scale as line drawings beside a ruler, a building and a person.](../images/family.jpg)

Rockets from other makers are drawn at the same scale, and each lists its own sources. Every height is a sourced `Figure`, so the lineup never shows a size that is not in the data: a variant with no sourced height is omitted.
