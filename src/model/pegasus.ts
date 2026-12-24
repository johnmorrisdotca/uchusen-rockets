// The Pegasus XL from the guide's stations, standing on its nozzle: every length along it is sourced, and the wing's and the fins' outlines are read from the guide's three views. The hidden stages' small parts are judged from photographs. The wing faces the front.
import { PEGASUS_SECOND_DIAMETER, PEGASUS_THIRD_DIAMETER } from "../data/pegasus.ts";
import { merlin } from "./falcon.ts";
import { shell } from "./h2a.ts";
import { fins, floor, tube } from "./kit.ts";
import type { Piece, Plate } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const R = 1.27 / 2;
const FIRST = 9.535;
const RING = 0.805;
const SECOND = 3.11;
const THIRD = 1.899;
const FAIRING = 4.413;
/** Where each hidden foot stands: the second stage in the ring, the third in the second, the fairing over both. */
const SECOND_IN = 0.379;
const THIRD_IN = 0.686;
const FAIRING_IN = 1.758;
const HALF_SPAN = 6.706 / 2;
/** Half the wing from the axis out, [across, y]. */
export const WING: readonly (readonly [number, number])[] = [[0, 5.23], [HALF_SPAN, 5.23], [HALF_SPAN, 5.7], [R, 8.3], [0, 8.9]];
/** How far the wing stands from the axis. */
export const WING_OUT = 0.86;
export const FIN: readonly (readonly [number, number])[] = [[0, 0.45], [1.55, 0.36], [1.55, 0.94], [0, 1.85]];
export const FIN_PLACES = [0, 113, 247];

const wing = (side: 1 | -1): Plate => ({ kind: "plate", material: "white", frame: { o: [0, 0, WING_OUT], u: [side, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, outline: WING, thickness: 0.18 });

/** The cover that carries the wing, from the hull up to it. */
const saddle = (): Plate => ({ kind: "plate", material: "white", frame: { o: [0, 0, 0], u: [0, 0, 1], v: [0, 1, 0], w: [-1, 0, 0] }, outline: [[R - 0.1, 2.6], [WING_OUT, 4.6], [WING_OUT, 9], [R - 0.1, FIRST]], thickness: 0.95 });

const first = (): Piece[] => [
  tube("white", R, 0.42, FIRST, { segs: 32, rings: [0.44, 1.435, 9.2, FIRST - 0.02] }),
  floor(R, 0.42),
  ...merlin([0, 0], 0, 0.6, 0.7),
  saddle(),
  wing(1),
  wing(-1),
  ...fins("white", R, FIN_PLACES, FIN, 0.12),
];

const ring = (): Piece[] => [tube("white", R, 0, RING, { segs: 32, rings: [0.02, RING - 0.02] }), floor(R, 0)];

const second = (): Piece[] => [
  tube("white", R, SECOND_IN, SECOND, { segs: 32, rings: [SECOND_IN + 0.02, 2.5, SECOND - 0.02] }),
  { ...floor(R, SECOND_IN), segs: 32 },
  ...merlin([0, 0], 0, 0.42, 0.55),
];

const third = (): Piece[] => [
  ...[{ kind: "lathe", material: "dark", segs: 28, outline: true, profile: [[0.2, 0.42], [0.4, 0.5], [0.485, THIRD_IN]] } as Piece, ...merlin([0, 0], 0, 0.27, 0.5)].map((piece) => ({ ...piece, under: true }) as Piece),
  { kind: "lathe", material: "dark", segs: 28, body: true, outline: true, profile: [[0.485, THIRD_IN], [0.485, 1.1], [0.4, 1.34]], rings: [1.1] },
  { kind: "lathe", material: "engine-pale", segs: 28, body: true, outline: true, profile: [[0.485, 1.34], [0.485, THIRD]], rings: [1.36, THIRD - 0.02] },
];

export const PEGASUS_OUTLINE: [number, number][] = [[R, 0], [R, 3.1], [0.615, 3.45], [0.555, 3.8], [0.44, 4.1], [0.28, 4.3], [0.13, 4.39], [0.001, FAIRING]];

const painted = (part: string) => ({ file: `pegasus-${part}.glb`, credit: null });
export const PEGASUS_BUILDS: readonly StackBuild[] = [
  {
    rocket: "pegasus",
    variant: "pegasus-xl",
    drawnFrom: "This package's code, from the stations, widths and three views in the maker's guide; the nozzles' size, the cover under the wing, the hidden stages' small parts, the paint and the small parts of the painted look's own models are judged from photographs. The aircraft that carries it is not drawn. No licensed model is used, and no name, flag or mark is drawn.",
    parts: [
      { slot: "first-stage", kind: "first-stage", name: "First stage with its wing and fins, Pegasus XL", height: FIRST, diameter: R * 2, top: [FIRST, R * 2], reach: { min: [-HALF_SPAN, 0, -1.6], max: [HALF_SPAN, FIRST, 2.2] }, painted: painted("first-stage"), pieces: first },
      { slot: "adapter", kind: "adapter", name: "Ring over the first stage, Pegasus XL", height: RING, diameter: R * 2, bottom: [0, R * 2], top: [RING, R * 2], painted: painted("ring"), pieces: ring },
      { slot: "second-stage", kind: "second-stage", name: "Second stage, Pegasus XL", height: SECOND, diameter: R * 2, bottom: [SECOND_IN, R * 2], top: [SECOND, 0.97], sourcedDiameter: PEGASUS_SECOND_DIAMETER, painted: painted("second-stage"), pieces: second },
      { slot: "third-stage", kind: "third-stage", name: "Third stage, Pegasus XL", height: THIRD, diameter: 0.97, bottom: [THIRD_IN, 0.97], top: [THIRD, R * 2], sourcedDiameter: PEGASUS_THIRD_DIAMETER, painted: painted("third-stage"), pieces: third },
      { slot: "fairing", kind: "fairing", name: "Fairing, Pegasus XL", height: FAIRING, diameter: R * 2, bottom: [FAIRING_IN, R * 2], painted: painted("fairing"), pieces: () => shell(PEGASUS_OUTLINE, [0.02, 1.6, 3.1]) },
    ],
  },
];
