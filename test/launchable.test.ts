// The list of what can be launched is what the launch itself answers, for every version of every rocket.
import { strict as assert } from "node:assert";
import { test } from "vitest";
import { WORDS } from "../demo/words.ts";
import { loadFlightPath } from "../src/flightpath/catalogue.ts";
import { raise } from "../src/launch/raise.ts";
import { LAUNCH_ROCKETS } from "../src/launch/rockets.ts";
import { LAUNCHABLE } from "../src/launchable.ts";
import { ROCKETS } from "../src/rockets.ts";

test("the list of what can be launched holds every version that the launch takes, and no other", { timeout: 120_000 }, async () => {
  const path = await loadFlightPath(LAUNCH_ROCKETS[0].flight);
  const takes: Record<string, string[]> = {};
  for (const rocket of Object.values(ROCKETS)) {
    const versions = rocket.variants.map(({ id }) => id).filter((id) => !("why" in raise(JSON.stringify({ rocket: rocket.id, variant: id }), null, path)));
    if (versions.length) takes[rocket.id] = versions;
  }
  assert.deepEqual(LAUNCHABLE, takes);
});

test("the launch page has a name in both languages for each rocket it offers, and for each version where there is a choice", () => {
  const wanted = Object.entries(LAUNCHABLE).flatMap(([rocket, versions]) => [`lh_rocket_${rocket}`, ...(versions.length > 1 ? versions.map((version) => `lh_version_${rocket}_${version}`) : [])]);
  assert.deepEqual(wanted.filter((key) => !(key in WORDS.en) || !(key in WORDS.ja)), []);
});
