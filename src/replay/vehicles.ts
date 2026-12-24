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
  ship: CraftDraw;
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
    booster: { pieces: booster, file: `${files[0]}.glb`, height: draw.boosterHeight, radius: r, bells: bellsOf(booster), tiled: false, folding: false, hull: [[r, 0], [r, draw.boosterHeight]], board: [[r + 1.3, draw.boosterHeight - 3, 2.2], [r + 0.4, 0, 0.8]] },
    ship: {
      pieces: ship,
      file: `${files[1]}.glb`,
      height: draw.shipHeight,
      radius: r,
      bells: bellsOf(ship),
      tiled: true,
      folding: false,
      hull: [[0.01, 0.2], [r, 0.25], ...Array.from({ length: 9 }, (_, i) => [r, 0.3 + ((draw.noseStart - 0.3) * i) / 8] as const), ...Array.from({ length: 9 }, (_, i) => [r * Math.sqrt(1 - ((i + 1) / 9.2) ** 2.1), draw.noseStart + (nose * (i + 1)) / 9] as const)],
      board: [[r + 1.1, draw.noseStart + 1.5, -1.6], [r + 0.8, 0, -0.4]],
    },
  };
}
