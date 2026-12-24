---
title: Lit engines and flights
section: how-to
order: 5
description: Light the engines at full thrust, play a flight phase by phase from a published timeline, and see which parts of the picture are sourced.
---

`engines="on"` lights every visible engine at full thrust. A flight plays a rocket through its phases, lighting only the engines that burn in each one.

![The Falcon 9 first stage with its engines lit.](../images/engines.jpg)

## Light the engines

```html
<uchusen-rocket rocket="falcon-9" variant="block-5" look="painted" engines="on"></uchusen-rocket>
```

A painted rocket gets a flame with shock diamonds and a glow on the hull; the line looks get a drawn flame and a ring. An engine lights only if a source mentions it and the drawing includes it, so a part without one, or a stage that has landed, has no flame. Engines stay off for readers who prefer reduced motion, whatever the page says.

```ts
import { enginesWanted } from "@johnmorrisdotca/uchusen-rockets";

console.log(enginesWanted("on", false), enginesWanted("on", true), enginesWanted("maybe", false));
```

## Which engines burn

The number of burning engines comes from a source. Which ones burn follows a rule: from the centre outwards, spaced evenly around a ring that is only partly lit.

```ts
import { build } from "@johnmorrisdotca/uchusen-rockets/build";
import { bellsOf, pickBells, ringsOf } from "@johnmorrisdotca/uchusen-rockets";

const booster = build({ rocket: "falcon-9", variant: "block-5" }).parts[0];
if (booster) {
  const bells = bellsOf(booster.pieces);
  console.log(bells.length, ringsOf(bells).map((ring) => ring.length), pickBells(bells, 3).length);
}
```

## Play a flight

`<uchusen-flight for="rocket">` is a control bar with a play button, a slider, Back and Next, a line with the current phase and what happens in it, and a chart of each part's engines seen from below with the burning ones filled.

```html
<uchusen-rocket id="rocket" rocket="falcon-9" variant="block-5" look="painted"></uchusen-rocket>
<uchusen-flight for="rocket"></uchusen-flight>
```

![The flight bar below a rocket at hot staging, with its chart of engines.](../images/flight.jpg)

A variant has a flight only if a source describes one: Starship's first, fifth, seventh and twelfth flight tests; Falcon 9 v1.0 with Dragon 1, and Dragon 1 on its own (COTS Demo Flight 1); Falcon 9 v1.1, Full Thrust and Block 5 (with and without Dragon 2); Falcon Heavy; and Grasshopper's highest hop. Other variants say that they have none, and custom builds never have one. A phase shows an altitude or a speed only if its source gives one, in the source's words.

The flight bar's labels (Play, Back, Next and so on) are in English. To translate them, set `words` on the element: `flight.words = { play: "Start", pause: "Stop" }`. Any label you leave out stays in English. Phase names, descriptions and flight notes come from the data and are not translated.

Grid fins, legs and flaps move during a flight where the sources say they do (Falcon 9's grid fins fold for the climb and open for the return, its legs open before touchdown, Super Heavy's fins move after the boostback, and the Ship's flaps on the way back). How far they turn is illustrative. The painted Starships and Falcon stages move theirs in the same way as this package's own shapes.

## A flight as data

```ts
import { burnsOf, clockWords, flightOf, phasePosition } from "@johnmorrisdotca/uchusen-rockets";

const flight = flightOf("starship", "v3");
if (flight) {
  console.log(flight.name, "-", flight.basis);
  const at = phasePosition(flight, "hot-staging");
  const phase = at === null ? undefined : flight.phases[Math.round(at)];
  if (phase) console.log(phase.name, clockWords(phase.at), burnsOf(phase));
}
console.log(flightOf("starship", "v4"));
```

`flightOf` returns `null` for a variant with no flight. `flight.basis` says where the timing comes from and whether it was the plan or what happened.

## From a script

`element.flight`, `element.play()`, `element.pause()`, `element.seek(position)` and `element.endFlight()` control the flight, and `element.flightState` gives the current position. `FlightClock` is the same clock without the element: it advances only when you call it, typically once per frame.

```ts
import { FlightClock, flightOf, lastPosition } from "@johnmorrisdotca/uchusen-rockets";

const flight = flightOf("falcon-9", "block-5");
if (flight) {
  const clock = new FlightClock(flight);
  clock.play();
  clock.advance(2.4);
  console.log(clock.position, lastPosition(flight), clock.ended);
}
```

## A flame's colour

A flame's colour depends on the engine's propellant, which is sourced: `PROPELLANTS` lists each engine whose propellant a consulted page names, and `propellantOf(rocket, engineText)` finds it from a variant's engine text. Kerosene flames (Merlin, Kestrel, F-1, Rutherford, RD-107 and RD-108) are orange, methane flames (Raptor, BE-4) bluish, hydrogen flames (J-2, RS-25, BE-3) pale blue and almost white, and solid motors (the boosters of the Space Shuttle and SLS) a brighter orange. The lunar module's descent engine, which burns Aerozine 50 and nitrogen tetroxide, has a faint pale flame. An engine that no consulted page names has a neutral grey-white flame, for example on the 2019 design's ship, whose data counts its engines without naming them. A colour is never guessed. The exact shades, like the flame length, are illustrative.

```ts
import { propellantOf } from "@johnmorrisdotca/uchusen-rockets";

const raptor = propellantOf("starship", "33 Raptor 3");
console.log(raptor?.propellant.value, raptor?.propellant.source, raptor?.flame);
console.log(propellantOf("starship", "3 sea-level and 3 vacuum"));
```

## Sourced and illustrative

| Sourced | Illustrative |
| --- | --- |
| When each phase comes and how many engines burn, each from a named page. | Where the parts stand, how fast the flight plays (2.4 seconds a phase), the ground falling away, smoke, and a flame's length and colour. |

Missing values stay blank: a phase with no known time says so, and a flame with no known engine count says how many are drawn and that no page gives the number.

## Performance

A flight has no timer of its own: it advances inside the view's frame loop. It pauses off screen and stops drawing when it ends. Flames flicker at most 30 times a second and stop moving after 15 seconds without input (`FLAME_SETTLE_MS`). After the first flame, turning engines on and off allocates nothing on the GPU.
