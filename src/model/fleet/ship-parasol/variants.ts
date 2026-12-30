import type { PartKind } from "../../../parts.ts";
import type { Piece, Vec3 } from "../../pieces.ts";
import { crew, probe, survey } from "./bow.ts";
import { bank, BANK_ANGLES, FIN_LENGTH, LEAVES, PITCH, ROOT } from "./fins.ts";
import { shield, SHIELD_RADIUS } from "./shield.ts";
import { drive, pod, spine, tanks } from "./spine.ts";

export interface Module {
  slot: string;
  name: string;
  job: string;
  kind: PartKind;
  at: Vec3;
  height: number;
  diameter: number;
  pieces: () => Piece[];
  suffix?: string;
}

const modules: Module[] = [
  { slot: "drive", name: "Main drive", job: "Magnetic nozzle, reactor coils and a radiation shield on the crew side.", kind: "engine", at: [0, 0, 0], height: 90, diameter: 33, pieces: drive },
  { slot: "spine", name: "Lattice spine", job: "Three rails carry the load. The copper and blue lines carry propellant and coolant.", kind: "module", at: [0, 90, 0], height: 600, diameter: 44, pieces: spine },
  { slot: "tanks", name: "Propellant tanks", job: "Twenty insulated tanks feed the drive in pairs.", kind: "tank", at: [0, 90, 0], height: 600, diameter: 28, pieces: tanks },
  { slot: "crew", name: "Crew drums", job: "Two habitat drums and a bridge under the shield.", kind: "module", at: [0, 690, 0], height: 120, diameter: 26, pieces: crew },
  { slot: "survey", name: "Survey section", job: "Two instrument booms look sideways. The probe cradles face forward.", kind: "module", at: [0, 810, 0], height: 40, diameter: 88, pieces: survey },
  { slot: "shield", name: "Dust shield", job: "Replaceable tiles break up incoming dust. A gap separates them from the blanket and backplate.", kind: "module", at: [0, 850, 0], height: 50, diameter: 2 * SHIELD_RADIUS, pieces: shield },
];
for (const [i, yaw] of BANK_ANGLES.entries()) {
  const angle = yaw * Math.PI / 180;
  modules.push({
    slot: `fin-${i + 1}`, name: `Radiator bank ${i + 1}`, job: "Four hinged leaves carry heat away from the spine.",
    kind: "module", at: [ROOT * Math.sin(angle), 200, ROOT * Math.cos(angle)], height: FIN_LENGTH,
    diameter: LEAVES * PITCH, pieces: () => bank(yaw, false),
  });
}
for (const side of [-1, 1]) {
  const flank = side < 0 ? "port" : "starboard";
  for (const [end, y] of [["aft", 125], ["forward", 630]] as const) {
    modules.push({ slot: `${flank}-${end}`, name: `${flank === "port" ? "Port" : "Starboard"} pod, ${end}`, job: "Side jets turn the ship. The aft jet trims its course.", kind: "engine", at: [side * 24, y, 0], height: 18, diameter: 18, pieces: () => pod(side) });
  }
  modules.push({ slot: `probe-${flank}`, name: `${flank === "port" ? "Port" : "Starboard"} probe`, job: "A free-flying survey craft with its own dish and three thrusters.", kind: "module", at: [side * 25, 819, 0], height: 25, diameter: 14, pieces: probe });
}

function separated({ slot, at: [x, y, z] }: Module): Vec3 {
  if (slot === "drive") return [0, -70, 0];
  if (slot === "tanks") return [0, y, -120];
  if (slot === "crew") return [0, y + 50, 0];
  if (slot === "survey") return [0, y + 100, 0];
  if (slot === "shield") return [0, y + 175, 0];
  if (slot.startsWith("fin-")) return [x * 6, y, z * 6];
  if (slot.startsWith("probe-")) return [x * 4, y + 100, 0];
  return [x * 3, y, z];
}

export const PARASOL_MODULES = modules.map((part) => ({ ...part, slot: `parasol-${part.slot}` }));

export const PARASOL_VARIANTS = {
  parasol: PARASOL_MODULES,
  "parasol-cutaway": PARASOL_MODULES.map((part) => part.slot === "parasol-crew"
    ? { ...part, suffix: "-cutaway", pieces: () => crew(true) }
    : part),
  "parasol-stowed": PARASOL_MODULES.map((part) => {
    const i = BANK_ANGLES.findIndex((_, n) => part.slot === `parasol-fin-${n + 1}`);
    return i < 0 ? part : { ...part, suffix: "-stowed", diameter: PITCH + 2, pieces: () => bank(BANK_ANGLES[i], true) };
  }),
  "parasol-separated": modules.map((part) => ({ ...part, slot: `parasol-${part.slot}`, suffix: "-apart", at: separated(part) })),
};
