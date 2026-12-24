# Build from parts

Every part from every source has the same record: its real size, an origin and named joints, all in metres at real scale. A part's origin is the middle of its base on its axis, Y is up and the windward side faces +Z. There is one material naming scheme, so a part from anywhere looks as if it belongs.

```ts
import { check, partEntry } from "@johnmorrisdotca/uchusen-rockets";

const ship = partEntry("starship-v3-ship").record;
ship.height; // 52.1
ship.joints.bottom.diameter; // 9

const real = check({ rocket: "starship", variant: "v3" });
real.ok; // true
real.custom; // false
real.label; // "Block 3 (V3)"
real.credits[0].creator; // "Clarence365"
```

A description names a rocket and a variant, and may put another part in a slot. The check reads only the records. A mix that fits is built, and is labelled as what it is: never a vehicle that flew.

```ts
import { check } from "@johnmorrisdotca/uchusen-rockets";

const mix = check({ rocket: "starship", variant: "v3", parts: { ship: "starship-v2-ship" } });
mix.ok; // true
mix.custom; // true
mix.label.startsWith("Custom build"); // true

const wrong = check({ rocket: "starship", variant: "v3", parts: { booster: "starship-v3-ship" } });
wrong.ok; // false
wrong.issues[0].code; // "wrong-kind"
```

`build` makes one mesh and one drawing from one description, and throws `FitError` when it does not fit. It needs no three.js.

```ts
import { build, buildPart } from "@johnmorrisdotca/uchusen-rockets/build";

const rocket = build({ rocket: "starship", variant: "v3" });
rocket.shows.join(); // "together,apart,booster,ship"
rocket.glb().bytes.length > 1000; // true
rocket.svg({ look: "thick", view: "below", show: "booster" }).startsWith("<svg"); // true
buildPart("raptor-vacuum").record.kind; // "engine"
```

## Which part comes from where

`record.painted` says which licensed model paints a part, and `record.drawnFrom` where its shape comes from.

| Part | Line and thick looks | Painted look |
| --- | --- | --- |
| Block 1 | This package's code | Clarence365's Ship 24 and Booster 7, the booster changed by this package: shorter chines and the vented ring later boosters flew |
| Block 2 | This package's code | Clarence365's Block 3 ship on the Block 1 booster, changed to Block 2 by this package after photographs: a payload slot, Ship 24's engines, no docking cones |
| Block 4 | This package's code | Clarence365's Block 3, lengthened by this package in its plain hull to the announced heights, with six vacuum engines |
| Block 1 as it first flew | This package's code | Clarence365's Ship 24 and Booster 7 |
| Block 3 | This package's code, its proportions measured from Clarence365's model | Clarence365's Block 3 |
| 2019 design | This package's code, its proportions measured from MartianDays' model | MartianDays' model |
| Falcon 9 v1.0, v1.1 and Full Thrust | This package's code | Stanley Creative's Block 5, changed to each version by this package: white interstages and legs, small grid fins or none, v1.0's engines three by three |
| Falcon 9 Block 5 | This package's code, its proportions taken from Stanley Creative's model | Stanley Creative's model. Its second stage has no nozzle, so this package's own shows with it, 3.3 m across at the exit (Wikipedia's Merlin infobox), when the stage is apart or alone and not when it is nested in the first stage |
| Dragon 2 | This package's code, its proportions taken from KUBAHA's model | KUBAHA's model |
| Cargo Dragon 2 | This package's code, on Dragon 2's sourced sizes, with no windows | KUBAHA's Dragon 2, changed to the cargo version by this package: windows and engine bays closed, two fins |
| Inside Crew Dragon | This package's code, cut open; the inside judged from one published picture | This package's code |
| Dragon 1 | This package's code, its proportions taken from ProgressTH's model | ProgressTH's model |
| Falcon Heavy | This package's code, its proportions taken from Antonio_Adams's model | Stanley Creative's Falcon 9, changed to Falcon Heavy by this package: nose cones, struts, a white interstage |
| Grasshopper | This package's code, its proportions taken from Echo_3's model | Echo_3's low-poly model |
| Falcon 1 and 1e | This package's code, from SpaceX's user's guide; the stages' share of the whole judged from photographs | This package's code. No model shows them |
| Saturn V, with the Apollo spacecraft | This package's code, from sourced sizes; the paint and the foot judged from photographs | This package's own detailed models, made by its code from the same sizes, with ribs, tunnels, fairings and engines judged from photographs: seven files, 54,000 triangles and 1.3 MB. No flag or lettering is drawn |
| Discovery | This package's own orbiter | The Smithsonian's scan, under CC0, with its marks painted out, 73,707 triangles and 2.6 MB |
| Space Shuttle | This package's code, from sourced sizes; the orbiter's outline and the gaps judged from photographs | NASA's models, with their marks painted out and the tank's nose cap made dark: orbiter 30,000 triangles and 842 KB, tank 6,326 and 153 KB, booster 4,136 and 123 KB |
| Space Launch System | This package's code, from sourced sizes; the upper stage's and the abort tower's lengths are what the whole leaves | This package's own detailed models, made by its code from the same sizes, with the foam, lines, bands and engines judged from photographs: six files, 47,000 triangles with both boosters and 0.9 MB. No name, flag or mark is drawn |
| Vulcan Centaur | This package's code, from sourced sizes; the adapter is what the whole leaves, and the engines, the boosters' place and the paint are judged from photographs | This package's own detailed models, made by its code from the same sizes, with the bare metal tanks, dark bands, doors and engines judged from photographs: five files, 34,000 triangles with both boosters and 0.6 MB. The red livery is left out. No name or mark is drawn |
| Ariane 5 | This package's code, from sourced sizes; the fairing is an estimate, what the least of the whole's range leaves, and the boosters' place and skirts, the engines' size and the paint are judged from photographs | This package's own detailed models, made by its code from the same sizes, with the boosters' skirts and joints, the lines and the engine judged from photographs: nine files, 31,000 triangles with one upper stage and fairing, and 0.6 MB. No name or mark is drawn |
| Ariane 6 | This package's code, from sourced sizes; the two liquid stages are what the whole leaves, and the boosters' place, the engine's size and the paint are judged from photographs | This package's own detailed models, made by its code from the same sizes, with the boosters' camera targets, the raceway, the frame at the foot and the engine judged from photographs: six files, 31,000 triangles with four boosters and 0.6 MB. No name or mark is drawn |
| N1 | This package's code, from sourced sizes; the lower three blocks narrow as one cone, the shroud and escape tower are one estimated part, what the whole leaves above Block V, and the engines' size and the paint are not sourced | This package's own detailed models, made by its code from the same sizes, with the open frames, line covers, grid fins and engines judged from photographs: six files, 68,000 triangles and 1.3 MB. No name or mark is drawn |
| Titan II GLV | This package's code, from sourced sizes, with the Gemini entry's plain shapes for the spacecraft; the engines' size and the paint judged from photographs | This package's own models of the two stages, 10,374 triangles, 10 draws and 84 KB; the spacecraft is NASA's Gemini, the same files the Gemini entry uses. No name or mark is drawn |
| Atlas V | This package's code, from sourced sizes; the family's height is not this form's, and the changes of diameter are drawn inside the sourced lengths | This package's own detailed models, made by its code from the same sizes, with the bronze core, the quilted Centaur, the ribbed fairing and the engine's two bells judged from photographs: three files, 21,000 triangles and 0.4 MB. No name or mark is drawn |
| Delta IV Heavy | This package's code, from sourced sizes; the fairing is what the whole leaves, and where the cores stand, the engine sizes and the paint are judged from photographs | This package's own detailed models, made by its code from the same sizes, with the foam and its joints, the vents over each engine and the capped noses judged from photographs: four files, 44,000 triangles and 0.6 MB. No name or mark is drawn |
| H3 | This package's code, from sourced sizes; the fairing is what the whole leaves, and the boosters' place, the engine sizes and the paint are judged from photographs | This package's own detailed models, made by its code from the same sizes, with the ribbed sections between the tanks, the lines and the engines judged from JAXA's pictures: five files, 37,000 triangles with two boosters and 0.7 MB. No name or mark is drawn |
| Long March 5 | This package's code, from sourced sizes; the fairing is what the whole leaves, and the boosters' place, the engine sizes and the paint are judged from photographs | This package's own detailed models, made by its code from the same sizes, with the ribbed sections, the brown foot, the boosters' red checks, bare bands and fins, and the engines judged from photographs: seven files, 52,000 triangles and 1.1 MB. No name or mark is drawn |
| Mercury-Redstone | This package's code for the booster and the tower, from the sourced whole and the spacecraft's two lengths, the fins measured from NASA's figure; the capsule is the existing Mercury part | This package's own models of the booster and the tower, 6,110 triangles, 6 draws and 49 KB. The capsule is NASA's model, the same file the Mercury entry uses. No name or mark is drawn |
| Saturn IB | This package's code, its lengths and widths from the stations of NASA's Skylab flight manual; the Apollo spacecraft and its adapter are the Saturn V entry's plain shapes, and the arrangement of the foot and the paint are judged from photographs | This package's own models of the two stages, 19,280 triangles and 0.15 MB; the adapter, the spacecraft and the escape tower are the Saturn V entry's own files. No name or mark is drawn |
| Atlas LV-3B with Mercury | This package's code for the Atlas, from the sourced whole and widths; the booster section's length, the cone, the pods and the engines' size judged from photographs; the capsule and the tower are the existing Mercury parts | This package's own models of the booster section and the Atlas, 11,036 triangles and 0.1 MB. The capsule is NASA's model and the tower this package's own, the same files the Mercury-Redstone uses. No name or mark is drawn |
| New Shepard | This package's code, from the sourced whole and width; where the capsule begins, the outline, the fins, the legs and the windows judged from photographs | This package's own models of the booster in flight, the booster landed and the capsule: three files, 11,176 triangles and 0.1 MB. No lettering, feather or emblem is drawn |
| Vostok-K | This package's code, from the sourced whole, core, boosters and widths, with the Soyuz entry's shapes for the core and the boosters; the open frame, Block E and the fairing judged from photographs | This package's own models: seven files, 17,260 triangles and 0.13 MB. No name or mark is drawn |
| Proton-M | This package's code, from sourced lengths and widths and the outline on the planner's guide's fairing drawing; the outer tanks' noses, the open frame and the engines' size judged from photographs | This package's own models: five files, 21,112 triangles and 0.17 MB. No name, flag or mark is drawn |
| Energia | This package's code, from the sourced whole, core, boosters and width over them; where the boosters stand, their tops and covers and the core's nose judged from photographs and drawings | This package's own models: one of the core and one for each side's boosters, three files, 0.1 MB; 21,430 triangles with all four boosters. No name or mark is drawn |
| H-IIA | This package's code, from the sourced whole, stages, boosters, fairing and widths; the boosters' place and struts, the engines' size and the bands judged from photographs and drawings | This package's own models: four files, 0.08 MB; 11,022 triangles with both boosters. No name, flag or mark is drawn |
| H-IIB | As the H-IIA | Its own first stage, second stage and fairing, and the H-IIA's booster in four places: 15,810 triangles, 0.08 MB of its own. No name, flag or mark is drawn |
| Delta II | This package's code, from the sourced whole, stages, motors and widths and the outline on the planner's guide's fairing drawing; the interstage is what the whole leaves, and the motors' place and the engines' size are judged from the guide's figures | This package's own models: six files, the nine motors sharing one, 0.09 MB; 19,240 triangles with all nine. No name, flag or mark is drawn |
| LVM3 | This package's code, from the sourced whole, stages, boosters and widths; how high the core hangs, how much of the upper stage shows and the fairing's length and outline judged from a drawing and photographs | This package's own models: five files, 13,912 triangles and 0.11 MB. No name, flag or mark is drawn |
| PSLV | This package's code, from the sourced whole, stages, strap-on motors, fairing and widths; the ring over the third stage is what the whole leaves, and the motors' place, the engines' size and the fairing's outline are judged from photographs | This package's own models: seven files, the six strap-on motors sharing one, 0.09 MB; 16,296 triangles with all six. No name, flag or mark is drawn |
| Vega-C | This package's code, from the sourced whole, motors, AVUM+ and widths; the rings between the stages, how much of each stage shows and the fairing's length and outline judged from ESA's drawing and a photograph of a model on show | This package's own models: seven files, 12,652 triangles and 0.11 MB. No name, flag or mark is drawn |
| Antares | This package's code, from the sourced whole, first stage, fairing and widths and the outline on the guide's fairing drawing; the cylinder under the fairing is what the whole leaves, and the second stage and the engines' size are judged from the guide's figures | This package's own models: four files, 8,568 triangles and 0.07 MB. No name, flag or mark is drawn |
| Firefly Alpha | This package's code, from the sourced whole, stages and widths; the fairing's outline and the engines' size judged from the guide's figure and photographs | This package's own models: three files, 7,062 triangles and 0.06 MB. No name, flag or mark is drawn |
| Pegasus | This package's code, from the stations, widths and three views in the maker's guide; the nozzles' size and the cover under the wing judged from photographs | This package's own models: five files, 6,172 triangles and 0.06 MB. The aircraft is not drawn. No name, flag or mark is drawn |
| Neutron, announced | This package's code, from the sourced whole, widths and second stage; the hull's outline, where the fairing begins, the wings, the strakes, the legs and the engines' size judged from the maker's picture of July 2023 | This package's own models: three files, 11,008 triangles and 0.08 MB. No name, flag or mark is drawn |
| Long March 3B | This package's code, from the sourced whole, stages, boosters and widths; how far the upper stages sit in those below, the fairing and the boosters' place and fins judged from a drawing and photographs | This package's own models: eight files, 18,310 triangles with all four boosters and 0.15 MB. No name, flag or mark is drawn |
| Long March 2F | This package's code, from the sourced whole, stages, boosters and widths; the fairing, the escape tower and the boosters' place judged from photographs | This package's own models: five files, the four boosters sharing one, 0.13 MB; 22,376 triangles with all four. No name, flag or mark is drawn |
| New Glenn | This package's code, from sourced sizes; the fairing is what the whole leaves, and the flared aft section, strakes and paint are judged from photographs | This package's own detailed models, made by its code from the same sizes, with the blankets, fins, line cover and engines judged from photographs: three files, 30,000 triangles and 0.6 MB. No name or mark is drawn |
| Electron | This package's code, from sourced sizes; the metre the sources leave over is drawn as an interstage | This package's own detailed models, made by its code from the same sizes, with the line covers, pale bands and nine engines judged from photographs: four files, 23,000 triangles and 0.4 MB. No name or mark is drawn |
| Soyuz-2 | This package's code, from sourced sizes; the waist, the boosters' lean, the open frame, the fairing and the paint judged from photographs | This package's own detailed models, made by its code from the same sizes, with the frame, tunnels, fins and thirty-two engine chambers judged from photographs: seven files, 44,000 triangles and 0.9 MB. The Soyuz-FG uses the same core, boosters and third stage, with two files of its own for its shroud and escape tower, 3,708 triangles. No name or mark is drawn |
| Drone ships and landing zones | This package's code; hull, equipment and legs judged from photographs | This package's code for the ship and the pad, with no name, mark or logo; Stanley Creative's Falcon 9 for the stage, its legs let down and soot painted on by this package |
| Launch tower | This package's code; the height and lightning rod from the FAA, the rest judged from photographs | MikeNotBrick's tower and mount, scaled to the sourced height by this package, with arms open or closed. Block 3 is painted by this package's code here to keep the scene light. No lettering or mark is drawn |
| Apollo lunar module | This package's plain shapes, from sourced sizes, where its parts stand measured from NASA's model | NASA's model, its flag and name removed: 59,949 triangles and 972 KB in two files |
| Apollo and Soyuz | This package's plain shapes, from sourced sizes, where their parts begin measured from NASA's model | NASA's model, flags and names painted out: 29,314 triangles and 497 KB in three files |
| Gemini | This package's plain shapes, from sourced sizes, where the adapter ends measured from NASA's model | NASA's model, flag and name painted out: 27,007 triangles and 548 KB in two files |
| Mercury, Friendship 7 | This package's plain shape, from sourced sizes | NASA's model, its colours judged from photographs: 40,000 triangles and 591 KB |
| Jupiter-C | This package's plain shapes, from sourced sizes, where each stage begins measured from NASA's model | NASA's model, its lettering removed, cut into its four stages by its own named objects: 8,471 triangles and 140 KB in four files |
| International Space Station | This package's plain shapes, from sourced sizes, where each part stands measured from NASA's model | NASA's model, its colours judged from photographs, cut into 27 parts by where each stands: 76,940 triangles and 1,378 KB in 27 files |
| Tiangong 天宮 | This package's plain shapes, from the sourced lengths and widths of each module and craft; where the ports and the wings stand judged from w29572227's model and photographs | w29572227's model, its flags and mark left out, each module at its own sourced size, split into ten files. Each solar blanket is a panel with a picture on each face |
| Hubble Space Telescope | This package's plain shapes, from sourced sizes, where each part begins and its arrays and antennas stand measured from Cybertron B-127's model | Cybertron B-127's model, its wordmark and logos painted out and its door turned shut, cut into nine parts: 21,688 triangles and 1,243 KB in nine files |
| Roadster, with Starman | This package's plain shapes, the car's length, wheels and seat measured from each model at its sourced scale; Starman this package's own | The 86 guy's model of the first generation: 38,517 triangles and 547 KB. Two models of the second generation, metarex.4d's (77,622 triangles and 1,272 KB) and Michael's with minchou19's wheels (39,191 triangles and 1,092 KB). Badges and lettering left out of all three; Starman is this package's own in every look |
| Voyager | This package's plain shape, from the sourced antenna, bus, height and magnetometer boom | NASA's model, in the black blankets of NASA's photographs, its record a plain gold disc, scaled so the antenna is 3.7 m: 13,956 triangles, 5 draws and 163 KB |
| Juno | This package's plain shape, from the sourced body, span and array width | NASA's model, scaled so the arrays span 20 m, in the silver-grey blankets and dark cells of NASA's photographs: 22,676 triangles, 7 draws and 221 KB |
| James Webb Space Telescope | This package's plain shape, from the sourced sunshield and the 6.5 m mirror | NASA's model, scaled so the sunshield's long side is 21.197 m: 18,599 triangles and 281 KB |
| Nancy Grace Roman Space Telescope | This package's plain shapes, measured from NASA's model at the sourced mirror | NASA's model, scaled so the primary mirror is 2.4 m, its solar array drawn as six panels of cells: 24,201 triangles, 1 draw and 131 KB |
| Parker Solar Probe | This package's plain shape, from the sourced height, body and heat shield | NASA's model, its pictures left out, scaled so the heat shield is 2.4 m, with the loose pieces under 7 cm left out: 3,366 triangles and 59 KB |
| Cassini | This package's plain shape, from the sourced height and antenna | NASA's model, its pictures left out, its foil the amber of NASA's photographs, scaled so the antenna is 4 m: 15,103 triangles, 5 draws and 142 KB |
| Galileo | This package's plain shape, from the sourced height and magnetometer boom | NASA's model, scaled so its longest side is the 11 m boom, in the black and gold blankets of NASA's photographs, its high-gain antenna only partly open as it stayed in flight: 12,417 triangles, 4 draws and 79 KB |
| Pioneer | This package's plain shape, from the sourced antenna and magnetometer boom | NASA's model, its pictures left out, its foils and metals as in NASA's photographs, the antenna already 2.74 m: 8,189 triangles, 6 draws and 80 KB |
| New Horizons | This package's plain shape, from the sourced body and antenna | NASA's model, its pictures left out, its foil and black generator as in NASA's photographs, scaled so the antenna is 2.1 m: 7,352 triangles, 4 draws and 58 KB |
| Europa Clipper | This package's plain shape, from the sourced span and antenna | NASA VTAD's model, its pictures left out, scaled so the arrays span about 30 m: 14,942 triangles and 223 KB |
| Viking Lander | This package's plain shape, from the sourced body, clearance, footpad triangle and height | NASA's model, scaled so the footpad triangle is 2.21 m: 13,999 triangles and 202 KB |
| Starlink, F9-1 and F9-2 | This package's own plates, from the filing's bus and array sizes; the 0.1 m thickness judged from photographs | This package's own models at the same sizes: F9-1 8,360 triangles, 5 draws and 66 KB, its bus from a museum's photograph; F9-2 6,312 triangles, 3 draws and 50 KB, plain, since no picture of it was found |
| Starlink V3, wings open and folded | This package's own plates: the filing's wings, an estimated bus | William Jacobs's model (MIT), its wings built here: 4,362 triangles, about 150 KB a form |
| LAGEOS-1 | This package's own sphere, 0.60 m across, from the International Laser Ranging Service. The drawing shows the sphere alone | This package's own model, `lageos-craft.glb`: the sphere's two halves and its 426 reflectors, 1.5 inches across, in the rows NASA TP-3400 gives for LAGEOS-2: 23,440 triangles, 3 draws and 182 KB |
| Explorer 1 | This package's own tube and cone, NASA's 203 cm by 15.9 cm; the cone's 0.3 m is judged from photographs. The whip antennas are not in the line drawing: their length is not given | This package's own model, `explorer-1-craft.glb`: eight stripes from JPL's Technical Release 34-12; the whips, nozzle and rings judged from photographs: 4,864 triangles and 33 KB |
| Vanguard 1 | This package's own 6.44-inch sphere and six deployed antennas from NASA TN D-495 | This package's own model, `vanguard-1-craft.glb`: the same sizes with the six solar cell clusters and the joining ring: 7,408 triangles, 3 draws and 39 KB |
| Skylab | This package's own three tubes at NASA SP-400's lengths and diameters: the workshop 14.66 m by 6.70 m, the airlock module 5.36 m and the docking adapter 5.27 m, both 3.04 m across. The airlock shroud's other diameters, the telescope mount and the solar wings are not drawn: no source read gives their places or sizes | NASA's model, scaled so the round body is 6.70 m, in the colours of NASA's photographs from orbit, its solar arrays drawn with cells: 15,982 triangles, 5 draws and 144 KB. `skylab-craft.glb` |
| Crawler | This package's own slab at the fact sheet's 131 by 114 feet and the 20-foot retracted height. The trucks are not in the line drawing | NASA's model, scaled so the length is 131 feet. `crawler-craft.glb` |
| Agena Target Vehicle | This package's own tube, 9.75 m long and 1.5 m across. The engine bell, the docking end and the boom are not in the line drawing | NASA's model, the flag painted out, scaled so the length is 9.75 m and the round body is 1.5 m. `agena-craft.glb` |
| Freedom 7 | This package's own capsule outline at the early-years table's 2.9 m by 1.9 m, not Friendship 7's 3.3 m by 1.8 m | NASA's model, scaled to those two sizes. Its one grey is made the dark colours photographs show. `freedom-7-capsule.glb` |
| Mir | This package's own two tubes at NASA SP-4225's lengths and diameters: the base block 13.13 m by 4.15 m and Kvant 5.8 m by 4.15 m on the aft port. Kvant 2, Kristall, Spektr, Priroda and the solar arrays are not in the line drawing: the book does not place them | NASA's model, scaled so the base block is 4.15 m across: the station of June and July 1995, before Priroda, its solar arrays drawn with cells: 11,578 triangles, 4 draws and 87 KB. `mir-craft.glb` |
| Tiangong-1 | This package's own two tubes and a cone: the experiment section 5.6 m by 3.35 m (the remainder of the catalogue's 10.4 m), a 1.6 m cone, and the service module 3.2 m by 2.8 m. The front cone and the solar panels are not in the line drawing: the cone's height is not given, and ESA gives the panels only as approximately 3 by 7 m with no place | This package's own model, `tiangong-1-craft.glb`: the same sizes with ESA's two panels; the front cone, the paint, the dish and the panels' place judged from a photograph of its scale model: 10,096 triangles, 4 draws and 72 KB |
| Sputnik 1 | This package's own sphere, 58 cm across in the original launch announcement. The antenna lengths and deployed angle are recorded. The mount locations and rod diameters are unsourced, so the line drawing shows the sphere alone | This package's own model, `sputnik-1-craft.glb`: the sphere, its joint and four rods, the mounts judged from photographs: 7,216 triangles, 3 draws and 35 KB |
| Orion | This package's own shapes: the crew module's cone, the ring under it, the service module, its bell and four wings of three panels, at NASA's and ESA's sizes. The cone, the ring and the body's width are judged from the photographs of Artemis I | This package's own model, `orion-craft.glb`: the same sizes with the windows, thrusters, engines and wiring: 11,856 triangles, 9 draws and 111 KB |
| Starliner | This package's own shapes at Boeing's height and width: the service module, its four pods and the crew module's cone, the join and the pods judged from NASA's photographs | This package's own model, `starliner-craft.glb`: the same sizes with the windows, the hatch, the thrusters, the abort engines and the nose cover, open: 14,008 triangles, 8 draws and 113 KB |
| Soyuz MS | This package's own shapes at NASA's length, widths and span: the engine section, the descent module, the orbital module, the probe and two wings of four panels. The heights are measured on NASA's side drawing | This package's own model, `soyuz-ms-craft.glb`: the same sizes with the antennas, windows, periscope, thrusters and blankets: 14,930 triangles, 7 draws and 105 KB |
| Progress MS | This package's own shapes at NASA's length, widths and span: the engine section, the tank section, the cargo module, the probe and two wings of four panels. The heights are judged from photographs | This package's own model, `progress-ms-craft.glb`: the same sizes with the antennas, hatches, thrusters and blankets: 14,200 triangles, 8 draws and 103 KB |
| HTV | This package's own shapes at JAXA's length and width, with JAXA's four modules and the four engines. The slope at the foot, the shoulder and the hatch's collar are judged from NASA's photographs | This package's own model, `htv-craft.glb`: the same sizes with the solar panels, the open cargo bay and its pallet, the thrusters and the foil: 11,914 triangles, 7 draws and 103 KB |
| HTV-X | This package's own shapes at JAXA's length, width and span: the cabin, the cone, the eight-sided service module, two wings of four panels that lean back 30 degrees and two heat shields. The heights are measured on JAXA's drawing and fitted to its length | This package's own model, `htv-x-craft.glb`: the same sizes with the hatch, the thrusters, the radiators and the foil: 8,108 triangles, 9 draws and 75 KB |
| ATV | This package's own shapes at ESA's length, width and span: the service module, the cargo carrier, the docking probe at NASA's length, the antenna and four wings of four panels. The heights are judged from photographs | This package's own model, `atv-craft.glb`: the same sizes with the engines, the thrusters, the sensors and the white cloth: 13,976 triangles, 7 draws and 109 KB |
| Cygnus | This package's own shapes at Northrop Grumman's height and NASA's width: the service module, the cargo module in its three bands, the hatch's ring and two ten-sided solar arrays. The join and the arrays are measured on photographs | This package's own model, `cygnus-craft.glb`: the same sizes with the ribs, the boxes, the thrusters and the arrays' cells: 8,720 triangles, 8 draws and 89 KB |
| Dream Chaser | This package's own shapes at NASA's two lengths and width: the spaceplane with its wings folded, on Shooting Star with its arrays stowed. The outline is measured on NASA's photographs | This package's own model, `dream-chaser-craft.glb`: the same sizes with the tiles, the hatch, the wings' hinges, the flaps and the thrusters: 9,666 triangles, 5 draws and 111 KB |
| Shenzhou | This package's own shapes at the state broadcaster's length and width: the propulsion module with its engines and two wings of four panels, the descent module, the orbital module and the docking ring. The heights and the descent module's outline are measured on the agency's photograph of the Tiangong station | This package's own model, `shenzhou-craft.glb`: the same sizes with the cloth, the thrusters, the windows, the antennas and the wings' cells: 14,200 triangles, 8 draws and 96 KB |
| Tianzhou | This package's own shapes at the maker's length and width: the propulsion module with its engines, its dish and two wings of three panels, the cargo module and the docking ring. The heights are measured on the agency's photograph of the Tiangong station | This package's own model, `tianzhou-craft.glb`: the same sizes with the cloth, the thrusters, the docking sensors and the wings' cells: 13,882 triangles, 7 draws and 108 KB |
| Starbase | This package's code: places, outlines and the map's heights from OpenStreetMap | This package's code. No lettering or logo |

Parts belong to one interface, so one rocket can use another's: Falcon 9 `block-5-dragon-2` is Block 5's own stages and Dragon 2's own capsule and trunk, joined at their joints, and its credits name both authors.

## A new rocket

Its variants go in `src/data/`, its parts in `src/model/registry.ts` with pieces of plain geometry, and a row in `ROCKETS`. Nothing else changes. A rocket drawn wholly by this package's code is a table: see `src/model/falcon1.ts`, with the small shapes of `src/model/kit.ts`.

## The demo's builder

`builderState(picks)` is what the demo's builder offers: rows from the bottom up, for parts of every rocket. Each row holds only what fits on the row below, so nothing it offers can fail. A row with one answer, like a Falcon Heavy's side boosters, is answered for the reader; a part placed beside the stack stands only by its own foot, and a row offers only what can still be finished. A change lower down keeps what still fits and picks what belongs with it for the rest. A real set of parts takes its real name, and anything else says it is a custom build. It reads only `ROCKETS` and `PART_ENTRIES`, so a new rocket is offered with no change.

```ts
import { builderState } from "@johnmorrisdotca/uchusen-rockets";

const { rows, report, description } = builderState(["falcon-9-block-5-first-stage"]);
rows[1].chosen; // "falcon-9-block-5-second-stage"
report.label; // "Falcon 9 Block 5"
description.rocket; // "falcon-9"
builderState(["falcon-heavy-falcon-heavy-centre"]).rows[1].auto; // true
```
