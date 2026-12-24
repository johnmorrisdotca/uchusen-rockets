// The picture of a landing on the Moon: the ground, the lunar module over it and its shadow, the dust that its engine blows away, and the black sky. Places are metres east, up and south of where Eagle stands; the camera is in the middle of the scene, so that nothing far off shakes. It draws when it is told to and never by itself. three.js.
import { ACESFilmicToneMapping, AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CylinderGeometry, DirectionalLight, Group, HemisphereLight, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, OrthographicCamera, PCFShadowMap, PerspectiveCamera, PMREMGenerator, Points, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, type Texture, TextureLoader, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget } from "three";
import { LUNAR_MODULE_BUILDS } from "../model/lunarmodule.ts";
import type { Vec3 } from "../physics/vector.ts";
import { pixelRatioFor } from "../pixels.ts";
import type { Shot } from "../replay/cameras.ts";
import { drawn, drop, painted, Wardrobe } from "../replay/craft.ts";
import type { Lost } from "../replay/wreck.ts";
import type { Ground } from "./ground.ts";
import { rockMeshes } from "./rocks.ts";
import { landMesh, SUNWARD, type Uniforms, uniformsOf } from "./shader.ts";

export interface MoonOptions {
  /** Where the package's `assets` folder is served from, ending in a slash. */
  assets: string;
  /** A phone or another small or weak screen: a wider net of ground, and the craft throws no shadow on itself. */
  light: boolean;
  /** Something has come (a model, a picture) and the picture should be drawn again. */
  changed: () => void;
}

/** One moment of the landing. */
export interface Moment {
  /** The tracked point, how the craft is turned, and how far that point is over its feet. */
  at: Vec3;
  turn: readonly [number, number, number, number];
  pivot: number;
  /** The engine's power, 0 to 1. */
  power: number;
  /** How thick the dust is, 0 to 1. */
  dust: number;
  /** Seconds, for what moves by itself. */
  time: number;
  /** Where the camera stands and looks, metres from the tracked point. */
  shot: Shot;
  /** What is left of it, once it is lost. */
  lost: Lost | null;
}

/** How wide the craft's shadow picture is, metres, and in dots. */
const [CAST, CAST_WRECK, CAST_DOTS] = [22, 60, 512];
/** How bright the picture is. */
const LIGHT = 0.8;
/** The Moon's pull, for what the engine or a fall throws up. */
const PULL = 1.62;
const PARTS = LUNAR_MODULE_BUILDS[0]!.parts;
/** The engine's end over the feet of the model, metres. */
const BELL = 0.43;

/** What the hull reflects: the black sky, and the ground in the light. */
function roundabout(): Mesh<SphereGeometry, ShaderMaterial> {
  const material = new ShaderMaterial({
    side: BackSide,
    vertexShader: "varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec3 vWay; uniform vec3 uSun; void main() { vec3 way = normalize(vWay); float low = smoothstep(0.02, -0.12, way.y); float sun = smoothstep(0.985, 0.998, dot(way, uSun)); gl_FragColor = vec4(vec3(0.34, 0.32, 0.29) * low * (0.75 + 0.4 * dot(way, -uSun)) + sun * 22.0, 1.0); }",
    uniforms: { uSun: { value: SUNWARD } },
  });
  return new Mesh(new SphereGeometry(10, 32, 24), material);
}

/** The burning gas under the engine: with no air it spreads at once and hardly shows. */
function plume(): Mesh<CylinderGeometry, ShaderMaterial> {
  const shape = new CylinderGeometry(0.55, 2.6, 7, 24, 1, true).translate(0, -3.5, 0);
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: 2,
    blending: AdditiveBlending,
    uniforms: { uPower: { value: 0 } },
    vertexShader: "varying float vDown; varying vec3 vUp; varying vec3 vEye; void main() { vDown = -position.y / 7.0; vec4 at = modelViewMatrix * vec4(position, 1.0); vUp = normalize(normalMatrix * normal); vEye = normalize(-at.xyz); gl_Position = projectionMatrix * at; }",
    fragmentShader: "varying float vDown; varying vec3 vUp; varying vec3 vEye; uniform float uPower; void main() { float thin = abs(dot(normalize(vUp), normalize(vEye))); gl_FragColor = vec4(vec3(1.0, 0.72, 0.5) * uPower * 0.55 * pow(1.0 - vDown, 3.0) * thin * thin, 1.0); }",
  });
  return new Mesh(shape, material);
}

/** The light of a hard fall: bright in its middle, and gone at its rim. */
function flash(): Mesh<SphereGeometry, ShaderMaterial> {
  const material = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uBright: { value: 0 } },
    vertexShader: "varying vec3 vUp; varying vec3 vEye; void main() { vec4 at = modelViewMatrix * vec4(position, 1.0); vUp = normalMatrix * normal; vEye = -at.xyz; gl_Position = projectionMatrix * at; }",
    fragmentShader: "varying vec3 vUp; varying vec3 vEye; uniform float uBright; void main() { gl_FragColor = vec4(vec3(1.0, 0.8, 0.55) * uBright * pow(max(0.0, dot(normalize(vUp), normalize(vEye))), 4.0), 1.0); }",
  });
  return new Mesh(new SphereGeometry(1, 32, 24), material);
}

/** What a fall throws up: dust that flies in an arc and comes down again, with no air to hold it. */
function spray(): Points<BufferGeometry, ShaderMaterial> {
  const shape = new BufferGeometry();
  const many = 2600;
  shape.setAttribute("position", new BufferAttribute(Float32Array.from({ length: many * 3 }, (_, i) => Math.abs((Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1)), 3));
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uAge: { value: 0 }, uFast: { value: 0 }, uTall: { value: 1 } },
    vertexShader: `uniform float uAge, uFast, uTall; varying float vLeft;
void main() {
  float way = position.x * 6.2832;
  float fast = uFast * (0.25 + 0.75 * position.y * position.y);
  float up = mix(0.25, 1.1, position.z);
  vec3 at = vec3(sin(way) * cos(up), sin(up), cos(way) * cos(up)) * fast * uAge - vec3(0.0, ${(PULL / 2).toFixed(2)} * uAge * uAge, 0.0);
  vLeft = step(0.0, at.y) * smoothstep(0.0, 0.15, uAge);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
  gl_PointSize = uTall * (0.05 + 0.13 * position.y) / gl_Position.w;
}`,
    fragmentShader: "varying float vLeft; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (vLeft < 0.5 || r > 1.0) discard; gl_FragColor = vec4(0.42, 0.4, 0.37, 0.7 * (1.0 - r)); }",
  });
  const points = new Points(shape, material);
  points.frustumCulled = false;
  points.visible = false;
  return points;
}

export class MoonView {
  readonly canvas: HTMLCanvasElement;
  readonly moon = true;
  /** What the last picture drew, and what the graphics card holds for this view. */
  drawn = { calls: 0, triangles: 0, geometries: 0, textures: 0 };
  private renderer: WebGLRenderer;
  private options: MoonOptions;
  private scene = new Scene();
  private camera = new PerspectiveCamera(45, 1, 0.8, 60_000);
  private sun = new DirectionalLight("#fff6ea", 3 * LIGHT);
  private wardrobe: Wardrobe;
  private shared: Uniforms;
  private land: ReturnType<typeof landMesh>;
  /** The two stages: one craft until they come apart. */
  private stages = PARTS.map(() => new Group());
  private plume = plume();
  private spray = spray();
  private flash = flash();
  private shade = new WebGLRenderTarget(CAST_DOTS, CAST_DOTS, { minFilter: LinearMipmapLinearFilter, generateMipmaps: true });
  private mirror: WebGLRenderTarget;
  private shadeCamera = new OrthographicCamera(-1, 1, 1, -1, 1, 200);
  private shadeScene = new Scene();
  private black = new MeshBasicMaterial({ color: "#ffffff", side: 2 });
  private size = { width: 1, height: 1, ratio: 1 };
  private slow = 1;
  private gone = false;

  constructor(ground: Ground, options: MoonOptions) {
    this.options = options;
    const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer = renderer;
    this.canvas = renderer.domElement;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.info.autoReset = false;
    renderer.shadowMap.enabled = !options.light;
    renderer.shadowMap.type = PCFShadowMap;
    const anisotropy = Math.min(options.light ? 2 : 8, renderer.capabilities.getMaxAnisotropy());
    this.wardrobe = new Wardrobe(Math.min(4, anisotropy), options.light);

    this.shared = uniformsOf(ground);
    this.shared.uLight!.value = LIGHT;
    const load = (name: string): Texture => {
      const texture = new TextureLoader().load(`${options.assets}ground/tranquility-${name}.webp`, () => !this.gone && options.changed());
      texture.flipY = false;
      texture.anisotropy = anisotropy;
      return texture;
    };
    this.land = landMesh(this.shared, options.light, load("near"), load("middle"));
    this.uniform("uShade").value = this.shade.texture;
    this.scene.add(this.land, ...rockMeshes(ground, this.shared, this.uniform("uMiddleAt")));

    const pmrem = new PMREMGenerator(renderer);
    const around = roundabout();
    this.mirror = pmrem.fromScene(new Scene().add(around), 0.02);
    this.scene.environment = this.mirror.texture;
    this.scene.environmentIntensity = LIGHT;
    pmrem.dispose();
    around.geometry.dispose();
    around.material.dispose();
    this.sun.castShadow = !options.light;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.normalBias = 0.03;
    Object.assign(this.sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 60 });
    this.scene.add(this.sun, this.sun.target, new HemisphereLight("#000000", "#b0a899", 0.5 * LIGHT), ...this.stages, this.plume, this.spray, this.flash);
    this.dress();
  }

  private uniform = (name: string): { value: unknown } => this.land.material.uniforms[name]!;

  /** This package's own shapes at once, and NASA's model in their place when it has come. */
  private dress(): void {
    PARTS.forEach((part, i) => {
      const stage = this.stages[i]!;
      const put = ({ group }: { group: Group }): void => {
        for (const old of [...stage.children]) drop(old, this.wardrobe);
        group.position.y = part.place?.y ?? 0;
        group.traverse((node) => {
          node.castShadow = node.receiveShadow = true;
        });
        stage.add(group);
      };
      put(drawn(part.pieces(), this.wardrobe));
      void painted(`${this.options.assets}models/${part.painted!.file}`, this.wardrobe).then(
        (model) => {
          if (this.gone) return drop(model.group, this.wardrobe);
          put(model);
          this.options.changed();
        },
        () => undefined,
      );
    });
  }

  /** Fits the picture to its place on the page. */
  resize(width: number, height: number): void {
    const ratio = pixelRatioFor(width, height, globalThis.devicePixelRatio || 1) * this.slow;
    if (width === this.size.width && height === this.size.height && ratio === this.size.ratio) return;
    this.size = { width, height, ratio };
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
  }

  /** The device cannot keep up: fewer dots from now on. */
  ease(): void {
    this.slow = Math.max(0.5, this.slow * 0.8);
  }

  draw({ at, turn, pivot, power, dust, time, shot, lost }: Moment): void {
    const { renderer, camera, scene, shared, stages, sun } = this;
    renderer.info.reset();
    const eye = new Vector3(at[0] + shot.eye[0], at[1] + shot.eye[1], at[2] + shot.eye[2]);
    camera.fov = shot.fov;
    camera.aspect = this.size.width / this.size.height;
    camera.up.set(...shot.up);
    camera.lookAt(shot.look[0] - shot.eye[0], shot.look[1] - shot.eye[1], shot.look[2] - shot.eye[2]);
    camera.updateProjectionMatrix();
    (shared.uFrom!.value as Vector3).copy(eye);
    (this.uniform("uEye").value as Vector3).copy(eye);
    (this.uniform("uMiddleAt").value as { set: (x: number, y: number) => void }).set(at[0], at[2]);

    // each stage where its piece of the wreck is, or both where the craft is
    const chunks = lost?.chunks;
    stages.forEach((stage, i) => {
      const chunk = chunks && (chunks[i] ?? chunks[0]!);
      stage.quaternion.set(...(chunk ? chunk.turn : turn));
      const from = new Vector3(0, chunk ? chunk.mid + BELL : pivot, 0).applyQuaternion(stage.quaternion);
      stage.position.set(...(chunk ? chunk.at : at)).sub(from).sub(eye);
    });
    const middle = new Vector3(...at).sub(eye);
    this.plume.visible = power > 0 && !lost;
    this.plume.position.copy(stages[0]!.position).add(new Vector3(0, BELL + 0.1, 0).applyQuaternion(stages[0]!.quaternion));
    this.plume.quaternion.copy(stages[0]!.quaternion);
    this.plume.material.uniforms.uPower!.value = power;
    sun.target.position.copy(middle);
    sun.position.copy(middle).addScaledVector(SUNWARD, 30);

    this.fall(lost, eye);
    this.uniform("uTime").value = time;
    (this.uniform("uDust").value as Vector4).set(at[0], at[2], dust, 45);
    this.cast(middle, eye, chunks ? CAST_WRECK : CAST);
    renderer.render(scene, camera);
    const { render, memory } = renderer.info;
    this.drawn = { calls: render.calls, triangles: render.triangles, geometries: memory.geometries, textures: memory.textures };
  }

  /** The flash of a hard fall, gone in a moment with no air to burn in, and the dust that it throws up. */
  private fall(lost: Lost | null, eye: Vector3): void {
    const { flash, spray: points } = this;
    const burst = lost?.bursts[0];
    const age = lost && burst ? lost.t - burst.t : -1;
    flash.visible = age >= 0 && age < 0.7;
    points.visible = age >= 0;
    if (!burst || age < 0) return;
    const at = new Vector3(...burst.at).sub(eye);
    flash.position.copy(at);
    flash.scale.setScalar(2 + burst.wide * 0.4 * Math.min(1, age / 0.5));
    flash.material.uniforms.uBright!.value = 1.3 * Math.max(0, 1 - age / 0.7) ** 2;
    points.position.copy(at);
    const { uAge, uFast, uTall } = points.material.uniforms;
    uAge!.value = age;
    uFast!.value = 4 + burst.wide * 0.35;
    uTall!.value = (this.size.height * this.size.ratio) / Math.tan((this.camera.fov * Math.PI) / 360) / 2;
  }

  /** The craft as the Sun sees it: the ground takes its shadow from this picture. */
  private cast(middle: Vector3, eye: Vector3, wide: number): void {
    const { renderer, shadeCamera, shadeScene, stages, scene } = this;
    Object.assign(shadeCamera, { left: -wide / 2, right: wide / 2, top: wide / 2, bottom: -wide / 2 });
    shadeCamera.updateProjectionMatrix();
    shadeCamera.position.copy(middle).addScaledVector(SUNWARD, 100);
    shadeCamera.lookAt(middle);
    shadeCamera.updateMatrixWorld();
    shadeScene.add(...stages);
    shadeScene.overrideMaterial = this.black;
    const { shadowMap } = renderer;
    const shadows = shadowMap.enabled;
    shadowMap.enabled = false;
    renderer.setRenderTarget(this.shade);
    renderer.setClearColor("#000000", 0);
    renderer.clear();
    renderer.render(shadeScene, shadeCamera);
    renderer.setRenderTarget(null);
    renderer.setClearColor("#000000", 1);
    shadowMap.enabled = shadows;
    scene.add(...stages);
    const cast = this.uniform("uCast").value as import("three").Matrix4;
    cast.copy(shadeCamera.projectionMatrix).multiply(shadeCamera.matrixWorldInverse);
    // the ground is given in metres from Eagle, and its third number here is how far behind the craft it is
    const { elements: m } = cast;
    const from = new Vector4(-eye.x, -eye.y, -eye.z, 1);
    const [x, y] = [m[0]! * from.x + m[4]! * from.y + m[8]! * from.z + m[12]!, m[1]! * from.x + m[5]! * from.y + m[9]! * from.z + m[13]!];
    [m[12], m[13]] = [x, y];
    [m[2], m[6], m[10], m[14]] = [-SUNWARD.x, -SUNWARD.y, -SUNWARD.z, middle.dot(SUNWARD) + eye.dot(SUNWARD)];
    this.uniform("uCasts").value = wide;
  }

  dispose(): void {
    this.gone = true;
    for (const stage of this.stages) for (const part of [...stage.children]) drop(part, this.wardrobe);
    this.scene.traverse((node) => {
      if (!(node instanceof Mesh || node instanceof Points)) return;
      node.geometry.dispose();
      node.material.dispose();
    });
    for (const { value } of [...Object.values(this.shared), this.uniform("uBright"), this.uniform("uBrightWide")]) if (value && typeof value === "object" && "isTexture" in value) (value as Texture).dispose();
    this.mirror.dispose();
    this.shade.dispose();
    this.black.dispose();
    this.wardrobe.dispose();
    this.renderer.dispose();
    this.canvas.remove();
  }
}
