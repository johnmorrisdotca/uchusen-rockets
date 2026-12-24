---
title: Put a rocket on a page
section: how-to
order: 20
description: Loading from a CDN or an iframe, copying a rocket into your page, the code builder, rockets to scale and React.
---

[日本語](ja/tour-embed.md)

## Use it without a bundler

A page with no bundler loads the element from a CDN, with an import map for three.js:

```html
<script type="importmap">
  { "imports": { "three": "https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.js", "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.186.1/examples/jsm/" } }
</script>
<script type="module" src="https://cdn.jsdelivr.net/npm/@johnmorrisdotca/uchusen-rockets@0/dist/element.js"></script>
<uchusen-rocket rocket="falcon-heavy" look="thick" view="below"></uchusen-rocket>
```

A page that cannot run scripts can use an iframe of the embed page:

```html
<iframe src="https://johnmorrisdotca.github.io/uchusen-rockets/embed.html?rocket=starship&variant=v3&look=line" title="Starship Block 3" style="width:100%;max-width:480px;aspect-ratio:3 / 4;border:0"></iframe>
```

## Put one on your own site

You can use the drawings on your own site. The demo copies the code for the rocket on the screen in six ways: a CDN script and the element, an iframe of the embed page (for a site that cannot run scripts), a module, the SVG, a data URL, and a link to the picture in the package. It can also save an SVG or a PNG. [docs/embed.md](../../docs/embed.md) describes each one.

All of these include the CC BY credit of the painted models that are showing. A line drawing needs no credit, and neither does a variant that this package paints itself.

```ts
import { attributesFromOptions, embedCode, optionsFromAttributes, rocketFromParams, rocketToParams } from "@johnmorrisdotca/uchusen-rockets";

const options = { rocket: "falcon-9", variant: "block-5", look: "thick", view: "below", show: "apart" };
const attributes = attributesFromOptions(options);
function read(name: string) {
  return Object.hasOwn(attributes, name) ? attributes[name] : null;
}
const back = optionsFromAttributes(read);
back.rocket; // "falcon-9"
rocketToParams(options).get("show"); // "apart"
rocketFromParams(rocketToParams(options)).view; // "below"
embedCode(options, "iframe").includes("embed.html"); // true
embedCode({ rocket: "starship", variant: "v3", look: "painted" }, "element").includes("Clarence365"); // true
embedCode({ rocket: "starship", variant: "v3", look: "line" }, "element").includes("Clarence365"); // false
```

| Attribute | Values |
| --- | --- |
| `rocket` | A key in `ROCKETS`, such as `starship`, `falcon-9`, `hubble` or `fleet-ship-01`. |
| `variant` | An id in `ROCKETS[rocket].variants`, such as Starship's `v3` or Starlink's `f9-2`. Omit it to use the rocket's `defaultVariant`. |
| `show` | `together`, `apart`, or a part: `booster`, `ship`, `first-stage`, `second-stage`, `fairing`, `trunk`, `capsule`, `centre`, `side-left`, `side-right`, and parts specific to one rocket: `descent`, `ascent`, `csm`, `docking-module`, `soyuz`, `adapter`, `station`, `telescope` and the rest |
| `look` | `line`, `thick`, `painted` |
| `view` | `three-quarter`, `front`, `back`, `side`, `below` |
| `sun` | The direction to the Sun in the craft's own frame, as three numbers (`sun="1, 0.2, -0.5"`). It lights the craft from that side only, with the far side dark, as in space. Without it, the showroom lighting is used |

List the current catalogue with the package:

```ts
import { ROCKETS } from "@johnmorrisdotca/uchusen-rockets";

console.log(Object.keys(ROCKETS));
ROCKETS.starlink.variants.map((variant) => variant.id).join(","); // "f9-1,f9-2"
```

Changing `look` keeps the angle. Changing `show` animates the parts, or switches at once with reduced motion. A single part fills the frame and has its own listed size. Every look works for every variant and every selection of parts. Front is the windward, tiled side; back is the steel side. In the line looks, Mir is only the base block and Kvant, joined end to end. Kvant 2, Kristall, Spektr, Priroda and the solar arrays are left out because NASA SP-4225 does not say where they attach. The painted look is NASA's model, with the side modules and solar arrays.

![The code builder: a row of makers, rockets, variants, parts, looks and views beside the rocket, and under it the embed panel: a size, ten tabs from HTML to Image link, the drawing beside the code, and Copy code, Open the embed page and Read the docs.](../images/builder.jpg)

![The demo on a phone, the rocket on a screen 390 pixels wide.](../images/phone.jpg)

The [flown Roadster demo](https://johnmorrisdotca.github.io/uchusen-rockets/?rocket=roadster&variant=first-generation&date=2027-05-13) lights the car from the Sun at a chosen UTC date. It starts at today's date, keeps the date you choose in the URL, and uses showroom lighting for dates outside the prediction. The car is shown at a fixed orientation in a right-handed frame (model X along ecliptic X, up along ecliptic Z, nose along negative ecliptic Y), because the orbit predicts its position but not its attitude. The light comes from the Sun's direction as seen from the predicted position.

## The code builder

[The code builder](https://johnmorrisdotca.github.io/uchusen-rockets/builder.html) fits on one screen. Choose the maker, rocket, variant, parts, look, view and engines, see the result, and copy the code for any of the six ways, or for React, Vue, Angular or Svelte. The demo's "Put this rocket on your site" uses the same panel (the family's `<kazoku-embed-panel>`), with a size setting, the drawing beside the code, Save SVG, Save PNG, Open the embed page and Read the docs. A painted rocket's credit appears below the code. The builder is generated from `ROCKETS`, `showsOf`, `embedCode` and `paintedCredit`, so it always offers every rocket in the package.

## To scale

`<uchusen-lineup>` draws rockets side by side on one baseline at one scale, with a ruler, a person and a building.

```html
<uchusen-lineup items="starship:v1,starship:v2,starship:v3,starship:v4,building,person" unit="3" ruler labels></uchusen-lineup>
```

## React

```jsx
import { UchusenRocket } from "@johnmorrisdotca/uchusen-rockets/react";

<UchusenRocket rocket="starship" variant="v3" show="apart" look="thick" />;
```
