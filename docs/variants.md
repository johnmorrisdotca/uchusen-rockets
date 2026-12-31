# Variants and sizes

Each rocket has variants, because its sizes changed over time. They are data with types. A variant goes in only if a source documents it, each size carries its source and, where it has one, its date, and a size no source gives is blank.

```ts
import { ROCKETS, SOURCES, variantOf } from "@johnmorrisdotca/uchusen-rockets";

ROCKETS.starship.variants.map((variant) => variant.id).includes("v3"); // true

const v3 = variantOf("starship", "v3");
v3.facts.height.value; // 124.4
v3.facts.parts.booster.value; // 72.3
SOURCES[v3.facts.parts.booster.source].publisher; // "SpaceX"
v3.facts.parts.booster.others.some((other) => other.value === 81); // true
variantOf("starship", "2019").facts.diameter.value === null; // true
```

## Starship

| Variant | Whole | Super Heavy | Ship | Diameter | First flew | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `v1-flight1` Block 1 as it first flew: Ship 24, Booster 7, no ring | 121 m as stated; its parts add to 119.3 m | 69 m | 50.3 m | 9 m | 2023-04-20, Starship's first flight | Flown |
| `v1` Block 1 with the vented ring | 121.3 m | 71 m | 50.3 m | 9 m | 2023-11-18, the first with the ring | Flown |
| `v2` Block 2 | 123.1 m | 71 m | 52.1 m | 9 m | 2025-01-16 | Flown |
| `v3` Block 3 | 124.4 m | 72.3 m | 52.1 m | 9 m | 2026-05-22 | Flown |
| `v4` Block 4 | 142 m, an estimate | 81 m, announced | 61 m, announced | 9 m, announced | Not flown | Announced, not built |
| `2019` 2019 design (artist's model) | 50 m | | 50 m | No source | Never flew | A design, ship only |

A figure's `brief` is the words that must stay beside it wherever it is shown, and `figureWords` puts them together, so an announced figure cannot read as a measured one:

```ts
import { figureWords, variantOf } from "@johnmorrisdotca/uchusen-rockets";

figureWords(variantOf("starship", "v4").facts.height, " m"); // "142 m, announced, an estimate"
figureWords(variantOf("starship", "v1").firstFlight); // "2023-11-18, first with the ring"
figureWords(variantOf("starship", "v1-flight1").firstFlight); // "2023-04-20, Starship's first flight"
figureWords(variantOf("starship", "v4").firstFlight); // "Not flown"
```

Where sources disagree, the data keeps the one chosen and `others` says what else was said:

- **Block 3's heights.** SpaceX's May 2025 update labels the middle stack “Next Gen” and gives 124.4 m in all, 72.3 m for the booster and 52.1 m for the ship. The future stack on the right has the 81 m booster. SpaceX's vehicle page gives the rounded 124 m, 72 m and 52 m. [SpaceX briefing slide](https://universemagazine.com/wp-content/uploads/2025/05/gsjsrunwsaa7z71-1536x848.jpg)
- **Block 2's height.** One article says 123.1 m and 123.3 m. 123.1 m is 71 m and 52.1 m.
- **Block 1 at its first flight.** Its article says 121 m, and its parts' own figures make 119.3 m. The drawing follows the parts. The FAA's review of the early tests gives an approximate 120 m. [FAA written re-evaluation, Appendix A](https://www.faa.gov/sites/faa.gov/files/20230414_Starship_ReEvaluationEA.pdf#page=57)
- **Block 4.** Wikipedia marks 142 m an estimate in its infobox, and its table gives 81 m and 61 m, which add to it, with no mark. All three are announced plans.
- **Gunter's Space Page** gives one set of sizes for every version, so it is not used for sizes.

Every part's flaps, fins and chines are drawn from proportions, not from published figures: no source gives them. See `src/model/starship.ts`, whose table says which is which.

## Falcon 9

| Variant | Whole | First stage | Second stage | Fairing | First flew |
| --- | --- | --- | --- | --- | --- |
| `v1.0` | 54.9 m, to the fairing's top; 47.8 m with Dragon 1. One table says 53 m | 39.6 m, the stage alone | No source | No source | 2010-06-04 |
| `v1.0-dragon` Falcon 9 v1.0 with Dragon 1 | 47.8 m as stated, with Dragon 1 and no fairing; the parts are drawn to more | 39.6 m, the stage alone | No source | Trunk, capsule | 2010-12-08 |
| `v1.1` | 68.4 m; 63.4 m with Dragon 1 | 41.2 m, the stage alone | No source | No source | 2013-09-29 |
| `ft` Full Thrust | 69.8 m; one table rounds to 70 m | 47.7 m with its interstage | 13.8 m | 13.1 m | 2015-12-22 |
| `block-5` Block 5 | 69.8 m; 65.7 m with Dragon 2, 63.7 m with Dragon 1. One table and SpaceX-API say 70 m | 47.7 m with its interstage | 13.8 m | 13.1 m | 2018-05-11 |
| `block-5-dragon-2` Block 5 with Dragon 2 | 65.7 m as stated; the parts add to 64.8 m | The same | The same | Trunk, capsule | 2019-03-02 |

All are 3.7 m across. The second stage's vacuum engine is drawn 3.3 m across at the end of its nozzle, the diameter Wikipedia's Merlin infobox gives for the vacuum engine (0.92 m at sea level); the v1.0's Merlin 1C Vacuum has no source here and keeps a narrower drawn bell. Block 4 first flew on 2017-08-14, and neither the Falcon 9 article nor the Full Thrust article gives it separate sizes, so it is not listed separately. The Full Thrust article's infobox says 71 m with a fairing, citing SpaceX's user's guide, and its own Block 5 box says 69.8 m. `SpaceX-API` (Apache-2.0, archived in 2024) has one row for Falcon 9 and one for Falcon Heavy, not one per version, read from its repository's docs. It gives the fairing's 13.1 m; the Falcon 9 article rounds that to 13 m.

## Falcon Heavy, Dragon and Grasshopper

| Rocket | Whole | Across | First flew | Note |
| --- | --- | --- | --- | --- |
| `falcon-heavy` | 70 m | 12.2 m over its three cores, 3.7 m each | 2018-02-06 | Its painted model is one shell from the centre core to the fairing, so those stay one part. A side booster's height has no source and is drawn from the model |
| `dragon` `dragon-1` Dragon 1 | 6.1 m | 3.7 m | 2010-12-08 | The original cargo Dragon, with solar wings. Not the later Cargo Dragon 2 |
| `dragon` `dragon-2` Dragon 2 | 8.1 m; capsule 4.5 m | 4 m | 2019-03-02 | Crew Dragon, with windows |
| `dragon` `cargo-dragon-2` Cargo Dragon 2 | 8.1 m; capsule 4.5 m | 4 m | 2020-12-06 | No windows and no SuperDraco abort engines. Its article gives one set of sizes for both versions of Dragon 2 |
| `dragon` `crew-dragon-inside` Inside Crew Dragon | 4.5 m | 4 m | 2019-03-02 | Cut open, with a person of 1.8 m for scale. Four seats, the three-screen panel, the cargo and 9.3 cubic metres under pressure are from its article; their sizes and places have no source and are judged from one published picture of the cabin |
| `grasshopper` | 32 m | No source | 2012-09-21, a 1.8 m hop | A test vehicle, retired on 2013-10-07 |

## Falcon 1

| Variant | Whole | Fairing | Across | First flew | Status |
| --- | --- | --- | --- | --- | --- |
| `falcon-1` | 21.3 m (70 feet), SpaceX's guide; Wikipedia's infobox says 21 m, its table 21.3 m and 22.25 m | 3.5 m, 1.54 m across | 1.7 m; the guide says 5.5 feet | 2006-03-24 | Flown, five times |
| `falcon-1e` | 27.4 m (90 feet), announced; Wikipedia's table says 26.83 m | 4.4 m, 1.7 m across, announced | 1.7 m, announced | Never flew | Announced, never flown |

None of the sources read gives a stage's own length, so those are blank and drawn in proportion to the whole.

## Saturn V

| Variant | Whole | S-IC | S-II | S-IVB | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- |
| `saturn-v` | 110.64 m (363 feet, Apollo 4 press kit), with the Apollo spacecraft | 42.06 m (138 feet, the press kit) | 24.87 m (81 feet 7 inches; the press kit says 81.5 feet) | 17.86 m (58 feet 7 inches; the press kit says 58.4 feet) | 10.06 m (33 feet, the press kit); the third stage 6.6 m | 1967-11-09 |

The figures are the article's feet in metres, and each note keeps the feet. The adapter is added from two articles, the service module's 7.49 m includes its nozzle, and the capsule is 3.48 m. The escape tower has no size in the sources read, so it takes the rest of the whole length. The lunar module is hidden in the adapter and is not drawn.

## Space Shuttle

| Variant | Whole | External tank | Solid rocket booster | Orbiter | First flew |
| --- | --- | --- | --- | --- | --- |
| `stack` | 56 m, stacked | 46.88 m (153.8 feet; the 1981 news reference's overview says 47 m), 8.41 m across (the news reference's overview says 8.7 m, and its tank sections 8.4 m) | 45.46 m (149.16 feet, the news reference), 3.71 m across (a figure in that book says 3.8 m) | 37.24 m long and 23.79 m span, the news reference's table | 1981-04-12 |

None of the sources read says where the parts stand against each other, so the gaps and the orbiter's outline are judged from photographs. Its front view is the orbiter's belly side, behind the tank.

`stack` is painted by NASA's own models, each its part's sourced length, with every mark painted out and the orbiter's bay shut.

`discovery` is a real orbiter, the Smithsonian's scan, in its own variant: 37.24 m and first flown on 1984-08-30. Painted, it has its gear down as it stands on display, with plain patches where its marks and names are painted out. Its line looks are this package's own orbiter.

## Space Launch System

| Variant | Whole | Core stage | Booster | Service module | Crew module | First flew |
| --- | --- | --- | --- | --- | --- | --- |
| `block-1` | 98.15 m (322 feet, the October 2024 fact sheet) | 64.6 m (the article; the fact sheet says more than 212 feet), 8.41 m across (27.6 feet on the fact sheet; the article says 8.4 m) | 53.95 m (177 feet on the fact sheet), 3.71 m across; the fact sheet says 12 feet | 3.96 m (13 feet) | 3.3 m (the article; the reference guide says 11 feet, 3.35 m), 5.03 m across (16.5 feet) | 2022-11-16 |

None of the sources read gives the upper stage or the abort tower a length, so they share the rest of the whole length.

## Vulcan Centaur

| Variant | Whole | First stage | Centaur V | Booster | Fairing | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `vc2s` | 61.6 m (the article; the 2023 guide does not give a whole) | 33.3 m | 10.66 m | 21.98 m, two, 1.62 m across | 15.5 m (51 feet, the guide) | 5.4 m (the guide's booster and fairing) | 2024-01-08 |

The VC2S is the form that flew first: two solid boosters and the standard fairing. The article gives the Centaur V as 10.66 m in its low-orbit form and 12.6 m in its high-energy form, and the 10.66 m is drawn. The October 2023 user's guide gives the 5.4 m and the 15.5 m fairing (the long one 21.3 m) and does not give the stage lengths. It gives no length for the adapter between the Centaur and the fairing, so it takes the rest of the whole length (2.14 m). The boosters stand against the core, the engines' sizes and the paint are judged from photographs, and no name or mark is drawn. The no-booster, four-booster and six-booster forms and the long fairing (67.3 m) are not listed.

## Ariane 5

| Variant | Whole | Core | Boosters | Upper stage | Fairing | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `eca` | 46 m, the least of a range, 46 to 52 m | 23.8 m, one Vulcain 2 | two, 31.6 m, 3.06 m across | ESC, 4.711 m, one HM7B | about 17.489 m, calculated: the rest of the 46 m | 5.4 m | 2002-12-11, which failed; the first success was 2005-02-12 |
| `es` | the same 46 m | the same 23.8 m | the same two | EPS, 3.4 m, one Aestus | about 18.8 m, calculated: the rest of the 46 m | 5.4 m | 2008-03-09 |

The stage infoboxes of the article give the boosters, the core and each upper stage a length. The whole is a range, 46 to 52 m, because it varies with the version and the payload, and the least is drawn; the fairing has no length in the article, so its length is an estimate (`estimate: true`, with its `derivation`: the 46 m less the sourced core and upper stage), drawn as wide as the vehicle with a plain rounded nose. The article's text also says the core's tank is 30.5 m high: the infobox's 23.8 m is the one drawn, and the 30.5 m is kept beside it in `others`. The ECA+ has the ECA's lengths, and the G, G+ and GS have the ES's, so those four are not listed separately. The boosters' place, the engines' size and the paint are not sourced, and no name or mark is drawn.

## Ariane 6

| Variant | Whole | Liquid stages | Boosters | Fairing | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- |
| `a62` | 63 m (the article; ArianeGroup says 56 m with the short fairing and 62 m with the long) | not given apart: what the whole leaves under the fairing, 49 m. ArianeGroup gives 32 m and 12 m, not drawn apart | two P120C boosters, 22 m equipped (the motor alone is 13.5 m), 3.4 m across | short, 14 m (the manual) | 5.4 m (the manual) | 2024-07-09 |
| `a64` | 63 m | the same 49 m | four P120C boosters, 22 m equipped (the motor alone is 13.5 m), 3.4 m across | short, 14 m | 5.4 m | February 2026, the day not given |

The article gives one height, 63 m. The 62 and the 64 do not differ in it there. ArianeGroup gives 56 m with the short fairing and 62 m with the long one, kept beside the 63 m. They differ by booster count, two or four, and by the article's mass, about 530 t and about 860 t. The article gives neither liquid stage a length, so they are drawn as one part, the rest of the 63 m under the 14 m fairing. ArianeGroup gives them apart, 32 m and 12 m, and those are not drawn as two parts. The short fairing is 14 m in the user's manual and on ArianeGroup's page; the long one is 20 m, and the article also says 11 m, or 18 m with the cone. The short one is drawn. The long fairing and the P160C are not listed. ArianeGroup says the P160C motor is one metre longer and the booster's outside size does not change. The boosters' place, the engine's size and the paint are judged from photographs, and no name or mark is drawn.

## Atlas V

| Variant | Whole | Common core | Centaur III | Fairing | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- |
| `401` | not given for this form; the parts add to 54.14 m. The 2010 guide gives 57.3 m with its 12.0 m fairing | 32.46 m, 3.81 m across (150 inches, the guide) | 12.68 m, 3.05 m across (the guide) | the article's 9 m; the guide's large fairing is 12.0 m, 4.2 m across | 3.81 m | 2002-08-21 |

The article says up to 58.3 m, the family's height, not the 401's, and the 2010 user's guide gives 57.3 m (188 feet) with the 12.0 m fairing, so this form's height stays blank. The 401 is no solid boosters and one RL10. The guide gives a 400-series interstage, and the narrowing is still drawn inside the Centaur's length and the fairing's flare inside its 9 m. The article's 10 m and 11 m fairings, the guide's 12.9 m and 13.8 m, the 5.4 m fairings (20.7 m, 23.4 m and 26.5 m on the guide's figure) and the forms with boosters or two RL10 engines are not listed. The article does not say which fairing length the first flight used; the 9 m is drawn. Engine sizes and paint are judged from photographs, and no name or mark is drawn.

## Delta IV Heavy

| Variant | Whole | Each core | Second stage | Fairing | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- |
| `heavy` | 70.7 m | 40.8 m, three, 5.1 m across, 15.3 m over the three | 13.7 m | not given: what the whole leaves, 16.2 m | 5.1 m | 2004-12-21 |

The second stage's diameter, 5.1 m, is the Delta IV article's 5 m DCSS; the Heavy article gives the length 13.7 m and the same empty mass, 3490 kg, and does not restate the diameter. The Delta IV article also says the DCSS is 12 m in general. The side cores stand against the centre. Engine sizes and the orange paint are judged from photographs, and no name or mark is drawn. The Medium forms are not listed.

## H3

| Variant | Whole | First stage | Second stage | Boosters | Fairing | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `22s` | 57 m, short fairing (JAXA's specifications page) | 37 m, two LE-9 | 12 m, one LE-5B-3 | two SRB-3, 15 m (the plan table says 14.6 m), 2.5 m across | not given: the rest of the 57 m, 8 m | 5.27 m (the page says the stages are 5.2 m) | 2023-03-07 |
| `24l` | 63 m, long fairing (the same page) | 37 m, two LE-9 | 12 m, one LE-5B-3 | four SRB-3, 15 m (the plan table says 14.6 m), 2.5 m across | not given: the rest of the 63 m, 14 m. The fairing page says the long fairing is 16.4 m | 5.27 m (the page says the stages are 5.2 m) | 2025-10-26 |

The stage blocks give lengths and no diameters, so the vehicle's 5.27 m is drawn. JAXA's specifications page says the stages are 5.2 m across, kept beside the 5.27 m, and does not give the stage lengths. The fairing has no length of its own in the drawing. The fairing page says the long fairing is 16.4 m, about twice the short one, and does not give the short one's length. The SRB-3 table, marked as the plan, says 14.6 m, kept beside the drawn 15 m. The 30S, the 22L and the wide fairing are not listed. The boosters' place, the engine sizes and the paint are judged from photographs, and no name or mark is drawn.

## Long March 5

| Variant | Whole | First stage | Boosters | Second stage | Fairing | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `cz-5` | 56.97 m, the standard height | 33.16 m, 5 m across, two YF-77 | four, 27.6 m, 3.35 m across, two YF-100 each | 11.54 m, 5 m across, two YF-75D | not given: what the standard whole leaves, 12.27 m | 5 m | 2016-11-03 |

The extended fairing is 63.2 m, and the CZ-5B has no second stage. Neither is listed. The boosters' place, the engine sizes and the paint are judged from photographs, and no name or mark is drawn.

## Mercury-Redstone

| Variant | Whole | Booster | Capsule | Escape tower | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- |
| `redstone` | 25.41 m (83.38 feet) | not given: what the 25.41 m leaves after the spacecraft's 7.9 m, 17.51 m | 3.3 m, the existing Mercury capsule | not given: what 7.9 m leaves after 3.3 m, 4.6 m | 1.78 m (5.83 feet) | 1960-11-21 |

The launch-vehicle article gives the whole, the diameter, one Rocketdyne A-7 and the payload as the Mercury spacecraft, read 2026-11-13, and that name is the variant's payload figure. It gives no stage length. The capsule is the part already drawn for Friendship 7. The spacecraft's article gives 3.3 m without the tower and 7.9 m with it. The launch-vehicle article does not say whether 25.41 m includes that spacecraft, and the drawing takes it as included. The black and white bands and the engine's size are judged from photographs. The four fins and their rudders are measured from figure 4-1 of NASA's report on the project, TM X-53107, which draws them and gives the tail unit's 9.27 feet but not their span. No name or mark is drawn. That report ( https://ntrs.nasa.gov/citations/19670028606 ) gives the booster 59.00 feet, 17.98 m; the 17.51 m left from the article's whole length is drawn. In the painted look the booster and the tower are this package's own models. Jupiter-C's numbers are not used.

## Saturn IB

| Variant | Whole | First stage, with the interstage | Second stage | Adapter | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- |
| `skylab` | 68.12 m (station 2681.859) | 30.14 m (station 1186.804); the S-IB alone is 24.44 m | 12.09 m, its engine hanging below that | 9.45 m | 6.61 m; 12.41 m over the fins | 1966-02-26 |

The lengths are worked from the stations, in inches, of figure 1-1 in NASA's Skylab Saturn IB Flight Manual. The stages part above the interstage, so the interstage is drawn with the first stage. The adapter, the Apollo spacecraft and the escape tower are the Saturn V entry's parts, which come to 3 cm less than the stations. The arrangement of the foot and the paint are judged from photographs, and no flag or lettering is drawn.

## Atlas LV-3B

| Variant | Whole | Booster section | Atlas | Capsule | Escape tower | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `mercury` | 29.06 m (95.33 feet) | not given: 4.3 m is drawn | not given: the whole leaves 21.16 m with the booster section | 3.3 m, the existing Mercury capsule | not given: 4.6 m, as on the Mercury-Redstone | 3.05 m; 4.88 m over the booster engines' fairings | 1960-07-29 |

All the engines light on the ground. The two outer ones drop off with their skirt and the middle one burns on, so the booster section is a part of its own. The cone, the pods, the engines' size and the bare steel are judged from photographs, and no name or mark is drawn.

## New Shepard

| Variant | Whole | Booster | Capsule | Across | First flew |
| --- | --- | --- | --- | --- | --- |
| `new-shepard` | 19.2 m (63 feet) | not given: 15.8 m is drawn | not given: 3.4 m is drawn | 3.81 m (12.5 feet) | 2015-04-29 |
| `landed` | not given | the booster alone, on its legs, its brakes out | none | 3.81 m | landed 2015-11-23 |

The maker's page could not be read, so the sizes are its article's. The split between the booster and the capsule and every shape are judged from photographs. No lettering, feather or emblem is drawn.

## Vostok-K

| Variant | Whole | Block A | Boosters | Block E | Fairing | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `vostok-k` | 38.36 m; the page also gives 41 m, and Wikipedia 30.84 m | 28.75 m, 2.95 m across, with the open frame | four, 19.8 m, 2.68 m across | not given: 1.86 m is drawn above the frame | not given: 7.75 m is drawn; 2.7 m across | 10.3 m over the fins | 1960-12-22 |

The sizes are from the table on Russian Space Web's page about the rocket. The spacecraft under the fairing is not drawn, only the round opening over its hatch. How the 9.61 m above Block A is shared, the lean of the boosters and the paint are judged from photographs, and no name or mark is drawn.

## Proton-M

| Variant | Whole | First stage | Second stage | Third stage | Breeze M | Fairing | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `breeze-m` | 58.2 m; the guide says about 60 m | 21.18 m | 17.05 m | 4.11 m | 2.65 m, 4 m across | 15.255 m, 4.35 m across | 7.4 m over the outer tanks, 4.1 m above | 2001-04-07 |

The widths, the Breeze M and the fairing are from the launch company's planner's guide, and the three lower stages' lengths from the article. The guide's drawing gives the fairing's outline and puts the Breeze M's first 0.583 m below it and the rest inside it, so the parts add to 58.18 m. The six outer tanks do not come off in flight. The noses, the open frame, the engines' size and the paint are judged from photographs, and no name, flag or mark is drawn.

## Energia

| Variant | Whole | Core | Boosters | Across | First flew |
| --- | --- | --- | --- | --- | --- |
| `energia` | 58.765 m | 58.765 m, 7.75 m across | four, 39.46 m, 3.92 m across | 17.65 m over the boosters | 1987-05-15 |
| `buran` | the same | the same | the same | 23.92 m over Buran's wings | 1988-11-15 |

The load rode on the core's back. That place is empty on `energia`, and Buran stands there on `buran`. No page that was read gives where it stands, so that is measured on photographs: the tail's tip is about level with the foot of the engines. The front view shows Buran behind the core, so a lineup shows this form from the back. Where the boosters stand, their slanted tops, the covers over their parachutes, the core's nose and the paint are judged from photographs and drawings, and no name or mark is drawn.

## H-IIA

| Variant | Whole | First stage | Boosters | Second stage | Fairing | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `202` | 53 m | 37.2 m | two, 15.1 m, 2.5 m across | 9.2 m, of which 3.8 m shows | 12 m, 4.07 m across | 4 m | 2001-08-29 |

The sizes are from JAXA's pamphlet. The lengths overlap: the second stage's engine and lower tank hang inside the first stage's black top. The 204, the 2022 and the 2024 are not listed. The boosters' place and struts, the bands and the paint are judged from photographs, and no name, flag or mark is drawn.

## H-IIB

| Variant | Whole | First stage | Boosters | Second stage | Fairing | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `h2b` | 56.6 m | 38 m | four, 15.1 m, 2.5 m across; its own table says 15 m | 11 m, 4 m across, of which 3.6 m shows | 15 m, 5.1 m across | 5.2 m, the first stage | 2009-09-10 |

The sizes are from JAXA's table of its test flight. It carried the HTV cargo ship, which is not drawn. The boosters' place and struts, the fairing's outline, the bands and the paint are judged from photographs, and no name, flag or mark is drawn.

## Delta II

| Variant | Whole | First stage | Motors | Interstage | Second stage | Third stage | Fairing | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `7925-95` | 38.9 m | 26.1 m | nine GEM-40, 13 m, 1.016 m across | not given: the whole leaves 4.312 m | 6 m | Star-48B, 2.032 m, 1.245 m across | 8.488 m, 2.896 m across | 2.44 m | 1990-11-26 |

The widths, the third stage's motor and the fairing are from the maker's planner's guide, whose drawing gives the fairing's outline, and the rest from the article. The second and third stages are hidden until the interstage and the fairing go. The motors' nozzles lean out by 10 degrees and three are longer than the rest: both are drawn straight and alike. The motors' place and the paint are judged from the guide's figures and photographs, and no name, flag or mark is drawn.

## LVM3

| Variant | Whole | Core stage | Boosters | Upper stage | Fairing | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `lvm3` | 43.5 m | 21.4 m, hung 1.75 m above the boosters' feet | two, 26.22 m, 3.2 m across; the rocket's page says 25 m | 13.5 m, of which 9.45 m shows | not given: 10.9 m is drawn; 5 m across | 4 m | 2017-06-05 |

The sizes are from ISRO's page and the brochure of the LVM3-M5 flight. How high the core hangs is read from ISRO's drawing of the 2014 rocket. How much of the upper stage shows, the fairing's length and outline and the paint are judged from that drawing and photographs, and no name, flag or mark is drawn.

## PSLV

| Variant | Whole | First stage | Strap-on motors | Second stage | Ring | Third stage | Fourth stage | Fairing | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `xl` | 44.4 m; the rocket's page says 44 m | 20 m | six, 12 m, 1 m across | 12.8 m | not given: the whole leaves 3.3 m | 3.6 m, 2 m across | 3 m, 1.34 m across | 8.3 m, 3.2 m across | 2.8 m | 2008-10-22 |

The sizes are from ISRO's page of the PSLV-C30 flight, and the fairing's from the article. The third stage is hidden in the ring and the fourth in the fairing. The forms with four, two or no strap-on motors are not listed. The motors' place, the fairing's outline and the paint are judged from photographs, and no name, flag or mark is drawn.

## Vega-C

| Variant | Whole | First stage | Second stage | Third stage | Fourth stage | Fairing | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `vega-c` | 34.8 m; ESA's page says nearly 35 m | P120C, 13.5 m | Zefiro 40, 7.6 m, 2.3 m across | Zefiro 9, 3.9 m, 1.9 m across | AVUM+, 2.04 m, 2 m across, of which 0.8 m shows | over 9 m, ESA says: 9 m is drawn; 3.3 m across | 3.4 m | 2022-07-13 |

The whole and the fairing are ESA's, and the motors are their maker's; the article gives slightly other lengths, and both are kept. The two rings between the stages have no sourced length: 2.6 m and 1.4 m are drawn. They, the fairing's outline and the paint are judged from ESA's drawing and a photograph of a model on show, and no name, flag or mark is drawn.

## Antares

| Variant | Whole | First stage | Cylinder | Second stage | Fairing | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `230` | 42.5 m | 27.6 m | not given: the whole leaves 6.6 m | CASTOR 30XL, hidden, not given: 6.2 m is drawn | 8.3 m | 3.9 m | 2016-10-17 |

The sizes are from the maker's guide of 2018, whose drawing gives the fairing's outline, and the whole is from the article. The first Antares flew on 2013-04-21. The 110, the 120, the 130 and the 330 that is to follow are not listed. The second stage and the paint are judged from the guide's figures and photographs, and no name, flag or mark is drawn.

## Firefly Alpha

| Variant | Whole | First stage | Second stage | Payload segment | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- |
| `alpha` | 29.48 m; the maker's page says 31.7 m | 18.9 m | 5.37 m | 5.21 m, 2.2 m across | 1.82 m | 2021-09-03 |

The sizes are from the maker's guide, and the body's width from the article. The fairing's outline and the paint are judged from the guide's figure and photographs, and no name, flag or mark is drawn.

## Pegasus

| Variant | Whole | First stage | Ring | Second stage | Third stage | Fairing | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `pegasus-xl` | 16.939 m; the article says 17.6 m | 9.535 m, with a wing of 6.706 m | 0.805 m | 3.11 m | 1.899 m, 0.97 m across | 4.413 m | 1.27 m | 1994-06-27 |

An aircraft carries it up and drops it. It is drawn standing on its nozzle and without the aircraft, and its wing faces the front. The lengths are the stations of the maker's guide, whose three views give the wing's and the fins' outlines. The first Pegasus, which was shorter and flew on 1990-04-05, is not listed. The paint and small parts are judged from photographs, and no name, flag or mark is drawn.

## Neutron

| Variant | Whole | First stage | Second stage | Fairing | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- |
| `neutron` | 42.8 m | not given alone: 36.1 m is drawn | 11.5 m, 4.9 m across, inside the first stage | not given: 6.7 m is drawn | 7 m | not yet |

Announced and not flown, as read on 2026-12-23: in October 2026 its maker put the first flight off to 2027. The sizes are Wikidata's, which cites the maker's payload guide. The rocket may change before it flies. The design has changed over the years, and this is the shape the maker showed on 27 July 2023. On that picture the hull is 5.95 m across under the fairing and 6.7 m near its foot, so only the foot is opened out to the sourced 7 m. Wikidata's 5 m for the fairing is from papers of 2021 and 2022. The strakes, the wings, the legs and the paint are judged from the same picture, and no name, flag or mark is drawn.

## Long March 3B

| Variant | Whole | First stage | Boosters | Second stage | Third stage | Fairing | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `3b-e` | 56.3 m | 24.76 m | four, 16.1 m, 2.25 m across | 12.92 m, of which 10.32 m shows | 12.38 m, 3 m across, of which 11.62 m shows | not given: 9.6 m is drawn, 4 m across | 3.35 m | 2007-05-13 |

The sizes are from the article. The first 3B, 54.8 m tall, flew on 1996-02-14 and is not listed. How far the upper stages sit in those below, the fairing, the boosters' place and fins and the paint are judged from a drawing and photographs, and no name, flag or mark is drawn.

## Long March 2F

| Variant | Whole | First stage | Boosters | Second stage | Fairing | Escape tower | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `cz-2f` | 58.34 m, the crewed form | 23.7 m | four, 15.33 m, 2.25 m across | 15.52 m | not given: 12.5 m is drawn; 3.8 m across | not given: 6.62 m is drawn | 3.35 m, the core | 1999-11-19 |

The form with no escape tower, the CZ-2F/T, is 52.03 m and is not listed. How the 19.12 m above the second stage is shared, the outlines and the paint are judged from photographs, and no name, flag or mark is drawn.

## N1

| Variant | Whole | Block A | Block B | Block V | Block G | Block D | Payload, shroud and escape tower | First flew |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `n1` | 105.3 m | 30.09 m, 16.875 m across, thirty NK-15 | 20.461 m, 10.3 m across, eight NK-15V | 11.51 m, 7.6 m across, four NK-19 | 7.91 m, 4.1 m across, one NK-21 | 5.5 m, 3.7 m across, one RD-58 | about 43.239 m, 5.92 m across, calculated: the rest of the whole above Block V | 1969-02-21, the first of four launches, all failed |

The five blocks have the lengths and maximum widths of RussianSpaceWeb's stage pages, and the whole is the Wikipedia infobox's 105.3 m (RussianSpaceWeb's table gives 105 m). Block D's length is RussianSpaceWeb's 5.5 m; Wikipedia's article on Blok D says 5.70 m in its text and 6.28 m in its infobox, and both are kept in `others`. Block D's width is the 3.7 m its page gives as the most it measured. The article says the lower three stages were shaped as a single frustum, so each block is drawn narrowing evenly to the next one's width, with an open truss between them; how evenly is an estimate (the `Block shapes` figure). RussianSpaceWeb's page on the shroud gives it 5.92 m across, a cone on a cylinder, and says it covers Blocks G and D as well as the lander and the crew's ship. No source gives its length apart from the escape tower's, so the two are one part whose length is an estimate, the rest of the whole above Block V. The truss heights, the shroud's cones and the tower are judged from photographs. Block A's page says thirty engines in two circles, twenty-four and six. The engines' size and the paint are not sourced, and no name or mark is drawn.

## Titan II GLV

| Variant | Whole | First stage | Second stage | Spacecraft | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- |
| `glv` | 109 ft, 33.2 m, with the spacecraft; the three parts drawn add to 32.674 m | 21.395 m, one LR87-AJ-7 | 5.669 m above the separation plane, one LR91-AJ-7 | the Gemini entry's shapes, 5.61 m | 3.048 m (10 ft) | 1964-04-08 |

The two stages' lengths are read from the stations of NASA's figure 3-1 in the Gemini IV mission report: the first stage's takes in the interstage, and the second stage's is what the figure puts above the separation plane. The popular 7.78 m and 8.23 m for the second stage most likely include the interstage or the engine, and no NASA text gives a stage length. The article's 109 ft is the stack with the Gemini spacecraft; the same figure gives 107.6 ft, 32.8 m, from the top of the spacecraft to the engine bells, kept in `others`. The spacecraft is the Gemini entry's own, at its sourced 5.61 m, not a second drawing: its plain shapes in the line looks and NASA's model in the painted look. The two painted stages are this package's own models. The three sourced lengths add to 32.674 m and the article's 109 ft is 33.2 m, 0.549 m more. None of the sources read says what the difference is, so the gap is left undrawn. Both stages are drawn as wide as the vehicle, the only width given. The first stage has the two nozzles the article's text gives the LR87. The engines' size, the paint and the openings between the stages are judged from photographs, and no name or mark is drawn.

## New Glenn

| Variant | Whole | First stage | Second stage | Across | First flew |
| --- | --- | --- | --- | --- | --- |
| `7x2` | 98 m | 57.5 m | 23.4 m | 7 m | 2025-01-16 |

The fairing has no length in the sources read, so it takes the rest of the whole length. The 9×4 is not listed: its article gives it only as about 400 feet, with no parts.

## Electron

| Variant | Whole | First stage | Second stage | Fairing | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- |
| `electron` | 18 m (the guide) | 12.1 m (the article; the guide does not give it) | 2.4 m (the article; the guide does not give it) | 2.5 m (the guide) | 1.2 m (the guide) | 2017-05-25 |

The parts add to 17 m, and none of the sources read says what the other metre is: it is drawn as an interstage, with no size of its own. The guide says the first launch was in 2017 and does not give the day.

## Soyuz

| Variant | Whole | Block A, the core | Booster | Block I, third stage | Across | First flew |
| --- | --- | --- | --- | --- | --- | --- |
| `soyuz-2` | 46.3 m | 27.1 m, 2.95 m across | 19.6 m, 2.68 m across | 6.7 m, 2.66 m across | 10.3 m over the fins | 2004-11-08 |
| `soyuz-fg` | 49.5 m (ESA); NASA gives 49.3 m and Wikipedia 51 m | the same | the same | the same | 10.3 m over the fins | 2001-05-20 |

On the `soyuz-2` the fairing takes the rest of the whole length, and is drawn plain. The `soyuz-fg` is the form that carried crews: a shroud of 9.2 m with four folded panels and an escape tower of 6.5 m share the rest of its whole length, judged from photographs. The waist and the boosters' lean are judged from photographs.

## Drone ships, recovery ships and landing zones

Each drone ship and pad is drawn with a Falcon 9 Block 5 first stage standing on it, legs out, as its own part (New Glenn's on Jacklyn, Neutron on Return On Investment): `show="deck"` or `show="pad"` leaves it out. The first drone ship, `jrti-2015`, has no stage on it, because neither landing on it left one standing.

| Variant | Size | In service |
| --- | --- | --- |
| `droneship` `ocisly` Of Course I Still Love You | Deck 46 m wide, its corners cut back. Blue thrusters folded up along the sides, containers in many colours | June 2015 |
| `droneship` `jrti` Just Read the Instructions | Deck 46 m wide, its sides straight. Thrusters in drums, dark generator houses two containers high | 2016-01-17, first use |
| `droneship` `asog` A Shortfall of Gravitas | Deck 40 m wide by its source's estimate; about 44 m in photographs, and drawn so. All its equipment under one black housing | 2021-07-09, first sea trials |
| `droneship` `jrti-2015` Just Read the Instructions (2015) | The first drone ship. Deck 46 m wide, 52 m with the open frames at its sides, its corners cut out. Yellow kerb, a dark wall at the bow, one thruster down and one swung up | 2015-01-10, first landing attempt; retired in May 2015 |
| `droneship` `jacklyn` Jacklyn | 115.9 by 45.72 m and 6.706 m deep. White and blue houses at both ends, a wall at the bow against the waves | 2025-11-13, first landing |
| `droneship` `roi` Return On Investment | 121.92 by 32 m. Black, with a house from side to side at the stern and two low shields at the bow; drawn from the maker's own picture, since no photograph of the finished ship was found | Not yet; still being built in December 2026 |
| `recovery-ship` `bob` Bob, `doug` Doug | 85 by 18 m. Twins that tow the drone ships and lift fairings from the sea; Bob's crane is laid towards the bow, Doug's towards the stern | 2021 |
| `recovery-ship` `shannon` Shannon | 49.85 by 10.97 m. A lifting frame at the stern, a deck for a helicopter, and a Dragon capsule aboard | 2018, with SpaceX |
| `recovery-ship` `megan` Megan | 52 by 11 m. Shannon's twin | 2016, with SpaceX; retired in 2025 |
| `recovery-ship` `ms-tree` Ms. Tree, `ms-chief` Ms. Chief | 62.5 by 10.4 m. Twins that caught falling fairing halves in a net held up by four arms | 2017 and 2019, with SpaceX; both left in 2021 |
| `recovery-ship` `youll-thank-me-later` You'll Thank Me Later | 79.25 by 21.95 m. A barge without engines, under a white arched cover, for Starship and Super Heavy lying down | 2025-12-30, first seen at work |
| `recovery-ship` `liberty-star` Liberty Star, `freedom-star` Freedom Star | 53.6 by 11.3 m and 4.6 m deep. Twins that brought back the Space Shuttle's boosters; one crane is laid down, the other stands up | January 1981, delivered; training ships since |
| `recovery-ship` `harvey-stone` Harvey Stone | 64.8 by 18 m and 7.8 m deep. The ship that tows Jacklyn. Drawn as in 2024, with the deck, containers and domes that were added for this work | June 2024, with Blue Origin |
| `china-recovery-ship` `linghangzhe` Linghangzhe | 144 by 50 m. A tall frame over the deck, with wires that catch a stage by its hooks; the frame's height is judged from photographs | 2026-07-10, first catch |
| `china-recovery-ship` `xingji-guihang` Xingji Guihang | 100 by 42 m and 6.5 m deep. A clear deck between two walls | 2025, delivered |
| `china-recovery-ship` `tianju` Tianju | 140 by 40 m and 9.6 m deep, its deck 52 m wide. Sails by itself; a wide deck between two rows of walls, and a tall house at the bow. Drawn as at its launch | 2026-11-26, launched at the shipyard |
| `landing-zone` `lz-1` Cape Canaveral | 85.95 m across. Painted dark, with a white ring at its edge and a yellow one inside | 2015-12-22, first landing; retired in 2025 |
| `landing-zone` `lz-2` Cape Canaveral | 85.95 m across. No photograph seen shows its paint: plain concrete | 2018-02-06, first landing |
| `landing-zone` `lz-4` Vandenberg | 91.44 m across, as planned. Pale bare concrete on a low mound, and a road 12.19 m wide | 2018-10-07, first landing |
| `landing-zone` `lz-40` Cape Canaveral | 85.34 m across in a gravel apron of 121.92 m, as planned. No photograph seen shows its surface: plain concrete | 2026-02-13, first landing |

The first four ships are built on barges of one kind, 91.44 by 30.48 m and 6.02 m deep, by their owner's list. What stands on them is measured from photographs against that hull. Jacklyn's houses are measured in the same way; no photograph seen shows its stern, so that is plain.

No name, target mark or logo is drawn: a deck or pad that is painted has plain rings.

## Cruise ships

The three largest cruise ships in the world in 2026, sisters built one after the other at the Meyer Turku yard in Finland. They are here for their size: a ship 365 m long is three Saturn V rockets end to end.

| Variant | Size | Maiden voyage |
| --- | --- | --- |
| `cruise-ship` `icon-of-the-seas` Icon of the Seas | 364.75 by 48.47 m, draught 9.25 m | 2024-01-27 |
| `cruise-ship` `star-of-the-seas` Star of the Seas | 364.83 by 48.48 m, draught 9.4 m | 2025-08-16 |
| `cruise-ship` `legend-of-the-seas` Legend of the Seas | 364.84 by 48.49 m, draught 8.8 m | 2026-07-04 |

Each is 66 m across the ends of its bridge, as the class's source gives. The source's height of 75.6 m does not say from where it is measured, so the height is left blank. The decks, the pools, the slides, the lifeboats and the dome are judged by eye from a photograph and the published deck descriptions, against that hull. The sisters differ only in their size, the pattern of lit cabins and the order of the slides' colours, and that order is this package's choice.

No name, mark or logo is drawn.

## Launch tower

| Variant | Tower | What is on it | First |
| --- | --- | --- | --- |
| `tower` | About 146.3 m (480 feet) with a 10-foot lightning rod, from the FAA's 2022 assessment; Wikipedia gives 479 feet | The mount and the arms | 2021-07, first tower fully stacked |
| `stack` | The same | Block 3 stacked on the mount | |
| `catch` | The same | The arms closed under Block 3's booster's grid fins, as on Flight 5 | 2024-10-13, first catch |

The tower's 13 m footprint is OpenStreetMap's. None of the sources read gives the arms' length or the mount's size, so those are judged from photographs. Its nine sections are Wikipedia's. The arms are a part: `check({ rocket: "launch-tower", variant: "stack", parts: { arms: "launch-tower-catch-arms" } })` is a custom build, and it says so.

## Starbase

A scene, built from OpenStreetMap's places and outlines (`© OpenStreetMap contributors`, ODbL, a handful of named places, read 2026-11-02). A building is one plain box, with no lettering or logo. Nothing announced is shown, and no concept picture was used.

| Variant | What | Sizes |
| --- | --- | --- |
| `launch-site` | Two towers and their mounts, the tank farm and the beach, with a plain rocket at Block 3's size on the first pad | 348 m between the towers; farm 314 by 78 m |
| `build-site` | The Mega Bays, Starfactory's outer outline, the rocket garden on the Sanchez site and a plain board at the sign's place | Mega Bay 54 by 38 m and 100 m tall, the map's height tag; Starfactory 293 by 327 m and 16.3 m tall |
| `city` | All of it, along the highway, with a few plain houses at the village | About 3.5 km end to end |

These are mappers' figures, not surveys. The tanks' and houses' numbers are not counts.

## Apollo lunar module

`lunar-module`: 7.04 m tall, 9.4 m across with its landing gear out, first flown on 1968-01-22. Its article gives the descent stage as 3.231 m and the ascent stage as 2.832 m; NASA's model is cut where its parts meet, so each is drawn taller, with what stands on it. Painted, it is NASA's model; its line looks are this package's own plain shapes.

## Apollo and Soyuz

`apollo-soyuz`: Apollo (11 m, 3.9 m across) docked to Soyuz (7.48 m, 2.72 m across) as flown on 1975-07-15, stood on end with Apollo's engine down. None of the sources read gives the docking module's size or the length of the three docked, so it is drawn at Apollo's scale and the whole is what they add to. Painted, it is NASA's model; its line looks are this package's own plain shapes.

## Gemini

`gemini`: 5.61 m long (the article's 18 feet 5 inches; NASA's early-years summary says 5.5 m, and the 1968 technical summary says 18.82 feet) and 3 m wide (10 feet, the early-years summary), first flown on 1964-04-08, uncrewed, and with a crew on 1965-03-23. None of the sources read gives where the adapter ends: that is measured from NASA's model. Painted, it is NASA's model; its line looks are this package's own plain shapes.

## Mercury

`friendship-7`: the Mercury spacecraft, 3.3 m long without its escape tower and 1.8 m wide, as flown on 1962-02-20. NASA's early-years prose says about 2.7 m tall and 189.2 cm wide, and its table says 2.9 m by 1.9 m. Those are kept beside the drawn figures. Those are two scales, 19% apart, because NASA's file is stouter than its sources. NASA's copy leaves its materials all one grey, so their colours are judged from photographs. Its line looks are this package's own plain shape.

## Jupiter-C

`jupiter-c`: 21.3 m tall and 1.8 m across, first flown on 1956-09-20, as four stages in slots: `tail` (the tail unit with its four fins), `first-stage` (the Redstone body), `tub` (the spinning tub with stages 2 and 3) and `fourth-stage` (the top stage with Explorer 1, as NASA's model shows it). Its article gives no stage lengths, so where each begins is measured from NASA's model at the sourced height, and each stage's figure is blank with the model's length in its note. Painted, it is NASA's model with its lettering removed, one file a stage; its line looks are this package's own plain shapes.

## International Space Station

`iss`: 109 m long overall and 73 m across its solar arrays, its first module launched on 1998-11-20. NASA's model is scaled to the 109 m, and its arrays then span 71.7 m. It shows the station as it was when the model was made, not today's. NASA's copy leaves its materials all one grey, so their colours are judged from photographs. Its line looks are this package's own plain shapes.

It is 27 parts in slots, each cut from NASA's model by where it stands and painted by its own file: the module run stacks up the axis from Zvezda's aft (`zvezda`, `zarya`, `unity` with PMA-1, `destiny`, `harmony` with PMA-2), and the rest are placed: four visiting craft (`soyuz-aft`, `soyuz-zvezda-nadir`, `soyuz-zvezda-zenith`, `soyuz-zarya-nadir`, Soyuz or Progress as the model draws them), the `airlock` where the model hangs it under Unity, `columbus` and `kibo` across Harmony, the nine truss segments (`truss-s0`, `truss-s1`, `truss-p1`, `truss-s3-s4`, `truss-p3-p4`, `truss-s5`, `truss-p5`, `truss-s6`, `truss-p6`), four pairs of arrays (`arrays-s4`, `arrays-p4`, `arrays-s6`, `arrays-p6`) and the `radiators-starboard` and `radiators-port`. A module's drawn length is the model's at the station's scale; its article's figure stands beside it in the note, and in `facts.more` (`zvezda-length`, `destiny-length` and so on). A part that lies out from the run has its width as its height.

## Tiangong 天宮

`tiangong`: China's station, 55.6 m long and 39 m across as its article gives it, its first module launched on 2021-04-29. It stands on end like the ISS, Tianhe's axis up and its aft at the foot, so its height here is the laboratories' wings tip to tip and its width is across the two laboratories. Ten parts in slots, each drawn from its own published dimensions: `tianhe` (the core module's body, 4.2 m across) and `hub` (its docking node) stack up the axis with `shenzhou-forward` (9.25 m by 2.8 m, with its 17 m wings) at the forward port; `tianzhou` (10.6 m by 3.35 m, with its 14.9 m wings) hangs under the aft port; `wentian` and `mengtian` (17.9 m by 4.2 m each) lie out from the node, Wentian to the left; `wentian-arrays` and `mengtian-arrays` are each laboratory's two wings, over 55 m tip to tip and 110 m² each; `tianhe-arrays` are Tianhe's own, with no size in the sources read; and `shenzhou-nadir` lies out from the nadir port. Painted, it is w29572227's model with its flags and agency mark left out, one file a part, each at its own sourced size; its line looks are this package's own plain shapes.

## Nancy Grace Roman Space Telescope

`roman`: over 12.7 m long and more than 4.4 m wide with everything deployed (NASA's questions page), primary mirror 2.4 m, launched 2026-08-30 on a Falcon Heavy (NASA). NASA's 3D model (A) in the painted look, scaled so the mirror is 2.4 m; it shows an earlier design, with a shorter aperture cover and antenna, so it stands 11.4 m, and its solar array sun shield is 6.8 m across. This package's own plain shapes in the line looks. No mark is drawn. Slot: `craft`.

## Hubble Space Telescope

`hubble`: 13.2 m by 4.2 m (NASA's about page and design page agree on 13.2 m; the design page says 4.2 m and the about page's size table says 4.3 m, which is kept beside it), launched on 1990-04-24, as nine parts in slots: `aft-shroud`, `equipment-section`, `forward-shell`, `light-shield` and `aperture-door` stack up the axis, `array-left` and `array-right` lie out from the forward shell along X, and `antenna-near` and `antenna-far` along Z. Its parts' lengths and its arrays' size have no figure in the sources read: they are the licensed model's, at the sourced length and width, each a blank with the model's figure in its note. Painted, it is Cybertron B-127's model with its wordmark and logos painted out and its door turned shut, one file a part; its line looks are this package's own plain shapes.

## Roadster

`first-generation`: the car Falcon Heavy carried on its test flight, launched on 2018-02-06 at 20:45 UTC from Kennedy LC-39A, about 1,300 kg, with Starman, a mannequin in a pressure suit, in the driver's seat. Its article calls it a 2010 car of the first generation. The first generation is 3,946 mm long, 1,873 mm wide and 1,127 mm high with its roof on, on a 2,352 mm wheelbase; the model, its author's 2008 car of the same generation, is scaled to that length, and the small differences between the years are not drawn. It flew with its roof off and its bonnet bare carbon, and is drawn so. Its orbit around the Sun, from the same article at the epoch of 1 May 2018: 0.98613 to 1.6637 astronomical units, once in 1.525 years. No source gives Starman's size: he is drawn at a grown man's size, seated, in a white suit with dark trim and a white helmet with a dark visor, his right hand on the wheel and his left arm on the door. He is this package's own shapes in every look and shares the car's origin, so he sits in the seat of whichever car he is built with.

`second-generation` and `second-generation-2`: two models of the second generation, by two authors, the second with a third author's wheels. It was shown as a prototype on 2017-11-16 and has not been produced or flown. Its article gives only its wheelbase, 2,825 mm, and its width as about 2,000 mm: each model is scaled to the wheelbase, and its length and height are the model's. They are painted the first generation's red under the same materials, so the three compare under one light, and Starman sits in them for comparison only. metarex.4d's model has no picture: its lamps, glass and wheels are modelled, each in one of the shared materials. Michael's body is one baked picture, its white made the shared red, on minchou19's modelled wheels.

Falcon Heavy's `test-flight` is the same vehicle as `falcon-heavy` with the first-generation car and Starman in its `car` and `starman` slots, standing level inside the fairing. The car was mounted inclined above its payload adapter; the adapter is not drawn. Together the fairing hides them, as it did; apart they stand beside the cores, and `form="space"` shows the two alone. In space the car stayed on the upper stage, which the painted model has as one shell with the centre core, so it is not drawn there.

The payload slot takes any of the three Roadsters. `test-flight-second-generation` and `test-flight-second-generation-2` are the same vehicle with a second-generation car and Starman in it, `status: "announced"`, named and noted as not flown: the second generation was shown as a prototype and has not been produced, so these are comparisons and not flights, and they have no flight timeline. The cars keep their own sourced sizes and credits, and `form="space"` shows the chosen car alone. The car's orbit round the Sun (0.98613 to 1.6637 astronomical units, once in 1.525 years) belongs to the first generation alone, because only it flew.
## Voyager

`voyager`: one model for both Voyagers. NASA lists Voyager 2's launch on 1977-08-20 and Voyager 1's on 1977-09-05. The high-gain antenna is 3.7 m across, the bus about 1.8 m across, the spacecraft about 3.8 m from the reflector to the feet, and the magnetometer boom 13 m, all from NASA's questions page. Painted, it is NASA's model scaled so the antenna is 3.7 m; at that scale the file stands 7.74 m, because the booms rise past the dish. The record's marked face is left out. Its line look is this package's own plain shape. The 10 m antennas are not drawn: the page gives their length and not which way they point.

## Juno

`jwst`: launched on 2021-12-25. The sunshield is 21.197 m by 14.162 m and its layers span 4.8 m (the demo labels that row "Sunshield layers height", not the telescope's height), and the primary mirror is about 6.5 m across, from the fact sheet. Painted, it is NASA's model scaled so the sunshield's long side is 21.197 m; at that scale the file stands 11.36 m, and the shield is shorter across than 14.162 m. Its line look draws the sunshield at the sourced size and the 6.5 m mirror, and stands 4.8 m, the fact sheet's figure for the layers. No mark was on the model.

`parker-solar-probe`: NASA records the launch on 2018-08-12 at 07:31 UTC. The August press kit targeted 2018-08-11. The spacecraft is about 3 m tall and about 1 m across below the cooling system. The heat shield is 8 feet (2.4 m) on the page about fitting it; the press kit says about 2.3 m. Painted, it is NASA's model scaled so the shield is 2.4 m; at that scale the file stands 2.20 m. Its pictures are left out, and so are the loose pieces under 7 cm, which floated round it as specks. Its line look uses the 3 m height, the 1 m body and the 2.4 m shield. No mark is drawn.

`cassini`: launched on 1997-10-15 with Huygens. The spacecraft is 6.8 m tall, the high-gain antenna is 4 m across, and the magnetometer boom is 11 m, from NASA's spacecraft sheet. Painted, it is NASA's model scaled so the antenna is 4 m; at that scale the file stands 11.64 m. Its pictures are left out. Its line look uses the 6.8 m height and the 4 m antenna.

`galileo`: launched on 1989-10-18. It is 5.3 m high, and the magnetometer boom extends 11 m to one side, from the mission page. Painted, it is NASA's model scaled so its longest side is that 11 m boom; the file stands 11.00 m. Its line look uses the 5.3 m height and the 11 m boom. No mark was on the model.

`pioneer`: one model for Pioneer 10 and Pioneer 11. Pioneer 10 launched on 1972-03-03 UTC (March 2 local time) and Pioneer 11 on 1973-04-06 UTC. The high-gain antenna is 2.74 m across and the magnetometer boom is 6.6 m, from NASA's spacecraft record. The file's antenna is already 2.74 m, so it is not scaled further, and the file stands 8.25 m. Its pictures are left out. Its line look uses the 2.74 m antenna and the 6.6 m boom.

`new-horizons`: launched on 2006-01-19 at 19:00:00 UT. The primary structure is 0.7 m tall, 2.1 m long and 2.7 m at its widest, the high-gain antenna is 2.1 m across, and the spacecraft is 2.2 m from the payload attachment to the top of the dish, all from the January 2006 launch press kit. Painted, it is NASA's model scaled so the antenna is 2.1 m; at that scale the file stands 2.25 m and 2.76 m across, against the press kit's 2.2 m and 2.7 m. Its pictures are left out, because one carried a flag, and plain colours stand in for them. Its line look uses that body and that antenna and stands 2.2 m. The RTG is not drawn: the press kit names it and does not give its length. No mark is drawn.

`europa-clipper`: launched on 2024-10-14 at 12:06 p.m. EDT. With its solar arrays deployed it spans more than 100 feet (about 30 m), and the high-gain antenna is 10 feet (3 m), from the mission page. Painted, it is NASA Visualization Technology Applications and Development's model, its pictures left out, scaled so the arrays span 30 m; at that scale the file stands 10.98 m. Its line look uses that span and the 3 m antenna. The page does not give one height for the whole spacecraft.

`viking-lander`: one model for both Viking landers. Viking 1 launched on 1975-08-20 and landed at Chryse Planitia on 1976-07-20. Viking 2 launched on 1975-09-09 and landed at Utopia Planitia on 1976-09-03. NASA's Viking Project page gives all four dates. The footpads form a triangle of 2.21 m, the body is 1.5 m wide and 0.46 m deep, the legs are 1.3 m with 0.22 m of ground clearance, and the lander is about 2 m tall, from NASA's facts page and the spacecraft page. It weighed about 576 kg without fuel. Painted, it is NASA's model scaled so the footpad triangle is 2.21 m; at that scale the file stands 1.82 m. Its line look uses the body, the clearance, the triangle and the 2 m height. The surface sampler stays in the painted model: the pages do not give its length. No mark was on the model.

`starlink`: two forms, `f9-1` and `f9-2` (the default), named as the operator's filing of 4 October 2022 names them (IBFS File Nos. SAT-LOA-20200526-00055 and SAT-AMD-20210818-00105, Exhibit B). F9-1 has a bus 2.8 m by 1.3 m, one solar array 8.1 m by 2.8 m and a debris-assessment mass of 303 kg. F9-2 has a bus 4.1 m by 2.7 m, two solar arrays each 12.8 m by 4.1 m and a debris-assessment mass of 800 kg. The filing gives no launch dates, no thickness, no overall height and no stowed size, so they stay blank and only the deployed form is drawn. The plates are this package's own, with a thickness judged from photographs. The painted look is this package's own model at the same sizes. F9-1's bus follows a museum's photograph of a flown type, and its array's twelve panels follow a drawing of one in orbit, not a photograph. No picture of F9-2 was found, so it has cells and no folds, and its bus is plain.

`starlink` V3: two forms, `v3` (wings open) and `v3-stowed` (wings folded). SpaceX has published no drawing, size or mass of V3. The bus, 7 m by 3.5 m by 0.3 m, is an estimate, made by the author of the model used (the filing's Starship form of 2022 gave 6.4 m by 2.7 m); the two wings, 20.2 m by 6.36 m each, are that filing's Starship form. First flown on Starship's flight 13, 2026-07-24, a suborbital test; first in orbit from flight 14, 2026-09-28. How the wings fold is this package's own arrangement. The painted look is William Jacobs's model (MIT) with the wings built here; the line looks are this package's own plates.

`lageos`: one form, `lageos-1`. A sphere 60 cm across, mass 406.965 kg, 426 retroreflectors (fused silica glass, four of germanium), launched 1976-05-04, from the International Laser Ranging Service's page for the satellite, read 2026-11-13. NASA's mission page, read the same day, lists the same launch date for the pair and says "900-pound golf balls", a round figure, and gives no diameter. The line looks show the sphere alone. The painted look is this package's own model with the 426 reflectors, 1.5 inches across, in the rows [NASA TP-3400](https://ilrs.gsfc.nasa.gov/docs/nasa_tp3400.pdf) gives for LAGEOS-2, its twin. No name or mark is drawn. Slot: `craft`.

`sputnik-1`: one form, `sputnik-1`. A sphere 0.58 m across according to the original launch announcement archived by NASA. The contemporary announcement also gives the 83.6 kg mass and the 1957-10-04 launch date. Later accounts give 22 and 23 inches. Siddiqi records two 2.4 m antennas and two 2.9 m antennas. The Gagarin Cosmonaut Training Center gives a deployed angle of 35° from the longitudinal axis. The line looks show the sphere alone. The painted look is this package's own model with the four rods; their mounts and thickness are judged from photographs. Slot: `craft`.

`explorer-1`: one form, `explorer-1`. A tube 2.03 m long and 15.9 cm across, mass 14 kg, launched 1958-01-31, from NASA's Explorer 1 fast-facts page, read 2026-11-17, which says the figures leave out the rocket. The article's infobox, read the same day, gives 15.2 cm and 13.97 kg and launch at 03:47:56 GMT on 1 February (the evening of the 31st in Florida); NASA's figures are the ones kept and the article's are beside them. The article names four flexible whip antennas and neither source gives their length, so the line looks leave them out. The cone at its head, 0.3 m, is judged from photographs. The painted look is this package's own model: the eight aluminium oxide stripes are from [JPL's Technical Release 34-12](https://ntrs.nasa.gov/citations/19630040001), and the whips, the nozzle and the rings are judged from photographs. No name or mark is drawn. Maker `nasa` (the article names the Jet Propulsion Laboratory as the manufacturer), country the United States. Slot: `craft`.

`vanguard-1`: one form, `vanguard-1`. NASA TN D-495 gives a sphere diameter of 6.44 inches (about 163.6 mm), a mass of 3.25 pounds (about 1.47 kg) and six antennas on three perpendicular axes through the centre. Each antenna extends 12 inches (304.8 mm) past the sphere and is 5/16 inch (about 7.94 mm) across. NASA's image page gives the launch date, 1958-03-17. The drawing and mesh show the sphere and deployed antennas. The painted look is this package's own model at the same sizes, with the note's six clusters of solar cells and the ring that joins the halves, their sizes judged from photographs. Maker: US Naval Research Laboratory. Slot: `craft`.

`juno`: launched on 2011-08-05. The body is about 3.5 m high and wide, and the solar arrays give an overall width exceeding 20 m, from the mission page. Each array is 8.9 m by 2.65 m in the deployment-test caption, and the mission page says each extends about 9 m from the body. Painted, it is NASA's model scaled so the arrays' tip-to-tip is 20 m; at that scale the file stands 6.89 m. Its line look reaches that 20 m span, so each array is drawn 9.8 m from the body, and the antenna is drawn 3.46 m across from the model, because no source read here gives the antenna's diameter. No mark was on the model.

## Whose each one is

Each row of `ROCKETS` has a `maker`, one of the keys of `MAKERS`, and `madeBy`, what its source says, with the companies that built it where the source names them. The demo lists rockets under their maker. A site has the maker `sites` and a blank `madeBy`: its maker has not been read.

```ts
import { MAKERS, ROCKETS } from "@johnmorrisdotca/uchusen-rockets";

MAKERS[ROCKETS["new-glenn"].maker]; // "Blue Origin"
ROCKETS["new-glenn"].madeBy.value; // "Blue Origin"
ROCKETS.starbase.madeBy.value; // null
```

## Real flights

`FLIGHT_LOG` lists Falcon 1's five flights and Starship's sixteen with their dates, vehicles and outcomes, each with its source. It is a log, not a timeline: the flights that play are `FLIGHTS`, in [flights](flight.md).

```ts
import { flightLogOf } from "@johnmorrisdotca/uchusen-rockets";

const flight5 = flightLogOf("starship").find((flight) => flight.id === "starship-flight-5");
flight5.date; // "2024-10-13"
flight5.variant; // "v1"
```

`tiangong-1`: one form, `tiangong-1`. The station alone: 10.4 m long and 3.35 m at its widest, a service module 3.2 m by 2.8 m and a 1.6 m cone between the modules, from the Czech Academy of Sciences library catalogue for 2011-053A, read 2026-11-19. The launch day is that page's 2011-09-29 and the mass is 8506 kg. The experiment section's 5.6 m is what the 10.4 m leaves, this package's own. ESA's Space Debris Office FAQ of 26 March 2018 describes two cylinders of about equal length and solar panels of approximately 3 by 7 m. The drawing is two tubes and the cone. The front cone and the panels are not drawn. That holds for the line looks. The painted look is this package's own model at the same sizes, with ESA's two panels; its front cone, paint, dish and the panels' place are judged from a photograph of its scale model. No name or mark is drawn. Maker `china` (the catalogue's CASTC), country China. Slot: `craft`.

`skylab`: one form, `skylab`. The cluster as launched: an orbital workshop 14.66 m long and 6.70 m across, an airlock module 5.36 m long, a multiple docking adapter 5.27 m long and 3.04 m across and a telescope mount 4.05 m by 3.35 m, from the table "General characteristics of the Skylab cluster" in NASA SP-400, Skylab, Our First Space Station, chapter 2. The launch date 1973-05-14 and the mass 90607 kg are NASA's catalogue page for 1973-027A (SP-400's first chapter says "nearly 100 tons"). Both pages were read 2026-11-17. The height, 25.29 m, is the sum of the workshop, the airlock module and the docking adapter, this package's own and not a NASA figure. The drawing is three tubes; the airlock shroud's other diameters (1.67 and 6.70 m, no lengths given), the telescope mount (at 90 degrees to the long axis, no place given) and the solar wings (no size read) are not drawn. The line looks are those tubes. The painted look is NASA's model, scaled so the round body is 6.70 m. No name or mark is drawn. Maker `nasa` (the funding agency; the contractors are not recorded), country the United States. Slot: `craft`.

`crawler`: one form, `crawler`. Both crawler-transporters. 131 feet long and 114 feet wide, 20 feet tall with the jacking cylinders retracted and 26 feet with them extended, from NASA's crawler-transporters fact sheet, read 2026-11-19. The crawlers page, read the same day, gives 23 January 1965 as the first move under its own power and a weight of approximately 6.6 million pounds. The line look is a slab at 131 by 114 feet and the 20-foot height. The painted look is NASA's model, scaled so the length is 131 feet; at that scale it is 32.75 m wide and 7.73 m tall. The trucks are in the painted model only. No name or mark is drawn. Maker `nasa`, country the United States. Slot: `craft`.

`agena`: one form, `agena`. The Agena-D target vehicle. 9.75 metres long and 1.5 metres across, from NASA's early-years summary, read 2026-11-19. The same summary's table gives 16 March 1966, when Gemini 8 docked with the unmanned Agena 8. The line look is a tube at those two sizes. The painted look is NASA's model. The file is shorter for its width than the summary, so the length and the width are scaled on their own, and a boom on the file reaches past the body. The engine bell, the docking end and the boom are in the painted model only. The flag was painted out. No lettering is drawn. Maker `nasa`, country the United States. Slot: `craft`.

`freedom-7`: one form, `freedom-7`. The Mercury capsule flown as Freedom 7 on 5 May 1961. 2.9 metres long and 1.9 metres across, from the early-years table, read 2026-11-19. Friendship 7 stays at 3.3 metres by 1.8 metres, from the spacecraft article. The line look is this package's capsule outline at the table's two sizes. The painted look is NASA's model. The file is a little taller for its width than the table, so the length and the width are scaled on their own. NASA's copy leaves its materials all one grey, so they are given the dark colours photographs show. The trapezoid in its side is the hatch, as NASA's photograph S61-02727 ( https://images.nasa.gov/details/S61-02727 ) shows it open. This capsule had two round portholes; a large window replaced them on the next flight's, as NASA's chronology SP-4001 says under 24 June 1961 ( https://www.nasa.gov/history/SP-4001/p3a.htm ). No name or flag is drawn. Maker `nasa`, country the United States. Slot: `capsule`.

`mir`: one form, `mir`. The base block, 13.13 m long and 4.15 m across, and Kvant, 5.8 m long and 4.15 m across, docked at the aft port, from NASA SP-4225, Mir Hardware Heritage (NTRS 19950016829), sections 2.9.1 and 3.5.1, read 2026-11-19. The launch date 1986-02-19 is that book's section heading and its timeline. The height, 18.93 m, is the sum of those two lengths, this package's own. The base block's launch mass, 20,400 kg, is the mass kept; Kvant's 11,000 kg is recorded beside it. Kvant 2 and Kristall, each 13.73 m by 4.35 m, are recorded and left out of the line looks, because the book puts them on two of four lateral ports and does not say which. Spektr, Priroda, the solar arrays and the forward node's own length are left out of the line looks, which are this package's own tubes. The painted look is NASA's model at the base block's 4.15 m: the station as it stood from 10 June to 17 July 1995, when Space Shuttle Atlantis docked, 37.4 m from end to end: Kristall on the front port, Kvant 2 and Spektr at the sides and a Soyuz on Kvant (NASA's Mir Mission Chronicle, TP-98-207890, https://www.nasa.gov/wp-content/uploads/2023/07/mirfinal.pdf, read 2026-12-23). Priroda came in April 1996 and is not on it, so it is not the finished station. No name or mark is drawn. Maker `ussr`, country blank. Slot: `craft`.

## Crew and cargo ships

`orion`: one form, `orion`. Orion with its European service module, as it flies after the launch. 8.13 m long, this package's own sum of the crew module's 11 feet and the service module's 15.7 feet, and 16.5 feet (5.03 m) across, from NASA's Orion reference guide. ESA gives a span of 19 m across the wings, and NASA's leaflet on the service module gives four wings of three panels, each wing about 2 by 7 m. First flown on 2022-11-16 as Artemis I. The service module's body width, the engine bell, the windows, the thrusters and the paint are judged from the photographs of Artemis I. The launch escape tower and the covers that fall on the way up are not drawn. Maker `nasa`; its country is a blank, because ESA supplies the service module, and `partnersOf("orion")` lists the countries.

`starliner`: one form, `starliner`. Boeing's crew ship with its nose cover open, 16.5 feet (5.03 m) tall and 15 feet (4.57 m) across, first flown on 2019-12-20, from Boeing's reporter's notebook. The four thruster pods stand out from the 15 feet, and Boeing gives no size for them. Where the two modules meet, the pods, the windows, the hatch and the paint are judged from NASA's photographs. Maker `boeing`, country the United States.

`soyuz-ms`: one form, `soyuz-ms`. The crew ship alone, 7 m long and 2.72 m at its widest, with a span of 10.6 m, first flown on 2016-07-07. The length and the span are NASA's space station guide of 2015, one year before the MS: the hull did not change. The 7 m leave out the docking probe, which stands about 1 m above them in the model. The heights of its three modules are measured on the guide's side drawing. Maker `russia`, country Russia.

`progress-ms`: one form, `progress-ms`. The cargo ship, 7.4 m long and 2.72 m at its widest, with a span of 10.7 m, first flown on 2015-12-21. The length and the span are the same guide's, and the widths are NASA SP-4225's for Progress-M. The probe stands above the length, as on Soyuz. The heights of its three modules are judged from photographs. Maker `russia`, country Russia.

`htv`: one form, `htv`. Kounotori, JAXA's cargo ship, 9.8 m long with its engines and 4.4 m across, first flown on 2009-09-10, from JAXA's press kit for the first flight. JAXA's overview says about 10 m and NASA's guide 9.2 m. The four modules have JAXA's lengths. Solar panels cover one side, and the other has the open cargo bay with its pallet. Where the panels, the bay and the thrusters stand, and the paint, are judged from NASA's photographs. Maker `japan`, country Japan.

`htv-x`: one form, `htv-x`. JAXA's second cargo ship, about 8 m long and 4.4 m across, with a span of about 18.2 m, first flown on 2025-10-26, from JAXA's briefing of June 2025. The hatch is down, as JAXA draws it on its rocket. JAXA's drawing and the photographs make it a little longer for its width than 8 m, so the heights of the modules are fitted to that length. Maker `japan`, country Japan.

`atv`: one form, `atv`. Europe's Automated Transfer Vehicle, 9.794 m long with its probe in and 10.3 m with it out, as drawn, 4.48 m across, with a span of 22.281 m, first flown on 2008-03-09. The first length, the width and the span are ESA's, and the second length is NASA's. The four wings stand halfway between the front and one side; in flight they turned to follow the Sun. Maker `europe`; its country is a blank, because ESA is a group of countries, and `partnersOf("atv")` lists them.

`cygnus`: one form, `cygnus`. The enhanced Cygnus, 6.39 m tall, from Northrop Grumman's profile of its 21st mission, and 3.05 m across, from NASA's guide, first flown on 2015-12-06. The maker of the solar arrays says only that they are more than 11 feet across: here they are 3.7 m, measured against the hull on photographs. Maker `northrop-grumman`, country the United States, and `partnersOf("cygnus")` adds Italy for the cargo module.

`dream-chaser`: one form, `dream-chaser`, announced and not flown to orbit. Sierra Space's cargo spaceplane on its cargo module Shooting Star, as it stands for launch: wings folded and solar arrays stowed. 13.71 m tall, this package's own sum of NASA's 30 feet for the spaceplane and 15 feet for Shooting Star, and 15 feet (4.57 m) wide with the wings folded. It is drawn after the photographs of the first one, Tenacity, in NASA's test hall in 2024. Many of the belly's tiles were not fitted then, and they are drawn dark all over. Its back faces the front view. Maker `sierra`, country the United States.

`shenzhou`: one form, `shenzhou`. China's crew ship with the docking ring that it has had since Shenzhou 8 of 2011-10-31, as it flies to the Tiangong station. 9 m long and 2.8 m across, the round figures of China's state broadcaster, because no page of the agency that was read gives the sizes. The span of 17 m is Wikipedia's, and the agency's photograph of October 2023 agrees with it. The heights of the modules, the wings' place and the fittings are measured on that photograph. Maker `china`, country China.

`tianzhou`: one form, `tianzhou`. China's cargo ship, 10.6 m long and 3.35 m across, from the China Great Wall Industry Corporation, with a span of 14.9 m, from China's state broadcaster, first flown on 2017-04-20. Where the cargo module ends, the wings' place, the dish and the fittings are measured on the same photograph. Maker `china`, country China.

`x-37b`: one form, `x-37b`. The US Air Force's uncrewed spaceplane, built by Boeing, 8.92 m long (29 feet 3 inches) with a wingspan of 4.55 m (14 feet 11 inches), from the Air Force's fact sheet, first flown on 2010-04-22. It stands on its tail with its cargo bay shut and its wheels up, and its back faces the front view. The outlines and the paint are measured on the Air Force's photographs of the landings of 2017 and 2019. The solar array that it opens in space is not drawn. Maker `boeing`, country the United States.

`buran`: one form, `buran`. The Soviet Union's spaceplane, which flew once, on 1988-11-15, with no crew. 36.37 m long with a wingspan of 23.92 m, a body 30.85 m long and 5.5 m wide, and 16.35 m high on its wheels: Buran-Energia.com and RussianSpaceWeb give the same five sizes, and neither names its own source. It stands on its tail with its cargo bay shut and its wheels up. Its belly faces the front view and its back the rear, as the Shuttle's orbiter has them. The outlines and the paint are measured on photographs of 1988. `energia` has it on its back as `buran`. Slot: `orbiter`. Maker `ussr`, no country, because the Soviet Union has no code on the list.

All thirteen were read 2026-12-23 or 2026-12-24. The painted look of each is this package's own model at the same sizes as its line looks. No name, flag or mark is drawn. Slot: `craft`, but for Buran.

## Landers on the Moon

`surveyor`: one form, `surveyor`, drawn as Surveyor 3 with its legs down and its sampler's arm out. The seven Surveyors landed, or tried to, between 1966 and 1968. Surveyor 3 was launched on 1967-04-17 and landed on 1967-04-20, and Apollo 12's crew walked to it on 1969-11-20. 10 feet tall and 14 feet wide in the Smithsonian's record of the engineering model, which was read in a search result because its page refuses this kind of reading; NASA's archive says about 3 m tall. 1,026 kg at launch and 296 kg at the landing. Every part stands where Hughes Aircraft's drawing of 1964 has it, and the colours are the photographs'. No name, flag or mark is drawn. Slot: `craft`.

`luna-9`: two forms. `luna-9` is the station, open on the Moon, and `flight` is the whole craft that carried it. The first soft landing on the Moon: launched on 1966-01-31, landed on 1966-02-03. The station is a ball 58 cm across with a weight of 99 kg in NASA's archive; Rostec's page gives 1.12 m to the tips of its rod antennas and 1.6 m across its open petals. The whole craft is 2.7 m tall and weighed 1,538 kg in NASA's archive, and RussianSpaceWeb says 1,583 kg at launch. No page that was read gives its width, so that is blank. The station's shape is judged from two photographs in a NASA contractor's report, a stamp and a photograph of Luna 13, and the whole craft is measured on photographs in the Memorial Museum of Cosmonautics. The station came to rest leaning by about 15 degrees and is drawn upright. Slot: `craft`. Maker `ussr`, no country, because the Soviet Union has no code on the list.

`lunokhod-1`: two forms. `lunokhod-1` is the rover with its lid open, and `luna-17` is the rover on the stage that landed it, with the ramps down. The first rover on the Moon: launched on 1970-11-10, landed in the Sea of Rains on 1970-11-17, and driven 10,540 m from Earth until 1971-10-04. Rossiyskaya Gazeta gives 1.92 m high, 4.42 m long with the lid open, 2.15 m wide at the top, 1.6 m over the wheels, wheels 510 mm across and 200 mm wide, and 756 kg; RAND's report of 1971 gives the same weight and wheels. No page that was read gives a size for the stage, so its height and width are blank: it is measured on a Soviet drawing against the rover's wheels, and its fittings and colours are judged from a photograph of a stage of the same kind. The lid is drawn 10 degrees short of flat. On the stage it is shut, as the drawing shows it. Slots: `craft`, `lid` and, for `luna-17`, `descent`. Maker `ussr`, no country, because the Soviet Union has no code on the list.

`change-5`: the lander with the ascender on its back, as they stood near Mons Rümker from 2020-12-01 (UT) until the ascender left with the samples on 2020-12-03. Launched on 2020-11-23 on a Long March 5; 1.731 kg of soil came back to Earth on 2020-12-16. No page that was read gives a size for either, so the height is blank. The span of the legs, 4.76 m, and the body's height above the ground, 0.83 m, are eoPortal's figures for Chang'e 3, whose lander it calls the same in structure, and are marked as estimates. The rest is measured on photographs of two full-size models against them. The orbiter and the return capsule are not drawn, and the flag that the lander unrolled is left out. Slots: `descent` and `ascent`. Maker `china`, country CN.

`vikram`: Chandrayaan-3's lander on the Moon, after its rover Pragyan had rolled down the ramp. Launched on 2023-07-14 on an LVM3, landed on 2023-08-23. ISRO's brochure gives the body as 2 m by 2 m by 1.166 m, 1,749.86 kg with the rover and 738 W; ISRO's page of the mission gives 1,752 kg, four engines of 800 N and eight of 58 N. No page that was read says how high it stands on its legs, so the height is blank and the drawing is measured on ISRO's drawings. The rover is not drawn. Slot: `craft`. Maker `india`, country IN.

`slim`: Japan's small lander, as it was built and as it flew, with its engines down. It did not come to rest like this. One of its two engines lost its thrust 50 m up, and it stands on its nose on the Moon, engines up, with its solar cells to the west. Launched on 2023-09-06 on an H-IIA, landed on 2024-01-19, about 55 m east of its mark. JAXA gives 2.4 m high, 2.7 m wide, 1.7 m deep, 190 kg dry and 210 kg at the landing; NASA's archive gives 710 kg at launch and the press kit about 700 kg. Its two small rovers are not drawn. Slot: `craft`. Maker `japan`, country JP.

`blue-moon-mark-1`: Blue Origin's cargo lander, built and tested and not flown when this was read, on 2026-12-24. NASA's chart of September 2026 puts its first flight in the first quarter of 2027. The maker's pages give no size: 8.05 m high, 3.08 m across and 21,350 kg with its fuel are from its filing with the US radio regulator, as SpaceNews reports it. On the photographs the 3.08 m fits the metal ring at the body's foot. The body, the ring, the tanks and the legs are known from NASA's photographs of the real lander, and how it stands on the Moon only from the maker's pictures. The two solar wings, the rail and the tall white box in front are taken from one of those pictures, an artist's rendering of a later lander that brings a rover; NASA's photographs of the first lander do not show them. The crane on that picture is not drawn, and neither is the engine's bell, which is hidden on all of them. Slot: `craft`. Status `announced`. Maker `blue-origin`, country US.

`starship-hls`: the Moon lander that SpaceX is building for NASA. It is planned: no lander had been built when this was read, on 2026-12-24, and it may change. NASA's slides of September 2026 give 52 m (171 ft), six Raptor engines and a landing without a crew in the first quarter of 2028. The width is Starship's 9 m, marked as an estimate, because NASA gives none for the lander. No photograph exists: the look is that of a picture that SpaceX made in July 2025. The picture shows only the front and three legs, so the dark band round the back and the fourth leg are estimates. The engines are hidden by the skirt and are not drawn. Slot: `craft`. Status `announced`. Maker `spacex`, country US.

## Still to come

`PLANNED_ROCKETS` lists rockets with no mesh yet, with sourced facts and no shape. It is empty: Ariane 6 now has a shape.
