// The door for craft from outside: another package or a page adds its own craft here, and then the same element, the same three looks, the same comparison at true size and the same pictures serve it. This package knows none of
// them by name. Pure: no three.js and no DOM.
import { countryOf } from "./data/countries.ts";
import { MAKERS } from "./data/makers.ts";
import { SOURCES, type Source } from "./data/sources.ts";
import { expandTags, type RocketTagId } from "./data/tags.ts";
import type { Figure, Variant } from "./data/types.ts";
import { check } from "./fit.ts";
import { placesFor, turnPoint } from "./layout.ts";
import { MATERIALS, type MaterialSpec } from "./model/materials.ts";
import type { PartEntry } from "./model/registry.ts";
import { PART_ENTRIES, partEntry, takePart } from "./model/registry.ts";
import type { Stand } from "./parts.ts";
import { GUEST, ROCKETS, takeRocket } from "./rockets.ts";

export type { Figure, Variant } from "./data/types.ts";
export type { Source } from "./data/sources.ts";
export type { MaterialName, MaterialSpec } from "./model/materials.ts";
export type { Lathe, Lines, Piece, Plate, Vec3 } from "./model/pieces.ts";
export type { PartEntry } from "./model/registry.ts";
export type { PartRecord, Stand } from "./parts.ts";
export type { Skin } from "./skin.ts";

/**
 * A craft that another package or page brings: its entry in the list, its parts with the code that makes them, and any materials and sources of its own.
 *
 * @example
 * ```ts
 * import type { GuestCraft } from "@johnmorrisdotca/uchusen-rockets/craft";
 *
 * const words = (craft: GuestCraft): string => `${craft.name}: ${craft.variants.length} variants, ${craft.parts.length} parts`;
 * console.log(typeof words);
 * ```
 */
export interface GuestCraft {
  /** Its id, as the element's `rocket` attribute names it. It must not be an id that is already taken. */
  id: string;
  name: string;
  /** Whose design it is, with its source. */
  madeBy: Figure<string>;
  variants: readonly Variant[];
  /** Left out: the first variant. */
  defaultVariant?: string;
  /** What it is, for a search. Left out: none. */
  tags?: readonly RocketTagId[];
  /** It flies in space, so the view may be tipped all the way up and down. Left out: true. */
  inSpace?: boolean;
  /** One entry for each slot of each variant. A part's id is `<craft>-<variant>-<slot>`, unless the variant's `partIds` names another. */
  parts: readonly PartEntry[];
  /** Materials of its own. Every name starts with `guest-`. */
  materials?: Readonly<Record<`guest-${string}`, MaterialSpec>>;
  /** Sources that its figures name. Every id starts with `guest-`. */
  sources?: Readonly<Record<`guest-${string}`, Source>>;
}

/**
 * Adds a craft of your own to the list. After that, `<uchusen-rocket rocket="your-id">`, `build`, the comparison at true size and the picture export take it as they take any rocket. Call it before the element that shows it. Adding the same id again
 * replaces your own craft; an id of this package's own rockets is refused.
 *
 * @param craft The craft, with a part for every slot.
 *
 * @example
 * ```ts
 * import { addCraft, type Figure } from "@johnmorrisdotca/uchusen-rockets/craft";
 *
 * const own: Figure = { value: null, source: null, note: "Our own design." };
 * addCraft({
 *   id: "lantern",
 *   name: "Lantern",
 *   madeBy: { value: "Us", source: null },
 *   variants: [{ id: "one", rocket: "lantern", name: "Lantern", status: "fictional", firstFlight: { value: null, source: null }, slots: ["body"], facts: { height: own, diameter: own, parts: { body: own }, engines: {}, more: {} } }],
 *   parts: [
 *     {
 *       record: { id: "lantern-one-body", kind: "spacecraft", name: "Body", rocket: "lantern", trueTo: ["one"], height: 12, diameter: 8, sourced: { height: own, diameter: own }, joints: {}, painted: null, drawnFrom: "Our own shape." },
 *       pieces: () => [{ kind: "lathe", material: "white", segs: 48, profile: [[0, 0], [3, 0], [4, 6], [3, 12], [0, 12]], outline: true }],
 *     },
 *   ],
 * });
 * ```
 */
export function addCraft(craft: GuestCraft): void {
  const taken = Object.hasOwn(ROCKETS, craft.id) ? ROCKETS[craft.id] : undefined;
  if (taken && taken.maker !== GUEST) throw new Error(`"${craft.id}" is one of this package's own rockets. Choose another id.`);
  if (craft.variants.length === 0) throw new Error(`"${craft.id}" has no variant.`);
  for (const name of [...Object.keys(craft.materials ?? {}), ...Object.keys(craft.sources ?? {})]) if (!name.startsWith("guest-")) throw new Error(`"${name}" must start with "guest-".`);
  const ids = new Set(craft.parts.map(({ record }) => record.id));
  const mine = PART_ENTRIES.find(({ record }) => ids.has(record.id));
  if (mine) throw new Error(`"${mine.record.id}" is one of this package's own parts. Choose another id.`);
  for (const variant of craft.variants)
    for (const slot of variant.slots) {
      const id = variant.partIds?.[slot] ?? `${craft.id}-${variant.id}-${slot}`;
      if (!ids.has(id) && !partEntry(id)) throw new Error(`"${craft.id}" has no part "${id}" for its slot "${slot}".`);
    }
  Object.assign(MAKERS, { [GUEST]: "Guests" });
  Object.assign(MATERIALS, craft.materials);
  Object.assign(SOURCES, craft.sources);
  const tags = expandTags(craft.tags ?? []);
  for (const part of craft.parts) takePart(part, tags);
  takeRocket({ id: craft.id, name: craft.name, madeBy: craft.madeBy, country: countryOf(craft.id), tags, variants: craft.variants, defaultVariant: craft.defaultVariant ?? craft.variants[0].id }, craft.inSpace ?? true);
}

/**
 * The parts of one of this package's own rockets, standing whole at a place you choose, so that a craft of your own can have a real rocket beside it at true size. Name the returned slots in a variant of your craft.
 *
 * @param craft The id of your craft.
 * @param variant The id of the variant that shows the two together.
 * @param rocket The rocket to stand there.
 * @param stand Where its foot stands, in metres, and how it is turned.
 * @param rocketVariant Left out: the rocket's default variant.
 * @returns The slots, from the bottom, and a part for each.
 *
 * @example
 * ```ts
 * import { standRocket } from "@johnmorrisdotca/uchusen-rockets/craft";
 *
 * const beside = standRocket("lantern", "with-rocket", "falcon-9", { at: [12, 0, 0] });
 * console.log(beside.slots, beside.parts.length);
 * ```
 */
export function standRocket(craft: string, variant: string, rocket: string, stand: Stand, rocketVariant?: string): { slots: string[]; parts: PartEntry[] } {
  const report = check({ rocket, ...(rocketVariant ? { variant: rocketVariant } : {}) });
  if (!report.ok) throw new Error(report.issues[0].message);
  const places = placesFor(report.parts, "together", () => 0);
  const parts = report.parts.map(({ slot, part }, i): PartEntry => {
    const from = turnPoint(stand.turn, places[i].at);
    const here: Stand = { at: [stand.at[0] + from[0], stand.at[1] + from[1], stand.at[2] + from[2]], ...(stand.turn ? { turn: stand.turn } : {}) };
    const { strapOn: _, ...record } = part;
    // its own shapes in every look, so no licensed model needs its credit line here
    return { ...(partEntry(part.id) as PartEntry), record: { ...record, id: `${craft}-${variant}-${rocket}-${slot}`, rocket: craft, trueTo: [variant], painted: null, stands: { together: here, apart: here } } };
  });
  return { slots: report.parts.map(({ slot }) => `${rocket}-${slot}`), parts };
}
