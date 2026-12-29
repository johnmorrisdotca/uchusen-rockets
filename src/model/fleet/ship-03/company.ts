import { landing, space } from "../crew.ts";
import { PORTS } from "./docking.ts";
import { CREW } from "./specs.ts";

export const classLandings = PORTS.flatMap((port) => landing(CREW, port, [0, 0, 1]));

// The four main floors already have their own fittings. The smaller rooms stand on the mezzanines.
export const mezzanines = [
  space(CREW, "Triage mezzanine", "stores", [0, 256.9, 0]),
  space(CREW, "Crew quarters", "quarters", [4, 268.5, 0]),
  space(CREW, "Crew quarters", "shelter", [-3, 268.5, 0]),
  space(CREW, "Mess mezzanine", "gym", [-4, 281.3, 0]),
  space(CREW, "Mess mezzanine", "recreation", [4, 281.3, 0]),
  space(CREW, "Recycling mezzanine", "engineering", [0, 297, -4], "Reactor and drive control"),
  space(CREW, "Recycling mezzanine", "workshop", [0, 297, 4]),
];

export const classRooms = [
  space(CREW, "Operations ring", "bridge", [8, 318.4, 0], "Operations ring"),
  space(CREW, "Triage", "medical", [-4, 251.35, -7], "Triage bay"),
  space(CREW, "Triage", "quarantine", [7, 251.35, 0]),
  space(CREW, "Crew quarters", "cabin", [0, 259.75, 6.2], "Crew cabins"),
  space(CREW, "Mess and hydroponics", "mess", [-4, 272.35, -4]),
  space(CREW, "Mess and hydroponics", "garden", [5, 272.35, -4], "Hydroponics"),
  space(CREW, "Recycling", "lifesupport", [0, 284.85, 0]),
  ...mezzanines,
  ...classLandings,
];
