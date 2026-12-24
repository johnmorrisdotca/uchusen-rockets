// Surveyor 3, NASA's lunar lander, the one that Apollo 12's crew walked to. The sizes are from NASA's data archive and the Smithsonian's record of its engineering model, read 2026-12-24.
import type { Figure, Variant } from "./types.ts";

const N = "nssdca-surveyor-3" as const;
const S = "si-surveyor" as const;

export const SURVEYOR_TALL = 3.05;
export const SURVEYOR_WIDE = 4.27;

export const SURVEYOR_VARIANTS: readonly Variant[] = [
  {
    id: "surveyor",
    rocket: "surveyor",
    name: "Surveyor",
    status: "flown",
    firstWord: "Launched",
    firstFlight: { value: "1967-04-17", source: N, note: "Surveyor 3, on an Atlas-Centaur. Surveyor 1, the first of the seven, was launched on 1966-05-30." },
    slots: ["craft"],
    facts: {
      height: { value: SURVEYOR_TALL, source: S, note: "10 feet, the engineering model's height.", others: [{ value: 3, source: N, note: "About 3 metres tall." }] },
      diameter: { value: SURVEYOR_WIDE, source: S, note: "14 feet, with the legs down. The archive's page says that the footpads stretch 4.3 m from the middle, which is this whole width and not half of it." },
      parts: { craft: { value: SURVEYOR_TALL, source: S } },
      engines: { craft: { value: "3 vernier engines", source: N, note: "Small engines whose thrust can be changed. The large solid motor in the middle was dropped before the landing." } },
      more: {
        landing: { value: "1967-04-20", source: N, note: "In the Ocean of Storms. It touched down three times, because its engines kept firing." },
        mass: { value: 1026, source: N, note: "In kilograms, at launch." },
        massAtLanding: { value: 296, source: N, note: "In kilograms." },
      },
      sizes: {
        "Sampler's arm": { value: 1.5, source: N, note: "With a scoop 12 cm long and 5 cm wide at its end. It is drawn part of the way out." },
      },
    },
    note: "Surveyor 3 as it stood on the Moon, with its legs down and its sampler's arm out. Apollo 12's crew walked to it on 1969-11-20 and brought its camera home. The height and the width are the Smithsonian's for the engineering model. Where everything stands on the frame is measured on the general arrangement drawing in Hughes Aircraft's description of the spacecraft of 1964, and the colours are judged from the Smithsonian's photographs. The solar panel and the flat antenna turn on the mast and are drawn as they stand in the museum. The photographs show the engineering model, which has the same frame. No name, flag or mark is drawn.",
  },
];
