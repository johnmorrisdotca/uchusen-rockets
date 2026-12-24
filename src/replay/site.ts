// What a rocket leaves from and comes back to: Starbase's tower with arms that close, its mount and tanks and the other tower, a plain stand for other pads, and the drone ship.
import { Group, Mesh, type Object3D } from "three";
import { DRONESHIP_BUILDS } from "../model/landing.ts";
import type { Piece } from "../model/pieces.ts";
import { STARBASE_BUILDS } from "../model/starbase.ts";
import { TOWER_BUILDS, TOWER_X } from "../model/tower.ts";
import { drawn, drop, painted, type Wardrobe } from "./craft.ts";
import { FROM_TOWER_1 } from "./ground.ts";
import { RAD } from "./place.ts";

/** The rails a craft hangs on stand this far over the arms' own height 0. */
const RAILS = 3.15;
/** The pin each arm swings on, in the tower's own frame, and how far it swings out, degrees: as the painted tower was put together. */
const HINGE = { x: TOWER_X + 12.384, z: 0.573, open: 14 } as const;

/** Splits the closed arms, which are one shape, into the carriage and an arm on each side, each on its own pin. */
function splitArms(model: Object3D): { left: Group; right: Group } {
  const arms = { left: new Group(), right: new Group() };
  const found: Mesh[] = [];
  model.updateMatrixWorld(true);
  model.traverse((node) => {
    if (node instanceof Mesh) found.push(node);
  });
  for (const mesh of found) {
    const shape = mesh.geometry;
    const index = shape.getIndex();
    if (!index) continue;
    const at = shape.getAttribute("position");
    const m = mesh.matrixWorld.elements;
    const lists: Record<"left" | "right" | "rest", number[]> = { left: [], right: [], rest: [] };
    for (let i = 0; i < index.count; i += 3) {
      const corner = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      const x = Math.max(...corner.map((k) => m[0]! * at.getX(k) + m[12]!));
      const z = corner.reduce((sum, k) => sum + m[10]! * at.getZ(k) + m[14]!, 0);
      lists[x < HINGE.x - 0.6 ? "rest" : z > 0 ? "left" : "right"].push(...corner);
    }
    for (const side of ["left", "right"] as const) {
      if (!lists[side].length) continue;
      const z = side === "left" ? HINGE.z : -HINGE.z;
      const part = shape.clone();
      part.setIndex(lists[side]);
      const arm = new Mesh(part, mesh.material);
      arm.matrixAutoUpdate = false;
      arm.matrix.makeTranslation(-HINGE.x, 0, -z).multiply(mesh.matrixWorld);
      arms[side].position.set(HINGE.x, 0, z);
      arms[side].add(arm);
    }
    shape.setIndex(lists.rest);
  }
  model.add(arms.left, arms.right);
  return arms;
}

const piecesOf = (slot: string) => TOWER_BUILDS.find((build) => build.variant === "catch")!.parts.find((part) => part.slot === slot)!.pieces();

/** The tower, its mount and its arms, standing round a pad: the craft's axis is the group's own, the tower to its -x. */
export class LaunchTower {
  readonly group = new Group();
  private arms = new Group();
  private swing: { left: Group; right: Group };
  private wardrobe: Wardrobe;
  private held: Group[];
  private gone = false;
  painted = false;

  constructor(wardrobe: Wardrobe) {
    this.wardrobe = wardrobe;
    this.held = ["tower", "mount", "arms"].map((slot) => drawn(piecesOf(slot), wardrobe).group);
    this.swing = this.stand();
    this.group.add(this.arms);
  }

  private stand(): { left: Group; right: Group } {
    const [tower, mount, arms] = this.held as [Group, Group, Group];
    tower.position.x = TOWER_X;
    this.group.add(tower, mount);
    const swing = splitArms(arms);
    this.arms.add(arms);
    return swing;
  }

  /** Puts the painted tower in the plain one's place. */
  async paint(models: string): Promise<void> {
    const parts = (await Promise.all(["tower", "mount", "arms-closed"].map((part) => painted(`${models}launch-tower-${part}.glb`, this.wardrobe)))).map((part) => part.group);
    for (const group of this.gone ? parts : this.held) drop(group, this.wardrobe);
    if (this.gone) return;
    this.held = parts;
    this.swing = this.stand();
    this.painted = true;
  }

  /** `closed` runs from 0, the arms wide, to 1, against the hull; `rails` is the height of the rails over the ground. */
  set(closed: number, rails: number): void {
    this.arms.position.y = rails - RAILS;
    const out = (1 - closed) * HINGE.open * RAD;
    this.swing.left.rotation.y = -out;
    this.swing.right.rotation.y = out;
  }

  /** The tower and mount again, for the pad beside this one. They share this one's shapes. */
  twin(first: boolean): Group {
    const group = new Group();
    for (const one of this.held.slice(0, 2)) group.add(one.clone());
    const side = first ? 1 : -1;
    group.position.set(side * FROM_TOWER_1[0], 0, side * FROM_TOWER_1[1]);
    group.rotation.y = -35 * RAD;
    return group;
  }

  dispose(): void {
    this.gone = true;
    for (const group of this.held) drop(group, this.wardrobe);
    this.group.removeFromParent();
  }
}

/** The tanks between the two towers, from tower 1. */
export function tanks(wardrobe: Wardrobe): Group {
  const farm = STARBASE_BUILDS[0]!.parts.find((part) => part.slot === "tank-farm")!;
  return drawn(farm.pieces(), wardrobe).group;
}

/** Two walls with the flames let out between them, and what holds the stage over them: only something to stand on, no drawing of a real pad. `top` is where the engines' end is. */
export function stand(wardrobe: Wardrobe, top: number): Group {
  const box = (material: "concrete" | "dark", x: readonly [number, number], y: readonly [number, number], z: readonly [number, number]): Piece => ({ kind: "plate", material, frame: { o: [0, (y[0] + y[1]) / 2, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, 1, 0] }, outline: [[x[0], z[0]], [x[1], z[0]], [x[1], z[1]], [x[0], z[1]]], thickness: y[1] - y[0] });
  const pieces = [1, -1].flatMap((side) => {
    const across = (from: number, to: number): [number, number] => (side > 0 ? [from, to] : [-to, -from]);
    return [box("concrete", across(3.2, 7), [0, top - 0.8], [-11, 11]), box("dark", across(1.7, 5), [top - 0.8, top + 0.6], [-1.1, 1.1])];
  });
  return drawn(pieces, wardrobe).group;
}

/** How deep the drone ship lies in the water, and so how high its deck is over the sea: its feet stand where the path ends. */
const DRAFT = 2;
const SHIP = DRONESHIP_BUILDS[0]!.parts.find((part) => part.slot === "deck")!;
export const DECK = SHIP.height - DRAFT;
/** Where the camera on it stands: at one end, over the wall that keeps the flames off, in the ship's own metres. */
export const ON_DECK = [37.6, DECK + 5.6, 11] as const;

/** The drone ship, with no name or mark, its own height 0 at the waterline. */
export function droneShip(wardrobe: Wardrobe): Group {
  const { group } = drawn(SHIP.pieces(), wardrobe);
  group.position.y = -DRAFT;
  const afloat = new Group();
  afloat.add(group);
  return afloat;
}
