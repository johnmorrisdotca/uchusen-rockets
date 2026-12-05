// Vanguard 1's dimensions are NASA TN D-495's. NASA's image page gives the launch date.
import type { Variant } from "./types.ts";

const ARTICLE = "wikipedia-vanguard-1" as const;
const NASA = "nasa-vanguard-satellite-1958" as const;
const TECHNICAL_NOTE = "nasa-vanguard-technical-note" as const;

/** NASA TN D-495's 6.44 inches converted to metres. */
export const VANGUARD_DIAMETER = 0.163576;

/** Vanguard 1: the sphere. The antennas are recorded and not placed. */
export const VANGUARD_1: Variant = {
  id: "vanguard-1",
  rocket: "vanguard-1",
  name: "Vanguard 1",
  status: "flown",
  firstFlight: { value: "1958-03-17", source: NASA, note: "NASA's image page: launched on St. Patrick's Day, 17 March 1958. The article gives 12:15:41 GMT the same day." },
  slots: ["craft"],
  facts: {
    height: { value: VANGUARD_DIAMETER, source: TECHNICAL_NOTE, note: "A sphere, so the height is the diameter. The antennas are not in this height." },
    diameter: {
      value: VANGUARD_DIAMETER,
      source: TECHNICAL_NOTE,
      note: "The NASA technical note gives 6.44 inches.",
      others: [
        { value: 0.152, source: ARTICLE, note: "The earlier figure was the article's infobox. The technical note describes the flight satellite." },
        { value: 0.15, source: ARTICLE, note: "The body of the article rounds six inches to 150 mm." },
      ],
    },
    parts: { craft: { value: VANGUARD_DIAMETER, source: TECHNICAL_NOTE, note: "The diameter of the sphere." } },
    engines: {},
    more: {
      mass: { value: 1.47, source: TECHNICAL_NOTE, note: "3.25 lb converted to kilograms and rounded to two decimal places.", others: [{ value: 1.46, source: ARTICLE, note: "The article's figure was used before the technical note was checked." }] },
      antennas: { value: 6, source: TECHNICAL_NOTE, note: "Six equally spaced antennas. The drawing shows the sphere alone." },
    },
    sizes: { Diameter: { value: VANGUARD_DIAMETER, source: TECHNICAL_NOTE, note: "6.44 inches in NASA TN D-495." } },
  },
  note: "Vanguard 1, a sphere. NASA TN D-495 gives a diameter of 6.44 inches, a mass of 3.25 pounds and six antennas. The drawings show the sphere alone. Both looks are this package's own sphere. No name or mark is drawn. Maker the US Navy (its Naval Research Laboratory built it), country the United States.",
};

export const VANGUARD_VARIANTS: readonly Variant[] = [VANGUARD_1];
