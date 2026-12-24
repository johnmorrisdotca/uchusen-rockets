// Lunokhod 1, the first rover on another world, alone and on the stage of Luna 17 that carried it. The sizes are the ones Rossiyskaya Gazeta prints and NASA's data archive gives, read 2026-12-24.
import type { Figure, Variant } from "./types.ts";

const G = "rg-lunokhod-1" as const;
const N = "nssdca-luna-17" as const;
const R = "rand-lunokhod" as const;

export const LUNOKHOD_HIGH = 1.92;
export const LUNOKHOD_WIDE = 2.15;
export const LUNOKHOD_LONG = 4.42;
export const LUNOKHOD_TRACK = 1.6;
export const LUNOKHOD_WHEEL = 0.51;
export const LUNOKHOD_TREAD = 0.2;
/** How high the rails on Luna 17's stage are. No source gives it: it is measured on a Soviet drawing against the rover's wheels. */
export const LUNA_17_DECK = 1.12;

const LAUNCH: Figure<string> = { value: "1970-11-10", source: N, note: "On a Proton rocket from Baikonur." };
const LANDING: Figure<string> = { value: "1970-11-17", source: N, note: "In the Sea of Rains. The rover rolled down the ramps soon after." };
const MASS: Figure = { value: 756, source: G, note: "In kilograms. RAND's report of 1971 gives the same." };

const LID: Figure = { value: null, source: null, note: "No page that was read gives how deep the lid is." };

export const LUNOKHOD_1_VARIANTS: readonly Variant[] = [
  {
    id: "lunokhod-1",
    rocket: "lunokhod-1",
    name: "Lunokhod 1",
    status: "flown",
    firstWord: "Launched",
    firstFlight: LAUNCH,
    slots: ["craft", "lid"],
    facts: {
      height: { value: LUNOKHOD_HIGH, source: G },
      diameter: { value: LUNOKHOD_WIDE, source: G, note: "The width at the top." },
      parts: { craft: { value: LUNOKHOD_HIGH, source: G }, lid: LID },
      engines: {},
      more: {
        landing: LANDING,
        mass: MASS,
        driven: { value: 10540, source: N, note: "In metres, in eleven lunar days. Its work ended on 1971-10-04." },
      },
      sizes: {
        "Length with the lid open": { value: LUNOKHOD_LONG, source: G },
        "Width over the wheels": { value: LUNOKHOD_TRACK, source: G },
        "A wheel": { value: LUNOKHOD_WHEEL, source: G, note: "510 mm across and 200 mm wide, eight of them, of metal mesh with titanium cleats.", others: [{ value: 0.51, source: R, note: "RAND gives the same width across." }] },
      },
    },
    note: "The first rover to drive on the Moon, steered from Earth. Its lid is open: the solar cells are on the inside of the lid, and the white top under it is the radiator. The height, the lengths, the widths and the wheels are sourced. The body, the cameras, the antennas and the instruments are judged from photographs of the rover in the Memorial Museum of Cosmonautics and of Lunokhod 3, which was built and not flown. The lid is drawn 10 degrees short of flat, so its length stays within 1 % of the source; on the Moon it was turned to the Sun. No name, flag or mark is drawn.",
  },
  {
    id: "luna-17",
    rocket: "lunokhod-1",
    name: "Lunokhod 1 on Luna 17",
    status: "flown",
    firstWord: "Launched",
    firstFlight: LAUNCH,
    slots: ["descent", "craft", "lid"],
    facts: {
      height: { value: null, source: null, note: "No page that was read gives the stage's height. It is drawn from a Soviet drawing against the rover's sourced wheels." },
      diameter: { value: null, source: null, note: "No page that was read gives the stage's width." },
      parts: { craft: { value: LUNOKHOD_HIGH, source: G }, lid: LID, descent: { value: null, source: null, note: "No page that was read gives it." } },
      engines: { descent: { value: null, source: null, note: "The pages that were read do not name its engine." } },
      more: { landing: LANDING, mass: { value: 5600, source: N, note: "In kilograms, the rover and the stage with its fuel." }, rover: MASS },
      sizes: {},
    },
    note: "Lunokhod 1 on the stage that landed it, before it drove off, with the ramps down at both ends. The rover is the same as alone, but for its lid, which is shut, as a Soviet drawing of the two shows it. The stage has no sourced size: its legs, tanks and rails are measured on that drawing against the rover's wheels, and its fittings and colours are judged from a photograph of the same kind of stage in a museum. No name, flag or mark is drawn.",
  },
];
