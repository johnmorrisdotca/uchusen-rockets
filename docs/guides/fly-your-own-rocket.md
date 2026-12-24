---
title: Fly a rocket of your own
section: how-to
order: 7
description: Put a rocket built from parts on the pad, read what decides its flight before the start, fly it by hand, and learn why a badly built one fails.
---

The [builder](build-from-parts.md) makes a rocket from parts. `<uchusen-launch>` can fly it, with the same controls and the same score as [the Falcon 9](launch-by-hand.md).

```html
<uchusen-launch build='{"rocket":"saturn-v","variant":"saturn-v"}' style="height: 480px"></uchusen-launch>

<script type="module">
  import "@johnmorrisdotca/uchusen-rockets/launch";
</script>
```

| Attribute | Value | Without it |
| --- | --- | --- |
| `build` | the description of a rocket as JSON, the same as on `<uchusen-rocket>` | the Falcon 9 with 60 satellites |
| `payload` | how many kilograms it carries | a load that the rocket can carry |

On the demo site, **Fly it** under the builder opens the launch page with the rocket that you built. The page's address holds the rocket and its payload, so you can send it to somebody. Everything runs in the browser.

## Before the flight

Three numbers decide most of it. The page shows them, and `plan` gives them to a script.

| What | `plan` | What it means |
| --- | --- | --- |
| Push on the pad | `lift` | How many times its own weight the engines push with. At 1 or less it stays where it is. |
| Speed it can add | `speeds`, `needs` | What each stage can add in empty space, and what an orbit takes in all: about 9.3 km/s, with what the pull of the Earth and the air cost. |
| On top | `carries` | The payload, with the spacecraft if it has one. |

```ts no-run
import type { UchusenLaunch } from "@johnmorrisdotca/uchusen-rockets/launch";

const launch = document.querySelector<UchusenLaunch>("uchusen-launch")!;
launch.addEventListener("uchusen-launch", () => {
  const { plan } = launch;
  if (plan) console.log(plan.lift, plan.speeds, plan.needs, plan.warnings);
});
```

`warnings` says why it may fail. The reader can try anyway.

## When it is badly built

| How it ends | Why | What to change |
| --- | --- | --- |
| It stays on the pad (`heavy`) | the engines push with less than it weighs | a lighter payload, a stronger first stage, or boosters |
| It breaks up in the air (`broke`) | its first motor cannot be turned down, and it is too fast low down | a first stage whose engines can run at less power |
| It runs dry or falls back (`dry`, `back`) | its stages together do not add enough speed, or the last one pushes too weakly | a lighter payload, or bigger stages |

The Pegasus shows the second. An aircraft carries the real one about 12 km up and lets it go there, over the thickest air. From the ground its solid motor drives it too fast through that air.

## Stages and boosters

A rocket can have more than two stages. Space drops the one that has burned out. The next one lights 4 seconds later.

Boosters beside the first stage burn with it and drop by themselves when they are empty. Three of the nine on the Delta II light in flight, as on the real one, and so does the core of the LVM3. A solid motor burns until it is empty: the lever does nothing to it.

## Which rockets fly

| | Rockets |
| --- | --- |
| With published figures alone | Falcon 1, 1e, 9 (Full Thrust and Block 5) and Heavy, Starship V1 and V2, Saturn V, Atlas V 401, Soyuz-FG |
| With a figure that is worked out | Falcon 9 with Dragon 2, Soyuz-2, Ariane 5, Delta II, Delta IV Heavy, Saturn IB, Proton-M, Long March 2F and 5, H-IIA, H-IIB, H3, LVM3, Vega-C, Antares 230, Pegasus XL |
| Not yet: a stage has no published figures here | Falcon 9 v1.0 and v1.1, Starship V3 and V4, Space Launch System, New Glenn, Vulcan, Electron, Neutron, Firefly Alpha, Titan II, N1, Vostok-K, Energia, PSLV, Long March 3B |
| Not yet: it does not come apart stage by stage here | Space Shuttle, Ariane 6, Jupiter-C, Atlas with Mercury |
| Not made for orbit | Mercury-Redstone, New Shepard |

Parts of the first two rows also fly in a mix that no real rocket had. A rocket that cannot be flown says why.

Every whole rocket in the first two rows reaches orbit with both assists and nine tenths of what it is said to carry, but for the Pegasus.

## The figures

Mass, propellant, thrust and burn are each stage's own, from its maker, NASA, JAXA or Wikipedia. Each has its page in the package's list of sources. Where nobody publishes one, it is worked out, and the page says "about" before the number that it changes. `plan.estimates` says how each was worked out.

| Figure | How it is worked out |
| --- | --- |
| Specific impulse of a solid motor that has none published | from a motor of the same kind, or from its thrust, burn and propellant |
| Empty mass of a stage that has none published | the same part of its propellant as a similar stage of the same maker or kind |
| Thrust at sea level of a hydrogen engine that has none published | the same part of its thrust in space as a similar engine |
| A fairing without a published mass | 11 kg for each square metre of its side, between the Falcon 9's 8 and the Atlas V's 13 |
| A ring between two stages | 18 kg for each square metre of its side, as the Atlas V's |

A solid motor pushes with its mean thrust from the start to the end.

This package chose the 4 seconds between two stages, how fast a dropped booster moves away, the direction of the flight (north-east), and the limits at which it breaks, which are the Falcon 9's for every rocket. Makers give what a rocket carries for a launch due east, so at its published most a rocket can fall a little short here.
