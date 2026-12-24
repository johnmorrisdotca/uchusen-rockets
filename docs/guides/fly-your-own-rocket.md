---
title: Fly a rocket of your own
section: how-to
order: 7
description: Put a rocket built from parts on the pad, see before launch whether it can reach orbit, fly it by hand, and learn why a badly built one fails.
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
| `payload` | how many kilograms it carries | a payload that the rocket can carry |

On the demo site, **Fly it** under the builder opens the launch page with the rocket that you built. The page's address holds the rocket and its payload, so you can share it. Everything runs in the browser.

## Before the flight

Three numbers largely decide how the flight goes. The page shows them, and `plan` gives them to a script.

| What | `plan` | What it means |
| --- | --- | --- |
| Thrust at liftoff | `lift` | The engines' thrust divided by the rocket's weight. At 1 or less it does not leave the pad. |
| Speed it can add | `speeds`, `needs` | The speed each stage can add in a vacuum, and the total an orbit needs: about 9.3 km/s, including what is lost to gravity and air resistance. |
| Total payload | `carries` | The payload's mass, including the spacecraft if there is one. |

```ts no-run
import type { UchusenLaunch } from "@johnmorrisdotca/uchusen-rockets/launch";

const launch = document.querySelector<UchusenLaunch>("uchusen-launch")!;
launch.addEventListener("uchusen-launch", () => {
  const { plan } = launch;
  if (plan) console.log(plan.lift, plan.speeds, plan.needs, plan.warnings);
});
```

`warnings` lists the reasons it may fail. The reader can still fly it.

## When a flight fails

| How it ends | Why | What to change |
| --- | --- | --- |
| It stays on the pad (`heavy`) | the engines' thrust is less than the rocket's weight | a lighter payload, a stronger first stage, or boosters |
| It breaks up in the air (`broke`) | its first stage cannot reduce its thrust, so it goes too fast in the thick lower air | a first stage whose engines can be throttled down |
| It runs dry or falls back (`dry`, `back`) | its stages together do not add enough speed, or the last one has too little thrust | a lighter payload, or bigger stages |

The Pegasus is an example of the second. The real one is dropped from an aircraft at about 12 km, above the thickest air. Launched from the ground, its solid motor makes it go too fast in that air.

## Stages and boosters

A rocket can have more than two stages. Press Space to drop a stage that has burned out. The next one ignites 4 seconds later.

Boosters beside the first stage burn with it and separate automatically when they are empty. Three of the nine on the Delta II ignite in flight, as on the real rocket, and so does the LVM3's core stage. A solid motor burns until it is empty: the lever has no effect on it.

## Which rockets fly

| | Rockets |
| --- | --- |
| With published figures alone | Falcon 1, 1e, 9 (Full Thrust and Block 5) and Heavy, Starship V1 and V2, Saturn V, Atlas V 401, Soyuz-FG |
| With at least one estimated figure | Falcon 9 with Dragon 2, Soyuz-2, Ariane 5, Delta II, Delta IV Heavy, Saturn IB, Proton-M, Long March 2F and 5, H-IIA, H-IIB, H3, LVM3, Vega-C, Antares 230, Pegasus XL |
| Not yet: a stage has no published figures here | Falcon 9 v1.0 and v1.1, Starship V3 and V4, Space Launch System, New Glenn, Vulcan, Electron, Neutron, Firefly Alpha, Titan II, N1, Vostok-K, Energia, PSLV, Long March 3B |
| Not yet: this package cannot separate its stages | Space Shuttle, Ariane 6, Jupiter-C, Atlas with Mercury |
| Not made for orbit | Mercury-Redstone, New Shepard |

Parts of the rockets in the first two rows can also be combined in ways that no real rocket was. If a rocket cannot be flown, the page says why.

Every complete rocket in the first two rows except the Pegasus reaches orbit with both assists on and 90% of its published payload.

## The figures

Each stage has its own mass, propellant, thrust and burn time, from its maker, NASA, JAXA or Wikipedia. The package's list of sources links to each one. A figure that nobody publishes is estimated, and the page puts "about" before every number that depends on it. `plan.estimates` says how each was estimated.

| Figure | How it is estimated |
| --- | --- |
| Specific impulse of a solid motor, if not published | from a motor of the same kind, or from its thrust, burn time and propellant |
| Empty mass of a stage, if not published | the same share of its propellant mass as in a similar stage of the same maker or kind |
| Thrust at sea level of a hydrogen engine, if not published | the same share of its vacuum thrust as in a similar engine |
| Mass of a fairing, if not published | 11 kg per square metre of its side, between the Falcon 9's 8 and the Atlas V's 13 |
| A ring between two stages | 18 kg per square metre of its side, as on the Atlas V |

A solid motor has its average thrust for the whole burn.

These are this package's own choices: the 4 seconds between two stages, how fast a dropped booster moves away, the direction of the flight (north-east), and the limits at which a rocket breaks up, which are the Falcon 9's for every rocket. Published payloads are for a launch due east, so with its full published payload a rocket can fall slightly short of orbit here.
