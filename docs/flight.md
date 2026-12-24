# Lit engines and flights

`engines="on"` lights every visible engine at full thrust: a flame with shock diamonds and a glow on the hull in the painted look, and a drawn flame and ring in the line looks. An engine lights only if a source mentions it and the drawing includes it, so a part without one, or a stage that has landed, has no flame. A `phase` or a playing flight lights only the engines that burn at that point.

```html
<uchusen-rocket id="rocket" rocket="falcon-9" variant="block-5" look="painted"></uchusen-rocket>
<uchusen-flight for="rocket"></uchusen-flight>

<script type="module">
  import "@johnmorrisdotca/uchusen-rockets/element";
</script>
```

`<uchusen-flight>` is a control bar with a play button, a slider, Back and Next. It shows the current phase and what happens in it, a chart of each part's engines seen from below with the burning ones filled, and the sources. If a variant has no flight, it says so. Its own labels (Play, Back, Next and so on) are in English. To translate them, set `flight.words = { play: "…" }`. The keys are `play`, `pause`, `again`, `back`, `next`, `leave`, `range`, `none`, `sourced`, `reduced` and `from`; any you leave out stay in English. Phase names, descriptions and flight notes come from the data and are not translated.

## Sourced and illustrative

| | |
| --- | --- |
| **Sourced** | The time of each step and how many engines burn, each from a named page, in `src/data/flights.ts`. Missing values stay blank: a step with no known time says so, and a flame with no known engine count says how many are drawn and that no page gives the number. |
| **Illustrative** | All movement: where the parts are, the playback speed (2.4 seconds per phase, whatever the real duration), the ground falling away, smoke and water, and the flip. The length, shape and colour of a flame. A source gives how many engines burn; a rule decides which ones, starting from the centre and spacing them evenly around a ring that is only partly lit. |

`flight.basis` says where each flight's timing comes from, and whether it was the plan or what happened.

| Variant | Flight | Timing from |
| --- | --- | --- |
| Starship Block 1, as it first flew | Flight test 1, until the vehicle was destroyed; the stages did not separate | Wikipedia's flight timeline |
| Starship Block 1 with the vented ring | Flight test 5 | Wikipedia's flight timeline |
| Starship Block 2 | Flight test 7, as planned | Wikipedia's flight timeline |
| Starship Block 3 | Flight test 12, as published before the flight | Wikipedia's flight timeline, from SpaceX |
| Falcon 9 v1.1 | CASSIOPE, September 2013, the first v1.1 | Spaceflight Now's live coverage |
| Falcon 9 Full Thrust | ABS-2A and Eutelsat 117 West B, June 2016, as planned; the first stage is not followed | Spaceflight Now, with the version from Wikipedia's ABS-2A article|
| Falcon 9 Block 5 | Starlink, November 2019, landing on a drone ship | Spaceflight Now |
| Falcon 9 Block 5 with Dragon 2 | CRS-16, with a booster return to land; this mission flew the first Dragon | Spaceflight Now |
| Falcon 9 v1.0 with Dragon 1 | COTS Demo Flight 1, December 2010, as planned; the first stage is not followed and the trunk stays with the second stage | SpaceX's press kit and Spaceflight Now's launch timeline |
| Dragon 1 | The same flight from Dragon's separation to its water landing: the deorbit burn, entry, both parachutes and the landing, as planned | SpaceX's COTS Demo Flight 1 press kit |
| Falcon Heavy | The test flight | Wikipedia's timeline |
| Grasshopper | Its highest hop, 744 m in 79 s | Wikipedia's table of its eight hops |

The other variants have no flight, and a custom build never has one. They include Falcon 9 v1.0 with a fairing (it never flew with one; the vehicle that flew is `v1.0-dragon`), Starship Block 4 (not yet flown) and the 2019 design. The flight view has no tower, catch arms or drone ship yet: the parts come down on a plain pad.

## Altitude and speed

A phase has an altitude or a speed only where its source gives one, in the source's own words and units. These are: Starship flight test 1's 39 km and 29 km; flight test 5's 69 km and 212 km; flight test 7's 146 km; flight test 12's 195 km and its booster's 1,450 km/h at the water; CASSIOPE's "more than 20 miles" at two minutes and "310 kilometers" at seven minutes twenty; "Mach 1" on the Full Thrust flight; Grasshopper's 744 m; the planned orbit of CRS-16; and COTS Demo Flight 1's "186-mile-high orbit", drogue parachutes at "45,000 feet" and main parachutes at "about 10,000 feet". The flight bar shows them beside the time. Missing values stay blank, and none is calculated from another.

## Moving parts

A flight can turn the grid fins, legs and flaps. Each is a separate node in the `.glb` (`booster~grid-fins~0`, with its pivot and axis) and a piece of the drawing that `moved` turns. Falcon 9's grid fins stay folded on the way up and open for the return, and its legs open during the landing burn, before touchdown (Falcon 9 first-stage landing tests). Super Heavy's grid fins make small course changes after the boostback. The Ship is steered on the way back by four flaps, two aft and two forward (Starship). How far each turns, in degrees, and when within a phase, are illustrative. `PartPose.moves` holds the angles, `frameAt` interpolates between phases, and `svg({ moves })` draws them. The painted Starships (Blocks 1 to 4) and the painted Falcon 9 and Falcon Heavy stages with legs have the same parts, with each hinge stored in the model file, so a flight turns them too. A page can set them itself: see `pose` in [element.md](element.md).

```ts
import { burnsOf, clockWords, flightOf, phasePosition } from "@johnmorrisdotca/uchusen-rockets";

const flight = flightOf("starship", "v3");
flight.name; // "Starship flight test 12"
const staging = flight.phases[phasePosition(flight, "hot-staging")];
clockWords(staging.at); // "T+2:24"
burnsOf(staging).booster; // 5
burnsOf(staging).ship; // 6
flightOf("starship", "v4"); // null
```

## From a script

`element.flight` is the flight for what is showing, or `null`. `element.play()`, `pause()` and `seek(position)` control it: `seek(2.5)` is halfway between the third and fourth phases. `element.endFlight()` resets the rocket, and so does choosing another `show`. `element.flightState` gives the current position. The `uchusen-flight` event fires when it changes: immediately for a new phase, and otherwise at most 8 times a second. `element.engineCharts()` returns each part's engine chart as text. The `phase` attribute jumps to a phase by id. It also works on a drawing without WebGL, which shows that phase's flames and the separated parts.

## Performance

- A flight has no timer of its own: it advances inside the view's frame loop and adds no frame requests. It pauses when off screen or in a hidden tab. When it ends, drawing stops.
- Each part's flames take one instanced draw call, however many engines burn. After the first flame, turning engines on and off, or starting and leaving a flight, allocates nothing on the GPU.
- Flames flicker at most 30 times a second and stop moving after 15 seconds without input.
- With reduced motion, no flames show and nothing plays, but the slider and charts still work.

`e2e/freeze.demo.ts` tests all of this.
