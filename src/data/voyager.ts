// Voyager 1 and Voyager 2, one model for both. Sizes are from NASA's own questions page, read 2026-11-12.
import { type Figure, type Variant } from "./types.ts";

const S = "nasa-voyager-faq" as const;
const VOYAGER_1_LAUNCH: Figure<string> = { value: "1977-09-05", source: "nasa-voyager-spacecraft" };

/** The high-gain antenna, the dimension the painted model is scaled to. */
export const VOYAGER_DISH: Figure = { value: 3.7, source: S, note: "3.7 meters across. The same answer calls it 12 feet." };

export const VOYAGER_VARIANTS: readonly Variant[] = [
  {
    id: "voyager",
    rocket: "voyager",
    name: "Voyager",
    status: "flown",
    firstWord: "Launched",
    firstFlight: { value: "1977-08-20", source: "nasa-voyager-spacecraft", note: `Voyager 2. Voyager 1 launched on ${VOYAGER_1_LAUNCH.value}.` },
    slots: ["craft"],
    note: "One model for Voyager 1 and Voyager 2. NASA's model in the painted look, scaled so the high-gain antenna is the sourced 3.7 m; at that scale the file stands 7.74 m, because the booms rise past the dish. This package's own plain shape in the line looks, from the sourced antenna, bus, height and magnetometer boom. It is coloured from NASA's photographs of the flight craft. The record is a plain gold disc. No name or flag is drawn.",
    facts: {
      height: { value: 3.8, source: S, note: "About 3.8 m from the top of the reflector to the feet, the booms not counted. NASA's model at the 3.7 m antenna stands 7.74 m." },
      diameter: VOYAGER_DISH,
      parts: { craft: { value: 3.8, source: S, note: "About 3.8 m from the reflector to the feet." } },
      engines: {},
      more: { voyager1Launch: VOYAGER_1_LAUNCH },
      sizes: {
        "High-gain antenna": VOYAGER_DISH,
        "Bus diameter": { value: 1.8, source: S, note: "About 1.8 m. The page says about." },
        "Magnetometer boom": { value: 13, source: S, note: "13 m long." },
      },
    },
  },
];
