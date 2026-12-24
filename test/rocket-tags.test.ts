import assert from "node:assert/strict";
import { test } from "vitest";
import { filterCraft, pickerCatalogue } from "../demo/pickerModel.ts";
import {
  findParts, findRockets, findRocketVariants, partEntry, PART_ENTRIES, PLANNED_ROCKETS,
  rocketFacets, ROCKETS, TAGS, type RocketTagId, variantOf,
} from "../src/index.ts";

const tagsById = new Map(TAGS.map((tag) => [tag.id, tag]));

test("tag vocabulary has unique IDs, translations and acyclic parents", () => {
  assert.equal(tagsById.size, TAGS.length);
  for (const tag of TAGS) {
    assert.match(tag.id, /^[a-z]+(?:-[a-z]+)*$/);
    assert.match(tag.reading, /^[\p{Script=Hiragana}ー]+$/u, tag.id);
    for (const locale of ["en", "ja", "fr"] as const) {
      assert.ok(tag[locale].trim(), `${tag.id} ${locale}`);
      assert.ok(tag.search[locale].length && tag.search[locale].every((word) => word.trim()), `${tag.id} ${locale}`);
    }
    const seen = new Set<RocketTagId>([tag.id]);
    for (let parent = tag.parent; parent; parent = tagsById.get(parent)?.parent) {
      assert.ok(tagsById.has(parent), parent);
      assert.ok(!seen.has(parent), `Tag cycle at ${parent}`);
      seen.add(parent);
    }
  }
});

test("every family, variant and part uses sorted tags with their parents", () => {
  const used = new Set<RocketTagId>();
  const rockets = Object.values(ROCKETS);
  const variants = rockets.flatMap((rocket) => rocket.variants);
  for (const record of [...rockets, ...variants, ...PLANNED_ROCKETS, ...PART_ENTRIES.map((part) => part.record)]) {
    assert.ok(record.tags.length > 0, record.id);
    assert.deepEqual(record.tags, [...new Set(record.tags)].sort(), record.id);
    for (const id of record.tags) {
      const tag = tagsById.get(id);
      assert.ok(tag, id);
      assert.ok(!tag.parent || record.tags.includes(tag.parent), record.id);
      used.add(id);
    }
  }
  assert.deepEqual([...used].sort(), [...tagsById.keys()].sort());
  for (const rocket of rockets) {
    assert.deepEqual(rocket.tags, [...new Set(rocket.variants.flatMap((variant) => variant.tags))].sort(), rocket.id);
  }
  assert.ok(variantOf("dragon", "dragon-2")?.tags.includes("crew-capsule"));
  assert.ok(!variantOf("dragon", "cargo-dragon-2")?.tags.includes("crew-capsule"));
  assert.ok(variantOf("sls", "block-1")?.tags.includes("crew-capsule"));
  assert.ok(variantOf("fleet-samples", "hauler")?.tags.includes("cargo-module"));
  assert.ok(partEntry("fleet-samples-hauler-container-12-5")?.record.tags.includes("cargo-module"));
  assert.ok(partEntry("raptor-vacuum")?.record.tags.includes("engine"));
  assert.equal(variantOf("starship", "v4")?.status, "announced");
  assert.equal(variantOf("fleet-samples", "hauler")?.status, "fictional");
});

test("kind search uses IDs, plurals, Japanese readings and French words", () => {
  assert.ok(findRockets("crew capsules").some((rocket) => rocket.id === "freedom-7"));
  for (const search of ["space-telescope", "宇宙望遠鏡", "うちゅうぼうえんきょう", "télescopes spatiaux", "telescopes spatiaux"]) {
    assert.deepEqual(findRockets(search).map((rocket) => rocket.id).sort(), ["hubble", "jwst", "roman"], search);
  }
  assert.deepEqual(findRockets("recovery ships").map((rocket) => rocket.id).sort(), ["china-recovery-ship", "droneship", "recovery-ship"]);
  assert.ok(findParts("upper stages", { rocket: "falcon-9" }).some(({ record }) => record.id === "falcon-9-block-5-second-stage"));
  assert.equal(findRockets("dragon")[0]?.id, "dragon");
  assert.equal(findParts("raptor-vacuum")[0]?.record.id, "raptor-vacuum");
  assert.equal(findRockets("Hubble spacecraft")[0]?.id, "hubble");
  assert.deepEqual(findRocketVariants("crew capsules", { maker: "spacex" }).filter(({ rocket }) => rocket.id === "dragon").map(({ variant }) => variant.id), [
    "dragon-2", "crew-dragon-inside",
  ]);
  const ships = findRocketVariants("recovery ships");
  assert.deepEqual(ships.map(({ variant }) => variant.id).sort(), ["asog", "bob", "doug", "freedom-star", "harvey-stone", "jacklyn", "jrti", "jrti-2015", "liberty-star", "linghangzhe", "megan", "ms-chief", "ms-tree", "ocisly", "roi", "shannon", "tianju", "xingji-guihang", "youll-thank-me-later"]);
  assert.equal(findRockets(" ").length, Object.keys(ROCKETS).length);
  for (const find of [findRockets, findRocketVariants, findParts]) assert.deepEqual(find("zarmelvox"), []);
});

test("tag filters and facet counts use the matching families and their parents", () => {
  assert.deepEqual(findRockets("", { tag: ["space-telescope", "recovery-ship"] }).map((rocket) => rocket.id).sort(), [
    "china-recovery-ship", "droneship", "hubble", "jwst", "recovery-ship", "roman",
  ]);
  assert.deepEqual(findRockets("crew capsules", { maker: "spacex", tag: "launch-vehicle" }).map((rocket) => rocket.id), ["falcon-9"]);
  const { tags } = rocketFacets("", { tag: "space-telescope" });
  assert.equal(tags["space-telescope"], 3);
  assert.equal(tags.spacecraft, 3);
  assert.equal(tags["space-station"], 0);
  assert.equal(rocketFacets("recovery ships").tags["recovery-ship"], 3);
  assert.equal(rocketFacets("zarmelvox").tags.spacecraft, 0);
});

test("the ship picker searches kinds alongside its existing kind and maker filters", () => {
  const rows = pickerCatalogue();
  assert.deepEqual(filterCraft(rows, { kind: "craft", family: "nasa", search: "宇宙望遠鏡" }).map((row) => row.rocket).sort(), [
    "hubble", "jwst", "roman",
  ]);
  assert.deepEqual(filterCraft(rows, { kind: "all", family: "all", search: "recovery ships" }).map((row) => row.rocket).sort(), ["china-recovery-ship", "droneship", "recovery-ship"]);
  assert.deepEqual(filterCraft(rows, { kind: "fleet", family: "all", search: "recovery ships" }), []);
  assert.ok(filterCraft(rows, { kind: "craft", family: "all", search: "crew capsules" }).some((row) => row.rocket === "dragon"));
});

test("a short or partial word finds no kind from inside another word", () => {
  for (const search of ["ion", "sas", "pace"]) {
    assert.deepEqual(findParts(search), [], search);
  }
  assert.deepEqual(findRockets("lescope"), []);
  // One word from each of two kinds is not a kind.
  assert.deepEqual(findRockets("crewed station"), []);
  assert.ok(findRockets("rocket").some((rocket) => rocket.id === "saturn-v"));
});

test("fleet fittings are not ground equipment, and a swapped module keeps its kind", () => {
  for (const id of ["fleet-02-fleet-02-radiator-port", "fleet-kaminari-fleet-kaminari-cargo-1", "fleet-romaryu-fleet-romaryu-cradle-1"]) {
    assert.ok(!partEntry(id)?.record.tags.includes("ground-equipment"), id);
  }
  assert.ok(partEntry("fleet-kaminari-fleet-kaminari-cargo-1")?.record.tags.includes("cargo-module"));
  assert.ok(partEntry("fleet-02-fleet-02-habitat-a")?.record.tags.includes("habitat"));
  assert.ok(partEntry("fleet-samples-hauler-container-12-cold-6-as-container-12")?.record.tags.includes("cargo-module"));
  assert.ok(partEntry("agena-agena-craft")?.record.tags.includes("spacecraft"));
});
