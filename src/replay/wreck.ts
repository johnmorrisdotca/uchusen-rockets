// What is drawn of a craft that is lost: its hull in pieces, the fire, the smoke or the water, what flies about, and the mark on the ground. The pieces are the craft's own shapes, cut by their materials, so that nothing new goes to the graphics card. Every part is a pure picture of a moment: it is told the time and keeps nothing.
import { BoxGeometry, Color, Float32BufferAttribute, Group, InstancedBufferAttribute, InstancedBufferGeometry, Matrix3, Matrix4, Mesh, type MeshStandardMaterial, type PerspectiveCamera, PlaneGeometry, ShaderMaterial, SkinnedMesh, Vector2, Vector3, Vector4 } from "three";
import type { Vec3 } from "../physics/vector.ts";
import type { Cut, Wardrobe } from "./craft.ts";
import { NOISE, OUT } from "./effects.ts";
import { add, ease, type Frame, mix, turned } from "./place.ts";

type Pair = readonly [number, number];

/** A lost craft at a moment. Metres from the middle of the place to land, at sea level. */
export interface Lost {
  home: Frame;
  /** Seconds since it touched down. */
  t: number;
  tall: number;
  radius: number;
  /** One while the hull is whole. `mid` is how far up the craft the point is that `at` gives. */
  chunks: readonly { from: number; to: number; mid: number; at: Vec3; turn: readonly [number, number, number, number] }[];
  bursts: readonly { kind: "fire" | "water"; at: Vec3; t: number; wide: number; lasts: number }[];
  fire: { at: Vec3; t: number; wide: number } | null;
  /** The mark of the fire. On a deck: which way that lies, east and south, where the hull begins and ends along it and half its width, and half the outline of the deck, along it and across. */
  scar: { at: Vec3; wide: number; deck: { along: Pair; hull: readonly [number, number, number]; clear: readonly Pair[] } | null } | null;
  /** The sea that it goes down in, away from any place to land. */
  sea?: Frame | null;
}

/** The pull that brings down what flies about, metres a second squared. */
const G = 9.8;
const PUFFS = 72;
const SHARDS = 40;
/** The same spread of numbers every time. */
const part = (i: number, k: number): number => Math.abs((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1);
const seeds = (count: number): InstancedBufferAttribute => new InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, (_, i) => part(Math.floor(i / 4) + 1, (i % 4) + 1)), 4);

const BLAST_VERTEX = /* glsl */ `
attribute vec4 seed;
uniform float uAge;
uniform float uWide;
uniform float uLasts;
uniform float uKind;
uniform vec3 uWind;
varying vec2 vCorner;
varying float vAlpha;
varying float vSeed;
varying float vHot;
varying float vWhite;
void main() {
  float turn = seed.z * 6.2831853;
  float up = seed.x;
  float flat0 = sqrt(max(0.0, 1.0 - up * up));
  vec3 way = vec3(sin(turn) * flat0, up, cos(turn) * flat0);
  vec3 middle;
  float size;
  vWhite = 0.0;
  if (uKind < 0.5) {
    // a ball of fire that swells, lifts as it burns out, and leaves its smoke
    float age = uAge * (0.8 + 0.4 * seed.y);
    float grown = 1.0 - exp(-age / (0.2 * uLasts));
    float lifts = 0.32 * sqrt(${G} * uWide) * age * age / (age + 0.5 * uLasts);
    middle = way * uWide * 0.42 * (0.2 + 0.8 * seed.w) * grown + vec3(0.0, uWide * 0.16 * grown + lifts * (0.35 + 0.65 * seed.w), 0.0);
    size = uWide * (0.07 + 0.2 * grown + 0.025 * age / uLasts) * (0.65 + 0.7 * seed.y);
    vHot = exp(-1.5 * age / uLasts * (0.7 + 1.1 * seed.w));
    vAlpha = step(0.0, uAge) * smoothstep(0.0, 0.12, age) * (1.0 - smoothstep(1.2 * uLasts, 3.6 * uLasts + 2.0 * seed.y, age));
  } else if (uKind < 1.5) {
    // water goes up in a crown and falls back
    float high = uWide * (0.25 + 0.75 * seed.w * seed.w);
    float speed = sqrt(2.0 * ${G} * high);
    float age = uAge - 0.25 * seed.y;
    float y = speed * age - 0.5 * ${G} * age * age;
    middle = vec3(sin(turn), 0.0, cos(turn)) * uWide * (0.06 + 0.13 * seed.x) * (1.0 + 0.9 * age) + vec3(0.0, y, 0.0);
    size = uWide * (0.05 + 0.045 * max(age, 0.0)) * (0.6 + 0.8 * seed.y);
    vHot = 0.0;
    vWhite = 1.0;
    float over = 2.0 * speed / ${G};
    vAlpha = 0.75 * step(0.0, age) * smoothstep(0.0, 0.15, age) * (1.0 - smoothstep(0.55 * over, over, age));
  } else {
    // what goes on burning: low flames, and the smoke that they feed
    bool flame = seed.y < 0.45;
    float period = flame ? 0.9 + 0.8 * seed.x : 6.0 + 3.0 * seed.x;
    float n = uAge / period - seed.w;
    float age = fract(n) * period;
    float grown = age / period;
    vec3 from = vec3(sin(turn), 0.0, cos(turn)) * uWide * 0.55 * sqrt(seed.x);
    middle = from * (1.0 - 0.45 * grown) + vec3(0.0, (flame ? 1.5 * uWide * grown : uWide * (0.9 + 6.0 * grown)), 0.0) + uWind * (flame ? 0.2 : 1.0) * age;
    size = uWide * (flame ? 0.42 * (1.0 - 0.6 * grown) : 0.4 + 1.5 * grown) * (0.6 + 0.6 * seed.z);
    vHot = flame ? 0.75 - 0.4 * grown : 0.12 * exp(-9.0 * grown);
    vAlpha = step(0.0, n) * smoothstep(0.0, 0.12, grown) * (1.0 - smoothstep(flame ? 0.5 : 0.35, 1.0, grown)) * (flame ? 0.8 : 0.5);
  }
  vec4 view = modelViewMatrix * vec4(middle, 1.0);
  view.xy += position.xy * size;
  vCorner = position.xy;
  vSeed = seed.z * 37.0 + uAge * 0.11;
  vAlpha *= smoothstep(4.0, 30.0, -view.z);
  gl_Position = projectionMatrix * view;
}`;

const BLAST_FRAGMENT = /* glsl */ `
uniform vec3 uSun;
uniform vec3 uSky;
uniform vec3 uToSun;
varying vec2 vCorner;
varying float vAlpha;
varying float vSeed;
varying float vHot;
varying float vWhite;
${NOISE}
void main() {
  float r = length(vCorner);
  float lumps = rough(vCorner * 2.4 + vSeed);
  float body = smoothstep(1.0, 0.25, r + (lumps - 0.5) * 1.1) * smoothstep(1.0, 0.75, r);
  float alpha = body * vAlpha;
  if (alpha < 0.004) discard;
  vec3 n = normalize(vec3(vCorner + (lumps - 0.5) * 0.9, sqrt(max(0.05, 1.0 - r * r))));
  float lit = 0.5 + 0.5 * dot(n, uToSun);
  vec3 smoke = mix(vec3(0.075, 0.07, 0.065) + 0.08 * lumps, vec3(0.85), vWhite) * (uSun * lit * lit + uSky) / 3.14159;
  float hot = clamp(vHot * (0.55 + 1.0 * lumps) - 0.05 * r, 0.0, 1.0);
  vec3 fire = vec3(6.5, 1.9 * hot + 1.3 * hot * hot, 1.6 * hot * hot * hot) * hot * hot;
  gl_FragColor = vec4((smoke * (1.0 - 0.8 * smoothstep(0.1, 0.6, hot)) + fire), alpha);${OUT}
}`;

const SHARD_VERTEX = /* glsl */ `
attribute vec4 seed;
uniform float uAge;
uniform float uSpeed;
uniform float uFloor;
varying vec3 vWay;
varying float vDark;
mat3 spun(vec3 k, float a) {
  float s = sin(a), c = cos(a), d = 1.0 - c;
  return mat3(c + k.x * k.x * d, k.y * k.x * d + k.z * s, k.z * k.x * d - k.y * s, k.x * k.y * d - k.z * s, c + k.y * k.y * d, k.z * k.y * d + k.x * s, k.x * k.z * d + k.y * s, k.y * k.z * d - k.x * s, c + k.z * k.z * d);
}
void main() {
  float turn = seed.z * 6.2831853;
  vec3 speed = uSpeed * vec3(sin(turn) * (0.25 + 0.75 * seed.x), 0.35 + 0.85 * seed.w, cos(turn) * (0.25 + 0.75 * seed.x));
  // each flies until it is down, and then lies there
  float down = (speed.y + sqrt(speed.y * speed.y + 2.0 * ${G} * max(0.0, -uFloor))) / ${G};
  float t = clamp(uAge, 0.0, down);
  mat3 r = spun(normalize(seed.xyz - 0.5), t * (3.0 + 9.0 * seed.y) + seed.x * 6.0);
  vec3 size = vec3(0.3 + 1.5 * seed.y * seed.y, 0.08, 0.3 + 1.1 * seed.w * seed.w);
  vec3 at = r * (position * size) + speed * t - vec3(0.0, 0.5 * ${G} * t * t, 0.0);
  vWay = normalize(mat3(modelViewMatrix) * (r * normal));
  vDark = seed.x;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(at, step(0.0, uAge));
}`;

const SHARD_FRAGMENT = /* glsl */ `
uniform vec3 uSun;
uniform vec3 uSky;
uniform vec3 uToSun;
varying vec3 vWay;
varying float vDark;
void main() {
  vec3 n = normalize(gl_FrontFacing ? vWay : -vWay);
  gl_FragColor = vec4(mix(0.06, 0.42, vDark) * (uSun * max(0.0, dot(n, uToSun)) + uSky) / 3.14159, 1.0);${OUT}
}`;

/** The most corners that half the outline of a deck has. */
const CORNERS = 8;
const SCAR_FRAGMENT = /* glsl */ `
uniform vec2 uAt;
uniform vec2 uAlong;
uniform vec3 uHull;
uniform vec2 uClear[${CORNERS}];
uniform float uWide;
varying vec2 vOff;
${NOISE}
void main() {
  vec2 home = uAt + vOff * uWide;
  if (uHull.z > 0.0) {
    float along = dot(home, uAlong);
    float wide = along > uHull.x && along < uHull.y ? uHull.z : 0.0;
    for (int i = 1; i < ${CORNERS}; i++) {
      vec2 a = uClear[i - 1], b = uClear[i];
      if (along > a.x && along <= b.x) wide = max(wide, mix(a.y, b.y, (along - a.x) / (b.x - a.x)));
    }
    if (abs(uAlong.x * home.y - uAlong.y * home.x) > wide) discard;
  }
  float r = length(vOff) + (rough(home * 0.45) - 0.5) * 0.7 + (noise(home * 2.3) - 0.5) * 0.16;
  float dark = smoothstep(1.0, 0.25, r);
  if (dark < 0.01) discard;
  gl_FragColor = vec4(vec3(0.012, 0.011, 0.01), 0.92 * dark);${OUT}
}`;

/** The most pieces that a hull breaks into. */
const PIECES = 3;

export class Remains {
  /** Stands at the middle of the place to land. */
  readonly group = new Group();
  private pieces: { group: Group; cut: Cut; meshes: { from: Mesh; mesh: Mesh; low: number; high: number }[] }[] = [];
  private shape: Group | null = null;
  private broken = false;
  private blasts: Mesh<InstancedBufferGeometry, ShaderMaterial>[];
  private shards: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private scar: Mesh<PlaneGeometry, ShaderMaterial>;
  /** Where the fire is in the picture's own metres from `home`, how wide, and how strongly it lights what is round it. */
  light: { at: Vec3; wide: number; strong: number } | null = null;

  /** `sky` are the uniforms of the light that the steam has too. */
  constructor(sky: Record<"uSun" | "uSky" | "uToSun", { value: Color | Vector3 }>) {
    const square = new InstancedBufferGeometry();
    square.setAttribute("position", new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    square.setIndex([0, 1, 2, 0, 2, 3]);
    square.setAttribute("seed", seeds(PUFFS));
    square.instanceCount = PUFFS;
    const light = { uSun: sky.uSun, uSky: sky.uSky, uToSun: sky.uToSun };
    // two bursts of fire, three of water, and the one that goes on
    this.blasts = [0, 0, 1, 1, 1, 2].map((kind) => {
      const mesh = new Mesh(square, new ShaderMaterial({ vertexShader: BLAST_VERTEX, fragmentShader: BLAST_FRAGMENT, transparent: true, depthWrite: false, uniforms: { ...light, uAge: { value: -1 }, uWide: { value: 1 }, uLasts: { value: 1 }, uKind: { value: kind }, uWind: { value: new Vector3(-2.4, 0, -1.2) } } }));
      mesh.frustumCulled = false;
      mesh.renderOrder = 6;
      return mesh;
    });
    const box = new BoxGeometry(1, 1, 1);
    const flakes = new InstancedBufferGeometry();
    flakes.setIndex(box.index);
    for (const name of ["position", "normal"] as const) flakes.setAttribute(name, box.attributes[name]!);
    flakes.setAttribute("seed", seeds(SHARDS));
    flakes.instanceCount = SHARDS;
    this.shards = new Mesh(flakes, new ShaderMaterial({ vertexShader: SHARD_VERTEX, fragmentShader: SHARD_FRAGMENT, uniforms: { ...light, uAge: { value: -1 }, uSpeed: { value: 1 }, uFloor: { value: 0 } } }));
    this.shards.frustumCulled = false;
    this.scar = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ vertexShader: "varying vec2 vOff;\nuniform float uWide;\nvoid main() {\n  vOff = vec2(position.x, -position.y);\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(position * vec3(uWide, uWide, 1.0), 1.0);\n}", fragmentShader: SCAR_FRAGMENT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uAt: { value: new Vector2() }, uAlong: { value: new Vector2() }, uHull: { value: new Vector3() }, uClear: { value: Array.from({ length: CORNERS }, () => new Vector2()) }, uWide: { value: 1 } } }));
    this.scar.rotation.x = -Math.PI / 2;
    this.scar.renderOrder = -1;
    this.group.add(...this.blasts, this.shards, this.scar);
    this.hide();
  }

  /** Makes the pieces of a craft's hull ready, so that nothing has to be made when it breaks. Returns whether they are new. */
  dress(shape: Group, wardrobe: Wardrobe): boolean {
    if (this.shape === shape) return false;
    this.strip();
    this.shape = shape;
    const from: Mesh[] = [];
    shape.traverse((node) => {
      if (node instanceof Mesh) from.push(node);
    });
    this.pieces = Array.from({ length: PIECES }, () => {
      const cut: Cut = { uEnds: { value: new Vector4() }, uFoot: { value: new Vector3() }, uHull: { value: new Matrix3() }, uBurnt: { value: new Vector2() } };
      const made = new Map<MeshStandardMaterial, MeshStandardMaterial>();
      const group = new Group();
      const meshes = from.map((one) => {
        const material = one.material as MeshStandardMaterial;
        if (!made.has(material)) made.set(material, wardrobe.piece(material, cut));
        // a skin that follows its hinges stands still from now on
        const mesh = new Mesh(one.geometry, made.get(material)!);
        mesh.matrixAutoUpdate = false;
        group.add(mesh);
        return { from: one, mesh, low: 0, high: 0 };
      });
      group.visible = false;
      this.group.add(group);
      return { group, cut, meshes };
    });
    this.broken = false;
    return true;
  }

  /** Puts the pieces where the parts of the whole craft stand at this moment. */
  private take(): void {
    const { shape } = this;
    shape!.updateWorldMatrix(true, true);
    const back = new Matrix4().copy(shape!.matrixWorld).invert();
    for (const { meshes } of this.pieces)
      for (const one of meshes) {
        one.mesh.matrix.multiplyMatrices(back, one.from.matrixWorld);
        if (one.from instanceof SkinnedMesh) one.mesh.matrix.copy(back).multiply(one.from.skeleton.bones[0]!.matrixWorld).multiply(one.from.skeleton.boneInverses[0]!);
        const { geometry } = one.from;
        if (!geometry.boundingBox) geometry.computeBoundingBox();
        const { min, max } = geometry.boundingBox!;
        const e = one.mesh.matrix.elements;
        const [x, y, z] = [(min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2];
        const middle = e[1]! * x + e[5]! * y + e[9]! * z + e[13]!;
        const half = (Math.abs(e[1]!) * (max.x - min.x) + Math.abs(e[5]!) * (max.y - min.y) + Math.abs(e[9]!) * (max.z - min.z)) / 2;
        [one.low, one.high] = [middle - half, middle + half];
      }
    this.broken = true;
  }

  /** Shows a moment. Returns whether the hull is in pieces, so that the whole craft must not be drawn. */
  show(lost: Lost, camera: PerspectiveCamera): boolean {
    const { t, tall, radius, chunks, bursts, fire, scar } = lost;
    const apart = chunks.length > 1;
    if (!apart) this.broken = false;
    else if (!this.broken && this.shape) this.take();
    this.group.visible = true;
    this.group.updateWorldMatrix(true, false);
    const burst = bursts.find(({ kind }) => kind === "fire");
    const view = new Matrix4();
    for (const [i, { group, cut, meshes }] of this.pieces.entries()) {
      const chunk = apart ? chunks[i] : undefined;
      group.visible = Boolean(chunk);
      if (!chunk) continue;
      group.quaternion.set(...chunk.turn);
      group.position.set(...add(chunk.at, turned(chunk.turn, [0, -chunk.mid, 0])));
      group.updateWorldMatrix(false, false);
      view.multiplyMatrices(camera.matrixWorldInverse, group.matrixWorld);
      cut.uFoot.value.setFromMatrixPosition(view);
      cut.uHull.value.setFromMatrix4(view).transpose();
      const [whole, end] = [chunk.from <= 0, chunk.to >= tall];
      cut.uEnds.value.set(whole ? -1e4 : chunk.from, end ? 1e4 : chunk.to, radius, 0);
      cut.uBurnt.value.set(burst ? ease(burst.t, burst.t + 1.2, t) * (burst.wide > 20 ? 1 : 0.6) : 0.15, burst ? ease(burst.t + 7, burst.t, t) : 0);
      for (const one of meshes) one.mesh.visible = one.high > chunk.from - radius * 0.4 && one.low < chunk.to + radius * 0.4;
    }
    const kinds = { fire: [0, 1], water: [2, 3, 4] };
    const used = { fire: 0, water: 0 };
    for (const mesh of this.blasts) mesh.visible = false;
    for (const one of bursts) {
      const mesh = this.blasts[kinds[one.kind][used[one.kind]++] ?? -1];
      if (mesh) this.blast(mesh, one.at, t - one.t, one.wide, one.lasts);
    }
    if (fire) this.blast(this.blasts[5]!, fire.at, t - fire.t - 0.4, fire.wide, 1);
    this.shards.visible = Boolean(burst) && t > burst!.t;
    if (burst) {
      this.shards.position.set(...burst.at);
      const { uniforms } = this.shards.material;
      uniforms.uAge!.value = t - burst.t;
      uniforms.uSpeed!.value = mix(5, 17, ease(8, 90, burst.wide));
      uniforms.uFloor!.value = scar ? Math.min(0, scar.at[1] - burst.at[1]) : -burst.at[1];
    }
    this.scar.visible = Boolean(scar);
    if (scar) {
      this.scar.position.set(scar.at[0], scar.at[1] + 0.05, scar.at[2]);
      const { uniforms } = this.scar.material;
      uniforms.uAt!.value.set(scar.at[0], scar.at[2]);
      uniforms.uWide!.value = Math.max(0.01, scar.wide);
      const { along, hull, clear } = scar.deck ?? { along: [0, 0], hull: [0, 0, 0], clear: [[0, 0]] };
      uniforms.uAlong!.value.set(...along);
      uniforms.uHull!.value.set(...hull);
      for (const [i, corner] of (uniforms.uClear!.value as Vector2[]).entries()) corner.set(...(clear[i] ?? clear.at(-1)!));
    }
    const glow = bursts.reduce((sum, one) => sum + (one.kind === "fire" && t > one.t ? Math.exp((-1.6 * (t - one.t)) / one.lasts) * Math.min(1, (t - one.t) / 0.1) * one.wide : 0), 0) + (fire ? fire.wide * 0.8 : 0);
    const at = fire?.at ?? burst?.at;
    this.light = at && glow > 0.1 ? { at: [at[0], at[1] + (burst ? burst.wide * 0.25 : 2), at[2]], wide: burst?.wide ?? 4, strong: glow } : null;
    return apart;
  }

  private blast(mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>, at: Vec3, age: number, wide: number, lasts: number): void {
    mesh.visible = age >= 0;
    mesh.position.set(...at);
    const { uniforms } = mesh.material;
    uniforms.uAge!.value = age;
    uniforms.uWide!.value = wide;
    uniforms.uLasts!.value = lasts;
  }

  hide(): void {
    this.group.visible = this.broken = false;
    this.light = null;
  }

  private strip(): void {
    for (const { group, meshes } of this.pieces) {
      group.removeFromParent();
      for (const material of new Set(meshes.map(({ mesh }) => mesh.material as MeshStandardMaterial))) material.dispose();
    }
    this.pieces = [];
    this.shape = null;
  }

  dispose(): void {
    this.strip();
    this.group.removeFromParent();
    for (const mesh of [...this.blasts, this.shards, this.scar]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
}
