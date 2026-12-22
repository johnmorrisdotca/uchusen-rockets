---
title: API, limits and development
section: how-to
order: 21
description: The API reference, limits, accessibility, browser support, languages, architecture, development and the roadmap.
---

[日本語](ja/reference.md)

## API

The reference is a site, made from the source's own doc comments: every export has a summary, its parameters, what it returns, and an example that runs when the site is built. [Open the reference](https://johnmorrisdotca.github.io/uchusen-rockets/docs/).

```ts
import { ROCKETS, PART_ENTRIES, SOURCES, MODEL_CREDITS } from "@johnmorrisdotca/uchusen-rockets";

Object.keys(ROCKETS).length > 20; // true
PART_ENTRIES.length > 100; // true
Object.keys(SOURCES).length > 20; // true
Object.keys(MODEL_CREDITS).length > 10; // true
```

<p align="center"><img alt="The documentation site: a search box, the entry points, the guides in sections, and every export with its example." src="https://raw.githubusercontent.com/johnmorrisdotca/uchusen-rockets/main/docs/images/docs-site.jpg" width="720"></p>

## Limits

Uchusen Rockets is made for learning, teaching, comparing and drawing. It is not made for engineering, for mission planning or for anything that needs more than its sources give, and it says where each number stops:

- **Sizes.** A figure is as exact as its source, shown to the digits the source gives. Where sources disagree the page lists them side by side (Block 3's height has several), and a rocket announced but not built, such as Starship Block 4, shows its sizes as estimates.
- **The journey.** The planets' positions are real, from NASA JPL's approximate orbit elements, good to about an arc minute (about 20,000 km at Mars). The trips are simple models (Hohmann transfers with patched conics, and flip-and-burn for the fleet ships), checked against the figures NASA prints (about 259 days to Mars), so they show what a trip costs, not what a mission would fly; a craft's burn length and turn times that no source gives are marked "est.".
- **The flight physics.** Point masses and a body's J2 to J4, rigid-body turning with thrusters, and simple layered air (Orbiter's 2006 models, and the 1976 standard to 86 km), with no push of sunlight: measured against JPL Horizons, the Moon after 28 days is within a kilometre and the ISS after 100 minutes within 0.2 km. Good for showing how a craft flies, not for navigating one.
- A rocket is only as good as its sources. A figure no source gives is blank, never estimated, and a blank is shown as one.
- A flame's length and its shock diamonds, how parts move between flight phases, smoke and the ground falling away are pictures, not measurements.
- A part with no licensed model is painted by this package's own code from photographs and sizes. It is a likeness, not a scan.
- A flight exists only for the variants a published timeline covers. A custom build has none.
- A painted model is up to 8 MiB and is fetched when the painted look requests it. Shipped meshes of real rockets are up to 600 KiB and their drawings up to 80 KiB. [The assets guide](assets-and-3d-files.md#size-budgets) lists the fleet limits.
- There is no logo, wordmark or flag on anything, so a rocket is never "the real livery".

```ts
import { variantOf } from "@johnmorrisdotca/uchusen-rockets";

variantOf("starship", "2019")?.facts.diameter.value; // null
```

## Accessibility

- The element has an accessible name from its `label` attribute, or from the fit report's label (such as "Block 3 (V3)") when there is none. The 3D view's canvas says how to turn it.
- A reader who asked for reduced motion gets no spin, no flames, no played flight and a cut instead of an animated move. The slider and charts still work.
- Turning works by drag, touch and the keyboard: the arrow keys turn it, the wheel over the view, a pinch, `+` and `-` zoom, Home puts it back. With the pointer anywhere else the wheel scrolls the page, and so it does when the zoom is already at its end.
- The demo's controls are at least 44 pixels tall and work with a keyboard. The view bar shows the zoom (1×, 2.4×) and says it once it settles. The Wide button or the T key (`?wide=on`) gives the view the page's width and moves the panel below it.

```html
<uchusen-rocket rocket="starship" variant="v3" label="Starship Block 3, taken apart" show="apart"></uchusen-rocket>
```

## Browser and runtime support

- Using the package needs Node 22 or later. Working on it needs 22.18 or later.
- In a browser, any current one. The 3D view needs WebGL; without it the drawing stays.
- The test suite runs the demo in Chromium and WebKit at a phone's width and a desk's, and the packed package on Linux, macOS and Windows, on Node 22 and 24.
- `three` `>=0.170.0` and `react` `>=18` are optional peer dependencies.

## Languages

The documentation is in English and Japanese: each guide in [docs/guides](.) has a twin in [docs/guides/ja](ja), and the documentation site switches between them. The rockets' own names are plain descriptive words and are the same in both.

## Architecture

The data is typed once. A part is a table of numbers: its real size in metres and the joints it mates at. A mesh and a drawing come from the same pieces, so they cannot disagree with each other or with the data. The root and `build` entries import neither three.js nor the DOM; the element loads three.js only for a 3D view.

```ts
import { build } from "@johnmorrisdotca/uchusen-rockets/build";

const a = build({ rocket: "falcon-9", variant: "block-5" }).glb().bytes;
const b = build({ rocket: "falcon-9", variant: "block-5" }).glb().bytes;
a.length === b.length; // true
```

A mesh is a pure function of its description: the same description gives the same bytes. [Architecture](architecture.md) has the layers.

A new control uses one that already exists, or extends it. The page shell is `scripts/page.ts` (the family header and the page bar). The view bar is `demo/viewBinder.ts`. The painted Earth is `demo/earth.ts` (`mountStillEarth`). A hand-off names the shared parts it used. Those parts replaced 301 lines of page copies: 133 in the one bar, 85 in the chip and the look row, 39 in the view listeners, 26 in the yard's globe, 11 in the view, parts and engines words, and 7 in the builder's theme.

## Development

Biome checks lint, Vitest measures V8 coverage against four thresholds, and Playwright checks the demo with axe and compares screenshots in Linux Chromium. The coverage thresholds can only rise.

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

`PLANNED_ROCKETS` lists rockets with sourced facts and no shape yet. It is empty: Ariane 6 now has a shape.

```ts
import { PLANNED_ROCKETS } from "@johnmorrisdotca/uchusen-rockets";

PLANNED_ROCKETS.map((rocket) => rocket.id).length === 0; // true
```

A rocket goes in only when a source documents it.
