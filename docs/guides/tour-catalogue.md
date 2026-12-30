---
title: The rockets, variants and parts
section: explanation
order: 20
description: The rockets and ships in the package, variants and their sources, building from parts and what each entry point exports.
---

[日本語](ja/tour-catalogue.md)

## The rockets

Starship; Falcon 9 in v1.0 (with a fairing, or with Dragon 1 as it flew), v1.1, Full Thrust and Block 5, with a fairing or with Dragon 2; Falcon Heavy; Dragon 1, Dragon 2 and Cargo Dragon 2, and a cutaway of Crew Dragon; Grasshopper, the test vehicle; and Falcon 1, with the Falcon 1e that was announced and never flew. For comparison at one scale, there are rockets from other makers, each drawn by this package's code from its published sizes: Saturn V; the Space Shuttle, stacked with its tank and boosters, or one part at a time, and Discovery, a scan of the real orbiter; the Space Launch System, Block 1 with Orion; New Glenn 7×2; Electron; Vulcan Centaur in its first form, the VC2S; Ariane 5 ECA and ES; Ariane 6 62 and 64; Atlas V 401; Delta IV Heavy; H3 22S and 24L; Long March 5; Mercury-Redstone and Atlas LV-3B, each carrying the Mercury capsule; Saturn IB, as it took crews to Skylab; New Shepard, in flight and landed; Vostok-K; Proton-M; Energia; Long March 2F with its escape tower; the H-IIA 202 and the H-IIB; Delta II with nine motors; India's LVM3 and PSLV-XL; Vega-C; Antares 230; Firefly Alpha; Pegasus XL with its wing; Neutron, which has not flown yet; Long March 3B; the N1; the Titan II GLV, with the Gemini spacecraft; and Soyuz-2, and the Soyuz-FG that carried crews. And where a booster lands: drone ships and landing zones. The Starbase integration tower too, with its mount and arms, a Block 3 stacked on it, or catching its booster. And Starbase, as a scene from the map: `launch-site`, `build-site` and `city`. The Apollo lunar module, painted by NASA's model. Apollo docked to Soyuz, painted by NASA's model, stood on end. The Gemini spacecraft, painted by NASA's model. The Mercury spacecraft, as Friendship 7, painted by NASA's model. Jupiter-C, painted by NASA's model, as its four stages. The International Space Station, painted by NASA's model, of the station as it was when that was made, as its modules, truss segments, arrays, radiators and visiting craft, each a part in a slot. Tiangong 天宮, China's station, drawn from published dimensions and painted by w29572227's model: Tianhe with its docking node, Wentian and Mengtian, their solar wings, and Shenzhou and Tianzhou in visiting slots. And the Hubble Space Telescope, painted by Cybertron B-127's model, as its aft shroud, equipment section, forward shell, light shield, aperture door, arrays and antennas. And the Roadster that Falcon Heavy's test flight carried, with Starman at the wheel, as a craft of its own and in the payload slot of Falcon Heavy's `test-flight`; and two models of its second generation, which has not flown, to compare. Voyager, one model for both spacecraft, and Juno, each painted by NASA's model. New Horizons, painted by NASA's model. Ships for crews and cargo, each this package's own model: Orion with its European service module, Starliner, Soyuz MS and Progress MS; HTV (Kounotori), HTV-X, ATV and the enhanced Cygnus; Shenzhou and Tianzhou; the X-37B spaceplane; Buran, alone and on Energia; and Dream Chaser on its cargo module, which has not flown yet. Landers for the Moon, each this package's own model: Surveyor; Luna 9, open on the Moon and in flight; Lunokhod 1, alone and on Luna 17's stage; Chang'e 5; Vikram; SLIM; and two that have not flown yet, Blue Moon Mark 1 and Starship HLS. <!-- more rockets -->

```html
<uchusen-rocket rocket="falcon-9" variant="block-5" show="apart" look="painted"></uchusen-rocket>
<uchusen-rocket rocket="falcon-9" variant="block-5-dragon-2"></uchusen-rocket>
<uchusen-rocket rocket="falcon-heavy" look="thick" view="below"></uchusen-rocket>
<uchusen-rocket rocket="dragon" variant="dragon-1" show="capsule"></uchusen-rocket>
<uchusen-rocket rocket="grasshopper" look="painted"></uchusen-rocket>
```

The SPX fleet ships are original designs.

ISV Hanabusa, SPX-013, is the fleet's wheel ship: a 589 m keel and a 22 m bow shield, 611 m overall, with two rotating propellant booms and three glazed rings of 48, 62 and 76 m radius, increasing in size from the bow (garden, research and living, at 3.43 rpm: 0.63, 0.82 and 1.00 g). A closed industrial wheel of 112 m radius sits apart from them. It is driven by nineteen magnetic-nozzle thrusters, with no bell nozzle. It has three variants (the rings increasing from the bow, the reverse order, and a flat cross-section of the living ring) and is listed in the picker under SPX. The design document is `docs/fleet/ship-01.md`.

[Open the Hanabusa showcase](https://johnmorrisdotca.github.io/uchusen-rockets/showcase.html) for a low-angle view of the ship under thrust in deep space. To get it, add `showcase` to the element with this ship's default variant. It starts in the Painted look with the camera fixed at the showcase angle. `showcase-paused` freezes the exhaust at the current frame. With reduced motion, the same scene is shown as a still.

```html
<uchusen-rocket rocket="fleet-ship-01" showcase></uchusen-rocket>
```

ISV Parasol (placeholder), SPX-??? (placeholder), is a 900 m explorer assembled in space. A 164 m dust shield shelters the crew and survey instruments. Three banks of radiators fold along its lattice spine. Choose `parasol-stowed` for the folded banks, `parasol-separated` to see the modules clear of their mounts, or `parasol-cutaway` for the crew decks. The design is in `docs/fleet/ship-parasol.md`.

<!-- kyotori-class -->
One of them is a class of four, the Kyotori class: ISV 鏡鳥 Kyotori, SPX-045, with ships A, B, C and D (not yet named). They share one design and differ as follows:

| | Ship A | Ship B | Ship C | Ship D |
|---|---|---|---|---|
| Role | survey and mapping | laboratory | astronomy | crew and medical |
| Hull | the long hull with the payload bay and the glass lift | the short hull with the crew space | the long hull with the payload bay and the glass lift | the short hull with the crew space |
| Its own compartments | two sensor booms with radar, lidar and camera heads | sample labs, a clean room and a cold store | a second telescope on its own mast | extra quarters and a sick bay |
| Instruments | radar, lidar, cameras and star trackers on 34 m booms | two laboratory modules and a refrigerated sample store | a seven-segment mirror with a sun shield | a medical pod with a treatment bay and isolation room |
| Crew | the standard crew | the standard crew and a laboratory staff | the standard crew and an observing staff | the standard crew and about a hundred more |
| Shared | drive of twelve coil rings, tank bouquet, latch frames, bows and docking arms | same | same | same |
| Name | to be chosen (A) | to be chosen (B) | to be chosen (C) | to be chosen (D) |
<!-- kyotori-class -->

Another is a class of two, the Romurusu class: ISV Miyamoto, SPX-452, and its sister ship ISV Ariake, SPX-186. They share one hull and differ as follows:

| | ISV Miyamoto, SPX-452 | ISV Ariake, SPX-186 |
|---|---|---|
| Role | flagship and command | survey and command |
| Accent | orange | dawn-gold band and pinstripes |
| Signature | a long gold solar array along the starboard side, 10 bays over 120 m of her 380 m | near-black hexagonal panelling on the engine end |
| Nose | more rounded, clad in solar cells | standard |
| Side box modules | the staggered pair (starboard aft, port fore) | all four (port and starboard, fore and aft): double the capacity |
| Default pod | relay (the relief pod on request) | survey |
| Refits | none extra | an extra sensor mast, a second solarium |
| Interior theme | its own: blue and white | warm wood and dawn-gold |
| Shared | hull, drive with shadow-shield collar, decks, length 380 m | same |
| Hangar bodies | two Starship bodies side by side in each box, on cradles | the same, in all four boxes |
| Service | a collar L for a Starship and a collar M for a Dragon, on the ventral side | the service ship: an open berth for a full stack, drawn in two placements, and a methane and oxygen depot |

## Find models by kind

`findRockets`, `findRocketVariants`, `findParts` and the demo's ship picker search by kind, such as “crew capsules” or “recovery ships”, in English, Japanese or French. See [the guide](variants-and-sources.md#find-models-by-kind) for the functions.

## Variants, with their sources

Sizes changed over time, so each variant lists its own, as typed data. A variant is included only if a source documents it. A size that no source gives is left blank, never estimated. Where sources disagree, the data keeps one value and also records the others.

```ts
import { SOURCES, variantOf } from "@johnmorrisdotca/uchusen-rockets";

const v3 = variantOf("starship", "v3")!;
v3.facts.height.value; // 124.4
v3.facts.parts.booster.value; // 72.3
SOURCES[v3.facts.parts.booster.source!].publisher; // the name of whoever published that figure
v3.facts.parts.booster.others!.some((other) => other.value === 81); // true
```

| Variant | Whole | Super Heavy | Ship | First flew |
| --- | --- | --- | --- | --- |
| `v1-flight1` Block 1 as it first flew: Ship 24, Booster 7, no ring | 121 m as stated; its parts add to 119.3 m, and it is drawn to them | 69 m | 50.3 m | 2023-04-20, Starship's first flight |
| `v1` Block 1 with the vented ring | 121.3 m | 71 m | 50.3 m | 2023-11-18, the first with the ring |
| `v2` Block 2 | 123.1 m | 71 m | 52.1 m | 2025-01-16 |
| `v3` Block 3 | 124.4 m | 72.3 m | 52.1 m | 2026-05-22 |
| `v4` Block 4, **announced, not built** | 142 m, an estimate | 81 m, announced | 61 m, announced | Not flown |
| `2019` 2019 design (an artist's model, ship only) | 50 m | | 50 m | Never flew |

All are 9 m across, except the 2019 design, for which none of the sources consulted gives a width. [docs/variants.md](../../docs/variants.md) lists the sources and where they disagree.

## Build a rocket from parts

Every part has the same kind of record: its real size, its origin and the joints it connects at. `check` tells you whether parts fit, without three.js. A combination that fits is built and labelled for what it is, never as a vehicle that flew.

```ts
import { check } from "@johnmorrisdotca/uchusen-rockets";

check({ rocket: "starship", variant: "v3" }).label; // "Block 3 (V3)"

const mix = check({ rocket: "starship", variant: "v3", parts: { ship: "starship-v2-ship" } });
mix.ok; // true
mix.custom; // true

const wrong = check({ rocket: "starship", variant: "v3", parts: { booster: "starship-v3-ship" } });
wrong.ok; // false
wrong.issues[0].message; // "Ship, Block 3 (V3) is a ship; this slot takes a booster."
```

```ts
import { build } from "@johnmorrisdotca/uchusen-rockets/build";

const rocket = build({ rocket: "starship", variant: "v3" });
rocket.report.credits[0].creator; // "Clarence365"
rocket.glb().bytes.length > 1000; // true
rocket.svg({ look: "thick", view: "below", show: "booster" }).startsWith("<svg"); // true
```

[docs/parts.md](../../docs/parts.md) lists every part and its source.

## Entry points

| Entry | Contents | Needs |
| --- | --- | --- |
| `@johnmorrisdotca/uchusen-rockets` | The rockets and variants (`ROCKETS`, `variantOf`, `SOURCES`, `MAKERS`), the parts (`PART_ENTRIES`), the fit check (`check`), the builder's rows (`builderState`), flights (`flightOf`, `FLIGHTS`) and which engines burn (`pickBells`), camera framing, the looks, the credits (`MODEL_CREDITS`), and `embedCode` | Nothing |
| `.../build` | `build(description)`, `buildPart(id)`, `lineupSvg`: one mesh and one drawing, in Node or a browser | Nothing |
| `.../element` | `<uchusen-rocket>`, `<uchusen-lineup>` and `<uchusen-flight>`: They load `three` only for a 3D view, and a painted model only for the painted look | `three` for 3D |
| `.../react` | A thin `<UchusenRocket>` wrapper | `react` |
| `.../assets/*` | Ready files: `starship-v3.glb`, `starship-v3.svg`, `starship-v3-booster.thick.svg`, `parts/raptor-vacuum.glb`, `models/starship-v3-ship.glb` | Nothing |
| `.../journey` | Journey mode, including destinations, launch windows and trip models. See the [Journey guide](journey.md). | Nothing |
| `.../physics` | Flight physics: orbits from a position and a speed (`elementsOf`, `stateOf`), gravity from the bodies of a scene (`gravityAt`), propagation (`propagate`, `path`), the rocket equation (`deltaV`, `burnSeconds`, `massFlow`), finite and impulsive burns (`flyBurn`, `flyPlan`, `impulse`), transfers (`biElliptic`, `planeChange`, `nodes`, `crossings`), attitude with thrusters and the autopilot's modes (`stepCraft`, `fireFor`, `killRotation`, `holdDirection`), and the air of the Earth, Mars and Venus with drag (`atmosphereAt`, `standardAtmosphere`, `dragAcceleration`). Ported in part from Orbiter (MIT), measured against JPL Horizons | Nothing |
| `.../flightpath` | The paths of Starship's 16 test flights and of a Falcon 9 landing on a drone ship: position, height, speed, attitude and burning engines at any second, and what each figure is based on (`FLIGHT_PATHS`, `loadFlightPath`, `craftAt`, `emptyState`). Each flight loads on its own. See the [flight paths guide](flight-paths.md) | Nothing |
| `.../replay` | The `<uchusen-replay>` element: a real flight in 3D, from the launch to the landing, with a time bar, cameras and read-outs. Needs `three` for the 3D picture, and shows a flat map without WebGL. See [Watch a real flight](watch-a-real-flight.md) | `three` for 3D |
| `.../land` | The `<uchusen-land>` element: the last part of a real landing, flown by hand with keys, a mouse or thumbs, with a score out of 100. Needs `three` for the 3D picture, and is flown on two flat pictures without WebGL. See [Land a rocket by hand](land-by-hand.md) | `three` for 3D |
| `.../launch` | The `<uchusen-launch>` element: a Falcon 9 flown by hand from its pad to orbit with keys, a mouse or thumbs, with a score out of 100. Needs `three` for the 3D picture, and is flown on a picture of its way round the Earth without WebGL. See [Launch a rocket by hand](launch-by-hand.md) | `three` for 3D |
| `.../mission` | The `<uchusen-mission>` element: a whole Falcon 9 mission flown by hand, from the pad to the drone ship and to orbit. The reader flies one stage and the computer the other, with one score out of 100. Needs `three` for the 3D picture. See [Fly a mission by hand](fly-a-mission.md) | `three` for 3D |
| `.../short` | The `<uchusen-short>` element: twelve short parts of real flights, flown by hand, each with one goal and three levels: passed, good and excellent. Needs `three` for the 3D picture. See [Fly short missions](short-missions.md) | `three` for 3D |
| `.../launches` | The launch log: 7,425 orbital launch attempts since 1957 (`launches`, `launchByTag`, `findLaunches`, `countLaunches`, `launchTotals`), each linked to this package's rocket where it is one (`LAUNCH_VEHICLE_LINKS`), in one data file of about 1.1 MB that only this entry loads. You must credit GCAT: see [NOTICE.md](../../NOTICE.md) | Nothing |
| `.../sites` | 55 spaceports and launch sites (`sites`, `siteById`, `findSites`), plus 70 agency centres and tracking stations (`centres`, `centreById`). Both lists have English and Japanese names, coordinates and sources. If you show GCAT's data, credit it: see [NOTICE.md](../../NOTICE.md) | Nothing |
| `.../launches/source` | `LAUNCH_LOG_SOURCE`, the launch log credit and source metadata | Nothing |
| `.../sites/source` | `SITES_SOURCE`, the launch-site credit and source metadata | Nothing |
| `.../sheets` | Printable sheets for children, as SVG strings in millimetres: a rocket to colour, a rocket to cut out and stand up, and a to-scale line-up beside a person and a building, on A4, US Letter, A3 or Tabloid, in English, Japanese and French (`kidsSvg`, `kidsRoom`, `kidsFacts`). See the [printable sheets guide](printable-sheets.md) | Nothing |
