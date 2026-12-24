// Vikram, the lander of Chandrayaan-3. The sizes and the weight are the ones in ISRO's launch brochure, the engines and the instruments ISRO's page of the mission, and the dates NASA's data archive, read 2026-12-24.
import type { Figure, Variant } from "./types.ts";

const B = "isro-chandrayaan-3-brochure" as const;
const P = "isro-chandrayaan-3" as const;
const N = "nssdca-chandrayaan-3" as const;

export const VIKRAM_WIDE = 2;
export const VIKRAM_BODY = 1.166;
const none = (note: string): Figure => ({ value: null, source: null, note });

export const VIKRAM: Variant = {
  id: "vikram",
  rocket: "vikram",
  name: "Vikram, Chandrayaan-3",
  status: "flown",
  firstWord: "Launched",
  firstFlight: { value: "2023-07-14", source: N, note: "On an LVM3 from Sriharikota." },
  slots: ["craft"],
  facts: {
    height: none("The brochure gives the body's height, 1.166 m. No page that was read says how high it stands on its legs."),
    diameter: { value: VIKRAM_WIDE, source: B, note: "The body, which is as wide as it is long. The legs reach further." },
    parts: { craft: none("The brochure gives the body's height, 1.166 m, without the legs.") },
    engines: { craft: { value: "4 engines of 800 N and 8 of 58 N", source: P } },
    more: {
      landing: { value: "2023-08-23", source: N, note: "At 12:33 UT, the first landing near the Moon's south pole." },
      mass: { value: 1749.86, source: B, note: "In kilograms, with the rover.", others: [{ value: 1752, source: P, note: "ISRO's page of the mission." }] },
      rover: { value: 26, source: B, note: "In kilograms: Pragyan, which is not drawn." },
      power: { value: 738, source: B, note: "In watts." },
      life: { value: "1 lunar day (14 Earth days)", source: B },
    },
    sizes: {
      "Body's height": { value: VIKRAM_BODY, source: B, note: "1,166 mm." },
      "Pragyan's length": { value: 0.917, source: B, note: "917 × 750 × 397 mm." },
    },
  },
  note: "Vikram on the Moon after its rover Pragyan had rolled down the ramp. The body's width and height are sourced. The lean of its sides, the dome, the legs, the engines and the instruments are measured on ISRO's drawings of the lander against those two sizes, and the solar cells, the foils and the colours are judged from ISRO's photographs of the real craft before the launch and from the one that Pragyan took on the Moon. The engines' number is ISRO's for this lander: the one before it had a fifth. No name, flag or mark is drawn.",
};

export const VIKRAM_VARIANTS: readonly Variant[] = [VIKRAM];
