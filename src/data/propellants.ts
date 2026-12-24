// What each engine burns, each from the page that says so. The flame's colour in a picture is chosen from this record and from nothing else: an engine with no record here has a neutral flame.
// The colours themselves are a picture, not a measurement of a flame.
import type { Figure } from "./types.ts";

/**
 * The kinds of flame the pictures have a colour for. `neutral` is for an engine whose propellant no page read here names.
 *
 * @example
 * ```ts
 * import type { FlameKind } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const kinds: FlameKind[] = ["kerosene", "methane", "hydrogen", "solid", "hypergolic", "neutral"];
 * console.log(kinds.length);
 * ```
 */
export type FlameKind = "kerosene" | "methane" | "hydrogen" | "solid" | "hypergolic" | "neutral";

/**
 * What one engine burns: its name as the variants' data spells it, the propellant as its page words it (a figure with its source), and the kind of flame that picks the colour.
 *
 * @example
 * ```ts
 * import { PROPELLANTS, type EnginePropellant } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const merlin: EnginePropellant | undefined = PROPELLANTS.find((one) => one.id === "merlin");
 * console.log(merlin?.propellant.value, merlin?.flame);
 * ```
 */
export interface EnginePropellant {
  id: string;
  name: string;
  /** Words that, found in a variant's engine text, say this is the engine. */
  names: readonly string[];
  /** Left out: any rocket. A rocket's id when the same words mean another engine elsewhere (a "solid motor"). */
  rocket?: string;
  propellant: Figure<string>;
  flame: Exclude<FlameKind, "neutral">;
}

/**
 * The engines whose propellant a page read here names. Each propellant is a figure with its page; the flame kind follows from it (a test holds the two together).
 *
 * @example
 * ```ts
 * import { PROPELLANTS } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(PROPELLANTS.map((one) => `${one.name}: ${one.propellant.value}`));
 * ```
 */
export const PROPELLANTS: readonly EnginePropellant[] = [
  { id: "merlin", name: "Merlin", names: ["Merlin"], propellant: { value: "LOX / RP-1", source: "wikipedia-merlin", date: "2026-11-03", note: "Kerosene (RP-1) and liquid oxygen. The page also names a gas-generator cycle." }, flame: "kerosene" },
  { id: "kestrel", name: "Kestrel", names: ["Kestrel"], propellant: { value: "LOX / RP-1", source: "wikipedia-kestrel", date: "2026-11-03", note: "Kerosene (RP-1) and liquid oxygen, fed by tank pressure." }, flame: "kerosene" },
  { id: "raptor", name: "Raptor", names: ["Raptor"], propellant: { value: "LOX / CH4", source: "wikipedia-raptor", date: "2026-11-03", note: "Liquid methane and liquid oxygen." }, flame: "methane" },
  { id: "f-1", name: "F-1", names: ["F-1"], propellant: { value: "LOX / RP-1", source: "wikipedia-f-1", date: "2026-11-03", note: "The infobox." }, flame: "kerosene" },
  { id: "j-2", name: "J-2", names: ["J-2"], propellant: { value: "Liquid oxygen / Liquid hydrogen", source: "wikipedia-j-2", date: "2026-11-03", note: "Liquid hydrogen and liquid oxygen." }, flame: "hydrogen" },
  { id: "rs-25", name: "RS-25", names: ["RS-25"], propellant: { value: "LOX / LH2", source: "wikipedia-rs-25", date: "2026-11-03", note: "Liquid hydrogen and liquid oxygen." }, flame: "hydrogen" },
  { id: "shuttle-srb", name: "Space Shuttle solid rocket booster", names: ["solid motor"], rocket: "space-shuttle", propellant: { value: "Ammonium perchlorate, aluminium powder and PBAN (APCP)", source: "nasa-shuttle-news-1981", date: "1981", note: "Ammonium perchlorate with aluminium powder and PBAN." }, flame: "solid" },
  { id: "sls-srb", name: "SLS solid rocket booster", names: ["solid motor"], rocket: "sls", propellant: { value: "PBAN-APCP", source: "wikipedia-sls-srb", date: "2026-11-03", note: "The infobox." }, flame: "solid" },
  { id: "be-4", name: "BE-4", names: ["BE-4"], propellant: { value: "LOX / CH4", source: "wikipedia-be-4", date: "2026-11-03", note: "Liquefied methane and liquid oxygen." }, flame: "methane" },
  { id: "be-3", name: "BE-3", names: ["BE-3"], propellant: { value: "LOX / LH2", source: "wikipedia-be-3", date: "2026-11-03", note: "The infobox of the BE-3 and of the BE-3U." }, flame: "hydrogen" },
  { id: "rutherford", name: "Rutherford", names: ["Rutherford"], propellant: { value: "LOX / RP-1", source: "wikipedia-rutherford", date: "2026-11-03", note: "Liquid oxygen and refined kerosene (RP-1)." }, flame: "kerosene" },
  { id: "rd-107", name: "RD-107 and RD-108", names: ["RD-107", "RD-108"], propellant: { value: "LOX / RG-1", source: "wikipedia-rd-107", date: "2026-11-03", note: "Liquid oxygen and refined kerosene (RG-1)." }, flame: "kerosene" },
  { id: "h-1", name: "H-1", names: ["H-1"], propellant: { value: "LOX / RP-1", source: "nasa-saturn-ib-manual", date: "2026-12-23", note: "Eight H-1 engines that burn lox and RP-1 fuel." }, flame: "kerosene" },
  { id: "atlas-ma-5", name: "XLR-89 and XLR-105", names: ["XLR-89", "XLR-105"], propellant: { value: "RP-1 / LOX", source: "wikipedia-atlas-lv-3b", date: "2026-12-23", note: "The infobox: RP-1 and LOX, for the boosters and for the sustainer." }, flame: "kerosene" },
  { id: "rd-0109", name: "RD-0109", names: ["RD-0109"], propellant: { value: "LOX / RP-1", source: "wikipedia-vostok-k", date: "2026-12-23", note: "The infobox: LOX and RP-1, for every stage." }, flame: "kerosene" },
  { id: "rd-276", name: "RD-276, RD-0210, RD-0211 and RD-0213", names: ["RD-276", "RD-0210", "RD-0211", "RD-0213"], propellant: { value: "N2O4 / UDMH", source: "ils-proton-guide", date: "2026-12-23", note: "All three stages and the Breeze M use nitrogen tetroxide and unsymmetrical dimethylhydrazine (UDMH)." }, flame: "hypergolic" },
  { id: "yf-20", name: "YF-20B and YF-24B", names: ["YF-20B", "YF-24B"], propellant: { value: "N2O4 / UDMH", source: "wikipedia-long-march-2f", date: "2026-12-23", note: "The infobox, for the boosters and for both stages." }, flame: "hypergolic" },
  { id: "rd-170", name: "RD-170", names: ["RD-170"], propellant: { value: "RP-1 / LOX", source: "wikipedia-energia", date: "2026-12-23", note: "The infobox, for the boosters." }, flame: "kerosene" },
  { id: "rd-0120", name: "RD-0120", names: ["RD-0120"], propellant: { value: "LH2 / LOX", source: "wikipedia-energia", date: "2026-12-23", note: "The infobox, for the core." }, flame: "hydrogen" },
  { id: "le-7a", name: "LE-7A and LE-5B", names: ["LE-7A", "LE-5B"], propellant: { value: "LH2 / LOX", source: "jaxa-h2a-pamphlet", date: "2006-03-20", note: "\"Lox/LH2\", in the table of the major specifications, for both stages." }, flame: "hydrogen" },
  { id: "rs-27a", name: "RS-27A", names: ["RS-27A"], propellant: { value: "RP-1 / LOX", source: "wikipedia-delta-ii", date: "2026-12-23", note: "The infobox, for the first stage." }, flame: "kerosene" },
  { id: "gem-40", name: "GEM-40", names: ["GEM-40"], propellant: { value: "Ammonium perchlorate, HTPB and aluminium", source: "wikipedia-delta-ii", date: "2026-12-23", note: "The infobox, for the 7000 series' motors." }, flame: "solid" },
  { id: "aj10-118k", name: "AJ10-118K", names: ["AJ10-118K"], propellant: { value: "N2O4 / Aerozine 50", source: "wikipedia-delta-ii", date: "2026-12-23", note: "The infobox, for the second stage." }, flame: "hypergolic" },
  { id: "star-48b", name: "Star-48B", names: ["Star-48B"], propellant: { value: "Ammonium perchlorate, aluminium and HTPB", source: "ula-delta-ii-guide", date: "2006-12", note: "Ammonium perchlorate and aluminum with a hydroxyl terminated polybutadiene (HTPB) binder." }, flame: "solid" },
  { id: "s200", name: "S200", names: ["S200"], propellant: { value: "HTPB and ammonium perchlorate", source: "wikipedia-lvm3", date: "2026-12-23", note: "The infobox, for the two boosters." }, flame: "solid" },
  { id: "ce-20", name: "CE-20", names: ["CE-20"], propellant: { value: "LH2 / LOX", source: "isro-lvm3", date: "2026-12-23", note: "\"28 tonnes of LOX + LH2\", for the upper stage." }, flame: "hydrogen" },
  { id: "vikas", name: "Vikas", names: ["Vikas"], propellant: { value: "N2O4 / UDMH", source: "isro-pslv", date: "2026-12-23", note: "\"UDMH + N2O4\", for the PSLV's second stage." }, flame: "hypergolic" },
  { id: "vega-c-motors", name: "P120C, Zefiro 40 and Zefiro 9", names: ["P120C", "Zefiro 40", "Zefiro 9"], propellant: { value: "HTPB, ammonium perchlorate and aluminium", source: "wikipedia-vega-c", date: "2026-12-23", note: "The infobox, for the three solid stages." }, flame: "solid" },
  { id: "rd-843", name: "RD-843", names: ["RD-843"], propellant: { value: "N2O4 / UDMH", source: "wikipedia-vega-c", date: "2026-12-23", note: "The infobox, for the AVUM+." }, flame: "hypergolic" },
  { id: "rd-181", name: "RD-181", names: ["RD-181"], propellant: { value: "RP-1 / LOX", source: "northrop-grumman-antares-guide", date: "2018-08", note: "\"LO2/RP-1 engines\", in figure 2.2-1." }, flame: "kerosene" },
  { id: "castor-30xl", name: "CASTOR 30XL", names: ["CASTOR 30XL"], propellant: { value: "HTPB, aluminium and ammonium perchlorate", source: "wikipedia-antares", date: "2026-12-23", note: "The infobox, for the CASTOR 30's three forms." }, flame: "solid" },
  { id: "firefly-reaver", name: "Reaver and Lightning", names: ["Reaver", "Lightning"], propellant: { value: "RP-1 / LOX", source: "firefly-alpha-guide", date: "2026-09", note: "\"LOX/RP-1\", in figure 2, for both stages." }, flame: "kerosene" },
  { id: "archimedes", name: "Archimedes", names: ["Archimedes"], propellant: { value: "CH4 / LOX", source: "wikipedia-neutron", date: "2026-12-23", note: "\"CH4/LOx (methalox) Archimedes rocket engines\"." }, flame: "methane" },
  { id: "yf-21c", name: "YF-21C, YF-25 and YF-24E", names: ["YF-21C", "YF-25", "YF-24E"], propellant: { value: "N2O4 / UDMH", source: "wikipedia-long-march-3b", date: "2026-12-23", note: "The infobox, for the boosters and the first two stages." }, flame: "hypergolic" },
  { id: "yf-75", name: "YF-75", names: ["YF-75"], propellant: { value: "LH2 / LOX", source: "wikipedia-long-march-3b", date: "2026-12-23", note: "The infobox, for the third stage." }, flame: "hydrogen" },
  { id: "lm-descent", name: "Lunar module descent engine", names: ["LM descent engine"], propellant: { value: "Aerozine 50 fuel / nitrogen tetroxide oxidizer", source: "wikipedia-lunar-module", date: "2026-11-03", note: "Aerozine 50 and nitrogen tetroxide." }, flame: "hypergolic" },
];

/**
 * The record of what an engine burns, found by the engine's name in a variant's engine text, or null when no page read here names it. A rocket's `rocket` makes "solid motor" mean its own.
 *
 * @param rocket A rocket's id.
 * @param engineText The engine text of a part, as a variant's data words it ("9 Merlin 1D"), or null or undefined.
 * @returns What that engine burns, or null.
 * @example
 * ```ts
 * import { propellantOf } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(propellantOf("falcon-9", "9 Merlin 1D")?.propellant.value, propellantOf("starship", "3 sea-level and 3 vacuum"));
 * ```
 */
export function propellantOf(rocket: string, engineText: string | null | undefined): EnginePropellant | null {
  if (!engineText) return null;
  return PROPELLANTS.find((one) => (one.rocket === undefined || one.rocket === rocket) && one.names.some((name) => engineText.includes(name))) ?? null;
}
