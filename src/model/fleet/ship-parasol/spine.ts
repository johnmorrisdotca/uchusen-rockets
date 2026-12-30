import type { Piece, Vec3 } from "../../pieces.ts";
import { annulus, cub, disc, hoop, place, ringOf, rod, stamp } from "../detail.ts";
import { lampHalo, sternLamp, workLamp } from "../lights.ts";
import { mnThruster } from "../ship-01/drive.ts";
import { BANK_ANGLES, FIN_LENGTH, ROOT } from "./fins.ts";

export const BAYS = 10;
const BAY = 60;
export const TANK_RADIUS = 8;
export const TANK_LENGTH = 26;

export function spine(): Piece[] {
  const out: Piece[] = [];
  const length = BAYS * BAY;
  for (const yaw of BANK_ANGLES) {
    const rail: Piece[] = [
      rod("hull-grey", [0, 0, 18], [0, length, 18], 1.15, 10, { only: "mesh" }),
      rod("copper", [-2, 0, 16], [-2, length, 16], 0.65, 8, { only: "mesh" }),
      rod("hull-blue", [2, 0, 16], [2, length, 16], 0.65, 8, { only: "mesh" }),
      cub("hull-grey-dark", [-1, 1], [110, 110 + FIN_LENGTH], [ROOT - 2, ROOT], { only: "mesh" }),
    ];
    const paths: Vec3[][] = [[[0, 0, 18], [0, length, 18]]];
    for (let i = 0; i < BAYS; i++) {
      const y = i * BAY;
      const a: Vec3 = [0, y, 18];
      const b: Vec3 = [15.59, y, -9];
      const c: Vec3 = [0, y + BAY, 18];
      const d: Vec3 = [15.59, y + BAY, -9];
      paths.push([a, b, c, d, a]);
      rail.push(
        rod("hull-grey-dark", a, d, 0.68, 8, { only: "mesh" }),
        rod("hull-grey", b, c, 0.68, 8, { only: "mesh" }),
        rod("hull-grey", a, b, 0.92, 8, { only: "mesh" }),
        rod("hull-orange", a, [0, y + 3, 18], 1.48, 10, { only: "mesh" }),
        rod("hull-grey", [0, y + 30, 2], [0, y + 30, 18], 0.65, 8, { only: "mesh" }),
        rod("hull-grey-dark", [-2, y + 30, 16], [2, y + 30, 16], 0.48, 8),
      );
      for (const x of [-2, 2]) {
        rail.push(rod("hull-grey-dark", [x, y + 28, 16], [x, y + 32, 16], 0.85, 8, { only: "mesh" }));
      }
    }
    for (let y = 110; y <= 470; y += 30) {
      rail.push(
        rod("hull-grey", [0, y, 18], [0, y, 22], 0.8, 10, { only: "mesh" }),
        rod("hull-grey-dark", [0, y + 10, 18], [0, y, 21], 0.55, 8, { only: "mesh" }),
        cub("hull-yellow", [-1.1, 1.1], [y, y + 2], [20, 22], { only: "mesh" }),
      );
    }
    rail.push({ kind: "lines", only: "drawing", weight: "weld", paths });
    out.push(...place(rail, { yaw, at: [0, 0, 0] }));
  }
  for (const y of [0, length - 2]) out.push(annulus("hull-grey", 5, 19, y, y + 2, 32, { body: true, outline: true }));
  for (const side of [-1, 1]) {
    for (const y of [35, 540]) {
      for (const dy of [4, 14]) {
        out.push(rod("hull-grey", [side * 15.59, y + dy, -9], [side * 13, y + dy, 0], 0.95),
          rod("hull-orange", [side * 13, y + dy, -1], [side * 13, y + dy, 1], 1.25));
      }
    }
  }
  return out;
}

function tank(): Piece[] {
  const r = TANK_RADIUS;
  const h = TANK_LENGTH;
  const out: Piece[] = [
    { kind: "lathe", material: "hull-white", body: true, outline: true, segs: 20, profile: [[0.01, 0], [4, 0.8], [6.8, 2], [r, 4], [r, h - 4], [6.8, h - 2], [4, h - 0.8], [0.01, h]], welds: [4, h - 4] },
    annulus("gold-foil", 7.9, 8.1, 5, 7, 16, { only: "mesh" }),
    annulus("blanket-worn", 7.9, 8.1, 18, 20, 16, { only: "mesh" }),
    ...stamp([rod("hull-grey", [0, 4, r], [0, h - 4, r], 0.12, 5, { only: "mesh" })], ringOf(6, 0, 0)),
    ...stamp([rod("hull-grey", [0, 13, 7.8], [0, 13, 18], 0.65, 8, { only: "mesh" })], ringOf(3, 0, 0)),
    disc("hull-grey-dark", [0, 0], 2, -1.5, 1.5, 12),
    disc("hull-grey", [0, 0], 2, h, 2.5, 12),
  ];
  for (const y of [4, 13, 22]) out.push(annulus("hull-grey", 7.9, 8.28, y - 0.35, y + 0.35, 16, { only: "mesh" }));
  return out;
}

export function tanks(): Piece[] {
  return stamp(tank(), Array.from({ length: 2 * BAYS }, (_, i) => ({ at: [0, 2 + 30 * i, 0] as Vec3 })));
}

export function drive(): Piece[] {
  const out: Piece[] = [
    ...place(mnThruster(4), { at: [0, 18.68, 0] }),
    { kind: "lathe", material: "coil", only: "drawing", body: true, outline: true, segs: 36,
      profile: [[15.08, 0], [14.4, 1], [5, 18], [5, 30]], welds: [1, 4, 7, 10, 13, 16, 21, 25] },
    { kind: "lathe", material: "hull-grey-dark", outline: true, body: true, segs: 40, profile: [[5, 30], [12, 36], [12, 65], [16, 72], [16, 77], [10, 80], [10, 90]], welds: [36, 65, 77] },
    disc("hull-grey", [0, 0], 16, 72, 5, 40),
    annulus("hull-orange", 15.8, 16.2, 73, 74, 40, { only: "mesh" }),
    annulus("hull-white", 9.9, 10.4, 81, 89, 40, { only: "mesh" }),
    ...sternLamp([0, 37, 12.5], 0.4),
  ];
  for (const y of [37, 41, 45, 49, 53, 57, 61, 65]) out.push(hoop("coil", 12, y, 1.15, 32, 8));
  out.push(...stamp([
    rod("hull-grey", [0, 20, 5], [0, 36, 12], 0.82, 10, { only: "mesh" }),
    rod("copper", [0, 36, 13], [0, 68, 13], 0.6, 10, { only: "mesh" }),
    rod("hull-grey", [0, 77, 14], [0, 90, 18], 1.1, 10, { only: "mesh" }),
    ...workLamp([0, 72, 16], 0.45),
  ], ringOf(6, 0, 0)));
  return out;
}

export function pod(side: number): Piece[] {
  const out: Piece[] = [
    { kind: "lathe", material: "hull-white", body: true, outline: true, segs: 24, profile: [[2, 0], [4, 3], [4, 15], [2, 18]], welds: [4, 14] },
    annulus("hull-orange", 3.9, 4.2, 6, 8, 24, { only: "mesh" }),
    ...lampHalo(side < 0 ? "port" : "starboard", [side * 4.4, 10, 0]),
    rod(side < 0 ? "nav-red" : "nav-green", [side * 4, 10, 0], [side * 4.4, 10, 0], 0.36, 10, { only: "mesh" }),
    ...place(mnThruster(0.8), { at: [0, 4, 0] }),
  ];
  for (const y of [4, 14]) {
    out.push(rod("hull-grey", [-side * 4, y, 0], [-side * 11, y, 0], 0.95, 10, { only: "mesh" }));
    for (const z of [-1.8, 1.8]) {
      out.push(rod("coil-lit", [side * 3, y, z], [side * 6, y, z], 0.9, 12, { only: "mesh" }),
        rod("hull-grey-dark", [side * 5, y, z], [side * 6.2, y, z], 1.1, 12, { only: "mesh" }));
    }
  }
  return out;
}
