import type { Piece, Vec3 } from "../../pieces.ts";
import { annulus, antenna, cub, disc, hoop, place, ringOf, rod, stamp } from "../detail.ts";
import { lampHalo, workLamp } from "../lights.ts";

function drum(bridge: boolean, cut: boolean): Piece[] {
  const opening = cut ? { arc: () => [Math.PI / 3, 5 * Math.PI / 3] as const } : {};
  const out: Piece[] = [
    { kind: "lathe", material: "hull-white", ...opening, segs: 48, body: true, outline: true, profile: [[8, 0], [12, 4], [12, 32], [8, 36]], welds: [4, 12, 20, 28, 32] },
    annulus("hull-grey-dark", 7.8, 9, 0, 1.5, 32, { only: "mesh" }),
    annulus("hull-grey-dark", 7.8, 9, 34.5, 36, 32, { only: "mesh" }),
    annulus(bridge ? "hull-blue" : "hull-orange", 11.9, 12.1, 5, 7, 48, { ...opening, only: "mesh" }),
    annulus("blanket-worn", 11.9, 12.1, 28, 31, 48, { ...opening, only: "mesh" }),
  ];
  for (const y of [4, 12, 20, 28, 32]) out.push(hoop("hull-grey", 12, y, 0.18, 48, 6, opening));
  for (const y of [10, 18, 26]) {
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      if (cut && (i < 3 || i > 9)) continue;
      const at = (r: number): Vec3 => [r * Math.sin(a), y, r * Math.cos(a)];
      const size = bridge ? 1.15 : 0.8;
      out.push(rod("hull-grey-dark", at(11.9), at(12.32), size * 1.25, 12),
        rod("hull-grey", at(12.32), at(12.45), size, 12),
        rod("glass", at(12.45), at(12.5), size * 0.8, 12),
        ...lampHalo("window", at(12.55)));
    }
  }
  out.push(...stamp([
    rod("hull-grey-dark", [0, 4, 12], [0, 32, 12], 0.22, 8, { only: "mesh" }),
    rod("copper", [0.6, 4, 12], [0.6, 32, 12], 0.16, 8, { only: "mesh" }),
    cub("hull-grey", [-0.5, 1], [20, 21], [11.8, 12.5], { only: "mesh" }),
    ...workLamp([0, 32, 12], 0.3),
  ], ringOf(6, 0, 0, 15).filter(({ yaw }) => !cut || (yaw! > 60 && yaw! < 300))));
  if (cut) {
    out.push(annulus("hull-grey-dark", 1.6, 2, 0, 36, 16, { only: "mesh" }));
    for (let y = 4; y <= 32; y += 4) {
      out.push(disc("hull-grey", [0, 0], 11.9, y, 0.25, 32),
        cub("hull-blue", [-5, -2], [y + 0.25, y + 1.1], [3, 7], { only: "mesh" }),
        cub("hull-white", [-4.8, -2.2], [y + 1.1, y + 1.4], [3.2, 6.8], { only: "mesh" }),
        cub("hull-grey-dark", [2, 5], [y + 0.25, y + 1.6], [3, 4.5], { only: "mesh" }),
        cub("glass", [2, 5], [y + 1.6, y + 2.6], [3.1, 3.4], { only: "mesh" }),
        ...workLamp([0, y + 3.6, 5], 0.3));
    }
  }
  return out;
}

export function crew(cut = false): Piece[] {
  const out: Piece[] = [];
  for (const y of [0, 40, 80]) {
    out.push(...place(drum(y === 80, cut), { at: [0, y, 0] }),
      annulus("hull-grey", 6, 8, y + 36, y + 40, 32, { body: true, outline: true }),
      ...stamp([cub("hull-yellow", [-0.6, 0.6], [y + 36, y + 40], [7.9, 8.55], { only: "mesh" })], ringOf(8, 0, 0)));
  }
  return out;
}

function instruments(): Piece[] {
  return [
    ...antenna("dish", [0, 0, 0], [0, 0, 1], 12),
    ...antenna("horn", [-3, -4, 0], [0, 0, 1], 4),
    ...antenna("phased", [4, -4, 0], [0, 0, 1], 4),
    rod("hull-grey", [0, -4, 0], [0, 0, 0], 0.5),
    cub("hull-blue", [-5, 6], [-5, -3], [-1, 0]),
  ].map((p): Piece => ({ ...p, only: "mesh" }));
}

export function survey(): Piece[] {
  const out: Piece[] = [
    { kind: "lathe", material: "hull-grey", segs: 40, body: true, outline: true, profile: [[8, 0], [11, 3], [11, 35], [10, 40]], welds: [3, 35] },
    annulus("hull-white", 10.9, 11.2, 4, 34, 40, { only: "mesh" }),
    annulus("gold-foil", 11.1, 11.3, 6, 10, 40, { only: "mesh" }),
    annulus("hull-blue", 11.1, 11.4, 33, 35, 40, { only: "mesh" }),
    ...stamp([
      rod("hull-grey", [0, 10, 10], [0, 21, 32], 0.9, 10, { only: "mesh" }),
      rod("hull-grey-dark", [0, 32, 10], [0, 21, 32], 0.75, 10, { only: "mesh" }),
      rod("copper", [1, 10, 10], [1, 21, 32], 0.25, 8, { only: "mesh" }),
      ...place(instruments(), { at: [0, 21, 32] }),
      ...workLamp([0, 20, 31], 0.4),
    ], ringOf(2, 0, 0)),
  ];
  for (const s of [-1, 1]) {
    out.push(rod("hull-grey", [s * 11, 6, 0], [s * 25, 6, 0], 1, 10, { only: "mesh" }),
      rod("hull-grey", [s * 11, 26, 0], [s * 25, 6, 0], 0.8, 10, { only: "mesh" }),
      disc("hull-grey-dark", [s * 25, 0], 5, 5, 2, 24),
      ...stamp([cub("hull-orange", [-0.7, 0.7], [0, 2], [3.8, 4.5], { only: "mesh" })], ringOf(6, 0, 7).map((pose) => ({ ...pose, at: [s * 25, 7, 0] }))));
  }
  return out;
}

export function probe(): Piece[] {
  const out: Piece[] = [
    { kind: "lathe", material: "hull-white", body: true, outline: true, segs: 24, profile: [[3, 0], [4, 3], [4, 14], [2, 17], [1, 20]], welds: [3, 14] },
    annulus("gold-foil", 3.9, 4.1, 4, 12, 24, { only: "mesh" }),
    annulus("hull-orange", 3.9, 4.2, 12, 14, 24, { only: "mesh" }),
    ...antenna("dish", [0, 18, 0], [0, 1, 0], 7),
    ...lampHalo("strobe", [0, 15, 3.6]),
  ];
  out.push(...stamp([
    rod("hull-grey", [0, 4, 4], [0, 4, 6], 0.25, 8, { only: "mesh" }),
    rod("hull-grey-dark", [0, 1, 6], [0, 8, 6], 0.8, 12, { only: "mesh" }),
    rod("coil-lit", [0, 0, 6], [0, 1, 6], 0.95, 12, { only: "mesh" }),
    rod("hull-blue", [0, 8, 6], [0, 15, 4], 0.24, 8, { only: "mesh" }),
    ...antenna("whip", [0, 8, 6], [0, 1, 0], 8),
  ], ringOf(3, 0, 0)));
  return out;
}
