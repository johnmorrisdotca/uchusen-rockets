// What each flight's craft are drawn with: this package's shapes, the painted models' files, and the few sizes the view needs. Pure but for the loading.
import { type Bell, bellsOf } from "../engines.ts";
import type { Piece } from "../model/pieces.ts";

export interface CraftDraw {
  pieces: readonly Piece[];
  /** The painted model's file, where there is one. */
  file: string | null;
  height: number;
  radius: number;
  bells: readonly Bell[];
  /** A Starship ship: its dark faces are heat tiles. */
  tiled: boolean;
  /** Fins and legs that lie along the hull until they are needed. */
  folding: boolean;
  /** The hull's outline as [radius, height], for the glow of an entry. */
  hull: readonly (readonly [number, number])[];
  /** A place on the hull for a camera, and what it looks at, in the craft's own metres. */
  board: readonly [from: readonly [number, number, number], to: readonly [number, number, number]];
}

export interface Rocket {
  booster: CraftDraw;
  /** The ship, or the upper stage with what it carries. */
  ship: CraftDraw;
  /** How far the ship's height 0 is over the booster's while they are one. */
  mate: number;
  /** What it stands on before it leaves: Starbase's tower and mount, or a plain stand. */
  pad: "tower" | "stand";
  flame: "methane" | "kerosene";
}

const FILES: Readonly<Record<string, readonly [booster: string, ship: string]>> = {
  v1: ["starship-v1-booster", "starship-v1-flight1-ship"],
  "v1-flight1": ["starship-v1-flight1-booster", "starship-v1-flight1-ship"],
  v2: ["starship-v1-booster", "starship-v2-ship"],
  v3: ["starship-v3-booster", "starship-v3-ship"],
};

/** The shapes of the rocket a flight flew, loaded when it is asked for. */
export async function loadRocket(rocket: string, variant: string): Promise<Rocket> {
  if (rocket === "falcon-9") return falcon(variant);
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
    booster: { pieces: booster, file: `${files[0]}.glb`, height: draw.boosterHeight, radius: r, bells: bellsOf(booster), tiled: false, folding: false, hull: [[r, 0], [r, draw.boosterHeight]], board: [[-r - 1.3, draw.boosterHeight - 3, 2.2], [-r - 0.4, 0, 0.8]] },
    ship: {
      pieces: ship,
      file: `${files[1]}.glb`,
      height: draw.shipHeight,
      radius: r,
      bells: bellsOf(ship),
      tiled: true,
      folding: false,
      hull: [...Array.from({ length: 9 }, (_, i) => [r, 0.3 + ((draw.noseStart - 0.3) * i) / 8] as const), ...Array.from({ length: 9 }, (_, i) => [r * Math.sqrt(1 - ((i + 1) / 9.2) ** 2.1), draw.noseStart + (nose * (i + 1)) / 9] as const)],
      board: [[-r - 1.1, draw.noseStart + 1.5, -1.6], [-r - 0.8, 0, -0.4]],
    },
  };
}

async function falcon(variant: string): Promise<Rocket> {
  const [{ FALCON_DRAWS, falconFairing, falconFirstStage, falconSecondStage }, { shifted }] = await Promise.all([import("../model/falcon.ts"), import("../model/fleet/solids.ts")]);
  const draw = FALCON_DRAWS[variant];
  if (!draw) throw new Error(`No Falcon 9 ${variant}`);
  const { first, second, fairing } = draw;
  const booster = falconFirstStage(variant);
  // the upper stage's nozzle stands down inside the first stage's top: its height 0 is where its tank begins
  const body = second.height - second.joint;
  const ship = [...shifted(falconSecondStage(variant), 0, -second.joint, 0), ...shifted(falconFairing(variant), 0, body, 0)];
  const r = first.radius;
  return {
    flame: "kerosene",
    mate: first.height,
    pad: "stand",
    booster: { pieces: booster, file: `falcon-9-${variant}-first-stage.glb`, height: first.height, radius: r, bells: bellsOf(booster), tiled: false, folding: true, hull: [[r, 0], [r, first.height]], board: [[-r - 1.15, first.height - 1.6, 1.5], [-r - 0.35, 0, 0.35]] },
    ship: { pieces: ship, file: null, height: body + fairing.height, radius: r, bells: bellsOf(ship), tiled: false, folding: false, hull: [[r, 0], [r, body]], board: [[-r - 0.6, body - 1, 0.8], [-r, -second.joint, 0.2]] },
  };
}
