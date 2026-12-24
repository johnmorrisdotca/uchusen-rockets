// Luna 9, the first craft to land softly on the Moon: its station open on the ground, and the whole craft that carried it. The sizes are from NASA's data archive and Rostec's page, read 2026-12-24.
import type { Figure, Variant } from "./types.ts";

const N = "nssdca-luna-9" as const;
const R = "rostec-luna-9" as const;

export const LUNA_9_TALL = 1.12;
export const LUNA_9_WIDE = 1.6;
export const LUNA_9_BALL = 0.58;
export const LUNA_9_FLIGHT_TALL = 2.7;

const LAUNCH: Figure<string> = { value: "1966-01-31", source: N, note: "On a Molniya-M rocket from Baikonur." };
const LANDING: Figure<string> = { value: "1966-02-03", source: N, note: "In the Ocean of Storms. Its first pictures from the surface came the next day, and its batteries ran out on 1966-02-06." };
const MASS: Figure = { value: 1538, source: N, note: "In kilograms, both parts together.", others: [{ value: 1583, source: "russianspaceweb-luna-9", note: "RussianSpaceWeb's figure for the probe at launch." }] };

export const LUNA_9_VARIANTS: readonly Variant[] = [
  {
    id: "luna-9",
    rocket: "luna-9",
    name: "Luna 9, open on the Moon",
    status: "flown",
    firstWord: "Launched",
    firstFlight: LAUNCH,
    slots: ["craft"],
    facts: {
      height: { value: LUNA_9_TALL, source: R, note: "To the tips of its rod antennas." },
      diameter: { value: LUNA_9_WIDE, source: R, note: "With its four petals open." },
      parts: { craft: { value: LUNA_9_TALL, source: R } },
      engines: {},
      more: {
        landing: LANDING,
        mass: { value: 99, source: N, note: "In kilograms, the station alone.", others: [{ value: 100, source: R, note: "A rounded figure." }] },
      },
      sizes: {
        "The ball": { value: LUNA_9_BALL, source: N, note: "58 cm across." },
      },
    },
    note: "The station that took the first pictures on the surface of the Moon. It fell the last metres inside two airbags, rolled to rest and opened its four petals. The height, the width and the ball are sourced. The petals, the four rod antennas, the three mirrors and the camera's turret are judged from two photographs in a NASA contractor's report of 1968, from a Soviet stamp of 1966 and from a photograph of Luna 13, which was built on the same lines. Its foil and its colours are Luna 13's, because the photographs of Luna 9 are black and white. It came to rest leaning by about 15 degrees and is drawn upright. No name, flag or mark is drawn.",
  },
  {
    id: "flight",
    rocket: "luna-9",
    name: "Luna 9, in flight",
    status: "flown",
    firstWord: "Launched",
    firstFlight: LAUNCH,
    slots: ["craft"],
    facts: {
      height: { value: LUNA_9_FLIGHT_TALL, source: N, note: "The station and its flight stage together." },
      diameter: { value: null, source: null, note: "No page that was read gives its width. It is drawn from photographs against the sourced height." },
      parts: { craft: { value: LUNA_9_FLIGHT_TALL, source: N } },
      engines: { craft: { value: "KTDU-5A and 4 small engines", source: N } },
      more: { landing: LANDING, mass: MASS },
      sizes: {
        "The station": { value: LUNA_9_BALL, source: N, note: "58 cm across, under the grey cover at the top." },
      },
    },
    note: "The whole craft on its way to the Moon, as it stands in the museums: the station under its grey cover on top, then the control section with a box on each side, the tanks and the engine's cone. The boxes were dropped before the engine fired, and the station was thrown clear about 5 m above the ground. The height is sourced. Everything else is measured against it on photographs of the craft in the Memorial Museum of Cosmonautics, seen from the side. No name, flag or mark is drawn.",
  },
];
