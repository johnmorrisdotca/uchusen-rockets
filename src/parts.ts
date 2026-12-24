// The one record every part has, whatever made it: its real size in metres, where its origin is, the named joints where it mates with a neighbour, and which source each of its faces comes from. A part
// from any source can be named in a description, and `check` needs nothing but this record to say whether the joints fit. Pure: no three.js and no DOM.
import type { CreditId } from "./data/credits.ts";
import type { Figure } from "./data/types.ts";

/**
 * What kind of part a record is: a booster, a ship, a stage, a fairing, a capsule, an engine, a fin and so on. A joint only mates a part of a kind that fits it.
 *
 * @example
 * ```ts
 * import { partEntry, type PartKind } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const kind: PartKind | undefined = partEntry("raptor-vacuum")?.record.kind;
 * console.log(kind);
 * ```
 */
export type PartKind = "booster" | "first-stage" | "ship" | "second-stage" | "fairing" | "capsule" | "trunk" | "engine" | "fin" | "flap" | "ring" | "test-vehicle" | "third-stage" | "fourth-stage" | "fifth-stage" | "tail" | "adapter" | "service-module" | "tower" | "tank" | "solid-booster" | "liquid-booster" | "orbiter" | "deck" | "mount" | "arms" | "site" | "spacecraft" | "module" | "array" | "antenna" | "payload";

/**
 * Where a part mates. Every part's origin is the middle of its base on its axis, at its lowest point; Y is up and the windward side faces +Z, in metres.
 *
 * @example
 * ```ts
 * import { partEntry, type Joint } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const top: Joint | undefined = partEntry("starship-v3-booster")?.record.joints.top;
 * console.log(top);
 * ```
 */
export interface Joint {
  /** What this joint is, so only like meets like: "stage". */
  kind: "stage";
  /** Metres above the part's origin. A second stage's bottom joint is above its nozzle, which nests in what is below. */
  y: number;
  /** Metres across at the joint. */
  diameter: number;
}

/**
 * Where a part stands, in metres from the craft's own zero, and how it is turned: degrees about the x axis, then the y axis, then the z axis.
 *
 * @example
 * ```ts
 * import type { Stand } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const out: Stand = { at: [0, 40, 0], turn: [0, 0, 90] };
 * console.log(out.at[1]);
 * ```
 */
export interface Stand {
  at: readonly [number, number, number];
  turn?: readonly [number, number, number];
}

/**
 * The one record every part has: its id, kind and name, the rocket and variants it is true for, its height and diameter in metres, the sourced figures, its joints, any painted model, and where its shape came from.
 *
 * @example
 * ```ts
 * import { partEntry, type PartRecord } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const record: PartRecord | undefined = partEntry("starship-v3-ship")?.record;
 * console.log(record?.name, record?.height, record?.trueTo);
 * ```
 */
export interface PartRecord {
  id: string;
  kind: PartKind;
  name: string;
  /** The rocket and the variants it is true for. Empty: it was never part of a flown or announced vehicle. */
  rocket: string;
  trueTo: readonly string[];
  /** Metres, as drawn: equal to the sourced figure wherever there is one. */
  height: number;
  diameter: number;
  /** The widest the default fit holds, in metres, when arrays or booms reach several times past the body: they run off the frame's edge so the body is not drawn small. Left out, the fit holds the whole part. */
  fitWidth?: number;
  /** The box the painted model fills when it reaches past the plain shape, so the default frame holds the painted craft whole. Metres, as drawn. */
  reach?: { min: readonly [number, number, number]; max: readonly [number, number, number] };
  /** The sourced figures, blank where no source gives one. */
  sourced: { height: Figure; diameter: Figure };
  joints: { readonly top?: Joint; readonly bottom?: Joint };
  /** It is placed rather than stacked, this far from the rocket's axis and this far up (left out: on the ground): a side booster beside the core, or a booster standing on a deck. */
  strapOn?: { x: number; z: number; y?: number };
  /** Where it stands in each state, for a craft whose parts do not stack and part along one axis: a part that swings out and turns. A state left out is laid out as always, and null hides the part in it. */
  stands?: { readonly together?: Stand | null; readonly apart?: Stand | null };
  /** The painted look's mesh, when there is a model for it: its file under assets/models/ and whose it is, or null when this package drew it. Otherwise this package's own code paints it. `ownNozzle`: the model has none, so this package's own shows with it unless the part is nested in the stage below. */
  painted: { file: string; credit: CreditId | null; ownNozzle?: true; /** Other models the same file is built from. */ also?: readonly CreditId[] } | null;
  /** What a reader should be told about where its shape came from. */
  drawnFrom: string;
}
