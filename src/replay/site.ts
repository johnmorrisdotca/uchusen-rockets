// What a rocket leaves from and comes back to: Starbase's tower with arms that close, its mount and tanks and the other tower, a plain stand for other pads, and the drone ship.
import { Group, Mesh, type MeshStandardMaterial, type Object3D } from "three";
import type { Piece } from "../model/pieces.ts";
import { STARBASE_BUILDS } from "../model/starbase.ts";
import { TOWER_BUILDS, TOWER_X } from "../model/tower.ts";
import { drawn, drop, painted, type Wardrobe } from "./craft.ts";
import { FROM_TOWER_1 } from "./ground.ts";
import { RAD } from "./place.ts";
import type { LandingShip } from "./vehicles.ts";
import type { FlightWeather } from "./weather.ts";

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
export function tanks(wardrobe: Wardrobe, weather?: Pick<FlightWeather, "choice">): Group {
  const farm = STARBASE_BUILDS[0]!.parts.find((part) => part.slot === "tank-farm")!;
  const { group } = drawn(farm.pieces(), wardrobe);
  if (!weather) return group;
  // The white tanks share the rocket's paint but stand outside the pool of floodlight.
  const light = {
    get value() {
      return weather.choice.time === "night" ? 0.08 : 1;
    },
  };
  group.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const paint = node.material as MeshStandardMaterial;
    const own = paint.clone();
    own.customProgramCacheKey = () => `${paint.customProgramCacheKey()}-tank`;
    own.onBeforeCompile = (shader, renderer) => {
      paint.onBeforeCompile(shader, renderer);
      shader.uniforms.uTankLight = light;
      shader.fragmentShader = `uniform float uTankLight;\n${shader.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight *= uTankLight;\n#include <opaque_fragment>")}`;
    };
    node.material = own;
  });
  return group;
}

/** A plain round pad for a rocket that does not leave from Starbase: a concrete pad burnt by the engines in an apron of gravel, and a ring on six legs with the flames let out under it. It is not a model of a real pad. `top` is where the engines' end is. */
export function stand(wardrobe: Wardrobe, top: number, wide = 1): Group {
  const ring = top - 0.5;
  const pieces: Piece[] = [
    { kind: "lathe", material: "pad-concrete", profile: [[43, -0.6], [43, 0.2], [42.8, 0.3], [0, 0.3]], segs: 96 },
    { kind: "lathe", material: "gravel", profile: [[62, -0.6], [61, 0.06], [43, 0.1]], segs: 96 },
    // the cone that turns the flames outwards
    { kind: "lathe", material: "dark", profile: [[2.9 * wide, 0.3], [0, ring * 0.45]], segs: 48 },
    { kind: "lathe", material: "steel", profile: [[2.35 * wide, ring - 0.9], [2.35 * wide + 1.95, ring - 0.9], [2.35 * wide + 1.95, ring], [2.35 * wide, ring], [2.35 * wide, ring - 0.9]], segs: 48 },
  ];
  for (let k = 0; k < 6; k++) {
    const turn = ((k + 0.5) / 6) * 2 * Math.PI;
    const at = (away: number): [number, number] => [Math.sin(turn) * away, Math.cos(turn) * away];
    pieces.push({ kind: "lathe", material: "pad-concrete", profile: [[0.62, 0.3], [0.62, ring - 0.9]], at: at(2.35 * wide + 1.25), segs: 16 }, { kind: "lathe", material: "dark", profile: [[0.32, ring], [0.32, top + 0.5], [0, top + 0.5]], at: at(2.35 * wide + 0.25), segs: 10 });
  }
  return drawn(pieces, wardrobe).group;
}

/** Where the camera on the drone ship stands: at one end, over the wall that keeps the flames off, in metres from the middle of its deck. */
export const ON_DECK = [37.6, 5.6, 11] as const;

/** The drone ship, with no name or mark, its own height 0 at the waterline. */
export function droneShip(wardrobe: Wardrobe, { pieces, draft }: LandingShip): Group {
  const { group } = drawn(pieces, wardrobe);
  group.position.y = -draft;
  const afloat = new Group();
  afloat.add(group);
  return afloat;
}
