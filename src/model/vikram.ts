// Vikram in plain shapes for the line looks. The painted look is this package's own model (scripts/detail/vikram.ts), which stands on the same places. The ramp comes down to the front, along +Z; the three solar panels are on the other sides.
import { VIKRAM_BODY, VIKRAM_VARIANTS, VIKRAM_WIDE } from "../data/vikram.ts";
import { deg } from "../framing.ts";
import { one } from "./capsules.ts";
import { taper, tube } from "./kit.ts";
import { ball, cutSquare, leaning, spot } from "./landerkit.ts";
import { type Piece, type Plate, strut, type Vec3 } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const FLOOR = 0.9;
/** Where things stand on the lander. */
export const VIKRAM_AT = {
  /** The body leans in from its floor to its deck. */
  low: { half: VIKRAM_WIDE / 2 - 0.04, cut: 0.38, y: FLOOR },
  deck: { half: 0.8, cut: 0.28, y: FLOOR + VIKRAM_BODY },
  dome: { r: 0.36, wall: 0.2 },
  skirt: { r: 0.5, from: 0.68 },
  engines: { out: 0.62, r: 0.135, from: 0.46, to: 0.9 },
  legs: [45, 135, 225, 315],
  hip: { out: 1.08, y: 0.97 },
  foot: { out: 1.69, r: 0.12, tall: 0.13 },
  meet: 0.66,
  root: { out: 0.72, side: 0.5, y: 0.88 },
  ramp: { wide: 0.84, top: 0.99, knee: [0.52, 1.72], end: 2.5 },
  mast: { x: -0.12, z: 0.52, y: 2.84 },
  eye: [-0.82, 1.78, -0.82] as Vec3,
};
const A = VIKRAM_AT;
/** A point on one of the leaning sides: metres along it, a share of the way up and metres out. */
export const onSide = (az: number, side: number, up: number, out = 0): Vec3 => {
  const lean = A.low.half - A.deck.half;
  const long = Math.hypot(lean, VIKRAM_BODY);
  return spot(az, A.low.half - lean * up + (out * VIKRAM_BODY) / long, side, FLOOR + VIKRAM_BODY * up + (out * lean) / long);
};
const face = (az: number, wide: number, from: number, to: number, material: Plate["material"], top: Plate["material"], lines: number): Plate => {
  const [o, up, out] = [onSide(az, 0, from, 0.05), onSide(az, 0, from + 1, 0.05), onSide(az, 0, from, 1.05)];
  const long = Math.hypot(...[0, 1, 2].map((k) => up[k] - o[k]));
  const tall = (to - from) * long;
  const [s, c] = [Math.sin(deg(az)), Math.cos(deg(az))];
  return { kind: "plate", material, top, frame: { o, u: [c, 0, -s], v: [0, 1, 2].map((k) => (up[k] - o[k]) / long) as Vec3, w: [0, 1, 2].map((k) => out[k] - o[k]) as Vec3 }, outline: [[-wide / 2, 0], [wide / 2, 0], [wide / 2, tall], [-wide / 2, tall]], thickness: 0.03, ribs: Array.from({ length: lines }, (_, i) => (tall * (i + 1)) / (lines + 1)).map((y) => [[-wide / 2, y], [wide / 2, y]] as const) };
};

const vikram = (): Piece[] => {
  const [low, high] = [cutSquare(A.low.half, A.low.cut), cutSquare(A.deck.half, A.deck.cut)];
  const { ramp } = A;
  return [
    ...leaning("gold-foil", "white", low.map(([x, z]) => [x, A.low.y, -z] as Vec3), high.map(([x, z]) => [x, A.deck.y, -z] as Vec3)),
    ...[90, 180, 270].map((az) => face(az, az === 180 ? 1.3 : 1.62, -0.04, 0.93, "steel", "solar", 4)),
    tube("gold-foil", A.dome.r, A.deck.y, A.deck.y + A.dome.wall, { segs: 28 }),
    ball("gold-foil", [0, A.deck.y + A.dome.wall, 0], A.dome.r, 28, 90, 180),
    tube("white", A.skirt.r, A.skirt.from, A.low.y, { segs: 28 }),
    ...[0, 90, 180, 270].map((az) => {
      const [x, , z] = spot(az, A.engines.out, 0, 0);
      return taper("engine-metal", A.engines.r, A.engines.from, 0.04, A.engines.to, { at: [x, z], segs: 18 });
    }),
    ...A.legs.flatMap((az): Piece[] => {
      const [hip, foot] = [spot(az, A.hip.out, 0, A.hip.y), spot(az, A.foot.out, 0, A.foot.tall)];
      const meet = [0, 1, 2].map((k) => hip[k] + (foot[k] - hip[k]) * A.meet) as Vec3;
      return [strut("gold-foil", hip, foot, 0.08, 0.08), ...[1, -1].map((side) => strut("white", spot(az, A.root.out, side * A.root.side, A.root.y), meet, 0.05, 0.05)), tube("gold", A.foot.r, 0, A.foot.tall, { at: [foot[0], foot[2]], segs: 18 })];
    }),
    strut("steel", [0, ramp.top, A.low.half], [0, ramp.knee[0], ramp.knee[1]], ramp.wide, 0.03, { plain: false }),
    strut("steel", [0, ramp.knee[0], ramp.knee[1]], [0, 0.02, ramp.end], ramp.wide, 0.03, { plain: false }),
    ...[-0.12, 0.12].map((dx) => strut("white", [A.mast.x + dx * 2, A.deck.y, A.mast.z], [A.mast.x + dx * 0.5, A.mast.y - 0.08, A.mast.z], 0.03, 0.03)),
    tube("white", 0.03, A.mast.y - 0.1, A.mast.y, { at: [A.mast.x, A.mast.z], segs: 8 }),
  ];
};

export { VIKRAM_VARIANTS };
export const VIKRAM_BUILDS: readonly StackBuild[] = [
  one("vikram", "Vikram, Chandrayaan-3's lander", A.mast.y, VIKRAM_WIDE, [-1.36, 0, -1.36], [1.36, A.mast.y, 2.55], "This package's own shapes: the body's width and height in ISRO's brochure. The lean of its sides, the dome, the legs, the engines, the mast and the ramp are measured on ISRO's drawings of the lander against them.", vikram),
];
