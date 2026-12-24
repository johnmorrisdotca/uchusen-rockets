// What a painted surface can wear, as plain numbers: rings, tiles, waves, dirt. The 3D view turns them into a shader (`element/surface.ts`). Pure: no three.js.

/**
 * One skin. Lengths are metres, tilts are slopes (0.01 is a centimetre in a metre), the rest are parts of 1.
 *
 * @example
 * ```ts
 * import type { Skin } from "@johnmorrisdotca/uchusen-rockets/craft";
 *
 * const sheet: Skin = { ring: 1.8, weld: 0.04, pull: 0.02, streak: 0.15 };
 * console.log(sheet.ring);
 * ```
 */
export interface Skin {
  /** The height of one steel ring between two ring welds, and how wide a weld looks. */
  ring?: number;
  weld?: number;
  /** How far the sheet draws in at a weld, and how much each ring differs from the next in tone. */
  pull?: number;
  ringTone?: number;
  /** Long, slow waves in the sheet, and how far apart they are. */
  wave?: number;
  waveSize?: number;
  /** A finer dent, crinkle or grain, and its size. */
  fine?: number;
  fineSize?: number;
  /** Streaks that run down the hull, darkening it; patches lighter and darker; roughness that changes from place to place. */
  streak?: number;
  patch?: number;
  grain?: number;
  /** Soot over the paint. */
  soot?: number;
  /** Hexagonal tiles: across the flats, the gap, how much each differs in shade, and how much each leans. */
  hex?: number;
  gap?: number;
  hexTone?: number;
  hexLean?: number;
  /** The colours of heated steel, straw to blue. */
  heat?: number;
  /** How much a skin that is not metal shines, 1 as paint does. */
  gloss?: number;
  /** For flat ground and ships, whose sides are never wrapped round an axis. How burnt it is where engines come down on the part's own axis, out to how far, and the colour it burns to. */
  scorch?: number;
  scorchSize?: number;
  burnt?: readonly [number, number, number];
  /** How far from the middle the burn may lie, in metres, and how soft it is. Where it lies, its turn and its size come from the part's own radius, so two pads of different sizes are not burnt alike. */
  stray?: number;
  soft?: number;
  /** Square slabs or plates laid flat, and how long their sides are. */
  slab?: number;
  /** Rust that runs down the sides and blooms on the flat. */
  rust?: number;
  /** The height of the water line on the part. */
  sea?: number;
  /** Over this height the walls have weathered to grey and the roofs paler still. */
  bleach?: number;
}
