import { PARASOL_INSETS, PARASOL_SHIPS } from "../data/ship-parasol.ts";
import { blank } from "../data/types.ts";
import { coarsen, detail } from "./detail.ts";
import { CARDS, HINGE } from "./fleet/ship-parasol/insets.ts";
import { type Module, PARASOL_VARIANTS } from "./fleet/ship-parasol/variants.ts";
import type { PartEntry } from "./registry.ts";

const NOTE = blank("A design of this package, with no source.");
const entries = new Map<string, PartEntry>();

function add(id: string, rocket: string, variant: string, part: Module): void {
  const existing = entries.get(id);
  if (existing) {
    entries.set(id, { ...existing, record: { ...existing.record, trueTo: [...existing.record.trueTo, variant] } });
    return;
  }
  const [x, y, z] = part.at;
  entries.set(id, {
    record: {
      id, rocket, name: part.name, kind: part.kind, height: part.height, diameter: part.diameter,
      trueTo: [variant], sourced: { height: NOTE, diameter: NOTE }, joints: {},
      strapOn: { x, y, z }, painted: null, drawnFrom: `This package's own design. ${part.job}`,
    },
    pieces: () => detail.level === "coarse" ? coarsen(part.pieces()) : part.pieces(),
  });
}

for (const variant of PARASOL_SHIPS) {
  for (const part of PARASOL_VARIANTS[variant.id as keyof typeof PARASOL_VARIANTS]) {
    add(variant.partIds![part.slot], variant.rocket, variant.id, part);
  }
}
for (const part of HINGE.parts) {
  const slot = `${HINGE.id}-${part.n}`;
  add(`fleet-${slot}`, PARASOL_INSETS[0].rocket, HINGE.id, {
    ...part, slot, kind: "module", name: `${part.n}. ${part.name}`, job: part.does,
    height: part.size[1], diameter: Math.max(part.size[0], part.size[2]),
  });
}
for (const card of CARDS) {
  add(`fleet-${card.id}`, PARASOL_INSETS[0].rocket, card.id, {
    ...card, slot: card.id, kind: "engine", job: card.name, at: [0, 0, 0],
  });
}

export const PARASOL_ENTRIES = [...entries.values()];
