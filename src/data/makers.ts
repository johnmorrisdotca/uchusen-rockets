// Whose each rocket is, as its own article's infobox and first lines say, read 2026-11-02. `maker` is how the demo groups them; `by` says what the source says, with the companies that built it where it names them. The sites have no maker here: a blank, not a guess.
import { blank, type Figure } from "./types.ts";

/**
 * The groups the demo lists rockets under, by id, with the name shown for each.
 *
 * @example
 * ```ts
 * import { MAKERS } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(MAKERS.spacex, Object.keys(MAKERS).length);
 * ```
 */
export const MAKERS = { spacex: "SpaceX", nasa: "NASA", "blue-origin": "Blue Origin", "rocket-lab": "Rocket Lab", ula: "United Launch Alliance", "northrop-grumman": "Northrop Grumman", firefly: "Firefly Aerospace", boeing: "Boeing", sierra: "Sierra Space", europe: "Europe", japan: "Japan", russia: "Russia", "us-army": "US Army", "us-navy": "US Navy", ussr: "USSR", china: "China", india: "India", fleet: "SPX", sites: "Sites", "cruise-ships": "Cruise ships" } as const;
/**
 * The id of a group in `MAKERS`.
 *
 * @example
 * ```ts
 * import type { MakerId } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const maker: MakerId = "nasa";
 * console.log(maker);
 * ```
 */
export type MakerId = keyof typeof MAKERS;

export interface MadeBy {
  maker: MakerId;
  madeBy: Figure<string>;
}

const SITE: MadeBy = { maker: "sites", madeBy: blank("A place or a ship, not a vehicle: its maker is not read here.") };

export const MADE_BY: Readonly<Record<string, MadeBy>> = {
  starship: { maker: "spacex", madeBy: { value: "SpaceX", source: "wikipedia-starship" } },
  "falcon-9": { maker: "spacex", madeBy: { value: "SpaceX", source: "wikipedia-falcon-9" } },
  "falcon-heavy": { maker: "spacex", madeBy: { value: "SpaceX", source: "wikipedia-falcon-heavy" } },
  dragon: { maker: "spacex", madeBy: { value: "SpaceX", source: "wikipedia-dragon-2" } },
  grasshopper: { maker: "spacex", madeBy: { value: "SpaceX", source: "wikipedia-grasshopper" } },
  "falcon-1": { maker: "spacex", madeBy: { value: "SpaceX", source: "wikipedia-falcon-1" } },
  "saturn-v": { maker: "nasa", madeBy: { value: "Developed by NASA; built by Boeing, North American and Douglas", source: "wikipedia-saturn-v" } },
  "space-shuttle": { maker: "nasa", madeBy: { value: "Operated by NASA; built by United Space Alliance, Thiokol and Alliant Techsystems, Lockheed Martin and Martin Marietta, Boeing and Rockwell", source: "wikipedia-space-shuttle" } },
  sls: { maker: "nasa", madeBy: { value: "Used by NASA; built by Aerojet Rocketdyne, Boeing, Northrop Grumman and United Launch Alliance", source: "wikipedia-sls" } },
  "new-glenn": { maker: "blue-origin", madeBy: { value: "Blue Origin", source: "wikipedia-new-glenn" } },
  "vulcan-centaur": { maker: "ula", madeBy: { value: "United Launch Alliance", source: "ula-vulcan-guide" } },
  "ariane-6": { maker: "europe", madeBy: { value: "ArianeGroup", source: "arianegroup-ariane-6" } },
  "ariane-5": { maker: "europe", madeBy: { value: "ArianeGroup", source: "wikipedia-ariane-5" } },
  n1: { maker: "ussr", madeBy: { value: "OKB-1", source: "wikipedia-n1", note: "The infobox's manufacturer." } },
  "titan-ii-glv": { maker: "nasa", madeBy: { value: "Martin", source: "wikipedia-titan-ii-glv", note: "The infobox links the name to the Glenn L. Martin Company. The article's text says Martin-Marietta assembled the rockets in Baltimore, for NASA's Gemini missions." } },
  "atlas-v": { maker: "ula", madeBy: { value: "United Launch Alliance", source: "ula-atlas-v-guide" } },
  "delta-iv-heavy": { maker: "ula", madeBy: { value: "United Launch Alliance", source: "wikipedia-delta-iv-heavy" } },
  h3: { maker: "japan", madeBy: { value: "Mitsubishi Heavy Industries", source: "wikipedia-h3" } },
  "long-march-5": { maker: "china", madeBy: { value: "CALT", source: "wikipedia-long-march-5", note: "The infobox links that short name to the China Academy of Launch Vehicle Technology." } },
  electron: { maker: "rocket-lab", madeBy: { value: "Rocket Lab", source: "rocketlab-electron-guide" } },
  "saturn-ib": { maker: "nasa", madeBy: { value: "NASA; its stages built by Chrysler and McDonnell Douglas", source: "nasa-saturn-ib-manual" } },
  "new-shepard": { maker: "blue-origin", madeBy: { value: "Blue Origin", source: "wikipedia-new-shepard" } },
  "atlas-lv-3b": { maker: "nasa", madeBy: { value: "Convair", source: "wikipedia-atlas-lv-3b", note: "Listed under NASA, whose Mercury flights it made." } },
  "vostok-k": { maker: "ussr", madeBy: { value: "OKB-1", source: "wikipedia-vostok-k", note: "The infobox's manufacturer." } },
  proton: { maker: "russia", madeBy: { value: "Khrunichev Center", source: "wikipedia-proton-m" } },
  energia: { maker: "ussr", madeBy: { value: "NPO Energia", source: "wikipedia-energia", note: "The infobox's manufacturer." } },
  "long-march-2f": { maker: "china", madeBy: { value: "China Academy of Launch Vehicle Technology", source: "wikipedia-long-march-2f" } },
  h2a: { maker: "japan", madeBy: { value: "Mitsubishi Heavy Industries", source: "wikipedia-h2a" } },
  h2b: { maker: "japan", madeBy: { value: "Mitsubishi Heavy Industries", source: "wikipedia-h2b", note: "The article: JAXA and Mitsubishi Heavy Industries developed it together, and Mitsubishi Heavy Industries made it." } },
  "delta-ii": { maker: "ula", madeBy: { value: "McDonnell Douglas, then Boeing, then United Launch Alliance", source: "wikipedia-delta-ii", note: "The infobox gives each maker's years: 1989 to 1997, 1997 to 2006 and 2006 to 2018." } },
  lvm3: { maker: "india", madeBy: { value: "ISRO", source: "wikipedia-lvm3" } },
  pslv: { maker: "india", madeBy: { value: "ISRO", source: "wikipedia-pslv" } },
  "vega-c": { maker: "europe", madeBy: { value: "Avio", source: "wikipedia-vega-c" } },
  antares: { maker: "northrop-grumman", madeBy: { value: "Orbital Sciences, then Orbital ATK, then Northrop Grumman", source: "wikipedia-antares", note: "The infobox gives each maker's years, and the makers of the first stage." } },
  "firefly-alpha": { maker: "firefly", madeBy: { value: "Firefly Aerospace", source: "firefly-alpha-guide" } },
  pegasus: { maker: "northrop-grumman", madeBy: { value: "Orbital Sciences, then Orbital ATK, then Northrop Grumman", source: "wikipedia-pegasus", note: "The infobox gives each maker." } },
  neutron: { maker: "rocket-lab", madeBy: { value: "Rocket Lab", source: "wikipedia-neutron" } },
  "long-march-3b": { maker: "china", madeBy: { value: "China Academy of Launch Vehicle Technology", source: "wikipedia-long-march-3b" } },
  soyuz: { maker: "russia", madeBy: { value: "RKTs Progress, Russia", source: "wikipedia-soyuz-2" } },
  "lunar-module": { maker: "nasa", madeBy: { value: "Operated by NASA; built by Grumman", source: "wikipedia-lunar-module" } },
  "apollo-soyuz": { maker: "nasa", madeBy: { value: "Operated by NASA and the Soviet space program; Apollo built by North American Rockwell, Soyuz by NPO Energia", source: "wikipedia-apollo-soyuz" } },
  gemini: { maker: "nasa", madeBy: { value: "NASA; its capsule built by McDonnell Aircraft", source: "wikipedia-gemini" } },
  mercury: { maker: "nasa", madeBy: { value: "NASA; built by McDonnell Aircraft", source: "wikipedia-mercury" } },
  "mercury-redstone": { maker: "nasa", madeBy: { value: "Chrysler Corporation", source: "wikipedia-mercury-redstone" } },
  "jupiter-c": { maker: "us-army", madeBy: { value: "Designed by the US Army Ballistic Missile Agency; built by Chrysler", source: "wikipedia-jupiter-c" } },
  iss: { maker: "nasa", madeBy: { value: "Its US segment built by NASA, ESA, JAXA and CSA, its Russian segment developed by Roscosmos", source: "wikipedia-iss" } },
  roadster: { maker: "spacex", madeBy: { value: "Launched by SpaceX on Falcon Heavy's test flight", source: "wikipedia-roadster-in-space" } },
  hubble: { maker: "nasa", madeBy: { value: "NASA's Great Observatories program; operated by STScI; built by Lockheed Martin and Perkin-Elmer", source: "wikipedia-hubble" } },
  tiangong: { maker: "china", madeBy: { value: "China Manned Space Agency; its modules built by the China Academy of Space Technology", source: "wikipedia-tiangong" } },
  voyager: { maker: "nasa", madeBy: { value: "NASA", source: "nasa-voyager" } },
  juno: { maker: "nasa", madeBy: { value: "NASA", source: "nasa-juno" } },
  jwst: { maker: "nasa", madeBy: { value: "NASA", source: "nasa-webb-fact-sheet" } },
  roman: { maker: "nasa", madeBy: { value: "NASA", source: "nasa-roman-faq" } },
  "parker-solar-probe": { maker: "nasa", madeBy: { value: "NASA", source: "nasa-parker-press-kit" } },
  "new-horizons": { maker: "nasa", madeBy: { value: "NASA; built by the Johns Hopkins University Applied Physics Laboratory", source: "nasa-new-horizons" } },
  cassini: { maker: "nasa", madeBy: { value: "NASA", source: "nasa-cassini" } },
  galileo: { maker: "nasa", madeBy: { value: "NASA", source: "nasa-galileo" } },
  pioneer: { maker: "nasa", madeBy: { value: "NASA", source: "nasa-pioneer-10" } },
  "europa-clipper": { maker: "nasa", madeBy: { value: "NASA", source: "nasa-europa-clipper" } },
  "viking-lander": { maker: "nasa", madeBy: { value: "NASA", source: "nasa-viking-spacecraft", note: "NASA's Viking mission page. One model for both landers." } },
  crawler: { maker: "nasa", madeBy: { value: "NASA", source: "nasa-the-crawlers", note: "NASA's crawlers page. One model for both transporters." } },
  agena: { maker: "nasa", madeBy: { value: "NASA", source: "nasa-early-years", note: "NASA's early-years summary, the Agena-D target vehicle chosen for Gemini." } },
  "freedom-7": { maker: "nasa", madeBy: { value: "NASA", source: "nasa-early-years", note: "NASA's early-years summary, the Mercury capsule flown as Freedom 7." } },
  starlink: { maker: "spacex", madeBy: { value: "Space Exploration Holdings, LLC", source: "spacex-gen2-dimensions", note: "The filer of the sizes' letter, the operator's company." } },
  lageos: { maker: "nasa", madeBy: { value: "NASA", source: "nasa-lageos", note: "NASA's own mission page for LAGEOS, as for the other NASA craft here: it says the satellites are NASA's and does not say who built them." } },
  "vanguard-1": { maker: "us-navy", madeBy: { value: "Naval Research Laboratory", source: "wikipedia-vanguard-1", note: "The article names the United States Naval Research Laboratory as the satellite's builder under Project Vanguard." } },
  "explorer-1": { maker: "nasa", madeBy: { value: "Jet Propulsion Laboratory", source: "wikipedia-explorer-1", note: "The article's infobox names the Jet Propulsion Laboratory as the manufacturer; NASA's fast-facts page is NASA's own page for the mission." } },
  skylab: { maker: "nasa", madeBy: { value: "NASA", source: "nasa-nssdca-skylab", note: "NASA's catalogue page names NASA's Office of Manned Space Flight as the funding agency. The contractors are not recorded here." } },
  mir: { maker: "ussr", madeBy: { value: "USSR", source: "nasa-sp-4225", note: "NASA SP-4225 records the 1986 launch and, writing in 1995, calls the station the centre of the Russian manned space program. It names no design bureau for the base block." } },
  "tiangong-1": { maker: "china", madeBy: { value: "CASTC", source: "space40-2011-053a", note: "The catalogue names China Aerospace Science and Technology Corp. and the China Research Institute of Space Technology as the manufacturers, and the China Manned Space Flight Engineering Office as an operator." } },
  orion: { maker: "nasa", madeBy: { value: "NASA; its crew module built by Lockheed Martin, its service module supplied by ESA and built by Airbus", source: "nasa-orion-guide" } },
  starliner: { maker: "boeing", madeBy: { value: "Boeing", source: "boeing-starliner-notebook" } },
  "soyuz-ms": { maker: "russia", madeBy: { value: "RSC Energia, for Roscosmos", source: "nasa-iss-guide-2015" } },
  "progress-ms": { maker: "russia", madeBy: { value: "RSC Energia, for Roscosmos", source: "nasa-iss-guide-2015" } },
  htv: { maker: "japan", madeBy: { value: "JAXA", source: "jaxa-htv1-press-kit" } },
  "htv-x": { maker: "japan", madeBy: { value: "Mitsubishi Heavy Industries (the cabin) and Mitsubishi Electric (the service module), for JAXA", source: "jaxa-htv-x1-briefing" } },
  atv: { maker: "europe", madeBy: { value: "European industry, for ESA", source: "esa-atv-jules-verne" } },
  cygnus: { maker: "northrop-grumman", madeBy: { value: "Northrop Grumman; its cargo module built by Thales Alenia Space", source: "northrop-cygnus-fact-sheet" } },
  "dream-chaser": { maker: "sierra", madeBy: { value: "Sierra Space", source: "nasa-dream-chaser" } },
  shenzhou: { maker: "china", madeBy: { value: "China Academy of Space Technology", source: "space40-2011-063a" } },
  tianzhou: { maker: "china", madeBy: { value: "China Academy of Space Technology", source: "cgwic-tianzhou-1" } },
  "x-37b": { maker: "boeing", madeBy: { value: "Boeing", source: "dvids-x-37b" } },
  buran: { maker: "ussr", madeBy: { value: "NPO Molniya", source: "russianspaceweb-buran", note: "It developed the orbiter's body." } },
  surveyor: { maker: "nasa", madeBy: { value: "Hughes Aircraft, for NASA", source: "hughes-surveyor-a21a" } },
  "luna-9": { maker: "ussr", madeBy: { value: "OKB-1 and the Lavochkin plant", source: "rostec-luna-9" } },
  "lunokhod-1": { maker: "ussr", madeBy: { value: "The Lavochkin plant, with VNIItransmash for the chassis", source: "rg-lunokhod-1" } },
  "change-5": { maker: "china", madeBy: { value: "China Academy of Space Technology", source: "eoportal-change-5" } },
  vikram: { maker: "india", madeBy: { value: "ISRO", source: "isro-chandrayaan-3" } },
  slim: { maker: "japan", madeBy: { value: "JAXA", source: "jaxa-slim" } },
  "blue-moon-mark-1": { maker: "blue-origin", madeBy: { value: "Blue Origin", source: "blue-origin-blue-moon-mark-1" } },
  "starship-hls": { maker: "spacex", madeBy: { value: "SpaceX, for NASA", source: "nasa-hls-2028" } },
  "sputnik-1": { maker: "ussr", madeBy: { value: "USSR", source: "nasa-history-sputnik-chronology", note: "NASA's chronology lists Sputnik 1 as a launch of the USSR. It names no design bureau." } },
  "fleet-ship-01": { maker: "fleet", madeBy: { value: "SPX", source: "uchusen-design" } },
  "fleet-atc": { maker: "fleet", madeBy: { value: "SPX", source: "uchusen-design" } },
  "fleet-drone": { maker: "fleet", madeBy: { value: "SPX", source: "uchusen-design" } },
  "fleet-kyotori": { maker: "fleet", madeBy: { value: "SPX", source: "uchusen-design" } },
  "fleet-parasol": { maker: "fleet", madeBy: { value: "SPX", source: "uchusen-design" } },
  "fleet-ship-03": { maker: "fleet", madeBy: { value: "SPX", source: "uchusen-design" } },
  "fleet-ship-ariake": { maker: "fleet", madeBy: { value: "SPX", source: "uchusen-design" } },
  "fleet-kit": { maker: "fleet", madeBy: { value: "SPX", source: "uchusen-design" } },
  "fleet-02": { maker: "fleet", madeBy: { value: "SPX", source: "uchusen-fleet-ship-02", note: "The first hull." } },
  "fleet-02-original": { maker: "fleet", madeBy: { value: "SPX", source: "uchusen-fleet-ship-02", note: "The first hull, opened by address." } },
  "fleet-kaminari": { maker: "fleet", madeBy: { value: "SPX", source: "uchusen-fleet-kaminari-concepts", note: "The Quiver hull." } },
  "fleet-emiake": { maker: "fleet", madeBy: { value: "SPX", source: "uchusen-fleet-kaminari-concepts", note: "The keel hull." } },
  "fleet-romaryu": { maker: "fleet", madeBy: { value: "SPX", source: "uchusen-fleet-kaminari-concepts", note: "The carrier hull." } },
  droneship: SITE,
  "recovery-ship": SITE,
  "china-recovery-ship": SITE,
  "landing-zone": SITE,
  "launch-tower": SITE,
  starbase: SITE,
  "cruise-ship": { maker: "cruise-ships", madeBy: { value: "Meyer Turku, Finland", source: "wikipedia-icon-of-the-seas", note: "Her sisters' articles name the same yard." } },
};
