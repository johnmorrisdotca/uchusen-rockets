# The SPX fleet's figures

Design figures of a fictional programme. No ship here exists, and no number on this page is a measurement. The physics is real; where a value is a design choice, this page and the code say so.

All eight ships have the same rows in their specification, and all eight can be chosen in journey mode, which flies them on these numbers. The code is `src/model/fleet/figures.ts`; each ship's own numbers are beside its model. Kyotori's line is the station with ships A and B.

## Masses and drive

| Ship | Full mass | Propellant | Main thrust | Exhaust | Jet power |
|---|---|---|---|---|---|
| Hanabusa SPX-013 | 325,000 t | 265,000 t | 191.2 MN | 0.7 c | 23.4 PW |
| Kaminari SPX-207 | 1.33 million t | 799,440 t | 600 MN | 0.4 c | 36.0 PW |
| Emiake SPX-109 | 1.51 million t | 1.16 million t | 1,201 MN | 0.4 c | 72.0 PW |
| Romaryū SPX-118 | 1.09 million t | 757,045 t | 400 MN | 0.4 c | 24.0 PW |
| Miyamoto SPX-452 | 105,000 t | 84,000 t | 41.2 MN | 0.63 c | 4.38 PW |
| Ariake SPX-186 | 109,000 t | 84,000 t | 41.2 MN | 0.63 c | 4.38 PW |
| Kyotori SPX-045 | 50,921 t | 30,830 t | 16.0 MN | 0.4 c | 1.00 PW |
| Parasol SPX-??? (placeholders) | 108,000 t | 74,000 t | 12.0 MN | 0.4 c | 0.751 PW |

## What they can do

| Ship | Acceleration | Delta-v | Top speed | Range | To Mars | To Proxima |
|---|---|---|---|---|---|---|
| Hanabusa SPX-013 | 0.06 g | 1.18 c | 0.483 c | 6.37 light years | 8.4 days | 16.4 years |
| Kaminari SPX-207 | 0.046 g | 0.37 c | 0.181 c | 0.71 light years | 9.6 days | 26.9 years, with a coast |
| Emiake SPX-109 | 0.081 g | 0.58 c | 0.283 c | 1.02 light years | 7.3 days | 17.9 years, with a coast |
| Romaryū SPX-118 | 0.037 g | 0.47 c | 0.231 c | 1.44 light years | 10.7 days | 24.0 years, with a coast |
| Miyamoto SPX-452 | 0.04 g | 1.01 c | 0.400 c | 4.41 light years | 10.3 days | 20.1 years |
| Ariake SPX-186 | 0.0385 g | 0.93 c | 0.393 c | 4.39 light years | 10.5 days | 20.5 years |
| Kyotori SPX-045 | 0.032 g | 0.37 c | 0.170 c | 0.89 light years | 11.6 days | 29.9 years, with a coast |
| Parasol SPX-??? (placeholders) | 0.0113 g | 0.46 c | 0.170 c | 2.53 light years | 19.5 days | 39.4 years, with a coast |

Times are years or days on board. "With a coast" means the fuel supply or the dust shield limits the peak speed. The ship burns to that speed, coasts, then brakes to a stop. Parasol uses about 62,200 t across both burns to reach its shield limit of 0.17 c and stop again.

## How they are worked out

- **Full mass** is the dry mass, the cargo and the propellant.
- **Thrust and jet power** for Hanabusa, Miyamoto, Ariake, Kyotori and Parasol follow the relativistic arithmetic of Hanabusa's engine cards: the rest mass that leaves each second is thrust / (gamma x exhaust speed), and the jet power is that flow x c^2 x (gamma - 1). The three concepts keep their own rule, half of thrust x exhaust speed.
- **Delta-v** is exhaust speed x ln(full mass / empty mass), added up on board. A value over 1 c is possible on board; the speed reached is always under c.
- **Top speed** is of a trip that starts and ends at rest, on the propellant a ship may spend, and no faster than its dust shield allows.
- **To Mars** is flown over 0.52 AU, the gap between the two mean orbits. **To Proxima** is over 4.2465 light years. Both use the journey mode's flip-and-burn, with ten minutes to turn round.
- The acceleration is held: the ship throttles down as it gets lighter.

## Design choices

Hanabusa, Miyamoto, Ariake and the three concepts had their masses and drives already; see [ship-01.md](ship-01.md), [ship-03.md](ship-03.md) and [kaminari-concepts.md](kaminari-concepts.md). Kyotori's are in [ship-kyotori.md](ship-kyotori.md).
Parasol keeps 4,000 t in reserve. Its dust shield limits its speed to 0.17 c. See [ship-parasol.md](ship-parasol.md).

The turn end for end takes ten minutes for every ship, as taken for the first Kaminari.
