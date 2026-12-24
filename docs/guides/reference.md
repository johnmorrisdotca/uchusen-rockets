---
title: API, limits and development
section: how-to
order: 21
description: The API reference, limits, accessibility, browser support, languages, architecture, development and the roadmap.
---

[日本語](ja/reference.md)

## API

The API reference is a website generated from the source's doc comments. Every export has a summary, its parameters, its return value and an example that runs when the site is built. [Open the reference](https://johnmorrisdotca.github.io/uchusen-rockets/docs/).

```ts
import { ROCKETS, PART_ENTRIES, SOURCES, MODEL_CREDITS } from "@johnmorrisdotca/uchusen-rockets";

Object.keys(ROCKETS).length > 20; // true
PART_ENTRIES.length > 100; // true
Object.keys(SOURCES).length > 20; // true
Object.keys(MODEL_CREDITS).length > 10; // true
```

![The documentation site: a search box, the entry points, the guides in sections, and every export with its example.](../images/docs-site.jpg)

## Limits

Uchusen Rockets is made for learning, teaching, comparison and drawing. It is not for engineering, mission planning or anything that needs more than its sources provide. These are its limits:

- **Sizes.** A figure is only as exact as its source, and is shown with the source's precision. Where sources disagree, the page lists them side by side (Block 3's height has several). A rocket that is announced but not built, such as Starship Block 4, shows its sizes as estimates.
- **The journey.** The planets' positions come from NASA JPL's approximate orbit elements and are accurate to about an arc minute (about 20,000 km at Mars). The trips are simple models (Hohmann transfers with patched conics, and flip-and-burn for the fleet ships), checked against NASA's published figures (about 259 days to Mars). They show what a trip costs, not what a real mission would fly. Where no source gives a craft's burn length or turn times, they are marked "est.".
- **The flight physics.** The model uses point masses and a body's J2 to J4 terms, rigid-body rotation with thrusters, and simple layered atmospheres (Orbiter's 2006 models, and the 1976 standard atmosphere to 86 km), without solar radiation pressure. Measured against JPL Horizons with the Earth's J2, the Moon is within a kilometre after 28 days and the ISS within 0.2 km after 100 minutes. It is good for showing how a craft flies, not for navigating one.
- A rocket is only as accurate as its sources. A figure that no source gives is left blank, never estimated, and is shown as blank.
- A flame's length and its shock diamonds, the movement of parts between flight phases, smoke and the ground falling away are illustrative, not measured.
- A part without a licensed model is painted by this package's own code, based on photographs and sizes. It is an approximation, not a scan.
- Only variants covered by a published timeline have a flight. Custom builds have none.
- A painted model is up to 8 MiB and is fetched only for the painted look. The included meshes of real rockets are up to 600 KiB and their drawings up to 80 KiB. [The assets guide](assets-and-3d-files.md#size-budgets) lists the fleet limits.
- No logo, wordmark or flag appears on any rocket, so it never shows the real livery.

```ts
import { variantOf } from "@johnmorrisdotca/uchusen-rockets";

variantOf("starship", "2019")?.facts.diameter.value; // null
```

## Accessibility

- The element's accessible name comes from its `label` attribute, or from the fit report's label (such as "Block 3 (V3)") if there is none. The 3D view's canvas explains how to turn it.
- With reduced motion there is no spin, no flames and no flight playback, and parts switch at once instead of animating. The slider and charts still work.
- Turn it by dragging, by touch or with the arrow keys. Zoom with the mouse wheel over the view, a pinch, or `+` and `-`; Home resets the view. The wheel scrolls the page when the pointer is elsewhere or the zoom is at its limit.
- The demo's controls are at least 44 pixels tall and work with a keyboard. The view bar shows the zoom (1×, 2.4×) and announces it once it settles. The Wide button or the T key (`?wide=on`) widens the view to the full page and moves the panel below it.

```html
<uchusen-rocket rocket="starship" variant="v3" label="Starship Block 3, taken apart" show="apart"></uchusen-rocket>
```

## Browser and runtime support

- Using the package needs Node 22 or later. Developing it needs Node 22.18 or later.
- It works in any current browser. The 3D view needs WebGL; without it the drawing stays.
- The test suite runs the demo in Chromium and WebKit at phone and desktop widths, and tests the packed package on Linux, macOS and Windows with Node 22 and 24.
- `three` `>=0.170.0` and `react` `>=18` are optional peer dependencies.

## Languages

The documentation is in English and Japanese. Each guide in [docs/guides](.) has a Japanese version in [docs/guides/ja](ja), and the documentation site switches between them. The rockets' names are plain descriptive words, the same in both languages.

## Architecture

Each figure is entered once. A part is a table of numbers: its real size in metres and its joints. The mesh and the drawing are generated from the same pieces, so they always agree with each other and with the data. The root and `build` entries import neither three.js nor the DOM; the element loads three.js only for a 3D view.

```ts
import { build } from "@johnmorrisdotca/uchusen-rockets/build";

const a = build({ rocket: "falcon-9", variant: "block-5" }).glb().bytes;
const b = build({ rocket: "falcon-9", variant: "block-5" }).glb().bytes;
a.length === b.length; // true
```

A mesh is a pure function of its description: the same description gives the same bytes. [Architecture](architecture.md) describes the layers.

In the demo, new controls reuse or extend existing ones. The page shell is `scripts/page.ts` (the family header and the page bar), the view bar is `demo/viewBinder.ts` and the painted Earth is `demo/earth.ts` (`mountStillEarth`). Moving to these shared parts removed 301 lines of duplicated page code: 133 in the page bar, 85 in the chip and the look row, 39 in the view listeners, 26 in the yard's globe, 11 in the view, parts and engines labels, and 7 in the builder's theme.

## Development

Biome checks lint, Vitest measures V8 coverage against four thresholds, and Playwright checks the demo with axe and compares screenshots in Linux Chromium. Coverage thresholds can be raised but not lowered.

```sh
pnpm install
pnpm check          # lint, types, duplicate detection, coverage, build and package checks
pnpm test:coverage  # Vitest with coverage, followed by the serial timing checks
pnpm verify         # the full gate, including the docs examples and the browser suite
pnpm test:readme    # run every example of the README, the docs and the guides
pnpm test:usage     # every way to use it (CDN, Vite, webpack, React, Vue, Svelte, Angular, iframe, TypeScript, Node), built and opened from the package as npm packs it
pnpm docs:check     # the reference site's checks: every export documented, every example run
pnpm test:demo      # Playwright, including axe and screenshots
pnpm test:e2e:image # the same tests in CI's Playwright image, at 4 CPUs. Playwright arguments go after --
pnpm dev            # the demo on http://127.0.0.1:8275/uchusen-rockets/
pnpm screenshots    # the pictures in docs/images
```

## Roadmap

`PLANNED_ROCKETS` lists rockets that have sourced facts but no shape yet. It is currently empty, now that Ariane 6 has one.

```ts
import { PLANNED_ROCKETS } from "@johnmorrisdotca/uchusen-rockets";

PLANNED_ROCKETS.map((rocket) => rocket.id).length === 0; // true
```

A rocket is added only when a source documents it.
