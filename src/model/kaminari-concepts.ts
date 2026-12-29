// The Kaminari concepts' parts as rows of the registry: each module with its record (its real size in metres and where it stands) and how to build its pieces. All fictional, drawn wholly by this package's code from the
// tables in `fleet/kaminari-concepts/`. Pure: no three.js and no DOM.
import { blank } from "../data/types.ts";
import { coarsen, detail } from "./detail.ts";
import type { Piece } from "./pieces.ts";
import { opens, sectionId, sectionOf } from "./fleet/kaminari-concepts/sections.ts";
import { kaminariChute } from "./fleet/kaminari-concepts/chutes.ts";
import { kaminariKit } from "./fleet/kaminari-concepts/kits.ts";
import { CONCEPT_KEYS, CONCEPT_SLOTS, EMIAKE_DEPLOYED, ROCKET_OF, SAIL_DEPLOYED_SLOTS, SPECS } from "./fleet/kaminari-concepts/index.ts";
import type { ConceptSlot } from "./fleet/kaminari-concepts/common.ts";
import type { PartEntry } from "./registry.ts";

/** The size of a piece, metres: its longest side. */
const sizeOf = (piece: Piece): number => {
  if (piece.kind === "plate") {
    const us = piece.outline.map(([a]) => a);
    const vs = piece.outline.map(([, b]) => b);
    return Math.max(Math.max(...us) - Math.min(...us), Math.max(...vs) - Math.min(...vs), piece.thickness);
  }
  if (piece.kind === "lathe") return Math.max(Math.max(...piece.profile.map(([r]) => r)) * 2, Math.max(...piece.profile.map(([, y]) => y)) - Math.min(...piece.profile.map(([, y]) => y)));
  return Infinity;
};

/** What the line drawings carry of a concept: its big shapes only, the hulls and the long members. Everything small, and every seam line, is for the 3D view alone, so a drawing of a hundred thousand pieces stays a drawing of under 80 KB. */
const forDrawing = (pieces: readonly Piece[]): Piece[] => {
  const big = (piece: Piece): boolean => (piece.kind === "lathe" ? Boolean(piece.body || piece.outline) && sizeOf(piece) >= 24 : piece.kind === "plate" && sizeOf(piece) >= 90);
  const out: Piece[] = [];
  for (const piece of pieces) {
    if (piece.only !== undefined && piece.only !== "drawing") out.push(piece);
    else if (piece.only === "drawing") out.push({ ...piece, only: "mesh" });
    else if (!big(piece)) out.push({ ...piece, only: "mesh" });
    // a big shape is in the mesh as it is, and in the drawing as a coarser copy of itself
    else out.push({ ...piece, only: "mesh" }, piece.kind === "lathe" ? { ...piece, segs: Math.min(piece.segs, 12), rings: undefined, welds: undefined, only: "drawing" } : { ...piece, only: "drawing" });
  }
  return out;
};

const NOTE = blank("A design of this package, with no source.");

/** The id of a ship's part: the rocket, the variant and the slot. */
export const conceptPartId = (rocket: string, variant: string, slot: string): string => `${rocket}-${variant}-${slot}`;

const entry = (rocket: string, variant: string, slot: ConceptSlot, tail: boolean): PartEntry => ({
  record: {
    id: conceptPartId(rocket, variant, slot.slot),
    kind: slot.kind,
    name: slot.name,
    rocket,
    trueTo: variant === SPECS.a.id ? [variant, ...KAMINARI_CHUTE_VARIANTS.map(([id]) => id), ...KAMINARI_KIT_VARIANTS.map(([id]) => id)] : variant === SPECS.b.id ? [variant, EMIAKE_DEPLOYED] : [variant],
    height: slot.height,
    diameter: slot.diameter,
    sourced: { height: NOTE, diameter: NOTE },
    joints: {},
    ...(tail ? {} : { strapOn: { x: slot.at[0], z: slot.at[2], y: slot.at[1] } }),
    painted: null,
    drawnFrom: `This package's own design: ${slot.note}`,
  },
  pieces: () => forDrawing(detail.level === "coarse" ? coarsen(slot.pieces()) : slot.pieces()),
});

const KAMINARI_CHUTE_VARIANTS = [
  ["fleet-kaminari-ring", "ring", "stowed"],
  ["fleet-kaminari-ring-open", "ring", "open"],
  ["fleet-kaminari-umbrella", "umbrella", "open"],
  ["fleet-kaminari-fan", "fan", "open"],
] as const;

const KAMINARI_KIT_VARIANTS = [
  ["fleet-kaminari-blanket", "blanket"],
  ["fleet-kaminari-rollout", "rollout"],
  ["fleet-kaminari-sail", "sail"],
] as const;

/** Every part of the three ships, Emiake's deployed sails, and Kaminari's chute arrays and solar kits, each once. */
export const CONCEPT_ENTRIES: readonly PartEntry[] = [
  ...CONCEPT_KEYS.flatMap((key) => CONCEPT_SLOTS[key].flatMap((slot, i) => {
    const plain = entry(ROCKET_OF[key], SPECS[key].id, slot, i === 0);
    const cut = sectionId(key);
    if (!opens(key, slot.slot)) return [{ ...plain, record: { ...plain.record, trueTo: [...plain.record.trueTo, cut] } }];
    return [plain, entry(ROCKET_OF[key], cut, { ...slot, pieces: () => sectionOf(key, slot) }, false)];
  })),
  ...SAIL_DEPLOYED_SLOTS.map((slot) => entry(ROCKET_OF.b, EMIAKE_DEPLOYED, slot, false)),
  ...KAMINARI_CHUTE_VARIANTS.map(([variant, form, pose]) => entry(ROCKET_OF.a, variant, kaminariChute(form, pose), false)),
  ...KAMINARI_KIT_VARIANTS.map(([variant, kind]) => entry(ROCKET_OF.a, variant, kaminariKit(kind), false)),
];
