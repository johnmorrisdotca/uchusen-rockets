// Every source a figure may name. Plain facts are taken from these, and each figure says which one it came from. `read` is how this project read it: "direct" means the page itself, "search" that only
// a search engine's quote of it could be read, and "cited" that it is known through another source's citation.

/**
 * A source of a figure: its title, publisher and address, the date on it where it has one, how it was read (directly, by search or cited) and its licence.
 *
 * @example
 * ```ts
 * import { SOURCES, type Source } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const source: Source = SOURCES["wikipedia-starship"];
 * console.log(source.publisher, source.read);
 * ```
 */
export interface Source {
  title: string;
  publisher: string;
  url: string;
  /** The date on the source, when it has one. */
  date?: string;
  read: "direct" | "search" | "cited";
  licence?: string;
}

/**
 * Every source a figure can name, by id. A figure carries only an id; look the id up here for the page it came from.
 *
 * @example
 * ```ts
 * import { SOURCES } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(Object.keys(SOURCES).length > 20, SOURCES["wikipedia-starship"].url);
 * ```
 */
export const SOURCES = {
  "uchusen-design": { title: "The SPX fleet of this package: original ships and modules, drawn by its own code", publisher: "SPX", url: "https://github.com/johnmorrisdotca/uchusen-rockets", date: "2026-11-04", read: "direct", licence: "MIT" },
  "wikipedia-starship": { title: "SpaceX Starship (the block table and infobox, read as raw wikitext)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/SpaceX_Starship", date: "2026-10-31", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-super-heavy": { title: "SpaceX Super Heavy", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/SpaceX_Super_Heavy", date: "2026-10-31", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-ship": { title: "SpaceX Starship (spacecraft)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/SpaceX_Starship_(spacecraft)", date: "2026-10-31", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-flight-1": { title: "Starship flight test 1", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Starship_flight_test_1", date: "2026-10-31", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-launches": { title: "List of Starship launches (dates in UTC)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/List_of_Starship_launches", date: "2026-10-31", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-raptor": { title: "SpaceX Raptor", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/SpaceX_Raptor", date: "2026-10-31", read: "direct", licence: "CC BY-SA 4.0" },
  "spacex-starship": { title: "Starship (vehicle page)", publisher: "SpaceX", url: "https://www.spacex.com/vehicles/starship", date: "2026-11-26", read: "direct" },
  "spacex-next-gen-starship": { title: "Starship Update, Future Starship slide (frame reproduced by The Universe Space Tech)", publisher: "SpaceX", url: "https://universemagazine.com/wp-content/uploads/2025/05/gsjsrunwsaa7z71-1536x848.jpg", date: "2025-05-29", read: "direct" },
  "faa-starship-flight-1": { title: "Written Re-Evaluation of the 2022 PEA for Starship/Super Heavy, Appendix A", publisher: "Federal Aviation Administration", url: "https://www.faa.gov/sites/faa.gov/files/20230414_Starship_ReEvaluationEA.pdf#page=57", date: "2023-04-14", read: "direct" },
  "nsf-block3": { title: "The Future of the Starship Program, Block 3 and Mars", publisher: "NASASpaceflight", url: "https://www.nasaspaceflight.com/2025/05/future-starship-block-3-mars/", date: "2025-05-30", read: "cited" },
  "ars-2024": { title: "Elon Musk just gave another Mars speech", publisher: "Ars Technica", url: "https://arstechnica.com/space/2024/04/elon-musk-just-gave-another-mars-speech-this-time-the-vision-seems-tangible/", date: "2024-04-08", read: "cited" },
  "satnews-v3": { title: "SpaceX Debuts Starship V3", publisher: "SatNews", url: "https://satnews.com/2026/05/14/spacex-debuts-starship-v3-redefining-heavy-lift-launch-capability/", date: "2026-05-14", read: "direct" },
  "gunter": { title: "Starship (Super Heavy Starship, BFR, Big Falcon Rocket)", publisher: "Gunter's Space Page", url: "https://space.skyrocket.de/doc_lau/super-heavy-starship.htm", date: "2026-10-31", read: "direct" },
  "newspace-v1-v4": { title: "SpaceX Starship from V1 to V4", publisher: "New Space Economy", url: "https://newspaceeconomy.ca/2026/05/28/spacex-starship-from-v1-to-v4/", date: "2026-05-28", read: "direct" },
  "spacecom-mk1": { title: "SpaceX Finishes Assembling New Starship Prototype", publisher: "Space.com", url: "https://www.space.com/spacex-assembles-starship-mk1-photo.html", date: "2019-09", read: "search" },
  "r-spacex": { title: "SpaceX-API, docs/rockets/v4: its Falcon 9 row in query.md and its Falcon Heavy row in all.md", publisher: "r/SpaceX (Apache-2.0, archived 2024)", url: "https://github.com/r-spacex/SpaceX-API/tree/master/docs/rockets/v4", date: "2024-08-17", read: "direct", licence: "Apache-2.0" },
  "wikipedia-falcon-1": { title: "Falcon 1 (the infobox and the table of versions, read as raw wikitext)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Falcon_1", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "spacex-falcon-1-guide": { title: "Falcon 1 Launch Vehicle Payload User's Guide, Rev 7, as archived by the Internet Archive", publisher: "SpaceX", url: "https://web.archive.org/web/2012/http://www.georing.biz/usefull/Falcon1UsersGuide.pdf", date: "2008", read: "direct" },
  "wikipedia-falcon-9": { title: "Falcon 9", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Falcon_9", date: "2026-10-31", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-merlin": { title: "SpaceX Merlin (the engine infobox, read as raw wikitext)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/SpaceX_Merlin", date: "2026-11-01", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-dragon-1": { title: "SpaceX Dragon 1", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/SpaceX_Dragon_1", date: "2026-10-31", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-dragon-2": { title: "SpaceX Dragon 2", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/SpaceX_Dragon_2", date: "2026-10-31", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-grasshopper": { title: "SpaceX Grasshopper", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/SpaceX_Grasshopper", date: "2026-10-31", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-falcon-9-ft": { title: "Falcon 9 Full Thrust (the infobox and the section on Block 4, read as raw wikitext)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Falcon_9_Full_Thrust", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-falcon-9-block-5": { title: "Falcon 9 Block 5", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Falcon_9_Block_5", date: "2026-10-31", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-saturn-v": { title: "Saturn V (the infobox, read as raw wikitext)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Saturn_V", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "nasa-apollo4-presskit": { title: "NASA Release 67-275, First Saturn V flight test (Apollo 4)", publisher: "NASA", url: "https://ntrs.nasa.gov/citations/19670031260", date: "1967-11-02", read: "direct", licence: "Public domain (a US government work)" },
  "wikipedia-apollo-csm": { title: "Apollo command and service module", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Apollo_command_and_service_module", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-apollo-spacecraft": { title: "Apollo (spacecraft), the adapter's panels, and Saturn V instrument unit", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Apollo_(spacecraft)", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-f-1": { title: "Rocketdyne F-1 (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Rocketdyne_F-1", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-j-2": { title: "Rocketdyne J-2 (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Rocketdyne_J-2", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-space-shuttle": { title: "Space Shuttle (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Space_Shuttle", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "nasa-shuttle-news-1981": { title: "Space Shuttle News Reference (NTRS 19810022734)", publisher: "NASA", url: "https://ntrs.nasa.gov/citations/19810022734", date: "1981", read: "direct", licence: "Public domain (a US government work)" },
  "wikipedia-shuttle-tank": { title: "Space Shuttle external tank (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Space_Shuttle_external_tank", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "sfn-cassiope": { title: "The launch of the first Falcon 9 v1.1, with CASSIOPE (Spaceflight Now's live coverage, its status page)", publisher: "Spaceflight Now", url: "https://spaceflightnow.com/falcon9/006/cassiopestatus.html", date: "2013-09-29", read: "direct" },
  "sfn-abs-eutelsat": { title: "Mission events timeline for Falcon 9's launch for ABS and Eutelsat", publisher: "Spaceflight Now", url: "https://spaceflightnow.com/2016/06/14/mission-events-timeline-for-falcon-9s-launch-for-abs-and-eutelsat/", date: "2016-06-14", read: "direct" },
  "wikipedia-abs-2a": { title: "ABS-2A (its infobox: the rocket was a Falcon 9 Full Thrust)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/ABS-2A", date: "2026-11-03", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-be-4": { title: "Blue Origin BE-4 (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Blue_Origin_BE-4", date: "2026-11-03", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-be-3": { title: "Blue Origin BE-3 (the infobox, for the BE-3 and the BE-3U)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Blue_Origin_BE-3", date: "2026-11-03", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-rutherford": { title: "Rutherford (rocket engine) (the infobox and the lead)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Rutherford_(rocket_engine)", date: "2026-11-03", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-rd-107": { title: "RD-107 (the infobox and its design section, for the RD-107 and the RD-108)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/RD-107", date: "2026-11-03", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-kestrel": { title: "SpaceX Kestrel (the infobox and the lead)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/SpaceX_Kestrel", date: "2026-11-03", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-sls-srb": { title: "Space Launch System Solid Rocket Booster (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Space_Launch_System_Solid_Rocket_Booster", date: "2026-11-03", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-shuttle-srb": { title: "Space Shuttle Solid Rocket Booster (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Space_Shuttle_Solid_Rocket_Booster", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-rs-25": { title: "RS-25 (the infobox and the nozzle's sizes)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/RS-25", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-sls": { title: "Space Launch System (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Space_Launch_System", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "nasa-sls-fact-2024": { title: "Space Launch System fact sheet, October 2024", publisher: "NASA", url: "https://www.nasa.gov/wp-content/uploads/2024/10/sls-4960-sls-fact-sheet-oct2024-508.pdf", date: "2024-10", read: "direct", licence: "Public domain (a US government work)" },
  "wikipedia-orion": { title: "Orion (spacecraft) (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Orion_(spacecraft)", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "nasa-orion-guide": { title: "Orion reference guide (crew module quick facts: 11 feet by 16.5 feet)", publisher: "NASA", url: "https://www.nasa.gov/wp-content/uploads/2023/02/orion-reference-guide-111022.pdf", date: "2026-11-19", read: "direct", licence: "Public domain (a US government work)" },
  "nasa-orion-crew": { title: "Orion crew module (the heat shield is 16.5 feet across)", publisher: "NASA", url: "https://www.nasa.gov/reference/crew-module/", date: "2026-11-19", read: "direct", licence: "Public domain (a US government work)" },
  "wikipedia-esm": { title: "European Service Module", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/European_Service_Module", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-new-glenn": { title: "New Glenn (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/New_Glenn", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-electron": { title: "Rocket Lab Electron (the infobox and the fairing's size)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Rocket_Lab_Electron", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "rocketlab-electron-guide": { title: "Electron Payload User's Guide, version 8.0 (September 2025)", publisher: "Rocket Lab", url: "https://rocketlabcorp.com/assets/Rocket-Lab-Electron-Payload-User-Guide-8.0.pdf", date: "2025-09", read: "direct" },
  "wikipedia-soyuz-2": { title: "Soyuz-2 (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Soyuz-2", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-vulcan": { title: "Vulcan Centaur (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Vulcan_Centaur", date: "2026-11-12", read: "direct", licence: "CC BY-SA 4.0" },
  "ula-vulcan-guide": { title: "Vulcan Centaur User's Guide, October 2023", publisher: "United Launch Alliance", url: "https://www.ulalaunch.com/docs/default-source/rockets/2023_vulcan_user_guide.pdf", date: "2023-10", read: "direct" },
  "ula-about": { title: "About ULA", publisher: "United Launch Alliance", url: "https://www.ulalaunch.com/about", date: "2026-11-19", read: "direct" },
  "wikipedia-ariane-5": { title: "Ariane 5 (the infobox, the stage infoboxes and the text, read as raw wikitext)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Ariane_5", date: "2026-11-18", read: "direct", licence: "CC BY-SA 4.0" },
  "russianspaceweb-n1": { title: "N1: the pages of its five blocks (Block A, B, V, G, D: Length, Maximum diameter and Propulsion; Block D: its structural diameter) and the overview of the N1 family", publisher: "RussianSpaceWeb.com (Anatoly Zak)", url: "https://www.russianspaceweb.com/n1.html", date: "2026-11-18", read: "direct" },
  "russianspaceweb-n1-shroud": { title: "The payload fairing of the N1-L3: its maximum diameter, its cone and cylinder, and what it covers", publisher: "RussianSpaceWeb.com (Anatoly Zak)", url: "https://www.russianspaceweb.com/l3-fairing.html", date: "2026-12-23", read: "direct" },
  "wikipedia-n1": { title: "N1 (rocket) (the infobox: height 105.3 m, citing RSC Energia's N1-L3 components page; its manufacturer, country, engines and first launch)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/N1_(rocket)", date: "2026-11-18", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-blok-d": { title: "Blok D (the infobox, 6.28 m long and 3.70 m across, and the text, 5.70 m)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Blok_D", date: "2026-11-18", read: "direct", licence: "CC BY-SA 4.0" },
  "nasa-gemini-iv-report": { title: "Gemini Program Mission Report: Gemini IV, figure 3-1 (GLV-4 and spacecraft 4 relationships: the stations of the launch vehicle in inches)", publisher: "NASA (NTRS 19670095754)", url: "https://ntrs.nasa.gov/citations/19670095754", date: "1965", read: "direct", licence: "Public domain (a US government work)" },
  "wikipedia-titan-ii-glv": { title: "Titan II GLV (the infobox: height 109 ft; its manufacturer, country, engines and first launch)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Titan_II_GLV", date: "2026-11-18", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-ariane-6": { title: "Ariane 6", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Ariane_6", date: "2026-11-13", read: "direct", licence: "CC BY-SA 4.0" },
  "arianespace-ariane-6-manual": { title: "Ariane 6 User's Manual, Issue 2 Revision 0 (February 2021)", publisher: "Arianespace", url: "https://www.arianespace.com/app/uploads/sites/4/2024/10/Mua-6_Issue-2_Revision-0_March-2021.pdf", date: "2021-02", read: "direct" },
  "arianegroup-ariane-6": { title: "Ariane 6 (the launcher page)", publisher: "ArianeGroup", url: "https://www.ariane.group/transport-spatial/ariane-6/", date: "2026-11-19", read: "direct" },
  "wikipedia-atlas-v": { title: "Atlas V", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Atlas_V", date: "2026-11-13", read: "direct", licence: "CC BY-SA 4.0" },
  "ula-atlas-v-guide": { title: "Atlas V Launch Services User's Guide, Revision 11 (March 2010)", publisher: "United Launch Alliance", url: "https://www.ulalaunch.com/docs/default-source/rockets/atlasvusersguide2010.pdf", date: "2010-03", read: "direct", licence: "Public domain (cleared for public release, OSR 10-S-0689)" },
  "wikipedia-delta-iv": { title: "Delta IV", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Delta_IV", date: "2026-11-13", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-delta-iv-heavy": { title: "Delta IV Heavy", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Delta_IV_Heavy", date: "2026-11-13", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-h3": { title: "H3", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/H3_(rocket)", date: "2026-11-13", read: "direct", licence: "CC BY-SA 4.0" },
  "jaxa-h3-specs": { title: "H3 specifications", publisher: "JAXA", url: "https://www.rocket.jaxa.jp/rocket/h3/system.html", date: "2026-11-19", read: "direct" },
  "jaxa-h3-srb": { title: "H3 SRB-3 (the specifications table, marked as the plan)", publisher: "JAXA", url: "https://www.rocket.jaxa.jp/rocket/h3/srb3.html", date: "2026-11-19", read: "direct" },
  "jaxa-h3-fairing": { title: "H3 payload fairing", publisher: "JAXA", url: "https://www.rocket.jaxa.jp/rocket/h3/faring.html", date: "2026-11-19", read: "direct" },
  "wikipedia-long-march-5": { title: "Long March 5", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Long_March_5", date: "2026-11-13", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-spacex": { title: "SpaceX (the infobox: its headquarters)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/SpaceX", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-nasa": { title: "NASA (the infobox and first lines: an agency of the United States government)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/NASA", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "nasa-about": { title: "About NASA (headquarters)", publisher: "NASA", url: "https://www.nasa.gov/about/", date: "2026-11-19", read: "direct", licence: "Public domain (a US government work)" },
  "wikipedia-blue-origin": { title: "Blue Origin (the infobox: its headquarters)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Blue_Origin", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-rocket-lab": { title: "Rocket Lab (the infobox: its headquarters and where it was founded)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Rocket_Lab", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-asds": { title: "Autonomous spaceport drone ship", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Autonomous_spaceport_drone_ship", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-lz": { title: "Landing Zones 1 and 2", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Landing_Zones_1_and_2", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-slc-4": { title: "Vandenberg Space Launch Complex 4", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Vandenberg_Space_Launch_Complex_4", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "faa-pea-2022": { title: "Final Programmatic Environmental Assessment for the SpaceX Starship/Super Heavy Launch Vehicle Program at the Boca Chica Launch Site", publisher: "Federal Aviation Administration", url: "https://www.faa.gov/sites/faa.gov/files/2022-06/PEA_for_SpaceX_Starship_Super_Heavy_at_Boca_Chica_FINAL.pdf", date: "2022-06", read: "direct" },
  "wikipedia-starbase": { title: "SpaceX Starbase", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/SpaceX_Starbase", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  openstreetmap: { title: "OpenStreetMap: named places at Starbase, read through its Overpass API", publisher: "OpenStreetMap contributors", url: "https://www.openstreetmap.org/copyright", date: "2026-11-02", read: "direct", licence: "ODbL 1.0" },
  "wikipedia-lunar-module": { title: "Apollo Lunar Module (the infobox and its specifications)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Apollo_Lunar_Module", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-apollo-soyuz": { title: "Apollo–Soyuz", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Apollo%E2%80%93Soyuz", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-soyuz-7k-tm": { title: "Soyuz 7K-TM (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Soyuz_7K-TM", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-gemini": { title: "Project Gemini", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Project_Gemini", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "nasa-early-years": { title: "The Early Years: Mercury to Apollo-Soyuz (information summary)", publisher: "NASA", url: "https://www.nasa.gov/wp-content/uploads/2015/03/167718main_early_years.pdf", date: "2026-11-19", read: "direct", licence: "Public domain (a US government work)" },
  "nasa-gemini-summary": { title: "Project Gemini, a technical summary (NTRS 19680016105)", publisher: "NASA", url: "https://ntrs.nasa.gov/citations/19680016105", date: "1968-06", read: "direct", licence: "Public domain (a US government work)" },
  "wikipedia-mercury": { title: "Mercury spacecraft", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Mercury_spacecraft", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-mercury-redstone": { title: "Mercury-Redstone Launch Vehicle", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Mercury-Redstone_Launch_Vehicle", date: "2026-11-13", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-jupiter-c": { title: "Jupiter-C (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Jupiter-C", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-iss": { title: "International Space Station (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/International_Space_Station", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-hubble": { title: "Hubble Space Telescope (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Hubble_Space_Telescope", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "nasa-hubble-about": { title: "About Hubble (the size table)", publisher: "NASA", url: "https://science.nasa.gov/mission/hubble/overview/about-hubble/", date: "2026-11-19", read: "direct", licence: "Public domain (a US government work)" },
  "nasa-hubble-design": { title: "Hubble design (the length and the width)", publisher: "NASA", url: "https://science.nasa.gov/mission/hubble/observatory/design/", date: "2026-11-19", read: "direct", licence: "Public domain (a US government work)" },
  "wikipedia-tiangong": { title: "Tiangong space station (the infobox and the module table)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Tiangong_space_station", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-tianhe": { title: "Tianhe core module (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Tianhe_core_module", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-wentian": { title: "Wentian module (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Wentian_module", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-mengtian": { title: "Mengtian module (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Mengtian", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-shenzhou": { title: "Shenzhou (spacecraft) (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Shenzhou_(spacecraft)", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-tianzhou": { title: "Tianzhou (spacecraft) (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Tianzhou_(spacecraft)", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-zarya": { title: "Zarya (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Zarya_(ISS_module)", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-unity": { title: "Unity (ISS module) (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Unity_(ISS_module)", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-zvezda": { title: "Zvezda (ISS module) (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Zvezda_(ISS_module)", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-destiny": { title: "Destiny (ISS module) (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Destiny_(ISS_module)", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-harmony": { title: "Harmony (ISS module) (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Harmony_(ISS_module)", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-columbus": { title: "Columbus (ISS module) (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Columbus_(ISS_module)", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-kibo": { title: "Kibo (ISS module) (the infobox and the parts' sections)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Kibo_(ISS_module)", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-truss": { title: "Integrated Truss Structure (the segment table and the solar array wings)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Integrated_Truss_Structure", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-quest": { title: "Quest Joint Airlock (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Quest_Joint_Airlock", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-roadster-in-space": { title: "The Roadster launched on Falcon Heavy's test flight (the infobox, and its background and trajectory sections)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Elon_Musk%27s_Tesla_Roadster", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-roadster-first-generation": { title: "The Roadster, first generation (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Tesla_Roadster_(first_generation)", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-roadster-second-generation": { title: "The Roadster, second generation (the infobox and its history)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Tesla_Roadster_(second_generation)", date: "2026-11-11", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-discovery": { title: "Space Shuttle Discovery (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Space_Shuttle_Discovery", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-falcon-heavy": { title: "Falcon Heavy", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Falcon_Heavy", date: "2026-10-31", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-flight-5": { title: "Starship flight test 5 (its flight timeline, read as raw wikitext)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Starship_flight_test_5", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-flight-7": { title: "Starship flight test 7 (its flight timeline, read as raw wikitext)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Starship_flight_test_7", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-flight-12": { title: "Starship flight test 12 (its flight timeline, read as raw wikitext)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Starship_flight_test_12", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-fh-test-flight": { title: "Falcon Heavy test flight (its timeline, read as raw wikitext)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Falcon_Heavy_test_flight", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-landing-tests": { title: "Falcon 9 first-stage landing tests", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Falcon_9_first-stage_landing_tests", date: "2026-11-02", read: "direct", licence: "CC BY-SA 4.0" },
  "sfn-crs-16": { title: "Launch timeline for SpaceX's 16th resupply launch to the space station", publisher: "Spaceflight Now", url: "https://spaceflightnow.com/2018/12/05/launch-timeline-for-spacexs-16th-resupply-launch-to-the-space-station/", date: "2018-12-05", read: "direct" },
  "sfn-starlink-2019": { title: "Timeline for Falcon 9 launch of Starlink satellites", publisher: "Spaceflight Now", url: "https://spaceflightnow.com/2019/11/11/launch-timeline-for-falcon-9-launch-of-starlink-satellites/", date: "2019-11-11", read: "direct" },
  "sfn-flight-23": { title: "Timeline for the Falcon 9 rocket's 23rd flight", publisher: "Spaceflight Now", url: "https://spaceflightnow.com/2016/04/07/timeline-for-the-falcon-9-rockets-23rd-flight/", date: "2016-04-07", read: "direct" },
  "wikipedia-falcon-9-v1-0": { title: "Falcon 9 v1.0 (the infobox)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Falcon_9_v1.0", date: "2026-11-03", read: "direct", licence: "CC BY-SA 4.0" },
  "sfn-cots1-timeline": { title: "Falcon 9/COTS 1 launch timeline", publisher: "Spaceflight Now", url: "https://spaceflightnow.com/falcon9/002/launchtimeline.html", date: "2010-12-06", read: "direct" },
  "sfn-cots1-presskit": { title: "SpaceX COTS Demo Flight 1 press kit (its mission timeline, page 7)", publisher: "SpaceX, as hosted by Spaceflight Now", url: "https://spaceflightnow.com/falcon9/002/cots1_presskit.pdf", date: "2026-11-03", read: "direct" },
  "sfn-flight-35": { title: "Timeline of SpaceX's 35th Falcon 9 launch", publisher: "Spaceflight Now", url: "https://spaceflightnow.com/?p=24998", date: "2017-05-31", read: "direct" },
  "uchusen-fleet-ship-02": { title: "ISV 加美鳴 Kaminari, SPX-207, the Interstellar Heavy Transport: an original SPX fleet design (docs/fleet/ship-02.md)", publisher: "The package's author, uchusen-rockets", url: "https://github.com/johnmorrisdotca/uchusen-rockets/blob/main/docs/fleet/ship-02.md", date: "2026-11-04", read: "direct", licence: "MIT" },
  "uchusen-fleet-kaminari-concepts": { title: "ISV 加美鳴 Kaminari, SPX-207, with ISV Emiake and ISV Romaryū (docs/fleet/kaminari-concepts.md)", publisher: "The package's author, uchusen-rockets", url: "https://github.com/johnmorrisdotca/uchusen-rockets/blob/main/docs/fleet/kaminari-concepts.md", date: "2026-11-04", read: "direct", licence: "MIT" },
  "nasa-voyager-spacecraft": { title: "Voyager spacecraft and launch dates", publisher: "NASA", url: "https://science.nasa.gov/mission/voyager/spacecraft/", date: "2026-12-06", read: "direct" },
  "nasa-voyager-faq": { title: "Voyager frequently asked questions (how big it is)", publisher: "NASA", url: "https://science.nasa.gov/mission/voyager/frequently-asked-questions/", date: "2026-11-12", read: "direct" },
  "nasa-voyager": { title: "Voyager", publisher: "NASA", url: "https://science.nasa.gov/mission/voyager/", date: "2026-11-12", read: "direct" },
  "nasa-juno": { title: "Juno", publisher: "NASA", url: "https://science.nasa.gov/mission/juno/", date: "2026-11-12", read: "direct" },
  "nasa-juno-arrays": { title: "Juno solar panel deployment test", publisher: "NASA", url: "https://science.nasa.gov/photojournal/juno-solar-panel-deployment-test/", date: "2010-09-13", read: "direct" },
  "nasa-webb-fact-sheet": { title: "James Webb Space Telescope fact sheet", publisher: "NASA", url: "https://science.nasa.gov/mission/webb/fact-sheet/", date: "2026-11-12", read: "direct" },
  "nasa-parker-mission": { title: "Parker Solar Probe mission", publisher: "NASA", url: "https://science.nasa.gov/mission/parker-solar-probe/", date: "2026-12-06", read: "direct" },
  "nasa-parker-press-kit": { title: "Parker Solar Probe press kit, August 2018", publisher: "NASA", url: "https://www.nasa.gov/wp-content/uploads/2018/02/parkersolarprobe_presskit_august2018_final.pdf", date: "2018-08", read: "direct" },
  "nasa-parker-shield": { title: "Parker Solar Probe Gets Its Revolutionary Heat Shield", publisher: "NASA", url: "https://www.nasa.gov/science-research/heliophysics/parker-solar-probe-gets-its-revolutionary-heat-shield/", date: "2017-09-25", read: "direct" },
  "nasa-cassini": { title: "Cassini", publisher: "NASA", url: "https://science.nasa.gov/mission/cassini/", date: "2026-11-12", read: "direct" },
  "nasa-cassini-sheet": { title: "Cassini-Huygens spacecraft sheet", publisher: "NASA", url: "https://solarsystem.nasa.gov/system/downloadable_items/1943_spacecraft.pdf", date: "2026-11-12", read: "direct" },
  "nasa-galileo": { title: "Galileo", publisher: "NASA", url: "https://science.nasa.gov/mission/galileo/", date: "2026-11-12", read: "direct" },
  "nasa-pioneer-10": { title: "Pioneer 10", publisher: "NASA", url: "https://science.nasa.gov/mission/pioneer-10/", date: "2026-11-12", read: "direct" },
  "nasa-pioneer-launch-record": { title: "NASA Pocket Statistics, Major Launch Record 1972 (GMT), p. B-71", publisher: "NASA", url: "https://ntrs.nasa.gov/citations/19920074895", date: "2026-12-06", read: "direct" },
  "nasa-pioneer-11": { title: "Pioneer 11", publisher: "NASA", url: "https://science.nasa.gov/mission/pioneer-11/", date: "2026-11-12", read: "direct" },
  "nasa-new-horizons": { title: "New Horizons", publisher: "NASA", url: "https://science.nasa.gov/mission/new-horizons/", date: "2026-11-12", read: "direct" },
  "nasa-new-horizons-press-kit": { title: "New Horizons launch press kit, January 2006 (the spacecraft's size)", publisher: "NASA", url: "https://pluto.jhuapl.edu/News-Center/Resources/Press-Kits/NHLaunchPressKit1_06.pdf", date: "2006-01", read: "direct" },
  "nasa-pioneer-record": { title: "Pioneer 10 spacecraft details", publisher: "NASA", url: "https://web.archive.org/web/20100624002543/http://nssdc.gsfc.nasa.gov/nmc/spacecraftDisplay.do?id=1972-012A", date: "2026-11-12", read: "direct" },
  "nasa-europa-clipper": { title: "Europa Clipper", publisher: "NASA", url: "https://science.nasa.gov/mission/europa-clipper/", date: "2026-11-12", read: "direct" },
  "nasa-viking-project": { title: "Viking Project", publisher: "NASA", url: "https://science.nasa.gov/mission/viking/", date: "2026-12-06", read: "direct" },
  "nasa-viking-facts": { title: "Viking Mission to Mars (NASA Facts)", publisher: "NASA", url: "https://mars.nasa.gov/internal_resources/828/", date: "2026-11-19", read: "direct" },
  "nasa-viking-spacecraft": { title: "Viking spacecraft and science", publisher: "NASA", url: "https://science.nasa.gov/mission/viking/spacecraft-and-science/", date: "2026-11-19", read: "direct" },
  "spacex-gen2-dimensions": { title: "Exhibit B, satellite dimensions and debris-assessment outputs, letter of 4 October 2022 on IBFS File Nos. SAT-LOA-20200526-00055 and SAT-AMD-20210818-00105", publisher: "Space Exploration Holdings, LLC, filed with the Federal Communications Commission", url: "https://licensing.fcc.gov/myibfs/", date: "2022-10-04", read: "direct" },
  "nasa-roman-faq": { title: "Roman Space Telescope, frequently asked questions", publisher: "NASA", url: "https://science.nasa.gov/mission/roman-space-telescope/frequently-asked-questions/", date: "2026-12-24", read: "direct", licence: "Public domain (a US government work)" },
  "nasa-roman-press-kit": { title: "Nancy Grace Roman Space Telescope press kit", publisher: "NASA", url: "https://assets.science.nasa.gov/content/dam/science/missions/rst/education/aug%20Roman%20Press%20Kit-508compliant.pdf", date: "2026-12-24", read: "direct", licence: "Public domain (a US government work)" },
  "nasa-roman-launch": { title: "NASA's Dark Universe-Seeking Nancy Grace Roman Space Telescope Launches", publisher: "NASA", url: "https://www.nasa.gov/news-release/nasas-dark-universe-seeking-nancy-grace-roman-space-telescope-launches/", date: "2026-08-30", read: "direct", licence: "Public domain (a US government work)" },
  "wjacobs-starlink-v3": { title: "Starship-Simulator, art/blender/starlink_v3.py (a model of Starlink V3, whose notes call its own bus size an estimate)", publisher: "William Jacobs", url: "https://github.com/wjacobs20301/Starship-Simulator/blob/10bff7dccde445422650967d142f5a93706a6ce5/art/blender/starlink_v3.py", date: "2026-12-24", read: "direct", licence: "MIT" },
  "wikipedia-starship-launches": { title: "List of Starship launches (flights 13 and 14)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/List_of_Starship_launches", date: "2026-12-24", read: "direct", licence: "CC BY-SA 4.0" },
  "nasa-lageos": { title: "LAGEOS", publisher: "NASA", url: "https://science.nasa.gov/mission/lageos/", date: "2026-11-13", read: "direct" },
  "ilrs-lageos-1": { title: "LAGEOS-1 general information", publisher: "International Laser Ranging Service, NASA Goddard Space Flight Center", url: "https://ilrs.gsfc.nasa.gov/missions/satellite_missions/current_missions/lag1_general.html", date: "2026-11-13", read: "direct" },
  "nasa-history-sputnik-siddiqi": { title: "Korolev, Sputnik, and The International Geophysical Year, by Asif A. Siddiqi", publisher: "NASA History Office", url: "https://www.nasa.gov/history/sputnik/siddiqi.html", date: "2026-12-06", read: "direct" },
  "gctc-sputnik-anniversary": { title: "60 Years Since the Launch of the First Artificial Earth Satellite (p. 1)", publisher: "Gagarin Cosmonaut Training Center", url: "https://www.gctc.ru/media/files/Obrazov_razdel/Gagarinskiy_urok/60.let.zapusku.pervogo.iskusstvennogo.sputnika.zemli.pdf#page=1", date: "2017", read: "direct" },
  "tass-sputnik-announcement": { title: "Announcement of the First Satellite (published in Pravda, held by NASA History Division)", publisher: "TASS", url: "https://www.nasa.gov/history/sputnik/14.html", date: "1957-10-05", read: "direct" },
  "nasa-history-sputnik-chronology": { title: "Sputnik chronology", publisher: "NASA History Office", url: "https://www.nasa.gov/history/sputnik/chronology.html", date: "2026-11-13", read: "direct" },
  "nasa-history-sputnik-launius": { title: "Sputnik and the Origins of the Space Age, by Roger D. Launius", publisher: "NASA History Office", url: "https://www.nasa.gov/history/sputnik/sputorig.html", date: "2026-11-13", read: "direct" },
  "nasa-history-sputnik-harford": { title: "Korolev's Triple Play: Sputniks 1, 2, and 3, by James Harford", publisher: "NASA History Office", url: "https://www.nasa.gov/history/sputnik/harford.html", date: "2026-11-13", read: "direct" },
  "esa-member-states": { title: "Member States (ESA's list of its 23 Member States and its Cooperating States)", publisher: "European Space Agency", url: "https://www.esa.int/about-us/who-we-are/member-states/member-states", date: "2026-11-16", read: "direct" },
  "esa-iss-legal-framework": { title: "International Space Station legal framework (the governments that signed the Intergovernmental Agreement)", publisher: "European Space Agency", url: "https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/International_Space_Station/International_Space_Station_legal_framework", date: "2026-11-16", read: "direct" },
  "nasa-iss-cooperation": { title: "International Space Station Cooperation (the principal agencies and the participating ESA countries)", publisher: "NASA", url: "https://www.nasa.gov/international-space-station/space-station-international-cooperation/", date: "2026-11-16", read: "direct" },
  "wikipedia-iss-participants": { title: "International Space Station (the participating countries and the manufacturing section)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/International_Space_Station", date: "2026-11-16", read: "direct", licence: "CC BY-SA 4.0" },
  "csa-canadarm": { title: "About Canadarm", publisher: "Canadian Space Agency", url: "https://www.asc-csa.gc.ca/eng/canadarm/about.asp", date: "2026-11-16", read: "direct" },
  "csa-canadarm2": { title: "About Canadarm2 (Canada's contribution to the International Space Station: Canadarm2, Dextre and the Mobile Base System)", publisher: "Canadian Space Agency", url: "https://www.asc-csa.gc.ca/eng/iss/canadarm2/about.asp", date: "2026-11-16", read: "direct" },
  "csa-webb-role": { title: "Canada's role in Webb", publisher: "Canadian Space Agency", url: "https://www.asc-csa.gc.ca/eng/satellites/jwst/canada-role.asp", date: "2026-11-16", read: "direct" },
  "esa-webb-europe-role": { title: "Europe's Contributions to the JWST Mission", publisher: "European Space Agency", url: "https://sci.esa.int/web/jwst/-/45728-europe-s-role", date: "2026-11-16", read: "direct" },
  "nasa-webb-international": { title: "NASA's Webb Telescope is an International Endeavor", publisher: "NASA", url: "https://science.nasa.gov/missions/webb/nasas-webb-telescope-is-an-international-endeavor/", date: "2026-11-16", read: "direct" },
  "esa-hubble-overview": { title: "Hubble overview (its partnerships section)", publisher: "European Space Agency", url: "https://www.esa.int/Science_Exploration/Space_Science/Hubble_overview", date: "2026-11-16", read: "direct" },
  "esa-ariane-6-cooperation": { title: "Ariane 6: a European cooperation (the participating states)", publisher: "European Space Agency", url: "https://www.esa.int/articles/about-us/directorates/space-transportation/ariane/ariane-6-a-european-cooperation", date: "2024-01-30", read: "direct" },
  "wikipedia-cassini-huygens": { title: "Cassini–Huygens (its lead and its sections on NASA and JPL, ESA and ASI)", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Cassini%E2%80%93Huygens", date: "2026-11-16", read: "direct", licence: "CC BY-SA 4.0" },
  "collectspace-spacelab": { title: "Spacelab: Space Shuttle Flew Europe's First Space Module 30 Years Ago", publisher: "Space.com (by Robert Pearlman, collectSPACE)", url: "https://www.space.com/23796-spacelab-space-shuttle-30-years-anniversary.html", date: "2013-12-02", read: "direct" },
  "nasa-explorer-1-fast-facts": { title: "Explorer 1 Fast Facts", publisher: "NASA", url: "https://www.nasa.gov/missions/explorer/explorer-1-fast-facts/", date: "2026-11-17", read: "direct" },
  "wikipedia-explorer-1": { title: "Explorer 1", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Explorer_1", date: "2026-11-17", read: "direct", licence: "CC BY-SA 4.0" },
  "wikipedia-vanguard-1": { title: "Vanguard 1", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Vanguard_1", date: "2026-11-17", read: "direct", licence: "CC BY-SA 4.0" },
  "nasa-vanguard-technical-note": { title: "Vanguard I Satellite Structure and Separation Mechanism (NASA TN D-495)", publisher: "NASA", url: "https://ntrs.nasa.gov/citations/19980228199", date: "1961-03-01", read: "direct", licence: "Public domain (a US government work)" },
  "nasa-vanguard-satellite-1958": { title: "Vanguard Satellite, 1958", publisher: "NASA", url: "https://www.nasa.gov/image-article/vanguard-satellite-1958/", date: "2026-11-17", read: "direct" },
  "nasa-nssdca-skylab": { title: "Skylab, NSSDCA/COSPAR ID 1973-027A", publisher: "NASA", url: "https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1973-027A", date: "2026-11-17", read: "direct" },
  "nasa-sp-400-chapter-2": { title: "Skylab, Our First Space Station (NASA SP-400), chapter 2", publisher: "NASA", url: "https://www.nasa.gov/wp-content/uploads/static/history/SP-400/ch2.htm", date: "2026-11-17", read: "direct" },
  "nasa-sp-4225": { title: "Mir Hardware Heritage (NASA SP-4225)", publisher: "NASA", url: "https://ntrs.nasa.gov/citations/19950016829", date: "2026-11-19", read: "direct" },
  "nasa-the-crawlers": { title: "The Crawlers", publisher: "NASA", url: "https://www.nasa.gov/humans-in-space/exploration-ground-systems/the-crawlers/", date: "2026-11-19", read: "direct" },
  "nasa-crawler-fact-sheet": { title: "Crawler-Transporters fact sheet", publisher: "NASA", url: "https://www.nasa.gov/wp-content/uploads/2021/04/combined_crawler-transporters_fact_sheet_final.pdf", date: "2021-04", read: "direct", licence: "Public domain (a US government work)" },
  "space40-2011-053a": { title: "2011-053A, TG-1 (Tiangong-1)", publisher: "Library of the Czech Academy of Sciences", url: "https://www.lib.cas.cz/space.40/2011/053A.HTM", date: "2026-11-19", read: "direct" },
  "esa-tiangong-1": { title: "Tiangong-1 frequently asked questions", publisher: "European Space Agency, Space Debris Office", url: "https://blogs.esa.int/rocketscience/2018/03/26/tiangong-1-frequently-asked-questions-2/", date: "2026-11-19", read: "direct" },
} as const satisfies Record<string, Source>;

/**
 * The id of a source in `SOURCES`.
 *
 * @example
 * ```ts
 * import type { SourceId } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const id: SourceId = "wikipedia-starship";
 * console.log(id);
 * ```
 */
export type SourceId = keyof typeof SOURCES;
