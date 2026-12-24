// Starlink V3 is further down. First, the two forms of the operator's 4 October 2022 filing, F9-1 and F9-2 (the filing's own names). The sizes and the debris-software masses are the filing's. No first-launch date is given by it. No thickness and no stowed size are given, so both stay blank.
import { blank, type Figure, type Variant } from "./types.ts";

const FILE = "spacex-gen2-dimensions" as const;

const fromFiling = (value: number, note: string) => ({ value, source: FILE, note });

/** F9-1, the filing's first form: one bus and one solar array. */
export const STARLINK_F9_1: Variant = {
  id: "f9-1",
  rocket: "starlink",
  name: "Starlink F9-1",
  status: "flown",
  firstFlight: blank("The filing gives no launch date."),
  slots: ["craft"],
  facts: {
    height: blank("No source read here gives one height for the whole satellite. The drawing's tall side is the bus length."),
    diameter: blank("No source read here gives one span. The drawing sets the array out from the bus, along the side the filing gives both as the same length."),
    parts: { craft: fromFiling(2.8, "The bus length in the filing's F9-1 row.") },
    engines: {},
    more: {
      mass: { value: 303, source: FILE, note: "The mass the filing gives the debris-assessment software, not a separately weighed flight mass." },
      arrays: fromFiling(1, "The filing's F9-1 row gives one solar array."),
      thickness: blank("The filing gives no thickness."),
    },
    sizes: {
      "Bus length": fromFiling(2.8, "F9-1 bus length."),
      "Bus width": fromFiling(1.3, "F9-1 bus width."),
      "Solar array length": fromFiling(8.1, "F9-1 solar-array length."),
      "Solar array width": fromFiling(2.8, "F9-1 solar-array width, the side it shares with the bus length."),
    },
  },
  note: "The filing names this form F9-1 and gives it one solar array. The painted model's bus follows a photograph of one in a museum; its array's twelve panels follow a drawing, not a photograph. No thickness and no stowed size are given, so both stay blank and only the deployed form is drawn.",
};

/** F9-2, the filing's second form: one bus and two solar arrays. */
export const STARLINK_F9_2: Variant = {
  id: "f9-2",
  rocket: "starlink",
  name: "Starlink F9-2",
  status: "flown",
  firstFlight: blank("The filing gives no launch date."),
  slots: ["craft"],
  facts: {
    height: blank("No source read here gives one height for the whole satellite. The drawing's tall side is the bus length."),
    diameter: blank("No source read here gives one span. The drawing sets an array out from each side of the bus."),
    parts: { craft: fromFiling(4.1, "The bus length in the filing's F9-2 row.") },
    engines: {},
    more: {
      mass: { value: 800, source: FILE, note: "The mass the filing gives the debris-assessment software, not a separately weighed flight mass." },
      arrays: fromFiling(2, "The filing's F9-2 row gives two solar arrays."),
      thickness: blank("The filing gives no thickness."),
    },
    sizes: {
      "Bus length": fromFiling(4.1, "F9-2 bus length."),
      "Bus width": fromFiling(2.7, "F9-2 bus width."),
      "Solar array length": fromFiling(12.8, "F9-2 solar-array length, each of the two."),
      "Solar array width": fromFiling(4.1, "F9-2 solar-array width, the side it shares with the bus length."),
    },
  },
  note: "The filing names this form F9-2 and gives it two solar arrays. No picture of it was found, so the painted model has cells and no folds. No thickness and no stowed size are given, so both stay blank and only the deployed form is drawn.",
};

// Starlink V3. SpaceX has published no drawing, size or mass of it. The wings are the Starship form of the same filing; the bus drawn is an estimate, the one made by the author of the model in the painted look.
const MODEL = "wjacobs-starlink-v3" as const;
const LAUNCHES = "wikipedia-starship-launches" as const;

const estimated = (value: number, filed?: number): Figure => ({
  value,
  source: MODEL,
  estimate: true,
  derivation: "an estimate, not SpaceX's figure: the model maker's, following the V2 Mini. SpaceX has published no drawing of V3",
  ...(filed === undefined ? {} : { others: [{ value: filed, source: FILE, note: "The bus of the Starship form in the 2022 filing, made before V3 was shown. The model's estimate is drawn." }] }),
});

const v3 = (id: string, name: string, note: string): Variant => ({
  id,
  rocket: "starlink",
  name,
  status: "flown",
  firstFlight: { value: "2026-07-24", source: LAUNCHES, note: "Starship's flight 13, a suborbital test on which they burned up. The first to reach orbit flew on flight 14, 2026-09-28." },
  slots: ["craft"],
  facts: {
    height: blank("No source read here gives one height for the whole satellite. The drawing's tall side is the estimated bus length."),
    diameter: blank("No source read here gives one span."),
    parts: { craft: blank("No source read here gives one height for the whole satellite. The drawing is 7.35 m tall: the estimated 7 m bus, and what stands out at its ends.") },
    engines: {},
    more: {
      mass: { value: 2000, source: FILE, note: "The mass the filing gave the debris-assessment software for its Starship form in 2022, not a weighed V3." },
      arrays: fromFiling(2, "The filing's Starship row gives two solar arrays."),
      thickness: blank("SpaceX has published none."),
    },
    sizes: {
      "Bus length": estimated(7, 6.4),
      "Bus width": estimated(3.5, 2.7),
      "Bus thickness": estimated(0.3),
      "Solar array length": fromFiling(20.2, "The filing's Starship row, each of the two."),
      "Solar array width": fromFiling(6.36, "The filing's Starship row."),
    },
  },
  note,
});

const BUS = "SpaceX has published no drawing, size or mass of V3: the 7 by 3.5 by 0.3 m bus is an estimate, and the wings, 20.2 by 6.36 m each, are the Starship form of the operator's filing of 4 October 2022.";

export const STARLINK_V3 = v3("v3", "Starlink V3", `${BUS} Ten panels a wing and the yoke's length are the model's. The painted look is William Jacobs's model with its two wings built here; the line looks are this package's own plates. No name or mark is drawn.`);

export const STARLINK_V3_STOWED = v3("v3-stowed", "Starlink V3, wings folded", `${BUS} The wings are folded on the bus's back as two stacks, one above the other, an arrangement of this package's own: SpaceX has published none. No name or mark is drawn.`);

export const STARLINK_VARIANTS: readonly Variant[] = [STARLINK_F9_1, STARLINK_F9_2, STARLINK_V3, STARLINK_V3_STOWED];
