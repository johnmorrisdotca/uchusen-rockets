import { KIT, SAMPLE_SHIPS } from "../model/fleet/kit.ts";
import type { ModuleKind } from "../model/fleet/types.ts";
import type { PartKind, PartRecord } from "../parts.ts";
import { expandTags, type RocketTagId } from "./tags.ts";
import type { Variant } from "./types.ts";

// The model named by each catalogue family. Mixed families add narrower kinds per variant.
const FAMILIES: Partial<Record<RocketTagId, readonly string[]>> = {
  "launch-vehicle": [
    "starship", "falcon-9", "falcon-heavy", "falcon-1", "saturn-v", "sls", "new-glenn", "electron",
    "vulcan-centaur", "ariane-5", "ariane-6", "atlas-v", "delta-iv-heavy", "h3", "long-march-5",
    "n1", "titan-ii-glv", "soyuz", "jupiter-c", "mercury-redstone", "saturn-ib", "new-shepard", "atlas-lv-3b", "vostok-k", "proton", "energia", "long-march-2f", "h2a", "h2b", "delta-ii", "lvm3", "pslv", "vega-c", "antares", "firefly-alpha", "pegasus", "neutron", "long-march-3b",
  ],
  booster: ["grasshopper"],
  spacecraft: [
    "dragon", "agena", "progress-ms", "htv", "htv-x", "atv", "cygnus", "dream-chaser", "tianzhou", "x-37b", "fleet-ship-01", "fleet-kyotori", "fleet-parasol", "fleet-atc", "fleet-drone", "fleet-ship-03", "fleet-ship-ariake",
    "fleet-02", "fleet-02-original", "fleet-kaminari", "fleet-emiake", "fleet-romaryu", "fleet-samples",
  ],
  "crew-capsule": ["apollo-soyuz", "gemini", "mercury", "freedom-7", "orion", "starliner", "soyuz-ms", "shenzhou"],
  lander: ["lunar-module", "viking-lander", "surveyor", "luna-9", "lunokhod-1", "change-5", "vikram", "slim", "blue-moon-mark-1", "starship-hls"],
  probe: ["voyager", "juno", "parker-solar-probe", "cassini", "galileo", "pioneer", "new-horizons", "europa-clipper"],
  satellite: ["starlink", "lageos", "explorer-1", "vanguard-1", "sputnik-1"],
  "space-telescope": ["hubble", "jwst", "roman"],
  "space-station": ["iss", "tiangong", "skylab", "mir", "tiangong-1"],
  "ground-equipment": ["crawler", "landing-zone", "starbase"],
  "launch-tower": ["launch-tower"],
  "recovery-ship": ["droneship", "recovery-ship", "china-recovery-ship"],
  "cruise-ship": ["cruise-ship"],
  shuttle: ["space-shuttle", "buran"],
  payload: ["roadster"],
  engine: ["fleet-engines"],
  habitat: ["fleet-habitats"],
  "cargo-module": ["fleet-cargo"],
  part: [
    "fleet-decks", "fleet-labs", "fleet-systems", "fleet-structure", "fleet-docking", "fleet-tanks", "fleet-markings",
    "fleet-insets", "fleet-insets-ship-01", "fleet-insets-parasol", "fleet-insets-ship-03",
  ],
};

const familyKinds = new Map(
  Object.entries(FAMILIES).flatMap(([tag, ids]) => ids.map((id) => [id, tag as RocketTagId] as const)),
);

// Cargo Dragon's capsule and trunk serve cargo, including Dragon 1 on Falcon 9.
const DRAGON_CARGO = new Set(["dragon-1", "cargo-dragon-2"]);

// Add a kind when a variant depicts another identifiable craft or a substantial assembly.
const VARIANT_KINDS: Readonly<Record<string, Readonly<Record<string, RocketTagId>>>> = {
  "space-shuttle": { stack: "launch-vehicle" },
  "launch-tower": { stack: "launch-vehicle", catch: "booster" },
  starbase: { "launch-site": "launch-tower", city: "launch-tower" },
  "fleet-atc": { "crew-shuttle": "shuttle", "survey-lander": "lander" },
};

const MODULE_KINDS: Partial<Record<ModuleKind, RocketTagId>> = {
  cargo: "cargo-module",
  engine: "engine",
  thruster: "engine",
  habitat: "habitat",
};

function kitTags(ids: readonly string[]): RocketTagId[] {
  return ids.flatMap((id) => {
    const kind = KIT[id]?.kind;
    const tag = kind && MODULE_KINDS[kind];
    return tag ? [tag] : [];
  });
}

export function variantTags(familyId: string, variant: Variant): readonly RocketTagId[] {
  const kind = familyKinds.get(familyId);
  if (kind === undefined) throw new Error(`Missing model kind for ${familyId}`);
  const tags = [kind];
  if (variant.slots.includes("capsule")) {
    const cargo = (familyId === "dragon" && DRAGON_CARGO.has(variant.id)) ||
      (familyId === "falcon-9" && variant.id === "v1.0-dragon");
    tags.push(cargo ? "cargo-module" : "crew-capsule");
  }
  if (familyId === "fleet-kyotori" && variant.slots.includes("s-core")) tags.push("space-station");
  const extra = VARIANT_KINDS[familyId]?.[variant.id];
  if (extra) tags.push(extra);
  if (variant.partIds?.module) tags.push(...kitTags([variant.partIds.module.replace(/-cutaway$/, "")]));
  if (familyId === "fleet-samples") tags.push(...kitTags(SAMPLE_SHIPS[variant.id].map((place) => place.module)));
  return expandTags(tags);
}

const PART_KINDS: Partial<Record<PartKind, RocketTagId>> = {
  booster: "booster",
  "first-stage": "booster",
  "solid-booster": "booster",
  "liquid-booster": "booster",
  "test-vehicle": "booster",
  ship: "upper-stage",
  "second-stage": "upper-stage",
  "third-stage": "upper-stage",
  "fourth-stage": "upper-stage",
  "fifth-stage": "upper-stage",
  orbiter: "shuttle",
  engine: "engine",
  trunk: "cargo-module",
  mount: "ground-equipment",
  arms: "ground-equipment",
  site: "ground-equipment",
  payload: "payload",
};

const PART_FAMILY_KINDS = new Set<RocketTagId>([
  "cargo-module", "cruise-ship", "engine", "ground-equipment", "habitat", "lander", "payload", "probe", "recovery-ship",
  "satellite", "space-station", "space-telescope",
]);

// The inventory calls these parts "module" or "spacecraft". Their catalogue slots and notes specify the role.
const PART_OVERRIDES: Readonly<Record<string, RocketTagId>> = {
  "falcon-heavy-falcon-heavy-centre": "upper-stage",
  "iss-iss-zvezda": "habitat",
  "tiangong-tiangong-tianhe": "habitat",
  "tiangong-tiangong-tianzhou": "cargo-module",
  "apollo-soyuz-apollo-soyuz-csm": "crew-capsule",
  "apollo-soyuz-apollo-soyuz-soyuz": "crew-capsule",
  "orion-orion-craft": "crew-capsule",
  "starliner-starliner-craft": "crew-capsule",
  "soyuz-ms-soyuz-ms-craft": "crew-capsule",
};

// Uncrewed craft drawn as one part.
const CARGO_SHIPS = new Set(["agena", "progress-ms", "htv", "htv-x", "atv", "cygnus", "dream-chaser", "tianzhou", "x-37b"]);

export function partTags(record: PartRecord): readonly RocketTagId[] {
  const tags: RocketTagId[] = ["part"];
  const family = familyKinds.get(record.rocket);
  const role = PART_KINDS[record.kind];
  // In the fleet, a mount or an arm is a part of the ship: a cargo station, a radiator, a fin.
  const fleetFitting = record.rocket.startsWith("fleet-") && (record.kind === "mount" || record.kind === "arms");
  if (role && !fleetFitting) tags.push(role);
  else if (family && PART_FAMILY_KINDS.has(family)) tags.push(family);
  if (record.kind === "capsule") {
    const cargo = record.rocket === "dragon" && record.trueTo.some((id) => DRAGON_CARGO.has(id));
    tags.push(cargo ? "cargo-module" : "crew-capsule");
  }
  // Escape towers are part of crewed rockets. Only the integration tower is ground equipment.
  if (record.kind === "tower" && record.rocket === "launch-tower") tags.push("launch-tower");
  const extra = PART_OVERRIDES[record.id];
  if (extra) tags.push(extra);
  if (record.rocket.startsWith("fleet-")) {
    // A sample ship's part is named for its place, and after "-as-" for the module swapped into it.
    const id = record.rocket === "fleet-samples"
      ? record.id.includes("-as-")
        ? record.id.replace(/^.*-as-/, "")
        : record.id.replace(/^fleet-samples-hauler-/, "").replace(/-\d+$/, "")
      : record.id.replace(/-cutaway$/, "");
    tags.push(...kitTags([id]));
    // The named ships' parts are not kit modules, so their names say what they are.
    if (record.rocket !== "fleet-markings") {
      if (/\bhabitat(ion)?\b|^living ring|^crew drum/i.test(record.name)) tags.push("habitat");
      if (/^cargo\b/i.test(record.name) && record.kind !== "spacecraft") tags.push("cargo-module");
    }
  }
  // These parts are each a whole craft.
  if (record.kind === "spacecraft" && (CARGO_SHIPS.has(record.rocket) || record.rocket === "fleet-atc")) {
    tags.push("spacecraft");
    if (record.id.startsWith("fleet-atc-crew-shuttle-")) tags.push("shuttle");
    if (record.id.startsWith("fleet-atc-survey-lander-")) tags.push("lander");
  }
  return expandTags(tags);
}
