---
title: Rockets to scale
section: how-to
order: 6
description: Draw rockets on one baseline at one scale beside a ruler, a person and a building, as an element or as SVG text.
---

`<uchusen-lineup>` draws rockets side by side at one scale. You can see that Block 4 is taller than Block 3, or that a Falcon 9 would fit inside Starship's booster twice over.

![Block 1, 2, 3 and 4 side by side at one scale, with a ruler, the Eiffel Tower, the Statue of Liberty, a 747-400, a ten-storey building and a person.](../images/compare.jpg)

## The element

```html
<uchusen-lineup items="starship:v1,starship:v2,starship:v3,starship:v4,building,person" unit="3" ruler labels></uchusen-lineup>
```

| Attribute | What |
| --- | --- |
| `items` | A list of `rocket:variant` keys and the comparison shapes `person`, `building`, `liberty`, `jet` and `tower`. Anything else in Tatemono Towers' `LANDMARKS` is `landmark:<id>`. Unknown items are ignored. |
| `unit` | Pixels per metre. |
| `fill` | `width,height` in pixels: the drawing is that high, with the tallest thing filling it and the ground near its foot, and at least that wide. It takes the place of `unit` and `fit`. A third number keeps that many pixels clear at the top. |
| `look`, `view`, `show` | As on `<uchusen-rocket>`. |
| `ruler`, `labels` | Boolean attributes: a scale ruler, and a name under each item. |
| `lang` | `ja` puts the labels in Japanese, for the comparisons and each craft the package has a Japanese name for. Left out, the page's own `lang` is used. |
| `clouds` | Draws soft clouds at 600–2,000 m; some pass in front of the tallest tower. In a shorter view, small clouds appear in the distance. They drift only while visible and stay still with reduced motion. Off by default. Use `clouds: true` in `lineupSvg`. |
| `real` | `on` adds Starship with Super Heavy, Saturn V, SLS and the ISS, lying sideways in the fleet band at the same scale as the ships, each labelled with its name and length. Without it, or with `off`, they are not drawn. They appear only when the lineup includes a fleet ship. |

Each label says what the craft is: where a variant's own name does not, the craft's name goes with it, as in "Starship Block 2 (V2)". Under the chart a long name is cut into two short parts, such as "Starship Block 1" and "first flight".

It shows the front unless `view` says otherwise. The stacked Space Shuttle is turned to show its orbiter, and in the painted look black parts get a thin light edge so that they stay visible on a dark background.

## On the demo page

The demo's [Compare tab](https://johnmorrisdotca.github.io/uchusen-rockets/#compare) has the chart first, as high as its frame; a row wider than the frame scrolls sideways. Beside it, or under it on a phone, are a search field, Clear, the groups (All, Rockets, SPX fleet, Starbase, Towers and buildings) and one list of every name, with the chosen ones ticked and first. A tap on a name adds it or takes it away. The first view is a mix that fits its frame: Starship, Saturn V, Falcon Heavy, the Statue of Liberty, the Eiffel Tower and a person. Where a narrow frame would have to scroll only because of the labels, they take turns on two levels. The towers and buildings are Tatemono Towers' own list. With an SPX ship in the chart, a box turns the real craft for scale on and off. A table of figures is below, and Full screen on a desk gives the chart and its choices the whole window.

## As SVG text

`lineupSvg` from the `build` entry makes the same picture with no DOM, for a server or a build step.

```ts
import { lineupSvg } from "@johnmorrisdotca/uchusen-rockets/build";

const picture = lineupSvg({ items: ["starship:v3", "falcon-9:block-5", "person"], unit: 4, ruler: true, labels: true });
console.log(picture.width, picture.height, picture.svg.startsWith("<svg"));
console.log(picture.items.map((item) => `${item.label}: ${item.height} m`));
```

## Real craft for scale

If the lineup includes a fleet ship, `real="on"` (`real: true` in `lineupSvg`, which also returns them as `real`) adds four real craft to the fleet band, one per row, at the same scale and on the same ruler: Starship with Super Heavy, Saturn V, SLS Block 1 and the ISS. A rocket that already stands in the row is not drawn a second time. Rockets point their noses to the right, and the station lies along its long axis. Each label has the name and the sourced length. They are the package's own models at true size. `REAL_CRAFT` lists them.

```ts
import { lineupSvg } from "@johnmorrisdotca/uchusen-rockets/build";

const picture = lineupSvg({ items: ["fleet-02:fleet-02"], unit: 3, filter: "fleet", labels: true, real: true });
console.log(picture.real.map((craft) => `${craft.label}: ${craft.height} m`));
```

## Comparison shapes

The person (1.8 m) and the ten-storey building (30 m) use round sizes for scale. Three silhouettes use published heights.

- `liberty` is 93 m from the ground to the torch, rounded from 92.99 m. [National Park Service, Statue Statistics](https://www.nps.gov/stli/learn/historyculture/statue-statistics.htm)
- `jet` is 19.4 m to the tail of a 747-400. [Boeing, 747-400 Airplane Characteristics for Airport Planning](https://www.boeing.com/content/dam/boeing/v2/airports/acaps/747-400_Rev_F.pdf)
- `tower` is 330 m to the top of the Eiffel Tower's antenna installed in 2022. [The Eiffel Tower, The Story of the Tower’s Height](https://www.toureiffel.paris/en/news/history-and-culture/300-330-meters-story-towers-height)

### What they are drawn from

The 747 is this package's own drawing of a 747-400, white with a plain stripe and no airline's name. It is turned a little so all four engines show. Its sizes are from [Boeing's airport planning document](https://www.boeing.com/content/dam/boeing/v2/airports/acaps/747-400_Rev_F.pdf).

The person, building, statue and tower are drawn by `@johnmorrisdotca/tatemono-towers`, an optional peer:

```sh
npm install @johnmorrisdotca/tatemono-towers
```

The element loads it when one of them is on screen. Give `lineupSvg` the package as `landmarks`. Without it, each is only a mark at its height.

```ts
import { COMPARES, lineupSvg } from "@johnmorrisdotca/uchusen-rockets/build";

const picture = lineupSvg({ items: ["saturn-v:saturn-v", "tower", "liberty"], unit: 2, landmarks: await import("@johnmorrisdotca/tatemono-towers") });
console.log(picture.width, COMPARES.liberty.width);
```

## Every rocket at one scale

![Every rocket at one scale as line drawings beside a ruler, a building and a person.](../images/family.jpg)

Rockets from other makers are drawn at the same scale, and each lists its own sources. Every height is a sourced `Figure`, so the lineup never shows a size that is not in the data: a variant with no sourced height is omitted.
