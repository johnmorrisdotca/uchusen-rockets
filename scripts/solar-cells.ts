// Draws a flat solar panel as cells and the pale lines between them, side by side in one plane, so nothing lies over anything else and flickers.
type V3 = readonly [number, number, number];

/** A four-sided face, its corners in order, and whether it is a cell or a line. */
export interface Tile {
  corners: readonly [V3, V3, V3, V3];
  line: boolean;
}

/**
 * The tiles of a rectangle that starts at `from` and runs along `u` and `v`, each the rectangle's whole side.
 * @param across How many cells along `u` and along `v`.
 * @param line How wide a line is, in the same units.
 */
export function solarTiles(from: V3, u: V3, v: V3, across: readonly [number, number], line: number): Tile[] {
  const [lu, lv] = [Math.hypot(...u), Math.hypot(...v)];
  const at = (a: number, b: number): V3 => [0, 1, 2].map((k) => from[k] + (u[k] * a) / lu + (v[k] * b) / lv) as unknown as V3;
  const box = (a0: number, a1: number, b0: number, b1: number, isLine: boolean): Tile => ({ corners: [at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)], line: isLine });
  const [stepU, stepV] = [(lu - line) / across[0], (lv - line) / across[1]];
  const tiles: Tile[] = [];
  for (let j = 0; j <= across[1]; j++) tiles.push(box(0, lu, j * stepV, j * stepV + line, true));
  for (let j = 0; j < across[1]; j++)
    for (let i = 0; i <= across[0]; i++) {
      const [b0, b1] = [j * stepV + line, (j + 1) * stepV];
      tiles.push(box(i * stepU, i * stepU + line, b0, b1, true));
      if (i < across[0]) tiles.push(box(i * stepU + line, (i + 1) * stepU, b0, b1, false));
    }
  return tiles;
}
