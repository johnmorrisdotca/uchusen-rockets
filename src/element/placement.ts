import type { Camera } from "../draw/svg.ts";
import { axesOf, directionOf, type Angle, type Vec3 } from "../framing.ts";
import { turnPoint } from "../layout.ts";
import { LOOK_NAMES, type LookName } from "../looks.ts";
import { dockMenu } from "../model/fleet/docked.ts";
import { dutyOf, lampFactor, type lightMode } from "../model/fleet/lights.ts";
import type { Piece } from "../model/pieces.ts";

export type Pose = {
  at: Vec3;
  turn: Vec3;
  spin: "off" | "long" | "upright";
  speed: number;
  phase: number;
  look?: LookName;
  lights?: ReturnType<typeof lightMode>;
  docked?: string;
};

export type Stage = {
  poses: Pose[];
  lights?: Pose["lights"];
  refresh?: (change: "place" | "finish" | "build") => void;
  move?: (index: number, dx: number, dy: number, seconds?: number) => void;
  stop?: (index: number) => void;
  coast?: (index: number) => void;
  project: ((dx: number, dy: number) => Vec3)[];
};

// Only the interactive pages register a stage. A drawing or an embed has no editor.
export const stages = new WeakMap<HTMLElement, Stage>();
export const arrangements = new WeakMap<object, Stage>();
export const POSE_LIMIT = 1e12;

export function movePose(pose: Pose, at: Vec3): void {
  for (const axis of [0, 1, 2]) {
    if (Number.isFinite(at[axis])) pose.at[axis] = Math.max(-POSE_LIMIT, Math.min(POSE_LIMIT, at[axis]));
  }
}

export const initialPose = (): Pose => ({ at: [0, 0, 0], turn: [0, 0, 0], spin: "off", speed: 1, phase: 0 });

export function readPose(raw: string, rocket: string): Pose {
  const pose = initialPose();
  const fields = raw.split("~");
  const numbers = fields.slice(0, 6).map(Number);
  if (numbers.length !== 6 || numbers.some((n) => !Number.isFinite(n) || Math.abs(n) > POSE_LIMIT)) return pose;
  pose.at = [numbers[0], numbers[1], numbers[2]];
  pose.turn = [numbers[3], numbers[4], numbers[5]];
  const [, , , , , , spin, speed, look, lights, docked] = fields;
  if (spin === "long" || spin === "upright") pose.spin = spin;
  if (speed === "0.5" || speed === "2") pose.speed = Number(speed);
  if (LOOK_NAMES.some((name) => name === look)) pose.look = look as LookName;
  if (lights === "off" || lights === "running" || lights === "all") pose.lights = lights;
  if (docked !== undefined) {
    const pairs = docked.split(",");
    pose.docked = dockMenu(rocket).flatMap((port) => {
      const craft = port.craft.find((one) => pairs.includes(`${one.id}@${port.id}`));
      return craft ? [`${craft.id}@${port.id}`] : [];
    }).join(",");
  }
  return pose;
}

export function writePoses(poses: Pose[]): string | null {
  const rows = poses.map(({ at, turn, spin, speed, look, lights, docked }) => {
    const values = [...at, ...turn].map((n) => Number(n.toFixed(6)));
    if (!values.some(Boolean) && spin === "off" && speed === 1 && !look && !lights && docked === undefined) return "";
    const fields = [...values, spin, speed, look ?? "", lights ?? ""];
    if (docked !== undefined) fields.push(docked);
    return fields.join("~");
  });
  while (rows.length && !rows.at(-1)) rows.pop();
  return rows.join(";") || null;
}

export function advanceSpin(poses: Pose[], seconds: number): boolean {
  let moving = false;
  for (const pose of poses) {
    if (pose.spin === "off") continue;
    pose.phase = (pose.phase + seconds * 12 * pose.speed) % 360;
    moving = true;
  }
  return moving;
}

export function litPieces(pieces: readonly Piece[], pose?: Pose, fallback?: Pose["lights"]): readonly Piece[] {
  const mode = pose?.lights ?? fallback;
  if (!mode || mode === "all") return pieces;
  return pieces.filter((piece) => !("material" in piece) || lampFactor(dutyOf(piece.material), mode, true, 0) > 0);
}

export function spinAxis(pose: Pose, rocket: string): Vec3 {
  return pose.spin === "long" && rocket === "iss" ? [pose.phase, 0, 0] : [0, pose.phase, 0];
}

// Turn around the centre of the whole craft, including its visitors.
export function placedCamera(cam: Camera, center: Vec3, pose: Pose, rocket: string): Camera {
  const spin = spinAxis(pose, rocket);
  const rotate = (p: Vec3, back = false): Vec3 => {
    const first = (pose.spin === "long") !== back ? spin : pose.turn;
    const second = first === spin ? pose.turn : spin;
    return turnPoint(second, turnPoint(first, p, back), back);
  };
  const out = (p: Vec3): Vec3 => {
    const q = rotate([p[0] - center[0], p[1] - center[1], p[2] - center[2]]);
    return [q[0] + center[0] + pose.at[0], q[1] + center[1] + pose.at[1], q[2] + center[2] + pose.at[2]];
  };
  return { ...cam, project: (p) => cam.project(out(p)), depth: (p) => cam.depth(out(p)), toward: (p) => rotate(cam.toward(out(p)), true) };
}

export function screenMove(angle: Angle, unit: number) {
  const { right, up } = axesOf(directionOf(angle));
  return (dx: number, dy: number): Vec3 => [
    (right[0] * dx - up[0] * dy) / unit,
    (right[1] * dx - up[1] * dy) / unit,
    (right[2] * dx - up[2] * dy) / unit,
  ];
}
