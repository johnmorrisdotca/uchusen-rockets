// Falcon 1 from a table of numbers. The whole and the fairing are sourced; how the rest shares that out is judged from photographs of its fourth flight's vehicle: a white first stage, a black interstage and a white second stage under the pointed fairing, its one engine hung in the open.
import { merlin } from "./falcon.ts";
import { deg } from "../framing.ts";
import { brace, floor, raceway, tube } from "./kit.ts";
import type { Lathe, Piece, Vec3 } from "./pieces.ts";
import type { StackBuild } from "./stacks.ts";
import { variantOfFairing } from "../data/falcon1.ts";

const R = 0.85;

interface Falcon1Draw {
  first: number;
  interstage: number;
  second: number;
  joint: number;
  fairing: { height: number; radius: number; straight: number };
}

const DRAWS: Readonly<Record<string, Falcon1Draw>> = {
  // 21.3 m: 15.8 of first stage with its interstage, 2 showing of the second stage, and the sourced 3.5 of fairing
  "falcon-1": { first: 15.8, interstage: 3.2, second: 4.5, joint: 2.5, fairing: { height: 3.5, radius: 0.77, straight: 1.5 } },
  // 27.4 m: the 90 feet, with the sourced 4.4 of fairing
  "falcon-1e": { first: 20.8, interstage: 3.2, second: 4.7, joint: 2.5, fairing: { height: 4.4, radius: 0.85, straight: 1.7 } },
};

const SKIRT = 2.4;

/** A joint: a flange a little proud of the skin. */
const flange = (material: Lathe["material"], y: number): Lathe => ({ kind: "lathe", material, segs: 40, only: "mesh", profile: [[R, y - 0.05], [R + 0.018, y - 0.04], [R + 0.018, y + 0.04], [R, y + 0.05]] });

/** The one Merlin, hung in the open under the tank as the photographs show it: bell, throat and chamber, its turbopump beside it, the pump's exhaust turned down, and the frame that carries its push. */
function engine(): Piece[] {
  const [x, z] = [0.42, 0.2];
  return [
    { kind: "lathe", material: "bell", segs: 24, under: true, outline: true, rings: [0], profile: [[0.44, 0], [0.39, 0.25], [0.31, 0.52], [0.21, 0.78], [0.15, 0.92], [0.17, 1], [0.22, 1.12], [0.22, 1.6]] },
    { kind: "lathe", material: "bell-inside", segs: 24, under: true, profile: [[0.12, 0.9], [0.3, 0.52], [0.425, 0.01]] },
    { kind: "lathe", material: "engine-metal", segs: 16, under: true, only: "mesh", profile: [[0.22, 1.6], [0.27, 1.6], [0.27, 1.68], [0.17, 1.8], [0.1, SKIRT]] },
    { kind: "lathe", material: "engine-metal", at: [x, z], segs: 14, under: true, only: "mesh", profile: [[0.001, 1.28], [0.14, 1.3], [0.14, 1.44], [0.1, 1.48], [0.1, 1.62], [0.19, 1.66], [0.19, 1.86], [0.09, 1.92], [0.07, SKIRT]] },
    { kind: "lathe", material: "engine-metal", at: [x + 0.29, z + 0.15], lean: [-0.22, -0.11], segs: 12, under: true, only: "mesh", profile: [[0.075, 0.62], [0.075, 1.36]] },
    ...[45, 135, 225, 315].flatMap((az): Piece[] => [-28, 28].map((turn) => ({ ...brace("engine-metal", [0.8, SKIRT, az + turn], [0.24, 1.66, az], 0.055), only: "mesh" as const, plain: true }))),
    { kind: "lathe", material: "engine-metal", segs: 40, under: true, only: "mesh", profile: [[R - 0.09, SKIRT - 0.14], [R - 0.01, SKIRT - 0.14], [R - 0.01, SKIRT]] },
    { kind: "lathe", material: "soot", segs: 32, under: true, only: "mesh", profile: [[0.001, SKIRT - 0.3], [0.45, SKIRT - 0.22], [R - 0.08, SKIRT]] },
  ];
}

function firstStage(d: Falcon1Draw): Piece[] {
  const tank = d.first - d.interstage;
  return [
    tube("white", R, SKIRT, tank, { rings: [SKIRT + 0.02, tank - 0.02], welds: [tank * 0.5, tank * 0.72] }),
    tube("black", R, tank, d.first, { rings: [d.first - 0.02] }),
    floor(R, SKIRT),
    ...engine(),
    flange("white", SKIRT + 0.08),
    flange("black", tank + 0.05),
    flange("black", d.first - 0.07),
    // the cable run up its side, and the shorter one beside it
    raceway("black", R, SKIRT + 0.2, tank, 180, 0.16, 0.08),
    { ...raceway("black", R, SKIRT + 0.2, tank * 0.55, 232, 0.12, 0.07), only: "mesh" },
  ];
}

function secondStage(d: Falcon1Draw): Piece[] {
  return [
    tube("white", R, d.joint, d.second, { rings: [d.joint + 0.02], welds: [(d.joint + d.second) / 2] }),
    floor(R, d.joint),
    flange("white", d.joint + 0.07),
    flange("white", d.second - 0.07),
    { ...raceway("soot", R, d.joint + 0.15, d.second - 0.2, 180, 0.16, 0.06), only: "mesh" },
    ...merlin([0, 0], 0, 0.36, d.joint * 0.95),
  ];
}

/** A pointed ogive from the shoulder to the tip. */
function ogive(radius: number, y0: number, y1: number): [number, number][] {
  const tall = y1 - y0;
  const arc = (radius ** 2 + tall ** 2) / (2 * radius);
  const steps = 14;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const up = tall * Math.sin((Math.PI / 2) * (i / steps));
    return [i === steps ? 0.001 : Math.sqrt(arc ** 2 - up ** 2) + radius - arc, y0 + up];
  });
}

function fairing(d: Falcon1Draw["fairing"]): Piece[] {
  const shell = { ...tube("white", d.radius, 0, d.straight), profile: ogive(d.radius, d.straight, d.height) };
  const seam = (a: number): Vec3[] => shell.profile.map(([r, y]) => [(r + 0.008) * Math.sin(a), y, (r + 0.008) * Math.cos(a)] as Vec3);
  return [
    { ...shell, profile: [[d.radius, 0], ...shell.profile], rings: [d.straight] },
    floor(d.radius, 0),
    { kind: "lines", weight: "feature", paths: [seam(deg(90)), seam(deg(-90))] },
  ];
}

const FROM = "This package's code, sized from SpaceX's user's guide; how the stages share out the whole is judged from photographs. No licensed model shows it.";

export const FALCON_1_BUILDS: readonly StackBuild[] = Object.entries(DRAWS).map(([variant, d]) => ({
  rocket: "falcon-1",
  variant,
  drawnFrom: variant === "falcon-1" ? FROM : `${FROM} It never flew, so no photograph shows it: Falcon 1's look on the guide's sizes.`,
  parts: [
    { slot: "first-stage", kind: "first-stage", name: `First stage, ${variant === "falcon-1" ? "Falcon 1" : "Falcon 1e"}`, height: d.first, diameter: R * 2, top: [d.first, R * 2], pieces: () => firstStage(d) },
    { slot: "second-stage", kind: "second-stage", name: `Second stage, ${variant === "falcon-1" ? "Falcon 1" : "Falcon 1e"}`, height: d.second, diameter: R * 2, bottom: [d.joint, R * 2], top: [d.second, R * 2], pieces: () => secondStage(d) },
    { slot: "fairing", kind: "fairing", name: `Fairing, ${variant === "falcon-1" ? "Falcon 1" : "Falcon 1e"}`, height: d.fairing.height, diameter: d.fairing.radius * 2, bottom: [0, R * 2], sourcedDiameter: variantOfFairing(variant), pieces: () => fairing(d.fairing) },
  ],
}));
