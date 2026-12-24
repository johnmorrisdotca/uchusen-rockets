// Vanguard 1's sphere and deployed antennas, sized from NASA TN D-495. No name or mark is drawn.
import { VANGUARD_ANTENNA_DIAMETER, VANGUARD_DIAMETER, VANGUARD_SPAN } from "../data/vanguard.ts";
import { add, cyl, mul } from "./fleet/drone/shapes.ts";
import { nose } from "./kit.ts";
import type { Piece, Vec3 } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const radius = VANGUARD_DIAMETER / 2;
const antennaRadius = VANGUARD_ANTENNA_DIAMETER / 2;
const reach = VANGUARD_SPAN.value / 2;
const centre: Vec3 = [0, reach, 0];
const directions: readonly Vec3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

const craft = (): Piece[] => {
  const lower = nose("steel", radius, reach, reach - radius, 1);
  const upper = nose("steel", radius, reach, reach + radius, 1);
  const sphere = { ...upper, profile: [...lower.profile.slice(1).reverse(), ...upper.profile] };
  const mount = Math.sqrt(radius ** 2 - antennaRadius ** 2);
  const antennas = directions.map((axis) => cyl("steel", add(centre, mul(axis, mount)), add(centre, mul(axis, reach)), antennaRadius));
  return [sphere, ...antennas];
};

export const VANGUARD_BUILDS: readonly StackBuild[] = [
  {
    rocket: "vanguard-1",
    variant: "vanguard-1",
    drawnFrom: "This package's own sphere and six deployed antennas, from NASA TN D-495. The painted look is this package's own model at the same sizes, with the report's six clusters of solar cells and joining ring, drawn as photographs show them. No name or mark is drawn.",
    parts: [{ slot: "craft", kind: "spacecraft", name: "Vanguard 1", height: VANGUARD_SPAN.value, diameter: VANGUARD_SPAN.value, sourcedDiameter: VANGUARD_SPAN, painted: { file: "vanguard-1-craft.glb", credit: null }, pieces: craft }],
  },
];
