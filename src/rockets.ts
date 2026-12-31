// The catalogue: which rockets there are, their variants with sourced sizes, and which are still to be built. All data, all typed. Pure.
import { DRAGON_VARIANTS } from "./data/dragon.ts";
import { SHIP_02_ORIGINAL_VARIANTS, SHIP_02_SLOT_NAMES, SHIP_02_VARIANTS } from "./data/ship02.ts";
import { FALCON_HEAVY_VARIANTS, FALCON_9_VARIANTS } from "./data/falcon.ts";
import { FALCON_1_VARIANTS } from "./data/falcon1.ts";
import { GRASSHOPPER_VARIANTS } from "./data/grasshopper.ts";
import { SATURN_V_VARIANTS } from "./data/saturn.ts";
import { SHUTTLE_VARIANTS } from "./data/shuttle.ts";
import { SLS_VARIANTS } from "./data/sls.ts";
import { NEW_GLENN_VARIANTS } from "./data/newglenn.ts";
import { ELECTRON_VARIANTS } from "./data/electron.ts";
import { VULCAN_VARIANTS } from "./data/vulcan.ts";
import { ARIANE_5_VARIANTS } from "./data/ariane5.ts";
import { ARIANE_6_VARIANTS } from "./data/ariane6.ts";
import { ATLAS_V_VARIANTS } from "./data/atlasv.ts";
import { DELTA_IV_HEAVY_VARIANTS } from "./data/deltaiv.ts";
import { H3_VARIANTS } from "./data/h3.ts";
import { LONG_MARCH_5_VARIANTS } from "./data/longmarch5.ts";
import { N1_VARIANTS } from "./data/n1.ts";
import { TITAN_II_GLV_VARIANTS } from "./data/titan2glv.ts";
import { SOYUZ_VARIANTS } from "./data/soyuz.ts";
import { CHINA_RECOVERY_SHIP_VARIANTS, DRONESHIP_VARIANTS, LANDING_ZONE_VARIANTS, RECOVERY_SHIP_VARIANTS } from "./data/landing.ts";
import { CRUISE_SHIP_VARIANTS } from "./data/cruiseship.ts";
import { TOWER_VARIANTS } from "./data/tower.ts";
import { STARBASE_VARIANTS } from "./data/starbase.ts";
import { LUNAR_MODULE_VARIANTS } from "./data/lunarmodule.ts";
import { APOLLO_SOYUZ_VARIANTS } from "./data/apollosoyuz.ts";
import { GEMINI_VARIANTS } from "./data/gemini.ts";
import { MERCURY_VARIANTS } from "./data/mercury.ts";
import { SATURN_IB_VARIANTS } from "./data/saturnib.ts";
import { NEW_SHEPARD_VARIANTS } from "./data/newshepard.ts";
import { ATLAS_LV_3B_VARIANTS } from "./data/atlasmercury.ts";
import { VOSTOK_K_VARIANTS } from "./data/vostokk.ts";
import { PROTON_VARIANTS } from "./data/proton.ts";
import { ENERGIA_VARIANTS } from "./data/energia.ts";
import { LONG_MARCH_2F_VARIANTS } from "./data/longmarch2f.ts";
import { H2A_VARIANTS } from "./data/h2a.ts";
import { H2B_VARIANTS } from "./data/h2b.ts";
import { DELTA_II_VARIANTS } from "./data/deltaii.ts";
import { LVM3_VARIANTS } from "./data/lvm3.ts";
import { PSLV_VARIANTS } from "./data/pslv.ts";
import { VEGA_C_VARIANTS } from "./data/vegac.ts";
import { ANTARES_VARIANTS } from "./data/antares.ts";
import { FIREFLY_ALPHA_VARIANTS } from "./data/fireflyalpha.ts";
import { PEGASUS_VARIANTS } from "./data/pegasus.ts";
import { NEUTRON_VARIANTS } from "./data/neutron.ts";
import { LONG_MARCH_3B_VARIANTS } from "./data/longmarch3b.ts";
import { MERCURY_REDSTONE_VARIANTS } from "./data/mercuryredstone.ts";
import { JUPITER_C_VARIANTS } from "./data/jupiterc.ts";
import { ISS_VARIANTS } from "./data/iss.ts";
import { VOYAGER_VARIANTS } from "./data/voyager.ts";
import { JUNO_VARIANTS } from "./data/juno.ts";
import { JWST_VARIANTS } from "./data/jwst.ts";
import { ROMAN_VARIANTS } from "./data/roman.ts";
import { PARKER_VARIANTS } from "./data/parker.ts";
import { NEW_HORIZONS_VARIANTS } from "./data/new-horizons.ts";
import { CASSINI_VARIANTS } from "./data/cassini.ts";
import { GALILEO_VARIANTS } from "./data/galileo.ts";
import { PIONEER_VARIANTS } from "./data/pioneer.ts";
import { EUROPA_VARIANTS } from "./data/europa.ts";
import { AGENA_VARIANTS } from "./data/agena.ts";
import { FREEDOM_VARIANTS } from "./data/freedom7.ts";
import { CRAWLER_VARIANTS } from "./data/crawler.ts";
import { VIKING_LANDER_VARIANTS } from "./data/vikingLander.ts";
import { STARLINK_VARIANTS } from "./data/starlink.ts";
import { LAGEOS_VARIANTS } from "./data/lageos.ts";
import { EXPLORER_VARIANTS } from "./data/explorer.ts";
import { SKYLAB_VARIANTS } from "./data/skylab.ts";
import { MIR_VARIANTS } from "./data/mir.ts";
import { TIANGONG_1_VARIANTS } from "./data/tiangong1.ts";
import { ORION_VARIANTS } from "./data/orion.ts";
import { STARLINER_VARIANTS } from "./data/starliner.ts";
import { SOYUZ_MS_VARIANTS } from "./data/soyuzms.ts";
import { PROGRESS_MS_VARIANTS } from "./data/progressms.ts";
import { HTV_VARIANTS } from "./data/htv.ts";
import { HTV_X_VARIANTS } from "./data/htvx.ts";
import { ATV_VARIANTS } from "./data/atv.ts";
import { CYGNUS_VARIANTS } from "./data/cygnus.ts";
import { DREAM_CHASER_VARIANTS } from "./data/dreamchaser.ts";
import { SHENZHOU_VARIANTS } from "./data/shenzhou.ts";
import { TIANZHOU_VARIANTS } from "./data/tianzhou.ts";
import { X_37B_VARIANTS } from "./data/x37b.ts";
import { BURAN_VARIANTS, ENERGIA_BURAN } from "./data/buran.ts";
import { SURVEYOR_VARIANTS } from "./data/surveyor.ts";
import { LUNA_9_VARIANTS } from "./data/luna9.ts";
import { LUNOKHOD_1_VARIANTS } from "./data/lunokhod.ts";
import { CHANGE_5_VARIANTS } from "./data/change5.ts";
import { VIKRAM_VARIANTS } from "./data/vikram.ts";
import { SLIM_VARIANTS } from "./data/slim.ts";
import { BLUE_MOON_MARK_1_VARIANTS } from "./data/bluemoon.ts";
import { STARSHIP_HLS_VARIANTS } from "./data/starshiphls.ts";
import { VANGUARD_VARIANTS } from "./data/vanguard.ts";
import { SPUTNIK_VARIANTS } from "./data/sputnik.ts";
import { HUBBLE_VARIANTS } from "./data/hubble.ts";
import { TIANGONG_VARIANTS } from "./data/tiangong.ts";
import { ROADSTER_VARIANTS } from "./data/roadster.ts";
import { STARSHIP_VARIANTS } from "./data/starship.ts";
import { FLEET_KIT_ROCKETS, FLEET_SLOT_NAMES } from "./data/fleet.ts";
import { CONCEPT_SLOT_NAMES, KAMINARI_VARIANTS } from "./data/kaminari-concepts.ts";
import { SHIP_01_INSET_ROCKET, SHIP_01_SLOT_NAMES, SHIP_01_VARIANTS } from "./data/ship-01.ts";
import { KYOTORI_SLOT_NAMES, KYOTORI_VARIANTS } from "./data/ship-kyotori.ts";
import { PARASOL_INSETS, PARASOL_NAME, PARASOL_SHIPS, PARASOL_SLOT_NAMES } from "./data/ship-parasol.ts";
import { DRONE_VARIANTS } from "./data/drone.ts";
import { ATC_SLOT_NAMES, ATC_VARIANTS } from "./data/atc.ts";
import { ARIAKE_VARIANTS, SHIP_03_INSET_ROCKET, SHIP_03_SLOT_NAMES, SHIP_03_VARIANTS } from "./data/ship-03.ts";
import { MADE_BY, type MakerId } from "./data/makers.ts";
import { countryOf, type CountryCode } from "./data/countries.ts";
import { variantTags } from "./data/modelTags.ts";
import type { Figure, Variant } from "./data/types.ts";
import type { SourceId } from "./data/sources.ts";
import { expandTags, type RocketTagId } from "./data/tags.ts";

/**
 * Whether a rocket is `built` (it has a shape) or `planned` (it has facts and no shape yet).
 *
 * @example
 * ```ts
 * import { ROCKETS, type RocketStatus } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const status: RocketStatus | undefined = ROCKETS["starship"]?.status;
 * console.log(status);
 * ```
 */
export type RocketStatus = "built" | "planned";

/**
 * One rocket: its id and name, its variants, its default variant, the group it is listed under and who made it.
 *
 * @example
 * ```ts
 * import { ROCKETS, type RocketEntry } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const starship: RocketEntry | undefined = ROCKETS["starship"];
 * console.log(starship?.name, starship?.variants.map((variant) => variant.id));
 * ```
 */
export interface RocketEntry {
  id: string;
  name: string;
  status: RocketStatus;
  variants: readonly TaggedVariant[];
  /** Kinds shown by at least one variant in this family, including parent tags. */
  readonly tags: readonly RocketTagId[];
  defaultVariant: string;
  /** Which group the demo lists it under. */
  maker: MakerId;
  /** Whose it is and who built it, as its source says, or a blank. */
  madeBy: Figure<string>;
  /** Its country as an ISO 3166-1 alpha-2 code, as its source says, or a blank: none for a craft of several countries or an international body, or a ship of the SPX fleet. */
  country: Figure<CountryCode>;
}

/**
 * A catalogue variant with the kinds it shows, including parent tags.
 *
 * @example
 * ```ts
 * import { variantOf, type TaggedVariant } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const dragon: TaggedVariant | undefined = variantOf("dragon", "dragon-2");
 * console.log(dragon?.tags);
 * ```
 */
export interface TaggedVariant extends Variant {
  readonly tags: readonly RocketTagId[];
}

/**
 * A rocket on the list with no mesh yet: its name and the sourced facts to build it from.
 *
 * @example
 * ```ts
 * import { PLANNED_ROCKETS, type PlannedRocket } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const planned: PlannedRocket | undefined = PLANNED_ROCKETS[0];
 * console.log(planned?.name);
 * ```
 */
export interface PlannedRocket {
  id: string;
  name: string;
  status: "planned";
  readonly tags: readonly RocketTagId[];
  height: Figure;
  diameter: Figure;
  firstFlight: Figure<string>;
  source: SourceId;
  /** Its country as an ISO 3166-1 alpha-2 code, as its source says, or a blank. */
  country: Figure<CountryCode>;
}

/** Craft that fly in space: seen from any side, from straight above or below. Everything else stands on the ground or the sea, and keeps the ground in view. */
const IN_SPACE = new Set(["dragon", "lunar-module", "apollo-soyuz", "gemini", "mercury", "iss", "hubble", "tiangong", "roadster", "voyager", "juno", "jwst", "roman", "parker-solar-probe", "cassini", "galileo", "pioneer", "new-horizons", "europa-clipper", "viking-lander", "starlink", "lageos", "explorer-1", "vanguard-1", "skylab", "mir", "sputnik-1", "tiangong-1", "agena", "freedom-7", "orion", "starliner", "soyuz-ms", "progress-ms", "htv", "htv-x", "atv", "cygnus", "dream-chaser", "shenzhou", "tianzhou", "x-37b", "buran", "surveyor", "luna-9", "lunokhod-1", "change-5", "vikram", "slim", "blue-moon-mark-1", "starship-hls"]);

/**
 * Whether a craft flies in space: the same ones that may be seen from straight above or below, including the fleet. A rocket or a place on the ground does not. On the compare page one of these stands on a marked plinth, so it is not read as a rocket on a pad.
 *
 * @param id A rocket's id.
 * @returns True for a craft in space.
 */
export function fliesInSpace(id: string): boolean {
  return IN_SPACE.has(id) || id in FLEET_KIT_ROCKETS || id.startsWith("fleet-");
}

/** Adds each model's tags, country and viewing range to its catalogue entry. */
function catalogueEntries(rockets: Record<string, Omit<RocketEntry, "country" | "tags" | "variants"> & { variants: readonly Variant[] }>): Record<string, RocketEntry> {
  return Object.fromEntries(
    Object.entries(rockets).map(([id, rocket]) => {
      const tiltMax = fliesInSpace(id) ? 90 : 45;
      const variants = rocket.variants.map((variant) => ({ ...variant, view: { tiltMax }, tags: variantTags(id, variant) }));
      return [id, { ...rocket, country: countryOf(id), variants, tags: expandTags(variants.flatMap((variant) => variant.tags)) }];
    }),
  );
}

/**
 * Every rocket that has a shape, by id, each with its variants. Add a rocket here and the element, the drawing, the fit check and the demo all read it.
 *
 * @example
 * ```ts
 * import { ROCKETS } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(Object.keys(ROCKETS).slice(0, 6));
 * ```
 */
export const ROCKETS: Readonly<Record<string, RocketEntry>> = catalogueEntries({
  starship: { id: "starship", name: "Starship", status: "built", ...MADE_BY["starship"], variants: STARSHIP_VARIANTS, defaultVariant: "v3" },
  "falcon-9": { id: "falcon-9", name: "Falcon 9", status: "built", ...MADE_BY["falcon-9"], variants: FALCON_9_VARIANTS, defaultVariant: "block-5" },
  "falcon-heavy": { id: "falcon-heavy", name: "Falcon Heavy", status: "built", ...MADE_BY["falcon-heavy"], variants: FALCON_HEAVY_VARIANTS, defaultVariant: "falcon-heavy" },
  dragon: { id: "dragon", name: "Dragon", status: "built", ...MADE_BY["dragon"], variants: DRAGON_VARIANTS, defaultVariant: "dragon-2" },
  grasshopper: { id: "grasshopper", name: "Grasshopper", status: "built", ...MADE_BY["grasshopper"], variants: GRASSHOPPER_VARIANTS, defaultVariant: "grasshopper" },
  "falcon-1": { id: "falcon-1", name: "Falcon 1", status: "built", ...MADE_BY["falcon-1"], variants: FALCON_1_VARIANTS, defaultVariant: "falcon-1" },
  "saturn-v": { id: "saturn-v", name: "Saturn V", status: "built", ...MADE_BY["saturn-v"], variants: SATURN_V_VARIANTS, defaultVariant: "saturn-v" },
  "space-shuttle": { id: "space-shuttle", name: "Space Shuttle", status: "built", ...MADE_BY["space-shuttle"], variants: SHUTTLE_VARIANTS, defaultVariant: "stack" },
  "sls": { id: "sls", name: "Space Launch System", status: "built", ...MADE_BY["sls"], variants: SLS_VARIANTS, defaultVariant: "block-1" },
  "new-glenn": { id: "new-glenn", name: "New Glenn", status: "built", ...MADE_BY["new-glenn"], variants: NEW_GLENN_VARIANTS, defaultVariant: "7x2" },
  "electron": { id: "electron", name: "Electron", status: "built", ...MADE_BY["electron"], variants: ELECTRON_VARIANTS, defaultVariant: "electron" },
  "vulcan-centaur": { id: "vulcan-centaur", name: "Vulcan Centaur", status: "built", ...MADE_BY["vulcan-centaur"], variants: VULCAN_VARIANTS, defaultVariant: "vc2s" },
  "ariane-5": { id: "ariane-5", name: "Ariane 5", status: "built", ...MADE_BY["ariane-5"], variants: ARIANE_5_VARIANTS, defaultVariant: "eca" },
  "ariane-6": { id: "ariane-6", name: "Ariane 6", status: "built", ...MADE_BY["ariane-6"], variants: ARIANE_6_VARIANTS, defaultVariant: "a62" },
  "atlas-v": { id: "atlas-v", name: "Atlas V", status: "built", ...MADE_BY["atlas-v"], variants: ATLAS_V_VARIANTS, defaultVariant: "401" },
  "delta-iv-heavy": { id: "delta-iv-heavy", name: "Delta IV Heavy", status: "built", ...MADE_BY["delta-iv-heavy"], variants: DELTA_IV_HEAVY_VARIANTS, defaultVariant: "heavy" },
  h3: { id: "h3", name: "H3", status: "built", ...MADE_BY["h3"], variants: H3_VARIANTS, defaultVariant: "22s" },
  "long-march-5": { id: "long-march-5", name: "Long March 5", status: "built", ...MADE_BY["long-march-5"], variants: LONG_MARCH_5_VARIANTS, defaultVariant: "cz-5" },
  n1: { id: "n1", name: "N1", status: "built", ...MADE_BY["n1"], variants: N1_VARIANTS, defaultVariant: "n1" },
  "titan-ii-glv": { id: "titan-ii-glv", name: "Titan II GLV", status: "built", ...MADE_BY["titan-ii-glv"], variants: TITAN_II_GLV_VARIANTS, defaultVariant: "glv" },
  "saturn-ib": { id: "saturn-ib", name: "Saturn IB", status: "built", ...MADE_BY["saturn-ib"], variants: SATURN_IB_VARIANTS, defaultVariant: "skylab" },
  "new-shepard": { id: "new-shepard", name: "New Shepard", status: "built", ...MADE_BY["new-shepard"], variants: NEW_SHEPARD_VARIANTS, defaultVariant: "new-shepard" },
  "atlas-lv-3b": { id: "atlas-lv-3b", name: "Atlas LV-3B (Mercury-Atlas)", status: "built", ...MADE_BY["atlas-lv-3b"], variants: ATLAS_LV_3B_VARIANTS, defaultVariant: "mercury" },
  "vostok-k": { id: "vostok-k", name: "Vostok-K", status: "built", ...MADE_BY["vostok-k"], variants: VOSTOK_K_VARIANTS, defaultVariant: "vostok-k" },
  proton: { id: "proton", name: "Proton-M", status: "built", ...MADE_BY["proton"], variants: PROTON_VARIANTS, defaultVariant: "breeze-m" },
  energia: { id: "energia", name: "Energia", status: "built", ...MADE_BY["energia"], variants: [...ENERGIA_VARIANTS, ENERGIA_BURAN], defaultVariant: "energia" },
  "long-march-2f": { id: "long-march-2f", name: "Long March 2F", status: "built", ...MADE_BY["long-march-2f"], variants: LONG_MARCH_2F_VARIANTS, defaultVariant: "cz-2f" },
  h2a: { id: "h2a", name: "H-IIA", status: "built", ...MADE_BY["h2a"], variants: H2A_VARIANTS, defaultVariant: "202" },
  h2b: { id: "h2b", name: "H-IIB", status: "built", ...MADE_BY["h2b"], variants: H2B_VARIANTS, defaultVariant: "h2b" },
  "delta-ii": { id: "delta-ii", name: "Delta II", status: "built", ...MADE_BY["delta-ii"], variants: DELTA_II_VARIANTS, defaultVariant: "7925-95" },
  lvm3: { id: "lvm3", name: "LVM3", status: "built", ...MADE_BY["lvm3"], variants: LVM3_VARIANTS, defaultVariant: "lvm3" },
  pslv: { id: "pslv", name: "PSLV", status: "built", ...MADE_BY["pslv"], variants: PSLV_VARIANTS, defaultVariant: "xl" },
  "vega-c": { id: "vega-c", name: "Vega-C", status: "built", ...MADE_BY["vega-c"], variants: VEGA_C_VARIANTS, defaultVariant: "vega-c" },
  antares: { id: "antares", name: "Antares", status: "built", ...MADE_BY["antares"], variants: ANTARES_VARIANTS, defaultVariant: "230" },
  "firefly-alpha": { id: "firefly-alpha", name: "Firefly Alpha", status: "built", ...MADE_BY["firefly-alpha"], variants: FIREFLY_ALPHA_VARIANTS, defaultVariant: "alpha" },
  pegasus: { id: "pegasus", name: "Pegasus", status: "built", ...MADE_BY["pegasus"], variants: PEGASUS_VARIANTS, defaultVariant: "pegasus-xl" },
  neutron: { id: "neutron", name: "Neutron", status: "built", ...MADE_BY["neutron"], variants: NEUTRON_VARIANTS, defaultVariant: "neutron" },
  "long-march-3b": { id: "long-march-3b", name: "Long March 3B", status: "built", ...MADE_BY["long-march-3b"], variants: LONG_MARCH_3B_VARIANTS, defaultVariant: "3b-e" },
  "soyuz": { id: "soyuz", name: "Soyuz", status: "built", ...MADE_BY["soyuz"], variants: SOYUZ_VARIANTS, defaultVariant: "soyuz-2" },
  "lunar-module": { id: "lunar-module", name: "Apollo lunar module", status: "built", ...MADE_BY["lunar-module"], variants: LUNAR_MODULE_VARIANTS, defaultVariant: "lunar-module" },
  "apollo-soyuz": { id: "apollo-soyuz", name: "Apollo and Soyuz", status: "built", ...MADE_BY["apollo-soyuz"], variants: APOLLO_SOYUZ_VARIANTS, defaultVariant: "apollo-soyuz" },
  "gemini": { id: "gemini", name: "Gemini", status: "built", ...MADE_BY["gemini"], variants: GEMINI_VARIANTS, defaultVariant: "gemini" },
  "mercury": { id: "mercury", name: "Mercury", status: "built", ...MADE_BY["mercury"], variants: MERCURY_VARIANTS, defaultVariant: "friendship-7" },
  "jupiter-c": { id: "jupiter-c", name: "Jupiter-C", status: "built", ...MADE_BY["jupiter-c"], variants: JUPITER_C_VARIANTS, defaultVariant: "jupiter-c" },
  "mercury-redstone": { id: "mercury-redstone", name: "Mercury-Redstone", status: "built", ...MADE_BY["mercury-redstone"], variants: MERCURY_REDSTONE_VARIANTS, defaultVariant: "redstone" },
  "iss": { id: "iss", name: "International Space Station", status: "built", ...MADE_BY["iss"], variants: ISS_VARIANTS, defaultVariant: "iss" },
  "hubble": { id: "hubble", name: "Hubble Space Telescope", status: "built", ...MADE_BY["hubble"], variants: HUBBLE_VARIANTS, defaultVariant: "hubble" },
  tiangong: { id: "tiangong", name: "Tiangong 天宮", status: "built", ...MADE_BY["tiangong"], variants: TIANGONG_VARIANTS, defaultVariant: "tiangong" },
  roadster: { id: "roadster", name: "Roadster", status: "built", ...MADE_BY["roadster"], variants: ROADSTER_VARIANTS, defaultVariant: "first-generation" },
  voyager: { id: "voyager", name: "Voyager", status: "built", ...MADE_BY["voyager"], variants: VOYAGER_VARIANTS, defaultVariant: "voyager" },
  juno: { id: "juno", name: "Juno", status: "built", ...MADE_BY["juno"], variants: JUNO_VARIANTS, defaultVariant: "juno" },
  jwst: { id: "jwst", name: "James Webb Space Telescope", status: "built", ...MADE_BY["jwst"], variants: JWST_VARIANTS, defaultVariant: "jwst" },
  roman: { id: "roman", name: "Nancy Grace Roman Space Telescope", status: "built", ...MADE_BY["roman"], variants: ROMAN_VARIANTS, defaultVariant: "roman" },
  "parker-solar-probe": { id: "parker-solar-probe", name: "Parker Solar Probe", status: "built", ...MADE_BY["parker-solar-probe"], variants: PARKER_VARIANTS, defaultVariant: "parker-solar-probe" },
  cassini: { id: "cassini", name: "Cassini", status: "built", ...MADE_BY["cassini"], variants: CASSINI_VARIANTS, defaultVariant: "cassini" },
  galileo: { id: "galileo", name: "Galileo", status: "built", ...MADE_BY["galileo"], variants: GALILEO_VARIANTS, defaultVariant: "galileo" },
  pioneer: { id: "pioneer", name: "Pioneer", status: "built", ...MADE_BY["pioneer"], variants: PIONEER_VARIANTS, defaultVariant: "pioneer" },
  "new-horizons": { id: "new-horizons", name: "New Horizons", status: "built", ...MADE_BY["new-horizons"], variants: NEW_HORIZONS_VARIANTS, defaultVariant: "new-horizons" },
  "europa-clipper": { id: "europa-clipper", name: "Europa Clipper", status: "built", ...MADE_BY["europa-clipper"], variants: EUROPA_VARIANTS, defaultVariant: "europa-clipper" },
  "viking-lander": { id: "viking-lander", name: "Viking Lander", status: "built", ...MADE_BY["viking-lander"], variants: VIKING_LANDER_VARIANTS, defaultVariant: "viking-lander" },
  crawler: { id: "crawler", name: "Crawler", status: "built", ...MADE_BY.crawler, variants: CRAWLER_VARIANTS, defaultVariant: "crawler" },
  agena: { id: "agena", name: "Agena Target Vehicle", status: "built", ...MADE_BY.agena, variants: AGENA_VARIANTS, defaultVariant: "agena" },
  "freedom-7": { id: "freedom-7", name: "Freedom 7", status: "built", ...MADE_BY["freedom-7"], variants: FREEDOM_VARIANTS, defaultVariant: "freedom-7" },
  starlink: { id: "starlink", name: "Starlink", status: "built", ...MADE_BY["starlink"], variants: STARLINK_VARIANTS, defaultVariant: "f9-2" },
  lageos: { id: "lageos", name: "LAGEOS-1", status: "built", ...MADE_BY["lageos"], variants: LAGEOS_VARIANTS, defaultVariant: "lageos-1" },
  "explorer-1": { id: "explorer-1", name: "Explorer 1", status: "built", ...MADE_BY["explorer-1"], variants: EXPLORER_VARIANTS, defaultVariant: "explorer-1" },
  "vanguard-1": { id: "vanguard-1", name: "Vanguard 1", status: "built", ...MADE_BY["vanguard-1"], variants: VANGUARD_VARIANTS, defaultVariant: "vanguard-1" },
  skylab: { id: "skylab", name: "Skylab", status: "built", ...MADE_BY.skylab, variants: SKYLAB_VARIANTS, defaultVariant: "skylab" },
  mir: { id: "mir", name: "Mir", status: "built", ...MADE_BY.mir, variants: MIR_VARIANTS, defaultVariant: "mir" },
  "tiangong-1": { id: "tiangong-1", name: "Tiangong-1", status: "built", ...MADE_BY["tiangong-1"], variants: TIANGONG_1_VARIANTS, defaultVariant: "tiangong-1" },
  orion: { id: "orion", name: "Orion", status: "built", ...MADE_BY.orion, variants: ORION_VARIANTS, defaultVariant: "orion" },
  starliner: { id: "starliner", name: "Starliner", status: "built", ...MADE_BY.starliner, variants: STARLINER_VARIANTS, defaultVariant: "starliner" },
  "soyuz-ms": { id: "soyuz-ms", name: "Soyuz MS", status: "built", ...MADE_BY["soyuz-ms"], variants: SOYUZ_MS_VARIANTS, defaultVariant: "soyuz-ms" },
  "progress-ms": { id: "progress-ms", name: "Progress MS", status: "built", ...MADE_BY["progress-ms"], variants: PROGRESS_MS_VARIANTS, defaultVariant: "progress-ms" },
  htv: { id: "htv", name: "HTV (Kounotori)", status: "built", ...MADE_BY.htv, variants: HTV_VARIANTS, defaultVariant: "htv" },
  "htv-x": { id: "htv-x", name: "HTV-X", status: "built", ...MADE_BY["htv-x"], variants: HTV_X_VARIANTS, defaultVariant: "htv-x" },
  atv: { id: "atv", name: "ATV", status: "built", ...MADE_BY.atv, variants: ATV_VARIANTS, defaultVariant: "atv" },
  cygnus: { id: "cygnus", name: "Cygnus", status: "built", ...MADE_BY.cygnus, variants: CYGNUS_VARIANTS, defaultVariant: "cygnus" },
  "dream-chaser": { id: "dream-chaser", name: "Dream Chaser", status: "built", ...MADE_BY["dream-chaser"], variants: DREAM_CHASER_VARIANTS, defaultVariant: "dream-chaser" },
  shenzhou: { id: "shenzhou", name: "Shenzhou 神舟", status: "built", ...MADE_BY.shenzhou, variants: SHENZHOU_VARIANTS, defaultVariant: "shenzhou" },
  tianzhou: { id: "tianzhou", name: "Tianzhou 天舟", status: "built", ...MADE_BY.tianzhou, variants: TIANZHOU_VARIANTS, defaultVariant: "tianzhou" },
  "x-37b": { id: "x-37b", name: "X-37B", status: "built", ...MADE_BY["x-37b"], variants: X_37B_VARIANTS, defaultVariant: "x-37b" },
  buran: { id: "buran", name: "Buran", status: "built", ...MADE_BY.buran, variants: BURAN_VARIANTS, defaultVariant: "buran" },
  surveyor: { id: "surveyor", name: "Surveyor", status: "built", ...MADE_BY.surveyor, variants: SURVEYOR_VARIANTS, defaultVariant: "surveyor" },
  "luna-9": { id: "luna-9", name: "Luna 9", status: "built", ...MADE_BY["luna-9"], variants: LUNA_9_VARIANTS, defaultVariant: "luna-9" },
  "lunokhod-1": { id: "lunokhod-1", name: "Lunokhod 1", status: "built", ...MADE_BY["lunokhod-1"], variants: LUNOKHOD_1_VARIANTS, defaultVariant: "lunokhod-1" },
  "change-5": { id: "change-5", name: "Chang'e 5 嫦娥5号", status: "built", ...MADE_BY["change-5"], variants: CHANGE_5_VARIANTS, defaultVariant: "change-5" },
  vikram: { id: "vikram", name: "Vikram, Chandrayaan-3", status: "built", ...MADE_BY.vikram, variants: VIKRAM_VARIANTS, defaultVariant: "vikram" },
  slim: { id: "slim", name: "SLIM", status: "built", ...MADE_BY.slim, variants: SLIM_VARIANTS, defaultVariant: "slim" },
  "blue-moon-mark-1": { id: "blue-moon-mark-1", name: "Blue Moon Mark 1", status: "built", ...MADE_BY["blue-moon-mark-1"], variants: BLUE_MOON_MARK_1_VARIANTS, defaultVariant: "blue-moon-mark-1" },
  "starship-hls": { id: "starship-hls", name: "Starship HLS", status: "built", ...MADE_BY["starship-hls"], variants: STARSHIP_HLS_VARIANTS, defaultVariant: "starship-hls" },
  "sputnik-1": { id: "sputnik-1", name: "Sputnik 1", status: "built", ...MADE_BY["sputnik-1"], variants: SPUTNIK_VARIANTS, defaultVariant: "sputnik-1" },
  droneship: { id: "droneship", name: "Drone ships", status: "built", ...MADE_BY["droneship"], variants: DRONESHIP_VARIANTS, defaultVariant: "ocisly" },
  "recovery-ship": { id: "recovery-ship", name: "Recovery ships", status: "built", ...MADE_BY["recovery-ship"], variants: RECOVERY_SHIP_VARIANTS, defaultVariant: "bob" },
  "china-recovery-ship": { id: "china-recovery-ship", name: "China's recovery ships", status: "built", ...MADE_BY["china-recovery-ship"], variants: CHINA_RECOVERY_SHIP_VARIANTS, defaultVariant: "linghangzhe" },
  "landing-zone": { id: "landing-zone", name: "Landing zones", status: "built", ...MADE_BY["landing-zone"], variants: LANDING_ZONE_VARIANTS, defaultVariant: "lz-1" },
  "launch-tower": { id: "launch-tower", name: "Launch tower", status: "built", ...MADE_BY["launch-tower"], variants: TOWER_VARIANTS, defaultVariant: "stack" },
  ...Object.fromEntries(Object.entries(FLEET_KIT_ROCKETS).map(([id, rocket]) => [id, { id, name: rocket.name, status: "built" as const, ...MADE_BY["fleet-kit"], variants: rocket.variants, defaultVariant: rocket.variants[0].id }])),
  "fleet-ship-01": { id: "fleet-ship-01", name: "ISV 花房 Hanabusa, SPX-013", status: "built", ...MADE_BY["fleet-ship-01"], variants: SHIP_01_VARIANTS, defaultVariant: "hanabusa" },
  "fleet-kyotori": { id: "fleet-kyotori", name: "ISV 鏡鳥 Kyotori, SPX-045", status: "built", ...MADE_BY["fleet-kyotori"], variants: KYOTORI_VARIANTS, defaultVariant: "kyotori" },
  "fleet-parasol": { id: "fleet-parasol", name: PARASOL_NAME, status: "built", ...MADE_BY["fleet-parasol"], variants: PARASOL_SHIPS, defaultVariant: "parasol" },
  "fleet-atc": { id: "fleet-atc", name: "SPX small craft (ATC)", status: "built", ...MADE_BY["fleet-atc"], variants: ATC_VARIANTS, defaultVariant: "crew-shuttle" },
  "fleet-drone": { id: "fleet-drone", name: "SPX repair drone", status: "built", ...MADE_BY["fleet-drone"], variants: DRONE_VARIANTS, defaultVariant: "repair-drone" },
  "fleet-insets-ship-01": { id: "fleet-insets-ship-01", name: SHIP_01_INSET_ROCKET.name, status: "built", ...MADE_BY["fleet-ship-01"], variants: SHIP_01_INSET_ROCKET.variants, defaultVariant: SHIP_01_INSET_ROCKET.variants[0].id },
  "fleet-insets-parasol": { id: "fleet-insets-parasol", name: "Parasol insets / パラソルの詳細図", status: "built", ...MADE_BY["fleet-parasol"], variants: PARASOL_INSETS, defaultVariant: "parasol-hinge" },
  "fleet-ship-03": { id: "fleet-ship-03", name: "ISV 宮本 Miyamoto, SPX-452", status: "built", ...MADE_BY["fleet-ship-03"], variants: SHIP_03_VARIANTS, defaultVariant: "miyamoto" },
  "fleet-ship-ariake": { id: "fleet-ship-ariake", name: "ISV 有明 Ariake, SPX-186", status: "built", ...MADE_BY["fleet-ship-ariake"], variants: ARIAKE_VARIANTS, defaultVariant: "ariake" },
  "fleet-insets-ship-03": { id: "fleet-insets-ship-03", name: SHIP_03_INSET_ROCKET.name, status: "built", ...MADE_BY["fleet-ship-03"], variants: SHIP_03_INSET_ROCKET.variants, defaultVariant: SHIP_03_INSET_ROCKET.variants[0].id },
  "fleet-02": { id: "fleet-02", name: "ISV 加美鳴 Kaminari, first design", status: "built", ...MADE_BY["fleet-02"], variants: SHIP_02_VARIANTS, defaultVariant: "fleet-02" },
  "fleet-02-original": { id: "fleet-02-original", name: "ISV 加美鳴 Kaminari, first design", status: "built", ...MADE_BY["fleet-02-original"], variants: SHIP_02_ORIGINAL_VARIANTS, defaultVariant: "fleet-02" },
  "fleet-kaminari": { id: "fleet-kaminari", name: "ISV 加美鳴 Kaminari, SPX-207", status: "built", ...MADE_BY["fleet-kaminari"], variants: KAMINARI_VARIANTS.a, defaultVariant: "fleet-kaminari" },
  "fleet-emiake": { id: "fleet-emiake", name: "ISV 笑明 Emiake, SPX-109", status: "built", ...MADE_BY["fleet-emiake"], variants: KAMINARI_VARIANTS.b, defaultVariant: "fleet-emiake" },
  "fleet-romaryu": { id: "fleet-romaryu", name: "ISV 羅馬龍 Romaryū, SPX-118", status: "built", ...MADE_BY["fleet-romaryu"], variants: KAMINARI_VARIANTS.c, defaultVariant: "fleet-romaryu" },
  "cruise-ship": { id: "cruise-ship", name: "Cruise ships", status: "built", ...MADE_BY["cruise-ship"], variants: CRUISE_SHIP_VARIANTS, defaultVariant: "icon-of-the-seas" },
  starbase: { id: "starbase", name: "Starbase", status: "built", ...MADE_BY["starbase"], variants: STARBASE_VARIANTS, defaultVariant: "launch-site" },
});

const PLANNED: readonly Omit<PlannedRocket, "country">[] = [];

/**
 * Rockets with sourced facts and no shape yet.
 *
 * @example
 * ```ts
 * import { PLANNED_ROCKETS } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(PLANNED_ROCKETS.map((rocket) => rocket.name));
 * ```
 */
export const PLANNED_ROCKETS: readonly PlannedRocket[] = PLANNED.map((rocket) => ({ ...rocket, country: countryOf(rocket.id) }));

/**
 * Finds a rocket's variant, with its sourced sizes.
 *
 * @param rocket A rocket's id.
 * @param id A variant's id. Left out, null or undefined: the rocket's default variant.
 * @returns The variant, or undefined when the rocket or the variant is not known.
 * @example
 * ```ts
 * import { variantOf } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const v3 = variantOf("starship", "v3");
 * console.log(v3?.facts.height.value, variantOf("starship", "v99"));
 * ```
 */
export function variantOf(rocket: string, id?: string | null): TaggedVariant | undefined {
  const entry = Object.hasOwn(ROCKETS, rocket) ? ROCKETS[rocket] : undefined;
  return entry?.variants.find((variant) => variant.id === (id ?? entry.defaultVariant));
}

/** The group of the craft that other packages and pages bring. It joins `MAKERS` with the first of them, so a page without any does not show an empty group. */
export const GUEST = "guest" as MakerId;

/** Takes a craft from outside into the list (see `addCraft`). */
export function takeRocket(rocket: Omit<RocketEntry, "status" | "maker" | "variants"> & { variants: readonly Variant[] }, inSpace: boolean): void {
  if (inSpace) IN_SPACE.add(rocket.id);
  const variants = rocket.variants.map((variant) => ({ ...variant, view: { tiltMax: inSpace ? 90 : 45 }, tags: rocket.tags }));
  (ROCKETS as Record<string, RocketEntry>)[rocket.id] = { ...rocket, status: "built", maker: GUEST, variants };
}

/**
 * A part's name for a rocket's slot in a variant.
 *
 * @param rocket A rocket's id.
 * @param variant A variant's id.
 * @param slot A slot name.
 * @returns The id of the part that stands in that slot.
 * @example
 * ```ts
 * import { partIdOf } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(partIdOf("starship", "v3", "booster"));
 * ```
 */
export const partIdOf = (rocket: string, variant: string, slot: string): string => variantOf(rocket, variant)?.partIds?.[slot] ?? `${rocket}-${variant}-${slot}`;

/**
 * What to call a slot.
 *
 * @example
 * ```ts
 * import { SLOT_NAMES } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(SLOT_NAMES["booster"]);
 * ```
 */
export const SLOT_NAMES: Readonly<Record<string, string>> = {
  ...SHIP_02_SLOT_NAMES,
  ...CONCEPT_SLOT_NAMES,
  ...FLEET_SLOT_NAMES,
  ...SHIP_01_SLOT_NAMES,
  ...KYOTORI_SLOT_NAMES,
  ...PARASOL_SLOT_NAMES,
  ...SHIP_03_SLOT_NAMES,
  drone: "Repair drone",
  ...ATC_SLOT_NAMES,
  booster: "Super Heavy",
  ship: "Ship",
  "first-stage": "First stage",
  "second-stage": "Second stage",
  fairing: "Fairing",
  capsule: "Capsule",
  trunk: "Trunk",
  centre: "Centre core with its upper stage",
  "side-left": "Side booster, left",
  "side-right": "Side booster, right",
  vehicle: "Whole vehicle",
  "third-stage": "Third stage",
  adapter: "Adapter",
  "service-module": "Service module",
  "escape-tower": "Escape tower",
  "external-tank": "External tank",
  "srb-left": "Solid rocket booster, left",
  "srb-right": "Solid rocket booster, right",
  "srb-near": "Solid rocket booster, near",
  "srb-far": "Solid rocket booster, far",
  orbiter: "Orbiter",
  "upper-stage": "Upper stage",
  "descent": "Descent stage",
  lid: "Lid",
  "ascent": "Ascent stage",
  "csm": "Apollo command and service module",
  "docking-module": "Docking module",
  tail: "Tail unit",
  tub: "Spinning tub",
  "fourth-stage": "Fourth stage",
  "fifth-stage": "Fifth stage",
  payload: "Payload and escape tower",
  "aft-shroud": "Aft shroud",
  "upper-interstage": "Upper interstage",
  "booster-9": "Booster 9",
  "booster-8": "Booster 8",
  "booster-7": "Booster 7",
  "booster-6": "Booster 6",
  "booster-5": "Booster 5",
  "booster-section": "Booster section",
  "equipment-section": "Equipment section",
  "forward-shell": "Forward shell",
  "light-shield": "Light shield",
  "aperture-door": "Aperture door",
  "array-left": "Solar array, left",
  "array-right": "Solar array, right",
  "antenna-near": "High-gain antenna, near side",
  "antenna-far": "High-gain antenna, far side",
  tianhe: "Tianhe core module",
  hub: "Docking node",
  "shenzhou-forward": "Shenzhou, forward port",
  "shenzhou-nadir": "Shenzhou, nadir port",
  tianzhou: "Tianzhou, aft port",
  wentian: "Wentian laboratory",
  mengtian: "Mengtian laboratory",
  "tianhe-arrays": "Tianhe's solar wings",
  "wentian-arrays": "Wentian's solar wings",
  "mengtian-arrays": "Mengtian's solar wings",
  zvezda: "Zvezda",
  zarya: "Zarya",
  unity: "Unity with PMA-1",
  destiny: "Destiny",
  harmony: "Harmony with PMA-2",
  "soyuz-aft": "Visiting craft, Zvezda's aft port",
  "soyuz-zvezda-nadir": "Visiting craft, Zvezda's nadir port",
  "soyuz-zvezda-zenith": "Visiting craft, Zvezda's zenith port",
  "soyuz-zarya-nadir": "Visiting craft, Zarya's nadir port",
  airlock: "Airlock",
  columbus: "Columbus",
  kibo: "Kibo",
  "truss-s0": "Truss S0",
  "truss-s1": "Truss S1",
  "truss-p1": "Truss P1",
  "truss-s3-s4": "Truss S3 and S4",
  "truss-p3-p4": "Truss P3 and P4",
  "truss-s5": "Truss S5",
  "truss-p5": "Truss P5",
  "truss-s6": "Truss S6",
  "truss-p6": "Truss P6",
  "arrays-s4": "Solar arrays on S4",
  "arrays-p4": "Solar arrays on P4",
  "arrays-s6": "Solar arrays on S6",
  "arrays-p6": "Solar arrays on P6",
  "radiators-starboard": "Radiators, starboard",
  "radiators-port": "Radiators, port",
  car: "The Roadster",
  starman: "Starman",
  ground: "The ground and the road",
  pads: "The pads",
  "tank-farm": "The tank farm",
  "on-pad": "On the pad",
  "mega-bays": "The Mega Bays",
  starfactory: "Starfactory",
  garden: "The rocket garden",
  sign: "The sign's place",
  village: "The village",
  tower: "Tower",
  mount: "Mount",
  arms: "Arms",
  deck: "Deck and hull",
  pad: "Landing pad",
  landed: "Landed first stage",
  "booster-1": "Booster 1",
  "booster-2": "Booster 2",
  "booster-3": "Booster 3",
  "booster-4": "Booster 4",
  spine: "Truss spine",
  drive: "Drive raft",
  reactor: "Reactor hall",
  "tank-1": "Fuel tank 1",
  "tank-2": "Fuel tank 2",
  "tank-3": "Fuel tank 3",
  "tank-4": "Fuel tank 4",
  "radiator-starboard": "Radiator wing, starboard",
  "radiator-port": "Radiator wing, port",
  "radiators-stowed": "Stowed radiator packs",
  "cargo-1": "Cargo station 1",
  "cargo-2": "Cargo station 2",
  "cargo-3": "Cargo station 3",
  "cargo-4": "Cargo station 4",
  dock: "Dock and works",
  farm: "Farm drum",
  "habitat-a": "Habitat ring A",
  "habitat-b": "Habitat ring B",
  command: "Command citadel",
  shield: "Bow shield",
  "reactor-inside": "Reactors, inside",
  "tank-inside": "Propellant and tank works, inside",
  "cargo-inside": "Cargo, inside the containers",
  "dock-inside": "Hangar and works, inside",
  "farm-inside": "Farm terraces, inside",
  "habitat-inside": "Habitat decks, inside",
  "command-inside": "Bridge and crew decks, inside",
  verniers: "Vernier clusters",
  "shadow-shield": "Shadow shield",
  "propellant-lines": "Propellant lines",
  pod: "Mission pod",
  soyuz: "Soyuz spacecraft",
  craft: "Spacecraft",
};
