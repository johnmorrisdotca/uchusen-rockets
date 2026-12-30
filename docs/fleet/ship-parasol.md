# ISV Parasol, SPX-???

The name and registry are placeholders. Parasol is a fictional IXV explorer, built in orbit for a crew of 48. It travels bow first through dust and sends two probes ahead to survey a target. The shield covers the crew and instruments while the long spine carries the fuel and spreads the heat. All figures are design choices.

## From the stern to the bow

The axis runs from 0 m at the last nozzle ring to 900 m at the centre of the shield. The parts in `src/model/fleet/ship-parasol/variants.ts` stand in their own places on that axis.

| Station (m) | Hardware |
| --- | --- |
| 0–90 | One magnetic nozzle, eight reactor coils and a 32 m radiation shield between the reactor and the spine. |
| 90–690 | Ten 60 m bays. Three rails and crossed braces surround twenty insulated propellant tanks. Copper lines carry propellant and blue lines carry coolant. |
| 125 and 630 | A port and starboard pod at each station. Side jets turn the ship and the aft jets trim its course. |
| 200–560 | Three independent radiator banks. Each root sits 22 m off the axis. |
| 690–810 | Two habitat drums and a bridge. The 4 m collars between them carry the service shaft. |
| 810–850 | Two survey booms with dishes, horns and phased arrays. Two probes sit on cradles at either side. |
| 850–900 | A 164 m dust shield on eighteen sets of braces. |

The outer edge of the shield is 30 m ahead of its collar. Its tiled face curves forward to the centre. Five rings of replaceable tiles stand clear of the blanket and a 3 m backplate. Staggered seams keep the gaps short. Dark pits and streaks mark past strikes. The outer rim ties the layers together.

The crew drums have windows at three levels. The cutaway opens the side facing +Z. It shows the central shaft, deck plates and a sample of the furniture. The bridge has the larger windows.

## Radiators

The three banks are 120 degrees apart. Each has four 18 m leaves, with twelve panels down the length of each leaf. A copper feed and a blue return run along the edges. Short cross pipes join the cooling runs. The yellow catches hold the edges together for travel.

The first hinge swings 90 degrees. The next three turn through −180, +180 and −180 degrees relative to the leaf before them. The pins alternate 0.8 m to either side of the panel centres. This leaves 1.6 m between folded faces measured from centre to centre. With the banks out, the circle around the three tips is 188 m across. Through the axis, the span from a tip to the opposite edge of the shield is 176 m. With the banks folded, the 164 m shield is the widest part.

The sequence takes 48 seconds. The leaves start open, fold, wait and open again. See [motion](motion.md) for the other ships.

## Flight figures

Dry mass is 32,000 t. Cargo adds 2,000 t and twenty tanks hold 74,000 t of propellant, including a 4,000 t reserve. The ship leaves with 108,000 t. The nozzle produces 12.0 MN at an exhaust speed of 0.4 c. The dust shield limits the speed to 0.17 c. [Fleet figures](figures.md) gives the trips and the calculation.

The design starts in space. The build player lays down the drive, spine, crew drums, survey section and shield in that order. The tanks, pods and fins fit onto the spine. The probes fit onto the survey section. The build takes 150 story days.

## Views

- `fleet-parasol` opens on `parasol`, with all three banks extended. Turn motion on to watch the hinges.
- `parasol-stowed` holds the folded shape. `parasol-cutaway` opens the drums.
- Apart lays the fifteen modules out in a row. `parasol-separated` moves each clear of its mount. The separation control sends the starboard probe out sideways.
- The inspection panel has close views of the shield, radiator joint, survey boom and drive. `fleet-insets-parasol` holds the five numbered hinge pieces and the two thruster cards.
- Off puts out the lamps. Running only shows the windows, position lights, strobes and beacons. All adds the work lights. The engine switch controls the coils.

## Picture review

Before merging, a person checks the pictures of the whole ship, both ends, the folded banks and the separate modules. Compare the silhouette with Hanabusa at the same scale. Look closely at the tile seams, the gaps between leaves, the pod mounts and the lighted windows. Check the moving banks halfway through a fold as well as at both ends.
