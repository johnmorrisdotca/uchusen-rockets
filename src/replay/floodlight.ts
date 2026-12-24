// How a launch tower is lit for a landing by hand in the dark, so that its arms and the gap between them can be seen from the start: two floodlights, a row of lamps along each arm, and steel that shows under them.
import { BufferGeometry, Float32BufferAttribute, Mesh, type MeshStandardMaterial, PointLight, Points, PointsMaterial } from "three";
import type { LaunchTower } from "./site.ts";

const WARM = "#ffd6a0";
/** The arms' own steel is nearly black. Lit, it is drawn in this colour. */
const STEEL = "#697079";
/** The lamps of an arm of this length, metres from the pin it swings on: from the hull's side to the tip, over its rail, and at its inner edge. */
const lampsTo = (tip: number): number[] => Array.from({ length: 7 }, (_, i) => [7 + (i * (tip - 7.6)) / 6, 4.4, 4.7]).flat();

export class Floodlight {
  private tower: LaunchTower;
  private lights: PointLight[];
  private lamps: Points<BufferGeometry, PointsMaterial>[] = [];
  private arms: Mesh[] = [];
  private own: MeshStandardMaterial | null = null;
  private lit: MeshStandardMaterial | null = null;
  private painted: boolean | null = null;

  constructor(tower: LaunchTower, rails: number) {
    this.tower = tower;
    this.lights = [[58, rails + 28, 40, 130], [45, 20, 50, 100]].map(([x, y, z, reach]) => {
      const light = new PointLight(WARM, 0, reach);
      light.position.set(x!, y!, z!);
      return light;
    });
    tower.group.add(...this.lights);
  }

  /** Finds the arms again when the painted tower has come, and hangs the lamps on them. */
  private hang(): void {
    this.painted = this.tower.painted;
    this.drop();
    this.arms = [];
    // the arms are the only parts of the tower that are placed by hand, each on its own pin
    this.tower.group.traverse((node) => {
      if (node instanceof Mesh && !node.matrixAutoUpdate) this.arms.push(node);
    });
    this.own = this.arms[0]!.material as MeshStandardMaterial;
    const { onBeforeCompile, customProgramCacheKey } = this.own;
    this.lit = Object.assign(this.own.clone(), { onBeforeCompile, customProgramCacheKey });
    this.lit.color.set(STEEL);
    const tips = this.arms.map((arm) => {
      arm.geometry.computeBoundingBox();
      return arm.geometry.boundingBox!.clone().applyMatrix4(arm.matrix).max.x;
    });
    const shape = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(lampsTo(Math.max(...tips)), 3));
    const glow = new PointsMaterial({ color: "#ffb866", size: 4, transparent: true, depthWrite: false });
    glow.color.multiplyScalar(1.8);
    glow.onBeforeCompile = (shader) => {
      // however far off, a lamp is a few dots wide
      shader.vertexShader = shader.vertexShader.replace("#include <logdepthbuf_vertex>", "gl_PointSize = clamp(gl_PointSize, size, size * 2.5);\n#include <logdepthbuf_vertex>");
      shader.fragmentShader = shader.fragmentShader.replace("#include <map_particle_fragment>", "diffuseColor.a *= smoothstep(0.5, 0.2, length(gl_PointCoord - 0.5));");
    };
    this.lamps = [...new Set(this.arms.map((arm) => arm.parent!))].map((arm) => {
      const row = new Points(shape, glow);
      row.scale.z = Math.sign(arm.position.z);
      arm.add(row);
      return row;
    });
  }

  /** `bright` runs from 0, by day, to 1. */
  set(bright: number): void {
    if (this.painted !== this.tower.painted) this.hang();
    const on = bright > 0;
    this.lights.forEach((light, i) => {
      light.visible = on;
      light.intensity = bright * [20_000, 12_000][i]!;
    });
    for (const row of this.lamps) row.visible = on;
    for (const arm of this.arms) arm.material = on ? this.lit! : this.own!;
  }

  private drop(): void {
    for (const row of this.lamps) {
      row.removeFromParent();
      row.geometry.dispose();
      row.material.dispose();
    }
    this.lit?.dispose();
  }

  dispose(): void {
    this.drop();
    for (const light of this.lights) light.dispose();
  }
}
