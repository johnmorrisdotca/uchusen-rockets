// What each flight's craft are drawn with: this package's shapes, the painted models' files, and the few sizes the view needs. Pure but for the loading.
import { DECKS, type ShipId } from "../data/decks.ts";
import { type Bell, bellsOf } from "../engines.ts";
import type { Piece } from "../model/pieces.ts";
import type { OnHull } from "./hull.ts";

export interface CraftDraw {
  pieces: readonly Piece[];
  /** The painted model's file, where there is one. */
  file: string | null;
  height: number;
  /** How far its nozzle hangs down under its height 0. */
  hangs?: number;
  radius: number;
  bells: readonly Bell[];
  /** A Starship ship: its dark faces are heat tiles. */
  tiled: boolean;
  /** Fins and legs that lie along the hull until they are needed. */
  folding: boolean;
  /** The hull's outline as [radius, height], for the glow of an entry. */
  hull: readonly (readonly [number, number])[];
  /** Two shells that drop away at one of its events, and how high the craft is without them. */
  sheds?: { event: string; pieces: readonly [readonly Piece[], readonly Piece[]]; height: number };
  /** The cameras on its hull, the most telling first. */
  cameras: readonly OnHull[];
}

/** The ship that a stage comes down on. Its own height 0 is its keel, and the middle of its rings is where the path ends. */
export interface LandingShip {
  pieces: readonly Piece[];
  /** Metres: how high its deck is over the sea, and how deep it lies in the water. */
  deck: number;
  draft: number;
}

export interface Rocket {
  booster: CraftDraw;
  /** The ship, or the upper stage with what it carries. */
  ship: CraftDraw;
  /** The shapes of further craft, by their ids. One that is not here is drawn as the booster. */
  others?: Readonly<Record<string, CraftDraw>>;
  /** How far the ship's height 0 is over the booster's while they are one. */
  mate: number;
  /** What it stands on before it leaves: Starbase's tower and mount, or a plain stand. */
  pad: "tower" | "stand";
  /** How many times as wide as a Falcon 9's the stand has to be. */
  wide?: number;
  /** What a stage lands on at sea. */
  lands?: LandingShip;
  /** The pads on land that its craft come down on, by their ids, and how high each stands over the ground. */
  zones?: Readonly<Record<string, { pieces: readonly Piece[]; top: number }>>;
  flame: "methane" | "kerosene";
}

/** The shape a craft of the flight is drawn with. */
export const drawOf = (rocket: Rocket, craft: string): CraftDraw => rocket.others?.[craft] ?? (craft === "ship" ? rocket.ship : rocket.booster);

/** A Falcon Heavy's side booster with its nose cone, metres, as this package draws it. */
const SIDE_HEIGHT = 45.6;

const FILES: Readonly<Record<string, readonly [booster: string, ship: string]>> = {
  v1: ["starship-v1-booster", "starship-v1-flight1-ship"],
  "v1-flight1": ["starship-v1-flight1-booster", "starship-v1-flight1-ship"],
  v2: ["starship-v1-booster", "starship-v2-ship"],
  v3: ["starship-v3-booster", "starship-v3-ship"],
};

/** The cameras on some of a rocket's parts, each part with how far its foot is over the craft's height 0. */
async function camerasOf(rocket: string, variant: string, feet: Readonly<Record<string, number>>): Promise<readonly OnHull[]> {
  const { aboard, hullCameras } = await import("../data/hullCameras.ts");
  return hullCameras(rocket, variant).flatMap((camera) => (camera.slot in feet ? { camera, ...aboard(camera, feet[camera.slot]) } : []));
}

/** The shapes of the rocket a flight flew, loaded when it is asked for, and of the ship that its stage lands on. */
export async function loadRocket(rocket: string, variant: string, boat: ShipId = "ocisly"): Promise<Rocket> {
  if (rocket === "falcon-9") return falcon(variant, boat);
  if (rocket === "falcon-heavy") return heavy(boat);
  if (rocket === "new-glenn") return glenn(variant, boat);
  if (rocket !== "starship") throw new Error(`No flight view for ${rocket}`);
  const { STARSHIP_DRAWS, boosterPieces, shipPieces } = await import("../model/starship.ts");
  const draw = STARSHIP_DRAWS[variant];
  const files = FILES[variant];
  if (!draw || !files) throw new Error(`No Starship ${variant}`);
  const [booster, ship] = [boosterPieces(draw), shipPieces(draw)];
  const r = draw.radius;
  const nose = draw.shipHeight - draw.noseStart;
  return {
    flame: "methane",
    mate: draw.boosterHeight,
    pad: "tower",
    booster: { pieces: booster, file: `${files[0]}.glb`, height: draw.boosterHeight, radius: r, bells: bellsOf(booster), tiled: false, folding: false, hull: [[r, 0], [r, draw.boosterHeight]], cameras: await camerasOf(rocket, variant, { booster: 0 }) },
    ship: {
      pieces: ship,
      file: `${files[1]}.glb`,
      height: draw.shipHeight,
      radius: r,
      bells: bellsOf(ship),
      tiled: true,
      folding: false,
      hull: [...Array.from({ length: 9 }, (_, i) => [r, 0.3 + ((draw.noseStart - 0.3) * i) / 8] as const), ...Array.from({ length: 9 }, (_, i) => [r * Math.sqrt(1 - ((i + 1) / 9.2) ** 2.1), draw.noseStart + (nose * (i + 1)) / 9] as const)],
      cameras: await camerasOf(rocket, variant, { ship: 0 }),
    },
  };
}

async function loadShip(id: ShipId): Promise<LandingShip> {
  const { deck } = DECKS[id];
  const drawn = (pieces: readonly Piece[], high: number): LandingShip => ({ pieces, deck, draft: high - deck });
  if (id === "jacklyn") {
    const { JACKLYN, jacklyn } = await import("../model/jacklyn.ts");
    return drawn(jacklyn(), JACKLYN.depth);
  }
  if (id === "roi") {
    const { NEUTRON_BARGE, neutronBarge } = await import("../model/neutronbarge.ts");
    return drawn(neutronBarge(), NEUTRON_BARGE.depth);
  }
  const { DRONESHIPS, FIRST_DECK, SHIP_DECK } = await import("../model/droneship.ts");
  return drawn(DRONESHIPS[id](), id === "jrti-2015" ? FIRST_DECK : SHIP_DECK);
}

/** New Glenn's first stage alone: no flight of the whole rocket has a path here. */
async function glenn(variant: string, boat: ShipId): Promise<Rocket> {
  const [{ NEW_GLENN_FIRST: height, newGlennFlying }, lands] = await Promise.all([import("../model/newglenn.ts"), loadShip(boat)]);
  const pieces = newGlennFlying();
  const r = 3.5;
  const booster: CraftDraw = { pieces, file: null, height, radius: r, bells: bellsOf(pieces), tiled: false, folding: true, hull: [[r, 0], [r, height]], cameras: await camerasOf("new-glenn", variant, { "first-stage": 0 }) };
  return { flame: "methane", mate: height, pad: "stand", lands, booster, ship: booster };
}

async function falcon(variant: string, boat: ShipId): Promise<Rocket> {
  const [{ FALCON_DRAWS, falconFairing, falconFirstStage, falconSecondStage }, { shifted }, lands] = await Promise.all([import("../model/falcon.ts"), import("../model/fleet/solids.ts"), loadShip(boat)]);
  const draw = FALCON_DRAWS[variant];
  if (!draw) throw new Error(`No Falcon 9 ${variant}`);
  const { first, second, fairing } = draw;
  const booster = falconFirstStage(variant);
  // the upper stage's nozzle stands down inside the first stage's top: its height 0 is where its tank begins
  const body = second.height - second.joint;
  const [shell, ...floor] = shifted(falconFairing(variant), 0, body, 0).filter((one) => one.kind === "lathe");
  const upper = [...shifted(falconSecondStage(variant), 0, -second.joint, 0), ...floor];
  const half = (from: number): Piece[] => [{ ...shell!, arc: () => [from, from + Math.PI] }];
  const r = first.radius;
  return {
    flame: "kerosene",
    mate: first.height,
    pad: "stand",
    lands,
    booster: { pieces: booster, file: `falcon-9-${variant}-first-stage.glb`, height: first.height, radius: r, bells: bellsOf(booster), tiled: false, folding: true, hull: [[r, 0], [r, first.height]], cameras: await camerasOf("falcon-9", variant, { "first-stage": 0 }) },
    ship: { pieces: upper, file: null, height: body + fairing.height, hangs: second.joint, radius: r, bells: bellsOf(upper), tiled: false, folding: false, sheds: { event: "fairing", pieces: [half(-Math.PI / 2), half(Math.PI / 2)], height: body }, hull: [[r, 0], [r, body]], cameras: await camerasOf("falcon-9", variant, { "second-stage": -second.joint, fairing: body }) },
  };
}

/** The core and the upper stage are drawn as Falcon 9's, which they are close to: the painted Falcon Heavy has both in one shape that cannot come apart. */
async function heavy(boat: ShipId): Promise<Rocket> {
  const [nine, { sideBooster }, { ZONES }, cameras] = await Promise.all([falcon("block-5", boat), import("../model/falcon.ts"), import("../model/landingzone.ts"), camerasOf("falcon-heavy", "falcon-heavy", { centre: 0, "side-left": 0, "side-right": 0 })]);
  const of = (slot: string) => cameras.filter(({ camera }) => camera.slot === slot);
  const { radius: r } = nine.booster;
  const side = (slot: string, way: 1 | -1): CraftDraw => {
    const pieces = sideBooster(SIDE_HEIGHT, r, way);
    return { pieces, file: "falcon-heavy-falcon-heavy-side.glb", height: SIDE_HEIGHT, radius: r, bells: bellsOf(pieces), tiled: false, folding: true, hull: [[r, 0], [r, SIDE_HEIGHT]], cameras: of(slot) };
  };
  const zone = (id: "lz-1" | "lz-2") => ({ pieces: ZONES[id].pieces(), top: ZONES[id].top });
  return {
    ...nine,
    booster: { ...nine.booster, cameras: of("centre").filter(({ camera }) => !camera.id.startsWith("upper-stage")) },
    others: { "side-left": side("side-left", -1), "side-right": side("side-right", 1) },
    zones: { "lz-1": zone("lz-1"), "lz-2": zone("lz-2") },
  };
}
