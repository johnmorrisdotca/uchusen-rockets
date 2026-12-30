// What can be launched by hand: the rockets, and the versions of each, that the launch itself takes, so that a page can know without loading the launch. test/launchable.test.ts holds this to what the launch answers: nothing is chosen by hand. Falcon 9 stands first. Pure.

/**
 * The rockets that `<uchusen-launch>` can fly, by id, each with its versions that fly. A rocket or a version that is not here is refused there.
 *
 * @example
 * ```ts
 * import { LAUNCHABLE } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(LAUNCHABLE.soyuz, "starship" in LAUNCHABLE);
 * ```
 */
export const LAUNCHABLE: Readonly<Record<string, readonly string[]>> = {
  "falcon-9": ["ft", "block-5", "block-5-dragon-2"],
  starship: ["v1-flight1", "v1", "v2"],
  "falcon-heavy": ["falcon-heavy"],
  "falcon-1": ["falcon-1", "falcon-1e"],
  "saturn-v": ["saturn-v"],
  "ariane-5": ["eca", "es"],
  "atlas-v": ["401"],
  "delta-iv-heavy": ["heavy"],
  h3: ["22s", "24l"],
  "long-march-5": ["cz-5"],
  "saturn-ib": ["skylab"],
  proton: ["breeze-m"],
  "long-march-2f": ["cz-2f"],
  h2a: ["202"],
  h2b: ["h2b"],
  "delta-ii": ["7925-95"],
  lvm3: ["lvm3"],
  "vega-c": ["vega-c"],
  antares: ["230"],
  pegasus: ["pegasus-xl"],
  soyuz: ["soyuz-2", "soyuz-fg"],
};
