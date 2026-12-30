# Motion: the fleet's moving parts

The ships of the fleet move the parts that move. It is one shared module, `src/model/fleet/motion.ts`, and one clock in the viewer; nothing is rebuilt and no geometry is made. A moving part is tagged with a `Move` (a name, a pivot and an axis) where its ship builds it, and `MOTIONS` says what each name does over time.

## The Motion choice

| Attribute | Meaning |
|---|---|
| `motion="off"` (or left out) | Every part stands at rest. This is the element's default. |
| `motion="on"` | The parts move at their stated speed. |
| `motion="fast"` | The same, ten times faster, so a slow part can be watched. |

The demo shows a **Motion** choice (Still, Moving) and a **Speed** choice (Real, x10) for the ships that have motion, keeps them in the address as `?motion=on|fast|off` (on is the demo's default and is not written), and prints the real rate beside them. A reader who asked for reduced motion gets stills whatever the attribute says: every part at rest, and nothing is drawn for it.

The view draws the moving parts at most thirty times a second, only while it is on screen and the tab is shown, and stops when nothing moves. It uses the one context the view already has; `e2e/fleet-motion.demo.ts` holds it to that and `e2e/freeze.demo.ts` still passes.

The open chute arrays, blanket mast, roll-out blanket and square sail use **Solar tracking**. The first joint turns the array toward the light and the second tilts the array face up or down. On the ring and umbrella, each petal also turns about its own radial bearing as the disc moves. Each joint turns at up to 20 degrees per second in the demo. The view stops requesting frames for the array once it faces the light. The International Space Station uses separate rotary joints for the two pointing axes. [NASA, Operating an Outpost in the New Frontier](https://www.nasa.gov/wp-content/uploads/2018/04/iss-operating_an_outpost-tagged.pdf#page=202)

## What moves

| Ship | Part | What it does | Real ancestor and rate |
|---|---|---|---|
| Hanabusa (`fleet-ship-01`) | The three glazed rings and the two propellant booms (`spin`) | Turn together at 3.43 rpm, one turn every 17.5 s, real speed | The Stanford torus and von Braun's wheel; the rate is the one that gives the living ring 1.00 g at its 76 m radius. The booms and the ring hubs share that bearing. The keel does not turn |
| Hanabusa | The industrial wheel (`spin-wheel`) | Turns at 2.83 rpm (1.00 g at its 112 m rim) | The same |
| Hanabusa | The keel lift cars (`keel-lift-0` to `-3`, `keel-lift-node`) | Slide 15 m toward the tail and back, 24 s a cycle | A glazed lift along the keel, one car at each wheel and one at the docking node. Drawn faster than a real lift |
| Miyamoto and Ariake (`fleet-ship-03`, `fleet-ship-ariake`) | Hangar door leaves (`door-leaf-0` to `-4`) | Slide 16 m up their tracks and back, one after the next, 24 s a cycle | The doors of the Vehicle Assembly Building lift in stages; a hangar roller shutter rides its tracks. Drawn faster than a real door |
| Miyamoto and Ariake | The outer ship in each hangar (`craft-leave`) | Slides 24 m out through the bay door and comes back, 40 s a cycle | The booster on the inner cradle stays. Drawn faster than a real departure |
| Miyamoto and Ariake | The mission pod (`pod-swap`) | Rises 12 m off the dorsal collar and settles back, 36 s a cycle | The keyed collar's isolator stays; the pod is exchanged at a dock. Drawn faster |
| Miyamoto | The deployed gold solar array (`array-turn`) | Sweeps 100 degrees on its root beam to face the star, 90 s a cycle | The ISS solar array rotary joints (the Solar Alpha Rotary Joint turns once an orbit, about 92 minutes, and each array can also tilt on its Beta Gimbal Assembly). Drawn faster |
| Miyamoto and Ariake | The four dishes on the command tower (`dish-track`) | Tilt back and forth 70 degrees, 60 s a cycle | A Deep Space Network dish tracks a spacecraft across the sky at about the Earth's rate, a degree every four minutes. Drawn faster |
| Emiake (`fleet-emiake`) | The panels of the three folding arrays (`fan-port-*`, `fan-centre-*`, `fan-starboard-*`) | Swing out to 160 m and back, 40 s a cycle | At rest the panels lie along the hull. Open, each is a filled panel. Drawn faster than a real deployment |
| Emiake | The four hinged panels (`leaf-1` to `leaf-4`) | Lean 35 degrees along the hull, one after the next, and back, 40 s a cycle | They stay face-on from the side. Drawn faster than a real fold |

| Kyotori (`fleet-kyotori`) | The four solar wings (`wing-turn`), in all three wing states | Sweep 90 degrees on their masts to face the star, 90 s a cycle | The ISS arrays on their rotary joints |
| Kyotori | The outer mast section (`mast-extend`), on the flared wings | Slides 22 m out of the inner lattice and back, 40 s a cycle | An ISS array mast telescoping from flared to full. The full wings stay the extended drawing. Drawn faster |
| Kyotori | The two payload-bay doors (`bay-door-0`, `bay-door-1`) | Swing shut from the drawn-open pose and back, 48 s a cycle | The Space Shuttle's payload bay doors, on vertical hinges along the sill. A full open or close took several minutes. Drawn faster |

| Kyotori | The four airlock hatches (`airlock-hatch-0` to `-3`) | Swing open on the top hinge and shut, 16 s a cycle | A station hatch opens outward. Drawn faster than a real hatch |
| Parasol (`fleet-parasol`) | Three banks of four leaves (`parasol-fold-0` to `-3`) | The roots turn 90 degrees and the three outer hinges turn alternately by 180 degrees. The leaves fold flat and open in 48 s. | A folding array with offset pins. The time is a design choice. |

Not yet: Ayanagi's sails (no such ship is in the model). The axial lift stays on the keel; its cars still ride the tube.

## Limits, honestly

A `Move` turns a group about its axis, and a slide moves that group along the same axis. The hangar leaves use the slide: 16 m from the sill to the lintel. The keel lift cars ride 15 m along the tube. The array turns but does not unfold, because the stowed and the deployed arrays are still two parts. An array that unfolds is still to come. The speeds other than Hanabusa's are chosen to be watched, and the table says so in each note.

## Adding one

Tag the pieces where the ship builds them: `moving(pieces, { name, pivot, axis })`, before `place` or `local` moves them (a `Move` follows its pieces). Add a row to `MOTIONS` with the ship's registry id and the same name. `test/fleet-motion.test.ts` fails when a row names a group no part carries.
