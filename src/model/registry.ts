// Every part there is, with its record and how to make its pieces. A new rocket adds its rows here and nothing else changes.
import { DRAGON_VARIANTS } from "../data/dragon.ts";
import { FALCON_9_VARIANTS, FALCON_HEAVY_VARIANTS } from "../data/falcon.ts";
import { STARSHIP_VARIANTS } from "../data/starship.ts";
import type { Figure, Variant } from "../data/types.ts";
import { partTags } from "../data/modelTags.ts";
import type { RocketTagId } from "../data/tags.ts";
import type { CreditId } from "../data/credits.ts";
import type { PartKind, PartRecord } from "../parts.ts";
import type { Piece } from "./pieces.ts";
import { capsule, centreCore, DRAGON_DRAWS, falconFairing, falconFirstStage, FALCON_DRAWS, falconSecondStage, grasshopper, merlin, sideBooster, trunk } from "./falcon.ts";
import { FALCON_1_VARIANTS } from "../data/falcon1.ts";
import { SATURN_V_VARIANTS } from "../data/saturn.ts";
import { FALCON_1_BUILDS } from "./falcon1.ts";
import { SATURN_V_BUILDS } from "./saturn.ts";
import { SHUTTLE_VARIANTS } from "../data/shuttle.ts";
import { SHUTTLE_BUILDS } from "./shuttle.ts";
import { SLS_VARIANTS } from "../data/sls.ts";
import { SLS_BUILDS } from "./sls.ts";
import { NEW_GLENN_VARIANTS } from "../data/newglenn.ts";
import { NEW_GLENN_BUILDS } from "./newglenn.ts";
import { ELECTRON_VARIANTS } from "../data/electron.ts";
import { ELECTRON_BUILDS } from "./electron.ts";
import { VULCAN_VARIANTS } from "../data/vulcan.ts";
import { VULCAN_BUILDS } from "./vulcan.ts";
import { ARIANE_5_VARIANTS } from "../data/ariane5.ts";
import { ARIANE_6_VARIANTS } from "../data/ariane6.ts";
import { ARIANE_5_BUILDS } from "./ariane5.ts";
import { ARIANE_6_BUILDS } from "./ariane6.ts";
import { ATLAS_V_VARIANTS } from "../data/atlasv.ts";
import { ATLAS_V_BUILDS } from "./atlasv.ts";
import { DELTA_IV_HEAVY_VARIANTS } from "../data/deltaiv.ts";
import { DELTA_IV_HEAVY_BUILDS } from "./deltaiv.ts";
import { H3_VARIANTS } from "../data/h3.ts";
import { H3_BUILDS } from "./h3.ts";
import { LONG_MARCH_5_VARIANTS } from "../data/longmarch5.ts";
import { LONG_MARCH_5_BUILDS } from "./longmarch5.ts";
import { SOYUZ_VARIANTS } from "../data/soyuz.ts";
import { SOYUZ_BUILDS } from "./soyuz.ts";
import { N1_VARIANTS } from "../data/n1.ts";
import { N1_BUILDS } from "./n1.ts";
import { TITAN_II_GLV_VARIANTS } from "../data/titan2glv.ts";
import { TITAN_II_GLV_BUILDS } from "./titan2glv.ts";
import { CHINA_RECOVERY_SHIP_VARIANTS, DRONESHIP_VARIANTS, LANDING_ZONE_VARIANTS, RECOVERY_SHIP_VARIANTS } from "../data/landing.ts";
import { CHINA_RECOVERY_SHIP_BUILDS, CRUISE_SHIP_BUILDS, DRONESHIP_BUILDS, LANDING_ZONE_BUILDS, RECOVERY_SHIP_BUILDS } from "./landing.ts";
import { TOWER_VARIANTS } from "../data/tower.ts";
import { TOWER_BUILDS } from "./tower.ts";
import { LUNAR_MODULE_VARIANTS } from "../data/lunarmodule.ts";
import { LUNAR_MODULE_BUILDS } from "./lunarmodule.ts";
import { APOLLO_SOYUZ_VARIANTS } from "../data/apollosoyuz.ts";
import { APOLLO_SOYUZ_BUILDS } from "./apollosoyuz.ts";
import { GEMINI_VARIANTS } from "../data/gemini.ts";
import { GEMINI_BUILDS } from "./gemini.ts";
import { MERCURY_VARIANTS } from "../data/mercury.ts";
import { MERCURY_BUILDS } from "./mercury.ts";
import { SATURN_IB_VARIANTS } from "../data/saturnib.ts";
import { SATURN_IB_BUILDS } from "./saturnib.ts";
import { NEW_SHEPARD_VARIANTS } from "../data/newshepard.ts";
import { NEW_SHEPARD_BUILDS } from "./newshepard.ts";
import { ATLAS_LV_3B_VARIANTS } from "../data/atlasmercury.ts";
import { ATLAS_LV_3B_BUILDS } from "./atlasmercury.ts";
import { VOSTOK_K_VARIANTS } from "../data/vostokk.ts";
import { VOSTOK_K_BUILDS } from "./vostokk.ts";
import { PROTON_VARIANTS } from "../data/proton.ts";
import { PROTON_BUILDS } from "./proton.ts";
import { ENERGIA_VARIANTS } from "../data/energia.ts";
import { ENERGIA_BUILDS } from "./energia.ts";
import { LONG_MARCH_2F_VARIANTS } from "../data/longmarch2f.ts";
import { LONG_MARCH_2F_BUILDS } from "./longmarch2f.ts";
import { H2A_VARIANTS } from "../data/h2a.ts";
import { H2A_BUILDS } from "./h2a.ts";
import { H2B_VARIANTS } from "../data/h2b.ts";
import { H2B_BUILDS } from "./h2b.ts";
import { DELTA_II_VARIANTS } from "../data/deltaii.ts";
import { DELTA_II_BUILDS } from "./deltaii.ts";
import { LVM3_VARIANTS } from "../data/lvm3.ts";
import { LVM3_BUILDS } from "./lvm3.ts";
import { PSLV_VARIANTS } from "../data/pslv.ts";
import { PSLV_BUILDS } from "./pslv.ts";
import { VEGA_C_VARIANTS } from "../data/vegac.ts";
import { VEGA_C_BUILDS } from "./vegac.ts";
import { ANTARES_VARIANTS } from "../data/antares.ts";
import { ANTARES_BUILDS } from "./antares.ts";
import { FIREFLY_ALPHA_VARIANTS } from "../data/fireflyalpha.ts";
import { FIREFLY_ALPHA_BUILDS } from "./fireflyalpha.ts";
import { PEGASUS_VARIANTS } from "../data/pegasus.ts";
import { PEGASUS_BUILDS } from "./pegasus.ts";
import { NEUTRON_VARIANTS } from "../data/neutron.ts";
import { NEUTRON_BUILDS } from "./neutron.ts";
import { LONG_MARCH_3B_VARIANTS } from "../data/longmarch3b.ts";
import { LONG_MARCH_3B_BUILDS } from "./longmarch3b.ts";
import { MERCURY_REDSTONE_VARIANTS } from "../data/mercuryredstone.ts";
import { MERCURY_REDSTONE_BUILDS } from "./mercuryredstone.ts";
import { JUPITER_C_VARIANTS } from "../data/jupiterc.ts";
import { JUPITER_C_BUILDS } from "./jupiterc.ts";
import { ISS_VARIANTS } from "../data/iss.ts";
import { ISS_BUILDS } from "./iss.ts";
import { VOYAGER_VARIANTS } from "../data/voyager.ts";
import { VOYAGER_BUILDS } from "./voyager.ts";
import { JUNO_VARIANTS } from "../data/juno.ts";
import { JUNO_BUILDS } from "./juno.ts";
import { JWST_VARIANTS } from "../data/jwst.ts";
import { ROMAN_VARIANTS } from "../data/roman.ts";
import { JWST_BUILDS } from "./jwst.ts";
import { ROMAN_BUILDS } from "./roman.ts";
import { PARKER_VARIANTS } from "../data/parker.ts";
import { PARKER_BUILDS } from "./parker.ts";
import { NEW_HORIZONS_VARIANTS } from "../data/new-horizons.ts";
import { NEW_HORIZONS_BUILDS } from "./new-horizons.ts";
import { CASSINI_VARIANTS } from "../data/cassini.ts";
import { CASSINI_BUILDS } from "./cassini.ts";
import { GALILEO_VARIANTS } from "../data/galileo.ts";
import { GALILEO_BUILDS } from "./galileo.ts";
import { PIONEER_VARIANTS } from "../data/pioneer.ts";
import { PIONEER_BUILDS } from "./pioneer.ts";
import { EUROPA_VARIANTS } from "../data/europa.ts";
import { EUROPA_BUILDS } from "./europa.ts";
import { AGENA_VARIANTS } from "../data/agena.ts";
import { FREEDOM_VARIANTS } from "../data/freedom7.ts";
import { CRAWLER_VARIANTS } from "../data/crawler.ts";
import { VIKING_LANDER_VARIANTS } from "../data/vikingLander.ts";
import { AGENA_BUILDS } from "./agena.ts";
import { FREEDOM_BUILDS } from "./freedom7.ts";
import { CRAWLER_BUILDS } from "./crawler.ts";
import { VIKING_LANDER_BUILDS } from "./vikingLander.ts";
import { STARLINK_VARIANTS } from "../data/starlink.ts";
import { STARLINK_BUILDS } from "./starlink.ts";
import { LAGEOS_VARIANTS } from "../data/lageos.ts";
import { LAGEOS_BUILDS } from "./lageos.ts";
import { EXPLORER_VARIANTS } from "../data/explorer.ts";
import { EXPLORER_BUILDS } from "./explorer.ts";
import { SKYLAB_VARIANTS } from "../data/skylab.ts";
import { MIR_VARIANTS } from "../data/mir.ts";
import { TIANGONG_1_VARIANTS } from "../data/tiangong1.ts";
import { VANGUARD_VARIANTS } from "../data/vanguard.ts";
import { SKYLAB_BUILDS } from "./skylab.ts";
import { MIR_BUILDS } from "./mir.ts";
import { TIANGONG_1_BUILDS } from "./tiangong1.ts";
import { CAPSULE_BUILDS, CAPSULE_VARIANTS } from "./capsules.ts";
import { CARGO_BUILDS, CARGO_VARIANTS } from "./cargo.ts";
import { SPACEPLANE_BUILDS, SPACEPLANE_VARIANTS } from "./spaceplanes.ts";
import { SHENZHOU_BUILDS, SHENZHOU_BUILD_VARIANTS } from "./shenzhou.ts";
import { X_37B_BUILDS, X_37B_VARIANTS } from "./x37b.ts";
import { BURAN_BUILD_VARIANTS, BURAN_BUILDS } from "./buran.ts";
import { SURVEYOR_BUILDS, SURVEYOR_VARIANTS } from "./surveyor.ts";
import { LUNA_9_BUILDS, LUNA_9_VARIANTS } from "./luna9.ts";
import { LUNOKHOD_1_BUILDS, LUNOKHOD_1_VARIANTS } from "./lunokhod.ts";
import { CHANGE_5_BUILDS, CHANGE_5_VARIANTS } from "./change5.ts";
import { VIKRAM_BUILDS, VIKRAM_VARIANTS } from "./vikram.ts";
import { SLIM_BUILDS, SLIM_VARIANTS } from "./slim.ts";
import { BLUE_MOON_MARK_1_BUILDS, BLUE_MOON_MARK_1_VARIANTS } from "./bluemoon.ts";
import { STARSHIP_HLS_BUILDS, STARSHIP_HLS_VARIANTS } from "./starshiphls.ts";
import { VANGUARD_BUILDS } from "./vanguard.ts";
import { SPUTNIK_VARIANTS } from "../data/sputnik.ts";
import { SPUTNIK_BUILDS } from "./sputnik.ts";
import { HUBBLE_VARIANTS } from "../data/hubble.ts";
import { HUBBLE_BUILDS } from "./hubble.ts";
import { TIANGONG_VARIANTS } from "../data/tiangong.ts";
import { TIANGONG_BUILDS } from "./tiangong.ts";
import { ROADSTER_VARIANTS } from "../data/roadster.ts";
import { ROADSTER_BUILDS } from "./roadster.ts";
import { DRONE_VARIANTS } from "../data/drone.ts";
import { DRONE_BUILDS } from "./drone.ts";
import { ATC_VARIANTS } from "../data/atc.ts";
import { ATC_BUILDS } from "./atc.ts";
import { DRAGON_INSIDE_BUILDS } from "./dragoninside.ts";
import { STARBASE_VARIANTS } from "../data/starbase.ts";
import { STARBASE_BUILDS } from "./starbase.ts";
import { SHIP_02_VARIANTS } from "../data/ship02.ts";
import { SHIP_02_BUILDS } from "./ship02.ts";
import { SHIP_02_ALTERNATES, SHIP_02_CARDS, SHIP_02_VARIANT_PARTS } from "./fleet/ship-02/index.ts";
import type { StackBuild } from "./stacks.ts";
import { groupOf } from "../data/fleet.ts";
import { SHIP_01_ENTRIES, SHIP_01_INSET_ENTRIES } from "./ship-01.ts";
import { KYOTORI_ENTRIES } from "./ship-kyotori.ts";
import { PARASOL_ENTRIES } from "./ship-parasol.ts";
import { SHIP_03_ENTRIES, SHIP_03_INSET_ENTRIES } from "./ship-03.ts";
import { CONCEPT_ENTRIES } from "./kaminari-concepts.ts";
import { hardpointEntries, insetEntries, kitEntries, kitSwaps, SAMPLE_SHIPS, shipParts, type KitSwaps } from "./fleet/kit.ts";
import { CONCEPT_FACES, conceptHull, miyamotoHull } from "./fleet/markingSets.ts";
import { boosterPieces, flap, gridFin, raptor, shipPieces, STARSHIP_DRAWS } from "./starship.ts";

/**
 * A part: its record, and the code that makes its shapes when they are needed.
 *
 * @example
 * ```ts
 * import type { PartEntry } from "@johnmorrisdotca/uchusen-rockets/craft";
 * import { partEntry } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const ship: PartEntry | undefined = partEntry("starship-v3-ship");
 * console.log(ship?.pieces().length);
 * ```
 */
export interface PartEntry {
  record: PartRecord;
  pieces: () => Piece[];
}

const blankFigure: Figure = { value: null, source: null, note: "No source gives this part's size: it is drawn from photographs." };
const STAGE = "stage" as const;

/** Which licensed model paints which part. */
const PAINTED: Readonly<Record<string, { file: string; credit: CreditId; ownNozzle?: true }>> = {
  "starship-v2-booster": { file: "starship-v1-booster.glb", credit: "clarence365-s24b7" },
  "starship-v2-ship": { file: "starship-v2-ship.glb", credit: "clarence365-block3" },
  "starship-v3-booster": { file: "starship-v3-booster.glb", credit: "clarence365-block3" },
  "starship-v3-ship": { file: "starship-v3-ship.glb", credit: "clarence365-block3" },
  "starship-v4-booster": { file: "starship-v4-booster.glb", credit: "clarence365-block3" },
  "starship-v4-ship": { file: "starship-v4-ship.glb", credit: "clarence365-block3" },
  "starship-v1-booster": { file: "starship-v1-booster.glb", credit: "clarence365-s24b7" },
  "starship-v1-ship": { file: "starship-v1-flight1-ship.glb", credit: "clarence365-s24b7" },
  "starship-v1-flight1-booster": { file: "starship-v1-flight1-booster.glb", credit: "clarence365-s24b7" },
  "starship-v1-flight1-ship": { file: "starship-v1-flight1-ship.glb", credit: "clarence365-s24b7" },
  "starship-2019-ship": { file: "starship-2019-ship.glb", credit: "martiandays-2019" },
  "falcon-9-v1.0-first-stage": { file: "falcon-9-v1.0-first-stage.glb", credit: "stanley-falcon-9" },
  "falcon-9-v1.0-second-stage": { file: "falcon-9-v1.0-second-stage.glb", credit: "stanley-falcon-9", ownNozzle: true },
  "falcon-9-v1.0-fairing": { file: "falcon-9-v1.0-fairing.glb", credit: "stanley-falcon-9" },
  "falcon-9-v1.1-first-stage": { file: "falcon-9-v1.1-first-stage.glb", credit: "stanley-falcon-9" },
  "falcon-9-v1.1-second-stage": { file: "falcon-9-v1.1-second-stage.glb", credit: "stanley-falcon-9", ownNozzle: true },
  "falcon-9-v1.1-fairing": { file: "falcon-9-block-5-fairing.glb", credit: "stanley-falcon-9" },
  "falcon-9-ft-first-stage": { file: "falcon-9-ft-first-stage.glb", credit: "stanley-falcon-9" },
  "falcon-9-ft-second-stage": { file: "falcon-9-block-5-second-stage.glb", credit: "stanley-falcon-9", ownNozzle: true },
  "falcon-9-ft-fairing": { file: "falcon-9-block-5-fairing.glb", credit: "stanley-falcon-9" },
  "falcon-9-block-5-first-stage": { file: "falcon-9-block-5-first-stage.glb", credit: "stanley-falcon-9" },
  "falcon-9-block-5-second-stage": { file: "falcon-9-block-5-second-stage.glb", credit: "stanley-falcon-9", ownNozzle: true },
  "falcon-9-block-5-fairing": { file: "falcon-9-block-5-fairing.glb", credit: "stanley-falcon-9" },
  "dragon-dragon-2-capsule": { file: "dragon-dragon-2-capsule.glb", credit: "kubaha-dragon-2" },
  "dragon-dragon-2-trunk": { file: "dragon-dragon-2-trunk.glb", credit: "kubaha-dragon-2" },
  "dragon-cargo-dragon-2-capsule": { file: "dragon-cargo-dragon-2-capsule.glb", credit: "kubaha-dragon-2" },
  "dragon-cargo-dragon-2-trunk": { file: "dragon-cargo-dragon-2-trunk.glb", credit: "kubaha-dragon-2" },
  "dragon-dragon-1-capsule": { file: "dragon-dragon-1-capsule.glb", credit: "progressth-dragon-1" },
  "dragon-dragon-1-trunk": { file: "dragon-dragon-1-trunk.glb", credit: "progressth-dragon-1" },
  "falcon-heavy-falcon-heavy-centre": { file: "falcon-heavy-falcon-heavy-centre.glb", credit: "stanley-falcon-9" },
  "falcon-heavy-falcon-heavy-side-left": { file: "falcon-heavy-falcon-heavy-side.glb", credit: "stanley-falcon-9" },
  "falcon-heavy-falcon-heavy-side-right": { file: "falcon-heavy-falcon-heavy-side.glb", credit: "stanley-falcon-9" },
  "grasshopper-grasshopper-vehicle": { file: "grasshopper-grasshopper-vehicle.glb", credit: "echo3-grasshopper" },
};

const DRAWN_FROM: Readonly<Record<string, string>> = {
  v1: "This package's code for the two line looks, sized from the block table, proportions judged from photographs of Block 1. The painted look is Clarence365's Ship 24 and Booster 7, the first flight's, with the vented hot-staging ring of the later flights added in code from photographs of Booster 9 with Ship 25.",
  "v1-flight1": "This package's code for the two line looks, Clarence365's Ship 24 and Booster 7 for the painted look, both at the sourced sizes.",
  v2: "This package's code for the two line looks, sized from the block table; parts' proportions judged from photographs and the documented flap changes. No licensed model that could be used shows Block 2, so the painted ship is rebuilt from Clarence365's Block 3 ship, which has the same length, flaps and raceways: what only Block 3 wears is taken off after photographs of Ship 37, a payload slot is added in code and the engines are those of Clarence365's Ship 24. Its booster is the one this package paints for Block 1.",
  v3: "This package's code for the two line looks, proportions measured from Clarence365's Block 3 at the sourced sizes; Clarence365's model for the painted look.",
  v4: "This package's code for the two line looks, Clarence365's Block 3 for the painted look, lengthened in its plain hull to Block 4's announced sizes, with the six announced vacuum engines. Thin evidence: no source shows its parts.",
  "2019": "This package's code for the two line looks, proportions measured from MartianDays' model; MartianDays' model for the painted look. An artist's model of a design.",
};

const entries: PartEntry[] = [];

const KIND_OF_SLOT: Readonly<Record<string, PartKind>> = { booster: "booster", ship: "ship" };

function starshipPart(variant: Variant, slot: "booster" | "ship"): PartEntry {
  const draw = STARSHIP_DRAWS[variant.id];
  const id = `starship-${variant.id}-${slot}`;
  const height = slot === "booster" ? draw.boosterHeight : draw.shipHeight;
  const diameter = draw.radius * 2;
  return {
    record: {
      id,
      kind: KIND_OF_SLOT[slot],
      name: `${slot === "booster" ? "Super Heavy" : "Ship"}, ${variant.name}`,
      rocket: "starship",
      trueTo: [variant.id],
      height,
      diameter,
      sourced: { height: variant.facts.parts[slot] ?? blankFigure, diameter: variant.facts.diameter },
      joints: slot === "booster" ? { top: { kind: STAGE, y: height, diameter } } : { bottom: { kind: STAGE, y: 0, diameter } },
      painted: PAINTED[id] ?? null,
      drawnFrom: DRAWN_FROM[variant.id],
    },
    pieces: () => (slot === "booster" ? boosterPieces(draw) : shipPieces(draw)),
  };
}

for (const variant of STARSHIP_VARIANTS) for (const slot of variant.slots) entries.push(starshipPart(variant, slot as "booster" | "ship"));

/** A small part on its own: nothing to mate with, sizes as drawn. */
function detail(id: string, kind: PartKind, name: string, height: number, diameter: number, sourced: { height: Figure; diameter: Figure }, pieces: () => Piece[]): PartEntry {
  return { record: { id, kind, name, rocket: "starship", trueTo: [], height, diameter, sourced, joints: {}, painted: null, drawnFrom: "This package's code." }, pieces };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Falcon 9, Dragon, Falcon Heavy and Grasshopper

const facts = (variants: readonly Variant[], id: string, slot: string): { height: Figure; diameter: Figure } => {
  const variant = variants.find((one) => one.id === id);
  const height = variant?.facts.parts[slot];
  return { height: height?.brief ? { ...blankFigure, note: `${height.value} m, ${height.brief}.` } : (height ?? blankFigure), diameter: variant?.facts.diameter ?? blankFigure };
};

const FROM_EARLY: Readonly<Record<string, string>> = {
  "v1.0": "This package's code for the two line looks, sized from sourced totals; parts' proportions judged from photographs. The painted look is made by this package round the engines and raceways of Stanley Creative's Falcon 9, changed to this version: nine engines three by three, a white interstage, no legs or fins. The photographs read here do not show the plate its engines come through.",
  "v1.1": "This package's code for the two line looks, sized from sourced totals; parts' proportions judged from photographs. The painted look is Stanley Creative's Falcon 9, changed to this version: white interstage and legs, no grid fins. The first v1.1 flew without legs, and the last ones carried small grid fins.",
  ft: "This package's code for the two line looks, sized from sourced totals; parts' proportions judged from photographs. The painted look is Stanley Creative's Falcon 9, changed to this version: white interstage and legs, and the small aluminium grid fins, which this package made.",
};
const FROM_F9 = "This package's code for the two line looks, proportions taken from Stanley Creative's Falcon 9 at the sourced sizes; Stanley Creative's model for the painted look. It shows Block 5: black interstage and legs, grid fins.";

for (const id of Object.keys(FALCON_DRAWS)) {
  const d = FALCON_DRAWS[id];
  const painted = (slot: string) => PAINTED[`falcon-9-${id}-${slot}`] ?? null;
  const drawnFrom = FROM_EARLY[id] ?? FROM_F9;
  entries.push(
    { record: { id: `falcon-9-${id}-first-stage`, kind: "first-stage", name: `First stage, Falcon 9 ${id}`, rocket: "falcon-9", trueTo: id === "block-5" ? [id, "block-5-dragon-2"] : id === "v1.0" ? [id, "v1.0-dragon"] : [id], height: d.first.height, diameter: 3.7, sourced: facts(FALCON_9_VARIANTS, id, "first-stage"), joints: { top: { kind: "stage", y: d.first.height, diameter: 3.7 } }, painted: painted("first-stage"), drawnFrom }, pieces: () => falconFirstStage(id) },
    { record: { id: `falcon-9-${id}-second-stage`, kind: "second-stage", name: `Second stage, Falcon 9 ${id}`, rocket: "falcon-9", trueTo: id === "block-5" ? [id, "block-5-dragon-2"] : id === "v1.0" ? [id, "v1.0-dragon"] : [id], height: d.second.height, diameter: 3.7, sourced: facts(FALCON_9_VARIANTS, id, "second-stage"), joints: { bottom: { kind: "stage", y: d.second.joint, diameter: 3.7 }, top: { kind: "stage", y: d.second.height, diameter: 3.7 } }, painted: painted("second-stage"), drawnFrom }, pieces: () => falconSecondStage(id) },
    { record: { id: `falcon-9-${id}-fairing`, kind: "fairing", name: `Fairing, Falcon 9 ${id}`, rocket: "falcon-9", trueTo: [id], height: d.fairing.height, diameter: d.fairing.radius * 2, sourced: { height: facts(FALCON_9_VARIANTS, id, "fairing").height, diameter: blankFigure }, joints: { bottom: { kind: "stage", y: 0, diameter: 3.7 } }, painted: painted("fairing"), drawnFrom }, pieces: () => falconFairing(id) },
  );
}

const DRAGON_FROM: Readonly<Record<string, string>> = {
  "dragon-1": "This package's code for the two line looks, proportions taken from ProgressTH's model; ProgressTH's model for the painted look. It shows the original Dragon 1, with solar wings, not Cargo Dragon 2.",
  "dragon-2": "This package's code for the two line looks, proportions taken from KUBAHA's model; KUBAHA's model for the painted look. It shows Crew Dragon, with windows.",
  "cargo-dragon-2": "This package's code for the two line looks, on Dragon 2's sourced sizes, with no windows as its article says. The painted look is KUBAHA's Crew Dragon, changed to the cargo version as photographs show it: windows and engine bays closed, two fins instead of four.",
};
for (const variant of DRAGON_VARIANTS) {
  const d = DRAGON_DRAWS[variant.id];
  if (!d) continue;
  const trueTo = variant.id === "dragon-2" ? [variant.id, "block-5-dragon-2"] : variant.id === "dragon-1" ? [variant.id, "v1.0-dragon"] : [variant.id];
  const joint = 3.7;
  entries.push(
    { record: { id: `dragon-${variant.id}-trunk`, kind: "trunk", name: `Trunk, ${variant.name}`, rocket: "dragon", trueTo, height: d.trunk, diameter: d.trunkRadius * 2, sourced: { height: variant.facts.parts.trunk, diameter: blankFigure }, joints: { bottom: { kind: "stage", y: 0, diameter: joint }, top: { kind: "stage", y: d.trunk, diameter: joint } }, painted: PAINTED[`dragon-${variant.id}-trunk`] ?? null, drawnFrom: DRAGON_FROM[variant.id] }, pieces: () => trunk(d) },
    { record: { id: `dragon-${variant.id}-capsule`, kind: "capsule", name: `Capsule, ${variant.name}`, rocket: "dragon", trueTo, height: d.capsule, diameter: d.baseRadius * 2, sourced: { height: variant.facts.parts.capsule, diameter: variant.facts.diameter }, joints: { bottom: { kind: "stage", y: d.nest, diameter: joint } }, painted: PAINTED[`dragon-${variant.id}-capsule`] ?? null, drawnFrom: DRAGON_FROM[variant.id] }, pieces: () => capsule(d) },
  );
}

const FH_FROM = "This package's code for the two line looks, proportions taken from Antonio_Adams's low-poly model at the sourced sizes. The painted look is Stanley Creative's Falcon 9, changed to Falcon Heavy as photographs show it: a white interstage over a thin black ring, nose cones and struts, which this package made. Its centre core, upper stage and fairing stay one part. It is shown new, before a flight.";
const FH_SIDE_HEIGHT = 45.6;
const FH_OFFSET = 4.25;
const figure = (value: number, source: Figure["source"]): Figure => ({ value, source });
entries.push(
  { record: { id: "falcon-heavy-falcon-heavy-centre", kind: "first-stage", name: "Falcon Heavy centre core, with its upper stage and fairing", rocket: "falcon-heavy", trueTo: ["falcon-heavy"], height: 70, diameter: 5.2, sourced: { height: figure(70, "wikipedia-falcon-heavy"), diameter: { ...blankFigure, note: "3.7 m the core; 5.2 m the fairing." } }, joints: {}, painted: PAINTED["falcon-heavy-falcon-heavy-centre"], drawnFrom: FH_FROM }, pieces: () => centreCore(70, 1.85) },
  { record: { id: "falcon-heavy-falcon-heavy-side-left", kind: "first-stage", name: "Falcon Heavy side booster, left", rocket: "falcon-heavy", trueTo: ["falcon-heavy", "test-flight"], height: FH_SIDE_HEIGHT, diameter: 3.7, strapOn: { x: -FH_OFFSET, z: 0 }, sourced: { height: blankFigure, diameter: figure(3.7, "wikipedia-falcon-heavy") }, joints: {}, painted: PAINTED["falcon-heavy-falcon-heavy-side-left"], drawnFrom: FH_FROM }, pieces: () => sideBooster(FH_SIDE_HEIGHT, 1.85, -1) },
  { record: { id: "falcon-heavy-falcon-heavy-side-right", kind: "first-stage", name: "Falcon Heavy side booster, right", rocket: "falcon-heavy", trueTo: ["falcon-heavy", "test-flight"], height: FH_SIDE_HEIGHT, diameter: 3.7, strapOn: { x: FH_OFFSET, z: 0 }, sourced: { height: blankFigure, diameter: figure(3.7, "wikipedia-falcon-heavy") }, joints: {}, painted: PAINTED["falcon-heavy-falcon-heavy-side-right"], drawnFrom: FH_FROM }, pieces: () => sideBooster(FH_SIDE_HEIGHT, 1.85, 1) },
  { record: { id: "grasshopper-grasshopper-vehicle", kind: "test-vehicle", name: "Grasshopper, test vehicle", rocket: "grasshopper", trueTo: ["grasshopper"], height: 32, diameter: 3.2, reach: { min: [-5.41, 0, -5.41], max: [5.41, 32.01, 5.41] }, sourced: { height: figure(32, "wikipedia-grasshopper"), diameter: blankFigure }, joints: {}, painted: PAINTED["grasshopper-grasshopper-vehicle"], drawnFrom: "This package's code for the two line looks, proportions taken from Echo_3's low-poly model at the sourced height; that model for the painted look." }, pieces: () => grasshopper(32) },
);

// ---------------------------------------------------------------------------------------------------------------------------------
// Rockets drawn wholly by this package's code, from their tables

const stackFacts = [...ROADSTER_VARIANTS, ...FALCON_HEAVY_VARIANTS, ...DRONE_VARIANTS, ...ATC_VARIANTS, ...HUBBLE_VARIANTS, ...ROMAN_VARIANTS, ...ISS_VARIANTS, ...TIANGONG_VARIANTS, ...JUPITER_C_VARIANTS, ...MERCURY_VARIANTS, ...MERCURY_REDSTONE_VARIANTS, ...GEMINI_VARIANTS, ...APOLLO_SOYUZ_VARIANTS, ...LUNAR_MODULE_VARIANTS, ...STARBASE_VARIANTS, ...DRAGON_VARIANTS, ...TOWER_VARIANTS, ...DRONESHIP_VARIANTS, ...LANDING_ZONE_VARIANTS, ...RECOVERY_SHIP_VARIANTS, ...CHINA_RECOVERY_SHIP_VARIANTS, ...SOYUZ_VARIANTS, ...NEW_GLENN_VARIANTS, ...ELECTRON_VARIANTS, ...VULCAN_VARIANTS, ...ARIANE_5_VARIANTS, ...ARIANE_6_VARIANTS, ...ATLAS_V_VARIANTS, ...DELTA_IV_HEAVY_VARIANTS, ...H3_VARIANTS, ...LONG_MARCH_5_VARIANTS, ...N1_VARIANTS, ...TITAN_II_GLV_VARIANTS, ...LONG_MARCH_3B_VARIANTS, ...NEUTRON_VARIANTS, ...PEGASUS_VARIANTS, ...FIREFLY_ALPHA_VARIANTS, ...ANTARES_VARIANTS, ...VEGA_C_VARIANTS, ...PSLV_VARIANTS, ...LVM3_VARIANTS, ...DELTA_II_VARIANTS, ...H2B_VARIANTS, ...H2A_VARIANTS, ...LONG_MARCH_2F_VARIANTS, ...ENERGIA_VARIANTS, ...PROTON_VARIANTS, ...VOSTOK_K_VARIANTS, ...ATLAS_LV_3B_VARIANTS, ...NEW_SHEPARD_VARIANTS, ...SATURN_IB_VARIANTS, ...SLS_VARIANTS, ...FALCON_1_VARIANTS, ...SATURN_V_VARIANTS, ...SHUTTLE_VARIANTS, ...SHIP_02_VARIANTS, ...VOYAGER_VARIANTS, ...JUNO_VARIANTS, ...JWST_VARIANTS, ...PARKER_VARIANTS, ...CASSINI_VARIANTS, ...GALILEO_VARIANTS, ...PIONEER_VARIANTS, ...NEW_HORIZONS_VARIANTS, ...EUROPA_VARIANTS, ...VIKING_LANDER_VARIANTS, ...CRAWLER_VARIANTS, ...AGENA_VARIANTS, ...FREEDOM_VARIANTS, ...STARLINK_VARIANTS, ...LAGEOS_VARIANTS, ...SPUTNIK_VARIANTS, ...EXPLORER_VARIANTS, ...VANGUARD_VARIANTS, ...SKYLAB_VARIANTS, ...MIR_VARIANTS, ...TIANGONG_1_VARIANTS, ...CAPSULE_VARIANTS, ...CARGO_VARIANTS, ...SPACEPLANE_VARIANTS, ...SHENZHOU_BUILD_VARIANTS, ...X_37B_VARIANTS, ...BURAN_BUILD_VARIANTS, ...SURVEYOR_VARIANTS, ...LUNA_9_VARIANTS, ...LUNOKHOD_1_VARIANTS, ...CHANGE_5_VARIANTS, ...VIKRAM_VARIANTS, ...SLIM_VARIANTS, ...BLUE_MOON_MARK_1_VARIANTS, ...STARSHIP_HLS_VARIANTS];
const stacks: readonly StackBuild[] = [...ROADSTER_BUILDS, ...DRONE_BUILDS, ...ATC_BUILDS, ...HUBBLE_BUILDS, ...ROMAN_BUILDS, ...ISS_BUILDS, ...TIANGONG_BUILDS, ...JUPITER_C_BUILDS, ...MERCURY_BUILDS, ...MERCURY_REDSTONE_BUILDS, ...GEMINI_BUILDS, ...APOLLO_SOYUZ_BUILDS, ...LUNAR_MODULE_BUILDS, ...STARBASE_BUILDS, ...DRAGON_INSIDE_BUILDS, ...TOWER_BUILDS, ...DRONESHIP_BUILDS, ...LANDING_ZONE_BUILDS, ...RECOVERY_SHIP_BUILDS, ...CHINA_RECOVERY_SHIP_BUILDS, ...CRUISE_SHIP_BUILDS, ...SOYUZ_BUILDS, ...NEW_GLENN_BUILDS, ...ELECTRON_BUILDS, ...VULCAN_BUILDS, ...ARIANE_5_BUILDS, ...ARIANE_6_BUILDS, ...ATLAS_V_BUILDS, ...DELTA_IV_HEAVY_BUILDS, ...H3_BUILDS, ...LONG_MARCH_5_BUILDS, ...N1_BUILDS, ...TITAN_II_GLV_BUILDS, ...LONG_MARCH_3B_BUILDS, ...NEUTRON_BUILDS, ...PEGASUS_BUILDS, ...FIREFLY_ALPHA_BUILDS, ...ANTARES_BUILDS, ...VEGA_C_BUILDS, ...PSLV_BUILDS, ...LVM3_BUILDS, ...DELTA_II_BUILDS, ...H2B_BUILDS, ...H2A_BUILDS, ...LONG_MARCH_2F_BUILDS, ...ENERGIA_BUILDS, ...PROTON_BUILDS, ...VOSTOK_K_BUILDS, ...ATLAS_LV_3B_BUILDS, ...NEW_SHEPARD_BUILDS, ...SATURN_IB_BUILDS, ...SLS_BUILDS, ...FALCON_1_BUILDS, ...SATURN_V_BUILDS, ...SHUTTLE_BUILDS, ...SHIP_02_BUILDS, ...VOYAGER_BUILDS, ...JUNO_BUILDS, ...JWST_BUILDS, ...PARKER_BUILDS, ...CASSINI_BUILDS, ...GALILEO_BUILDS, ...PIONEER_BUILDS, ...NEW_HORIZONS_BUILDS, ...EUROPA_BUILDS, ...VIKING_LANDER_BUILDS, ...CRAWLER_BUILDS, ...AGENA_BUILDS, ...FREEDOM_BUILDS, ...STARLINK_BUILDS, ...LAGEOS_BUILDS, ...SPUTNIK_BUILDS, ...EXPLORER_BUILDS, ...VANGUARD_BUILDS, ...SKYLAB_BUILDS, ...MIR_BUILDS, ...TIANGONG_1_BUILDS, ...CAPSULE_BUILDS, ...CARGO_BUILDS, ...SPACEPLANE_BUILDS, ...SHENZHOU_BUILDS, ...X_37B_BUILDS, ...BURAN_BUILDS, ...SURVEYOR_BUILDS, ...LUNA_9_BUILDS, ...LUNOKHOD_1_BUILDS, ...CHANGE_5_BUILDS, ...VIKRAM_BUILDS, ...SLIM_BUILDS, ...BLUE_MOON_MARK_1_BUILDS, ...STARSHIP_HLS_BUILDS];
for (const build of stacks)
  for (const part of build.parts) {
    // two rockets may have a variant of one name: Saturn IB's "skylab" and the station itself
    const { height, diameter } = facts(stackFacts.filter((variant) => variant.rocket === build.rocket), build.variant, part.slot);
    entries.push({
      record: {
        id: `${build.rocket}-${build.variant}-${part.slot}`,
        kind: part.kind,
        name: part.name,
        rocket: build.rocket,
        trueTo: [build.variant, ...(part.alsoTrueTo ?? [])],
        height: part.height,
        diameter: part.diameter,
        ...(part.fitWidth === undefined ? {} : { fitWidth: part.fitWidth }),
        ...(part.reach === undefined ? {} : { reach: part.reach }),
        sourced: { height, diameter: part.sourcedDiameter ?? diameter },
        joints: { ...(part.top ? { top: { kind: STAGE, y: part.top[0], diameter: part.top[1] } } : {}), ...(part.bottom ? { bottom: { kind: STAGE, y: part.bottom[0], diameter: part.bottom[1] } } : {}) },
        ...(part.place ? { strapOn: part.place } : {}),
        painted: part.painted ?? null,
        drawnFrom: build.drawnFrom,
      },
      pieces: part.pieces,
    });
  }

// Mercury-Redstone reuses the capsule already drawn for Friendship 7, as a record of its own so that the part is named for the vehicle it is in (the Mercury spacecraft), not for a flight it did not make. The capsule's own record and file stay as they are: this one mates in the launch vehicle, and is true for it alone.
{
  const capsule = entries.find((entry) => entry.record.id === "mercury-friendship-7-capsule");
  if (capsule) {
    entries.push({
      record: {
        ...capsule.record,
        id: "mercury-redstone-capsule",
        name: "Mercury spacecraft",
        trueTo: ["redstone"],
        joints: {
          bottom: { kind: STAGE, y: 0, diameter: 1.78 },
          top: { kind: STAGE, y: capsule.record.height, diameter: 1.8 },
        },
      },
      pieces: capsule.pieces,
    });
  }
}

// The Atlas LV-3B carries the same spacecraft and the same escape tower, again as records of their own
for (const [slot, from] of [["capsule", "mercury-redstone-capsule"], ["escape-tower", "mercury-redstone-redstone-escape-tower"]] as const) {
  const home = entries.find((entry) => entry.record.id === from);
  if (home) entries.push({ record: { ...home.record, id: `atlas-lv-3b-${slot}`, rocket: slot === "capsule" ? home.record.rocket : "atlas-lv-3b", trueTo: ["mercury"] }, pieces: home.pieces });
}

// Falcon Heavy's test flight with a second-generation Roadster: its side boosters are the same pieces and the same painted model as Falcon Heavy's own, one record each so a painted model stays true to the two versions at most
for (const id of ["test-flight-second-generation", "test-flight-second-generation-2"])
  for (const side of ["left", "right"]) {
    const home = entries.find((entry) => entry.record.id === `falcon-heavy-falcon-heavy-side-${side}`);
    if (home) entries.push({ record: { ...home.record, id: `falcon-heavy-${id}-side-${side}`, trueTo: [id] }, pieces: home.pieces });
  }

// the other modules for Ship 02's hardpoints: each stands in the same slot and place as the standard one, and is true for the variants that use it
entries.push(...hardpointEntries(SHIP_02_ALTERNATES, SHIP_02_VARIANT_PARTS, (like) => entries.find((entry) => entry.record.id === `fleet-02-fleet-02-${like}`)));

// two engines of Ship 02, each modelled on its own for its card: the main drive's fusion torch nozzle and a vernier cluster
for (const card of SHIP_02_CARDS) entries.push({ record: { id: card.id, kind: "engine", name: card.name, rocket: "fleet-02", trueTo: [], height: card.height, diameter: card.diameter, sourced: { height: { value: card.height, source: "uchusen-fleet-ship-02" }, diameter: { value: card.diameter, source: "uchusen-fleet-ship-02" } }, joints: {}, painted: null, drawnFrom: "This package's own fictional design: see docs/fleet/ship-02.md." }, pieces: card.pieces });

const RAPTOR_DIAMETER: Figure = { value: 1.3, source: "wikipedia-raptor", note: "The family's engine diameter." };
const RAPTOR_LENGTH: Figure = { value: 3.1, source: "wikipedia-raptor", note: "The family's length." };
const b3 = STARSHIP_DRAWS.v3;
const b2 = STARSHIP_DRAWS.v2;
entries.push(
  detail("raptor-sea-level", "engine", "Raptor, sea-level", 3.1, 1.24, { height: RAPTOR_LENGTH, diameter: RAPTOR_DIAMETER }, () => raptor([0, 0], 0, "sea")),
  detail("raptor-vacuum", "engine", "Raptor, vacuum", 4.4, 2.3, { height: blankFigure, diameter: blankFigure }, () => raptor([0, 0], 0, "vacuum")),
  detail("grid-fin-four", "fin", "Grid fin, Blocks 1 and 2", 0.9, 2.9, { height: blankFigure, diameter: blankFigure }, () => gridFin(90, 0, b2.radius, b2.fins.reach, b2.fins.width, b2.fins.thick, false)),
  detail("grid-fin-three", "fin", "Grid fin, Block 3", 0.9, 3.4, { height: blankFigure, diameter: blankFigure }, () => gridFin(90, 0, b3.radius, b3.fins.reach, b3.fins.width, b3.fins.thick, true)),
  detail("flap-aft", "flap", "Aft flap", 11.6, 3.8, { height: blankFigure, diameter: blankFigure }, () => [flap(b3.aft, 1)]),
  detail("flap-forward", "flap", "Forward flap, Blocks 2 and 3", 8.1, 4.7, { height: blankFigure, diameter: blankFigure }, () => [flap(b3.forward, 1)]),
  detail("merlin-sea-level", "engine", "Merlin, sea-level", 2, 0.92, { height: blankFigure, diameter: blankFigure }, () => merlin([0, 0], 0, 0.46, 2)),
);

// The fleet kit: each module alone, with its cutaway, and the sample ships
entries.push(...kitEntries(groupOf), ...insetEntries(), ...SHIP_01_ENTRIES, ...KYOTORI_ENTRIES, ...PARASOL_ENTRIES, ...SHIP_01_INSET_ENTRIES, ...SHIP_03_ENTRIES, ...SHIP_03_INSET_ENTRIES, ...CONCEPT_ENTRIES);
/** The kit sample ships' mounts, by variant id: every place another module of the kit can stand in, by collar. */
export const SAMPLE_SWAPS: Readonly<Record<string, KitSwaps>> = {};
/** The ids of the parts that exist only to stand in another module's place on a kit ship. The module itself ships as its own part, so these ship no file of their own. */
export const SWAP_STAND_INS: ReadonlySet<string> = new Set();
for (const id of ["hauler"]) {
  const made = shipParts(`fleet-samples-${id}`, SAMPLE_SHIPS[id], { detail: 0.25 }, "fleet-samples", id);
  entries.push(...made.entries);
  const swaps = kitSwaps(`fleet-samples-${id}`, SAMPLE_SHIPS[id], { detail: 0.25 });
  (SAMPLE_SWAPS as Record<string, KitSwaps>)[id] = swaps;
  for (const alternate of swaps.alternates) (SWAP_STAND_INS as Set<string>).add(alternate.id);
  entries.push(...hardpointEntries(swaps.alternates, {}, (like) => made.entries.find((entry) => entry.record.id === `fleet-samples-${id}-${like}`)));
}
entries.push(...Object.keys(CONCEPT_FACES).flatMap((id) => [...conceptHull(id), ...miyamotoHull(id)]));

/**
 * Every part of every rocket, each with its record: its real size in metres, the joints it mates at, and where its shape came from.
 *
 * @example
 * ```ts
 * import { PART_ENTRIES } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(PART_ENTRIES.length, PART_ENTRIES[0]?.record.name);
 * ```
 */
export const PART_ENTRIES: readonly (PartEntry & { record: PartRecord & { readonly tags: readonly RocketTagId[] } })[] = entries.map((entry) => ({
  ...entry,
  record: { ...entry.record, tags: partTags(entry.record) },
}));
const byId = new Map(PART_ENTRIES.map((entry) => [entry.record.id, entry]));
/** Takes a part from outside (see `addCraft`). It is found by its id, and `PART_ENTRIES` stays this package's own. */
export const takePart = (entry: PartEntry, tags: readonly RocketTagId[]): void => void byId.set(entry.record.id, { ...entry, record: { ...entry.record, tags: ["part", ...tags] } });
/**
 * Finds a part by its id.
 *
 * @param id A part's id.
 * @returns The part's entry, or undefined for an id that is not a part.
 * @example
 * ```ts
 * import { partEntry } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(partEntry("raptor-vacuum")?.record.height, partEntry("nonsense"));
 * ```
 */
export const partEntry = (id: string): (typeof PART_ENTRIES)[number] | undefined => byId.get(id);
