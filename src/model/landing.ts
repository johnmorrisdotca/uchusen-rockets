// The drone ships and the landing zones, each with a Falcon 9 first stage standing on it, its legs out. The hulls' and the pads' sizes are sourced where the data says so; the legs are judged from photographs.
import { blank } from "../data/types.ts";
import { deg } from "../framing.ts";
import { LINGHANGZHE, linghangzhe, XINGJI, xingjiGuihang } from "./chinaships.ts";
import { cruiseShip, CRUISE_SHIPS, CRUISE_TOP, type CruiseShipId } from "./cruiseship.ts";
import { DRONESHIPS, FIRST_DECK, HULL, SHIP_DECK } from "./droneship.ts";
import { COVERED_BARGE, coveredBarge } from "./coveredbarge.ts";
import { capsule, DRAGON_DRAWS, falconFirstStageBare, FALCON_DRAWS } from "./falcon.ts";
import { brace } from "./kit.ts";
import { BOOSTER_SHIPS, boosterShip } from "./boosterships.ts";
import { JACKLYN, jacklyn } from "./jacklyn.ts";
import { ZONES } from "./landingzone.ts";
import { capsuleShip, CAPSULE_SHIPS, CAPSULE_TOP, NEST, twin, TWINS } from "./recoveryship.ts";
import type { MaterialName } from "./materials.ts";
import { NEUTRON_BARGE, neutronBarge } from "./neutronbarge.ts";
import { NEUTRON_LANDED, neutronLanded } from "./neutron.ts";
import { NET_SHIPS, netShip } from "./netship.ts";
import { newGlennLanded, NEW_GLENN_FIRST, NEW_GLENN_FOOT, NEW_GLENN_LIFT } from "./newglenn.ts";
import { shifted } from "./fleet/solids.ts";
import { TIANJU, tianju } from "./tianju.ts";
import { HARVEY_STONE, harveyStone } from "./towships.ts";
import type { Frame, Piece, Plate } from "./pieces.ts";
import type { StackBuild, StackPart } from "./stacks.ts";

/** How far out the feet stand, and how high the engines are held over them. */
const FOOT = 10.2;
const LIFT = 2;
const STAGE_H = FALCON_DRAWS["block-5"].first.height;

const FLAT = (y: number): Frame => ({ o: [0, y, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, 1, 0] });
const box = (material: MaterialName, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, plain = true): Plate => ({ kind: "plate", material, frame: FLAT((y0 + y1) / 2), outline: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], thickness: y1 - y0, plain });

function landed(): Piece[] {
  const r = FALCON_DRAWS["block-5"].first.radius;
  const out: Piece[] = shifted(falconFirstStageBare("block-5"), 0, LIFT, 0);
  for (const az of [45, 135, 225, 315]) {
    // a leg down from its hinge, a telescope from the hull to near the foot, and the foot
    out.push(brace("black", [r + 0.1, LIFT + 1.7, az], [FOOT - 0.3, 0.3, az], 0.55));
    out.push(brace("black", [r + 0.1, LIFT + 5.75, az], [FOOT - 0.7, 0.6, az], 0.28));
    const a = deg(az);
    out.push(box("dark", FOOT * Math.sin(a) - 0.5, FOOT * Math.sin(a) + 0.5, FOOT * Math.cos(a) - 0.5, FOOT * Math.cos(a) + 0.5, 0, 0.2));
  }
  return out;
}

const LANDED_NAME = "First stage, Falcon 9 Block 5, landed with its legs out";
const NONE = blank("No source read here gives it.");
const standing = (y: number): StackPart => ({ slot: "landed", kind: "first-stage", name: LANDED_NAME, height: STAGE_H + LIFT, diameter: FOOT * 2, place: { x: 0, z: 0, y }, sourcedDiameter: NONE, painted: { file: "falcon-9-block-5-landed.glb", credit: "stanley-falcon-9" }, pieces: landed });
const BARGE_FROM = "This package's code. Its hull is the size its owner gives; the deck, walls and equipment are this ship's own, measured from photographs against that hull. No name, mark or logo is drawn.";
const SHIP_FROM = `${BARGE_FROM} The stage on it is Stanley Creative's Falcon 9 in the painted look, changed by this package: legs down, and the soot of a flight.`;

const JACKLYN_BUILD: StackBuild = {
  rocket: "droneship",
  variant: "jacklyn",
  drawnFrom: "This package's code. The hull is the size its source gives; the houses, masts and equipment are measured from one photograph from the air against that hull. Its stern is not in that photograph, so it is plain. The legs of the New Glenn first stage on it are judged from pictures of its landings. No name, mark or logo is drawn.",
  parts: [
    { slot: "deck", kind: "deck", name: "Deck and hull", height: JACKLYN.depth, diameter: JACKLYN.length, sourcedDiameter: NONE, pieces: jacklyn },
    { slot: "landed", kind: "first-stage", name: "First stage, New Glenn, landed with its legs out", height: NEW_GLENN_FIRST + NEW_GLENN_LIFT, diameter: NEW_GLENN_FOOT * 2, place: { x: 0, z: 0, y: JACKLYN.depth }, sourcedDiameter: NONE, painted: { file: "new-glenn-landed.glb", credit: null }, pieces: newGlennLanded },
  ],
};

const NEUTRON_BUILD: StackBuild = {
  rocket: "droneship",
  variant: "roi",
  drawnFrom: "This package's code. The hull is as long as its maker says, and as wide and as deep as the barge it is made from; the houses, masts and paint are measured from the maker's one picture against that hull. The legs of the Neutron on it are judged from the maker's pictures. No name, mark or logo is drawn.",
  parts: [
    { slot: "deck", kind: "deck", name: "Deck and hull", height: NEUTRON_BARGE.depth, diameter: NEUTRON_BARGE.length, sourcedDiameter: NONE, pieces: neutronBarge },
    { slot: "landed", kind: "first-stage", name: "First stage and fairing, Neutron, landed with its legs out", height: NEUTRON_LANDED.height, diameter: NEUTRON_LANDED.foot * 2, place: { x: 0, z: 0, y: NEUTRON_BARGE.depth }, sourcedDiameter: NONE, painted: { file: "neutron-landed.glb", credit: null }, pieces: neutronLanded },
  ],
};

export const DRONESHIP_BUILDS: readonly StackBuild[] = [...(["ocisly", "jrti", "asog"] as const).map((variant): StackBuild => ({
  rocket: "droneship",
  variant,
  drawnFrom: SHIP_FROM,
  parts: [{ slot: "deck", kind: "deck", name: "Deck and hull", height: SHIP_DECK, diameter: HULL.length, sourcedDiameter: NONE, pieces: DRONESHIPS[variant] }, standing(SHIP_DECK)],
})), {
  rocket: "droneship",
  variant: "jrti-2015",
  drawnFrom: BARGE_FROM,
  parts: [{ slot: "deck", kind: "deck", name: "Deck and hull", height: FIRST_DECK, diameter: HULL.length, sourcedDiameter: NONE, pieces: DRONESHIPS["jrti-2015"] }],
}, JACKLYN_BUILD, NEUTRON_BUILD];

const PAD_FROM = "This package's code. The pad is as wide as its source says; its paint, the ground round it and the road are drawn as far as photographs or the site's plan show them, and the stage's legs are judged from photographs. No mark is drawn. The stage is Stanley Creative's Falcon 9 in the painted look, changed by this package: legs down, and the soot of a flight.";

export const LANDING_ZONE_BUILDS: readonly StackBuild[] = (["lz-1", "lz-2", "lz-4", "lz-40"] as const).map((variant) => ({
  rocket: "landing-zone",
  variant,
  drawnFrom: PAD_FROM,
  parts: [{ slot: "pad", kind: "deck", name: "Landing pad", height: ZONES[variant].top, diameter: ZONES[variant].diameter, pieces: ZONES[variant].pieces }, standing(ZONES[variant].top)],
}));

const HELPER_FROM = "This package's code. The hull is as long and as wide as its source says; its shape, its houses and its gear are measured from photographs against that. No name, mark or logo is drawn.";
const shipPart = (height: number, length: number, pieces: () => Piece[]): StackPart => ({ slot: "deck", kind: "deck", name: "Deck and hull", height, diameter: length, sourcedDiameter: NONE, pieces });
const DRAGON = DRAGON_DRAWS["dragon-2"];

export const RECOVERY_SHIP_BUILDS: readonly StackBuild[] = [
  ...([["bob", 1], ["doug", -1]] as const).map(([variant, crane]): StackBuild => ({ rocket: "recovery-ship", variant, drawnFrom: HELPER_FROM, parts: [shipPart(TWINS.top, TWINS.length, () => twin(crane))] })),
  ...(["shannon", "megan"] as const).map((variant): StackBuild => ({
    rocket: "recovery-ship",
    variant,
    drawnFrom: `${HELPER_FROM} The capsule on it is KUBAHA's Crew Dragon in the painted look.`,
    parts: [shipPart(CAPSULE_TOP, CAPSULE_SHIPS[variant].length, () => capsuleShip(CAPSULE_SHIPS[variant])), { slot: "capsule", kind: "capsule", name: "Capsule, Crew Dragon", height: DRAGON.capsule, diameter: DRAGON.baseRadius * 2, place: { x: NEST.x - CAPSULE_SHIPS[variant].length / 2, z: 0, y: NEST.y }, sourcedDiameter: NONE, painted: { file: "dragon-dragon-2-capsule.glb", credit: "kubaha-dragon-2" }, pieces: () => capsule(DRAGON) }],
  })),
  ...(["ms-tree", "ms-chief"] as const).map((variant): StackBuild => ({ rocket: "recovery-ship", variant, drawnFrom: HELPER_FROM, parts: [shipPart(NET_SHIPS.top, NET_SHIPS.length, () => netShip(variant))] })),
  { rocket: "recovery-ship", variant: "youll-thank-me-later", drawnFrom: HELPER_FROM, parts: [shipPart(COVERED_BARGE.top, COVERED_BARGE.length, coveredBarge)] },
  ...([["liberty-star", "laid"], ["freedom-star", "raised"]] as const).map(([variant, crane]): StackBuild => ({ rocket: "recovery-ship", variant, drawnFrom: `${HELPER_FROM} What stands where is from NASA's deck plans.`, parts: [shipPart(BOOSTER_SHIPS.top, BOOSTER_SHIPS.length, () => boosterShip(crane))] })),
  { rocket: "recovery-ship", variant: "harvey-stone", drawnFrom: `${HELPER_FROM} What stands where is from its designer's drawing.`, parts: [shipPart(HARVEY_STONE.top, HARVEY_STONE.length, harveyStone)] },
];

export const CHINA_RECOVERY_SHIP_BUILDS: readonly StackBuild[] = [
  { rocket: "china-recovery-ship", variant: "linghangzhe", drawnFrom: HELPER_FROM, parts: [shipPart(LINGHANGZHE.top, LINGHANGZHE.length, linghangzhe)] },
  { rocket: "china-recovery-ship", variant: "xingji-guihang", drawnFrom: HELPER_FROM, parts: [shipPart(XINGJI.top, XINGJI.length, xingjiGuihang)] },
  { rocket: "china-recovery-ship", variant: "tianju", drawnFrom: `${HELPER_FROM} Its stern was not finished in the one photograph of it, and is drawn plain.`, parts: [shipPart(TIANJU.top, TIANJU.length, tianju)] },
];

const CRUISE_FROM = "This package's code. The hull is as long, as wide and as deep in the water as its source says, and as wide over its bridge as its class's source says; the height of its decks and the shape of everything on them are judged by eye from a photograph and the published deck descriptions. No name, mark or logo is drawn.";

export const CRUISE_SHIP_BUILDS: readonly StackBuild[] = (Object.keys(CRUISE_SHIPS) as CruiseShipId[]).map((variant) => ({ rocket: "cruise-ship", variant, drawnFrom: CRUISE_FROM, parts: [shipPart(CRUISE_TOP, CRUISE_SHIPS[variant].length, () => cruiseShip(variant))] }));
