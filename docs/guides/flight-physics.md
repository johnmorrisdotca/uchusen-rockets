---
title: Flight physics
section: how-to
order: 8
description: Orbits from a position and a velocity, gravity from several bodies, propagation, the rocket equation, burns, transfers, attitude control with thrusters and the atmosphere. Partly ported from Orbiter and checked against JPL Horizons.
---

The `physics` entry has the calculations for flying a craft: the orbit for a given position and velocity, the gravity of the surrounding bodies, the craft's position after a given time, the cost of a burn, transfers between orbits, rotation, and atmospheric effects. It is pure (no DOM, clock or dependencies), so it runs in Node, in a test or in your own page. It uses SI units throughout: metres, seconds, kilograms and newtons. A gravitational parameter is in m^3/s^2, so multiply the journey's `GM_KM3_S2` values by `1e9`.

Parts of it are ported from [Orbiter](https://github.com/orbitersim/orbiter), the open-source space flight simulator (MIT licence, Copyright (c) 2000-2026 Martin Schweiger). [Where it comes from](#where-it-comes-from) names each file.

## An orbit from a position and a velocity

`elementsOf` returns the shape of the orbit and the craft's position on it. `stateOf` returns where the craft is some time later, using Kepler's equation and no other forces. Both work for closed orbits and open (hyperbolic) paths.

```ts
import { elementsOf, stateOf } from "@johnmorrisdotca/uchusen-rockets/physics";

const GM_EARTH = 3.986004418e14;
const orbit = elementsOf(GM_EARTH, [6_563_000, 0, 0], [0, 10_240, 0]);
console.log("eccentricity", orbit.e.toFixed(3), "apogee", ((orbit.apoapsis - 6_378_137) / 1000).toFixed(0), "km");
console.log("once round in", (orbit.period / 3600).toFixed(2), "hours");

const halfway = stateOf(orbit, orbit.period / 2);
console.log("at apogee:", (halfway.position[0] / 1000).toFixed(0), "km,", halfway.velocity[1].toFixed(0), "m/s");
```

## Gravity from several bodies

`gravityAt(position, bodies)` sums the gravity of all the bodies you pass in, each treated as a point mass. Give a body `zonal` terms to include its flattening (J2, plus J3 and J4 if you have them, with their reference radius and the body's pole). The Earth's flattening rotates the plane of a low orbit by several degrees a day. Far from a planet you can leave it out.

```ts
import { gravityAt, type GravityBody } from "@johnmorrisdotca/uchusen-rockets/physics";

const earth: GravityBody = { gm: 3.986004418e14, position: [0, 0, 0], zonal: { radius: 6_378_137, pole: [0, 0, 1], j: [0.00108262545] } };
const g = gravityAt([6_778_137, 0, 0], [earth]);
console.log(Math.hypot(...g).toFixed(3), "m/s^2 at 400 km over the equator");
```

The bodies must be given in the craft's reference frame, at the craft's time. For the most accurate results, use a frame that is not itself accelerating: the solar system barycentre for interplanetary flight. A frame centred on the Sun or the Earth is fine for drawing, but ignores how the other bodies pull the centre. In a Sun-centred frame, the Tesla Roadster in the table below is about 900 km off after a month.

## Propagation

`propagate(start, seconds, options)` advances a craft in steps of at most `options.step` seconds, under the `acceleration(t, position, velocity)` function you provide: gravity, engine thrust divided by mass, or both. `path` returns evenly spaced points for drawing an orbit, and `step` takes a single step.

```ts
import { elementsOf, gravityAt, path, propagate, type GravityBody } from "@johnmorrisdotca/uchusen-rockets/physics";

const earth: GravityBody[] = [{ gm: 3.986004418e14, position: [0, 0, 0] }];
const start = { t: 0, position: [7_000_000, 0, 0] as const, velocity: [0, 8_200, 1_200] as const };
const turn = elementsOf(earth[0]!.gm, start.position, start.velocity).period;

const later = propagate(start, 10 * turn, { step: 20, method: "sy6", acceleration: (_t, p) => gravityAt(p, earth) });
console.log("after ten turns:", Math.hypot(later.position[0] - start.position[0], later.position[1] - start.position[1], later.position[2] - start.position[2]).toFixed(2), "m from the start");

const line = path(start, turn, 64, { step: 20, acceleration: (_t, p) => gravityAt(p, earth) });
console.log(line.length, "points to draw the orbit");
```

The methods are Orbiter's:

| Method | What it is | Use it for |
| --- | --- | --- |
| `sy4` (the default) | Yoshida's fourth-order symplectic method | Long coasts under gravity: the orbit's energy does not drift, however many orbits |
| `sy6`, `sy8` | Sixth and eighth order | Longer steps or less error, at the cost of more gravity evaluations per step |
| `sy2` | The leapfrog method | Quick estimates: second order |
| `rk4` | The classic fourth-order Runge-Kutta | Forces that depend on velocity, such as drag. Its energy drifts over many orbits |

Over 100 orbits of an elliptical orbit with 20-second steps, `sy4`, `sy6` and `sy8` conserve energy and angular momentum to within 1.5 parts in ten trillion (1.5e-13), while `rk4`'s energy drifts by 5 parts in a hundred million (5e-8).

## The rocket equation

An `Engine` is what Orbiter calls a thruster. It has a vacuum thrust and a vacuum exhaust velocity, which is the specific impulse times standard gravity (`exhaustSpeedOf`). The propellant flow is the thrust divided by the exhaust velocity. In an atmosphere, as in Orbiter, the propellant flow stays the same and the thrust falls linearly with pressure, fixed by a second exhaust velocity at a reference pressure (`thrustAt`).

```ts
import { burnSeconds, deltaV, exhaustSpeedOf, massAfter, massFlow, thrustAt, type Engine } from "@johnmorrisdotca/uchusen-rockets/physics";

const engine: Engine = { thrust: 91_189, exhaustSpeed: exhaustSpeedOf(314) };
console.log(massFlow(engine).toFixed(1), "kg/s");
console.log(deltaV(engine.exhaustSpeed, 30_000, 20_000).toFixed(0), "m/s from 10 t of propellant");
console.log((30_000 - massAfter(engine.exhaustSpeed, 30_000, 1_000)).toFixed(0), "kg for 1,000 m/s, a burn of", burnSeconds(engine, 30_000, 1_000).toFixed(0), "s");

const firstStage: Engine = { thrust: 1_000_000, exhaustSpeed: exhaustSpeedOf(330), reference: { exhaustSpeed: exhaustSpeedOf(300), pressure: 101_325 } };
console.log(thrustAt(firstStage, 101_325).toFixed(0), "N at sea level");
```

The same calculations on a server, as a plain script (`examples/node/orbit.mjs`, run against the package as npm packs it):

```js
import { GM_KM3_S2 } from "@johnmorrisdotca/uchusen-rockets/journey";
import { deltaV, elementsOf, exhaustSpeedOf, gravityAt, propagate } from "@johnmorrisdotca/uchusen-rockets/physics";

// A craft 400 km above the Earth on a circle, flown once round with the Earth's pull. Metres, seconds, kilograms.
const earth = [{ gm: GM_KM3_S2.earth * 1e9, position: [0, 0, 0] }];
const start = { t: 0, position: [6_778_137, 0, 0], velocity: [0, 7_668.6, 0] };
const orbit = elementsOf(earth[0].gm, start.position, start.velocity);
const end = propagate(start, orbit.period, { step: 10, method: "sy8", acceleration: (_t, p) => gravityAt(p, earth) });
const missed = Math.hypot(end.position[0] - start.position[0], end.position[1] - start.position[1]);
console.log((orbit.period / 60).toFixed(1), "minutes round,", missed < 1 ? "back where it started" : `${missed.toFixed(0)} m off`);

// The rocket equation: an engine of specific impulse 314 s, burning a third of a 30 t craft.
console.log(deltaV(exhaustSpeedOf(314), 30_000, 20_000).toFixed(0), "m/s");
```

It prints `92.6 minutes round, back where it started` and `1249 m/s`.

## Burns

A burn is either instantaneous (`impulse`, how a plan treats a short burn) or simulated over time (`flyBurn`). In a simulated burn, the engine fires for a set time or until it reaches a change in velocity, while gravity acts and the mass falls with the propellant flow. The thrust points `prograde` (along the velocity), `retrograde`, `normal` (along the orbit's angular momentum), `antinormal`, `radial-out`, `radial-in` or along a fixed vector. The named directions are relative to the body the craft orbits (`centre`, stationary at the origin unless you specify it). `flyPlan` flies a list of burns with coasts between them. It starts each burn so that its midpoint falls on the planned time (`burnStart`), as Orbiter's plane-alignment display does. A burn stops early, marked `short`, if the propellant runs out (`dryMass`).

```ts
import { elementsOf, exhaustSpeedOf, flyBurn, gravityAt, impulse } from "@johnmorrisdotca/uchusen-rockets/physics";

const gm = 3.986004418e14;
const earth = [{ gm, position: [0, 0, 0] as const }];
const leo = { t: 0, position: [6_778_000, 0, 0] as const, velocity: [0, 7_669, 0] as const };

const kick = impulse(leo, 100, "prograde");
console.log("all at once:", ((elementsOf(gm, kick.position, kick.velocity).apoapsis - 6_378_137) / 1000).toFixed(0), "km apogee");

const engine = { thrust: 91_189, exhaustSpeed: exhaustSpeedOf(314) };
const flown = flyBurn(leo, 20_000, { engine, direction: "prograde", dv: 100 }, { step: 1, gravity: (_t, p) => gravityAt(p, earth) });
console.log("flown:", flown.seconds.toFixed(1), "s,", flown.propellant.toFixed(0), "kg,", ((elementsOf(gm, flown.state.position, flown.state.velocity).apoapsis - 6_378_137) / 1000).toFixed(0), "km apogee");
```

## Transfers

Closed-form formulas plan a transfer, and the burns fly it. `hohmann`, from the `journey` entry, returns the two burns and the duration of a Hohmann transfer in any consistent units, so metres and m^3/s^2 work too. The `physics` entry adds:

| Function | What it gives |
| --- | --- |
| `biElliptic` | The three-burn transfer through a distant point |
| `speedChangeFor` | The burn that changes the size of an orbit (the vis-viva equation, as Orbiter's transfer display rescales a burn) |
| `planeChange` | The change in velocity that rotates the orbit's plane, with or without a change in size (the law of cosines) |
| `nodes` | Where and when a craft's orbit crosses another plane, and the cost of changing plane there (Orbiter's plane-alignment display) |
| `relativeInclination` | The angle between two planes |
| `crossings` | Where two coplanar orbits meet (Orbiter's transfer display) |
| `timeToTrueAnomaly`, `stateAtTrueAnomaly` | When the craft reaches a point on its orbit and how it is moving there, for timing a burn |

```ts
import { biElliptic, elementsOf, nodes, planeChange, timeToTrueAnomaly } from "@johnmorrisdotca/uchusen-rockets/physics";

const gm = 3.986004418e14;
const tilted = elementsOf(gm, [6_778_000, 0, 0], [0, 6_739, 3_660]);
const equator = elementsOf(gm, [6_778_000, 0, 0], [0, 7_669, 0]);
const n = nodes(tilted, equator);
console.log(((n!.relativeInclination * 180) / Math.PI).toFixed(1), "degrees apart; the next node in", Math.min(n!.ascending.seconds, n!.descending.seconds).toFixed(0), "s, costing", n!.ascending.dv.toFixed(0), "m/s");
const [low, high] = [6_778_000, 42_164_000];
const atApogee = Math.sqrt(gm * (2 / high - 2 / (low + high)));
console.log(planeChange(atApogee, (28.5 * Math.PI) / 180, Math.sqrt(gm / high)).toFixed(0), "m/s to turn 28.5 degrees and circularise at once, at the far point of a transfer to", high / 1000, "km");
console.log((timeToTrueAnomaly(tilted, Math.PI) / 60).toFixed(1), "minutes to the far side");

const far = biElliptic(gm, 6_778_000, 20 * 6_778_000, 100 * 6_778_000);
console.log(far.total.toFixed(0), "m/s in", (far.seconds / 86_400).toFixed(1), "days by a far point");
```

A Hohmann transfer flown with two finite burns, each centred on its burn point, as a plain script (`examples/node/transfer.mjs`, run against the package as npm packs it):

```js
import { hohmann, GM_KM3_S2 } from "@johnmorrisdotca/uchusen-rockets/journey";
import { elementsOf, exhaustSpeedOf, flyPlan, gravityAt } from "@johnmorrisdotca/uchusen-rockets/physics";

// From a 400 km circle to the geostationary radius, with two burns of a 1 MN engine, each centred on its point. Metres and seconds.
const gm = GM_KM3_S2.earth * 1e9;
const earth = [{ gm, position: [0, 0, 0] }];
const [r1, r2] = [6_778_137, 42_164_000];
const plan = hohmann(gm, r1, r2);
const engine = { thrust: 1_000_000, exhaustSpeed: exhaustSpeedOf(314) };
const burns = [
  { at: 600, engine, direction: "prograde", dv: plan.dv1 },
  { at: 600 + plan.seconds, engine, direction: "prograde", dv: plan.dv2 },
];
const start = { t: 0, position: [r1, 0, 0], velocity: [0, Math.sqrt(gm / r1), 0] };
const flown = flyPlan(start, 20_000, burns, 600 + plan.seconds + 3_600, { step: 2, gravity: (_t, p) => gravityAt(p, earth) });
const orbit = elementsOf(gm, flown.state.position, flown.state.velocity);
console.log((plan.dv1 + plan.dv2).toFixed(0), "m/s,", (20_000 - flown.mass).toFixed(0), "kg of propellant");
console.log("ends", Math.round(Math.abs(orbit.a - r2) / 1000), "km from the circle, eccentricity", orbit.e.toFixed(4));
```

It prints `3854 m/s, 14279 kg of propellant` and `ends 4 km from the circle, eccentricity 0.0000`. A weaker engine burns longer, so more of each burn happens away from the ideal point. With this craft's 91 kN engine, the same plan ends 404 km short, with an eccentricity of 0.025. For a weak engine, split a long burn or correct it afterwards.

## Attitude and thrusters

A craft's attitude is a quaternion `[w, x, y, z]` that rotates the craft's frame into the scene's frame (`rotateVector`, `unrotateVector`, `quatFromAxisAngle`, `turnBy`). Its angular velocity is in its own frame. `angularAcceleration` is Euler's equation for a craft with principal moments of inertia along its axes. `stepSpin` and `spinFor` advance the rotation in time. `stepCraft` advances position and attitude together, so thrust along the nose follows the nose as it turns (Orbiter's `RK4_LinAng`). `gravityGradientTorque` is the slow torque that gravity applies to a long craft.

A `Thruster` applies a force at a point on the craft. `thrusterPush` returns the force, torque (`position x force`) and propellant use for any throttle levels. `torqueLimits` returns the maximum torque about each axis in each direction, with each thruster grouped under the axis it turns most, like Orbiter's attitude groups. `fireFor` returns the levels that produce a requested torque. The autopilot modes are Orbiter's. `killRotation` stops a tumble, applying a tenth of the torque that would stop it in one control step until the rate is below 1e-5 rad/s. `holdDirection` points the nose in a direction and holds it, rolling to a roof direction if you give one. It turns at no more than 5 degrees a second, slower within 20 degrees of the target, and uses at most 40 per cent of each axis's thrust. `directionOf` gives the orbit directions used by burns. The craft's nose is `[0, 1, 0]` by default, because this package's rockets stand along +y.

```ts
import { directionOf, fireFor, gravityAt, holdDirection, quatFromAxisAngle, rotateVector, stepCraft, torqueLimits, type Craft, type Thruster, type Vec3 } from "@johnmorrisdotca/uchusen-rockets/physics";

const inertia: Vec3 = [20_000, 6_000, 20_000];
const thrusters: Thruster[] = [];
for (const y of [4, -4]) for (const direction of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]] as Vec3[]) thrusters.push({ position: [0, y, 0], direction, thrust: 445, exhaustSpeed: 2_800 });
const limits = torqueLimits(thrusters);
const earth = [{ gm: 3.986004418e14, position: [0, 0, 0] as const }];

let craft: Craft = { t: 0, position: [6_778_000, 0, 0], velocity: [0, 7_669, 0], q: quatFromAxisAngle([0, 0, 1], -Math.PI / 2), omega: [0, 0, 0] };
for (let k = 0; k < 600; k++) {
  const prograde = directionOf("prograde", craft.position, craft.velocity);
  const fired = fireFor(thrusters, holdDirection(craft, inertia, limits, 0.1, prograde));
  craft = stepCraft(craft, 0.1, { inertia, acceleration: (_t, p) => gravityAt(p, earth), torque: () => fired.torque });
}
const nose = rotateVector(craft.q, [0, 1, 0]);
const prograde = directionOf("prograde", craft.position, craft.velocity);
console.log(((Math.acos(nose[0] * prograde[0] + nose[1] * prograde[1] + nose[2] * prograde[2]) * 180) / Math.PI).toFixed(2), "degrees from prograde after a minute");
```

Stopping a tumble, as a plain script (`examples/node/attitude.mjs`, run against the package as npm packs it):

```js
import { fireFor, killRotation, stepSpin, torqueLimits } from "@johnmorrisdotca/uchusen-rockets/physics";

// An 8 m craft standing along +y, with four 445 N thrusters at each end and two pairs for the roll, stops a tumble.
const inertia = [20_000, 6_000, 20_000];
const thrusters = [];
for (const y of [4, -4]) for (const direction of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) thrusters.push({ position: [0, y, 0], direction, thrust: 445, exhaustSpeed: 2_800 });
for (const s of [1, -1]) thrusters.push({ position: [1.5, 0, 0], direction: [0, 0, s], thrust: 445, exhaustSpeed: 2_800 }, { position: [-1.5, 0, 0], direction: [0, 0, -s], thrust: 445, exhaustSpeed: 2_800 });
const limits = torqueLimits(thrusters);

let spin = { t: 0, q: [1, 0, 0, 0], omega: [0.05, -0.03, 0.02] };
let propellant = 0;
while (Math.hypot(...spin.omega) >= 1e-5) {
  const fired = fireFor(thrusters, killRotation(spin, inertia, limits, 0.1));
  propellant += fired.massFlow * 0.1;
  spin = stepSpin(spin, 0.1, inertia, () => fired.torque);
}
console.log("stopped in", spin.t.toFixed(1), "s with", propellant.toFixed(2), "kg of propellant");
```

It prints `stopped in 8.3 s with 0.17 kg of propellant`.

## The atmosphere

`atmosphereAt(model, height)` returns the temperature, pressure, density and speed of sound at a height, from a layered model. `EARTH_ATMOSPHERE`, `MARS_ATMOSPHERE` and `VENUS_ATMOSPHERE` are Orbiter's 2006 models with the same numbers, each with no atmosphere above its limit (200 km, 100 km and 200 km). `standardAtmosphere(height)` is the 1976 U.S. Standard Atmosphere from 5 km below sea level to 86 km, computed from its defining constants. `airVelocity` is a craft's velocity relative to air that rotates with the planet, `dynamicPressure` and `machNumber` give the values Orbiter displays, and `dragAcceleration` gives the drag opposing that motion, from the drag coefficient times area (`Cd A`) and the mass. `thrustAt` takes the model's pressure for an engine in the atmosphere.

```ts
import { airVelocity, atmosphereAt, dragAcceleration, dynamicPressure, EARTH_ATMOSPHERE, machNumber } from "@johnmorrisdotca/uchusen-rockets/physics";

const height = 40_000;
const position = [6_378_137 + height, 0, 0] as const;
const air = atmosphereAt(EARTH_ATMOSPHERE, height);
const through = airVelocity(position, [0, 2_500, -1_000], [0, 0, 7.292115e-5]);
const speed = Math.hypot(...through);
console.log("Mach", machNumber(speed, air).toFixed(1), "at", height / 1000, "km;", (dynamicPressure(air.density, speed) / 1000).toFixed(1), "kPa");
console.log("drag", Math.hypot(...dragAcceleration(air.density, through, 1.2 * 10, 5_000)).toFixed(1), "m/s^2 on a 5 t capsule");
```

The atmosphere at a few heights, as a plain script (`examples/node/air.mjs`, run against the package as npm packs it):

```js
import { atmosphereAt, EARTH_ATMOSPHERE, MARS_ATMOSPHERE, standardAtmosphere } from "@johnmorrisdotca/uchusen-rockets/physics";

// The air at a few heights: Orbiter's 2006 Earth beside the 1976 U.S. Standard Atmosphere, and Mars. Kelvin, pascals, kg/m^3.
for (const height of [0, 11_000, 30_000]) {
  const orbiter = atmosphereAt(EARTH_ATMOSPHERE, height);
  const standard = standardAtmosphere(height);
  console.log(height / 1000, "km:", orbiter.pressure.toFixed(0), "Pa (Orbiter),", standard.pressure.toFixed(0), "Pa (1976 standard)");
}
console.log("Mars at the surface:", atmosphereAt(MARS_ATMOSPHERE, 0).pressure, "Pa,", atmosphereAt(MARS_ATMOSPHERE, 0).density, "kg/m^3");
```

It prints both pressures side by side (the same up to 20 km and 1 per cent apart at 30 km), and then Mars's 610 Pa.

## Accuracy

Each figure below is checked by a test. They were measured on 2026-11-11 against saved reference data; the tests never use the network.

| Case | Compared with | Result |
| --- | --- | --- |
| Six orbits, closed and open: elements, and the position at five times | Orbiter's own `Elements` class, compiled unchanged | The same to the millimetre, and to 0.19 m on a circle, where Orbiter's own answer misses its starting point by that much |
| The Moon flown 28 days, the Sun and the planets as point masses | JPL Horizons | 1.8 km off at the end |
| The same with the Earth's J2 | JPL Horizons | 0.76 km |
| The Tesla Roadster flown half a year round the Sun | JPL Horizons | 4,047 km off (20,969 km with the Sun alone). Horizons fits a push from sunlight on it that gravity leaves out |
| The ISS flown 100 minutes | JPL Horizons | 0.20 km with the Earth's J2, 48 km without |
| The period of the Earth-Moon barycentre's orbit | Horizons' sidereal year, 365.25636 days | 365.2574 days |
| A burn of 300 s flown step by step | The rocket equation | The same to 1e-10 m/s |
| A Hohmann transfer to the geostationary radius, all at once | `hohmann` of `journey/physics.ts` | The far circle to the millimetre, eccentricity below 1e-9 |
| The same flown with finite burns of a 20 t craft | `hohmann` | 1.3 km off with a 3 MN engine, 3.5 km with 1 MN, 39 km with 300 kN, 404 km with 91 kN |
| A Hohmann transfer from a 28.5-degree orbit, its second burn turning the plane | The law of cosines | The equator's circle, inclination and eccentricity below 1e-9 |
| A burn along the normal of Orbiter's estimate, speed times 5 degrees | The angle | 4.995 degrees |
| Positions, speeds and times at five points of each of the six orbits | Orbiter's `PosVel_TA`, `Spd_TA` and `MeanAnomaly_from_TrueAnomaly`, compiled | The same to the millimetre |
| Turning vectors by a quaternion, and Euler's equation | Orbiter's `mul`, `tmul` and `EulerInv_full`, compiled | The same to 1e-12 |
| A body tumbling for 600 s about its unstable middle axis, no torque | The conserved quantities | Energy to 5e-14; angular momentum to 2.5e-7 at 0.01 s steps (the attitude step is second order, as Orbiter's is) |
| A spinning body with two equal moments | The textbook wobble rate, (C - A) / A times the spin | The same to 1e-6 rad after 20 s |
| A steady torque, or two thrusters as a couple | Rate t / I and angle t^2 / 2I | The same to 1e-12 |
| Kill rotation of the 8 m craft from 0.05, 0.03 and 0.02 rad/s | Orbiter's 1e-5 rad/s | Stopped in 8.3 s, 0.17 kg of propellant |
| Holding prograde in low orbit from 90 degrees off | The direction of the speed | Under 0.5 degrees after 32 s, then 0.26 degrees behind: the orbit's turn rate over the rate law's gain |
| The Earth's, Mars's and Venus's air at 25 heights | Orbiter's own 2006 models, compiled | The same to 1e-12 |
| The 1976 standard from its defining constants, at 0 to 60 km | Its printed Table I | Within its five figures: 4e-5 in pressure and density, 0.0005 K |
| Orbiter's 2006 Earth | The 1976 standard | The same to 20 km; 3 per cent in pressure at 38 km, 17 per cent at 60 km |
| A 100 kg body dropped from 30 km, `Cd A` 0.5 m^2 | Its terminal speed at 2 km | 63.0 against 62.4 m/s, still slowing as the air thickens |

The remaining errors come from what each simulation leaves out (higher gravity terms, the atmosphere, solar radiation pressure), not from the integrator.

## Where it comes from

Ported from Orbiter, https://github.com/orbitersim/orbiter (MIT licence, Copyright (c) 2000-2026 Martin Schweiger; the licence is in `LICENSES/Orbiter-MIT.txt`), rewritten in TypeScript:

- `elementsOf`, `stateOf`, `eccentricAnomaly`: `Src/Orbiter/Element.cpp` (the `Elements` class).
- `gravityAt`: `Src/Orbiter/Psys.cpp` (`SingleGacc`, its J2 to J4 terms, and the sum over the bodies).
- `propagate`, `step`, `path`: `Src/Orbiter/BodyIntegrator.cpp` (the fourth-order Runge-Kutta and the symplectic methods).
- `massFlow`, `thrustAt`: `Src/Orbiter/Vessel.cpp` and `Vessel.h`; `deltaV`: the rocket equation as the DeltaGlider's fuel display has it (`Src/Vessel/DeltaGlider/FuelMfd.cpp`).
- `stateAtTrueAnomaly`, `timeToTrueAnomaly`: `Src/Orbiter/Element.cpp` (`PosVel_TA`, `MeanAnomaly_from_TrueAnomaly`).
- `directionOf`, `impulse`, `burnStart`: the attitude modes of `Src/Orbiter/Vessel.cpp`, the burn timing of `Src/Orbiter/MfdAlign.cpp` and the burn of `Src/Orbiter/MfdTransfer.cpp`; `flyBurn` and `flyPlan` are written here on the propagator.
- `speedChangeFor`, `crossings`: `Src/Orbiter/MfdTransfer.cpp`; `nodes`, `relativeInclination`: `Src/Orbiter/MfdAlign.cpp`. `biElliptic` and `planeChange` are written here.
- `angularAcceleration`, `gravityGradientTorque`: `Src/Orbiter/Rigidbody.cpp` (`EulerInv_full`, `GetTorque`); `stepCraft`, `stepSpin`, `spinFor`: `Src/Orbiter/BodyIntegrator.cpp` (`RK4_LinAng`); the quaternions: `Src/Orbiter/Vecmat.cpp`; `thrusterPush`, `torqueLimits`, `fireFor`, `killRotation`, `holdDirection`: `Src/Orbiter/Vessel.cpp` (the thrusters' torque, `MaxAngularMoment` and the navcomp's modes).
- `atmosphereAt`, `EARTH_ATMOSPHERE`, `MARS_ATMOSPHERE`, `VENUS_ATMOSPHERE`: `Src/Celbody/Atmosphere/EarthAtm2006`, `MarsAtm2006` and `VenusAtm2006`; `airVelocity`, `dynamicPressure`, `machNumber`, `dragAcceleration`: `Src/Orbiter/Vesselbase.cpp`, `Planet.h` and `Vessel.cpp`. `standardAtmosphere` is written here from U.S. Standard Atmosphere, 1976 (NOAA, NASA and the U.S. Air Force, a U.S. Government work), its tables 2, 3 and 4.

Each source file lists its changes. The test reference data comes from JPL Horizons (NASA/JPL, public domain), saved by `scripts/fetch-orbit-reference.ts`, and from Orbiter's own code, by `scripts/orbiter-reference.ts`. [NOTICE.md](../../NOTICE.md) has the credits.
