// Sputnik 1's diameter is from the launch announcement. Siddiqi gives the antenna lengths. The line looks show the sphere alone; the painted model has the rods, their holders judged from photographs. No name or mark is drawn.
import type { Variant } from "./types.ts";

const CHRONOLOGY = "nasa-history-sputnik-chronology" as const;
const LAUNIUS = "nasa-history-sputnik-launius" as const;
const HARFORD = "nasa-history-sputnik-harford" as const;
const SIDDIQI = "nasa-history-sputnik-siddiqi" as const;
const ANNOUNCEMENT = "tass-sputnik-announcement" as const;
const TRAINING_CENTRE = "gctc-sputnik-anniversary" as const;

/** The announcement's 58 cm sphere, in metres. */
export const SPUTNIK_DIAMETER = 0.58;

/** Sputnik 1: the sphere and its four rods. */
export const SPUTNIK_1: Variant = {
  id: "sputnik-1",
  rocket: "sputnik-1",
  name: "Sputnik 1",
  status: "flown",
  firstFlight: { value: "1957-10-04", source: CHRONOLOGY, note: "NASA's chronology: October 4, 1957, USSR. Harford's account gives the same day." },
  slots: ["craft"],
  facts: {
    height: { value: SPUTNIK_DIAMETER, source: ANNOUNCEMENT, note: "The diameter of the sphere." },
    diameter: {
      value: SPUTNIK_DIAMETER,
      source: ANNOUNCEMENT,
      note: "The official launch announcement gives 58 cm.",
      others: [
        { value: 0.5588, source: LAUNIUS, note: "Launius gives 22 inches. The official announcement is the source used for the model." },
        { value: 0.5842, source: HARFORD, note: "Harford quotes Martin Summerfield in Astronautics on a 23-inch sphere." },
      ],
    },
    parts: { craft: { value: SPUTNIK_DIAMETER, source: ANNOUNCEMENT, note: "The diameter of the sphere." } },
    engines: {},
    more: {
      mass: { value: 83.6, source: CHRONOLOGY, note: "The chronology's 83.6 kg, which Harford also gives. Launius says 183 pounds and Harford's quoted account 184 pounds, the same mass in pounds." },
      antennas: { value: 4, source: LAUNIUS, note: "Launius's four spring-loaded whip antennas." },
      shortAntennaLength: { value: 2.4, source: SIDDIQI, note: "Metres. Two antennas of this length." },
      longAntennaLength: { value: 2.9, source: SIDDIQI, note: "Metres. Two antennas of this length." },
      antennaDeploymentAngle: { value: 35, source: TRAINING_CENTRE, note: "Degrees from the spacecraft's longitudinal axis after deployment. The rods mount on the upper hemisphere." },
    },
    sizes: { Diameter: { value: SPUTNIK_DIAMETER, source: ANNOUNCEMENT, note: "58 cm in the launch announcement." } },
  },
  note: "Sputnik 1, a sphere 58 cm across in the official launch announcement. NASA's history archive also has accounts of 22 and 23 inches. Siddiqi gives two 2.4 m and two 2.9 m antennas. The Gagarin Cosmonaut Training Center gives a deployment angle of 35° from the longitudinal axis. The line looks show the sphere alone. The painted model has the four rods, with their mounts and thickness judged from photographs: no source read gives them. No name or mark is drawn. The country is left blank: the Soviet Union is not an ISO 3166-1 code in this list.",
};

export const SPUTNIK_VARIANTS: readonly Variant[] = [SPUTNIK_1];
