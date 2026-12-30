// What each stage weighs, holds and pushes with, for a rocket from parts that is flown by hand: every figure from the page that is named, or worked out from such figures and marked. Stages whose figures nobody gives are not here, and UNFLOWN says why. It loads only with a launch. Pure.
import type { SourceId } from "../data/sources.ts";
import type { Figure } from "../data/types.ts";
import { exhaustSpeedOf } from "../physics/rocket.ts";
import { engineOf, LAUNCH_ROCKETS, type Stage } from "./rockets.ts";

/** Newtons for a pound of force, kilograms for a pound, and for a ton of force. */
const [LBF, LB, TF] = [4.4482216, 0.45359237, 9_806.65];

interface More {
  engines?: number;
  least?: Figure;
  lights?: number;
  /** What had to be worked out, and how: the page then says "about". */
  about?: string;
}

const figure = (value: number, source: SourceId, about?: string): Figure => ({ value, source, ...(about ? { estimate: true, derivation: about } : {}) });
/** No page gives how far the engine can be turned down: it runs at full power or not at all. */
const FULL: Figure = { value: 1, source: null, note: "No source gives less than full power." };

/** An engine with liquid propellants: newtons in space and at sea level, and seconds of specific impulse in space. */
const liquid = (source: SourceId, empty: number, propellant: number, [space, sea]: readonly [number, number], seconds: number, { engines = 1, least = FULL, about, ...more }: More = {}): Stage => ({ empty: figure(empty, source, about), propellant: figure(propellant, source), engine: engineOf(space, sea, seconds), engines, least, spool: 1.5, ...more });
/** A solid motor. Its thrust is its mean one: what it burns and how fast that leaves, over the seconds that it burns. */
const solid = (source: SourceId, empty: number, propellant: number, seconds: number, burns: number, { about, ...more }: More = {}): Stage => ({ empty: figure(empty, source, about), propellant: figure(propellant, source), engine: { thrust: (propellant * exhaustSpeedOf(seconds)) / burns, exhaustSpeed: exhaustSpeedOf(seconds) }, engines: 1, least: FULL, spool: 0.3, solid: true, ...more });

const [{ first: NINE, second: NINE_UPPER, fairing: SHELLS }] = LAUNCH_ROCKETS;
const MERLINS = { engines: 9, least: NINE.least } as const;
const TURNED_DOWN: Figure = { value: 0.6, source: "wikipedia-delta-iv-heavy", estimate: true, derivation: "The middle engine burns for 334 s and those beside it for 246 s, all with the same propellant: so it runs at about 0.6 of its power from soon after the start until they leave." };
const SEA_HYDROGEN = "Its thrust at sea level is not given: taken as the same part of that in space as the YF-77's, 1,036 of 1,400 kN.";
const H2A_SIDE = solid("jaxa-h2b", 10_500, 65_950, 283.6, 114);

/** By the part's id. Boosters that stand beside a rocket are all the same: they go by its name and `-side`. */
export const STAGES: Readonly<Record<string, Stage>> = {
  "falcon-9-ft-first-stage": NINE,
  "falcon-9-block-5-first-stage": NINE,
  "falcon-9-ft-second-stage": NINE_UPPER,
  "falcon-9-block-5-second-stage": NINE_UPPER,
  "falcon-heavy-falcon-heavy-core": liquid("wikipedia-falcon-heavy", 22_200, 410_900, [8_200_000, 7_600_000], 312, MERLINS),
  "falcon-heavy-falcon-heavy-side": liquid("wikipedia-falcon-heavy", 22_200, 410_900, [8_200_000, 7_600_000], 312, MERLINS),
  "falcon-heavy-falcon-heavy-upper": liquid("wikipedia-falcon-heavy", 4_000, 107_500, [934_000, 934_000], 348, { least: NINE_UPPER.least }),
  "falcon-1-falcon-1-first-stage": liquid("spacex-falcon-1-guide", 3_000 * LB, 47_380 * LB, [(78_000 * LBF * 300) / 255, 78_000 * LBF], 300),
  "falcon-1-falcon-1-second-stage": liquid("spacex-falcon-1-guide", 1_200 * LB, 8_900 * LB, [6_900 * LBF, 6_900 * LBF], 317),
  "falcon-1-falcon-1e-first-stage": liquid("spacex-falcon-1-guide", 5_680 * LB, 87_000 * LB, [(125_000 * LBF * 300) / 255, 125_000 * LBF], 304),
  "falcon-1-falcon-1e-second-stage": liquid("spacex-falcon-1-guide", 1_200 * LB, 8_900 * LB, [6_900 * LBF, 6_900 * LBF], 317),
  // the thrusts and the 28,000 pounds a second that the five engines burn are the press kit's
  "saturn-v-saturn-v-first-stage": liquid("wikipedia-saturn-v", 303_000 * LB, 4_578_000 * LB, [8_500_000 * LBF, 7_570_000 * LBF], 8_500_000 / 28_000, { engines: 5 }),
  "saturn-v-saturn-v-second-stage": liquid("wikipedia-saturn-v", 95_000 * LB, 942_000 * LB, [1_000_000 * LBF, 1_000_000 * LBF], 424, { engines: 5 }),
  "saturn-v-saturn-v-third-stage": liquid("wikipedia-saturn-v", 33_600 * LB, 232_000 * LB, [225_000 * LBF, 225_000 * LBF], 424),
  // the thrusts, the flow of 6,346.72 pounds a second and the upper stage's 422.37 s are those of the flight manual for the first Skylab crew
  "saturn-ib-skylab-first-stage": liquid("nasa-saturn-ib-manual", 92_500 * LB, 880_500 * LB, [1_666_460 * LBF * 1.123, 1_666_460 * LBF], (1_666_460 * 1.123) / 6_346.72, { engines: 8, about: "Its thrust in space is not given: taken as 1.123 times that at sea level, as that of the F-1 is, by the same maker for the same propellants." }),
  "saturn-ib-skylab-second-stage": liquid("nasa-saturn-ib-manual", 24_465 * LB, 228_500 * LB, [229_714 * LBF, 229_714 * LBF], 422.37),
  "delta-iv-heavy-heavy-first-stage": liquid("wikipedia-delta-iv-heavy", 26_760, 200_400, [(3_140_000 * 412) / 360, 3_140_000], 412, { least: TURNED_DOWN }),
  "delta-iv-heavy-heavy-side": liquid("wikipedia-delta-iv-heavy", 26_760, 200_400, [(3_140_000 * 412) / 360, 3_140_000], 412),
  "delta-iv-heavy-heavy-second-stage": liquid("wikipedia-delta-iv-heavy", 3_490, 27_220, [110_000, 110_000], 465.5),
  // with the two rings that join it to the Centaur, 947 and 182 kg
  "atlas-v-401-first-stage": liquid("ula-atlas-v-guide", 21_054 + 947 + 182, 284_089, [4_152_000, 3_827_000], 337.8),
  "atlas-v-401-second-stage": liquid("ula-atlas-v-guide", 2_316, 20_830, [99_200, 99_200], 450.5),
  "ariane-5-eca-first-stage": liquid("wikipedia-ariane-5", 14_700, 170_000, [1_390_000, 960_000], 432),
  "ariane-5-eca-side": solid("wikipedia-ariane-5", 33_000, 240_000, 274.5, 140, { about: "Its specific impulse is not given: taken as the S200's, a motor of the same kind and nearly the same size." }),
  "ariane-5-eca-second-stage": liquid("wikipedia-ariane-5", 4_540, 14_900, [67_000, 67_000], 446),
  "ariane-5-es-first-stage": liquid("wikipedia-ariane-5", 14_700, 170_000, [1_390_000, 960_000], 432),
  "ariane-5-es-side": solid("wikipedia-ariane-5", 33_000, 240_000, 274.5, 140, { about: "Its specific impulse is not given: taken as the S200's, a motor of the same kind and nearly the same size." }),
  // 10 t in 1,170 s at 27 kN
  "ariane-5-es-second-stage": liquid("wikipedia-ariane-5", 1_200, 10_000, [27_000, 27_000], (27_000 * 1_170) / 10_000 / 9.80665),
  "soyuz-soyuz-2-first-stage": liquid("wikipedia-soyuz-2", 6_545, 93_220, [990_200, 792_500], 319),
  "soyuz-soyuz-2-side": liquid("wikipedia-soyuz-2", 3_784, 40_629, [1_021_300, 838_500], 319),
  "soyuz-soyuz-2-third-stage": liquid("wikipedia-soyuz-2", 2_355, 25_400, [294_300, 294_300], 359),
  // the same engines as the Soyuz-2's
  "soyuz-soyuz-fg-first-stage": liquid("wikipedia-soyuz-fg", 6_550, 92_600, [990_200, 792_500], 319),
  "soyuz-soyuz-fg-side": liquid("nasa-expedition-12", 3_450, 39_630, [1_021_300, 838_500], 319),
  "soyuz-soyuz-fg-third-stage": liquid("wikipedia-soyuz-fg", 2_410, 22_800, [297_930, 297_930], 326),
  "long-march-2f-cz-2f-first-stage": liquid("wikipedia-long-march-2f", 9_500, 187_000, [(3_265_143 * 289) / 261, 3_265_143], 289, { engines: 4 }),
  "long-march-2f-cz-2f-side": liquid("wikipedia-long-march-2f", 3_200, 37_800, [(816_285 * 289) / 261, 816_285], 289),
  "long-march-2f-cz-2f-second-stage": liquid("wikipedia-long-march-2f", 5_500, 86_000, [831_005, 831_005], 298),
  "long-march-5-cz-5-first-stage": liquid("wikipedia-long-march-5", 21_600, 165_300, [1_400_000, 1_036_000], 428, { engines: 2 }),
  "long-march-5-cz-5-side": liquid("wikipedia-long-march-5", 13_800, 142_800, [2_680_000, 2_400_000], 335.1, { engines: 2 }),
  "long-march-5-cz-5-second-stage": liquid("wikipedia-long-march-5", 5_100, 29_100, [176_720, 176_720], 442.6, { engines: 2 }),
  "lvm3-lvm3-first-stage": liquid("wikipedia-lvm3", 9_000, 116_000, [1_692_000, 1_692_000], 293, { engines: 2, lights: 110 }),
  "lvm3-lvm3-side": solid("wikipedia-lvm3", 31_000, 205_000, 274.5, 128),
  "lvm3-lvm3-second-stage": liquid("wikipedia-lvm3", 5_000, 28_000, [186_360, 186_360], 442),
  "proton-breeze-m-first-stage": liquid("ils-proton-guide", 30_600, 428_300, [11_000_000, 10_000_000], 285 * 1.1, { engines: 6 }),
  "proton-breeze-m-second-stage": liquid("ils-proton-guide", 11_000, 157_300, [2_400_000, 2_400_000], 327, { engines: 4 }),
  "proton-breeze-m-third-stage": liquid("ils-proton-guide", 3_500, 46_562, [614_000, 614_000], 325),
  "proton-breeze-m-fourth-stage": liquid("ils-proton-guide", 2_500, 19_800, [19_620, 19_620], 326),
  "vega-c-vega-c-first-stage": solid("avio-vega-c", 11_200, 141_400, 280, 134),
  "vega-c-vega-c-second-stage": solid("avio-vega-c", 3_230, 36_100, 292.2, 99.8),
  "vega-c-vega-c-third-stage": solid("avio-vega-c", 929, 10_500, 294.8, 119.2),
  "vega-c-vega-c-fourth-stage": liquid("avio-vega-c", 695, 737, [2_470, 2_470], 316.3),
  "pegasus-pegasus-xl-first-stage": solid("northrop-grumman-pegasus-guide", 1_369, 15_014, 2_846 / 9.80665, 68.6),
  "pegasus-pegasus-xl-second-stage": solid("northrop-grumman-pegasus-guide", 416, 3_925, 2_838 / 9.80665, 69.4),
  "pegasus-pegasus-xl-third-stage": solid("northrop-grumman-pegasus-guide", 126, 770, 2_817 / 9.80665, 68.5),
  "h2b-h2b-first-stage": liquid("jaxa-h2b", 24_200, 177_800, [2_196_000, 2_196_000 * 0.74], 440, { engines: 2, about: SEA_HYDROGEN }),
  "h2b-h2b-side": H2A_SIDE,
  "h2b-h2b-second-stage": liquid("jaxa-h2b", 3_400, 16_600, [137_000, 137_000], 448),
  "h2a-202-first-stage": liquid("jaxa-h2a-pamphlet", 13_800, 101_100, [1_098_000, 1_098_000 * 0.74], 440, { about: `Its mass without propellant is not given: taken as the same part of its propellant as the H-IIB's, 24.2 of 177.8 t. ${SEA_HYDROGEN}` }),
  "h2a-202-side": H2A_SIDE,
  "h2a-202-second-stage": liquid("jaxa-h2a-pamphlet", 3_400, 16_900, [137_000, 137_000], 447, { about: "Its mass without propellant is not given: taken as that of the H-IIB's second stage, which has the same engine." }),
  "h3-22s-first-stage": liquid("wikipedia-h3", 15_000, 226_000, [2_942_000, 2_942_000 * 0.74], 425, { engines: 2, about: SEA_HYDROGEN }),
  "h3-22s-side": solid("jaxa-h3-srb", 8_700, 66_800, 283.6, 110),
  "h3-22s-second-stage": liquid("wikipedia-h3", 3_400, 24_600, [137_000, 137_000], 448),
  "h3-24l-first-stage": liquid("wikipedia-h3", 15_000, 226_000, [2_942_000, 2_942_000 * 0.74], 425, { engines: 2, about: SEA_HYDROGEN }),
  "h3-24l-side": solid("jaxa-h3-srb", 8_700, 66_800, 283.6, 110),
  "h3-24l-second-stage": liquid("wikipedia-h3", 3_400, 24_600, [137_000, 137_000], 448),
  "delta-ii-7925-95-first-stage": liquid("wikipedia-delta-ii", 5_680, 96_120, [1_054_000, 1_054_000 * 0.92], 302, { about: "Its thrust at sea level is not given: taken as 0.92 of that in space, as the Falcon 9's and the Atlas V's are." }),
  // 499.2 kN for 64 s
  "delta-ii-7925-95-side": solid("wikipedia-delta-ii", 1_315, 11_765, (499_200 * 64) / 11_765 / 9.80665, 64),
  "delta-ii-7925-95-second-stage": liquid("wikipedia-delta-ii", 950, 6_004, [43_600, 43_600], 319),
  "delta-ii-7925-95-third-stage": solid("ula-delta-ii-guide", 213, 2_010, 286, 87, { about: "Its mass without propellant is not given: taken as the same part of its propellant as the Orion 50 XL's, another solid upper stage." }),
  "antares-230-first-stage": liquid("wikipedia-antares", 20_600, 242_000, [(3_844_000 * 339.2) / 311.9, 3_844_000], 339.2, { engines: 2 }),
  "antares-230-second-stage": solid("wikipedia-antares", 2_100, 24_200, 294.8, (24_200 * 294.8 * 9.80665) / 474_000, { about: "Its specific impulse is not given: taken as the Zefiro 9's, another solid upper stage." }),
  "starship-v1-flight1-booster": liquid("wikipedia-starship", 275_000, 3_250_000, [(7_500 * TF * 347) / 327, 7_500 * TF], 347, { engines: 33 }),
  "starship-v1-booster": liquid("wikipedia-starship", 275_000, 3_250_000, [(7_500 * TF * 347) / 327, 7_500 * TF], 347, { engines: 33 }),
  "starship-v2-booster": liquid("wikipedia-starship", 275_000, 3_250_000, [(7_500 * TF * 347) / 327, 7_500 * TF], 347, { engines: 33 }),
  // three engines for the air at 347 s and three for space at 380 s
  "starship-v1-ship": liquid("wikipedia-starship", 100_000, 1_200_000, [1_250 * TF, 1_250 * TF], 363.5, { engines: 6 }),
  "starship-v1-flight1-ship": liquid("wikipedia-starship", 100_000, 1_200_000, [1_250 * TF, 1_250 * TF], 363.5, { engines: 6 }),
  "starship-v2-ship": liquid("wikipedia-starship", 85_000, 1_500_000, [1_400 * TF, 1_400 * TF], 363.5, { engines: 6 }),
};

/** Of the boosters beside a rocket, how many are lit in flight and when, seconds. The guide of the Delta II says that three wait until the first six have burned out. */
export const LATER: Readonly<Record<string, { count: number; at: number }>> = { "delta-ii-7925-95-side": { count: 3, at: 65.5 } };

/** What stands over the last stage and is not a stage: kilograms, and whether it leaves with the fairing, once the air is thin. */
export const TOPS: Readonly<Record<string, { mass: Figure; leaves?: true }>> = {
  "falcon-9-ft-fairing": { mass: SHELLS, leaves: true },
  "falcon-9-block-5-fairing": { mass: SHELLS, leaves: true },
  "falcon-heavy-falcon-heavy-shells": { mass: SHELLS, leaves: true },
  "falcon-1-falcon-1-fairing": { mass: figure(320 * LB, "spacex-falcon-1-guide"), leaves: true },
  "falcon-1-falcon-1e-fairing": { mass: figure(300 * LB, "spacex-falcon-1-guide"), leaves: true },
  "atlas-v-401-fairing": { mass: figure(2_127, "ula-atlas-v-guide"), leaves: true },
  "h2b-h2b-fairing": { mass: figure(3_200, "jaxa-h2b"), leaves: true },
  // with the escape tower
  "soyuz-soyuz-fg-fairing": { mass: figure(4_500, "nasa-expedition-12"), leaves: true },
  "soyuz-soyuz-fg-escape-tower": { mass: figure(0, "nasa-expedition-12"), leaves: true },
  "saturn-v-saturn-v-adapter": { mass: figure(3_900 * LB, "nasa-apollo4-presskit") },
  "saturn-v-saturn-v-service-module": { mass: figure(55_000 * LB, "nasa-apollo4-presskit") },
  "saturn-v-saturn-v-capsule": { mass: figure(12_000 * LB, "nasa-apollo4-presskit") },
  "saturn-v-saturn-v-escape-tower": { mass: figure(8_200 * LB, "nasa-apollo4-presskit"), leaves: true },
  "saturn-ib-skylab-adapter": { mass: figure(3_900 * LB, "nasa-apollo4-presskit") },
  "saturn-ib-skylab-service-module": { mass: figure(17_500 * LB, "nasa-saturn-ib-manual") },
  "saturn-ib-skylab-capsule": { mass: figure(13_500 * LB, "nasa-saturn-ib-manual") },
  "saturn-ib-skylab-escape-tower": { mass: figure(8_200 * LB, "nasa-apollo4-presskit"), leaves: true },
  // the whole ship is 27,600 pounds; the capsule with a crew 21,200
  "dragon-dragon-2-capsule": { mass: figure(21_200 * LB, "wikipedia-dragon-2") },
  "dragon-dragon-2-trunk": { mass: figure(6_400 * LB, "wikipedia-dragon-2", "The ship at launch, 27,600 pounds, less the capsule's 21,200.") },
  "dragon-dragon-1-capsule": { mass: figure(4_201, "wikipedia-dragon-1") },
  "dragon-dragon-1-trunk": { mass: figure(0, "wikipedia-dragon-1") },
};

/** Kilograms for each square metre of a fairing's side: the Falcon 9's 1,700 kg on 214 square metres is 8, the Atlas V's 2,127 kg on 158 is 13. */
export const FAIRING_SHEET = 11;
/** The same for a ring between two stages, from the Atlas V's: 947 kg on about 54 square metres. */
export const RING_SHEET = 18;

/** Why a rocket cannot be flown yet, by its foot. What is not here simply has no published figures for a stage. */
export const UNFLOWN: Readonly<Record<string, "shape" | "single">> = {
  "fleet-parasol": "shape",
  "space-shuttle": "shape",
  "ariane-6": "shape",
  "jupiter-c": "shape",
  "atlas-lv-3b": "shape",
  "mercury-redstone": "single",
  "new-shepard": "single",
};
