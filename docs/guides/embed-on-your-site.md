---
title: Put a rocket on your own site
section: how-to
order: 7
description: Six ways to copy a rocket into a page, from a script tag to a plain image, and how to keep a painted rocket's credit with it.
---

Your page can show the same rocket as the demo, in any of six ways. The demo has a panel (the family's embed panel) that copies the code for whatever is on the screen. It has tabs for the six ways and for React, Vue, Angular and Svelte, a size setting, the drawing beside the code, Open the embed page, Read the docs, Save SVG and Save PNG.

![The embed page: a rocket drawn from its URL, with nothing else.](../images/embed.jpg)

| Way | When |
| --- | --- |
| `element` | The page can run scripts. Add one script tag, an import map for three.js and the element. |
| `iframe` | The page cannot run scripts. Use an iframe of the embed page. |
| `module` | You want the SVG from a script of your own. |
| `svg` | You want the drawing itself. |
| `data` | You want it in an `<img>` without hosting a file. |
| `link` | A plain `<img>` of a file in the package. These show the three-quarter view, without flames. |

## Write the code

`embedCode(options, kind, settings)` writes the snippet. `settings.size` sets the iframe's largest width and the linked picture's width (480 by default).

```ts
import { EMBED_KINDS, embedCode } from "@johnmorrisdotca/uchusen-rockets";

const options = { rocket: "starship", variant: "v3", look: "line", view: "three-quarter" };
for (const kind of EMBED_KINDS) console.log(kind.padEnd(8), embedCode(options, kind).slice(0, 70).replaceAll("\n", " "));
```

## The embed page

For a page that cannot run scripts, use an iframe of `embed.html`. It draws what its URL describes: the query parameters are the element's attributes, and `rocketToParams` and `rocketFromParams` convert between options and a query.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Uchusen Rockets in an iframe</title>
  </head>
  <body>
    <iframe
      src="https://johnmorrisdotca.github.io/uchusen-rockets/embed.html?rocket=starship&variant=v3&look=line"
      title="Starship Block 3"
      style="width: 100%; max-width: 480px; aspect-ratio: 3 / 4; border: 0"
      loading="lazy"
    ></iframe>
  </body>
</html>
```

```ts
import { rocketFromParams, rocketToParams } from "@johnmorrisdotca/uchusen-rockets";

const query = rocketToParams({ rocket: "falcon-9", variant: "block-5", show: "apart" });
console.log(query.toString(), rocketFromParams(query));
```

The embed shows the drawing immediately, then the 3D view if the browser supports it. A painted model is fetched only when the URL has `look=painted`, and always from the site itself. If you host your own copy, `embedCode`'s third argument, `{ site, cdn }`, points the code at it.

## Credits for painted rockets

Painted models keep their own licences: mostly CC BY 4.0, some public domain, CC0 or MIT. `embedCode` asks `check` which parts are showing and adds their credit to every painted output: the element's caption, the iframe's caption, the module, the SVG's description and the data URL.

```ts
import { paintedCredit } from "@johnmorrisdotca/uchusen-rockets";

console.log(paintedCredit({ rocket: "starship", variant: "v3", look: "painted" }));
console.log(JSON.stringify(paintedCredit({ rocket: "starship", variant: "v3", look: "line" })));
```

A line drawing needs no credit, and neither does a variant that this package paints itself. When only one part is shown, only that part is credited. If you save a picture from the demo, keep the credit it prints beside the file.

## A picture without scripts

`assetPathOf` returns the path of the included drawing for a set of options, under `dist/assets/` in the package. A bundler or a CDN can serve it as is.

```ts
import { assetPathOf, CDN } from "@johnmorrisdotca/uchusen-rockets";

console.log(assetPathOf({ rocket: "starship", variant: "v3" }), assetPathOf({ rocket: "starship", variant: "v3", look: "painted", view: "below" }));
console.log(CDN);
```

`null` means there is no file for those options. Use the module or the element instead, which can draw any combination.
