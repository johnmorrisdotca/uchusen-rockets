// How far each variant's view may be tipped: 90 degrees for a craft in space, 45 for a rocket or a site on the ground.
import assert from "node:assert/strict";
import { test } from "vitest";
import { ROCKETS, variantOf } from "../src/index.ts";

const SPACE = ["dragon", "lunar-module", "apollo-soyuz", "gemini", "mercury", "iss", "hubble", "tiangong", "roadster", "voyager", "juno", "jwst", "roman", "parker-solar-probe", "cassini", "galileo", "pioneer", "new-horizons", "europa-clipper", "viking-lander", "starlink", "lageos", "sputnik-1", "explorer-1", "vanguard-1", "skylab", "mir", "tiangong-1", "agena", "freedom-7", "orion", "starliner", "soyuz-ms", "progress-ms", "htv", "htv-x", "atv", "cygnus", "dream-chaser", "shenzhou", "tianzhou", "x-37b", "buran", "surveyor", "luna-9", "lunokhod-1", "change-5", "vikram", "slim", "blue-moon-mark-1", "starship-hls", "fleet-ship-03", "fleet-ship-ariake", "fleet-02"];
const GROUND = ["starship", "falcon-9", "falcon-heavy", "saturn-v", "space-shuttle", "sls", "new-glenn", "electron", "vulcan-centaur", "ariane-5", "ariane-6", "atlas-v", "delta-iv-heavy", "h3", "long-march-5", "mercury-redstone", "long-march-3b", "neutron", "pegasus", "firefly-alpha", "antares", "vega-c", "pslv", "lvm3", "delta-ii", "h2b", "h2a", "long-march-2f", "energia", "proton", "vostok-k", "atlas-lv-3b", "new-shepard", "saturn-ib", "n1", "titan-ii-glv", "soyuz", "jupiter-c", "grasshopper", "falcon-1", "droneship", "recovery-ship", "china-recovery-ship", "cruise-ship", "landing-zone", "launch-tower", "starbase", "crawler"];

test("every variant says how far its view may tip, and it is 45 or 90", () => {
  for (const rocket of Object.values(ROCKETS)) for (const variant of rocket.variants) assert.ok([45, 90].includes(variant.view?.tiltMax ?? 0), `${rocket.id} ${variant.id}`);
});

test("craft in space and the fleet tip to 90, rockets on the ground to 45", () => {
  for (const id of SPACE) for (const variant of ROCKETS[id].variants) assert.equal(variant.view?.tiltMax, 90, `${id} ${variant.id}`);
  for (const id of GROUND) for (const variant of ROCKETS[id].variants) assert.equal(variant.view?.tiltMax, 45, `${id} ${variant.id}`);
});

test("every fleet kit sample is a craft in space; the lists above leave no rocket out", () => {
  for (const [id, rocket] of Object.entries(ROCKETS)) {
    if (id.startsWith("fleet")) for (const variant of rocket.variants) assert.equal(variant.view?.tiltMax, 90, `${id} ${variant.id}`);
    else assert.ok([...SPACE, ...GROUND].includes(id), `${id} is in neither list`);
  }
  assert.equal(variantOf("starship", "v3")?.view?.tiltMax, 45);
  assert.equal(variantOf("iss")?.view?.tiltMax, 90);
});
