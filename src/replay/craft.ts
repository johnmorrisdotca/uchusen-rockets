// The craft of a flight as three.js models: this package's own shapes at once, and the painted model in their place when it has come. Both keep the groups a flight can turn (flaps, grid fins, legs), so a painted model that has them moves as the drawn one does.
import { BufferGeometry, Color, type DataTexture, DoubleSide, Float32BufferAttribute, Group, type Matrix3, Matrix4, Mesh, MeshStandardMaterial, type Object3D, SkinnedMesh, type Vector2, Vector3, Vector4 } from "three";
import { loadModel } from "../element/modelFile.ts";
import { dress, noiseTexture, placeSkin, skinOf } from "../element/surface.ts";
import { MATERIALS, type MaterialName } from "../model/materials.ts";
import { turnOf } from "../model/moves.ts";
import { meshOf, type PartMesh, type Piece } from "../model/pieces.ts";
import { anglesOf, type RocketPose } from "../pose.ts";
import { RAD } from "./place.ts";

/** Where a piece of a broken hull is, for its materials: its two ends on the craft and the hull's radius, the craft's lower end in the picture, and the way from the picture's axes to the craft's own. */
export interface Cut {
  uEnds: { value: Vector4 };
  uFoot: { value: Vector3 };
  uHull: { value: Matrix3 };
  /** How burnt it is, and how its torn edges glow. */
  uBurnt: { value: Vector2 };
}

const PICTURES = ["map", "roughnessMap", "metalnessMap"] as const;

/** Every material of the view, each made once, and what the heat of an entry does to the tiles. */
export class Wardrobe {
  private made = new Map<string, MeshStandardMaterial>();
  private noise: DataTexture;
  private light: boolean;
  /** How hot the windward tiles are, 0 to 1. */
  readonly heat = { value: 0 };
  /** The air between the eye and the craft: what comes through it, what it adds, and how far that is, metres. Anything nearer or further gets its share. */
  readonly haze = { uThrough: { value: new Color(1, 1, 1) }, uAdded: { value: new Color(0, 0, 0) }, uRange: { value: 1 } };
  /** A craft that is lost thins out: where it is from the eye and how big, metres, and how much of it is left. */
  readonly loss = { uGone: { value: new Vector4(0, 0, 0, 0) }, uLeft: { value: 1 } };

  constructor(anisotropy: number, light: boolean) {
    this.noise = noiseTexture(anisotropy);
    this.light = light;
  }

  get(name: string, hasUv: boolean, tiled = false): MeshStandardMaterial {
    const key = `${name}/${hasUv}/${tiled}`;
    const known = this.made.get(key);
    if (known) return known;
    const spec = name in MATERIALS ? MATERIALS[name as MaterialName] : MATERIALS.steel;
    const material = new MeshStandardMaterial({ name, color: spec.color, metalness: spec.metal, roughness: spec.rough, side: DoubleSide });
    const skin = skinOf(name, hasUv);
    if (skin) {
      if (skin.ring) material.color.set(MATERIALS["steel-seamed"].color);
      dress(material, skin, this.noise, this.light);
      if (tiled && skin.hex) this.warm(material);
    }
    this.veil(material);
    this.made.set(key, material);
    return material;
  }

  /** Puts the air in front of a material. */
  veil(material: MeshStandardMaterial): void {
    const before = material.onBeforeCompile;
    const key = material.customProgramCacheKey();
    material.onBeforeCompile = (shader, renderer) => {
      before.call(material, shader, renderer);
      Object.assign(shader.uniforms, this.haze, this.loss);
      shader.fragmentShader = `uniform vec3 uThrough;\nuniform vec3 uAdded;\nuniform float uRange;\nuniform vec4 uGone;\nuniform float uLeft;\n${shader.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (uLeft < 1.0 && distance(-vViewPosition, uGone.xyz) < uGone.w && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= uLeft) discard;").replace("#include <opaque_fragment>", "vec3 airLeft = pow(uThrough, vec3(length(vViewPosition) / uRange));\noutgoingLight = outgoingLight * airLeft + uAdded * (1.0 - airLeft) / max(1.0 - uThrough, vec3(1e-4));\n#include <opaque_fragment>")}`;
    };
    material.customProgramCacheKey = () => `${key}-veiled`;
  }

  /** The same material for one piece of a hull: it leaves out what is not on the piece, with a torn edge, and blackens the rest. The pictures on it stay the first one's. */
  piece(of: MeshStandardMaterial, cut: Cut): MeshStandardMaterial {
    const made = of.clone();
    made.onBeforeCompile = (shader, renderer) => {
      of.onBeforeCompile.call(of, shader, renderer);
      Object.assign(shader.uniforms, cut);
      shader.fragmentShader = `uniform vec4 uEnds;\nuniform vec3 uFoot;\nuniform mat3 uHull;\nuniform vec2 uBurnt;\n${shader.fragmentShader
        .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nvec3 hull = uHull * (-vViewPosition - uFoot);\nfloat about = atan(hull.x, hull.z);\nfloat torn = uEnds.z * 0.12 * (sin(3.0 * about + 1.0) + 0.7 * sin(7.0 * about + 4.0) + 0.5 * sin(17.0 * about));\nfloat edge = min(hull.y - uEnds.x - torn, uEnds.y + torn - hull.y);\nif (edge < 0.0) discard;")
        .replace("vec3 airLeft", "float soot = uBurnt.x * clamp(0.4 + 0.7 * smoothstep(uEnds.z * 2.4, 0.0, edge) + 0.22 * sin(hull.y * 1.3 + 2.0 * sin(3.0 * about)) + 0.12 * sin(hull.y * 4.1 + 5.0 * about), 0.0, 1.0);\noutgoingLight *= (gl_FrontFacing ? 1.0 : 0.25) * (1.0 - 0.9 * soot);\noutgoingLight += vec3(5.0, 1.2, 0.15) * uBurnt.y * smoothstep(0.8, 0.0, edge);\nvec3 airLeft")}`;
    };
    made.customProgramCacheKey = () => `${of.customProgramCacheKey()}-piece`;
    return made;
  }

  owns(material: MeshStandardMaterial): boolean {
    return [...this.made.values()].includes(material);
  }

  /** The tiles that face the wind glow a little, most along the middle. */
  private warm(material: MeshStandardMaterial): void {
    const before = material.onBeforeCompile;
    material.onBeforeCompile = (shader, renderer) => {
      before.call(material, shader, renderer);
      shader.uniforms.uHeat = this.heat;
      shader.fragmentShader = `uniform float uHeat;\n${shader.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nif (uHeat > 0.0) totalEmissiveRadiance += vec3(1.0, 0.2, 0.035) * uHeat * pow(clamp(normalize(vOut).z, 0.0, 1.0), 1.6) * (0.75 + 0.5 * skinHash(floor(vPlace.xy * 3.3)));")}`;
    };
    material.customProgramCacheKey = () => (this.light ? "skin-light-hot" : "skin-hot");
  }

  dispose(): void {
    this.noise.dispose();
    for (const one of this.made.values()) one.dispose();
    this.made.clear();
  }
}

type Vec3 = [number, number, number];

/** A group a flight can turn, as the model has it: its id (`aft-flaps~1`), the axis it turns about and, for a fin that also folds, the shaft it steers round. `rest` is the angle it is drawn at. A leg's strut reaches for a point on the leg. */
export interface Mover {
  id: string;
  name: string;
  node: Object3D;
  axis: Vector3;
  range?: readonly [number, number];
  shaft?: Vec3;
  rest: number;
  strut?: { node: Object3D; tip: Vector3 };
}

const UP = new Vector3(0, 1, 0);

/** Turns a craft's moving parts to a pose. */
export function turnParts(movers: readonly Mover[], pose: RocketPose): void {
  const angles = anglesOf(pose, "", movers);
  for (const mover of movers) {
    const { node, axis, shaft, rest, strut } = mover;
    const { angle = rest, round = 0 } = turnOf(mover, angles);
    node.quaternion.setFromAxisAngle(axis, (angle - rest) * RAD);
    if (shaft && round) node.rotateOnAxis(new Vector3(...shaft), round * RAD);
    if (!strut) continue;
    const way = strut.tip.clone().sub(node.position).applyQuaternion(node.quaternion).add(node.position).sub(strut.node.position);
    strut.node.scale.y = way.length();
    strut.node.quaternion.setFromUnitVectors(UP, way.normalize());
  }
}

export interface Model {
  group: Group;
  movers: Mover[];
}

const meshes = (part: PartMesh, into: Object3D, wardrobe: Wardrobe, tiled: boolean): void => {
  for (const [name, buffers] of part.faces) {
    if (!buffers.indices.length) continue;
    const shape = new BufferGeometry();
    shape.setAttribute("position", new Float32BufferAttribute(buffers.positions, 3));
    shape.setAttribute("normal", new Float32BufferAttribute(buffers.normals, 3));
    if (buffers.hasUv) shape.setAttribute("uv", new Float32BufferAttribute(buffers.uvs, 2));
    shape.setIndex(buffers.indices);
    into.add(new Mesh(shape, wardrobe.get(name, buffers.hasUv, tiled)));
  }
};

/** Tells every dressed shape where it stands on its part, a turning group's own swing left out. */
function place(group: Object3D): void {
  const [toPart, step] = [new Matrix4(), new Matrix4()];
  group.traverse((node) => {
    if (!(node instanceof Mesh) || !skinOf((node.material as MeshStandardMaterial).name, Boolean(node.geometry.getAttribute("uv")))) return;
    toPart.identity();
    // a shape that follows its hinges stands where the first of them does, which stays still
    if (node instanceof SkinnedMesh) toPart.copy(node.skeleton.boneInverses[0]!);
    for (let at: Object3D | null = node instanceof SkinnedMesh ? node.skeleton.bones[0]! : node; at && at !== group; at = at.parent) toPart.premultiply(step.compose(at.position, at.quaternion, at.scale));
    placeSkin(node, toPart);
  });
}

/** This package's own shape of a part. */
export function drawn(pieces: readonly Piece[], wardrobe: Wardrobe, tiled = false): Model {
  const part = meshOf(pieces);
  const group = new Group();
  meshes(part, group, wardrobe, tiled);
  const movers = part.moves.map((move): Mover => {
    const node = new Group();
    node.position.set(...move.pivot);
    meshes(move.mesh, node, wardrobe, tiled);
    group.add(node);
    return { id: move.id, name: move.name, node, axis: new Vector3(...move.axis).normalize(), range: move.range, shaft: move.shaft && [...move.shaft], rest: 0 };
  });
  place(group);
  return { group, movers };
}

/** A painted model, dressed as the drawn one is. A node that says which group it is and what it turns about moves with the flight. */
export async function painted(url: string, wardrobe: Wardrobe, tiled = false): Promise<Model> {
  const { scene } = await loadModel(url);
  const movers: Mover[] = [];
  const struts: Object3D[] = [];
  const old = new Set<MeshStandardMaterial>();
  scene.traverse((node) => {
    const { id, group, axis, range, shaft, rest = 0, strut } = node.userData as { id?: string; group?: string; axis?: Vec3; range?: [number, number]; shaft?: Vec3; rest?: number; strut?: string };
    if (strut) struts.push(node);
    if (id && group && axis) movers.push({ id, name: group, node, axis: new Vector3(...axis).normalize(), range, shaft, rest });
    if (!(node instanceof Mesh)) return;
    const material = node.material as MeshStandardMaterial;
    // a Starship model's plain black faces are its tiled flaps and nose
    const name = tiled && material.name === "tile-plain" ? "tile-hex" : material.name;
    const hasUv = Boolean(node.geometry.getAttribute("uv"));
    if (!(name in MATERIALS)) {
      wardrobe.veil(material);
      return;
    }
    old.add(material);
    node.material = wardrobe.get(name, hasUv, tiled);
  });
  for (const node of struts) {
    const mover = movers.find((one) => one.id === node.userData.strut);
    if (mover) mover.strut = { node, tip: new Vector3(...(node.userData.tip as Vec3)) };
  }
  for (const one of old) {
    for (const slot of PICTURES) one[slot]?.dispose();
    one.dispose();
  }
  const group = new Group();
  group.add(scene);
  place(group);
  return { group, movers };
}

/** Whether a painted model has everything the drawn one can move. One that has not would land with its legs shut. */
export const moves = (model: Model, like: Model): boolean => like.movers.every(({ name }) => model.movers.some((one) => one.name === name));

/** Lets a model's shapes go, and the pictures and materials that are its own. */
export function drop(group: Object3D, wardrobe: Wardrobe): void {
  group.removeFromParent();
  group.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    node.geometry.dispose();
    if (node instanceof SkinnedMesh) node.skeleton.dispose();
    const material = node.material as MeshStandardMaterial;
    if (wardrobe.owns(material)) return;
    for (const slot of PICTURES) material[slot]?.dispose();
    material.dispose();
  });
}
