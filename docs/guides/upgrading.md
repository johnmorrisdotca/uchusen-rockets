---
title: Upgrading
section: upgrading
order: 13
description: Changes between versions that can affect a project, and how to upgrade safely.
---

The package is at 0.x, so a minor version may change behaviour. Read [CHANGELOG.md](../../CHANGELOG.md) before you upgrade; this page lists what to check.

## From 0.18 to 0.19

The stations, the telescope and Jupiter-C are now made of parts in slots, like the rockets. A page that uses one of their old single slots is affected.

- **Parts and slots:** the single parts `iss-iss-station`, `hubble-hubble-telescope` and `jupiter-c-jupiter-c-vehicle` are gone, and with them the slots `station`, `telescope` and `vehicle` of those three (Grasshopper keeps its `vehicle`). A description with `parts: { station: "…" }`, `parts: { telescope: "…" }` or `parts: { vehicle: "…" }` for them now fails the fit check with `unknown-slot`. Use one of the new slots instead (`parts: { zvezda: "…" }`, `parts: { "light-shield": "…" }`, `parts: { tub: "…" }`) with a part of the slot's kind, or `check` returns `wrong-kind`. `show="station"` falls back to `together` (`cleanShow` does this for any name a variant does not have), so a page that showed the whole craft still does. To show one part, name it: `show="zvezda"`, `show="light-shield"` or `show="tub"`. The ISS has 27 slots, Hubble 9 and Jupiter-C 4; `variantOf(rocket)?.slots` lists them.
- **Hubble's credit:** its painted look now uses Cybertron B-127's model (CC BY 4.0) instead of NASA's. A page that shows Hubble painted must show that credit; `check({ rocket: "hubble" }).credits` and `paintedCredit` return it, as before.
- **Tiangong:** `rocket="tiangong"`, under the new maker group `china` in `MAKERS`.
- **Kinds:** `PartKind` gains `tail`, `fourth-stage`, `array` and `antenna`. A switch over every kind needs the four new cases.
- **Files:** `iss-station.glb`, `hubble-telescope.glb` and `jupiter-c-vehicle.glb` are gone from `assets/models/`, replaced by one file per part (`iss-zvezda.glb` and so on). Only the painted look loads them, and it uses the new names.

## From 0.6 to 0.7

The package itself is unchanged: `spin` and `way` work as before.

- **The demo's view controls need kazoku-ui 0.14** (`^0.14.0`). Their Auto-turn speeds are the family's speed buttons, 0.5×, 1× and 2×; Slow, Medium and Fast are gone. The reader's choice is now the controls' `pace` attribute and `?pace=2` in the URL, not `speed`. If your page sets `speed="5"` on the controls, that stays the base speed, and the buttons multiply it.

## From 0.2 to 0.3

0.3 added rockets, data and helpers. Its changelog lists no removals or renames.

- **New rockets:** Falcon 1, Saturn V, the Space Shuttle, SLS, New Glenn, Electron, Soyuz-2, drone ships and landing zones, the Starbase tower and Starbase scenes, Apollo spacecraft, Gemini, Mercury, Jupiter-C, the ISS and Hubble. A `<uchusen-rocket rocket="...">` for any of them works with no other change.
- **Licence line:** the package's licence is `MIT AND CC-BY-4.0 AND ODbL-1.0`. Starbase's coordinates, outlines and map heights, and the tower's 13 m footprint, are © OpenStreetMap contributors under ODbL, not MIT. If you ship those scenes, credit them.
- **Data:** `FLIGHT_LOG` and `flightLogOf` list real flights with dates and outcomes.
- **Lineup:** in `<uchusen-lineup>`, the stacked Space Shuttle is turned to show its orbiter.
- **Helpers:** `builderState` is the rule behind the demo's builder, and `spinOf` and `cleanWay` read the element's `spin` and `way` attributes.

## From 0.1 to 0.2

- `element.drive({ yaw, tilt, zoom, panX, panY })` lets the family's `<kazoku-view-controls>` set the turn, tilt, zoom and pan. The element's own drag, wheel, keys and spin are off while it is driven; `drive(null)` restores them. The package does not import kazoku-ui.
- `turnedBy(base, yaw, tilt)` and the `ViewChoice` type are new.
- 0.2.1 fixed double draws while turning, a GPU memory leak on every change and an unlimited canvas size. `pixelRatioFor`, `MAX_PIXELS`, `MAX_SIDE` and `MAX_RATIO` are new. If you had workarounds for those bugs, remove them.

```ts
import { turnedBy, VIEWS } from "@johnmorrisdotca/uchusen-rockets";

console.log(turnedBy(VIEWS["three-quarter"], 30, 5));
```

## Before you upgrade

1. Read the CHANGELOG headings between your version and the new one.
2. Run `check` on any `build` descriptions you store: an id that no longer exists is rejected by name.
3. If you keep copies of pictures from `dist/assets`, copy them again. Sizes are corrected when a better source is found, and the data records the source.
4. Re-run your own tests with painted rockets, since the credit line depends on the visible parts.

## Version notes

- Only the latest version is supported.
- Node 22 or later is needed to use the package.
- `three` is a peer dependency, `>=0.170.0`, and the CDN snippet names the version this package is tested with (`THREE_VERSION`).

```ts
import { THREE_VERSION } from "@johnmorrisdotca/uchusen-rockets";

console.log(THREE_VERSION);
```
