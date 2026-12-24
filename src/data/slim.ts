// SLIM, Japan's small lander. The sizes and the weights are the ones on JAXA's page of the project and in its press kit; how it came to rest is JAXA's report of January 2024. Read 2026-12-24.
import type { Variant } from "./types.ts";

const J = "jaxa-slim" as const;
const K = "jaxa-slim-press-kit" as const;
const R = "jaxa-slim-landing" as const;
const N = "nssdca-slim" as const;

export const SLIM_HIGH = 2.4;
export const SLIM_WIDE = 2.7;
export const SLIM_DEEP = 1.7;

export const SLIM: Variant = {
  id: "slim",
  rocket: "slim",
  name: "SLIM",
  status: "flown",
  firstWord: "Launched",
  firstFlight: { value: "2023-09-06", source: N, note: "On an H-IIA from Tanegashima, with the telescope XRISM. It was 7 September in Japan." },
  slots: ["craft"],
  facts: {
    height: { value: SLIM_HIGH, source: J, note: "Along its engines' line, as it flew." },
    diameter: { value: SLIM_WIDE, source: J, note: "Its width." },
    parts: { craft: { value: SLIM_HIGH, source: J } },
    engines: { craft: { value: "2 engines of 500 N and 12 of 22 N", source: K, note: "NASA's archive gives the same." } },
    more: {
      landing: { value: "2024-01-19", source: N, note: "At 15:20 UT, beside the crater Shioli; it was 20 January in Japan. JAXA puts it about 55 m east of its mark, and says that it had aimed within about 10 m before one engine failed." },
      rest: { value: "on its nose, engines up", source: R, note: "One of its two engines lost its thrust 50 m up. It touched down moving sideways, tipped, and came to rest nearly upright with its engines on top and its solar cells to the west. It had been meant to lie on its back legs with the cells on top. It worked again when the Sun reached the west." },
      dryMass: { value: 190, source: J, note: "In kilograms, without fuel." },
      landedMass: { value: 210, source: J, note: "In kilograms, at the landing." },
      mass: { value: 710, source: N, note: "In kilograms, fully loaded.", others: [{ value: 700, source: K, note: "JAXA's press kit: about 700 to 730 kg at launch." }] },
    },
    sizes: { Depth: { value: SLIM_DEEP, source: J } },
  },
  note: "SLIM as it was built and as it flew, with its engines down. It did not come to rest like this: it stands on its nose on the Moon, with its engines up. The height, the width and the depth are sourced. The shape is measured on the drawings in JAXA's press kit, and the cells, the foils and the fittings are judged from its photographs of the real craft before the launch. Its five feet of printed aluminium are on the side away from the solar cells, because it was made to lie down after it touched the ground. Its two small rovers are not drawn, only the box that held them. No name, flag or mark is drawn.",
};

export const SLIM_VARIANTS: readonly Variant[] = [SLIM];
