import { landing, space } from "../crew.ts";
import { HABITAT, STATION } from "./dims.ts";
import { PORTS } from "./docking.ts";
import { SPEC } from "./specs.ts";

const crew = SPEC.crewNominal;
const command = STATION.command.y;
const dock = STATION.dock.y;
export const originalLandings = PORTS.flatMap((p) => landing(crew, {
  name: p.name,
  at: [p.at[0], dock + p.at[1], p.at[2]],
}, [-Math.sign(p.at[0]), 0, 0]));

export const crewRooms = [
  space(crew, "Crew deck", "mess", [0, command + 12.6, 0]),
  space(crew, "Crew deck", "gym", [0, command + 12.6, 10]),
  space(crew, "Crew deck", "recreation", [0, command + 12.6, 20]),
  space(crew, "Crew deck", "shelter", [0, command + 12.6, -10]),
  space(crew, "Crew deck", "lifesupport", [0, command + 12.6, -20]),
];
export const sickRoom = space(crew, "Sick bay", "quarantine", [0, command + 6, -6]);
export const controlRoom = space(crew, "Works hall", "engineering", [0, dock + 60, -50]);

export const originalRooms = [
  space(crew, "Command citadel", "bridge", [0, command + 27, 0]),
  space(crew, "Crew deck", "cabin", [7.2, command + 12.6, 0]),
  space(crew, "Ring A, homes", "quarters", [0, STATION.habitatA.y + 3.6, HABITAT.radius - HABITAT.tube / 2 + 7.6]),
  space(crew, "Sick bay", "medical", [-14, command + 6, -24]),
  sickRoom,
  ...crewRooms,
  space(crew, "Farm, terrace 1", "garden", [0, STATION.farm.y + 13, 38]),
  controlRoom,
  space(crew, "Works hall", "workshop", [0, dock + 20, -50]),
  space(crew, "Works hall", "stores", [40, dock + 60, -50]),
  ...originalLandings,
];
