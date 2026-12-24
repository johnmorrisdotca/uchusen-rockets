// Starlink as this package's own plates in the line looks. F9-1 and F9-2 are painted with this package's own models, and V3, further down, with a licensed one. For F9-1 and F9-2 the bus and the arrays are the filing's sizes. The plate is thin because the filing gives no thickness, and that thinness is judged from photographs. The craft type has no pose, and no source gives a stowed size, so only the deployed form is drawn. No name or mark is drawn.
import type { MaterialName } from "./materials.ts";
import { type Piece, type Plate, strut } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

/** Metres. A drawing choice, not a figure: the filing gives no thickness. */
const THIN = 0.1;

const DRAWN = "This package's own plates for the line looks, and its own model at the same sizes for the painted look. The bus and the solar arrays are the sizes in the operator's filing of 4 October 2022. Each plate is 0.1 m thick, judged from photographs of the flat panel, because the filing gives no thickness. Each array is drawn out from the bus along the side whose length the filing gives to both. No name or mark is drawn. No stowed size is given, so the deployed form is the only one drawn.";

/** A thin plate in the X-Y plane, from its lower-left corner. */
const plate = (material: MaterialName, x: number, width: number, height: number): Plate => ({
  kind: "plate",
  material,
  plain: false,
  frame: { o: [x, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] },
  outline: [[0, 0], [width, 0], [width, height], [0, height]],
  thickness: THIN,
});

/** One bus, and one array to the right, or one to each side when the filing says two. */
const craft = (busLength: number, busWidth: number, arrayLength: number, arrayWidth: number, wings: 1 | 2): (() => Piece[]) => {
  const busX = -busWidth / 2;
  return () => {
    const pieces: Piece[] = [plate("white", busX, busWidth, busLength), plate("solar", busX + busWidth, arrayLength, arrayWidth)];
    if (wings === 2) pieces.push(plate("solar", busX - arrayLength, arrayLength, arrayWidth));
    return pieces;
  };
};

/** V3's figures as drawn, metres: the bus estimated, the wings filed, the yoke and the panel count the model's. */
const V3_BUS = { length: 7, width: 3.5, thick: 0.3, foot: 0.315 };
const V3_WING = { wide: 6.36, panel: 2.02, panels: 10, yoke: 1.1 };

const slab = (material: MaterialName, x: number, width: number, y: number, height: number, z: number, thickness: number): Plate => ({
  kind: "plate",
  material,
  plain: false,
  frame: { o: [x, y, z], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] },
  outline: [[0, 0], [width, 0], [width, height], [0, height]],
  thickness,
});

/** Starlink V3: the bus, and each wing open along its side, or folded as a stack on its back. */
const v3 = (folded: boolean): (() => Piece[]) => () => {
  const half = V3_BUS.width / 2;
  const foot = V3_BUS.foot + (V3_BUS.length - V3_WING.wide) / 2;
  const middle = V3_BUS.foot + V3_BUS.length / 2;
  const pieces: Piece[] = [slab("white", -half, V3_BUS.width, V3_BUS.foot, V3_BUS.length, 0, V3_BUS.thick)];
  // the thruster at its foot
  pieces.push(slab("dark", -0.18, 0.36, 0, V3_BUS.foot, 0, 0.2));
  if (folded) {
    // each stack is the wing's own panels, one on another with the model's gap between them
    for (const [side, z] of [0.345, 0.635].entries())
      for (let i = 0; i < V3_WING.panels; i++) pieces.push(slab(side === 0 ? "dark" : "blanket", -V3_WING.panel / 2, V3_WING.panel, foot, V3_WING.wide, z + i * 0.027, 0.025));
    return pieces;
  }
  for (const side of [-1, 1]) {
    const root = half + V3_WING.yoke;
    for (const y of [middle - 2.6, middle + 2.6]) pieces.push(strut("steel", [side * half, middle, 0], [side * root, y, 0], 0.08, 0.05));
    for (let i = 0; i < V3_WING.panels; i++) {
      const near = root + V3_WING.panel * i;
      pieces.push(slab("solar", side > 0 ? near : -near - V3_WING.panel, V3_WING.panel, foot, V3_WING.wide, 0, 0.025));
    }
  }
  return pieces;
};

const V3_DRAWN = "William Jacobs's model for the painted look, its two wings built by this package's code from its one panel and yoke. This package's own plates for the line looks. The bus is an estimate, since SpaceX has published no drawing; the wings are the sizes in the operator's filing of 4 October 2022. No name or mark is drawn.";

export const STARLINK_BUILDS: readonly StackBuild[] = [
  {
    rocket: "starlink",
    variant: "v3",
    drawnFrom: V3_DRAWN,
    parts: [{ slot: "craft", kind: "spacecraft", name: "Starlink V3", height: 7.35, diameter: 3.5 + 2 * (1.1 + 20.2), painted: { file: "starlink-v3-craft.glb", credit: "wjacobs-starlink-v3" }, pieces: v3(false) }],
  },
  {
    rocket: "starlink",
    variant: "v3-stowed",
    drawnFrom: V3_DRAWN,
    parts: [{ slot: "craft", kind: "spacecraft", name: "Starlink V3, wings folded", height: 7.35, diameter: 4.16, painted: { file: "starlink-v3-stowed-craft.glb", credit: "wjacobs-starlink-v3" }, pieces: v3(true) }],
  },
  {
    rocket: "starlink",
    variant: "f9-2",
    drawnFrom: DRAWN,
    parts: [{ slot: "craft", kind: "spacecraft", name: "Starlink F9-2", height: 4.1, diameter: 2.7 + 12.8 * 2, painted: { file: "starlink-f9-2-craft.glb", credit: null }, pieces: craft(4.1, 2.7, 12.8, 4.1, 2) }],
  },
  {
    rocket: "starlink",
    variant: "f9-1",
    drawnFrom: DRAWN,
    parts: [{ slot: "craft", kind: "spacecraft", name: "Starlink F9-1", height: 2.8, diameter: 1.3 + 8.1, reach: { min: [-0.81, -0.1, -0.05], max: [8.76, 2.99, 0.19] }, painted: { file: "starlink-f9-1-craft.glb", credit: null }, pieces: craft(2.8, 1.3, 8.1, 2.8, 1) }],
  },
];
