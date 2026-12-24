// Soyuz-2 from a table of numbers: the whole, the core, the boosters, the third stage and the width over the fins are sourced. Its waist, how far the boosters lean and the paint are judged from photographs.
import { SOYUZ_BOOSTER_DIAMETER } from "../data/soyuz.ts";
import { blank } from "../data/types.ts";
import { deg } from "../framing.ts";
import { merlin } from "./falcon.ts";
import { brace, fairingShell, floor, tube } from "./kit.ts";
import type { Piece } from "./pieces.ts";
import { pointOf, radial, strut } from "./pieces.ts";
import type { StackBuild, StackPart } from "./stacks.ts";

const WHOLE = 46.3;
const CORE = 27.1;
export const CORE_R = 2.95 / 2;
export const WAIST = 1.05;
const BOOST = 19.6;
export const BOOST_R = 2.68 / 2;
const THIRD = 6.7;
export const THIRD_R = 2.66 / 2;
const FAIRING = WHOLE - CORE - THIRD;
const FAIRING_R = 1.65;
const SPAN = 10.3 / 2;
const CHAMBER = 0.34;
/** How tall the open frame under the third stage is. */
const OPEN = 1;

/** Four chambers in a square, as one engine of this family has. */
const chambers = (at: readonly [number, number], y: number, spread: number): Piece[] =>
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([a, b]) => merlin([at[0] + a * spread, at[1] + b * spread], y, CHAMBER, 1.5));

/** The core and its open frame. The Vostok's is the same shape with other lengths. */
export function core(CORE: number, BOOST: number, OPEN: number): Piece[] {
  const start = 1.3;
  const shoulder = BOOST + 0.9;
  return [
    { kind: "lathe", material: "white", segs: 40, body: true, outline: true, profile: [[WAIST, start], [CORE_R * 0.86, shoulder * 0.55], [CORE_R, shoulder], [THIRD_R, CORE - OPEN - 0.5], [THIRD_R, CORE - OPEN]], rings: [start + 0.02, shoulder, CORE - OPEN - 0.5], welds: [11] },
    floor(WAIST, start),
    ...chambers([0, 0], 0, 0.42),
    // the open frame between the core and the third stage
    ...Array.from({ length: 12 }, (_, i) => i * 30).flatMap((az) => [15, -15].map((way) => brace("dark", [THIRD_R * 0.95, CORE - OPEN, az], [THIRD_R * 0.95, CORE, az + way], 0.08))),
    { kind: "lathe", material: "dark", segs: 28, under: true, profile: [[0, CORE - OPEN], [THIRD_R, CORE - OPEN]] },
  ];
}

/** A booster, leaning in to meet the core at its tip: short frusta, each a little nearer the core. `az` is where it stands, in degrees. */
export function booster(az: number, BOOST: number): Piece[] {
  const a = deg(az);
  const inward: readonly [number, number] = [-Math.sin(a), -Math.cos(a)];
  const base = 1.3;
  const reach = WAIST + BOOST_R - CORE_R * 0.92;
  const slope: readonly [number, number] = [(inward[0] * reach) / (BOOST - base), (inward[1] * reach) / (BOOST - base)];
  const profile: [number, number][] = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    profile.push([BOOST_R * (1 - t) ** 0.9, base + (BOOST - base) * t]);
  }
  profile[6] = [0.001, BOOST];
  const out: Piece[] = [{ kind: "lathe", material: "white", at: [-slope[0] * base, -slope[1] * base], lean: slope, segs: 24, body: true, outline: true, profile, rings: [base + 0.02] }];
  out.push({ kind: "lathe", material: "soot", segs: 24, under: true, profile: [[0, base], [BOOST_R, base]] });
  out.push(...chambers([0, 0], 0, 0.42));
  // the square fin that sticks out of its foot, whose tip gives the sourced width over the fins
  const out0 = SPAN - (WAIST + BOOST_R);
  out.push({ kind: "plate", material: "white", frame: radial(a), outline: [[BOOST_R - 0.1, base], [out0, base], [out0, base + 1.4], [BOOST_R - 0.1, base + 1.8]], thickness: 0.1 });
  return out;
}

const third = (): Piece[] => [tube("white", THIRD_R, 0, THIRD, { rings: [0.02, THIRD - 0.02], welds: [THIRD * 0.5] }), floor(THIRD_R, 0), ...merlin([0, 0], -0.0, 0.5, 1)];

const FROM = "This package's code, from the sourced whole, core, boosters, third stage and width over the fins; the waist, the boosters' lean, the open frame, the fairing's length, the paint and the small parts of the painted look's own model are judged from photographs. No licensed model is used, and no name or mark is drawn.";
const painted = (part: string) => ({ file: `soyuz-${part}.glb`, credit: null });
const STAND = WAIST + BOOST_R;
export const place = (az: number) => ({ x: STAND * Math.sin(deg(az)), z: STAND * Math.cos(deg(az)) });

/** The crewed form's shroud and escape tower, which share what its sourced whole leaves. */
const SHROUD = 9.2;
const SHROUD_R = 1.5;
const NECK = 0.42;
const TOWER = Math.round((49.5 - CORE - THIRD - SHROUD) * 1000) / 1000;

function shroud(): Piece[] {
  const [low, high] = [7.75, SHROUD];
  return [
    { kind: "lathe", material: "white", segs: 40, body: true, outline: true, profile: [[THIRD_R, 0], [SHROUD_R, 0.3], [SHROUD_R, low], [NECK + 0.06, high - 0.1], [NECK, high]], rings: [0.3, 2.1, low] },
    floor(THIRD_R, 0),
    ...[45, 135, 225, 315].map((az) => strut("engine-pale", pointOf(radial(deg(az)), SHROUD_R + 0.34, 3.5), pointOf(radial(deg(az)), SHROUD_R + 0.14, 5.4), 1.45, 0.14, { plain: false })),
  ];
}

function tower(): Piece[] {
  const nozzle = (y: number, az: number, out: number, exit: number) => strut("dark", pointOf(radial(deg(az)), 0.24, y + 0.45), pointOf(radial(deg(az)), out, y), exit, exit);
  return [
    { kind: "lathe", material: "white", segs: 24, body: true, outline: true, profile: [[NECK, 0], [0.3, 0.3], [0.3, 2.9], [0.36, 2.95], [0.36, 3.6], [0.22, 3.75], [0.17, 5.05], [0.3, 5.1], [0.3, 5.3], [0.16, 5.36], [0.16, TOWER - 0.06], [0.001, TOWER]], rings: [0.3, 2.95, 5.2] },
    ...[0, 60, 120, 180, 240, 300].map((az) => nozzle(2.45, az, 0.62, 0.26)),
  ];
}

const soyuz2: StackBuild = {
  rocket: "soyuz",
  variant: "soyuz-2",
  drawnFrom: FROM,
  parts: [
    { slot: "first-stage", kind: "first-stage", name: "Block A, the core, Soyuz-2", height: CORE, diameter: CORE_R * 2, top: [CORE, THIRD_R * 2], sourcedDiameter: { value: 2.95, source: "wikipedia-soyuz-2" }, painted: painted("first-stage"), pieces: () => core(CORE, BOOST, OPEN) },
    ...[45, 135, 225, 315].map((az, i) => ({ slot: `booster-${i + 1}`, kind: "liquid-booster" as const, name: `Booster ${i + 1}, Soyuz-2`, height: BOOST, diameter: BOOST_R * 2, place: place(az), sourcedDiameter: SOYUZ_BOOSTER_DIAMETER, painted: painted(`booster-${i + 1}`), pieces: () => booster(az, BOOST) })),
    { slot: "third-stage", kind: "third-stage", name: "Block I, third stage, Soyuz-2", height: THIRD, diameter: THIRD_R * 2, bottom: [0, THIRD_R * 2], top: [THIRD, THIRD_R * 2], sourcedDiameter: { value: 2.66, source: "wikipedia-soyuz-2" }, painted: painted("third-stage"), pieces: third },
    { slot: "fairing", kind: "fairing", name: "Fairing, Soyuz-2", height: FAIRING, diameter: FAIRING_R * 2, bottom: [0, THIRD_R * 2], sourcedDiameter: blank("No source read here gives it."), painted: painted("fairing"), pieces: () => fairingShell("white", FAIRING_R, FAIRING, FAIRING * 0.5, 1.35, THIRD_R) },
  ],
};
const crewed: readonly StackPart[] = [
  ...soyuz2.parts.filter((part) => part.slot !== "fairing").map((part) => ({ ...part, name: part.name.replace("Soyuz-2", "Soyuz-FG") })),
  { slot: "fairing", kind: "fairing", name: "Shroud over the spacecraft, Soyuz-FG", height: SHROUD, diameter: SHROUD_R * 2, bottom: [0, THIRD_R * 2], top: [SHROUD, NECK * 2], sourcedDiameter: blank("No source read here gives it."), painted: painted("crew-fairing"), pieces: shroud },
  { slot: "escape-tower", kind: "tower", name: "Escape tower, Soyuz-FG", height: TOWER, diameter: NECK * 2, bottom: [0, NECK * 2], sourcedDiameter: blank("No source read here gives it."), painted: painted("crew-escape-tower"), pieces: tower },
];
export const SOYUZ_BUILDS: readonly StackBuild[] = [soyuz2, { rocket: "soyuz", variant: "soyuz-fg", drawnFrom: FROM.replace("the fairing's length", "how the shroud and the escape tower share what the whole leaves"), parts: crewed }];
