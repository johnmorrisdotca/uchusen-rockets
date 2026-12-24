// The launch site's steel: the tower with arms that close, the mount, the tanks and the other tower.
import { Group, Mesh, type Object3D } from "three";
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
  }

  /** `closed` runs from 0, the arms wide, to 1, against the hull; `rails` is the height of the rails over the ground. */
  set(closed: number, rails: number): void {
    this.arms.position.y = rails - RAILS;
    const out = (1 - closed) * HINGE.open * RAD;
    this.swing.left.rotation.y = -out;
    this.swing.right.rotation.y = out;
  }

  /** The tower and mount again, for the pad beside this one. They share this one's shapes. */
  twin(): Group {
    const group = new Group();
    for (const one of this.held.slice(0, 2)) group.add(one.clone());
    group.position.set(-FROM_TOWER_1[0], 0, -FROM_TOWER_1[1]);
    group.rotation.y = -35 * RAD;
    return group;
  }

  dispose(): void {
    this.gone = true;
    for (const group of this.held) drop(group, this.wardrobe);
    this.group.removeFromParent();
  }
}

/** The tanks between the two towers. */
export function tanks(wardrobe: Wardrobe): Group {
  const farm = STARBASE_BUILDS[0]!.parts.find((part) => part.slot === "tank-farm")!;
  const { group } = drawn(farm.pieces(), wardrobe);
  group.position.set(-FROM_TOWER_1[0], 0, -FROM_TOWER_1[1]);
  return group;
}
