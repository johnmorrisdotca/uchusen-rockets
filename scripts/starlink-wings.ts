// Builds Starlink V3's two wings from the one panel and the one yoke of the model named in NOTICE.md, which holds no more than those: ten panels a wing, open along the sides of the bus, or folded as two
// stacks on its back, one above the other. The figures of the folded form (heights, where the yokes lie) are this package's own: SpaceX has published none.
// The file's space: x along the bus, y out of its back, z across it. Its panel and yoke stand off to one side for show, 6 units back and forward along z, and that is taken off first.

export type Move = (point: number[], normal: number[]) => void;

const PANELS = 10;
/** One panel from hinge to hinge, the bus's half width, and the yoke's length. */
const PANEL = 2.02;
const BUS_HALF = 1.75;
const YOKE = 1.1;
/** The lower stack's underside above the middle of the bus, and one panel's share of a stack. */
const STACK_Y = 0.21;
const LAYER = 0.027;
const PANEL_NODES = new Set(["PanelBack", "PanelHinges", "SolarCells"]);
const YOKE_NODES = new Set(["WingDrive", "YokeTruss"]);

const shift = (y: number, z: number): Move => (p) => {
  p[1] += y;
  p[2] += z;
};
/** Half a turn about the upright, for the wing on the other side. */
const about: Move = (p, n) => {
  [p[0], p[2], n[0], n[2]] = [-p[0], -p[2], -n[0], -n[2]];
};
/** A panel turned over about its own middle, so its hinges stand at its other edge. */
const over: Move = (p, n) => {
  [p[1], p[2], n[1], n[2]] = [0.025 - p[1], -PANEL - p[2], -n[1], -n[2]];
};
const all = (...moves: Move[]): Move => (p, n) => {
  for (const move of moves) move(p, n);
};

/** Every place one node of the file stands in the open or the folded satellite: each a change to a point and its normal. The bus's own nodes stand once, as they are. */
export function starlinkPlaces(node: string, folded: boolean): readonly Move[] {
  const panel = PANEL_NODES.has(node);
  // the bus stands once, where the file has it
  if (!panel && !YOKE_NODES.has(node)) return [all()];
  const home = shift(0, panel ? 6 : -6);
  const places: Move[] = [];
  for (const side of [0, 1]) {
    const turn: Move[] = side === 0 ? [] : [about];
    if (!panel) {
      // open: the yoke reaches out from the bus's edge; folded: it lies on the bus's back, under the stacks
      places.push(all(home, folded ? shift(0.17, BUS_HALF) : shift(0, BUS_HALF + YOKE), ...turn));
      continue;
    }
    for (let i = 0; i < PANELS; i++)
      if (!folded) places.push(all(home, shift(-0.0125, BUS_HALF + YOKE + PANEL * (i + 1)), ...turn));
      // the upper stack starts turned over, so the panel on top shows its back
      else places.push(all(home, ...((i + side) % 2 === 1 ? [] : [over]), shift(STACK_Y + LAYER * (side * PANELS + i), PANEL / 2), ...turn));
  }
  return places;
}
