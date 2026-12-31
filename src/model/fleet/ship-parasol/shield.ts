import type { Piece, Vec3 } from "../../pieces.ts";
import { annulus, disc, hoop, ringOf, rod, stamp } from "../detail.ts";
import { beaconLamp, workLamp } from "../lights.ts";

export const SHIELD_RADIUS = 82;
const rim = [12, 26, 40, 54, 68, 80];
const crown = [49, 47, 44, 40, 35, 29];

export function shield(): Piece[] {
  const out: Piece[] = [
    disc("hull-grey-dark", [0, 0], 10, 0, 4, 32, { body: true, only: "drawing" }),
    annulus("hull-grey", 5, 10, 0, 4, 32, { only: "mesh" }),
    annulus("hull-orange", 8, 10.2, 3, 4, 32, { only: "mesh" }),
    disc("hull-white-worn", [0, 0], 12, 46, 4, 48, { body: true, outline: true, only: "drawing" }),
    disc("hull-grey-dark", [0, 0], 12, 46, 3, 48),
    disc("tile", [0, 0], 11.8, 49, 1, 48),
    hoop("hull-orange", 11.8, 49, 0.4, 48),
  ];
  for (const [i, r] of rim.entries()) {
    if (!i) continue;
    const inner = rim[i - 1];
    const a = crown[i - 1];
    const b = crown[i];
    out.push({
      kind: "lathe", material: "hull-grey-dark", segs: 72, body: true, outline: true,
      profile: [[inner, a - 9], [r, b - 9], [r, b - 6], [inner, a - 6]],
    });
    out.push({
      kind: "lathe", material: "blanket", segs: 72, only: "mesh",
      profile: [[inner, a - 5], [r, b - 5], [r, b - 4], [inner, a - 4]],
    });
    const count = 12 + i * 6;
    const step = (2 * Math.PI) / count;
    for (let j = 0; j < count; j++) {
      const start = step * (j + (i % 2) / 2);
      const worn = (j * 3 + i) % 11 === 0;
      out.push({
        kind: "lathe", material: worn ? "hull-white-worn" : j % 3 ? "hull-white" : "radiator",
        segs: 3, only: "mesh", arc: () => [start + 0.001, start + step - 0.001],
        profile: [[inner + 0.12, a - 2], [r - 0.12, b - 2], [r - 0.12, b], [inner + 0.12, a], [inner + 0.12, a - 2]],
      });
      if (worn || (j + 2 * i) % 13 === 0) {
        const angle = start + step * 0.45;
        const hit = (inner + r) / 2;
        const at: Vec3 = [hit * Math.sin(angle), (a + b) / 2, hit * Math.cos(angle)];
        const end: Vec3 = [at[0] + 2 * Math.sin(angle), at[1] + (b - a) * 2 / (r - inner), at[2] + 2 * Math.cos(angle)];
        out.push(rod("hull-grey-dark", at, end, 0.15, 5, { only: "mesh" }), rod("tile", at, [at[0], at[1] + 0.3, at[2]], 0.65, 9, { only: "mesh" }));
      }
    }
    out.push(hoop("hull-grey", r, b - 9, 0.54, 72, 6));
    const mount = r - 1;
    const top = b + (a - b) / (r - inner);
    out.push(...stamp([rod("hull-grey", [0, top - 6, mount], [0, top - 2, mount], 0.45, 8)], ringOf(18, 0, 0)));
    out.push({
      kind: "lathe", material: "hull-white", only: "drawing", segs: 72, outline: true,
      profile: [[inner, a - 2], [r, b - 2], [r, b], [inner, a]],
    });
  }
  out.push(
    annulus("hull-grey-dark", 79, SHIELD_RADIUS - 0.25, 19, 30, 72, { body: true, outline: true }),
    annulus("hull-orange", 81.8, 82, 26, 29, 72, { only: "mesh" }),
    hoop("hull-grey", 81, 19, 0.85, 72),
    ...stamp([
      rod("hull-grey", [0, 3, 9], [0, 20, 80], 1, 10, { only: "mesh" }),
      rod("hull-grey", [0, 3, 9], [0, 31, 54], 0.8, 10, { only: "mesh" }),
      rod("hull-grey-dark", [0, 3, 9], [0, 38, 26], 0.72, 10, { only: "mesh" }),
      rod("hull-grey", [0, 3, 9], [0, 46, 10], 0.55, 8),
      rod("hull-grey", [0, 31, 54], [0, 13, 51], 0.64, 8, { only: "mesh" }),
      rod("hull-orange", [0, 18, 75], [0, 20, 81], 1.35, 10, { only: "mesh" }),
      rod("hull-grey-dark", [0, 20, 80], [0, 28, 80], 0.7, 8, { only: "mesh" }),
      ...workLamp([0, 19, 80], 0.4),
    ], ringOf(18, 0, 0)),
    ...stamp(beaconLamp([0, 24, 82], 0.4), ringOf(3, 0, 0)),
  );
  return out;
}
