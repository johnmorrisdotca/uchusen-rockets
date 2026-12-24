// Vanguard 1's dimensions are NASA TN D-495's. NASA's image page gives the launch date.
import type { Figure, Variant } from "./types.ts";

const ARTICLE = "wikipedia-vanguard-1" as const;
const NASA = "nasa-vanguard-satellite-1958" as const;
const TECHNICAL_NOTE = "nasa-vanguard-technical-note" as const;
const SPHERE_INCHES = 6.44;
const ANTENNA_INCHES = 12;
const inchesToMetres = (inches: number): number => (inches * 25_400) / 1_000_000;

/** NASA TN D-495's 6.44 inches converted to metres. */
export const VANGUARD_DIAMETER = inchesToMetres(SPHERE_INCHES);
export const VANGUARD_ANTENNA_LENGTH = inchesToMetres(ANTENNA_INCHES);
export const VANGUARD_ANTENNA_DIAMETER = inchesToMetres(5 / 16);

export const VANGUARD_SPAN = {
  value: inchesToMetres(SPHERE_INCHES + 2 * ANTENNA_INCHES),
  source: TECHNICAL_NOTE,
  note: "Tip to tip along any of the three antenna axes.",
  estimate: true,
  derivation: "6.44-inch sphere plus two 12-inch antenna projections.",
} satisfies Figure;

/** Vanguard 1: the sphere and its six deployed antennas. */
export const VANGUARD_1: Variant = {
  id: "vanguard-1",
  rocket: "vanguard-1",
  name: "Vanguard 1",
  status: "flown",
  firstFlight: { value: "1958-03-17", source: NASA, note: "NASA's image page: launched on St. Patrick's Day, 17 March 1958. The article gives 12:15:41 GMT the same day." },
  slots: ["craft"],
  facts: {
    height: VANGUARD_SPAN,
    diameter: {
      value: VANGUARD_DIAMETER,
      source: TECHNICAL_NOTE,
      note: "The NASA technical note gives 6.44 inches for the sphere.",
      others: [
        { value: 0.152, source: ARTICLE, note: "The earlier figure was the article's infobox. The technical note describes the flight satellite." },
        { value: 0.15, source: ARTICLE, note: "The body of the article rounds six inches to 150 mm." },
      ],
    },
    parts: { craft: VANGUARD_SPAN },
    engines: {},
    more: {
      mass: { value: 1.47, source: TECHNICAL_NOTE, note: "3.25 lb converted to kilograms and rounded to two decimal places.", others: [{ value: 1.46, source: ARTICLE, note: "The article's figure was used before the technical note was checked." }] },
      antennas: { value: 6, source: TECHNICAL_NOTE, note: "The six antennas form three perpendicular pairs. Each pair's axis passes through the centre of the sphere." },
    },
    sizes: {
      Diameter: { value: VANGUARD_DIAMETER, source: TECHNICAL_NOTE, note: "6.44 inches in NASA TN D-495." },
      "Antenna length": { value: VANGUARD_ANTENNA_LENGTH, source: TECHNICAL_NOTE, note: "Each antenna extends 12 inches from the sphere." },
      "Antenna diameter": { value: VANGUARD_ANTENNA_DIAMETER, source: TECHNICAL_NOTE, note: "The outside diameter is 5/16 inch." },
    },
  },
  note: "NASA TN D-495 gives Vanguard 1 a sphere 6.44 inches across, a mass of 3.25 pounds and six antennas. The drawing and mesh show the sphere and deployed antennas. The painted model adds the note's six clusters of solar cells and the ring that joins the halves, their sizes judged from photographs. No name or mark is drawn. Maker the US Navy (its Naval Research Laboratory built it), country the United States.",
};

export const VANGUARD_VARIANTS: readonly Variant[] = [VANGUARD_1];
