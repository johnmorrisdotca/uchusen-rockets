---
title: Troubleshooting
section: troubleshooting
order: 12
description: What to check when the tag shows nothing, the 3D view or a painted model is missing, or an error is thrown.
---

## The tag shows nothing

Importing the element registers `<uchusen-rocket>`. Check that the page imports `@johnmorrisdotca/uchusen-rockets/element` once, as a module (`type="module"`). Without it the tag is an empty box.

## The drawing shows but the 3D view does not

The drawing is the intended fallback. The 3D view needs WebGL and three.js. Check `data-state` on the element: `picture` (waiting), `loading`, `3d`, `fallback` (no WebGL, so the drawing stays) or `error`.

- **No import map** (CDN page): the browser cannot find `three`. Add the import map from [Getting started](getting-started.md).
- **three.js missing** (bundler): install it. It is an optional peer dependency, `>=0.170.0`.
- **`mode="drawing"`** is set: that attribute keeps the drawing and never loads three.js.
- **Save-Data** is on in the browser: the drawing stays by design.
- **Reduced motion** does not stop the 3D view; it stops the spin, the flames and animated moves.

## A painted rocket looks plain

A licensed model is fetched only for the painted look. Until it loads, or if it fails to load, the package's own paint shows.

- With a bundler the module moves, so the default `./assets/` next to it is wrong. Copy `dist/assets` to a folder your site serves and call `setAssetBase("/your/folder/")`, or set the `assets` attribute. See [React and other frameworks](react-and-frameworks.md).
- Watch the element's `uchusen-painted` and `uchusen-error` events.

## A strict content security policy blocks it

The element works under a strict policy with no inline scripts or styles. A painted model needs `connect-src`, `img-src blob:` and `script-src 'wasm-unsafe-eval'`, which lets three.js's decoder decompress it. Without the last one the rocket still shows, in the package's own paint. The embed page and the code builder run under `default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self' blob: data:`.

## `HTMLElement is not defined` on the server

Importing the element in Node is safe: it falls back to an empty base class when there is no DOM. If the error comes from another library, import the element only in the browser (a client-only effect, or the React wrapper, which imports it inside `useEffect`). The core and `build` entries never touch the DOM.

## `There is no part "..."`

`buildPart` and `build` throw for a part id that is not in `PART_ENTRIES`. Check the spelling.

```ts
import { partEntry } from "@johnmorrisdotca/uchusen-rockets";

console.log(partEntry("starship-v3-ship") !== undefined, partEntry("starship-v9-ship"));
```

## `FitError`

`build` throws `FitError` when the parts do not fit together. Its `report` contains the same issue messages that `check` returns. Show them to the user.

```ts
import { check } from "@johnmorrisdotca/uchusen-rockets";

for (const issue of check({ rocket: "starship", variant: "v3", parts: { booster: "starship-v3-ship" } }).issues) console.log(issue.level, issue.code, issue.message);
```

## A value is ignored

Attributes are checked against tables. An unknown `look`, `view` or `show` falls back to the default, and a misspelled `rocket` or `variant` is rejected by name. `cleanLook`, `cleanView` and `cleanShow` show what a value becomes.

## The engines do not light

`engines="on"` lights only engines that a source mentions and the drawing includes, and engines stay off for readers who prefer reduced motion. See [Lit engines and flights](engines-and-flights.md).

## Node says it cannot run my script

Using the package needs Node 22 or later. Developing it needs Node 22.18 or later, because the tests and scripts run TypeScript directly with Node's type stripping.

## Still stuck

Open an issue at https://github.com/johnmorrisdotca/uchusen-rockets/issues with your code, your browser and the value of `data-state`. Report security problems to the address in [SECURITY.md](../../SECURITY.md).
