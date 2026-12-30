# ISV 加美鳴 Kaminari, SPX-207, ISV 笑明 Emiake, SPX-109, and ISV 羅馬龍 Romaryū, SPX-118

**加美鳴（かみなり） · Kaminari.** **笑明（えみあけ） · Emiake · smiling dawn.** **羅馬龍（ローマりゅう） · Romaryū · dragon of Rome.**

Maker and operator SPX. The Quiver is the public ISV 加美鳴 Kaminari, SPX-207 (`fleet-kaminari`). The keel is ISV 笑明 Emiake, SPX-109 (`fleet-emiake`; smiling dawn), with the folding arrays open on `fleet-emiake-deployed`. The carrier is ISV 羅馬龍 Romaryū, SPX-118 (`fleet-romaryu`; dragon of Rome). The first hull is kept at `docs/fleet/ship-02-original.md` and opened by address as `fleet-02-original`, not listed in the Rocket picker.

The 2026-11-04 redesign keeps about 1.8 km as a possible length and leaves the final size open. A wide hull needs a different shape from a scaled-up round tube. The options are (A) thinner cylinders, (B) a non-tubular hull and (C) a carrier spine with four Miyamoto-size craft. Every concept has the drive LESSONS 29 asks for: many realistic thrusters, no scaled-up bell. Franchise ships are mood only and nothing is copied; real spacecraft and engineering come first.

Code: `src/model/fleet/kaminari-concepts/` (`a.ts`, `b.ts`, `c.ts`, the shared `common.ts`, `drive.ts`, `berth.ts`, `sails.ts`, `folding.ts`, `scale.ts`, `specs.ts`), the registry rows in `src/model/kaminari-concepts.ts`, the data in `src/data/kaminari-concepts.ts`. Tests: `test/kaminari-concepts.test.ts`, `e2e/kaminari-scale.demo.ts`.

## The drive, shared by the three

A thruster is `mnThruster(s)` (`drive.ts`): a ceramic plasma chamber with a helicon antenna and five superconducting booster coils, a feed manifold with three flanged feed lines, four cryocooler fins, a ceramic throat liner, and below it a nozzle that is no bell: five separate field-coil rings growing in radius on six struts, which shape the exhaust. Real ancestors: the VASIMR VX-200, Princeton's direct fusion drive, the Daedalus coil-held chamber and NASA's X3 nested Hall thruster.

One rule works out the thrust of all three: a reactor cell gives 6 PW of heat, half of it reaches the exhaust, the exhaust leaves at 0.4 c, so thrust = 2 x jet power / exhaust speed. The numbers below are design targets from `specs.ts`, tested in `test/kaminari-concepts.test.ts`.

The figures every SPX ship has (jet power, delta-v, top speed and the trips to Mars and Proxima) are in each ship's specification and in [figures.md](figures.md). None of the three has the propellant to burn all the way to Proxima: they coast.

## A. Quiver: thinner cylinders

One 24 m square truss, 1.5 km long, carries everything, and everything on it is slim. Six rings of eight slim propellant tanks (18 m across, 80 m long) round the truss like the barrels of a revolver; eight rings of eight 22 by 22 by 40 m cargo containers; twelve reactor cells and a stack of twelve fusion coil rings behind a shadow shield; four flat radiator fins on boom trusses; two counter-rotating carousels of six slim habitat drums on spokes (1 g at the rim at one turn in 22 s); and a bow stack of the kit's crew modules (docking node, crew drum, common area, solarium, laboratory, survey pod, navigation deck, observation dome) behind a dust shield.

- Size, the record (`SPECS.a`): 1,818 m long, 97.2 m across the hull, 268 m across the carousels.
- A chute array on the dorsal truss, the same part Miyamoto carries, 400 m across: `fleet-kaminari-ring` (stowed), `fleet-kaminari-ring-open`, `fleet-kaminari-umbrella` and `fleet-kaminari-fan`. Half open and open, the face turns to the scene's Sun. The same truss also carries the three solar kits: `fleet-kaminari-blanket`, `fleet-kaminari-rollout` and `fleet-kaminari-sail`. The flown ship is unchanged.
- Programme: the dates in `docs/fleet/ship-02.md`. The keel is to be laid in 2511 and the first flight is in 2520, nine years, the longest build in the fleet.
- Drive: 19 magnetic-nozzle thrusters (a ring of 12, a ring of 6, one on the axis) on a thrust plate over an open engine bay, with the coil stack behind: the slim ship's long in-line drive. 600 MN, 32 MN each.
- Mass, the record: dry 193,863 t, propellant 799,440 t in 48 tanks, cargo 332,800 t in 64 containers, full 1,332,167 t. 0.046 g, delta-v 0.37 c, 27.7 years to Proxima on board. Crew 640 and 60,000 passengers. Endurance, and a cruise speed apart from that delta-v, are not given.
- Real ancestors: the ISS Integrated Truss, NASA's Mars transfer vehicle studies (DRA 5.0: truss, reactor behind a shadow shield, tanks and habitat at the far end), Nautilus-X's centrifuge, the Daedalus coil-held chamber, the Saturn V's ring of engines on a thrust structure, Soyuz's bundle of tanks.

## B. Keel and frame: a hull that is not a tube

A flattened wedge, 48 m thick, tapering in plan from 164 m across at the stern to 40 m at the bow. Built the way a ship is: an armoured keel girder (14 m by 14 m, plated) under the centreline, six longerons along the corners, and 47 ribs every 30 m. Aft the ribs stand open and eight groups of slim tanks and three cells of containers lie in rows between them, in plain sight; forward, plating closes the bays, with rows of lit windows down both flanks and, along the top, a 277 m armoured glass gallery over a garden and a promenade. A bridge tower of the kit's crew modules stands on the dorsal ridge. Three folding arrays, port, centre and starboard, in the ship's radiator white. Each wing is four filled panels, 160 m out, a cell grid inside a frame. The hubs are at 400 m, 720 m and 1,040 m, so the panels run from 240 m to 1,200 m, aft of the gallery. At rest they lie along the hull. Open, the centre wing stands up off the roof and the outer two swing out to the flanks. Four hinged panels on the ridge lean along the hull and stay visible from the side.

- Size, the record (`SPECS.b`): 1,662 m long, 164 m across the hull, 168 m overall. The wedge is 48 m thick. A folded array lies along the hull. Open, each panel reaches 160 m out from its hub. The model's `B.length` is 1,700 m; the record subtracts the grid plane and adds 8 m.
- Planned assembly: about 5 years. A planned figure for the ships of about 1.8 km, not a date from a yard.
- Drive: 27 magnetic-nozzle thrusters in three rows of nine across the stern face: the broad array for a wide ship. 1,201 MN, 44 MN each, behind a thrust bulkhead with a feed main on each row.
- Mass, the record: dry 210,366 t, propellant 1,156,333 t in 66 tanks, cargo 135,200 t in 26 containers, full 1,507,963 t. 0.081 g, delta-v 0.58 c, 18.5 years to Proxima on board. Crew 640 and 60,000 passengers. Endurance is not given.
- Real ancestors: a ship's keel and frames, the Space Shuttle's payload-bay longerons, the ISS pressurised modules' plating, the ISS Cupola and arcade roofs for the gallery, the Mars transfer vehicle studies' radiators.

## C. Carrier: a spine with two of ISV Miyamoto and two of ISV Ariake

A 36 m square truss round a pressurised transit tube, 1.3 km long. Two stations of six propellant barrels (30 m across, 110 m long) aft. In the middle four slots, in two pairs: ISV Miyamoto, with her gold solar array out, and ISV Ariake, with her four hangar boxes, hex engine end and dawn-gold bands. Each is the package's own model, docked by its keel: the first pair at the top and bottom of the shaft, the second pair a quarter turn on, so no craft's hangar shoulders meet another's. Two counter-rotating habitat rings (the shipped Kaminari's ring at 62 per cent: 100 m from the axis), and a bow stack with two farm drums and two passenger drums.

- Size, the record (`SPECS.c`): 1,790 m long, 216 m across the hull with its craft, 208.6 m overall.
- Planned assembly: about 5 years. A planned figure for the ships of about 1.8 km, not a date from a yard.
- Drive: the flank-pod kind. Four hexagonal pods of seven magnetic-nozzle thrusters on outrigger trusses on the diagonals, clear of the docked craft, and one large thruster on the axis behind a stack of ten coil rings. 400 MN, 14 MN each on average.
- Mass, the record: dry 331,765 t (with the four craft at their 21,000 t each), propellant 757,045 t in 12 tanks, full 1,094,874 t. The spec's cargo figure is 0: the four craft are already in the dry mass. 0.037 g, delta-v 0.47 c, 24.7 years to Proxima on board. Crew 640 and 60,000 passengers. Endurance is not given.
- Real ancestors: the Space Shuttle on its carrier aircraft, the ISS's visiting-vehicle ports, the Saturn V's outboard engines on outriggers, Nautilus-X's docked modules, ISV Miyamoto and ISV Ariake.

## Ship's company

Each ship has 640 crew. Open its cutaway to see the rooms. The specification lists the deck, position in metres and crew served. Each navigation deck holds a bridge. Each visiting berth for Starship, the two tankers and Dragon has its own airlock and suit room. So does each bow node port.

- **Kaminari** has four bow ports. The first drum of carousel A holds the storm shelter, cabins, resident quarters, galley and mess, garden, gym, recreation room, sick bay, quarantine room, air and water recycling, stores, workshop and reactor and drive control. The decks rise from 1,493 m in steps of 3.2 m.
- **Emiake** has two bow ports. From aft to fore the plated hull holds stores, workshop, reactor and drive control, air and water recycling, storm shelter, resident quarters, cabins, galley and mess, recreation room, gym and garden. The last bay has the sick bay and quarantine room.
- **Romaryū** has four bow ports and four docking cradles. Each cradle has an airlock and a suit room. The bow farm has a garden. The first bow drum holds the storm shelter, resident quarters, cabins, galley and mess, gym and recreation room. The second holds the sick bay, quarantine room, air and water recycling, stores, workshop and reactor and drive control.

## The size slider

`scale="60"` to `"100"` (steps of 5) on `<uchusen-rocket>`, `build(description, { scale })`, and the demo's "Ship size" slider with `?kscale=` in the address. It applies to the three concepts only; every piece of every part is made that share of the full size (`scalePieces`), the parts' places and the viewer's labels with it, and Fit follows. The whole ship is scaled, docked craft included: at 60 per cent concept C's craft are 228 m long, so use 100 per cent to see Miyamoto at her true size. A test holds every scaled length to the full length times the share.

## Motion

With the Motion choice on, Emiake's gores spread about the ship's cross axis and the hinged panels fold down toward the flanks; see [motion.md](motion.md).
