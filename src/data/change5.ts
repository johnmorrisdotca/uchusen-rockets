// Chang'e 5, the lander and the ascender that stood on the Moon in December 2020. No page that was read gives a size for either, so the span of the legs is the one eoPortal gives for Chang'e 3, whose lander it says is the same in structure. The dates and the weights are NASA's archive's and eoPortal's. Read 2026-12-24.
import type { Figure, Variant } from "./types.ts";

const N = "nssdca-change-5" as const;
const E = "eoportal-change-5" as const;
const E3 = "eoportal-change-3" as const;
const none = (note: string): Figure => ({ value: null, source: null, note });

export const CHANGE_5_SPAN = 4.76;
/** How high the lander's body stands above the ground: eoPortal's figure for Chang'e 3. */
export const CHANGE_5_CLEAR = 0.83;
const LIKE = "The figure for Chang'e 3. eoPortal says that Chang'e 5's lander is the same in structure.";

export const CHANGE_5: Variant = {
  id: "change-5",
  rocket: "change-5",
  name: "Chang'e 5 嫦娥5号",
  status: "flown",
  firstWord: "Launched",
  firstFlight: { value: "2020-11-23", source: N, note: "At 20:30 UT on a Long March 5 from Wenchang; it was 24 November in China." },
  slots: ["descent", "ascent"],
  facts: {
    height: none("No page that was read gives its height. It is judged from photographs against the span of the legs."),
    diameter: { value: CHANGE_5_SPAN, source: E3, estimate: true, derivation: LIKE, note: "Across the legs. The solar wings reach further." },
    parts: { descent: none("No page that was read gives it."), ascent: none("No page that was read gives it.") },
    engines: { descent: { value: "1 engine of 1,500 to 7,500 N", source: E3, estimate: true, derivation: "Chang'e 3's engine, by the same sentence of eoPortal's." }, ascent: { value: "1 engine of 3,000 N", source: N } },
    more: {
      landing: { value: "2020-12-01", source: N, note: "At 15:13 UT, near Mons Rümker in the Ocean of Storms." },
      ascent: { value: "2020-12-03", source: N, note: "At 15:10 UT the ascender left with the samples. It docked with the orbiter two days later." },
      samples: { value: 1.731, source: N, note: "In kilograms, the soil that came back to Earth on 2020-12-16 (UT)." },
      mass: { value: 8200, source: N, note: "In kilograms, all four parts at launch: the orbiter and the return capsule are not drawn." },
      landerMass: { value: 3800, source: E, note: "In kilograms, the most the lander weighs with its fuel." },
    },
    sizes: { "The body's height above the ground": { value: CHANGE_5_CLEAR, source: E3, estimate: true, derivation: LIKE } },
  },
  note: "Chang'e 5 on the Moon with its wings open: the lander, and the ascender on its back that carried the samples up. The span of the legs and the body's height above the ground are eoPortal's figures for Chang'e 3, the same lander in structure. All the rest is measured against them on photographs of two full-size models in museums. The colours are those of the real craft in the factory. The arm is drawn at work. The small flag that it unrolled, its names and its marks are left out.",
};

export const CHANGE_5_VARIANTS: readonly Variant[] = [CHANGE_5];
