// The 3D view (three.js, MIT), loaded only when the element comes on screen. One canvas with one rocket, drawn three ways: the line drawing, the thick lines, and painted with true materials. Switching look
// changes materials and never the camera, so the angle stays. Moving between together, apart and one part alone is an animated move of each part, and under reduced motion it is a cut. It draws only while
// something moves, never while out of view or the tab is hidden, and settles after a while with no one touching it.
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BackSide,
  Box3,
  BufferGeometry,
  CanvasTexture,
  Color,
  type DataTexture,
  DirectionalLight,
  Euler,
  EdgesGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  LineSegments,
  LineBasicMaterial,
  MathUtils,
  Matrix4,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Points,
  PointsMaterial,
  type Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PCFSoftShadowMap,
  Quaternion,
  Raycaster,
  Scene,
  ShaderMaterial,
  SkinnedMesh,
  SphereGeometry,
  Spherical,
  SRGBColorSpace,
  type Texture,
  Timer,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { advanceSpin, movePose, spinAxis, stages, type Stage } from "./placement.ts";
import type { Built } from "../build/index.ts";
import { bellsOf, FLAME_GAP_MS, FLAME_SETTLE_MS, pickBells } from "../engines.ts";
import { dutyOf, lampFactor } from "../model/fleet/lights.ts";
import { angleAt, slideAt, type Motion, type MotionSpeed } from "../model/fleet/motion.ts";
import { slewAngle, trackAngle, trackTilt } from "../model/fleet/sunTrack.ts";
import { type Angle, directionOf, easedDistance, easeInOut, FOV_DEG, frameFor, PICTURE_H, rolledUp, scaleBarMetres, transitionReferenceDistance, turnedBy, type Vec3, type ViewChoice } from "../framing.ts";
import { fitBox } from "../fitBox.ts";
import { LOOKS, type LookName } from "../looks.ts";
import { pixelRatioFor } from "../pixels.ts";
import { dress, noiseTexture, placeSkin, skinOf } from "./surface.ts";
import { surroundings } from "./surround.ts";
import { MATERIALS, type MaterialName, type MaterialSpec } from "../model/materials.ts";
import { loadModel } from "./modelFile.ts";
import { paintGlow } from "./paint.ts";
import { skyGroupOf, skyQuery, type SkyShown } from "./solarGroups.ts";
import { assemblyOf, inspectAlong, playFrame } from "../buildPlay.ts";
import { clearArc, fitoutOf, growPart, spinUp } from "./buildArc.ts";
import { fadeFitting } from "./fittingFade.ts";
import { fitTanks } from "./fitOut.ts";
import { type FlightClock, type FlightFrame, flightBounds, frameAt } from "../flight.ts";
import { inspectAt, type InspectPlace, inspectionLayout } from "../inspect.ts";
import { turnOf } from "../model/moves.ts";
import { anglesOf, type RocketPose } from "../pose.ts";
import { berthRing, carries, grounded, swarmCount, swarmJobs } from "../swarm.ts";
import { SwarmRig } from "./swarm.ts";
import type { Spin } from "../spin.ts";
import { besideLabel } from "../beside.ts";
import { fliesInSpace } from "../rockets.ts";
import { wrapShift } from "./drift.ts";
import { GroundKit } from "./ground.ts";
import { placeNameLabels } from "./namePlace.ts";
import { plinthGroup, type Footprint } from "./plinth.ts";
import { PartPlumes, PlumeKit } from "./plumes.ts";
import { SHOWCASE_STILL, ShowcaseExhaust, type ShowcaseMount } from "./showcase.ts";
import { ShowcaseBackdrop } from "./showcaseBackdrop.ts";
import { ShowcaseImage } from "./showcaseImage.ts";
import { showcaseFrame, showcasePreset, type ShowcasePreset, wholeShowcase } from "./showcaseView.ts";
import { ThrusterLayer } from "./thrusterLayer.ts";
import { glProbe } from "./probe.ts";
import { idleStopMs } from "./idleStop.ts";
import { starField } from "./starField.ts";
import { craftJets, endQuads, type Jet, type ThrusterMode } from "../thrusters.ts";

/** The ships whose lamps turn the sun down in the Lit look. Kit modules stay in daylight. */
const NIGHT_SHIPS = new Set(["fleet-ship-01", "fleet-kyotori", "fleet-drone", "fleet-atc", "fleet-ship-03", "fleet-ship-ariake", "fleet-02", "fleet-02-original", "fleet-kaminari", "fleet-emiake", "fleet-romaryu"]);

/** Pipes, blankets and lamp housings. Below this shorter screen side they alias, so a small fleet ship draws its hull without them. Engine coils and plumes stay at every size. */
const FITTING = new Set(["pipe-steel", "blanket", "blanket-worn", "lamp-amber", "lamp-red", "lamp-blue"]);
/** Drop the fittings below this shorter side, and bring them back only above the higher one, so a slow zoom does not flicker on the line. */
const FITTING_OFF = 220;
const FITTING_ON = 260;
/** A fleet ship whose shorter side is this wide on screen is being looked into: the whole ships docked to it are worth their full detail. */
const DOCKED_FINE_SPAN = 150;

/** The fine model is due when the camera has come in, or when a page with the Earth shows the craft large. That page zooms the picture and leaves the camera where it is, so distance alone never sees a ship that fills the frame. */
export function fineDue(close: boolean, orbit: boolean, spanPx: number): boolean {
  return close || (orbit && Number.isFinite(spanPx) && spanPx >= FITTING_ON);
}

/** A label on a part: its text, where it points in the ship's own metres, the part it follows and where that part stands at rest (so the label moves with it). `number` draws a numbered disc. */
export interface ViewerMark {
  id: string;
  text: string;
  at: Vec3;
  slot: string;
  rest?: Vec3;
  numbered?: boolean;
}

/** A camera fixed to one part: where it stands, a point it looks at and what is up, in that part's own metres. */
export interface HullView {
  slot: string;
  from: Vec3;
  to: Vec3;
  up: Vec3;
  /** Its angle of view from bottom to top, in degrees. */
  fov: number;
}

export interface ViewerFocus {
  slots: readonly string[];
  target: Vec3;
  direction: Vec3;
  distance: number;
}

export interface ViewerOptions {
  compare?: HTMLElement;
  label: string;
  reducedMotion: boolean;
  /** Seconds a still view keeps drawing after the last touch. Left out, 90. */
  idleStopSeconds?: number;
  onLost: () => void;
  /** Said once, when the camera first comes near what is on screen: the page may then build the fine detail. */
  onNear?: () => void;
  /** Said when a fleet ship fills the view across (its shorter side over `DOCKED_FINE_SPAN` pixels): the page may then build the whole ships docked to it in full. Said on each such frame until it returns true. */
  onZoomedIn?: () => boolean;
  /** Where the licensed models are. */
  assets: string;
  /** Tells the page which painted parts have come in, or "" when the look is not painted. */
  onPainted: (state: string) => void;
  /** Tells the page a timeline moved. */
  onFlight?: () => void;
  /** Tells the page the view was drawn, so labels that follow a part can move with it. */
  onDraw?: () => void;
  /** A short press on a part: the slot under the pointer. */
  onSlot?: (slot: string) => void;
  /** The Earth and Moon are in the scene, at their true sizes, so a metre and a planet can share one picture. */
  orbit?: boolean;
  showcase?: boolean;
}

/** The moving parts of a fleet ship are drawn at most thirty times a second. */
const MOTION_GAP_MS = 1000 / 30;
/** Wheel steps closer together than this belong to one turn of the wheel, so a zoom that reaches its end part-way through does not hand the rest to the page. */
const WHEEL_GESTURE_MS = 300;
/** Longest a draw waits for shaders to build: a browser that never says they are ready still draws. */
const COMPILE_MS = 4000;
/** A change of craft, section or Fit eases the camera for this long, even in scale. */
const SIZE_EASE_MS = 800;

const autoRotateOf = (spin: Spin): number => (spin.seconds <= 0 ? 0 : (60 / spin.seconds) * (spin.way === "cw" ? -1 : 1));

/** A real graphics card keeps smooth edges. Software drawing spends the frame on them, and a heavy ship then misses a frame of the wait. The page's one WebGL probe says which this is. */
const smoothEdges = (): boolean => !glProbe().software;

const LINE_VERTEX = /* glsl */ `
varying vec3 vNormal;
varying vec2 vUv;
bool isPerspectiveMatrix(mat4 m) {
  return m[2][3] == -1.0;
}
#include <logdepthbuf_pars_vertex>
void main() {
  vNormal = normalize(normalMatrix * normal);
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  #include <logdepthbuf_vertex>
}`;

const LINE_FRAGMENT = /* glsl */ `
uniform vec3 edge;
uniform vec3 middle;
uniform vec3 hexColor;
uniform float hexMetres;
uniform float hexOn;
varying vec3 vNormal;
varying vec2 vUv;
#include <logdepthbuf_pars_fragment>
float hexLine(vec2 p) {
  vec2 s = vec2(1.0, 1.7320508);
  vec2 a = mod(p, s) - s * 0.5;
  vec2 b = mod(p + s * 0.5, s) - s * 0.5;
  vec2 g = dot(a, a) < dot(b, b) ? a : b;
  vec2 q = abs(g);
  return max(dot(q, s * 0.5), q.x);
}
void main() {
  #include <logdepthbuf_fragment>
  vec3 n = normalize(vNormal);
  float facing = pow(abs(n.z), 1.4);
  vec3 c = mix(edge, middle, facing);
  if (hexOn > 0.5) {
    vec2 metres = vec2(vUv.x * 28.27, vUv.y * 100.0) / hexMetres;
    float d = hexLine(metres);
    float w = fwidth(d) * 1.1;
    float line = 1.0 - smoothstep(0.5 - w, 0.5, d);
    c = mix(c, hexColor, (1.0 - line) * 0.34);
  }
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

const OUTLINE_VERTEX = /* glsl */ `
uniform float width;
uniform vec2 size;
bool isPerspectiveMatrix(mat4 m) {
  return m[2][3] == -1.0;
}
#include <logdepthbuf_pars_vertex>
void main() {
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  vec3 n = normalize(normalMatrix * normal);
  vec2 away = normalize(n.xy + vec2(1e-5));
  clip.xy += away * width * 2.0 / size * clip.w;
  gl_Position = clip;
  #include <logdepthbuf_vertex>
}`;

const OUTLINE_FRAGMENT = /* glsl */ `
uniform vec3 color;
#include <logdepthbuf_pars_fragment>
void main() {
  #include <logdepthbuf_fragment>
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}`;

interface PartView {
  slot: string;
  /** It belongs to a craft standing beside the one on screen. */
  beside: boolean;
  /** Which craft: -1 for the rocket itself, then 0, 1 for the ones beside it. */
  craft: number;
  holder: Group;
  code: Group;
  model: Group | null;
  modelFile: string | null;
  /** The licensed model has no nozzle: this package's own is drawn with it. */
  ownNozzle: boolean;
  modelState: "none" | "loading" | "ready" | "failed";
  nozzleShown: boolean;
  faces: { mesh: Mesh; name: string; hasUv: boolean }[];
  outlines: Mesh[];
  feature: LineSegments2[];
  weld: LineSegments2[];
  from: Vec3;
  to: Vec3;
  /** How it is turned at each end of a move, in degrees. */
  turnFrom: Quaternion;
  turnTo: Quaternion;
  hideAtEnd: boolean;
  /** Its flames, made the first time an engine of it is lit. */
  plumes: PartPlumes | null;
  /** What a flight turns: each moving group is a node of its own, at its pivot, with the axis it turns about (they come from the file, so the viewer holds no table of them). */
  moves: MovingGroup[];
  /** The same in the licensed model, where it has parts that turn. */
  twins: PaintedTurn[];
}

interface MovingGroup {
  id: string;
  name: string;
  group: Group;
  axis: Vector3;
  range?: readonly [number, number];
  /** The axis a folding fin steers round, before it folds. */
  shaft?: Vec3;
  face: Vector3 | null;
  tiltAxis: Vector3 | null;
  parent: Group | null;
  angle: number;
  tilt: number;
  /** Degrees round its shaft. */
  round: number;
  /** Where a pose or a flight holds it: what it goes back to when no motion turns it. */
  held: number;
  home: Vector3 | null;
}

/** A node of a licensed model that turns: its hinge comes from the file. `rest` is the angle the file has it drawn at. A strut has a `tip`, the point of the node `on` that it reaches for, and is as long as the way there. */
interface PaintedTurn {
  id: string;
  name: string;
  node: Object3D;
  axis: Vector3;
  range: readonly [number, number];
  shaft?: Vec3;
  rest: number;
  strut?: { node: Object3D; tip: Vector3 };
}

const UP = new Vector3(0, 1, 0);

/** A place's turn, in degrees about x, then y, then z. */
const standTurn = (turn: Vec3 | undefined): Quaternion => new Quaternion().setFromEuler(turn ? new Euler(MathUtils.degToRad(turn[0]), MathUtils.degToRad(turn[1]), MathUtils.degToRad(turn[2]), "ZYX") : new Euler());

/** Turns a node about its hinge, after turning it round its own shaft if it has one. */
function turnGroup(node: Object3D, axis: Vector3, angle: number, shaft?: Vec3, round = 0): void {
  node.quaternion.setFromAxisAngle(axis, MathUtils.degToRad(angle));
  if (shaft && round) node.rotateOnAxis(new Vector3(...shaft), MathUtils.degToRad(round));
}

/** The nodes of a licensed model that turn, marked so its skin stays with them. */
function twinsOf(model: Object3D): PaintedTurn[] {
  const twins: PaintedTurn[] = [];
  const struts: Object3D[] = [];
  model.traverse((node) => {
    const { id, group, axis, range, shaft, rest = 0, strut } = node.userData as { id?: string; group?: string; axis?: Vec3; range?: [number, number]; shaft?: Vec3; rest?: number; strut?: string };
    if (strut) struts.push(node);
    if (!id || !group || !axis || !range) return;
    node.userData.pivot = true;
    twins.push({ id, name: group, node, axis: new Vector3(...axis).normalize(), range, shaft, rest });
  });
  for (const node of struts) {
    node.userData.pivot = true;
    const twin = twins.find((one) => one.id === node.userData.strut);
    if (twin) twin.strut = { node, tip: new Vector3(...(node.userData.tip as Vec3)) };
  }
  return twins;
}

/** The materials of an engine's bell, in this package's own meshes. */
const NOZZLE_MATERIALS: ReadonlySet<string> = new Set(["bell", "bell-inside", "engine-metal"]);
const asVec = (v: Vector3): Vec3 => [v.x, v.y, v.z];
/** The pictures a licensed model's material may hold (the shared sky it reflects is not one of them). */
/** How brightly a painted model's glow picture shines when the lights are on. */
const MODEL_GLOW = 1.5;
/** A drone is drawn this many times life size at most, and a ship's longest side over this many metres: a saucer about a fiftieth of the ship across (Miyamoto, 380 m, gets 7.6). */
const DRONE_SCALE_MAX = 16;
const DRONE_SHIP_RATIO = 50;
/** A phone or a tablet wears the cheaper skin: its picture is small and a close hull fills all of it. */
const lightSkin = (): boolean => typeof matchMedia === "function" && matchMedia("(pointer: coarse), (max-width: 600px)").matches;
/** The strength of each light on the day side. The Sun does most of the work, so a white hull has a lit side and a shaded one. */
const DAY = { sun: 2.4, rim: 0.6, fill: 0.1, sky: 0.05, around: 0.75 };
/** Where the showroom's Sun stands: high and well to one side, so a round hull shows its roundness. */
const KEY_FROM = [5, 4.6, 2] as const;
const NO_TURN = new Quaternion();
const MODEL_PICTURES = ["map", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "emissiveMap"] as const;

export class RocketViewer {
  readonly canvas: HTMLCanvasElement;
  frames = 0;
  private holder: HTMLElement;
  private stage?: Stage;
  private craftGroups = new Map<number, Group>();
  private options: ViewerOptions;
  private renderer: WebGLRenderer;
  private environment: Texture;
  private scene = new Scene();
  private camera = new PerspectiveCamera(FOV_DEG, 3 / 4, 1, 4000);
  private root = new Group();
  private scaleMode = false;
  private scaleZoom: { from: number; to: number } | null = null;
  private ghost: { group: Group; material: LineBasicMaterial; start: number | null; timer: number } | null = null;
  private scaleBar: HTMLElement | null = null;
  private parts: PartView[] = [];
  private thrusterChoice: ThrusterMode = "off";
  private thrusters: ThrusterLayer | null = null;
  private lastThrow: Vector3 | null = null;
  private lastYaw: number | null = null;
  private built: Built | null = null;
  private look: LookName = "line";
  private show = "together";
  private sun: DirectionalLight;
  /** The fleet is lit with a shadow: its ships are big enough for one part to fall on another. A rocket is not, so it keeps the one light it has. */
  private shadows = false;
  /** Named SPX ships. The Lit look turns their sun down. A kit module stays in daylight. */
  private shipNight = false;
  private rim!: DirectionalLight;
  private fill!: DirectionalLight;
  private sky!: HemisphereLight;
  private plumes: PlumeKit;
  private showcaseExhaust: ShowcaseExhaust | null = null;
  private showcaseLook: ShowcasePreset | null = null;
  private showcaseBackdrop: ShowcaseBackdrop | null = null;
  private showcaseStars: ReturnType<typeof starField> | null = null;
  private showcaseImage: ShowcaseImage | null = null;
  private showcasePaused = false;
  private showcaseVisible = true;
  private showcaseAt = 0;
  private showcaseTime = SHOWCASE_STILL;
  private lit: { readonly [slot: string]: number } | "full" | null = null;
  /** What was lit before a flight took over the engines. */
  private litOutside: { readonly [slot: string]: number } | "full" | null = null;
  private burningNow = 0;
  /** A flame moves until then. */
  private flameUntil = 0;
  private flameDrawn = 0;
  private inTick = false;
  private clockNow: FlightClock | null = null;
  /** How the reader holds the moving parts. */
  private shipPose: RocketPose | null = null;
  private flightOn = false;
  private ground: GroundKit | null = null;
  private flightKey = "";
  private burnSlots: { view: PartView; y: number } | null = null;
  private generation = 0;
  private materialCache = new Map<string, Material>();
  /** The materials that glow, and the strength they take when fully on. */
  private glowing = new Map<MeshStandardMaterial, number>();
  /** What each glowing material does: engine glow, or a lamp. */
  private lampDuty = new Map<MeshStandardMaterial, ReturnType<typeof dutyOf>>();
  /** Materials whose glow flashes, so a new rocket can keep the pulse after the material was cached. */
  private pulseMaterials = new WeakSet<Material>();
  private glowOn = false;
  /** The Lights choice. `all` until the page says otherwise. */
  private lightsMode: "off" | "running" | "all" = "all";
  /** This rocket has a strobe or a beacon, so the view keeps a frame going. */
  private hasPulse = false;
  private lampDrawn = 0;
  /** Screen-space lamp points. Cleared with each rocket, because they are not in the material cache. */
  private lampPoints: { craft: number; material: PointsMaterial; geometry: BufferGeometry; duty: ReturnType<typeof dutyOf> }[] = [];
  /** Lamp beads gathered while a ship is loaded, then drawn as one point cloud per part. */
  private lampPending: { carrier: Group; name: string; centers: Vector3[] }[] = [];
  /** Whether the fleet ship's fittings are hidden because it is small on screen. `null` means the next draw decides. */
  private lodSmall: boolean | null = null;
  /** 1 is every fitting drawn, 0 is the small-ship hull. It moves over a fifth of a second so the switch does not pop. */
  private lodFade = 1;
  /** Whether the craft was small before it was loaded again (the same craft built finer): its first decision keeps the same line, so a reload does not bring the fittings back. */
  private lodWas: boolean | null = null;
  /** The smooth flood sheets. Cached with their material, so a new rocket reuses them. */
  private poolSheets: MeshBasicMaterial[] = [];
  private lampTexture: CanvasTexture | null = null;
  private poolTexture: CanvasTexture | null = null;
  private outlineMaterial: ShaderMaterial;
  private textures: Texture[] = [];
  /** The one picture of noise every skin reads. */
  private noise: DataTexture | null = null;
  private glow: Mesh | null = null;
  private controls: OrbitControls;
  private clock = new Timer();
  private frame = 0;
  private visible = false;
  private lastActive = performance.now();
  private needsDraw = true;
  /** The slot drawn at full strength, or null when every part is full. */
  private highlighted: string | null = null;
  private pose: { from: { target: Vector3; offset: Vector3 }; to: { target: Vector3; offset: Vector3 }; elapsed: number; clock: number; ms: number; moveParts: boolean; log: boolean; capped: boolean } | null = null;
  /** Frames taken during a log camera ease, so a test can see the move rather than a jump. */
  private easeSteps = 0;
  /** Why the view controls last moved, so Fit eases and a hand stops the ease. */
  private pendingReason = "";
  /** A painted model fading in over the coarse picture. The coarse picture stays until the fade ends. */
  private paintFades: { part: PartView; mats: { material: MeshStandardMaterial | MeshBasicMaterial; transparent: boolean; depthWrite: boolean }[]; start: number }[] = [];
  /** The painted picture has already faded in once. A later model must not start that fade again. */
  private paintedShown = false;
  private tilt = { azimuth: 0, polar: 0, applied: { azimuth: 0, polar: 0 } };
  private driven: ViewChoice | null = null;
  private drivenDirty = false;
  private lastDistance = 0;
  private resize: ResizeObserver;
  private disposed = false;
  private compiling = 0;
  private compiled = new Set<string>();
  private settled: Promise<void> = Promise.resolve();
  /** The moving parts of the ship on show, whether they move, how fast, when the show began and when a frame of it was last drawn. */
  private motions: readonly Motion[] = [];
  private motionOn = false;
  private motionSpeed: MotionSpeed = 1;
  private motionT0 = 0;
  private motionDrawn = 0;
  private arrayTrack: "on" | "off" | null = null;
  private arraysTracking = false;
  private marks: { mark: ViewerMark; el: HTMLElement }[] = [];
  private markHost: HTMLElement | null = null;
  /** The words that say what stands beside the craft: its name and length, under its foot. One for each craft named, by craft (-1 is the rocket itself). */
  private besideEls = new Map<number, HTMLElement>();
  /** Platforms under craft that fly in space, so they are not read as rockets on a pad. Not part of the camera's box. */
  private plinths: Group | null = null;
  /** The words on a plinth. The compare page sets them in the reader's language. */
  private scaleNote = "shown on the ground for scale";
  /** A floating picture has no plinth, and the names sit in a column at the top right. */
  private floating = false;
  /** The page can hide the names without rebuilding the picture. */
  private nameLabels = true;
  /** Where a thrown craft has got to, and how fast it is still going, in world metres. */
  private toss = new Map<number, { offset: Vector3; velocity: Vector3 }>();
  private grab: { craft: number; x: number; y: number; t: number; sx: number; sy: number; t0: number; burst: boolean } | null = null;
  private press: { x: number; y: number } | null = null;
  private readonly slotRay = new Raycaster();
  private swarm: SwarmRig | null = null;
  /** Drones looking over the finished ship. Zero is off. The age is seconds, and it moves only while playing. */
  private inspectCount = 0;
  private inspectPlaying = false;
  private inspectSpeed = 1;
  private inspectAge = 0;
  private inspectDrawn = 0;
  private inspectFirst: InspectPlace | null = null;
  private readonly inspectTargets = new Map<number, InspectPlace["part"]>();
  private inspectMeshes: Mesh[] | null = null;
  private progressAt: number | null = null;
  private progressFramed = false;
  /** A module that has left its mount, and how far along that separation is, from 0 to 1. */
  private leaveSlot: string | null = null;
  private leaveAt = 0;
  private leaveFramed = false;
  private progressSteps: readonly { slot: string; start: number; days: number }[] | null = null;
  private focusing = false;
  private focusNow: ViewerFocus | null = null;
  private nearSaid = false;
  private zoomedInSaid = false;
  private nearAt = 0;
  /** The compare page asked for the Earth in the scene. The depth stays logarithmic either way. */
  private orbitOn = false;
  private orbitGone: (() => void) | null = null;
  /** The fit distance, kept while a zoom pulls the camera out to a planet. The page still reads this as the fit. */
  private orbitFit = 0;
  private moonSpot = new Vector3();
  /** The Moon mesh, kept once the globe is in, so a frame does not walk the whole ship to find it. */
  private moonNode: Object3D | null = null;
  /** One corner, reused. A frame that projects a box used to allocate eight vectors, and the fleet walk draws a frame for every module. */
  private readonly corner = new Vector3();
  /** The camera on the hull that the picture is from, and the lens it is drawn with. */
  private aboard: HullView | null = null;
  private readonly lensAboard = new PerspectiveCamera(FOV_DEG, 1, 0.05, 6000);
  /** The camera looks at the craft until a marker moves this, in scene metres. */
  private pivot: [number, number, number] = [0, 0, 0];
  /** The faint paths and belts. The page turns them on and off. */
  private pathsOn = true;
  /** Which sky groups the page is showing. The Earth under the craft is not one of them. */
  private skyGroups: SkyShown = { planets: true, moons: true, dwarfs: true, belts: true, craft: true };
  private skyWhen = Date.now();
  private moveSky: ((ms: number) => void) | null = null;
  /** Seconds of the Earth's own day that pass in each real second; 0 holds it still. */
  private worldRate = 0;
  private worldAt = 0;
  private turnWorld: ((seconds: number) => number) | null = null;
  private paintSkyGroups: ((groups: SkyShown) => void) | null = null;

  constructor(holder: HTMLElement, options: ViewerOptions) {
    this.holder = holder;
    const host = holder.getRootNode();
    this.stage = host instanceof ShadowRoot && host.host instanceof HTMLElement ? stages.get(host.host) : undefined;
    if (this.stage) {
      this.stage.move = (index, dx, dy, seconds) => {
        const craft = index - 1;
        const toss = this.tossOf(craft);
        if (seconds !== undefined) {
          this.throwCraft(craft, dx, dy, seconds, true);
          return;
        }
        const pose = this.stage?.poses[index];
        if (!pose) return;
        toss.offset.set(...pose.at);
        this.shiftCraft(craft, dx, dy);
        movePose(pose, asVec(toss.offset));
        toss.offset.set(...pose.at);
        this.canvas.dataset.hit = String(craft);
        this.canvas.dataset.moves = String(Number(this.canvas.dataset.moves ?? "0") + 1);
        this.canvas.dataset.thrown = toss.offset.length().toFixed(2);
      };
      this.stage.stop = (index) => {
        this.toss.get(index - 1)?.velocity.set(0, 0, 0);
        this.canvas.dataset.drift = "0";
      };
    }
    this.options = options;
    options.compare?.addEventListener("compare-change", this.compareChanged);
    this.orbitOn = options.orbit === true;
    this.renderer = new WebGLRenderer({ antialias: smoothEdges(), alpha: true, powerPreference: "low-power", logarithmicDepthBuffer: this.orbitOn });
    this.renderer.localClippingEnabled = true;
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.shadowMap.type = PCFSoftShadowMap;
    this.canvas = this.renderer.domElement;
    if (this.orbitOn) {
      this.canvas.dataset.paths = "on";
      this.canvas.dataset.pivot = "craft";
    }
    this.canvas.className = "canvas";
    this.canvas.setAttribute("part", "canvas");
    this.canvas.tabIndex = 0;
    this.canvas.setAttribute("role", "img");
    this.canvas.setAttribute("aria-roledescription", "3D view");
    this.setLabel(options.label);
    this.canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      if (!this.disposed) this.options.onLost();
    });
    holder.appendChild(this.canvas);

    this.environment = surroundings(this.renderer, new Vector3(...KEY_FROM));
    this.scene.environment = this.environment;
    this.scene.environmentIntensity = DAY.around;
    const key = new DirectionalLight("#fff6e6", DAY.sun);
    key.position.set(...KEY_FROM);
    this.sun = key;
    const rim = new DirectionalLight("#cfe2ff", DAY.rim);
    rim.position.set(-4, 1, -5);
    this.rim = rim;
    const low = new DirectionalLight("#ffffff", DAY.fill);
    low.position.set(1, -4, 2);
    this.fill = low;
    const hemi = new HemisphereLight("#d7e6ff", "#22252b", DAY.sky);
    this.sky = hemi;
    this.plumes = new PlumeKit();
    this.scene.add(key, key.target, rim, low, hemi, this.plumes.light, this.root);

    this.outlineMaterial = new ShaderMaterial({
      vertexShader: OUTLINE_VERTEX,
      fragmentShader: OUTLINE_FRAGMENT,
      side: BackSide,
      uniforms: { width: { value: 1 }, size: { value: new Vector2(1, 1) }, color: { value: new Color("#8fa1b8") } },
    });

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.enableZoom = false;
    this.controls.rotateSpeed = 0.7;
    this.controls.minPolarAngle = 0.04;
    this.controls.maxPolarAngle = Math.PI - 0.04;
    this.canvas.style.touchAction = "pan-y";
    this.controls.addEventListener("start", () => this.touched());
    this.controls.addEventListener("change", () => this.wake());
    this.canvas.addEventListener("wheel", this.onWheel, { passive: false });
    this.canvas.addEventListener(
      "pointerdown",
      (event) => {
        this.canvas.focus(Object.assign({ preventScroll: true }, { focusVisible: false }));
        this.press = { x: event.clientX, y: event.clientY };
        if (!this.stage) this.grabCraft(event);
      },
      true,
    );
    this.canvas.addEventListener("pointermove", (event) => {
      this.pullCraft(event);
      if (!this.grab) this.nameUnder(event);
    });
    this.canvas.addEventListener("pointerup", (event) => {
      this.releaseCraft(event);
      this.pickSlot(event);
    });
    this.canvas.addEventListener("pointercancel", (event) => this.releaseCraft(event));
    this.canvas.addEventListener("dblclick", () => {
      if (!this.driven) this.setAngle(this.homeAngle, true);
    });
    this.canvas.addEventListener("keydown", (event) => this.key(event));
    document.addEventListener("visibilitychange", this.onVisibility);
    document.addEventListener("keydown", this.onSpace);
    document.addEventListener("keyup", this.onSpace);
    this.resize = new ResizeObserver(() => this.fit());
    this.resize.observe(holder);
    this.fit();
  }

  private homeAngle: Angle | null = { az: 32, el: 9 };

  private get homeDirection(): Angle {
    return this.homeAngle ?? this.showcaseLook?.shot(this.camera.aspect).angle ?? { az: 32, el: 9 };
  }

  setLabel(label: string): void {
    this.canvas.setAttribute("aria-label", `3D view of ${label}. Drag or use the arrow keys to turn it and the wheel to zoom; double-click or Home puts it back.`);
  }

  /** The words on the plinth under a craft that flies in space. Empty falls back to the English. */
  setScaleNote(text: string | null): void {
    const next = text?.trim() ? text : "shown on the ground for scale";
    if (next === this.scaleNote) return;
    this.scaleNote = next;
    this.wake();
  }

  private offScreen = "";

  /** The words added to a floating name when that craft is outside the frame. Empty adds nothing. */
  setOffScreen(text: string | null): void {
    const next = text?.trim() ?? "";
    if (next === this.offScreen) return;
    this.offScreen = next;
    this.wake();
  }

  /** The direction towards the Sun, in the craft's own frame, when a page gives one; null keeps the showroom light. */
  private sunFrom: Vector3 | null = null;

  /** One light from the Sun's real direction, as in space: the far side dark, with at most a faint fill. Null puts the showroom light back. */
  setSun(direction: readonly [number, number, number] | null): void {
    const before = this.sunFrom;
    this.sunFrom = direction ? new Vector3(...direction) : null;
    this.canvas.dataset.sun = this.sunFrom ? "on" : "off";
    if (before === this.sunFrom || (before && this.sunFrom && before.equals(this.sunFrom))) return;
    this.nightSide();
    this.aimKey();
    // A new direction on every draw would keep resetting the drive's clock.
    if (!this.arraysTracking || (!this.sunFrom && !this.showcaseLook && this.arrayTrack !== "on")) this.stepMotion(performance.now(), true);
    this.wake();
  }

  /** Holds array drives, or lets them follow the active key light even in the showroom. */
  setArrayTrack(choice: "on" | "off" | null): void {
    if (choice === this.arrayTrack) return;
    this.arrayTrack = choice;
    this.stepMotion(performance.now(), true);
    this.wake();
  }

  /** The key light comes from the Sun when there is one, else from the showroom's upper front. */
  private keyDirection(): Vector3 {
    return (this.showcaseLook ? new Vector3(...this.showcaseLook.sun) : this.sunFrom ?? new Vector3(...KEY_FROM)).clone().normalize();
  }

  private aimKey(): void {
    if (this.shadows && this.built) {
      this.fitShadow();
      return;
    }
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.keyDirection(), 7);
    this.sun.target.updateMatrixWorld();
  }

  /** Open space lets a craft leave the frame. Wrap, the older float, brings it back on the other side. */
  private edgesOpen = false;

  setEdges(open: boolean): void {
    this.edgesOpen = open;
    this.canvas.dataset.edges = open ? "open" : "wrap";
  }

  /** Shows or hides the Earth and the Moon. The stars stay, because they are the only backdrop. */
  setOrbit(on: boolean): void {
    this.orbitOn = on;
    this.scene.background = on ? new Color("#000108") : null;
    const world = this.scene.getObjectByName("orbit-world");
    if (world) world.visible = on;
    else if (on || this.options.orbit) this.mountOrbit();
    this.canvas.dataset.globe = on ? "earth" : "off";
    if (!on) delete this.canvas.dataset.earth;
    this.wake();
  }

  /** Moves the camera's pivot onto a body, or back to the craft when `at` is null. */
  setPivot(at: readonly [number, number, number] | null, label = "craft"): void {
    this.pivot = at ? [at[0], at[1], at[2]] : [0, 0, 0];
    this.canvas.dataset.pivot = label;
    if (this.driven) this.syncDriven();
    else this.wake();
  }

  /** Shows or hides the faint paths and the two belts. */
  setPaths(on: boolean): void {
    this.pathsOn = on;
    this.canvas.dataset.paths = on ? "on" : "off";
    this.showSketch();
    this.wake();
  }

  /** Shows or hides each sky group. The craft marks are the page's; this only remembers that choice on the canvas. */
  setGroups(groups: SkyShown): void {
    this.skyGroups = groups;
    this.canvas.dataset.groups = skyQuery(groups) ?? "all";
    this.paintSkyGroups?.(groups);
    this.showSketch();
    this.wake();
  }

  /** How long a still view keeps drawing after the last touch, in seconds. Left out, 90. */
  setIdleStop(seconds: number | undefined): void {
    this.options.idleStopSeconds = seconds;
  }

  /** Looks from a camera fixed to a part, which goes where the part goes and stays as it is however the view from outside is turned. Null, or a part that is not in the picture, looks from outside. */
  setAboard(view: HullView | null): void {
    this.aboard = view;
    this.needsDraw = true;
    this.wake();
  }

  /** The camera to draw with: the one on the hull while its part is in the picture. */
  private eye(): PerspectiveCamera {
    const { aboard, lensAboard: lens } = this;
    const holder = this.parts.find((part) => !part.beside && part.slot === aboard?.slot)?.holder;
    const on = Boolean(aboard && holder?.visible);
    this.canvas.toggleAttribute("data-aboard", on);
    if (!aboard || !holder || !on) return this.camera;
    holder.updateWorldMatrix(true, false);
    lens.position.set(...aboard.from).applyMatrix4(holder.matrixWorld);
    lens.up.set(...aboard.up).transformDirection(holder.matrixWorld);
    lens.lookAt(new Vector3(...aboard.to).applyMatrix4(holder.matrixWorld));
    lens.fov = aboard.fov;
    lens.aspect = this.camera.aspect;
    lens.updateProjectionMatrix();
    return lens;
  }

  /** How fast the Earth under the craft turns: seconds of its own day for each real second. 0 holds it still, and so does a reader who prefers less motion. */
  setWorldTurn(rate: number): void {
    this.worldRate = Number.isFinite(rate) ? rate : 0;
    this.worldAt = 0;
    this.wake();
  }

  /** Puts the Moon, the major moons and the belts at `ms`. */
  setWhen(ms: number): void {
    if (!Number.isFinite(ms)) return;
    this.skyWhen = ms;
    this.moveSky?.(ms);
    this.wake();
  }

  private showSketch(): void {
    const sketch = this.scene.getObjectByName("solar-sketch");
    if (!sketch) return;
    const away = Math.hypot(this.pivot[0], this.pivot[1], this.pivot[2]);
    const reach = this.orbitFit / Math.max(this.driven?.zoom ?? 1, 1e-8);
    const far = reach > 30_000_000 || away > 30_000_000;
    const belts = this.skyGroups.belts && far;
    let anyPath = false;
    for (const child of sketch.children) {
      if (child.name === "asteroids" || child.name === "kuiper") {
        child.visible = belts;
        continue;
      }
      const id = child.name.startsWith("orbit-") ? child.name.slice("orbit-".length) : "";
      const group = skyGroupOf(id);
      const on = this.pathsOn && far && (group ? this.skyGroups[group] : true);
      child.visible = on;
      if (on) anyPath = true;
    }
    sketch.visible = belts || anyPath;
  }

  /** Brings the globe in once. A page that never asks never loads it. */
  private mountOrbit(): void {
    if (this.orbitGone || this.scene.getObjectByName("orbit-world")) return;
    this.orbitGone = () => undefined;
    void import("./orbitWorld.ts").then(({ applySolarGroups, moveOrbit, orbitWorld, turnOrbit }) => {
      if (this.disposed) return;
      const world = orbitWorld(() => {
        this.canvas.dataset.earth = "painted";
        this.wake();
      }, this.skyWhen);
      world.group.visible = this.orbitOn;
      this.scene.add(world.group);
      this.moonNode = world.group.getObjectByName("moon") ?? null;
      this.orbitGone = world.dispose;
      this.moveSky = (ms: number) => moveOrbit(world.group, ms);
      this.turnWorld = (seconds: number) => turnOrbit(world.group, seconds);
      this.paintSkyGroups = (groups) => applySolarGroups(world.group, groups);
      this.paintSkyGroups(this.skyGroups);
      this.canvas.dataset.globe = this.orbitOn ? "earth" : "off";
      this.showSketch();
      this.wake();
    }).catch(() => undefined);
  }

  /** Floating leaves the plinth out and stacks the names at the top right. */
  setFloating(on: boolean): void {
    const changed = this.floating !== on;
    this.floating = on;
    this.canvas.dataset.float = on ? "on" : "off";
    this.canvas.style.touchAction = on ? "none" : "pan-y";
    if (!on) this.stopToss();
    if (!changed) return;
    if (this.built) this.fitPlinths();
    this.placeBeside();
    this.wake();
  }

  /** One part at full strength and the rest dimmed. Null or "" draws every part full, and asks for one frame. */
  highlight(slot: string | null): void {
    const picked = slot || null;
    if (this.highlighted === picked) return;
    this.highlighted = picked;
    for (const part of this.parts) {
      const dim = Boolean(picked) && part.slot !== picked;
      part.holder.traverse((node) => {
        const mesh = node as Mesh;
        const current = mesh.material;
        if (!current) return;
        const list = Array.isArray(current) ? current : [current];
        const next = list.map((one) => {
          const material = one.userData.highlightCopy ? one : one.clone();
          if (!material.userData.ownOpacity) material.userData.ownOpacity = { opacity: one.opacity, transparent: one.transparent, depthWrite: one.depthWrite };
          material.userData.highlightCopy = true;
          const own = material.userData.ownOpacity as { opacity: number; transparent: boolean; depthWrite: boolean };
          material.transparent = dim || own.transparent;
          material.opacity = dim ? own.opacity * 0.28 : own.opacity;
          material.depthWrite = dim ? false : own.depthWrite;
          material.needsUpdate = true;
          return material;
        });
        mesh.material = Array.isArray(current) ? next : next[0];
      });
    }
    this.wake();
  }

  /** Hides or shows the names on the picture. The model stays as it is. */
  setNameLabels(on: boolean): void {
    if (this.nameLabels === on) return;
    this.nameLabels = on;
    this.placeBeside();
    this.wake();
  }

  /** Loads a rocket and shows it. The camera's angle stays when a rocket is already showing. */
  async load(built: Built, show: string, look: LookName, angle: Angle | null): Promise<void> {
    this.hasPulse = false;
    const generation = ++this.generation;
    const bytes = built.glb().bytes;
    const gltf = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer, "");
    if (this.disposed || generation !== this.generation) {
      this.dropParsed(gltf.scene);
      return;
    }
    const old = this.built;
    const craftChanged = Boolean(old && (old.report.variant?.rocket !== built.report.variant?.rocket || old.report.variant?.id !== built.report.variant?.id));
    const lastParts = craftChanged ? [] : this.parts;
    if (this.scaleMode && craftChanged) this.makeGhost();
    this.paintFades = [];
    this.disposeParts();
    this.root.clear();
    this.compareKey = "";
    this.freeFit = 0;
    this.costDirty = true;
    this.craftGroups.clear();
    this.parts = [];
    for (const lamp of this.lampPoints) {
      lamp.material.dispose();
      lamp.geometry.dispose();
    }
    this.lampPoints = [];
    this.lampPending = [];
    this.lodWas = craftChanged ? null : this.lodSmall;
    this.lodSmall = null;
    this.toss.clear();
    this.grab = null;
    this.built = built;
    this.show = show;
    this.shadows = built.parts.some((part) => part.record.rocket.startsWith("fleet-"));
    this.shipNight = built.parts.some((part) => NIGHT_SHIPS.has(part.record.rocket));
    this.renderer.shadowMap.enabled = this.shadows;
    this.sun.castShadow = this.shadows;
    const places = built.placesOf(show);
    for (const part of [...built.parts, ...built.beside]) {
      const source = gltf.scene.getObjectByName(part.slot);
      if (!source) continue;
      const holder = new Group();
      holder.name = part.slot;
      holder.userData.craft = part.craft ?? -1;
      const code = new Group();
      holder.add(code);
      const view: PartView = {
        slot: part.slot,
        beside: built.beside.includes(part),
        craft: part.craft ?? -1,
        holder,
        code,
        model: null,
        // the stack beside it is this package's own paint in every look: a licensed model shows only with its credit, which is the craft's
        modelFile: built.beside.includes(part) ? null : (part.record.painted?.file ?? null),
        ownNozzle: !built.beside.includes(part) && Boolean(part.record.painted?.ownNozzle),
        modelState: "none",
        nozzleShown: false,
        faces: [],
        outlines: [],
        feature: [],
        weld: [],
        from: [0, 0, 0],
        to: [0, 0, 0],
        turnFrom: new Quaternion(),
        turnTo: new Quaternion(),
        hideAtEnd: false,
        plumes: null,
        moves: [],
        twins: [],
      };
      this.takeMeshes(source, code, view);
      const samePart = old?.parts.find((one) => one.slot === part.slot)?.record.id === part.record.id;
      const lastMoves = samePart ? lastParts.find((one) => one.slot === part.slot && !one.beside)?.moves : undefined;
      const parentNames = new Map<Group, string>();
      for (const node of source.children.slice(1)) {
        const axis = node.userData.axis as number[] | undefined;
        if (!axis) continue;
        const group = new Group();
        group.name = node.name;
        group.position.copy(node.position);
        group.userData.pivot = true;
        code.add(group);
        this.takeMeshes(node, group, view);
        const axisVector = new Vector3(axis[0], axis[1], axis[2]).normalize();
        const rawFace = node.userData.face as number[] | undefined;
        const face = rawFace ? new Vector3(rawFace[0], rawFace[1], rawFace[2]).normalize() : null;
        const parent = node.userData.parent as string | undefined;
        if (parent) parentNames.set(group, parent);
        const tiltAxis = face && !parent ? face.clone().cross(axisVector).normalize() : null;
        const prior = face ? lastMoves?.find((one) => one.group.name === node.name) : undefined;
        const { group: name, range, shaft } = node.userData as { group: string; range?: [number, number]; shaft?: Vec3 };
        const move: MovingGroup = { id: `${name}~${view.moves.filter((one) => one.name === name).length}`, name, group, axis: axisVector, range, shaft, face, tiltAxis, parent: null, angle: prior?.angle ?? 0, tilt: prior?.tilt ?? 0, round: 0, held: 0, home: null };
        view.moves.push(move);
      }
      if (this.shipPose) this.turnMoves(view);
      // The packed nodes are siblings, with pivots in the part's frame. A petal's gimbal rides the disc joint.
      for (const move of view.moves) {
        const name = parentNames.get(move.group);
        if (!name) continue;
        const parent = view.moves.find((one) => one.name === name && !parentNames.has(one.group));
        if (!parent) continue;
        move.parent = parent.group;
        move.group.position.sub(parent.group.position);
        parent.group.add(move.group);
      }
      for (const move of view.moves) {
        if (move.angle) move.group.quaternion.setFromAxisAngle(move.axis, MathUtils.degToRad(move.angle));
        if (move.tiltAxis && move.tilt) move.group.rotateOnAxis(move.tiltAxis, MathUtils.degToRad(move.tilt));
      }
      const place = places.find((p) => p.slot === part.slot);
      holder.position.set(...(place?.at ?? [0, 0, 0]));
      holder.quaternion.copy(standTurn(place?.turn));
      holder.visible = place?.shown ?? false;
      if (this.stage) {
        let group = this.craftGroups.get(view.craft);
        if (!group) {
          group = new Group();
          this.craftGroups.set(view.craft, group);
          this.root.add(group);
        }
        group.add(holder);
      } else this.root.add(holder);
      this.parts.push(view);
    }
    if (this.shipPose) this.noteTurned();
    this.flushLamps();
    this.addGlow();
    this.stepMotion(performance.now(), true);
    this.fitShadow();
    this.setLook(look);
    if (craftChanged && !this.options.reducedMotion) {
      this.homeAngle = this.showcaseLook ? angle : angle ?? this.currentAngle();
      const framing = this.framingFor(this.homeAngle);
      // true scale steps back and zooms in, so the new craft is the old size on screen and still in front of the near plane. Every other page keeps the camera where it is.
      if (this.scaleMode) {
        const offset = this.camera.position.clone().sub(this.controls.target);
        const oldDistance = Math.max(0.05, offset.length());
        const reference = transitionReferenceDistance(oldDistance, framing.distance);
        const zoom = this.camera.zoom;
        this.camera.position.copy(this.controls.target).add(offset.setLength(reference));
        this.scaleZoom = { from: Math.max(1e-4, zoom * reference / oldDistance), to: Math.max(1e-4, zoom) };
        this.camera.zoom = this.scaleZoom.from;
        this.camera.updateProjectionMatrix();
      } else this.scaleZoom = null;
      // a hitch while the next craft is built must not skip the ease. True scale keeps real time, so its far zoom does not linger.
      this.startPose(framing, SIZE_EASE_MS, false, true, !this.scaleMode);
      // The painted picture waits until the model is the thing on the canvas, then fades in once. Fading the coarse picture in first, and again when the model arrives, is the dip.
      if (look === "painted") this.paintedShown = false;
      else this.fadeCraft();
    } else if (!this.pose) this.frameTo(this.showcaseLook ? angle : angle ?? this.currentAngle(), false);
    if (this.clockNow) {
      this.flightKey = "";
      this.flightOn = false;
      this.setFlight(this.clockNow);
    }
    this.mountThrusters();
    this.canvas.dataset.ready = "true";
    this.canvas.dataset.parts = this.parts.filter((part) => !part.beside).map((part) => part.slot).join(" ");
    this.canvas.dataset.beside = built.beside.length ? "on" : "off";
    this.applyProgress();
    this.fitPlinths();
    this.drivenDirty = this.driven !== null;
    this.wake();
    await this.settled;
  }

  setScaleMode(on: boolean): void {
    this.scaleMode = on;
    this.canvas.dataset.scale = on ? "true" : "false";
    if (!on) {
      this.scaleZoom = null;
      this.lens();
      this.clearGhost();
      this.scaleBar?.remove();
      this.scaleBar = null;
    } else if (!this.scaleBar) {
      const bar = document.createElement("div");
      bar.dataset.testid = "scale-bar";
      bar.style.cssText = "position:absolute;left:16px;bottom:16px;color:#fff;font:12px system-ui;text-shadow:0 1px 3px #000;pointer-events:none;border-bottom:2px solid currentColor;text-align:center";
      this.holder.append(bar);
      this.scaleBar = bar;
    }
    this.updateScaleBar();
    this.wake();
  }

  private clearGhost(): void {
    if (!this.ghost) return;
    window.clearTimeout(this.ghost.timer);
    this.ghost.group.traverse((node) => { if (node instanceof LineSegments) node.geometry.dispose(); });
    this.ghost.material.dispose();
    this.ghost.group.removeFromParent();
    this.ghost = null;
    this.canvas.dataset.ghost = "off";
  }

  private makeGhost(): void {
    this.clearGhost();
    if (!this.built) return;
    const oldBounds = this.built.boundsOf("together");
    const group = new Group();
    const material = new LineBasicMaterial({ color: 0xaec8dc, transparent: true, opacity: 0.65, depthWrite: false, depthTest: false });
    this.root.updateMatrixWorld(true);
    for (const part of this.parts) {
      if (part.beside || !part.holder.visible) continue;
      for (const { mesh } of part.faces) {
        const line = new LineSegments(new EdgesGeometry(mesh.geometry, 25), material);
        line.applyMatrix4(mesh.matrixWorld);
        group.add(line);
      }
    }
    group.position.x = -(oldBounds.max[0] - oldBounds.min[0]) - 5;
    this.scene.add(group);
    // The fade also ends from the frame loop. A timer ends it even when that loop does not get another frame, which is what left the third cycle on in WebKit.
    const timer = window.setTimeout(() => this.clearGhost(), 2000);
    this.ghost = { group, material, start: null, timer };
    this.canvas.dataset.ghost = "on";
  }

  private updateScaleBar(): void {
    if (!this.scaleBar) return;
    const metresPerPixel = 2 * this.camera.position.distanceTo(this.controls.target) * Math.tan(MathUtils.degToRad(FOV_DEG / 2)) / (Math.max(1, this.holder.clientHeight) * this.camera.zoom);
    const metres = scaleBarMetres(metresPerPixel, this.holder.clientWidth);
    this.scaleBar.style.width = `${metres / metresPerPixel}px`;
    this.scaleBar.textContent = metres === 1000 ? "1 km" : `${metres} m`;
  }

  /** Moves the parts from the packed nodes into `into`, keeping each mesh's own placement. */
  private takeMeshes(source: Object3D, into: Group, view: PartView): void {
    const box = source.children[0];
    if (!box) return;
    const carrier = new Group();
    carrier.userData.craft = view.craft;
    carrier.position.copy(box.position);
    carrier.scale.copy(box.scale);
    into.add(carrier);
    const meshes: Object3D[] = [];
    box.traverse((node) => {
      if (node instanceof Mesh || node instanceof LineSegments) meshes.push(node);
    });
    for (const node of meshes) {
      if (node instanceof LineSegments) {
        const named = (node.material as Material).name;
        const fat = this.fatLines(node);
        carrier.add(fat);
        (named === "line-feature" ? view.feature : view.weld).push(fat);
      } else if (node instanceof Mesh) {
        const name = (node.material as Material).name;
        if (name.startsWith("halo-")) {
          this.addLampPoint(carrier, node.geometry, name);
          continue;
        }
        if (name === "light-pool") stampPoolUv(node.geometry);
        const mesh = new Mesh(node.geometry);
        mesh.name = name;
        if (name === "light-pool") mesh.renderOrder = 3;
        mesh.castShadow = this.shadows && !(name in MATERIALS && "opacity" in MATERIALS[name as MaterialName]);
        mesh.receiveShadow = this.shadows;
        carrier.add(mesh);
        view.faces.push({ mesh, name, hasUv: Boolean(node.geometry.getAttribute("uv")) });
        if (name === "light-pool") continue;
        const outline = new Mesh(node.geometry, this.outlineMaterial);
        outline.name = "outline";
        carrier.add(outline);
        view.outlines.push(outline);
      }
    }
  }

  /** Lines of a set width in pixels, whatever the distance. */
  private fatLines(node: LineSegments): LineSegments2 {
    const position = node.geometry.getAttribute("position");
    const index = node.geometry.getIndex();
    const pairs = new Float32Array((index ? index.count : position.count) * 3);
    for (let i = 0; i < (index ? index.count : position.count); i++) {
      const v = index ? index.getX(i) : i;
      pairs[i * 3] = position.getX(v);
      pairs[i * 3 + 1] = position.getY(v);
      pairs[i * 3 + 2] = position.getZ(v);
    }
    const geometry = new LineSegmentsGeometry();
    geometry.setPositions(pairs);
    // the packed line never joins the scene; its geometry would stay after the ship is left
    node.geometry.dispose();
    const fat = new LineSegments2(geometry, new LineMaterial({ color: 0x8fa1b8, linewidth: 1, transparent: true }));
    fat.computeLineDistances();
    return fat;
  }

  /** The drawing's own colours for a material in a line look: a body that darkens to its edges, as the drawing's gradient does. */
  private lineMaterial(name: string, look: LookName, hasUv: boolean): Material {
    const key = `${look}/${name}/${hasUv}`;
    const known = this.materialCache.get(key);
    if (known) return known;
    const fill = (name in MATERIALS ? MATERIALS[name as MaterialName].fill : "metal") as keyof (typeof LOOKS)[LookName]["fills"];
    const [edge, middle] = LOOKS[look].fills[fill];
    const made = new ShaderMaterial({
      vertexShader: LINE_VERTEX,
      fragmentShader: LINE_FRAGMENT,
      side: DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1.5,
      polygonOffsetUnits: 2,
      uniforms: {
        edge: { value: new Color(edge) },
        middle: { value: new Color(middle) },
        hexColor: { value: new Color(LOOKS[look].line) },
        hexOn: { value: name === "tile" && hasUv ? 1 : 0 },
        hexMetres: { value: 1 },
      },
    });
    this.materialCache.set(key, made);
    return made;
  }

  /** True materials: a stainless hull with its panels, black tiles, dark bells. */
  private paintedMaterial(name: string, hasUv: boolean, craft = -1): Material {
    const lights = this.stage?.poses[craft + 1]?.lights;
    const key = `painted/${name}/${hasUv}${lights ? `/${lights}` : ""}`;
    const known = this.materialCache.get(key);
    if (known) {
      if (this.pulseMaterials.has(known)) this.hasPulse = true;
      return known;
    }
    if (name === "light-pool") {
      const sheet = new MeshBasicMaterial({ name, map: this.poolWash(), color: "#fff4dc", transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
      sheet.userData.lights = lights;
      this.poolSheets.push(sheet);
      this.materialCache.set(key, sheet);
      return sheet;
    }
    const spec: MaterialSpec = name in MATERIALS ? MATERIALS[name as MaterialName] : MATERIALS.steel;
    const made = new MeshStandardMaterial({ color: spec.color, metalness: spec.metal, roughness: spec.rough, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    this.wearSkin(made, name, hasUv);
    if (spec.opacity !== undefined) {
      made.transparent = true;
      made.opacity = spec.opacity;
      made.depthWrite = false;
    }
    if (spec.glow) {
      const duty = dutyOf(name);
      made.emissive.set(spec.glowColor ?? spec.color);
      made.emissiveIntensity = this.lampStrength(duty, spec.glow, 0);
      made.userData.lights = lights;
      this.glowing.set(made, spec.glow);
      this.lampDuty.set(made, duty);
      if (name.startsWith("light-pool") || name.startsWith("halo-")) {
        made.userData.pool = true;
        made.userData.poolOpacity = spec.opacity ?? 0.42;
      }
      if (duty === "flash" || duty === "beacon") {
        this.hasPulse = true;
        this.pulseMaterials.add(made);
      }
    }
    this.materialCache.set(key, made);
    return made;
  }

  /** Dresses a material in the skin of its name: ring welds, tiles, waves in the sheet, soot. */
  private wearSkin(material: MeshStandardMaterial, name: string, hasUv: boolean): void {
    const skin = skinOf(name, hasUv);
    if (!skin) return;
    if (!this.noise) {
      this.noise = noiseTexture(Math.min(4, this.renderer.capabilities.getMaxAnisotropy()));
      this.textures.push(this.noise);
    }
    if (skin.ring && name === "steel") material.color.set(MATERIALS["steel-seamed"].color);
    dress(material, skin, this.noise, lightSkin(), (MATERIALS[name as MaterialName] as MaterialSpec | undefined)?.paint);
  }

  /** Tells each point of a dressed shape where it stands on its part. A flap's own swing is left out, so its skin stays with it. */
  private placeFace(mesh: Mesh, holder: Object3D): void {
    const toPart = new Matrix4();
    const step = new Matrix4();
    // where a mesh follows its hinges, its corners stand by the first of them, which stays still
    if (mesh instanceof SkinnedMesh) toPart.copy(mesh.skeleton.boneInverses[0]);
    for (let node: Object3D | null = mesh instanceof SkinnedMesh ? mesh.skeleton.bones[0] : mesh; node && node !== holder; node = node.parent) toPart.premultiply(step.compose(node.position, node.userData.pivot ? NO_TURN : node.quaternion, node.scale));
    placeSkin(mesh, toPart);
  }

  /** One of the three looks. The camera does not move. */
  setLook(look: LookName): void {
    this.look = look;
    this.lineCraft = this.options.compare?.dataset.line ?? "";
    this.costDirty = true;
    const spec = LOOKS[look];
    const painted = look === "painted";
    (this.outlineMaterial.uniforms.color.value as Color).set(spec.line);
    this.outlineMaterial.uniforms.width.value = spec.outlinePx * this.renderer.getPixelRatio();
    for (const part of this.parts) {
      const finish = this.stage?.poses[part.craft + 1]?.look ?? look;
      const style = this.isLine(part) ? "line" : finish;
      const painted = style === "painted";
      const spec = LOOKS[style];
      if (painted) for (const { mesh, name, hasUv } of part.faces) if (skinOf(name, hasUv)) this.placeFace(mesh, part.holder);
      for (const { mesh, name, hasUv } of part.faces) mesh.material = painted ? this.paintedMaterial(name, hasUv, part.craft) : this.lineMaterial(name, style, hasUv);
      for (const outline of part.outlines) {
        outline.visible = !painted;
        if (this.stage) outline.onBeforeRender = () => {
          (this.outlineMaterial.uniforms.color.value as Color).set(spec.line);
          this.outlineMaterial.uniforms.width.value = spec.outlinePx * this.renderer.getPixelRatio();
          this.outlineMaterial.uniformsNeedUpdate = true;
        };
      }
      for (const lines of part.feature) {
        const material = lines.material as LineMaterial;
        material.color.set(painted ? "#2b2e33" : spec.line);
        material.linewidth = spec.featurePx;
        material.opacity = painted ? 0.5 : 1;
        material.alphaToCoverage = false;
      }
      // the painted skin draws a steel hull's ring welds itself, so the drawing's own lines stand down there. A flap that moves keeps the lines of its ribs
      const ringed = painted && part.faces.some(({ name, hasUv }) => skinOf(name, hasUv)?.ring);
      for (const lines of part.weld) {
        const material = lines.material as LineMaterial;
        material.visible = !ringed || lines.parent?.parent !== part.code;
        material.color.set(painted ? "#2b2e33" : spec.line);
        material.linewidth = spec.weldPx;
        material.opacity = spec.weldOpacity;
      }
      this.useModel(part, painted);
    }
    if (this.glow) this.glow.visible = !painted;
    this.canvas.dataset.look = look;
    this.plumes.setLook(painted);
    this.syncShowcase();
    this.relight();
    // "painted" is said when its shaders are built, so a reader who waits for it finds the next frame ready to draw
    if (look === "painted") void this.prepare(false).then(() => this.reportPainted());
    else {
      this.reportPainted();
      void this.prepare(false);
    }
    this.wake();
  }

  /** Builds the shaders a look needs beside the page's own work, where the browser can build them in parallel (KHR_parallel_shader_compile), and holds the next draw until they are in, so the page keeps answering while a look is first built. The last picture stays up meanwhile. A model that comes in later builds its own. */
  private prepare(force: boolean): Promise<void> {
    // without the browser's parallel compile (software drawing has none) compileAsync is no different from the first draw's own build, so nothing waits
    if (this.disposed || !this.renderer.extensions.has("KHR_parallel_shader_compile") || (!force && this.compiled.has(this.look))) return Promise.resolve();
    this.compiled.add(this.look);
    this.compiling++;
    let timer = 0;
    const late = new Promise<void>((resolve) => {
      timer = window.setTimeout(resolve, COMPILE_MS);
    });
    const built = this.renderer.compileAsync(this.scene, this.camera).then(() => undefined);
    const wait = Promise.race([built, late])
      .catch(() => undefined)
      .finally(() => {
        window.clearTimeout(timer);
        this.compiling--;
        if (!this.disposed) this.wake();
      });
    this.settled = Promise.all([this.settled, wait]).then(() => undefined);
    return wait;
  }

  /** The moving parts of the ship: what each named group does and whether it does it now. Off, or under reduced motion, every part stands at rest and the view draws nothing for them. */
  setMotion(motions: readonly Motion[], on: boolean, speed: MotionSpeed): void {
    const was = this.motionOn;
    this.motions = motions;
    this.motionOn = on && motions.length > 0 && !this.options.reducedMotion;
    this.motionSpeed = speed;
    if (this.motionOn && !was) this.motionT0 = performance.now();
    this.stepMotion(performance.now(), true);
    this.wake();
  }

  /** Holds the moving parts at the angles of a pose, over whatever flight runs, or lets them go. */
  setPose(pose: RocketPose | null): void {
    if (!pose && !this.shipPose) return;
    this.shipPose = pose;
    if (!this.built) return;
    if (this.clockNow) this.applyFlight();
    else for (const part of this.parts) this.turnMoves(part);
    this.noteTurned();
    this.wake();
  }

  /** Turns a part's moving groups to what a flight and the pose ask, this package's own and the licensed model's alike. What neither names is drawn as it was made. */
  private turnMoves(part: PartView, flight: Readonly<Record<string, number>> = {}): void {
    if (part.moves.length === 0 && part.twins.length === 0) return;
    const angles = this.shipPose ? { ...flight, ...anglesOf(this.shipPose, part.slot, [...part.twins, ...part.moves]) } : flight;
    let changed = false;
    for (const move of part.moves) {
      const { angle = 0, round = 0 } = turnOf(move, angles);
      move.held = angle;
      if (angle === move.angle && round === move.round) continue;
      changed = true;
      move.angle = angle;
      move.round = round;
      turnGroup(move.group, move.axis, angle, move.shaft, round);
    }
    for (const twin of part.twins) {
      // the two may fold by different angles to reach the same place, so a fold goes over as a share of the whole way
      const own = part.moves.find((move) => move.id === twin.id && move.range);
      const { angle, round = 0 } = turnOf(own ?? twin, angles);
      const turned = angle === undefined ? twin.rest : own?.range ? (angle * twin.range[1]) / own.range[1] : angle;
      const before = twin.node.quaternion.clone();
      turnGroup(twin.node, twin.axis, turned - twin.rest, twin.shaft, round);
      if (!before.equals(twin.node.quaternion)) changed = true;
      if (!twin.strut) continue;
      const { node, tip } = twin.strut;
      const way = tip.clone().sub(twin.node.position).applyQuaternion(twin.node.quaternion).add(twin.node.position).sub(node.position);
      node.scale.y = way.length();
      node.quaternion.setFromUnitVectors(UP, way.normalize());
    }
    if (!changed) return;
    this.needsDraw = true;
    if (this.shadows) this.sun.shadow.needsUpdate = true;
  }

  /** What stands away from where it is drawn, said on the canvas. */
  private noteTurned(): void {
    const turned = this.parts.flatMap((part) => part.moves.filter((move) => move.angle !== 0 && !move.face).map((move) => `${part.slot}:${move.id}=${Math.round(move.angle)}`)).join(" ");
    if (turned !== this.canvas.dataset.turned) this.canvas.dataset.turned = turned;
  }

  /** Puts every tagged group at its angle for `now`, or at rest when motion is off. Only a group whose angle changed is touched. */
  private stepMotion(now: number, force = false): void {
    if (!this.built) return;
    if (!force && now - this.motionDrawn < MOTION_GAP_MS) return;
    const elapsed = force ? 0 : Math.min(100, now - this.motionDrawn);
    this.motionDrawn = now;
    this.arraysTracking = false;
    const seconds = (now - this.motionT0) / 1000;
    const holdArrays = this.arrayTrack === "off" || this.options.reducedMotion;
    const sun = !holdArrays && !this.clockNow && (this.sunFrom || this.showcaseLook || this.arrayTrack === "on") ? asVec(this.keyDirection()) : null;
    let changed = false;
    let shown: number | undefined;
    let arrayAngle: string | undefined;
    const byGroup = new Map<string, (typeof this.motions)[number]>();
    if (this.motionOn) for (const motion of this.motions) if (!byGroup.has(motion.group)) byGroup.set(motion.group, motion);
    for (const part of this.parts) {
      for (const move of part.moves) {
        const motion = this.motionOn ? byGroup.get(move.name) : undefined;
        const own = this.progressAt !== null && typeof part.holder.userData.arcSpin === "number" ? part.holder.userData.arcSpin : null;
        const turned = this.progressAt === null ? null : spinUp(own);
        // a ring still being built stays at its own angle, so an open arc does not swing with a sibling that has already spun up
        let angle = turned ?? (this.progressAt === null && motion ? angleAt(motion, seconds, this.motionSpeed) : move.held);
        let tilt = 0;
        if (move.face && this.progressAt === null && !this.clockNow) {
          if (holdArrays || (sun && !part.holder.visible)) {
            angle = move.angle;
            tilt = move.tilt;
          } else if (sun) {
            const axis = asVec(move.axis);
            const direction = move.parent ? asVec(new Vector3(...sun).applyQuaternion(move.parent.quaternion.clone().invert())) : sun;
            const target = trackAngle(direction, axis, asVec(move.face));
            const targetTilt = move.tiltAxis ? trackTilt(direction, axis) : 0;
            angle = slewAngle(move.angle, target, elapsed);
            tilt = slewAngle(move.tilt, targetTilt, elapsed);
            if (angle !== target || tilt !== targetTilt) this.arraysTracking = true;
          }
          if (part.holder.visible) arrayAngle ??= `${angle.toFixed(2)},${tilt.toFixed(2)}`;
        }
        const along = motion?.kind === "slide" ? slideAt(motion, seconds, this.motionSpeed) : 0;
        if (typeof own === "number" && own > 0 && (shown === undefined || own > shown)) shown = own;
        else if (motion && shown === undefined) shown = motion.kind === "slide" ? along : angle;
        let moved = Math.abs(angle - move.angle) >= 0.005 || Math.abs(tilt - move.tilt) >= 0.005;
        if (moved) {
          move.angle = angle;
          move.tilt = tilt;
          turnGroup(move.group, move.axis, angle, move.shaft, move.round);
          if (move.tiltAxis && tilt) move.group.rotateOnAxis(move.tiltAxis, MathUtils.degToRad(tilt));
        }
        if (move.home || along !== 0) {
          move.home ??= move.group.position.clone();
          const x = move.home.x + move.axis.x * along;
          const y = move.home.y + move.axis.y * along;
          const z = move.home.z + move.axis.z * along;
          if (Math.abs(x - move.group.position.x) > 0.001 || Math.abs(y - move.group.position.y) > 0.001 || Math.abs(z - move.group.position.z) > 0.001) {
            move.group.position.set(x, y, z);
            moved = true;
          }
        }
        if (moved) changed = true;
      }
    }
    if (arrayAngle === undefined) delete this.canvas.dataset.arrayAngle;
    else this.canvas.dataset.arrayAngle = arrayAngle;
    if (changed) {
      this.needsDraw = true;
      if (this.showcaseLook) this.sun.shadow.needsUpdate = true;
      this.canvas.dataset.motion = this.motionOn ? `${this.motionSpeed}x` : "off";
      this.canvas.dataset.motionAngle = shown === undefined ? "" : shown.toFixed(1);
    } else if (!this.motionOn && this.canvas.dataset.motion !== "off") this.canvas.dataset.motion = "off";
  }

  /** Which engines burn: at full thrust every one that shows, a count for each part, or none. Nothing is made or freed by this after a part's first flame: only which of its flames are drawn changes. */
  setEngines(lit: { readonly [slot: string]: number } | "full" | null): void {
    // a flight keeps its own, and what was asked for comes back after it
    if (this.clockNow) {
      this.litOutside = lit;
      this.flightKey = "";
      this.applyFlight();
      this.wake();
      return;
    }
    const framed = this.lit === "full";
    this.lit = lit;
    this.relight();
    if (framed !== (lit === "full") && this.built && !this.pose) this.reframe();
    this.wake();
  }

  /** The page reads reduced motion again at each change, so a view opened earlier follows the reader now. */
  setReduced(reduced: boolean): void {
    if (reduced !== this.options.reducedMotion) this.inspectPlaying = false;
    if (reduced && !this.options.reducedMotion && this.showcaseExhaust) {
      this.showcaseAt = 0;
      this.showcaseTime = SHOWCASE_STILL;
      this.showcaseExhaust.setTime(this.showcaseTime);
      this.plumes.setTime(this.showcaseTime);
    }
    this.options.reducedMotion = reduced;
    if (reduced && this.stage) {
      this.toss.clear();
      this.canvas.dataset.drift = "0";
    }
    this.applyLamps(performance.now() / 1000);
    this.mountThrusters();
    this.wake();
  }

  /** The Lights choice: `off`, running lights only, or running lights plus floods and work lights. */
  setLights(mode: "off" | "running" | "all"): void {
    this.lightsMode = mode;
    this.nightSide();
    this.applyLamps(performance.now() / 1000);
    this.canvas.dataset.lights = mode;
    this.needsDraw = true;
    this.wake();
  }

  /** Thrusters off, shown, or station-keeping. Off draws nothing. Reduced motion keeps the nozzles and drops the puffs and the drift. */
  setThrusters(mode: ThrusterMode): void {
    this.thrusterChoice = mode;
    this.canvas.dataset.thrusters = mode;
    this.mountThrusters();
    this.wake();
  }

  private syncShowcase(): void {
    const variant = this.built?.report.variant;
    const preset = this.options.showcase && this.look === "painted" && wholeShowcase(this.show, this.built?.parts ?? [])
      ? showcasePreset(variant?.rocket, variant?.id) ?? null
      : null;
    if (preset === this.showcaseLook) return;
    const mounts: ShowcaseMount[] = [];
    for (const drive of preset?.drives ?? []) {
      const part = this.parts.find(({ slot }) => slot === drive.slot);
      if (!part) continue;
      const bells = drive.bells ?? bellsOf(this.built?.parts.find(({ slot }) => slot === drive.slot)?.pieces ?? []);
      if (bells.length > 0) mounts.push({ part: part.holder, bells, wakes: drive.wakes, frame: drive.frame, coreLength: drive.coreLength });
    }
    this.mountShowcase(mounts.length > 0 ? preset : null, mounts);
    this.stepMotion(performance.now(), true);
    this.fitShadow();
  }

  private mountShowcase(preset: ShowcasePreset | null, mounts: readonly ShowcaseMount[] = []): void {
    this.showcaseExhaust?.dispose();
    this.showcaseImage?.dispose();
    this.showcaseImage = null;
    this.showcaseBackdrop?.dispose();
    this.showcaseBackdrop = null;
    this.showcaseStars?.removeFromParent();
    this.showcaseStars?.geometry.dispose();
    this.showcaseStars?.material.dispose();
    this.showcaseStars = null;
    this.showcaseAt = 0;
    this.showcaseTime = SHOWCASE_STILL;
    this.showcaseLook = preset;
    const layered = Boolean(preset && !this.options.orbit && this.renderer.extensions.has("EXT_color_buffer_float"));
    this.showcaseImage = layered ? new ShowcaseImage() : null;
    this.showcaseExhaust = preset ? new ShowcaseExhaust(this.plumes, mounts, layered) : null;
    if (preset) {
      this.showcaseStars = starField(2350, { count: 430, size: 1.2, opacity: 0.46 });
      if (preset.body) this.showcaseStars.scale.setScalar(preset.shot(this.camera.aspect).distance * 5 / 2350);
      this.showcaseStars.renderOrder = -1;
      this.scene.add(this.showcaseStars);
      if (preset.body) {
        this.showcaseBackdrop = new ShowcaseBackdrop(preset.body, preset.sun, this.options.assets, () => {
          this.needsDraw = true;
          this.wake();
        });
        this.showcaseBackdrop.place(preset, this.camera.aspect);
        this.scene.add(this.showcaseBackdrop.group);
      }
    }
    this.plumes.setTime(preset ? this.showcaseTime : null);
    this.camera.fov = preset?.fov ?? FOV_DEG;
    const shot = preset?.shot(this.camera.aspect);
    if (shot) this.camera.up.set(...rolledUp(directionOf(shot.angle), shot.roll));
    else this.camera.up.set(0, 1, 0);
    this.camera.updateProjectionMatrix();
    this.sun.shadow.autoUpdate = preset === null;
  }

  setShowcase(on: boolean): void {
    if (on === Boolean(this.options.showcase)) return;
    this.options.showcase = on;
    this.syncShowcase();
    this.relight();
    this.wake();
  }

  setShowcaseVisible(visible: boolean): void {
    if (visible === this.showcaseVisible) return;
    this.showcaseVisible = visible;
    this.showcaseAt = 0;
    if (visible && this.showcaseExhaust) this.wake();
  }

  /** Holds the current exhaust frame until playback resumes. */
  setShowcasePaused(paused: boolean): void {
    if (paused === this.showcasePaused) return;
    this.showcasePaused = paused;
    this.showcaseAt = 0;
    if (!paused) this.wake();
  }

  /** The Lit look of a named SPX ship is the night side. Daylight stays the default, so lamps glow in the sun, and a kit module stays in daylight. */
  private nightSide(): void {
    this.sun.color.set(this.showcaseExhaust ? "#c8dfff" : "#fff6e6");
    if (this.showcaseExhaust) {
      this.rim.position.set(4, 1, -2);
      this.sun.intensity = 3.15;
      this.rim.intensity = 0.07;
      this.fill.intensity = 0;
      this.sky.intensity = 0;
      this.scene.environmentIntensity = 0.037;
      return;
    }
    this.rim.position.set(-4, 1, -5);
    const night = this.shipNight && this.lightsMode !== "off" && this.glowOn;
    if (this.sunFrom && !night) {
      // in space there is one light: the Sun, a little stronger than the showroom's key, and next to nothing from anywhere else
      this.sun.intensity = 2.4;
      this.rim.intensity = 0;
      this.fill.intensity = 0;
      this.sky.intensity = 0.03;
      this.scene.environmentIntensity = 0.06;
      return;
    }
    this.sun.intensity = night ? 0.16 : DAY.sun;
    this.rim.intensity = night ? 0.04 : DAY.rim;
    this.fill.intensity = night ? 0.03 : DAY.fill;
    this.sky.intensity = night ? 0.07 : DAY.sky;
    this.scene.environmentIntensity = night ? 0.22 : DAY.around;
  }

  /** How bright one glowing material is. Engine glow follows the engines. Lamps follow the Lights choice. */
  private lampStrength(duty: ReturnType<typeof dutyOf>, strength: number, seconds: number, mode = this.lightsMode): number {
    if (duty === "engine") return this.glowOn ? strength : 0;
    return strength * lampFactor(duty, mode, Boolean(this.options.reducedMotion), seconds);
  }

  /** Writes every lamp's brightness for this moment. A pool disappears when its light is off. */
  private applyLamps(seconds: number): void {
    for (const [material, strength] of this.glowing) {
      const duty = this.lampDuty.get(material) ?? "engine";
      const level = this.lampStrength(duty, strength, seconds, material.userData.lights);
      material.emissiveIntensity = level;
      if (material.userData.pool) material.opacity = (material.userData.poolOpacity ?? 0.42) * level;
    }
    for (const sheet of this.poolSheets) sheet.opacity = this.lampStrength("work", 0.95, seconds, sheet.userData.lights);
    for (const lamp of this.lampPoints) lamp.material.opacity = this.lampStrength(lamp.duty, 1, seconds, this.stage?.poses[lamp.craft + 1]?.lights);
  }

  /** Remember one lamp's place. The beads of a part are drawn together once the ship is in. */
  private addLampPoint(carrier: Group, geometry: BufferGeometry, name: string): void {
    const position = geometry.getAttribute("position");
    if (!position || position.count === 0) return;
    this.lampPending.push({ carrier, name, centers: clusterCenters(position, 2) });
  }

  /** One point cloud per part, per job and per colour, so a ship is a few draws and not one draw per lamp. The colour is the material's, the same as a lamp drawn on its own. One sprite is shared. */
  private flushLamps(): void {
    const byCarrier = new Map<Group, Map<string, { duty: ReturnType<typeof dutyOf>; tint: string; positions: number[] }>>();
    for (const spot of this.lampPending) {
      const duty = dutyOf(spot.name);
      const tint = LAMP_TINT[spot.name] ?? "#fff6e4";
      let duties = byCarrier.get(spot.carrier);
      if (!duties) {
        duties = new Map();
        byCarrier.set(spot.carrier, duties);
      }
      const key = `${duty}|${tint}`;
      let bucket = duties.get(key);
      if (!bucket) {
        bucket = { duty, tint, positions: [] };
        duties.set(key, bucket);
      }
      for (const center of spot.centers) bucket.positions.push(center.x, center.y, center.z);
      if (duty === "flash" || duty === "beacon") this.hasPulse = true;
    }
    this.lampPending = [];
    for (const [carrier, duties] of byCarrier) {
      for (const bucket of duties.values()) {
        const geometry = new BufferGeometry();
        geometry.setAttribute("position", new Float32BufferAttribute(bucket.positions, 3));
        const material = new PointsMaterial({
          color: bucket.tint,
          size: 42,
          sizeAttenuation: false,
          map: this.lampDisc(),
          transparent: true,
          opacity: 0.95,
          blending: AdditiveBlending,
          depthWrite: false,
          depthTest: true,
        });
        // Lift the sprite 10 cm along its sightline so a surface-mounted bead clears its panel without shifting on screen.
        material.onBeforeCompile = (shader) => {
          shader.vertexShader = shader.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
            mvPosition.xyz *= 1.0 - 0.10 / max(-mvPosition.z, 0.20);
            gl_Position = projectionMatrix * mvPosition;`);
        };
        this.lampPoints.push({ craft: carrier.userData.craft, material, geometry, duty: bucket.duty });
        const points = new Points(geometry, material);
        points.renderOrder = 2;
        carrier.add(points);
      }
    }
  }

  /** White in the middle, gone at the edge, so a coloured point reads as a lamp and not a disc. */
  private lampDisc(): CanvasTexture {
    if (this.lampTexture) return this.lampTexture;
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const pen = canvas.getContext("2d");
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    if (pen) {
      const wash = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
      wash.addColorStop(0, "rgba(255,255,255,1)");
      wash.addColorStop(0.12, "rgba(255,255,255,0.95)");
      wash.addColorStop(0.34, "rgba(255,255,255,0.28)");
      wash.addColorStop(0.7, "rgba(255,255,255,0.06)");
      wash.addColorStop(1, "rgba(255,255,255,0)");
      pen.fillStyle = wash;
      pen.fillRect(0, 0, 64, 64);
      texture.needsUpdate = true;
    }
    this.lampTexture = texture;
    this.textures.push(texture);
    return texture;
  }

  /** A smooth warm falloff for a flood sheet. Brightest in the middle, nothing at the corner. */
  private poolWash(): CanvasTexture {
    if (this.poolTexture) return this.poolTexture;
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const pen = canvas.getContext("2d");
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    if (pen) {
      const wash = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
      wash.addColorStop(0, "rgba(255,250,235,1)");
      wash.addColorStop(0.16, "rgba(255,214,140,0.72)");
      wash.addColorStop(0.38, "rgba(255,176,80,0.22)");
      wash.addColorStop(0.58, "rgba(255,160,60,0)");
      wash.addColorStop(1, "rgba(255,160,60,0)");
      pen.fillStyle = wash;
      pen.fillRect(0, 0, 128, 128);
      texture.needsUpdate = true;
    }
    this.poolTexture = texture;
    this.textures.push(texture);
    return texture;
  }

  private relight(): void {
    if (!this.built) return;
    const counts = new Map<string, number>();
    if (this.lit === "full") {
      for (const bell of this.built.flamesOf(this.show)) counts.set(bell.slot, (counts.get(bell.slot) ?? 0) + 1);
    } else if (this.lit) for (const [slot, count] of Object.entries(this.lit)) counts.set(slot, count);
    let burning = 0;
    let lowest: { view: PartView; y: number } | null = null;
    for (const view of this.parts) {
      // a craft standing beside the one on screen lights with it: the bells of the part that stands on the ground, as at lift-off. A part's own bounds start at its foot, so the placed height is what says which one is down.
      const besidePart = view.beside ? this.built.beside.find((part) => part.slot === view.slot) : undefined;
      const foot = (slot: string) => this.built?.placesOf(this.show).find((place) => place.slot === slot)?.at[1] ?? 0;
      const lowestBeside = besidePart !== undefined && this.built.beside.filter((part) => part.craft === besidePart.craft).every((part) => foot(part.slot) >= foot(besidePart.slot) - 0.5);
      const count = besidePart ? (this.lit === "full" && lowestBeside ? bellsOf(besidePart.pieces).length : 0) : (counts.get(view.slot) ?? 0);
      if (count > 0 && !view.plumes) {
        const built = besidePart ?? this.built.parts.find((part) => part.slot === view.slot);
        const bells = bellsOf(built?.pieces ?? []);
        if (bells.length === 0) continue;
        view.plumes = new PartPlumes(this.plumes, bells, built?.flame ?? "neutral");
        view.holder.add(view.plumes.group);
      }
      if (!view.plumes) continue;
      const fired = pickBells(view.plumes.bells, count);
      view.plumes.light(fired);
      burning += fired.length;
      if (fired.length > 0 && !lowest) lowest = { view, y: fired[0].y - 1 };
    }
    this.burningNow = burning;
    this.glowOn = this.showcaseExhaust !== null || this.lit === "full" || burning > 0;
    this.nightSide();
    this.applyLamps(performance.now() / 1000);
    this.swarm?.setGlow(this.glowOn);
    this.burnSlots = lowest;
    this.plumes.setBurning(this.showcaseExhaust?.count ?? burning);
    this.plumes.light.color.set(this.showcaseExhaust ? "#ffc68c" : "#ffb56b");
    this.plumes.light.intensity = burning === 0 || this.look !== "painted" ? 0 : Math.min(900, 120 + burning * 40);
    this.placeGlow();
    if (this.showcaseLook) {
      this.plumes.light.position.set(...this.showcaseLook.exhaustLight.at);
      this.plumes.light.intensity = this.showcaseLook.exhaustLight.intensity;
    }
    const plumeCount = this.showcaseExhaust?.count ?? burning;
    this.canvas.dataset.engines = plumeCount > 0 ? "on" : "off";
    this.canvas.dataset.plumes = String(plumeCount);
    if (this.showcaseExhaust) this.canvas.dataset.showcaseTime = this.showcaseTime.toFixed(3);
    else delete this.canvas.dataset.showcaseTime;
  }

  /** The hull's glow stands under the lowest part that burns, wherever that part has got to. */
  private placeGlow(): void {
    const lowest = this.burnSlots;
    if (!lowest) return;
    lowest.view.holder.updateMatrix();
    this.plumes.light.position.set(0, lowest.y, 0).applyMatrix4(lowest.view.holder.matrix);
  }

  /** Starts, moves or ends a flight. While one is on, the parts stand where its timeline says, the engines are its own and the camera holds all of it. Under reduced motion it is the same, with no flames. */
  setFlight(clock: FlightClock | null): void {
    this.clockNow = clock;
    if (!this.built) return;
    const before = this.flightOn;
    this.flightOn = clock !== null;
    if (!clock) {
      if (!before) return;
      this.flightKey = "";
      if (this.ground) this.ground.group.visible = false;
      for (const part of this.parts) if (part.model) this.showCode(part, this.paintedPart(part));
      const places = this.built.placesOf(this.show);
      for (const part of this.parts) {
        const place = places.find((one) => one.slot === part.slot);
        part.holder.position.set(...(place?.at ?? [0, 0, 0]));
        part.holder.rotation.set(0, 0, 0);
        part.holder.visible = place?.shown ?? false;
        this.turnMoves(part);
      }
      this.noteTurned();
      this.plumes.setAir(0);
      this.plumes.setFloor(-1e6);
      this.reframe();
      this.lit = this.litOutside;
      this.relight();
      this.wake();
      return;
    }
    if (!before) {
      this.litOutside = this.lit;
      this.pose = null;
      if (!this.ground) {
        this.ground = new GroundKit();
        this.scene.add(this.ground.group);
      }
      for (const part of this.parts) if (part.beside) part.holder.visible = false;
      const { min, max } = this.boundsNow();
      this.ground.fit(this.built.boundsOf("together").max[0] * 2.4 + 4, Math.max(Math.abs(min[0]), Math.abs(max[0])));
      this.ground.group.visible = true;
      for (const part of this.parts) if (part.model) this.showCode(part, this.paintedPart(part));
      this.reframe();
    }
    this.applyFlight();
    this.wake();
  }

  /** After a flight starts or ends the camera holds the new bounds, keeping its angle. */
  private reframe(): void {
    if (this.driven) this.applyDriven();
    else this.applyFraming(this.framingFor(this.currentAngle()));
  }

  /** What is showing, with the flames when they are lit, so a flame is never cut off at the foot of the picture. */
  private litBounds() {
    const built = this.built as Built;
    return this.lit === "full" ? built.frameOf(this.show, true) : built.frameOf(this.show);
  }

  /** What the picture must hold: all of a flight while one is on. */
  private boundsNow() {
    if (!this.built) throw new Error("nothing is loaded");
    if (this.clockNow) {
      const { height, parts } = this.flightParts();
      const { min, max } = flightBounds(this.clockNow.flight, parts, height);
      return { min, max };
    }
    const box = this.litBounds();
    // craft standing beside one another need the ground under their feet in the picture, or the short ones are cut off at the bottom of a wide stage
    const ground = this.built.beside.length > 0 ? Math.max(4, (box.max[1] - box.min[1]) * 0.16) : 0;
    const held = ground === 0 ? box : { min: [box.min[0], box.min[1] - ground, box.min[2]] as Vec3, max: box.max };
    if (this.progressAt === null) return held;
    const longest = Math.max(held.max[0] - held.min[0], held.max[1] - held.min[1], held.max[2] - held.min[2]);
    const pad = Math.max(6, longest * 0.06);
    return { min: [held.min[0] - pad, held.min[1] - pad * 0.25, held.min[2] - pad] as Vec3, max: [held.max[0] + pad, held.max[1] + pad * 0.2, held.max[2] + pad] as Vec3 };
  }

  private flightParts() {
    const built = this.built as Built;
    const places = built.placesOf("together");
    const at = new Map<string, readonly [number, number, number]>();
    for (const place of places) if (!at.has(place.slot)) at.set(place.slot, place.at);
    const height = built.boundsOf("together").max[1];
    return {
      height,
      parts: built.parts.map((part) => {
        const base = at.get(part.slot) ?? [0, 0, 0];
        return { slot: part.slot, baseY: base[1], height: part.record.height, radius: Math.max(part.record.diameter / 2, Math.abs(base[0]) + part.record.diameter / 2) };
      }),
    };
  }

  /** Puts everything where the timeline says now. */
  private applyFlight(): void {
    const clock = this.clockNow;
    if (!clock || !this.built) return;
    const { height, parts } = this.flightParts();
    const frame: FlightFrame = frameAt(clock.flight, clock.position, parts, height);
    const places = this.built.placesOf("together");
    const placeAt = new Map<string, (typeof places)[number]>();
    for (const place of places) if (!placeAt.has(place.slot)) placeAt.set(place.slot, place);
    const heightAt = new Map<string, number>();
    for (const part of parts) if (!heightAt.has(part.slot)) heightAt.set(part.slot, part.height);
    for (const part of this.parts) {
      const pose = frame.poses[part.slot];
      const place = placeAt.get(part.slot);
      if (!pose || !place) continue;
      const turn = MathUtils.degToRad(pose.pitch);
      const middle = (heightAt.get(part.slot) ?? 0) / 2;
      this.turnMoves(part, pose.moves);
      part.holder.visible = !pose.gone;
      part.holder.rotation.set(0, 0, turn);
      part.holder.position.set(place.at[0] + pose.dx + Math.sin(turn) * middle, place.at[1] + pose.dy + middle - Math.cos(turn) * middle, place.at[2]);
    }
    this.noteTurned();
    this.plumes.setAir(frame.air);
    this.plumes.setFloor(frame.groundY);
    this.ground?.set(frame.groundY, this.options.reducedMotion ? 0 : frame.smoke, performance.now() / 1000);
    const key = `${clock.flight.id}/${frame.index}/${this.options.reducedMotion}`;
    if (key !== this.flightKey) {
      this.flightKey = key;
      this.lit = this.options.reducedMotion ? null : frame.burns;
      this.relight();
      this.canvas.dataset.phase = frame.phase.id;
    } else this.placeGlow();
    this.needsDraw = true;
  }

  private freePlumes(): void {
    for (const view of this.parts) {
      view.plumes?.dispose();
      view.plumes = null;
    }
  }

  /** Which painted parts are in: "model" when all come from a licensed model, "code" when this package's own paint, "loading" while one is on its way. */
  private reportPainted(): void {
    if (this.look !== "painted") {
      this.canvas.dataset.painted = "";
      this.options.onPainted("");
      return;
    }
    const states = this.parts.filter((part) => !part.beside).map((part) => (part.modelFile ? part.modelState : "code"));
    const state = states.some((s) => s === "loading" || s === "none") ? "loading" : states.every((s) => s === "ready") ? "model" : states.includes("ready") ? "mixed" : "code";
    this.canvas.dataset.painted = state;
    this.inspectMeshes = null;
    this.inspectTargets.clear();
    this.options.onPainted(state);
    if (state !== "loading" && !this.paintedShown && !this.options.reducedMotion) {
      this.paintedShown = true;
      this.fadeCraft();
    }
  }

  private paintedPart(part: PartView): boolean {
    return (this.stage?.poses[part.craft + 1]?.look ?? this.look) === "painted";
  }

  /** The licensed model of a part, fetched the first time the painted look asks for it. Until it is in, and if it fails, this package's own paint shows. */
  private useModel(part: PartView, painted: boolean): void {
    if (!part.modelFile) return;
    if (part.model) {
      part.model.visible = painted;
      this.showCode(part, painted);
      return;
    }
    part.code.visible = true;
    if (!painted || part.modelState !== "none") return;
    part.modelState = "loading";
    const generation = this.generation;
    loadModel(`${this.options.assets}models/${part.modelFile}`)
      .then((gltf) => {
        if (this.disposed || generation !== this.generation) {
          this.dropParsed(gltf.scene);
          return;
        }
        part.model = gltf.scene;
        part.twins = twinsOf(gltf.scene);
        // the same sheen as this package's own steel, whichever author's hull it is; a moving part may wear the hull's own material
        const dressed = new Set<Material>();
        gltf.scene.traverse((node) => {
          if (!(node instanceof Mesh)) return;
          const material = node.material as MeshStandardMaterial;
          if (dressed.has(material)) return;
          dressed.add(material);
          const hasUv = Boolean(node.geometry.getAttribute("uv"));
          // a Starship model's plain black faces are its tiled flaps and nose
          if (material.name === "tile-plain" && part.modelFile?.startsWith("starship-")) material.name = "tile-hex";
          const spec = material.name in MATERIALS ? MATERIALS[material.name as MaterialName] : null;
          // the skin draws the rings and the tiles, so the model's own small pictures of them are let go
          const skin = skinOf(material.name, hasUv);
          if ((skin?.hex || skin?.ring) && spec) {
            for (const slot of MODEL_PICTURES) material[slot]?.dispose();
            material.map = material.roughnessMap = material.metalnessMap = null;
            material.color.set(spec.color);
            material.roughness = spec.rough;
            material.metalness = spec.metal;
          }
          this.wearSkin(material, material.name, hasUv);
          // a model with a glow picture (the repair drone's lights) lights up with the engines, like this package's own lamps
          if (material.emissiveMap) {
            material.emissiveIntensity = this.glowOn ? MODEL_GLOW : 0;
            this.glowing.set(material, MODEL_GLOW);
            this.lampDuty.set(material, "engine");
          }
        });
        part.holder.add(gltf.scene);
        gltf.scene.traverse((node) => {
          if (node instanceof Mesh && skinOf((node.material as Material).name, Boolean(node.geometry.getAttribute("uv")))) this.placeFace(node, part.holder);
        });
        if (this.clockNow) this.applyFlight();
        else this.turnMoves(part);
        part.modelState = "ready";
        // The model is fully there before the canvas fades in, so the fade shows the painted rocket and not a brighter stand-in that then dips.
        this.useModel(part, this.paintedPart(part) && !this.isLine(part));
        this.costDirty = true;
        // the stand-in was drawn while the model was on its way: its shapes leave the graphics memory until something asks for them again
        part.code.traverse((node) => (node as Mesh).geometry?.dispose());
        void this.prepare(true).then(() => this.reportPainted());
        this.wake();
      })
      .catch(() => {
        part.modelState = "failed";
        if (this.options.compare && generation === this.generation && !this.disposed) {
          this.costDirty = true;
          this.wake();
        }
        this.reportPainted();
      });
  }

  /** The canvas is still held by the one fade-in. The stylesheet hides it until the picture is 3d, so clearing that hold early fades it out and back in. */
  fadeHeld(): boolean {
    return this.canvas.style.opacity !== "";
  }

  /** Freeze the canvas before the picture becomes 3d, so the long stylesheet fade does not start. */
  pinFade(): void {
    this.canvas.style.transition = "none";
  }

  /** Give the canvas back to the stylesheet once that stylesheet is showing it. */
  settleFade(): void {
    const canvas = this.canvas;
    const picture = canvas.parentElement?.parentElement;
    if (picture?.dataset.state !== "3d") {
      if (canvas.style.opacity !== "") canvas.style.transition = "";
      return;
    }
    canvas.style.transition = "none";
    canvas.style.opacity = "";
    requestAnimationFrame(() => {
      if (!this.disposed) canvas.style.transition = "";
    });
  }

  /** The new craft fades in at the scale the camera still has. Reduced motion leaves it as it is. */
  private fadeCraft(): void {
    const canvas = this.canvas;
    canvas.style.transition = "opacity 0.4s ease";
    canvas.style.opacity = "0";
    requestAnimationFrame(() => {
      if (this.disposed) return;
      canvas.style.opacity = "1";
    });
    window.setTimeout(() => {
      if (this.disposed) return;
      this.settleFade();
    }, 500);
  }

  /** The painted model fades in over the coarse picture. The coarse picture hides when the fade ends. */
  // biome-ignore lint/correctness/noUnusedPrivateClassMembers: The current model handoff does not start a separate fade.
  private beginPaintFade(part: PartView): void {
    if (!part.model) return;
    part.model.visible = true;
    part.code.visible = true;
    const mats: { material: MeshStandardMaterial | MeshBasicMaterial; transparent: boolean; depthWrite: boolean }[] = [];
    part.model.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      const list = Array.isArray(node.material) ? node.material : [node.material];
      for (const material of list) {
        if (!(material instanceof MeshStandardMaterial) && !(material instanceof MeshBasicMaterial)) continue;
        mats.push({ material, transparent: material.transparent, depthWrite: material.depthWrite });
        material.transparent = true;
        material.depthWrite = false;
        material.opacity = 0;
      }
    });
    if (mats.length === 0) {
      this.showCode(part, this.paintedPart(part));
      return;
    }
    this.paintFades.push({ part, mats, start: performance.now() });
    this.wake();
  }

  /** One step of every painted fade. A finished fade leaves the painted model and hides the coarse picture. */
  private stepPaintFade(now: number): void {
    if (this.paintFades.length === 0) return;
    const left: typeof this.paintFades = [];
    for (const fade of this.paintFades) {
      const k = Math.min(1, (now - fade.start) / 400);
      const e = easeInOut(k);
      for (const row of fade.mats) row.material.opacity = e;
      if (k < 1) left.push(fade);
      else {
        for (const row of fade.mats) {
          row.material.opacity = 1;
          row.material.transparent = row.transparent;
          row.material.depthWrite = row.depthWrite;
        }
        this.showCode(fade.part, this.paintedPart(fade.part));
      }
    }
    this.paintFades = left;
    if (left.length > 0) this.needsDraw = true;
  }

  /** Behind a licensed model this package's code shows nothing, except the nozzle the model lacks, and not while the stage is nested in the one below. */
  private showCode(part: PartView, painted: boolean): void {
    const nozzleOnly = painted && part.ownNozzle;
    part.code.visible = !painted || nozzleOnly;
    // in a flight a stage leaves the one below, so its nozzle shows then too
    const nozzle = nozzleOnly && (this.show !== "together" || this.flightOn);
    for (const { mesh, name } of part.faces) mesh.visible = !nozzleOnly || (nozzle && NOZZLE_MATERIALS.has(name));
    if (this.progressAt === null) for (const lines of [...part.feature, ...part.weld]) lines.visible = !nozzleOnly;
    part.nozzleShown = nozzle;
    this.canvas.dataset.nozzle = this.parts.some((one) => one.nozzleShown) ? "own" : "";
    this.lodSmall = null;
  }

  /** The key light looks at the middle of what shows, from far enough to take in all of it, and its shadow map covers just that. */
  private fitShadow(): void {
    if (!this.shadows || !this.built) return;
    const { min, max } = this.built.boundsOf(this.show);
    const centre = new Vector3((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    const radius = Math.max(1, Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2);
    const direction = this.keyDirection();
    this.sun.position.copy(centre).addScaledVector(direction, radius * 2);
    this.sun.target.position.copy(centre);
    const shadow = this.sun.shadow;
    shadow.needsUpdate = true;
    shadow.mapSize.set(2048, 2048);
    shadow.camera.left = -radius;
    shadow.camera.right = radius;
    shadow.camera.top = radius;
    shadow.camera.bottom = -radius;
    shadow.camera.near = radius * 0.5;
    shadow.camera.far = radius * 4;
    shadow.bias = -0.0004;
    shadow.normalBias = radius * 0.0006;
    shadow.camera.updateProjectionMatrix();
    this.sun.target.updateMatrixWorld();
  }

  /** Together, apart, or one part alone: an animated move, or a cut under reduced motion. */
  setShow(show: string): void {
    if (!this.built || show === this.show || this.clockNow) return;
    this.show = show;
    this.syncShowcase();
    this.fitShadow();
    for (const part of this.parts) if (part.model) this.showCode(part, this.paintedPart(part));
    const places = this.built.placesOf(show);
    const fromAngle = this.currentAngle();
    const framing = this.framingFor(fromAngle);
    if (this.options.reducedMotion) {
      for (const part of this.parts) {
        const place = places.find((p) => p.slot === part.slot);
        if (!place) continue;
        part.holder.position.set(...place.at);
        part.holder.quaternion.copy(standTurn(place.turn));
        part.holder.visible = place.shown;
      }
      this.pose = null;
      this.applyFraming(framing);
      this.relight();
      this.wake();
      return;
    }
    for (const part of this.parts) {
      const place = places.find((p) => p.slot === part.slot);
      if (!place) continue;
      part.from = asVec(part.holder.position);
      part.turnFrom.copy(part.holder.quaternion);
      part.turnTo.copy(standTurn(place.turn));
      const height = this.built.parts.find((p) => p.slot === part.slot)?.record.height ?? 50;
      // a part leaving goes off upwards, or downwards if it is the lower one; a part arriving comes from where it left
      if (!place.shown) {
        part.to = part.holder.visible ? [part.from[0], part.from[1] + (part.slot === this.parts[0].slot ? -height * 1.6 : height * 1.6), part.from[2]] : part.from;
        part.hideAtEnd = true;
      } else {
        if (!part.holder.visible) {
          const away = part.slot === this.parts[0].slot ? -height * 1.6 : height * 1.6;
          part.from = [place.at[0], place.at[1] + away, place.at[2]];
          part.holder.position.set(...part.from);
          part.holder.visible = true;
        }
        part.to = place.at;
        part.hideAtEnd = false;
      }
    }
    this.scaleZoom = null;
    this.startPose(framing, SIZE_EASE_MS, true, true);
    this.relight();
  }

  private framingFor(angle: Angle | null) {
    if (!this.built) throw new Error("nothing is loaded");
    if (this.showcaseLook) return showcaseFrame(this.showcaseLook, angle, this.camera.aspect);
    const whole = this.boundsNow();
    // a craft whose arrays or booms reach far past its body is framed on the body and the first of them, so the body is not drawn small
    const { min, max } = fitBox(whole.min, whole.max, this.clockNow ? null : this.built.fitWidthOf(this.show));
    return frameFor(min, max, angle ?? this.homeDirection, this.camera.aspect);
  }

  private applyFraming(framing: ReturnType<RocketViewer["framingFor"]>): void {
    this.camera.position.set(...framing.position);
    this.controls.target.set(...framing.target);
    if (this.showcaseLook) {
      const direction = asVec(this.camera.position.clone().sub(this.controls.target).normalize());
      this.camera.up.set(...rolledUp(direction, this.showcaseLook.shot(this.camera.aspect).roll));
    }
    this.limits(framing.distance);
    this.controls.update();
  }

  private limits(distance: number): void {
    if (!this.focusing) this.nearAt = Math.max(this.nearAt, distance * 0.3);
    this.fitGlow();
    this.clip(distance / 40, distance * 8);
    this.camera.updateProjectionMatrix();
    this.controls.minDistance = this.options.orbit ? 0.05 : distance * 0.12;
    this.controls.maxDistance = this.options.orbit ? 5e13 : distance * 1.8;
    this.updateHexSize(distance);
    this.syncSizes();
  }

  /** The tile mosaic is drawn at a constant size on screen, as the drawing's is. */
  private updateHexSize(distance: number): void {
    const metresPerPicturePx = (2 * distance * Math.tan(MathUtils.degToRad(FOV_DEG / 2))) / PICTURE_H;
    const value = Math.max(0.3, metresPerPicturePx * 9);
    for (const material of this.materialCache.values()) if (material instanceof ShaderMaterial && "hexMetres" in material.uniforms) material.uniforms.hexMetres.value = value;
  }

  private startPose(framing: ReturnType<RocketViewer["framingFor"]>, ms: number, moveParts: boolean, log = false, capped = false): void {
    // said when it starts, not when a frame happens to be drawn: a slow machine may draw none in the middle of a move
    this.canvas.dataset.moving = "true";
    if (moveParts) this.canvas.dataset.moves = String(Number(this.canvas.dataset.moves ?? 0) + 1);
    if (log) {
      this.easeSteps = 0;
      this.canvas.dataset.ease = "0";
    }
    this.pose = {
      from: { target: this.controls.target.clone(), offset: this.camera.position.clone().sub(this.controls.target) },
      to: { target: new Vector3(...framing.target), offset: new Vector3(...framing.position).sub(new Vector3(...framing.target)) },
      elapsed: 0,
      clock: performance.now(),
      ms,
      moveParts,
      log,
      capped,
    };
    // a close look must be allowed inside the distance the whole ship was framed at
    const reach = this.camera.position.distanceTo(this.controls.target);
    this.limits(this.focusing ? framing.distance : Math.max(framing.distance, reach));
    this.wake();
  }

  private finishParts(): void {
    for (const part of this.parts) {
      if (part.hideAtEnd) part.holder.visible = false;
      part.hideAtEnd = false;
    }
    this.stepMotion(performance.now(), true);
    if (this.built) this.limits(this.framingFor(this.currentAngle()).distance);
  }

  /** Where the camera is looking from. */
  /** Where a point of what shows, in metres, falls on the canvas in CSS pixels, and whether it is in front of the camera and inside the picture. A label that follows a part asks for it each time the view is drawn. */
  screenPoint(point: Vec3): { x: number; y: number; visible: boolean } {
    this.camera.updateMatrixWorld();
    const p = new Vector3(point[0], point[1], point[2]).project(this.camera);
    const box = this.canvas.getBoundingClientRect();
    return { x: (p.x * 0.5 + 0.5) * box.width, y: (-p.y * 0.5 + 0.5) * box.height, visible: p.z < 1 && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 };
  }

  currentAngle(): Angle {
    const offset = this.camera.position.clone().sub(this.controls.target);
    if (offset.lengthSq() === 0) return this.homeDirection;
    const s = new Spherical().setFromVector3(offset);
    return { az: MathUtils.radToDeg(s.theta), el: 90 - MathUtils.radToDeg(s.phi) };
  }

  /** Turns to look from an angle. */
  setAngle(angle: Angle | null, animate: boolean): void {
    if (!this.built) return;
    if (this.driven) {
      this.homeAngle = angle;
      this.syncDriven();
      return;
    }
    this.controls.autoRotate = false;
    const framing = this.framingFor(angle);
    if (animate && !this.options.reducedMotion) this.startPose(framing, SIZE_EASE_MS, false, true);
    else this.applyFraming(framing);
    this.wake();
  }

  private frameTo(angle: Angle | null, animate: boolean): void {
    this.homeAngle = angle;
    this.setAngleKeepingSpin(angle, animate);
  }

  private setAngleKeepingSpin(angle: Angle | null, animate: boolean): void {
    if (!this.built) return;
    const framing = this.framingFor(angle);
    if (animate && !this.options.reducedMotion) this.startPose(framing, SIZE_EASE_MS, false, true);
    else this.applyFraming(framing);
  }

  setHome(angle: Angle | null): void {
    this.homeAngle = angle;
  }

  setVisible(visible: boolean): void {
    this.visible = visible;
    if (!visible) this.showcaseAt = 0;
    if (visible) this.wake();
  }

  setSpin(spin: Spin): void {
    this.controls.autoRotateSpeed = autoRotateOf(spin);
    this.controls.autoRotate = !this.driven && !this.options.reducedMotion && spin.seconds > 0;
    this.canvas.dataset.spin = `${spin.seconds}${spin.way}`;
    if (spin.seconds > 0) this.thrusters?.turn();
    this.wake();
  }

  /** Hands the turn, tip, zoom and pan to the page, as the family's view controls report them: this view's own hands (drag, wheel, keys, spin) stand down, and the camera is the chosen view's angle turned and tipped by them. `null` takes them back. */
  drive(choice: ViewChoice | null, reason = ""): void {
    const same = choice !== null && this.driven !== null && (Object.keys(choice) as (keyof ViewChoice)[]).every((key) => choice[key] === this.driven?.[key]);
    if (same) return;
    // a hand, a wheel or Centre's own steps stop an ease where the camera is and carry on from the new choice
    if (reason === "drag" || reason === "zoom" || reason === "wheel" || reason === "pinch" || reason === "pan" || reason === "auto" || reason === "centre") this.pose = null;
    this.pendingReason = reason;
    this.driven = choice;
    if (choice && this.lastYaw !== null && Math.abs(choice.yaw - this.lastYaw) > 12) this.thrusters?.turn();
    this.lastYaw = choice ? choice.yaw : null;
    this.controls.enabled = choice === null;
    if (choice) this.controls.autoRotate = false;
    this.canvas.style.touchAction = choice ? "auto" : "pan-y";
    this.syncDriven();
  }

  /** The camera is put where the choice says at once, seen or not, so a page that asks where it looks from is told the truth; a move between parts moves it by itself. */
  private syncDriven(): void {
    this.drivenDirty = false;
    this.lens();
    if (!this.pose) this.applyDriven();
    if (this.canvas.hasAttribute("data-aboard")) return;
    this.needsDraw = true;
    this.wake();
  }

  private drivenAngle(): Angle | null {
    if (!this.driven) return null;
    const turned = turnedBy(this.homeDirection, this.driven.yaw, this.driven.tilt);
    const lean = this.tilt.applied;
    return { az: turned.az + MathUtils.radToDeg(lean.azimuth), el: MathUtils.clamp(turned.el - MathUtils.radToDeg(lean.polar), -87, 87) };
  }

  /** A framed module is seen from its own side. The angle control turns around that, and does not swing the camera back through the ship. */
  private drivenDirection(angle: Angle): Vec3 {
    const focus = this.focusing ? this.focusNow : null;
    if (!focus) return directionOf(angle);
    const base = new Spherical().setFromVector3(new Vector3(...focus.direction).normalize());
    base.theta += MathUtils.degToRad(angle.az - this.homeDirection.az);
    base.phi = MathUtils.clamp(base.phi - MathUtils.degToRad(angle.el - this.homeDirection.el), 0.08, Math.PI - 0.08);
    const out = new Vector3().setFromSpherical(base);
    return [out.x, out.y, out.z];
  }

  /** The camera stands where the view's angle, turned and tipped, puts it, as far off as the whole rocket needs from the view's own angle, so turning never makes it breathe. A framed module keeps that point and its own distance, so the controls turn around the module instead of jumping back to the whole section. */
  private applyDriven(): void {
    const angle = this.drivenAngle();
    if (!angle || !this.built) return;
    const focus = this.focusing ? this.focusNow : null;
    const framing = focus ? { target: focus.target, distance: focus.distance } : this.framingFor(this.homeAngle);
    const direction = this.drivenDirection(angle);
    const zoom = this.options.orbit ? Math.min(8, Math.max(this.driven?.zoom ?? 1, 1e-8)) : 1;
    const reach = framing.distance / zoom;
    this.orbitFit = framing.distance;
    if (this.options.compare && this.canvas.dataset.pivot === "craft") {
      this.pose = null;
      if (this.lastDistance !== framing.distance) {
        this.lastDistance = framing.distance;
        this.limits(framing.distance);
      }
      this.showSketch();
      return;
    }
    if (this.options.compare) this.root.quaternion.identity();
    const aim: Vec3 = [framing.target[0] + this.pivot[0], framing.target[1] + this.pivot[1], framing.target[2] + this.pivot[2]];
    const here = this.camera.position.distanceTo(this.controls.target);
    const ratio = here > 0.05 ? reach / here : 1;
    const reason = this.pendingReason;
    this.pendingReason = "";
    // Fit, a chosen distance and Front ease. A small step, a hand, and the true-scale lens (a zoom no reader can choose) jump.
    const readableZoom = this.camera.zoom <= 12;
    if (readableZoom && (reason === "fit" || reason === "set" || reason === "front") && (ratio < 0.85 || ratio > 1.18) && !this.options.reducedMotion) {
      const oldZoom = this.camera.zoom;
      this.lens();
      this.scaleZoom = { from: Math.max(1e-4, oldZoom), to: Math.max(1e-4, this.camera.zoom) };
      this.camera.zoom = oldZoom;
      this.camera.updateProjectionMatrix();
      const position: Vec3 = [aim[0] + direction[0] * reach, aim[1] + direction[1] * reach, aim[2] + direction[2] * reach];
      this.startPose({ target: aim, position, distance: reach }, SIZE_EASE_MS, false, true);
      return;
    }
    this.camera.position.set(aim[0] + direction[0] * reach, aim[1] + direction[1] * reach, aim[2] + direction[2] * reach);
    this.controls.target.set(aim[0], aim[1], aim[2]);
    if (Math.abs(framing.distance - this.lastDistance) > 1e-6) {
      this.lastDistance = framing.distance;
      this.limits(framing.distance);
    }
    this.controls.update();
    const up = rolledUp(direction, this.driven?.roll ?? 0);
    this.camera.up.set(up[0], up[1], up[2]);
    this.camera.lookAt(aim[0], aim[1], aim[2]);
    this.showSketch();
  }

  /** A wider lens once the Earth would spill past the frame, so one Earth-diameter back shows the whole disc. A pivot on another body keeps the lens, so that body stays large. */
  private globeFrame(reach: number): number {
    if (Math.hypot(this.pivot[0], this.pivot[1], this.pivot[2]) > 100_000) return 1;
    if (reach < 8_000_000) return 1;
    const drop = 6_778_137;
    const radius = 6_378_137;
    const dist = Math.hypot(reach, drop);
    const edge = Math.asin(Math.min(1, radius / dist)) + Math.atan(drop / reach);
    const half = (12 * Math.PI) / 180;
    if (edge < half * 0.85) return 1;
    return Math.min(1, Math.tan(half) / Math.tan(Math.min(edge * 1.12, (75 * Math.PI) / 180)));
  }

  /** Zoom is the camera's, and the pan moves the picture by pixels, so the view stays sharp at any zoom. */
  private lens(): void {
    const { zoom = 1, panX = 0, panY = 0 } = this.driven ?? {};
    const w = Math.max(1, this.holder.clientWidth);
    const h = Math.max(1, this.holder.clientHeight);
    const claimed = this.orbitFit / Math.max(zoom, 1e-8);
    this.camera.zoom = this.options.orbit ? this.globeFrame(claimed) : zoom;
    if (panX !== 0 || panY !== 0) this.camera.setViewOffset(w, h, -panX, -panY, w, h);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }

  setTilt(azimuthDeg: number, polarDeg: number): void {
    this.tilt.azimuth = MathUtils.degToRad(MathUtils.clamp(azimuthDeg, -25, 25));
    this.tilt.polar = MathUtils.degToRad(MathUtils.clamp(polarDeg, -12, 12));
    this.wake();
  }

  /** Slides `slot` clear of the ship, up to 180 m, and looks at it. `null` puts it back. A build in progress keeps the parts where the build put them. */
  setLeave(slot: string | null, at: number): void {
    this.leaveSlot = slot;
    this.leaveAt = slot ? Math.min(1, Math.max(0, at)) : 0;
    if (this.built && this.parts.length) this.applyLeave();
    this.wake();
  }

  private applyLeave(): void {
    if (this.progressAt !== null || this.clockNow) return;
    const built = this.built;
    if (!built) return;
    const slot = this.leaveSlot;
    const places = built.placesOf(this.show);
    const part = slot ? this.parts.find((one) => one.slot === slot && !one.beside) : undefined;
    const place = part ? places.find((one) => one.slot === part.slot) : undefined;
    if (!part || !place || this.leaveAt <= 0) {
      if (part && place) part.holder.position.set(place.at[0], place.at[1], place.at[2]);
      delete this.canvas.dataset.leave;
      delete this.canvas.dataset.leaveAt;
      if (this.leaveFramed) {
        this.leaveFramed = false;
        this.setAngle(this.homeAngle, false);
      }
      return;
    }
    const away = this.leaveAt * 180;
    part.holder.position.set(place.at[0] + away, place.at[1], place.at[2]);
    const offset = this.camera.position.clone().sub(this.controls.target);
    this.controls.target.set(place.at[0] + away, place.at[1], place.at[2]);
    if (offset.lengthSq() > 0) this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
    this.canvas.dataset.leave = slot ?? "";
    this.canvas.dataset.leaveAt = this.leaveAt.toFixed(2);
    this.leaveFramed = true;
  }

  /** Shows the build at `at`, or the finished ship when `at` is null. Slots not yet begun are hidden. A slot being built is on its way from the stack, with the drones around it. */
  setProgress(at: number | null, steps: readonly { slot: string; start: number; days: number }[] | null): void {
    this.progressAt = at;
    this.progressSteps = steps;
    if (this.built && this.parts.length) this.applyProgress();
  }

  /** Drones fly around the finished ship. A count of 0 clears them. The ship stays as it is. */
  setInspect(count: number, playing = !this.options.reducedMotion, speed = 1): void {
    const next = Math.max(0, Math.min(100, Math.round(count) || 0));
    if (next !== this.inspectCount) this.inspectTargets.clear();
    this.inspectCount = next;
    this.inspectPlaying = playing;
    this.inspectSpeed = Math.max(0.25, Math.min(4, speed));
    if (this.inspectCount === 0) {
      if (this.progressAt === null) this.swarm?.hide();
      this.inspectFirst = null;
      this.inspectMeshes = null;
      delete this.canvas.dataset.inspect;
      delete this.canvas.dataset.inspectPaused;
      delete this.canvas.dataset.drones;
      if (this.progressAt === null) delete this.canvas.dataset.swarm;
      this.wake();
      return;
    }
    this.paintInspect();
    this.wake();
  }

  /** The box gives the flight clearance. Only cast against the visible hull when a drone first stops. */
  private inspectionTarget(index: number, spot: InspectPlace): InspectPlace["part"] {
    const held = this.inspectTargets.get(index);
    if (held) return held;
    if (!this.inspectMeshes) {
      const meshes: Mesh[] = [];
      this.root.updateMatrixWorld(true);
      for (const part of this.parts) {
        part.holder.traverseVisible((node) => {
          if (node instanceof Mesh && !(node instanceof LineSegments2)) meshes.push(node);
        });
      }
      this.inspectMeshes = meshes;
    }
    const origin = new Vector3(...spot.where);
    const aim = new Vector3(...spot.part);
    this.slotRay.set(origin, aim.clone().sub(origin).normalize());
    const hit = this.slotRay.intersectObjects(this.inspectMeshes, false)[0];
    // A ray can pass between struts. In that gap, aim at a vertex of the nearest piece.
    if (!hit) {
      const centre = new Vector3();
      let nearest = Infinity;
      for (const mesh of this.inspectMeshes) {
        const sphere = mesh.geometry.boundingSphere;
        if (!sphere || !mesh.geometry.getAttribute("position")?.count) continue;
        const distance = centre.copy(sphere.center).applyMatrix4(mesh.matrixWorld).distanceToSquared(origin);
        if (distance >= nearest) continue;
        nearest = distance;
        mesh.getVertexPosition(0, aim).applyMatrix4(mesh.matrixWorld);
      }
    }
    const target = asVec(hit?.point ?? aim);
    this.inspectTargets.set(index, target);
    return target;
  }

  /** Puts every drone on its path for the current age. A paused drone aims its light at the hull. */
  private paintInspect(): void {
    const built = this.built;
    if (!built || this.inspectCount === 0 || this.progressAt !== null) return;
    const bounds = built.boundsOf(this.show);
    const hull = { min: bounds.min, max: bounds.max };
    const poses = Array.from({ length: this.inspectCount }, (_, index) => {
      const spot = inspectAt(index, this.inspectCount, this.inspectAge, hull);
      if (index === 0) this.inspectFirst = spot;
      if (!spot.paused) this.inspectTargets.delete(index);
      return {
        where: spot.where,
        part: spot.paused ? this.inspectionTarget(index, spot) : spot.part,
        duty: spot.paused ? ("work" as const) : ("transit" as const),
        task: "inspect",
      };
    });
    this.swarm ??= new SwarmRig(this.root, async (file) => (await loadModel(`${this.options.assets}models/${file}`)).scene, () => this.wake());
    this.swarm.setGlow(this.glowOn);
    const mid: [number, number, number] = [(bounds.min[0] + bounds.max[0]) / 2, (bounds.min[1] + bounds.max[1]) / 2, (bounds.min[2] + bounds.max[2]) / 2];
    const { scale } = inspectionLayout(hull, this.inspectCount);
    this.swarm.show(poses, [], mid, this.options.reducedMotion, Math.min(DRONE_SCALE_MAX, scale), true);
    this.canvas.dataset.swarm = String(this.inspectCount);
    this.needsDraw = true;
  }

  private placeInspect(): void {
    const spot = this.inspectFirst;
    if (!spot || this.progressAt !== null) return;
    const point = this.corner.set(...spot.where).project(this.camera);
    const sx = ((point.x + 1) / 2) * this.canvas.clientWidth;
    const sy = ((1 - point.y) / 2) * this.canvas.clientHeight;
    this.canvas.dataset.inspect = `${Math.round(sx)},${Math.round(sy)}`;
    this.canvas.dataset.inspectPaused = spot.paused ? "1" : "0";
  }

  private applyProgress(): void {
    const built = this.built;
    if (!built) return;
    const places = built.placesOf(this.show);
    const at = this.progressAt;
    const steps = this.progressSteps;
    const restore = at === null || !steps || steps.length === 0;
    if (restore) {
      for (const part of this.parts) {
        const place = places.find((one) => one.slot === part.slot);
        if (!place) continue;
        part.holder.position.set(place.at[0], place.at[1], place.at[2]);
        part.holder.scale.setScalar(1);
        clearArc(part.holder);
        delete part.holder.userData.arcSpin;
        fitTanks(part.holder, 0);
        for (const lines of part.feature) lines.visible = true;
        part.holder.visible = place.shown;
      }
      if (this.inspectCount > 0) {
        this.paintInspect();
        this.applyLeave();
        this.wake();
        return;
      }
      this.swarm?.hide();
      delete this.canvas.dataset.swarm;
      delete this.canvas.dataset.going;
      delete this.canvas.dataset.built;
      delete this.canvas.dataset.showing;
      delete this.canvas.dataset.weld;
      delete this.canvas.dataset.fitout;
      delete this.canvas.dataset.ringSpin;
      delete this.canvas.dataset.swarmNear;
      this.stepMotion(performance.now(), true);
      if (this.progressFramed) this.setAngle(this.homeAngle, false);
      this.progressFramed = false;
      this.applyLeave();
      this.wake();
      return;
    }
    const frame = playFrame(steps, at);
    const shown = places.filter((place) => place.shown && !place.slot.startsWith("beside-"));
    if (shown.length === 0) return;
    const dock: [number, number, number] = [Math.max(...shown.map((place) => place.at[0])) + 40, shown.reduce((sum, place) => sum + place.at[1], 0) / shown.length, 0];
    const slotAt = new Map(shown.map((place) => [place.slot, place.at] as const));
    const fitout: { grown: number; stage: string; slot: string }[] = [];
    for (const part of this.parts) {
      if (part.beside) continue;
      const place = places.find((one) => one.slot === part.slot);
      const step = steps.find((one) => one.slot === part.slot);
      if (!place || !step) continue;
      const seated = grounded(step.slot, frame.done);
      const box = built.parts.find((one) => one.slot === step.slot)?.bounds;
      const span = box ? Math.max(box.max[0] - box.min[0], box.max[1] - box.min[1], box.max[2] - box.min[2]) : 80;
      const fit = assemblyOf(step, frame.day, span);
      const ring = step.slot.includes("ring") || step.slot.includes("wheel");
      if (frame.done.includes(step.slot) && seated) {
        part.holder.position.set(place.at[0], place.at[1], place.at[2]);
        part.holder.scale.setScalar(1);
        clearArc(part.holder);
        delete part.holder.userData.arcSpin;
        fitTanks(part.holder, 0);
        for (const lines of part.feature) lines.visible = true;
        for (const outline of part.outlines) outline.visible = this.look !== "painted";
        part.holder.visible = place.shown;
      } else if (frame.going.includes(step.slot) && seated && fit.grown > 0.02) {
        // a section grows where it belongs; a ring opens as an arc, with no wireframe of the part still to come
        part.holder.position.set(place.at[0], place.at[1], place.at[2]);
        growPart(part.holder, fit.grown, ring);
        const along = ring ? inspectAlong(step, frame.day) : null;
        // the plants finish while the ring is still; spin-up is the last part of the inspection
        const spinning = along !== null && along >= 0.7;
        if (ring) part.holder.userData.arcSpin = spinning ? ((along - 0.7) / 0.3) * 360 : 0;
        if (ring) {
          fitTanks(part.holder, fit.grown);
          const stage = spinning ? "spin" : fitoutOf(fit.grown);
          if (stage) fitout.push({ grown: fit.grown, stage, slot: step.slot });
        }
        const openRing = ring && fit.grown < 0.995;
        for (const lines of [...part.feature, ...part.weld]) lines.visible = !openRing;
        for (const outline of part.outlines) outline.visible = !openRing && this.look !== "painted";
        part.holder.visible = place.shown;
      } else {
        part.holder.scale.setScalar(1);
        clearArc(part.holder);
        delete part.holder.userData.arcSpin;
        fitTanks(part.holder, 0);
        for (const lines of part.feature) lines.visible = true;
        for (const outline of part.outlines) outline.visible = this.look !== "painted";
        part.holder.visible = false;
      }
    }
    const open = frame.going.filter((slot) => grounded(slot, frame.done));
    const workSteps = steps.filter((step) => !frame.going.includes(step.slot) || open.includes(step.slot));
    const count = swarmCount(built.report.variant?.id ?? "") ?? 0;
    const jobs = open.length === 0 ? [] : swarmJobs(workSteps, count, at);
    const ys = shown.map((place) => place.at[1]);
    const poses = carries(jobs, at, workSteps, (slot) => slotAt.get(slot), dock, [Math.min(...ys), Math.max(...ys)]);
    this.swarm ??= new SwarmRig(this.root, async (file) => (await loadModel(`${this.options.assets}models/${file}`)).scene, () => this.wake());
    this.swarm.setGlow(this.glowOn);
    // a drone is drawn larger than life on a big ship, about a fiftieth of its length across, so it reads at the distance the ship is seen from
    const bounds = built.boundsOf(this.show);
    const longest = Math.max(bounds.max[0] - bounds.min[0], bounds.max[1] - bounds.min[1], bounds.max[2] - bounds.min[2]);
    const boxOf = new Map(built.parts.map((part) => [part.slot, part.bounds]));
    const shownAt = performance.now();
    this.swarm.show(
      poses.map((pose) => {
        const box = pose.duty === "work" ? boxOf.get(pose.slot) : undefined;
        const ringSlot = pose.slot.includes("ring") || pose.slot.includes("wheel");
        let where = pose.where;
        if (ringSlot && box && pose.duty === "work") {
          const dx = pose.where[0] - pose.part[0];
          const dz = pose.where[2] - pose.part[2];
          const dist = Math.hypot(dx, dz) || 1;
          const rim = Math.max(Math.hypot(box.min[0], box.min[2]), Math.hypot(box.max[0], box.max[2])) + 18;
          if (dist < rim) where = [pose.part[0] + (dx / dist) * rim, pose.where[1], pose.part[2] + (dz / dist) * rim];
        }
        return {
          where,
          part: pose.part,
          weld: pose.duty === "work",
          duty: pose.duty,
          rank: pose.rank,
          task: pose.task,
          skin: box
            ? {
                min: [pose.part[0] + box.min[0], pose.part[1] + box.min[1], pose.part[2] + box.min[2]] as [number, number, number],
                max: [pose.part[0] + box.max[0], pose.part[1] + box.max[1], pose.part[2] + box.max[2]] as [number, number, number],
              }
            : undefined,
        };
      }),
      jobs.length ? [] : berthRing(count, dock),
      dock,
      this.options.reducedMotion,
      Math.min(DRONE_SCALE_MAX, Math.max(1, longest / DRONE_SHIP_RATIO)),
    );
    this.canvas.dataset.swarmShow = (performance.now() - shownAt).toFixed(2);
    if (poses.some((pose) => pose.duty === "work")) this.canvas.dataset.weld = this.options.reducedMotion ? "dot" : "live";
    else delete this.canvas.dataset.weld;
    this.canvas.dataset.swarm = String(count);
    this.canvas.dataset.going = frame.going.join(" ");
    if (fitout.length > 0) {
      const lead = fitout.reduce((best, one) => (one.grown > best.grown ? one : best));
      this.canvas.dataset.fitout = [lead.stage, ...fitout.map((one) => `${one.slot}:${one.stage}`)].join(" ");
    } else delete this.canvas.dataset.fitout;
    this.canvas.dataset.arc = this.parts
      .filter((part) => part.holder.visible && (part.slot.includes("ring") || part.slot.includes("wheel")))
      .map((part) => `${part.slot}:${String(part.holder.userData.arcStat ?? "whole")}`)
      .join(" ");
    this.canvas.dataset.built = frame.done.filter((slot) => grounded(slot, frame.done)).join(" ");
    this.canvas.dataset.showing = this.parts.filter((part) => !part.beside && part.holder.visible).map((part) => part.slot).join(" ");
    this.canvas.dataset.ringSpin = this.parts
      .filter((part) => typeof part.holder.userData.arcSpin === "number")
      .map((part) => `${part.slot}:${Number(part.holder.userData.arcSpin).toFixed(1)}`)
      .join(" ");
    // motion may be off: the ring still has to take its own angle, or the spin-up stays at 0
    this.stepMotion(performance.now(), true);
    if (!this.progressFramed) {
      this.progressFramed = true;
      this.setAngle({ az: this.homeDirection.az, el: -4 }, false);
    }
    this.wake();
  }

  /** A planet and a craft share the picture only while the orbit world is on: the near plane stays close enough for a metre, and the far plane reaches the stars. */
  private clip(nearFrom: number, far: number): void {
    if (this.options.orbit) {
      this.camera.near = 0.05;
      this.camera.far = 5e13;
      return;
    }
    this.camera.near = Math.max(0.2, nearFrom);
    this.camera.far = far;
  }

  dispose(): void {
    this.disposed = true;
    this.options.compare?.removeEventListener("compare-change", this.compareChanged);
    this.orbitGone?.();
    this.orbitGone = null;
    this.moonNode = null;
    cancelAnimationFrame(this.frame);
    document.removeEventListener("visibilitychange", this.onVisibility);
    document.removeEventListener("keydown", this.onSpace);
    document.removeEventListener("keyup", this.onSpace);
    this.canvas.removeEventListener("wheel", this.onWheel);
    this.resize.disconnect();
    this.controls.dispose();
    this.disposeParts();
    this.clearGhost();
    this.scaleBar?.remove();
    this.thrusters?.dispose();
    this.thrusters = null;
    this.plumes.dispose();
    this.ground?.dispose();
    this.glow?.geometry.dispose();
    (this.glow?.material as Material | undefined)?.dispose();
    for (const material of this.materialCache.values()) material.dispose();
    this.outlineMaterial.dispose();
    for (const texture of this.textures) texture.dispose();
    this.environment.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }

  /** Lets the graphics card have back what the parts took: geometries, the thick lines' materials and a licensed model's own materials and pictures. */
  /** Jets for this rocket, in the rocket's own space, one instanced draw. Off leaves the ship as it was. */
  private mountThrusters(): void {
    this.thrusters?.dispose();
    this.thrusters = null;
    this.root.position.set(0, 0, 0);
    this.canvas.dataset.nozzles = "0";
    this.canvas.dataset.puff = "0";
    if (this.thrusterChoice === "off" || !this.built) return;
    const rocket = this.built.report.variant?.rocket ?? "";
    const variant = this.built.report.variant?.id ?? "";
    const plan = craftJets(rocket, variant);
    if (!plan) return;
    const jets = plan === "ends" ? endQuads(...this.hullBox()) : this.placedJets(plan);
    if (jets.length === 0) return;
    this.thrusters = new ThrusterLayer(this.root, jets, this.thrusterChoice, Boolean(this.options.reducedMotion));
    this.canvas.dataset.nozzles = String(this.thrusters.nozzleCount());
  }

  /** The ship's own box, in the rocket's space, for a quad on each face. */
  private hullBox(): [Vec3, Vec3] {
    const box = new Box3();
    for (const part of this.parts) {
      if (part.beside || !part.holder.visible) continue;
      part.holder.updateWorldMatrix(true, true);
      box.expandByObject(part.holder);
    }
    if (box.isEmpty()) return [[-1, 0, -1], [1, 10, 1]];
    const root = new Matrix4().copy(this.root.matrixWorld).invert();
    box.applyMatrix4(root);
    return [[box.min.x, box.min.y, box.min.z], [box.max.x, box.max.y, box.max.z]];
  }

  /** A craft's own jets, moved from each part into the rocket's space. */
  private placedJets(jets: readonly Jet[]): Jet[] {
    const out: Jet[] = [];
    const at = new Vector3();
    const dir = new Vector3();
    const into = new Matrix4().copy(this.root.matrixWorld).invert();
    for (const one of jets) {
      const part = this.parts.find((view) => view.slot === one.slot && !view.beside);
      if (!part) continue;
      part.holder.updateWorldMatrix(true, false);
      at.set(one.at[0], one.at[1], one.at[2]).applyMatrix4(part.holder.matrixWorld).applyMatrix4(into);
      dir.set(one.dir[0], one.dir[1], one.dir[2]).transformDirection(part.holder.matrixWorld).transformDirection(into);
      out.push({ ...one, slot: "", at: [at.x, at.y, at.z], dir: [dir.x, dir.y, dir.z] });
    }
    return out;
  }

  /** A model that lost the race to a newer one. It never joins the scene, so the ordinary cleanup never sees it. */
  private dropParsed(root: Object3D): void {
    root.traverse((node) => {
      const mesh = node as Mesh;
      mesh.geometry?.dispose();
      if (mesh instanceof SkinnedMesh) mesh.skeleton.dispose();
      const material = mesh.material;
      if (!material) return;
      for (const one of Array.isArray(material) ? material : [material]) {
        const textured = one as Material & Partial<Record<(typeof MODEL_PICTURES)[number], { dispose(): void } | null>>;
        for (const slot of MODEL_PICTURES) textured[slot]?.dispose();
        one.dispose();
      }
    });
  }

  private disposeParts(): void {
    if (this.showcaseExhaust) this.mountShowcase(null);
    this.thrusters?.dispose();
    this.thrusters = null;
    this.swarm?.dispose();
    this.swarm = null;
    this.inspectTargets.clear();
    this.inspectMeshes = null;
    this.inspectFirst = null;
    this.clearPlinths();
    this.freePlumes();
    for (const part of this.parts) {
      part.holder.traverse((node) => {
        (node as Mesh).geometry?.dispose();
        if (node instanceof LineSegments2) (node.material as Material).dispose();
        if (node instanceof SkinnedMesh) node.skeleton.dispose();
      });
      part.model?.traverse((node) => {
        if (!(node instanceof Mesh)) return;
        for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
          for (const slot of MODEL_PICTURES) (material[slot] as Texture | null | undefined)?.dispose();
          material.dispose();
        }
      });
      part.holder.removeFromParent();
    }
  }

  private addGlow(): void {
    if (!this.built || this.glow) return;
    const texture = new CanvasTexture(paintGlow("rgba(108,208,255,0.16)", "rgba(108,208,255,0)"));
    this.textures.push(texture);
    const plane = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = -0.02;
    this.glow = plane;
    this.scene.add(plane);
    this.fitGlow();
  }

  /** The pool of light is as wide as what stands in it. */
  private fitGlow(): void {
    if (!this.built || !this.glow) return;
    const { min, max } = this.built.boundsOf(this.show);
    const span = Math.max(max[0] - min[0], max[2] - min[2]);
    this.glow.scale.setScalar(span * 3);
    this.glow.position.x = (min[0] + max[0]) / 2;
    this.glow.position.z = (min[2] + max[2]) / 2;
  }

  private onVisibility = () => {
    this.showcaseAt = 0;
    if (!document.hidden) this.wake();
  };

  private touched(): void {
    this.controls.autoRotate = false;
    this.pose = null;
    this.wake();
  }

  private wake(): void {
    // the view's own spin is not someone touching it: without this a spin would never settle
    if (!this.inTick) {
      this.lastActive = performance.now();
      this.flameUntil = this.lastActive + FLAME_SETTLE_MS;
    }
    this.needsDraw = true;
    if (!this.frame && this.visible && !document.hidden && !this.disposed) this.frame = requestAnimationFrame(this.tick);
  }

  /** Labels on the parts: each follows its part as the model turns, hides with its part, and gives way to a label drawn before it that it would cover. Null takes them away. */
  setMarks(marks: readonly ViewerMark[] | null): void {
    for (const { el } of this.marks) el.remove();
    this.marks = [];
    if (!marks || marks.length === 0) {
      if (this.besideEls.size === 0) {
        this.markHost?.remove();
        this.markHost = null;
      }
      return;
    }
    this.hostOfMarks();
    for (const mark of marks) {
      const el = document.createElement("span");
      el.dataset.mark = mark.id;
      el.textContent = mark.text;
      el.style.cssText = mark.numbered
        ? "position:absolute;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:#f2c14e;color:#0b111b;font-weight:700;text-align:center;line-height:22px;will-change:transform;display:none"
        : "position:absolute;left:0;top:0;padding:1px 5px;border-left:2px solid #f2c14e;color:#e6edf6;background:rgba(11,17,27,0.72);white-space:nowrap;will-change:transform;display:none";
      this.hostOfMarks().appendChild(el);
      this.marks.push({ mark, el });
    }
    this.wake();
  }

  private hostOfMarks(): HTMLElement {
    if (!this.markHost) {
      const host = document.createElement("div");
      host.className = "marks";
      host.setAttribute("aria-hidden", "true");
      host.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none;font:11px/1.2 system-ui,sans-serif";
      this.holder.appendChild(host);
      this.markHost = host;
    }
    return this.markHost;
  }

  /** What stands beside the craft is named: a caption under its own foot, kept inside the picture. A picture built with names names every craft, the rocket too; otherwise only the one beside it is. A craft that flies in space adds the plinth's words on a second line. */
  private placeBeside(): void {
    this.canvas.dataset.partNames = this.floating ? "hover" : "";
    if (!this.nameLabels) {
      for (const el of this.besideEls.values()) el.remove();
      this.besideEls.clear();
      this.markSmall();
      return;
    }
    const names = this.built?.names ?? [];
    const labels = names.length ? names.map((text, index) => ({ craft: index - 1, text })) : this.parts.some((part) => part.beside) ? [{ craft: 0, text: besideLabel() }] : [];
    for (const [craft, el] of this.besideEls) {
      if (labels.some((label) => label.craft === craft)) continue;
      el.remove();
      this.besideEls.delete(craft);
    }
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (width < 1 || height < 1) return;
    const spots: { el: HTMLElement; footX: number; footY: number }[] = [];
    const boxes = this.craftBoxes();
    for (const { craft, text } of labels) {
      const foot = this.footScreen(craft);
      let el = this.besideEls.get(craft);
      if (!el) {
        el = document.createElement("span");
        el.dataset.besideLabel = "";
        el.style.cssText = "position:absolute;left:0;top:0;box-sizing:border-box;width:max-content;padding:1px 5px;color:#e6edf6;background:rgba(11,17,27,0.72);text-align:center;will-change:transform;display:none";
        this.hostOfMarks().appendChild(el);
        this.besideEls.set(craft, el);
      }
      const box = boxes.find((one) => one.craft === craft);
      const screen = box ? this.screenBox(box.min, box.max) : null;
      const footIn = Boolean(foot && foot.visible && foot.x >= 0 && foot.y >= 0 && foot.x <= width && foot.y <= height);
      const boxIn = Boolean(screen && screen.maxX >= 0 && screen.maxY >= 0 && screen.minX <= width && screen.minY <= height);
      const outside = !boxIn && (this.options.compare || (this.floating && !footIn));
      const line = outside && this.offScreen ? `${text} · ${this.offScreen}` : text;
      const note = !this.floating && foot?.flies && names.length ? this.scaleNote : "";
      const caption = note ? `${line}\n${note}` : line;
      if (el.dataset.caption !== caption) {
        el.dataset.caption = caption;
        el.replaceChildren(document.createTextNode(line));
        if (note) {
          el.append(document.createElement("br"));
          const mark = document.createElement("span");
          mark.dataset.scaleNote = "";
          mark.textContent = note;
          mark.style.color = "#f2c14e";
          el.append(mark);
        }
      }
      el.style.maxWidth = `${Math.max(40, width - 8)}px`;
      if (this.clockNow || (!this.options.compare && !this.floating && (!foot || !foot.visible))) {
        el.style.display = "none";
        continue;
      }
      el.style.display = "block";
      el.style.transform = "translate(0px,0px)";
      spots.push({ el, footX: foot?.x ?? 0, footY: foot?.y ?? 0 });
    }
    if (this.floating || this.options.compare) {
      let y = 8;
      for (const spot of spots) {
        const w = spot.el.offsetWidth;
        spot.el.style.transform = `translate(${Math.round(width - w - 8)}px,${y}px)`;
        y += (spot.el.offsetHeight || 16) + 4;
      }
      this.markSmall();
      return;
    }
    const placed = placeNameLabels(
      spots.map((spot) => ({ footX: spot.footX, footY: spot.footY, w: spot.el.offsetWidth, h: spot.el.offsetHeight || 16 })),
      width,
      height,
    );
    spots.forEach((spot, index) => {
      const at = placed[index];
      if (!at) return;
      spot.el.style.transform = `translate(${Math.round(at.x)}px,${Math.round(at.y)}px)`;
    });
    this.markSmall();
  }

  /** A craft drawn smaller than about 12 px gets a ring at its centre, with its name and size, so a metre-long drone is not lost beside a stack. */
  private markSmall(): void {
    const host = this.markHost;
    if (host) for (const old of host.querySelectorAll("[data-craft-mark]")) old.remove();
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (width < 1 || height < 1 || !this.built) return;
    const names = this.built.names ?? [];
    const labels = names.length ? names.map((text, index) => ({ craft: index - 1, text })) : [];
    for (const box of this.craftBoxes()) {
      const screen = this.screenBox(box.min, box.max);
      if (!screen) continue;
      const span = Math.max(screen.maxX - screen.minX, screen.maxY - screen.minY);
      if (span >= 12) continue;
      const ring = document.createElement("div");
      ring.dataset.craftMark = String(box.craft);
      const cx = (screen.minX + screen.maxX) / 2;
      const cy = (screen.minY + screen.maxY) / 2;
      ring.style.cssText = `position:absolute;z-index:3;left:${Math.round(cx)}px;top:${Math.round(cy)}px;width:28px;height:28px;margin:-14px 0 0 -14px;border:3px solid #f2c14e;border-radius:50%;box-shadow:0 0 0 2px rgba(11,17,27,0.85);pointer-events:none`;
      const caption = document.createElement("span");
      caption.textContent = labels.find((one) => one.craft === box.craft)?.text ?? box.rocket;
      caption.style.cssText = `position:absolute;top:-2px;white-space:nowrap;color:#e6edf6;background:rgba(11,17,27,0.72);padding:1px 5px;${cx > width * 0.6 ? "right:20px" : "left:20px"}`;
      ring.append(caption);
      this.hostOfMarks().appendChild(ring);
    }
  }

  /** The part under the pointer, named beside it, on a floating picture. */
  private nameUnder(event: PointerEvent): void {
    if (this.canvas.dataset.partNames !== "hover" || !this.built) return;
    const host = this.markHost;
    const slot = this.slotUnder(event);
    let tip = host?.querySelector("[data-part-tip]") as HTMLElement | null;
    if (!slot) {
      tip?.remove();
      return;
    }
    const named = [...this.built.parts, ...this.built.beside].find((part) => part.slot === slot);
    const text = named?.record.name ?? slot;
    if (!tip) {
      tip = document.createElement("div");
      tip.dataset.partTip = "";
      tip.style.cssText = "position:absolute;z-index:2;padding:1px 5px;color:#e6edf6;background:rgba(11,17,27,0.8);pointer-events:none;white-space:nowrap";
      this.hostOfMarks().appendChild(tip);
    }
    tip.textContent = text;
    const rect = this.holder.getBoundingClientRect();
    tip.style.left = `${Math.round(event.clientX - rect.left + 12)}px`;
    tip.style.top = `${Math.round(event.clientY - rect.top + 12)}px`;
  }

  /** The middle of a craft's foot, in CSS pixels, and whether that craft flies in space. */
  private footScreen(craft: number): { x: number; y: number; flies: boolean; visible: boolean } | null {
    const box = this.craftBoxes().find((one) => one.craft === craft);
    if (!box) return null;
    this.camera.updateMatrixWorld();
    const point = new Vector3((box.min[0] + box.max[0]) / 2, box.min[1], (box.min[2] + box.max[2]) / 2).project(this.camera);
    return {
      x: ((point.x + 1) / 2) * this.canvas.clientWidth,
      y: ((1 - point.y) / 2) * this.canvas.clientHeight,
      flies: fliesInSpace(box.rocket),
      visible: point.z < 1,
    };
  }

  /** A fleet ship that is small on screen drops its fittings and its shadow, which are the draws that shimmer there. A full-size ship keeps both. The first decision is instant; a later one fades. */
  private applyFittingLod(dtMs: number): void {
    if (this.progressAt !== null) return;
    const small = this.fleetIsSmall();
    const target = small ? 0 : 1;
    if (this.lodSmall === null) {
      this.lodSmall = small;
      this.lodFade = target;
      this.renderer.shadowMap.enabled = this.shadows && !small;
      this.paintFittings(target);
    } else if (small !== this.lodSmall) this.lodSmall = small;
    if (this.lodFade !== target) {
      const step = dtMs / 200;
      this.lodFade = target === 1 ? Math.min(1, this.lodFade + step) : Math.max(0, this.lodFade - step);
      this.paintFittings(this.lodFade);
      if (this.lodFade === target) this.renderer.shadowMap.enabled = this.shadows && !small;
      else this.needsDraw = true;
    }
    this.canvas.dataset.lod = this.lodFade === 0 ? "small" : this.lodFade === 1 ? "full" : "fade";
  }

  /** Draws the fittings at `level`, from gone to solid. A fade uses its own material, disposed at either end, so the shared one never keeps a second program's vertex arrays. */
  private paintFittings(level: number): void {
    const fleet = new Set([...(this.built?.parts ?? []), ...(this.built?.beside ?? [])].filter((part) => part.record.rocket.startsWith("fleet-")).map((part) => part.slot));
    for (const part of this.parts) {
      if (!fleet.has(part.slot) || !part.code.visible) continue;
      for (const face of part.faces) if (FITTING.has(face.name)) fadeFitting(face.mesh, level);
    }
  }

  /** True when a fleet craft's shorter side is under the off line, and it stays small until it passes the on line. A picture with no fleet craft stays full. */
  private fleetIsSmall(): boolean {
    const boxes = this.craftBoxes().filter((box) => box.rocket.startsWith("fleet-"));
    if (boxes.length === 0) return false;
    this.camera.updateMatrixWorld();
    let shortest = Infinity;
    for (const box of boxes) {
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const x of [box.min[0], box.max[0]]) {
        for (const y of [box.min[1], box.max[1]]) {
          for (const z of [box.min[2], box.max[2]]) {
            const point = this.corner.set(x, y, z);
            if (this.options.compare) point.applyMatrix4(this.root.matrixWorld);
            point.project(this.camera);
            const sx = ((point.x + 1) / 2) * this.canvas.clientWidth;
            const sy = ((1 - point.y) / 2) * this.canvas.clientHeight;
            minX = Math.min(minX, sx);
            maxX = Math.max(maxX, sx);
            minY = Math.min(minY, sy);
            maxY = Math.max(maxY, sy);
          }
        }
      }
      shortest = Math.min(shortest, maxX - minX, maxY - minY);
    }
    this.canvas.dataset.lodSpan = String(Math.round(shortest));
    const limit = (this.lodSmall ?? this.lodWas) ? FITTING_ON : FITTING_OFF;
    return shortest < limit;
  }

  private lineCraft = "";
  private costDirty = true;
  private compareKey = "";
  private compareZoom = 1;
  private freeFit = 0;
  private freePivot = new Vector3();
  private freeAngle = "";
  private turningCraft = false;
  private compareMove: { start: number; target: Vector3; offset: Vector3 } | null = null;

  private isLine(part: PartView): boolean {
    return this.lineCraft.split(",").includes(String(part.craft + 1));
  }

  private compareChanged = (): void => {
    if (this.lineCraft !== (this.options.compare?.dataset.line ?? "")) this.setLook(this.look);
    this.wake();
  };

  private countCraft(): void {
    // A stand-in can be much cheaper than the painted model it will give way to.
    if (this.look === "painted" && this.parts.some((part) => part.modelState === "loading" && !this.isLine(part))) {
      delete this.canvas.dataset.craftCost;
      this.costDirty = false;
      return;
    }
    const costs: { triangles: number; pictures: Set<Texture> }[] = [];
    for (const part of this.parts) {
      costs[part.craft + 1] ??= { triangles: 0, pictures: new Set() };
      const cost = costs[part.craft + 1]!;
      part.holder.traverseVisible((node) => {
        if (!(node instanceof Mesh)) return;
        const geometry = node.geometry;
        cost.triangles += (geometry.index?.count ?? geometry.getAttribute("position")?.count ?? 0) / 3;
        for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
          for (const key of MODEL_PICTURES) {
            const picture = (material as MeshStandardMaterial)[key];
            if (picture) cost.pictures.add(picture);
          }
        }
      });
    }
    this.canvas.dataset.maxTexture = String(this.renderer.capabilities.maxTextureSize);
    this.canvas.dataset.craftCost = costs.map((cost) => `${Math.round(cost.triangles)}:${cost.pictures.size}`).join(",");
    this.costDirty = false;
  }

  private frameCompare(now: number): boolean {
    const page = this.options.compare;
    const angle = this.drivenAngle();
    if (!page?.dataset.camera || !angle || !this.driven || this.canvas.dataset.pivot !== "craft" || !this.built) return false;
    const { camera: mode, turn, follow, picks } = page.dataset;
    const boxes = this.craftBoxes();
    const selected = new Set((picks ?? "").split(",").filter(Boolean).map(Number));
    const picked = boxes.filter((box) => selected.has(box.craft + 1));
    const followed = boxes.find((box) => String(box.craft + 1) === follow);
    // choosing a craft in the free view leaves the view where it is: only a view taken by hand from Follow selected keeps to it
    const useSelection = mode === "selected" || (mode === "free" && Boolean(page.dataset.hand));
    const wanted = mode === "all" ? boxes : useSelection && picked.length ? picked : followed ? [followed] : boxes;
    if (!wanted.length) return false;

    const bounds = new Box3();
    for (const box of wanted) {
      bounds.expandByPoint(new Vector3(...box.min));
      bounds.expandByPoint(new Vector3(...box.max));
    }
    const target = bounds.getCenter(new Vector3());
    const zoom = Math.max(1e-12, this.driven.zoom);
    const key = `${mode}:${turn}:${wanted.map((box) => box.craft).join(",")}`;
    if (key !== this.compareKey) {
      if (mode === "free") {
        this.freePivot.copy(target);
        this.freeFit = this.compareKey ? Number(this.canvas.dataset.reach ?? 0) * this.compareZoom : 0;
      }
      if (this.compareKey && !this.options.reducedMotion && !(mode === "free" && page.dataset.hand)) {
        this.compareMove = {
          start: now,
          target: this.controls.target.clone(),
          offset: this.camera.position.clone().sub(this.controls.target),
        };
      } else this.compareMove = null;
      this.compareKey = key;
      this.pose = null;
    }
    const half = MathUtils.degToRad(this.camera.fov / 2);
    const narrow = Math.atan(Math.tan(half) * Math.min(1, this.camera.aspect) * 0.84);
    const fit = bounds.getSize(new Vector3()).length() / (2 * Math.sin(narrow));
    let reach: number;
    if (mode === "follow") {
      const one = wanted[0];
      reach = Math.max(fit, frameFor(one.min, one.max, this.homeDirection, this.camera.aspect).distance) / zoom;
    } else if (mode !== "free") reach = fit;
    else {
      if (!this.freeFit) this.freeFit = boxes.length > 1 ? Math.max(this.orbitFit, fit) : this.orbitFit || fit;
      reach = this.freeFit / zoom;
      const angleKey = `${angle.az}:${angle.el}:${this.driven.roll}`;
      if (turn === "camera" && page.getAttribute("edges") !== "wrap" && this.freeAngle !== angleKey) this.freePivot.copy(target);
      this.freeAngle = angleKey;
      target.copy(this.freePivot);
    }

    const direction = new Vector3(...this.drivenDirection(angle));
    const up = new Vector3(...rolledUp(asVec(direction), this.driven.roll ?? 0));
    const world = this.scene.getObjectByName("orbit-world");
    const globe = world?.getObjectByName("earth");
    if (mode === "planet" && globe instanceof Mesh && globe.geometry instanceof SphereGeometry) {
      const here = target.clone().sub(globe.position);
      const horizon = Math.acos(Math.min(1, globe.geometry.parameters.radius / here.length()));
      const vertical = here.normalize();
      const tangent = direction.clone().projectOnPlane(vertical).normalize();
      const elevation = horizon - half * 0.65;
      direction.copy(tangent.multiplyScalar(Math.cos(elevation))).addScaledVector(vertical, Math.sin(elevation));
      up.copy(vertical);
    } else if (turn === "camera" && world && reach < 1_000_000) {
      // An inclined orbit crosses the horizon even when the reader changes only Angle.
      const axis = new Vector3(0, 1, 0).applyAxisAngle(new Vector3(1, 0, 0), MathUtils.degToRad(22));
      const yaw = MathUtils.degToRad(-this.driven.yaw);
      const incline = new Quaternion().setFromAxisAngle(axis, yaw)
        .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -yaw));
      direction.applyQuaternion(incline);
      up.applyQuaternion(incline);
    }
    if (turn === "craft") {
      this.turningCraft = true;
      const home = new Vector3(...directionOf(this.homeDirection));
      const fixed = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(home, new Vector3(), new Vector3(0, 1, 0)));
      const turned = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(direction, new Vector3(), up));
      this.root.quaternion.copy(fixed.multiply(turned.invert()));
      this.root.position.copy(target).sub(target.clone().applyQuaternion(this.root.quaternion));
      direction.copy(home);
      up.set(0, 1, 0);
    } else if (this.turningCraft) {
      this.turningCraft = false;
      this.root.quaternion.identity();
      this.root.position.set(0, 0, 0);
    }
    if (this.compareMove) {
      const from = this.compareMove;
      const t = Math.min(1, (now - from.start) / 600);
      const ease = t * t * (3 - 2 * t);
      target.lerpVectors(from.target, target, ease);
      const length = from.offset.length();
      direction.lerpVectors(from.offset.clone().normalize(), direction, ease).normalize();
      reach = length + (reach - length) * ease;
      if (t === 1) this.compareMove = null;
    }
    this.controls.target.copy(target);
    this.camera.position.copy(target).addScaledVector(direction, reach);
    this.camera.up.copy(up);
    this.camera.lookAt(target);
    this.camera.zoom = mode === "free" ? this.globeFrame(reach) : 1;
    const { panX, panY } = this.driven;
    if (mode === "free" && (panX || panY)) {
      const width = Math.max(1, this.holder.clientWidth);
      const height = Math.max(1, this.holder.clientHeight);
      this.camera.setViewOffset(width, height, -panX, -panY, width, height);
    } else this.camera.clearViewOffset();
    this.clip(Math.max(0.01, reach / 1000), reach * 8);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.compareZoom = zoom;
    this.canvas.dataset.reach = String(reach);
    if (globe instanceof Mesh && globe.geometry instanceof SphereGeometry) {
      const toEarth = globe.position.clone().sub(this.camera.position);
      const limb = Math.asin(Math.min(1, globe.geometry.parameters.radius / toEarth.length()));
      this.canvas.dataset.limb = String(this.orbitOn && toEarth.angleTo(direction.clone().negate()) <= limb + half);
    }
    return this.compareMove !== null;
  }

  placeCraft(finish: boolean): void {
    if (finish) {
      this.setLook(this.look);
      this.setLights(this.lightsMode);
    }
    this.touched();
    this.wake();
  }

  private positionCraft(): void {
    if (!this.stage) return;
    for (const box of this.craftBoxes(false)) {
      const group = this.craftGroups.get(box.craft);
      const pose = this.stage.poses[box.craft + 1];
      if (!group || !pose) continue;
      const center = new Vector3(...box.min).add(new Vector3(...box.max)).multiplyScalar(0.5);
      group.quaternion.copy(standTurn(pose.turn));
      const spin = standTurn(spinAxis(pose, box.rocket));
      if (pose.spin === "long") group.quaternion.multiply(spin);
      else group.quaternion.premultiply(spin);
      group.position.set(...pose.at).add(center).sub(center.clone().applyQuaternion(group.quaternion));
      group.updateMatrix();
    }
  }

  /** Each part is looked up once so the walk fits in a frame. */
  private craftBoxes(placed = true): { craft: number; rocket: string; min: Vec3; max: Vec3 }[] {
    const ship = this.built;
    if (!ship) return [];
    const bySlot = new Map<string, (typeof ship.parts)[number]>();
    for (const part of ship.parts) bySlot.set(part.slot, part);
    for (const part of ship.beside) bySlot.set(part.slot, part);
    const boxes = new Map<number, { craft: number; rocket: string; min: Vec3; max: Vec3 }>();
    for (const view of this.parts) {
      if (!view.holder.visible) continue;
      const built = bySlot.get(view.slot);
      if (!built) continue;
      const at = view.holder.position;
      const have = boxes.get(view.craft);
      boxes.set(view.craft, {
        craft: view.craft,
        rocket: built.record.rocket,
        min: [Math.min(have?.min[0] ?? Infinity, at.x + built.bounds.min[0]), Math.min(have?.min[1] ?? Infinity, at.y + built.bounds.min[1]), Math.min(have?.min[2] ?? Infinity, at.z + built.bounds.min[2])],
        max: [Math.max(have?.max[0] ?? -Infinity, at.x + built.bounds.max[0]), Math.max(have?.max[1] ?? -Infinity, at.y + built.bounds.max[1]), Math.max(have?.max[2] ?? -Infinity, at.z + built.bounds.max[2])],
      });
    }
    if (placed) for (const box of boxes.values()) {
      const group = this.craftGroups.get(box.craft);
      if (!group) continue;
      const bounds = new Box3(new Vector3(...box.min), new Vector3(...box.max)).applyMatrix4(group.matrix);
      box.min = asVec(bounds.min);
      box.max = asVec(bounds.max);
    }
    return [...boxes.values()];
  }

  /** Stands a marked plinth under each craft that flies in space, when the picture names the craft. The plinth is not in the camera's box. A floating picture has none. */
  private fitPlinths(): void {
    this.clearPlinths();
    const feet: Footprint[] = this.floating || !this.built?.names.length ? [] : this.craftBoxes().filter((box) => fliesInSpace(box.rocket)).map((box) => ({ min: box.min, max: box.max }));
    this.plinths = plinthGroup(feet);
    if (feet.length) this.root.add(this.plinths);
    this.canvas.dataset.plinth = feet.length ? "on" : "off";
  }

  private clearPlinths(): void {
    const group = this.plinths;
    this.plinths = null;
    if (!group) return;
    const materials = new Set<Material>();
    group.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      node.geometry.dispose();
      if (!Array.isArray(node.material)) materials.add(node.material);
    });
    for (const material of materials) material.dispose();
    group.removeFromParent();
  }

  /** Put the labels where their parts are now. */
  private placeMarks(): void {
    if (this.marks.length === 0) return;
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    const taken: { x: number; y: number; w: number; h: number }[] = [];
    const world = new Vector3();
    for (const { mark, el } of this.marks) {
      const part = this.parts.find((p) => p.slot === mark.slot);
      if (part && !part.holder.visible) {
        el.style.display = "none";
        continue;
      }
      world.set(...mark.at);
      if (part && mark.rest) world.add(new Vector3(part.holder.position.x - mark.rest[0], part.holder.position.y - mark.rest[1], part.holder.position.z - mark.rest[2]));
      world.project(this.camera);
      const x = ((world.x + 1) / 2) * width;
      const y = ((1 - world.y) / 2) * height;
      const w = mark.numbered ? 22 : mark.text.length * 6.2 + 12;
      const h = mark.numbered ? 22 : 16;
      const ok = world.z < 1 && x > -w && x < width + w && y > -h && y < height + h && !taken.some((r) => Math.abs(r.x - x) < (r.w + w) / 2 && Math.abs(r.y - y) < (r.h + h) / 2);
      if (!ok) {
        el.style.display = "none";
        continue;
      }
      taken.push({ x, y, w, h });
      el.style.display = "block";
      el.style.transform = `translate(${Math.round(x + (mark.numbered ? 0 : 6))}px,${Math.round(y - (mark.numbered ? 0 : 8))}px)`;
    }
  }

  /** Show only some slots and fly to look at them: an inset. Null puts the ship back as it was. */
  focusOn(focus: ViewerFocus | null): void {
    if (!this.built || this.clockNow) return;
    if (!focus) {
      this.focusNow = null;
      if (!this.focusing) return;
      this.focusing = false;
      const places = this.built.placesOf(this.show);
      for (const part of this.parts) {
        const place = places.find((p) => p.slot === part.slot);
        if (place) {
          part.holder.position.set(...place.at);
          part.holder.quaternion.copy(standTurn(place.turn));
          part.holder.visible = place.shown;
        }
      }
      this.scaleZoom = null;
      this.startPose(this.framingFor(this.currentAngle()), SIZE_EASE_MS, false, true);
      this.relight();
      return;
    }
    this.focusing = true;
    this.focusNow = focus;
    // a craft with a second state is looked at as it stands
    const places = this.built.placesOf(this.show === "apart" && this.built.parts.some((part) => part.record.stands) ? "apart" : "together");
    for (const part of this.parts) {
      const place = places.find((p) => p.slot === part.slot);
      if (place) {
        part.holder.position.set(...place.at);
        part.holder.quaternion.copy(standTurn(place.turn));
      }
      part.holder.visible = focus.slots.includes(part.slot) && place?.shown !== false;
    }
    const dir = new Vector3(...focus.direction).normalize().multiplyScalar(focus.distance);
    this.scaleZoom = null;
    this.startPose({ target: focus.target, position: [focus.target[0] + dir.x, focus.target[1] + dir.y, focus.target[2] + dir.z], distance: focus.distance } as ReturnType<RocketViewer["framingFor"]>, SIZE_EASE_MS, false, true);
    this.controls.minDistance = focus.distance * 0.04;
    this.controls.maxDistance = Math.max(focus.distance * 3, this.camera.position.distanceTo(this.controls.target));
    // a far plane that reaches every part on show: a close look at a small thing beside a very large one keeps the large one whole
    const { min, max } = this.built.boundsOf(this.show);
    const all = Math.hypot(...[0, 1, 2].map((i) => Math.max(Math.abs(min[i] - focus.target[i]), Math.abs(max[i] - focus.target[i])))) + focus.distance;
    this.clip(focus.distance / 80, Math.max(focus.distance * 10, this.camera.position.distanceTo(this.controls.target) * 4, all));
    this.camera.updateProjectionMatrix();
    this.relight();
    this.wake();
  }

  private tick = (now: number) => {
    this.frame = 0;
    if (!this.visible || document.hidden || this.disposed) return;
    // shaders are being built: the picture waits, and a turning ring keeps its clock so the wait does not freeze it
    if (this.compiling > 0) {
      if ((this.motionOn || this.arraysTracking) && !this.clockNow) this.stepMotion(now);
      if (!this.frame) this.frame = requestAnimationFrame(this.tick);
      return;
    }
    this.inTick = true;
    this.stepPaintFade(now);
    this.clock.update(now);
    const dt = Math.min(this.clock.getDelta(), 0.1);
    const ambient = !this.options.reducedMotion && now - this.lastActive < idleStopMs(this.options.idleStopSeconds);
    const t = this.tilt;
    const dA = (t.azimuth - t.applied.azimuth) * 0.12;
    const dP = (t.polar - t.applied.polar) * 0.12;
    if (Math.abs(dA) > 1e-5 || Math.abs(dP) > 1e-5) {
      if (this.driven) this.drivenDirty = true;
      else this.orbit(dA, dP);
      t.applied.azimuth += dA;
      t.applied.polar += dP;
      this.needsDraw = true;
    }
    if (this.drivenDirty) {
      this.drivenDirty = false;
      this.lens();
      if (!this.pose) this.applyDriven();
      this.needsDraw = true;
    }
    if (this.ghost && this.ghost.start === null) {
      this.ghost.start = now;
      if (this.pose) this.pose.clock = performance.now();
    }
    if (this.pose) {
      const { from, to, ms, moveParts, log, capped } = this.pose;
      // a gap longer than one frame is the page building the next craft, not time the ease should skip
      const now = performance.now();
      const gap = Math.max(0, now - this.pose.clock);
      this.pose.elapsed += capped ? Math.min(40, gap) : gap;
      this.pose.clock = now;
      const k = Math.min(1, this.pose.elapsed / ms);
      const e = easeInOut(k);
      if (log) {
        this.easeSteps += 1;
        this.canvas.dataset.ease = String(this.easeSteps);
      }
      this.controls.target.lerpVectors(from.target, to.target, e);
      // round the circle, not through the rocket
      const a = new Spherical().setFromVector3(from.offset);
      const b = new Spherical().setFromVector3(to.offset);
      let dTheta = b.theta - a.theta;
      while (dTheta > Math.PI) dTheta -= 2 * Math.PI;
      while (dTheta < -Math.PI) dTheta += 2 * Math.PI;
      const radius = log ? easedDistance(a.radius, b.radius, k) : MathUtils.lerp(a.radius, b.radius, e);
      const s = new Spherical(radius, MathUtils.lerp(a.phi, b.phi, e), a.theta + dTheta * e);
      const aim = this.drivenAngle();
      if (aim) s.setFromVector3(new Vector3(...this.drivenDirection(aim)).setLength(s.radius));
      this.camera.position.copy(this.controls.target).add(new Vector3().setFromSpherical(s));
      if (this.scaleZoom) {
        this.camera.zoom = log ? easedDistance(this.scaleZoom.from, this.scaleZoom.to, k) : MathUtils.lerp(this.scaleZoom.from, this.scaleZoom.to, e);
        this.camera.updateProjectionMatrix();
      }
      if (moveParts)
        for (const part of this.parts) {
          // lifts clear first, then across, then down: a stage does not slide through another
          const across = Math.min(1, Math.max(0, (e - 0.15) / 0.7));
          part.holder.position.set(MathUtils.lerp(part.from[0], part.to[0], across), MathUtils.lerp(part.from[1], part.to[1], e), MathUtils.lerp(part.from[2], part.to[2], across));
          part.holder.quaternion.slerpQuaternions(part.turnFrom, part.turnTo, across);
        }
      this.needsDraw = true;
      if (k >= 1) {
        const done = this.pose.moveParts;
        this.pose = null;
        if (this.scaleZoom && this.built) this.limits(this.framingFor(this.currentAngle()).distance);
        this.scaleZoom = null;
        if (done) this.finishParts();
        this.drivenDirty = this.driven !== null;
      }
    }
    if (!ambient) this.controls.autoRotate = false;
    const flying = this.clockNow?.playing ?? false;
    if (flying && this.clockNow) {
      this.clockNow.advance(dt);
      this.applyFlight();
      this.options.onFlight?.();
    }
    const motioning = this.motionOn && !this.clockNow;
    if (motioning || this.arraysTracking) this.stepMotion(now);
    const inspecting = this.inspectCount > 0 && this.progressAt === null && this.built !== null && this.inspectPlaying;
    if (inspecting) {
      this.inspectAge += dt * this.inspectSpeed;
      if (now - this.inspectDrawn >= MOTION_GAP_MS) {
        this.inspectDrawn = now;
        this.paintInspect();
      }
    }
    const welding = (this.swarm?.live() ?? false) && !this.options.reducedMotion;
    if (welding) {
      this.swarm?.step(now / 1000);
      this.needsDraw = true;
    }
    const worldTurning = this.orbitOn && this.turnWorld !== null && this.worldRate !== 0 && !this.options.reducedMotion;
    if (worldTurning && this.turnWorld && now - this.worldAt >= MOTION_GAP_MS) {
      // a gap longer than a few frames is the page being hidden or busy, not time the Earth should catch up on
      const seconds = this.worldAt === 0 ? MOTION_GAP_MS / 1000 : Math.min(0.1, (now - this.worldAt) / 1000);
      this.worldAt = now;
      this.canvas.dataset.worldTurn = this.turnWorld(seconds * this.worldRate).toFixed(3);
      this.needsDraw = true;
    }
    this.canvas.dataset.worldTurning = worldTurning ? "true" : "false";
    const showcasing = this.showcaseExhaust !== null && this.showcaseVisible && !this.showcasePaused && !this.options.reducedMotion;
    const exhaustFrame = showcasing && now - this.showcaseAt >= MOTION_GAP_MS;
    if (exhaustFrame && this.showcaseExhaust) {
      this.showcaseTime += this.showcaseAt ? Math.min(0.067, (now - this.showcaseAt) / 1000) : 0;
      this.showcaseAt = now;
      this.showcaseExhaust.setTime(this.showcaseTime);
      this.plumes.setTime(this.showcaseTime);
      this.canvas.dataset.showcaseTime = this.showcaseTime.toFixed(3);
    }
    const pulsing = this.showcaseExhaust === null && this.hasPulse && (this.lightsMode !== "off" || this.stage?.poses.some((pose) => pose.lights && pose.lights !== "off")) && !this.options.reducedMotion;
    if (pulsing && now - this.lampDrawn >= MOTION_GAP_MS) {
      this.lampDrawn = now;
      this.applyLamps(now / 1000);
      // a ship that is already moving draws on its own clock: the flash rides that draw, so the two together stay at thirty a second
      if (!motioning) this.needsDraw = true;
    }
    const flaming = this.burningNow > 0 && !this.options.reducedMotion && (flying || performance.now() < this.flameUntil);
    if (!this.showcaseExhaust && flaming && now - this.flameDrawn >= FLAME_GAP_MS) {
      this.flameDrawn = now;
      this.plumes.setTime(now / 1000);
      this.needsDraw = true;
    }
    if (this.ghost) {
      const elapsed = now - (this.ghost.start ?? now);
      if (elapsed >= 2000) this.clearGhost();
      else {
        this.ghost.material.opacity = 0.65 * Math.min(1, (2000 - elapsed) / 500);
        this.needsDraw = true;
      }
    }
    const spinning = ambient && this.stage && advanceSpin(this.stage.poses, dt);
    if (spinning) this.needsDraw = true;
    if (this.needsDraw || this.pose) this.positionCraft();
    this.coastDrift(dt);
    const awake = now - this.lastActive < idleStopMs(this.options.idleStopSeconds);
    const drift = this.thrusters?.step(dt, awake) ?? null;
    if (drift) {
      this.root.position.set(drift.x, drift.y, drift.z);
      this.canvas.dataset.puff = String(this.thrusters?.puffCount() ?? 0);
      this.needsDraw = true;
    }
    const changed = this.controls.update(dt);
    if (this.needsDraw || changed || this.pose || exhaustFrame) {
      this.syncSizes();
      if (this.swarm) {
        const began = performance.now();
        this.canvas.dataset.swarmNear = String(this.swarm.lod([this.camera.position.x, this.camera.position.y, this.camera.position.z]));
        this.canvas.dataset.swarmLod = (performance.now() - began).toFixed(3);
        if (this.inspectCount > 0) this.canvas.dataset.drones = this.swarm.shown() ? "ready" : "wait";
      }
      const moving = this.frameCompare(now);
      this.applyFittingLod(dt * 1000);
      if (this.options.compare && this.costDirty) this.countCraft();
      const drawn = performance.now();
      if (this.showcaseExhaust && motioning) this.sun.shadow.needsUpdate = true;
      const eye = this.eye();
      if (this.showcaseImage) this.showcaseImage.draw(this.renderer, this.scene, eye, this.needsDraw || changed || this.pose !== null);
      else this.renderer.render(this.scene, eye);
      const info = this.renderer.info.render;
      this.canvas.dataset.frameMs = (performance.now() - drawn).toFixed(2);
      this.canvas.dataset.drawCalls = String(info.calls);
      this.canvas.dataset.triangles = String(info.triangles);
      this.placeMarks();
      this.placeInspect();
      this.placeBeside();
      this.updateScaleBar();
      const reached = this.camera.position.distanceTo(this.controls.target);
      const close = this.nearAt > 0 && reached < this.nearAt;
      const span = Number(this.canvas.dataset.lodSpan ?? "");
      if (this.options.onNear && !this.nearSaid && !this.focusing && fineDue(close, this.options.orbit === true, span)) {
        this.nearSaid = true;
        this.options.onNear();
      }
      if (this.options.onZoomedIn && !this.zoomedInSaid && Number.isFinite(span) && span >= DOCKED_FINE_SPAN) this.zoomedInSaid = this.options.onZoomedIn();
      this.needsDraw = moving;
      this.frames++;
      this.canvas.dataset.frames = String(this.frames);
      const angle = this.currentAngle();
      this.canvas.dataset.azimuth = angle.az.toFixed(2);
      this.canvas.dataset.elevation = angle.el.toFixed(2);
      this.canvas.dataset.moving = this.pose || moving ? "true" : "false";
      this.canvas.dataset.distance = (this.options.orbit ? this.orbitFit || reached : reached).toFixed(2);
      // The fleet walk never asks for the Earth. Searching the ship for the Moon and projecting every craft is the compare camera's work, and doing it on every module is what pushed that walk into the time limit.
      if (this.options.orbit) {
        const moon = this.orbitOn ? this.moonNode : null;
        if (moon) {
          const spot = moon.getWorldPosition(this.moonSpot).project(this.camera);
          this.canvas.dataset.moon = `${spot.x.toFixed(3)},${spot.y.toFixed(3)}`;
        } else delete this.canvas.dataset.moon;
      }
      if (this.options.orbit || this.stage) {
        this.canvas.dataset.craftBoxes = this.craftBoxes()
          .map((box) => {
            const screen = this.screenBox(box.min, box.max);
            if (!screen && this.options.compare) {
              const centre = new Vector3(...box.min).add(new Vector3(...box.max)).multiplyScalar(0.5);
              const side = centre.applyMatrix4(this.root.matrixWorld).applyMatrix4(this.camera.matrixWorldInverse);
              const x = side.x < 0 ? -1 : this.canvas.clientWidth + 1;
              const y = side.y < 0 ? this.canvas.clientHeight + 1 : -1;
              return `${box.craft}:${x},${y},0,0,1`;
            }
            if (!screen) return `${box.craft}:0,0,0,0,0`;
            return `${box.craft}:${Math.round(screen.minX)},${Math.round(screen.minY)},${Math.round(screen.maxX - screen.minX)},${Math.round(screen.maxY - screen.minY)},1`;
          })
          .join(" ");
      }
      if (this.driven) {
        this.canvas.dataset.zoom = this.driven.zoom.toFixed(2);
        this.canvas.dataset.pan = `${Math.round(this.driven.panX)},${Math.round(this.driven.panY)}`;
      }
      if (this.floating) {
        const craft = this.craftBoxes().find((one) => one.craft === -1) ?? this.craftBoxes()[0];
        const screen = craft ? this.screenBox(craft.min, craft.max) : null;
        this.canvas.dataset.craft = screen ? `${Math.round(screen.minX)},${Math.round(screen.minY)},${Math.round(screen.maxX)},${Math.round(screen.maxY)}` : "";
      }
      this.options.onDraw?.();
      if (this.glow) this.glow.visible = this.look !== "painted" && this.camera.position.y > 0 && !this.clockNow;
    }
    // the controls' own change event may already have asked for the next frame (wake): one frame is asked for, never two, or each frame would double the next
    const drifting = this.drifting();
    const jetting = this.thrusterChoice === "station-keeping" && !this.options.reducedMotion && awake || (this.thrusters?.puffCount() ?? 0) > 0;
    if (!this.frame && ((ambient && this.controls.autoRotate) || changed || this.pose || this.needsDraw || Math.abs(dA) > 1e-5 || flaming || flying || motioning || this.arraysTracking || welding || worldTurning || pulsing || showcasing || spinning || drifting || jetting || inspecting || this.ghost || this.paintFades.length > 0)) this.frame = requestAnimationFrame(this.tick);
    this.inTick = false;
  };

  private syncSizes(): void {
    const size = this.renderer.getDrawingBufferSize(new Vector2());
    (this.outlineMaterial.uniforms.size.value as Vector2).copy(size);
  }

  private fit(): void {
    const w = Math.max(1, this.holder.clientWidth);
    const h = Math.max(1, this.holder.clientHeight);
    this.renderer.setPixelRatio(pixelRatioFor(w, h, window.devicePixelRatio));
    this.renderer.setSize(w, h, false);
    this.outlineMaterial.uniforms.width.value = LOOKS[this.look].outlinePx * this.renderer.getPixelRatio();
    const oldAspect = this.camera.aspect;
    const oldShot = this.showcaseLook?.shot(oldAspect);
    const current = this.currentAngle();
    this.camera.aspect = w / h;
    if (this.showcaseLook) {
      this.showcaseBackdrop?.place(this.showcaseLook, this.camera.aspect);
      if (this.showcaseLook.body) this.showcaseStars?.scale.setScalar(this.showcaseLook.shot(this.camera.aspect).distance * 5 / 2350);
    }
    this.lens();
    this.syncSizes();
    const onHome = this.homeAngle === null && oldShot && Math.abs(current.az - oldShot.angle.az) < 0.001 && Math.abs(current.el - oldShot.angle.el) < 0.001;
    // a close look keeps its place when only the size of the frame changes
    if (this.built && !this.pose && !this.focusing) this.applyFraming(this.framingFor(onHome ? null : current));
    this.wake();
  }

  private orbit(dAzimuth: number, dPolar: number): void {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const s = new Spherical().setFromVector3(offset);
    s.theta += dAzimuth;
    s.phi = MathUtils.clamp(s.phi + dPolar, this.controls.minPolarAngle, this.controls.maxPolarAngle);
    this.camera.position.copy(this.controls.target).add(new Vector3().setFromSpherical(s));
  }

  private key(event: KeyboardEvent): void {
    if (this.driven) return;
    const step = MathUtils.degToRad(15);
    const moves: Record<string, () => void> = {
      ArrowLeft: () => this.orbit(-step, 0),
      ArrowRight: () => this.orbit(step, 0),
      ArrowUp: () => this.orbit(0, -step * 0.66),
      ArrowDown: () => this.orbit(0, step * 0.66),
      "+": () => this.zoom(0.85),
      "=": () => this.zoom(0.85),
      "-": () => this.zoom(1 / 0.85),
      Home: () => this.setAngle(this.homeAngle, true),
      "0": () => this.setAngle(this.homeAngle, true),
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    this.touched();
    move();
    this.wake();
  }

  /** Space held down: a drag then moves the view, as Ctrl or Command does, and throws no craft. */
  private spaceHeld = false;

  private onSpace = (event: KeyboardEvent): void => {
    if (event.key === " " || event.key === "Spacebar") this.spaceHeld = event.type === "keydown";
  };

  /** The wheel over the view zooms it, as does a pinch (Ctrl or Command and the wheel). A wheel that starts with the zoom already at its end, or a sideways swipe, leaves the page to scroll. */
  /** A drag that starts on a craft throws that craft, unless Ctrl, Command or Space asks to move the view. Empty space still turns the picture. */
  private grabCraft(event: PointerEvent): void {
    if (!this.floating || event.button !== 0 || !event.isPrimary || event.ctrlKey || event.metaKey || this.spaceHeld) return;
    const craft = this.craftUnder(event);
    if (craft === null) {
      this.canvas.dataset.hit = "miss";
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    const toss = this.tossOf(craft);
    toss.velocity.set(0, 0, 0);
    const now = performance.now();
    this.grab = { craft, x: event.clientX, y: event.clientY, t: now, sx: event.clientX, sy: event.clientY, t0: now, burst: false };
    this.canvas.dataset.hit = String(craft);
    window.addEventListener("pointermove", this.onPull);
    window.addEventListener("pointerup", this.onRelease);
    window.addEventListener("pointercancel", this.onRelease);
    this.canvas.dataset.drift = "0";
    this.touched();
  }

  private onPull = (event: PointerEvent): void => this.pullCraft(event);

  private onRelease = (event: PointerEvent): void => {
    window.removeEventListener("pointermove", this.onPull);
    window.removeEventListener("pointerup", this.onRelease);
    window.removeEventListener("pointercancel", this.onRelease);
    this.releaseCraft(event);
  };

  private pullCraft(event: PointerEvent): void {
    const grab = this.grab;
    if (!grab || !event.isPrimary) return;
    const dx = event.clientX - grab.x;
    const dy = event.clientY - grab.y;
    grab.x = event.clientX;
    grab.y = event.clientY;
    grab.t = performance.now();
    if (!grab.burst && (Math.abs(dx) > 1 || Math.abs(dy) > 1)) {
      grab.burst = true;
      const { right, up } = this.cameraAxes();
      this.thrusters?.burst(right.multiplyScalar(dx).addScaledVector(up, -dy));
    }
    this.shiftCraft(grab.craft, dx, dy);
    this.wrapDrift();
    this.applyDrift();
    this.canvas.dataset.moves = String(Number(this.canvas.dataset.moves ?? "0") + 1);
    this.canvas.dataset.thrown = this.tossOf(grab.craft).offset.length().toFixed(2);
    this.wake();
  }

  private releaseCraft(event: PointerEvent): void {
    const grab = this.grab;
    if (!grab) return;
    this.grab = null;
    if (this.options.reducedMotion) return;
    this.throwCraft(grab.craft, event.clientX - grab.sx, event.clientY - grab.sy, (performance.now() - grab.t0) / 1000, grab.burst);
  }

  private throwCraft(craft: number, dx: number, dy: number, seconds: number, burst: boolean): void {
    if (this.options.reducedMotion || !this.floating) return;
    const elapsed = Math.max(0.05, seconds);
    const step = this.metresPerPixel(craft);
    const { right, up } = this.cameraAxes();
    const toss = this.tossOf(craft);
    const dragged = right.clone().multiplyScalar((dx / elapsed) * step).addScaledVector(up, -(dy / elapsed) * step);
    // A quarter of the drag, and never so fast that the craft crosses the view in under a minute.
    const cap = (Math.max(1, this.canvas.clientWidth) * step) / 60;
    const limit = Math.min(dragged.length() * 0.25, cap);
    if (dragged.length() > 1e-9 && limit > 0) {
      toss.velocity.copy(dragged).setLength(limit);
      this.lastThrow = toss.velocity.clone();
      if (!this.stage) this.thrusters?.burst(toss.velocity);
    } else {
      toss.velocity.set(0, 0, 0);
      if (burst && !this.stage) this.thrusters?.brake(dragged);
    }
    this.canvas.dataset.drift = toss.velocity.length().toFixed(2);
    this.canvas.dataset.driftCap = cap.toFixed(2);
    this.canvas.dataset.driftX = (toss.velocity.dot(right) / step).toFixed(1);
    this.wake();
  }

  private tossOf(craft: number): { offset: Vector3; velocity: Vector3 } {
    let toss = this.toss.get(craft);
    if (!toss) {
      toss = { offset: new Vector3(), velocity: new Vector3() };
      this.toss.set(craft, toss);
    }
    return toss;
  }

  private stopToss(): void {
    this.grab = null;
    window.removeEventListener("pointermove", this.onPull);
    window.removeEventListener("pointerup", this.onRelease);
    window.removeEventListener("pointercancel", this.onRelease);
    this.toss.clear();
    this.canvas.dataset.drift = "0";
    const places = this.built?.placesOf(this.show) ?? [];
    for (const part of this.parts) {
      const place = places.find((one) => one.slot === part.slot);
      if (place) part.holder.position.set(place.at[0], place.at[1], place.at[2]);
    }
  }

  /** A short click on a part names that part's slot. A drag still throws a craft or turns the view. */
  private pickSlot(event: PointerEvent): void {
    const press = this.press;
    this.press = null;
    if (!press || event.button !== 0 || Math.hypot(event.clientX - press.x, event.clientY - press.y) > 8) return;
    const slot = this.slotUnder(event);
    if (!slot) return;
    this.canvas.dataset.slot = slot;
    this.canvas.dispatchEvent(new CustomEvent("uchusen-slot", { detail: slot, bubbles: true }));
    this.options.onSlot?.(slot);
  }

  /** The named part under the pointer, walking from the hit face up to the part's holder. */
  private slotUnder(event: PointerEvent): string | null {
    if (this.canvas.hasAttribute("data-aboard")) return null;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return null;
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.slotRay.setFromCamera(new Vector2(x, y), this.camera);
    for (const hit of this.slotRay.intersectObject(this.root, true)) {
      let node: Object3D | null = hit.object;
      while (node) {
        if (this.parts.some((part) => part.slot === node?.name)) return node.name;
        node = node.parent;
      }
    }
    return null;
  }

  /** The craft whose picture the pointer is on. A line drawing has no face to hit, so the craft's box on screen is the target. The smallest box wins where they overlap. */
  private craftUnder(event: PointerEvent): number | null {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return null;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    let best: { craft: number; area: number } | null = null;
    for (const box of this.craftBoxes()) {
      const screen = this.screenBox(box.min, box.max);
      if (!screen || x < screen.minX || x > screen.maxX || y < screen.minY || y > screen.maxY) continue;
      const area = (screen.maxX - screen.minX) * (screen.maxY - screen.minY);
      if (!best || area < best.area) best = { craft: box.craft, area };
    }
    return best?.craft ?? null;
  }

  private screenBox(min: Vec3, max: Vec3): { minX: number; minY: number; maxX: number; maxY: number } | null {
    this.camera.updateMatrixWorld();
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let any = false;
    for (const x of [min[0], max[0]]) {
      for (const y of [min[1], max[1]]) {
        for (const z of [min[2], max[2]]) {
          const point = this.corner.set(x, y, z);
          if (this.options.compare) point.applyMatrix4(this.root.matrixWorld);
          point.project(this.camera);
          if (point.z > 1 || point.z < -1) continue;
          any = true;
          const sx = ((point.x + 1) / 2) * width;
          const sy = ((1 - point.y) / 2) * height;
          minX = Math.min(minX, sx);
          minY = Math.min(minY, sy);
          maxX = Math.max(maxX, sx);
          maxY = Math.max(maxY, sy);
        }
      }
    }
    return any ? { minX, minY, maxX, maxY } : null;
  }

  private cameraAxes(): { right: Vector3; up: Vector3 } {
    this.camera.updateMatrixWorld();
    return {
      right: new Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0).normalize(),
      up: new Vector3().setFromMatrixColumn(this.camera.matrixWorld, 1).normalize(),
    };
  }

  private metresPerPixel(craft: number): number {
    const box = this.craftBoxes().find((one) => one.craft === craft);
    const center = box
      ? new Vector3((box.min[0] + box.max[0]) / 2, (box.min[1] + box.max[1]) / 2, (box.min[2] + box.max[2]) / 2)
      : this.controls.target.clone();
    const distance = this.stage
      ? Math.max(1, -center.applyMatrix4(this.camera.matrixWorldInverse).z) / this.camera.zoom
      : Math.max(1, center.distanceTo(this.camera.position));
    const worldH = 2 * Math.tan((this.camera.fov * Math.PI) / 360) * distance;
    return worldH / Math.max(1, this.canvas.clientHeight);
  }

  private shiftCraft(craft: number, dx: number, dy: number): void {
    const step = this.metresPerPixel(craft);
    const { right, up } = this.cameraAxes();
    this.tossOf(craft).offset.addScaledVector(right, dx * step).addScaledVector(up, -dy * step);
  }

  private drifting(): boolean {
    if (!this.floating || this.options.reducedMotion || this.clockNow || this.pose) return false;
    for (const toss of this.toss.values()) if (toss.velocity.lengthSq() > 1e-6) return true;
    return false;
  }

  /** Keeps a thrown craft moving, and brings one that has left the picture back at the far edge. A throw left alone stops after the same quiet pause as the rest of the picture. */
  private coastDrift(dt: number): void {
    if (!this.floating || this.options.reducedMotion || this.clockNow || this.pose) return;
    let moving = false;
    for (const toss of this.toss.values()) if (toss.velocity.lengthSq() > 1e-6) moving = true;
    if (!moving) return;
    if (performance.now() - this.lastActive >= idleStopMs(this.options.idleStopSeconds)) {
      if (this.lastThrow) this.thrusters?.brake(this.lastThrow);
      this.lastThrow = null;
      for (const toss of this.toss.values()) toss.velocity.set(0, 0, 0);
      this.canvas.dataset.drift = "0";
      return;
    }
    if (!this.drifting()) return;
    for (const toss of this.toss.values()) {
      if (toss.velocity.lengthSq() < 1e-6) continue;
      toss.offset.addScaledVector(toss.velocity, dt);
    }
    if (this.stage && !this.edgesOpen) this.applyDrift();
    this.wrapDrift();
    this.applyDrift();
    let speed = 0;
    for (const toss of this.toss.values()) speed = Math.max(speed, toss.velocity.length());
    this.canvas.dataset.drift = speed.toFixed(2);
    this.needsDraw = true;
  }

  private wrapDrift(): void {
    if (this.edgesOpen) return;
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (width < 1 || height < 1) return;
    const { right, up } = this.cameraAxes();
    for (const [craft, toss] of this.toss) {
      const box = this.craftBoxes().find((one) => one.craft === craft);
      if (!box) continue;
      const center = new Vector3((box.min[0] + box.max[0]) / 2, (box.min[1] + box.max[1]) / 2, (box.min[2] + box.max[2]) / 2);
      center.project(this.camera);
      const sx = ((center.x + 1) / 2) * width;
      const sy = ((1 - center.y) / 2) * height;
      const shiftX = wrapShift(sx, width);
      const shiftY = wrapShift(sy, height);
      if (shiftX === 0 && shiftY === 0) continue;
      const step = this.metresPerPixel(craft);
      toss.offset.addScaledVector(right, shiftX * step).addScaledVector(up, -shiftY * step);
    }
  }

  private applyDrift(): void {
    if (this.stage) {
      for (const [craft, toss] of this.toss) {
        const pose = this.stage.poses[craft + 1];
        if (!pose || !toss.velocity.lengthSq()) continue;
        movePose(pose, asVec(toss.offset));
        toss.offset.set(...pose.at);
        this.stage.coast?.(craft + 1);
      }
      this.positionCraft();
      return;
    }
    const places = this.built?.placesOf(this.show) ?? [];
    for (const part of this.parts) {
      const toss = this.toss.get(part.craft);
      if (!toss) continue;
      const place = places.find((one) => one.slot === part.slot);
      if (!place) continue;
      part.holder.position.set(place.at[0] + toss.offset.x, place.at[1] + toss.offset.y, place.at[2] + toss.offset.z);
    }
  }

  private onWheel = (event: WheelEvent): void => {
    if (this.driven) return;
    const pinch = event.ctrlKey || event.metaKey;
    if (!pinch && (event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY))) return;
    const pixels = event.deltaMode === 1 ? event.deltaY * (pinch ? 5 : 33) : event.deltaMode === 2 ? event.deltaY * 800 : event.deltaY;
    const factor = pinch ? Math.exp(-pixels * 0.01) : MathUtils.clamp(Math.exp(-pixels * 0.002), 0.5, 2);
    const length = this.camera.position.distanceTo(this.controls.target);
    const atEnd = factor >= 1 ? length <= this.controls.minDistance * 1.0001 : length >= this.controls.maxDistance * 0.9999;
    const now = Number.isFinite(event.timeStamp) ? event.timeStamp : 0;
    if (!pinch && atEnd && !(now >= this.wheelTaken && now - this.wheelTaken < WHEEL_GESTURE_MS)) return;
    event.preventDefault();
    this.wheelTaken = now;
    if (atEnd) return;
    this.touched();
    this.zoom(1 / factor);
    this.wake();
  };

  private wheelTaken = Number.NEGATIVE_INFINITY;

  private zoom(factor: number): void {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const length = MathUtils.clamp(offset.length() * factor, this.controls.minDistance, this.controls.maxDistance);
    this.camera.position.copy(this.controls.target).add(offset.setLength(length));
  }
}

/** The colour of each lamp point. The texture is white, so this is the colour the eye sees. */
const LAMP_TINT: Record<string, string> = {
  "halo-port": "#ff4545",
  "halo-starboard": "#3dff78",
  "halo-stern": "#fff8ee",
  "halo-strobe": "#ffffff",
  "halo-beacon": "#ff5533",
  "halo-window": "#ffd9a0",
};

/** Centres of the beads in one mesh. Beads of one colour that stand apart stay apart. */
function clusterCenters(position: { readonly count: number; getX(i: number): number; getY(i: number): number; getZ(i: number): number }, join: number): Vector3[] {
  const used = new Uint8Array(position.count);
  const out: Vector3[] = [];
  const join2 = join * join;
  for (let i = 0; i < position.count; i++) {
    if (used[i]) continue;
    const sum = new Vector3();
    const stack = [i];
    used[i] = 1;
    let n = 0;
    while (stack.length > 0) {
      const k = stack.pop();
      if (k === undefined) break;
      const x = position.getX(k);
      const y = position.getY(k);
      const z = position.getZ(k);
      sum.add(new Vector3(x, y, z));
      n += 1;
      for (let j = 0; j < position.count; j++) {
        if (used[j]) continue;
        const dx = position.getX(j) - x;
        const dy = position.getY(j) - y;
        const dz = position.getZ(j) - z;
        if (dx * dx + dy * dy + dz * dz < join2) {
          used[j] = 1;
          stack.push(j);
        }
      }
    }
    out.push(sum.multiplyScalar(1 / n));
  }
  return out;
}

/** Spreads a flood sheet's corners across the texture, so the gradient is a circle and not a stack of facets. */
function stampPoolUv(geometry: BufferGeometry): void {
  const position = geometry.getAttribute("position");
  if (!position || position.count === 0) return;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < position.count; i++) {
    const p = [position.getX(i), position.getY(i), position.getZ(i)];
    for (let c = 0; c < 3; c++) {
      if (p[c] < min[c]) min[c] = p[c];
      if (p[c] > max[c]) max[c] = p[c];
    }
  }
  const span = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
  const axes = [0, 1, 2].sort((a, b) => span[b] - span[a]);
  const u = axes[0];
  const v = axes[1];
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    const p = [position.getX(i), position.getY(i), position.getZ(i)];
    uv[i * 2] = span[u] > 0 ? (p[u] - min[u]) / span[u] : 0.5;
    uv[i * 2 + 1] = span[v] > 0 ? (p[v] - min[v]) / span[v] : 0.5;
  }
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
}
