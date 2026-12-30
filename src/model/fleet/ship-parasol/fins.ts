import type { Piece, Vec3 } from "../../pieces.ts";
import { cub, place, rod } from "../detail.ts";
import { workLamp } from "../lights.ts";
import { moving } from "../motion.ts";

export const BANK_ANGLES = [0, 120, 240] as const;
export const ROOT = 22;
export const PITCH = 18;
export const LEAVES = 4;
export const FIN_LENGTH = 360;
const OFFSET = 0.8;
const hinge = (i: number): Vec3 => [i % 2 ? -OFFSET : OFFSET, 0, i * PITCH];
const group = (i: number) => `parasol-fold-${i}`;

function leaf(i: number): Piece[] {
  const [x, , z] = hinge(i);
  const out: Piece[] = [
    cub("hull-grey-dark", [-0.18, 0.18], [0, FIN_LENGTH], [z + 0.4, z + PITCH - 0.4], { only: "mesh" }),
    cub("panel-dark", [-0.3, 0.3], [0, FIN_LENGTH], [z, z + PITCH], { only: "drawing", plain: true }),
    rod("hull-grey", [x, 0, z], [x, FIN_LENGTH, z], 0.32, 10, { only: "mesh" }),
    rod("copper", [0, 0, z + 1.2], [0, FIN_LENGTH, z + 1.2], 0.42, 10, { only: "mesh" }),
    rod("hull-blue", [0, 0, z + 16.8], [0, FIN_LENGTH, z + 16.8], 0.42, 10, { only: "mesh" }),
  ];
  for (let k = 0; k < 12; k++) {
    const y = k * 30;
    const surface = (k + i) % 5 === 0 ? "blanket-worn" : "radiator";
    out.push(
      cub(surface, [-0.27, 0.27], [y + 0.7, y + 29.3], [z + 1.8, z + 16.2], { only: "mesh" }),
      cub("hull-grey", [-0.46, 0.46], [y, y + 0.7], [z + 0.25, z + 17.75], { only: "mesh" }),
      rod("hull-orange", [x, y, z], [x, y + 2.4, z], 0.53, 10, { only: "mesh" }),
      rod("hull-grey", [x, y + 1, z], [0, y + 1, z + 1.2], 0.28, 8),
      rod("hull-grey", [0, y + 4, z + 16.8], [-x, y + 4, z + PITCH], 0.28, 8),
      { kind: "lines", only: "drawing", weight: "weld", paths: [[[0, y, z], [0, y, z + PITCH]]] },
      rod("hull-grey-dark", [x, y + 2.4, z], [x, y + 3.1, z], 0.43, 10, { only: "mesh" }),
      cub("hull-yellow", [-0.52, 0.52], [y + 12, y + 14], [z + 17, z + 17.9], { only: "mesh" }),
    );
    for (const side of [-1, 1]) {
      for (const dz of [4, 8, 12, 14]) {
        out.push(rod("hull-blue", [side * 0.28, y + 0.7, z + dz], [side * 0.28, y + 29.3, z + dz], 0.09, 6));
      }
      out.push(rod("copper", [side * 0.32, y + 28.8, z + 1.2], [side * 0.32, y + 28.8, z + 16.8], 0.15, 6, { only: "mesh" }));
    }
    if (k % 3 === 0) out.push(...workLamp([0, y + 13, z + 17.95], 0.24));
  }
  return out;
}

export function bank(yaw: number, stowed: boolean): Piece[] {
  const out: Piece[] = [];
  for (let i = 0; i < LEAVES; i++) {
    const pivot = hinge(i);
    const parts = leaf(i);
    if (stowed) {
      // The alternating pin offsets keep both faces clear of the next leaf.
      const direction = i % 2 ? -1 : 1;
      const x = OFFSET + (i % 2 ? PITCH : 0);
      out.push(...place(parts, { yaw: direction * 90, at: [x - direction * pivot[2], 0, 2 * OFFSET * i + direction * pivot[0]] }));
    } else {
      out.push(...moving(parts, { name: group(i), pivot, axis: [0, 1, 0], ...(i ? { parent: group(i - 1) } : {}) }));
    }
  }
  return place(out, { at: [0, 0, 0], yaw });
}
