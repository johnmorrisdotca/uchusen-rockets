// The H-IIB from a table of numbers: every length and width is JAXA's. Where the boosters stand, the engines' size, the fairing's outline and the bands are judged from photographs and drawings.
import { H2B_FAIRING_DIAMETER, H2B_SECOND_DIAMETER } from "../data/h2b.ts";
import { boosterPart, second, shell, SRB_R, struts } from "./h2a.ts";
import { engineRing, floor, raceway, tube } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";

const WHOLE = 56.6;
const R = 5.2 / 2;
const UPPER = 4 / 2;
const FIRST = 38;
const SECOND = 11;
const FAIRING = 15;
const SHOWS = Math.round((WHOLE - FIRST - FAIRING) * 1000) / 1000;
const OFF = R + SRB_R + 0.2;
const QUARTERS = [0, 90, 180, 270];

const firstStage = (): Piece[] => [
  tube("foam", R, 4, 31.4, { rings: [4.02, 6, 13.7, 23.4, 25.8, 31] }),
  { kind: "lathe", material: "foam", segs: 40, body: true, outline: true, profile: [[R, 31.4], [UPPER, 32.8]], rings: [31.4, 32.8] },
  tube("dark", UPPER, 32.8, FIRST, { rings: [FIRST - 0.02] }),
  floor(R, 4),
  ...engineRing(2, 1.15, 0.3, 0.88, 3.7, 45),
  raceway("white", R, 4.4, 31, 45, 0.36, 0.3),
  raceway("white", R, 4.4, 31, 225, 0.36, 0.3),
  ...QUARTERS.flatMap((az) => struts(R, OFF, az)),
];

const painted = (part: string) => ({ file: `h2b-${part}.glb`, credit: null });
export const H2B_BUILDS: readonly StackBuild[] = [
  {
    rocket: "h2b",
    variant: "h2b",
    drawnFrom: "This package's code, from JAXA's whole, stages, boosters, fairing and widths; the boosters' place and struts, the engines' size, the fairing's outline, the bands, the paint and the small parts of the painted look's own models are judged from photographs and drawings. No licensed model is used, and no name, flag or mark is drawn.",
    parts: [
      { slot: "first-stage", kind: "first-stage", name: "First stage, H-IIB", height: FIRST, diameter: R * 2, top: [FIRST, UPPER * 2], painted: painted("first-stage"), pieces: firstStage },
      boosterPart("H-IIB", "srb-left", "left", OFF, 270),
      boosterPart("H-IIB", "srb-right", "right", OFF, 90),
      boosterPart("H-IIB", "srb-near", "near", OFF, 0),
      boosterPart("H-IIB", "srb-far", "far", OFF, 180),
      { slot: "second-stage", kind: "second-stage", name: "Second stage, H-IIB", height: SECOND, diameter: UPPER * 2, bottom: [SECOND - SHOWS, UPPER * 2], top: [SECOND, UPPER * 2], sourcedDiameter: H2B_SECOND_DIAMETER, painted: painted("second-stage"), pieces: () => second(SECOND, SHOWS) },
      { slot: "fairing", kind: "fairing", name: "5S-H fairing, H-IIB", height: FAIRING, diameter: 5.1, bottom: [0, UPPER * 2], sourcedDiameter: H2B_FAIRING_DIAMETER, painted: painted("fairing"), pieces: () => shell([[UPPER, 0], [UPPER, 0.25], [2.55, 2], [2.55, 11.4], [0.85, 14.4], [0.5, 14.85], [0.001, FAIRING]], [0.25, 2, 6.7, 11.4, 14.4]) },
    ],
  },
];
