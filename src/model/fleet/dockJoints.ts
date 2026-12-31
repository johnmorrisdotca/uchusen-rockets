// The joints a visiting craft is held by. Every ship uses these: a short docking port, a cradle on a deep truss, a berthing arm, and a tail-to-tail transfer coupling. A long reach is the truss, never one rod.
// The port is the kit's collar plus the IDA's petals and capture ring. Pure: no three.js and no DOM.
import type { Move, Piece, Vec3 } from "../pieces.ts";
import { COLLARS, collar, type CollarClass } from "./collars.ts";
import { aimCraft } from "./dockedAim.ts";
import { annulus, beam, boltRing, box, disc, hoop, place, post, quad, ringOf, rod, stamp } from "./detail.ts";
import { lightPool } from "./lights.ts";

/** English, then Japanese. The Japanese was checked on 2026-11-06. */
export const JOINT_NAMES = {
  port: ["Docking port", "ドッキングポート"],
  cradle: ["Berthing cradle", "係留用の受け台"],
  arm: ["Berthing arm", "係留アーム"],
  coupling: ["Transfer coupling", "移送継手"],
  aids: ["Docking aids", "ドッキング支援装置"],
  lights: ["Approach lights", "接近灯"],
} as const;

/** How deep a reach is, in metres. A mount thinner than this is a rod. */
export const TRUSS_DEEP = 4;

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

const span = (length: number): number => Math.min(3, Math.max(1, length));

/** The lenses use the ship's work lights. The target and camera stay visible in the dark. */
export function dockingAids(radius: number, facing: 1 | -1): Piece[] {
  const out: Piece[] = [];
  const y = (d: number) => d * facing;
  const rim = radius + 0.12;
  const lens: Piece[] = [
    box("hull-grey", [0, y(-0.17) - 0.17, -0.17], 0.38, 0.42, 0.34),
    post("panel-dark", [0, 0], 0.15, y(-0.1), 0.16, y(0.06), 12),
    disc("lamp-blue", [0, 0], 0.13, y(0.065) - 0.015, 0.03, 12),
    ...lightPool({ o: [0, y(0.085), 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, facing, 0] }, 0.14),
    ...boltRing(0.15, y(0.06), 4, 0.032, facing === -1),
  ];
  out.push(...stamp(lens, ringOf(3, rim, 0, 60)));
  const head = rim + 0.66;
  out.push(
    rod("hull-grey", [0, y(-0.28), radius - 0.18], [0, y(-0.28), head], 0.08, 12),
    rod("copper", [0.09, y(-0.3), radius], [0.09, y(-0.3), head], 0.025, 12),
    rod("engine-metal", [-0.16, y(-0.28), rim], [0.16, y(-0.28), rim], 0.14, 12),
    box("hull-white", [0, y(-0.28) - 0.16, head], 0.46, 0.38, 0.32),
    rod("black", [0, y(-0.18), head], [0, y(0.08), head], 0.15, 16),
    rod("window", [0, y(0.08), head], [0, y(0.1), head], 0.11, 16),
    ...place(boltRing(0.16, y(-0.11), 6, 0.04, facing === -1), { at: [0, 0, head] }),
    rod("hull-grey", [0, y(-0.2), -radius + 0.18], [0, y(-0.2), -rim - 0.32], 0.09, 12),
    box("hull-white", [0, y(-0.08) - 0.06, -rim - 0.32], 0.8, 0.8, 0.12),
    box("black", [0, y(-0.01) - 0.01, -rim - 0.32], 0.64, 0.07, 0.02),
    box("black", [0, y(-0.01) - 0.01, -rim - 0.32], 0.07, 0.64, 0.02),
    ...place(boltRing(0.34, y(-0.02), 8, 0.045, facing === -1), { at: [0, 0, -rim - 0.32] }),
  );
  return out;
}

export function captureHead(cls: CollarClass, facing: 1 | -1): Piece[] {
  const R = COLLARS[cls].outer / 2;
  const s = R / 1.5;
  const y = (d: number) => facing * d * s;
  const out: Piece[] = [
    annulus("engine-metal", R * 0.57, R * 0.94, Math.min(y(-0.24), y(-0.08)), Math.max(y(-0.24), y(-0.08)), 32, { body: true }),
    hoop("hull-orange", R * 0.9, y(0.08), 0.09 * s, 36, 6),
    hoop("black", R * 0.61, y(-0.06), 0.045 * s, 32, 5),
    ...dockingAids(R, facing),
  ];
  const petal = [
    quad("hull-white", [-0.39 * s, y(0), R * 0.75], [0.39 * s, y(0), R * 0.75], [0.15 * s, y(0.62), R * 0.95], [-0.15 * s, y(0.62), R * 0.95], 0.065 * s),
    rod("hull-grey-dark", [-0.4 * s, y(0), R * 0.75], [0.4 * s, y(0), R * 0.75], 0.085 * s, 12),
    rod("hazard", [-0.15 * s, y(0.62), R * 0.95], [0.15 * s, y(0.62), R * 0.95], 0.04 * s, 12),
    rod("engine-metal", [0, y(-0.46), R * 0.8], [0, y(0.08), R * 0.9], 0.07 * s, 12),
  ];
  out.push(...stamp(petal, ringOf(3, 0, 0)));
  const hook = [
    box("panel-dark", [0, y(-0.08) - 0.09 * s, R * 0.78], 0.22 * s, 0.17 * s, 0.18 * s),
    rod("hull-grey", [-0.15 * s, y(0), R * 0.78], [0.15 * s, y(0), R * 0.78], 0.055 * s, 12),
    beam("hull-grey-dark", [0, y(0), R * 0.78], [0, y(0.18), R * 0.78], 0.12 * s, 0.08 * s),
    beam("hull-grey-dark", [0, y(0.18), R * 0.78], [0, y(0.18), R * 0.7], 0.12 * s, 0.08 * s),
  ];
  out.push(...stamp(hook, ringOf(12, 0, 0, 15)));
  return out;
}

/** The face is the mating plane. The flared guides straddle the visitor's nose. */
export function dockingPort(cls: CollarClass, length = 2, facing: 1 | -1 = 1): Piece[] {
  const L = span(length);
  const R = COLLARS[cls].outer / 2;
  const face = facing === 1 ? L : 0;
  const back = L - face;
  const out: Piece[] = [
    annulus("hull-white", (COLLARS[cls].bore / 2) * 1.03, R * 0.82, COLLARS[cls].thick * 1.5, L - COLLARS[cls].thick * 1.5, 24, { body: true }),
    ...collar(cls, face, facing),
    ...place(captureHead(cls, facing), { at: [0, face, 0] }),
    ...collar(cls, back, facing === 1 ? -1 : 1),
    post("kapton", [0, 0], R * 0.83, 0.18, R * 0.83, L - 0.18, 24),
  ];
  const belts = [0.2, L / 2, L - 0.2];
  for (const y of belts) out.push(hoop("hull-grey-dark", R * 0.84, y, 0.04, 24, 5));
  out.push({ kind: "lines", weight: "feature", paths: belts.map((y) => Array.from({ length: 49 }, (_, i): Vec3 => [(R * 0.84 + 0.04) * Math.sin((Math.PI * i) / 24), y, (R * 0.84 + 0.04) * Math.cos((Math.PI * i) / 24)])) });
  // the guides, latches and boxes keep their edges in the line look, as the painted look shows them; the round rods stay plain
  return out.map((piece) => (piece.kind === "plate" && piece.outline.length === 4 ? { ...piece, plain: false } : piece));
}

/** The same port turned so its face sits on `at` and looks along `dir`. */
export function aimedPort(cls: CollarClass, length: number, at: readonly [number, number, number], dir: readonly [number, number, number]): Piece[] {
  const L = span(length);
  return aimCraft(dockingPort(cls, L, 1), L, at, dir);
}

/** Four chords and a bay of braces. `depth` is the section, at least 3 m. A reach of any length is this, not a rod. */
export function deepTruss(a: Vec3, b: Vec3, depth = TRUSS_DEEP): Piece[] {
  const run = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  if (run < 0.5) return [];
  const deep = Math.max(3, depth);
  const w = unit(sub(b, a));
  const seed: Vec3 = Math.abs(w[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = unit(cross(seed, w));
  const v = cross(w, u);
  const h = deep / 2;
  const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]] as const;
  const corner = (p: Vec3, su: number, sv: number): Vec3 => add(p, add(mul(u, su * h), mul(v, sv * h)));
  const out: Piece[] = [];
  for (const [su, sv] of corners) out.push(beam("hull-grey-dark", corner(a, su, sv), corner(b, su, sv), 0.35, 0.35));
  const bays = Math.max(1, Math.round(run / deep));
  for (let i = 0; i <= bays; i++) {
    const p = add(a, mul(sub(b, a), i / bays));
    for (let k = 0; k < 4; k++) {
      const [su, sv] = corners[k];
      const [tu, tv] = corners[(k + 1) % 4];
      out.push(beam("hull-grey", corner(p, su, sv), corner(p, tu, tv), 0.22, 0.22));
    }
    if (i < bays) {
      const q = add(a, mul(sub(b, a), (i + 1) / bays));
      for (let k = 0; k < 4; k++) {
        const [su, sv] = corners[k];
        const [tu, tv] = corners[(k + 1) % 4];
        out.push(rod("hull-grey", corner(p, su, sv), corner(q, tu, tv), 0.11, 12));
      }
    }
  }
  return out;
}

/** The two rails follow the flank. The outer ends carry the hinge pins and the padded jaws. */
export function berthCradle(at: Vec3, outward: 1 | -1, radius = 4.5): Piece[] {
  const d = radius + 0.2;
  const arc = () => [Math.PI - 1.12, Math.PI + 1.12] as const;
  const out: Piece[] = [
    box("hull-grey-dark", [0, -0.9, -d - 0.25], 4.2, 1.3, 1.8),
    box("hull-orange", [0, -0.7, -d - 0.34], 3.5, 0.12, 1.4),
    hoop("engine-metal", d, -0.75, 0.18, 18, 6, { arc, body: true }),
    hoop("engine-metal", d, 0.75, 0.18, 18, 6, { arc, body: true }),
  ];
  for (const sign of [-1, 1]) {
    const x = sign * d * Math.sin(1.12);
    const z = -d * Math.cos(1.12);
    out.push(
      rod("hull-grey", [sign * 1.65, 0, -d], [x, 0, z], 0.16, 12),
      rod("engine-metal", [x, -1, z], [x, 1, z], 0.21, 12),
      disc("hazard", [x, z], 0.27, 0.95, 0.1, 12),
      disc("hull-grey-dark", [x, z], 0.27, -1.05, 0.1, 12),
      ...place(boltRing(0.19, 1.05, 4, 0.065), { at: [x, 0, z] }),
      beam("hull-orange", [x, 0, z], [sign * d, 0, -0.2], 0.38, 1.22),
      box("black", [sign * (radius + 0.06), -0.58, -0.2], 0.15, 0.6, 1.16),
    );
    for (const y of [-0.65, 0.65]) {
      out.push(rod("hull-grey-dark", [sign * 1.7, y, -d], [x, y, z], 0.095, 12));
      out.push(rod("hull-grey-dark", [sign * 1.4, y, -d - 0.4], [sign * 1.4, y, -d - 0.23], 0.12, 6));
    }
  }
  for (const angle of [-45, 0, 45]) {
    out.push(...place([
      box("panel-dark", [0, -0.76, -d], 0.84, 0.36, 1.52),
      box("black", [0, -0.66, -radius - 0.04], 0.72, 0.12, 1.32),
      ...[-0.32, 0.32].map((x) => rod("hull-grey", [x, -0.83, -d], [x, 0.83, -d], 0.055, 12)),
    ], { at: [0, 0, 0], yaw: angle }));
  }
  return place(out, { at: [at[0] + outward * d, at[1], at[2]], yaw: outward * 90 });
}

/** At rest the two links fold equally either side of the line to the grapple. */
export const ARM_LINK = 1.75;
export const ARM_REACH = 4.3;
const ARM: readonly Vec3[] = [
  [0, 0, 0], [0.25, 0, 0], [0.5, 0, 0], [0.5 + ARM_LINK, 0, ARM_LINK],
  [0.5 + 2 * ARM_LINK, 0, 0], [4.1, 0, 0], [4.2, 0, 0],
];
const AXES: readonly Vec3[] = [[1, 0, 0], [0, 0, 1], [0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 0]];

/** The wrist stays square to the grapple as the shoulder and elbow straighten. */
export function berthArm(): Piece[] {
  const out: Piece[] = [];
  for (const [i, a] of ARM.entries()) {
    const axis = AXES[i];
    const move: Move = { name: `berth-arm-${i + 1}`, pivot: a, axis, ...(i ? { parent: `berth-arm-${i}` } : {}) };
    const b: Vec3 = ARM[i + 1] ?? [ARM_REACH, 0, 0];
    const housing: Piece[] = [
      rod("engine-metal", sub(a, mul(axis, 0.29)), add(a, mul(axis, 0.29)), 0.34, 16),
      rod("hull-grey-dark", sub(a, mul(axis, 0.32)), add(a, mul(axis, 0.32)), 0.27, 12),
      rod("hull-yellow", add(a, mul(axis, 0.31)), add(a, mul(axis, 0.35)), 0.18, 12),
      rod("hull-white", a, b, 0.23, 16),
    ];
    const u = unit(cross(axis, axis[1] ? [1, 0, 0] : [0, 1, 0]));
    const v = cross(axis, u);
    for (const offset of [u, v, mul(u, -1), mul(v, -1)]) {
      const cap = add(a, mul(offset, 0.22));
      housing.push(rod("engine-metal", add(cap, mul(axis, 0.32)), add(cap, mul(axis, 0.36)), 0.035, 6));
    }
    if (i === 2 || i === 3) {
      const w = unit(sub(b, a));
      housing.push(rod("hull-white", add(a, mul(w, 0.3)), sub(b, mul(w, 0.3)), 0.27, 16));
      for (const t of [0.3, 0.5, 0.7]) {
        const c = add(a, mul(sub(b, a), t));
        housing.push(rod("hull-grey", sub(c, mul(w, 0.04)), add(c, mul(w, 0.04)), 0.285, 16));
      }
      housing.push(rod("copper", add(a, [0, 0.28, 0]), add(b, [0, 0.28, 0]), 0.05, 12));
    }
    out.push(...housing.map((p) => ({ ...p, move })));
  }
  const tip: Vec3 = [ARM_REACH, 0, 0];
  const wrist: Move = { name: "berth-arm-7", pivot: ARM[6], axis: AXES[6], parent: "berth-arm-6" };
  const socket: Piece[] = [
    rod("hull-grey", [4.12, 0, 0], tip, 0.57, 24),
    rod("black", [4.28, 0, 0], [4.31, 0, 0], 0.44, 24),
    rod("kapton", [4.28, 0, 0], [4.32, 0, 0], 0.27, 16),
    box("hull-white", [4.1, 0.48, 0], 0.32, 0.32, 0.32),
    rod("window", [4.25, 0.64, 0], [4.32, 0.64, 0], 0.11, 12),
  ];
  out.push(...socket.map((p) => ({ ...p, move: wrist })));
  for (let k = 0; k < 12; k++) {
    const a = k * Math.PI / 6;
    const at: Vec3 = [4.3, 0.5 * Math.cos(a), 0.5 * Math.sin(a)];
    out.push({ ...rod("engine-metal", at, add(at, [0.045, 0, 0]), 0.035, 6), move: wrist });
    if (k % 4) continue;
    const cam: Move = { name: "berth-cams", pivot: at, axis: [-1, 0, 0], parent: wrist.name };
    const jaw: Vec3 = [4.35, 0.22 * Math.cos(a + 0.4), 0.22 * Math.sin(a + 0.4)];
    out.push({ ...beam("hull-orange", at, jaw, 0.12, 0.09), move: cam });
  }
  return out;
}

/** The socket closes around the head of a pin on the visitor. The pin travels with the hull. */
export function carried(pieces: readonly Piece[], pin: Vec3, axis: Vec3, root?: Vec3): Piece[] {
  const end = (d: number): Vec3 => add(pin, mul(axis, d));
  const move: Move = { name: "berth-visitor", pivot: pin, axis };
  return [
    ...pieces,
    ...(root ? [rod("hull-grey", root, end(0.33), 0.22, 16), rod("engine-metal", add(root, mul(axis, 0.75)), end(0.33), 0.13, 12)] : []),
    rod("engine-metal", pin, end(0.38), 0.14, 16),
    rod("hull-yellow", end(0.06), end(0.12), 0.24, 16),
    rod("hull-grey-dark", end(0.25), end(0.38), 0.42, 16),
  ].map((piece) => ({ ...piece, move }));
}

/** Twin insulated feeds, separate seals and a keyed pair of disconnects on the same frame. */
export function transferCoupling(reverseFeeds = false): Piece[] {
  const out: Piece[] = [
    box("hull-grey-dark", [0, 0.22, 0], 2.8, 2.4, 0.22),
    box("engine-metal", [0, 0.92, 0], 2.8, 2.4, 0.16),
  ];
  for (const x of [-1.2, 1.2]) for (const z of [-1, 1]) {
    out.push(rod("hull-grey", [x, 0, z], [x, 1.1, z], 0.13, 12), disc("hull-yellow", [x, z], 0.19, 1.08, 0.12, 6));
  }
  for (const x of [-0.62, 0.62]) {
    const band = (x < 0) !== reverseFeeds ? "hull-orange" : "hull-blue";
    const line: Vec3[] = [[x, 0, -1.2], [x, 0.1, -0.7], [x, 0.46, -0.32], [x, 0.64, 0], [x, 1.12, 0]];
    for (let i = 1; i < line.length; i++) out.push(rod("hull-white", line[i - 1], line[i], 0.19, 16));
    out.push(
      post("kapton", [x, 0], 0.24, 0.45, 0.24, 0.94, 16),
      disc(band, [x, 0], 0.46, 1.08, 0.08, 24),
      post("engine-metal", [x, 0], 0.28, 1.16, 0.28, 1.2, 24),
      disc("panel-dark", [x, 0], 0.18, 1.15, 0.03, 16),
      ...place([hoop("black", 0.25, 1.18, 0.028, 20, 5), ...boltRing(0.38, 1.16, 8, 0.08)], { at: [x, 0, 0] }),
    );
    for (const y of [0.52, 0.7, 0.88]) out.push(disc("hull-grey-dark", [x, 0], 0.26, y, 0.04, 16));
    for (const z of [-0.39, 0.39]) {
      out.push(rod("hull-grey", [x - 0.15, 0.88, z], [x + 0.15, 0.88, z], 0.07, 12));
      out.push(box("hazard", [x, 0.88, z], 0.15, 0.1, 0.31));
    }
  }
  return out;
}
