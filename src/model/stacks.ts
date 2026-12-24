// One row per part of a rocket drawn wholly by this package's code: its size as drawn, its joints and how to make its pieces. The registry turns each row into the one record every part has.
import type { CreditId } from "../data/credits.ts";
import type { PartKind } from "../parts.ts";
import type { Figure } from "../data/types.ts";
import type { Piece } from "./pieces.ts";

export interface StackPart {
  slot: string;
  kind: PartKind;
  name: string;
  /** Metres, as drawn. */
  height: number;
  /** Metres, the widest as drawn. */
  diameter: number;
  /** The widest the default fit holds, in metres, when arrays or booms reach several times past the body. */
  fitWidth?: number;
  /** The box the painted look's model fills, when it reaches past the plain shape: the default frame holds it too, so the painted craft is whole. The corners, metres, as drawn. */
  reach?: { min: readonly [number, number, number]; max: readonly [number, number, number] };
  /** Where it mates: metres above its origin, and metres across there. */
  top?: readonly [number, number];
  bottom?: readonly [number, number];
  /** It is placed rather than stacked: beside the core, or standing on what is below. */
  place?: { x: number; z: number; y?: number };
  /** Its own diameter's source, when the variant's is not this part's. */
  sourcedDiameter?: Figure;
  /** The painted look's model, when there is one. `credit` is null when this package drew it (scripts/make-detail.ts). */
  painted?: { file: string; credit: CreditId | null; also?: readonly CreditId[] };
  /** Other variants it is true for. */
  alsoTrueTo?: readonly string[];
  pieces: () => Piece[];
}

export interface StackBuild {
  rocket: string;
  variant: string;
  /** What a reader should be told about where its shape came from. */
  drawnFrom: string;
  parts: readonly StackPart[];
}
