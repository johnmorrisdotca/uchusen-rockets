// The picture of the flight view. Two passes: what is far (the Earth, the air, the Sun, stars and the track, in kilometres from the eye), and then, over it, what is near (the craft, the tower, flames, in metres from the followed craft). Every place is worked out in double precision first and only differences go to the graphics card, so nothing shakes. It draws when it is told to and never by itself.
import { ACESFilmicToneMapping, AdditiveBlending, BoxGeometry, CanvasTexture, CircleGeometry, Color, CustomBlending, DirectionalLight, Group, HemisphereLight, type Matrix3, Matrix4, Mesh, MeshBasicMaterial, NormalBlending, type Object3D, OneFactor, PCFShadowMap, PerspectiveCamera, PMREMGenerator, PointLight, Quaternion, Scene, ShaderMaterial, ShadowMaterial, SphereGeometry, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer, type WebGLRenderTarget } from "three";
import { PartPlumes, PlumeKit } from "../element/plumes.ts";
import { pickBells } from "../engines.ts";
import { carrierAt, craftAt, craftOf, emptyState } from "../flightpath/state.ts";
import type { CraftState, Ending, FlightPath } from "../flightpath/types.ts";
import type { Vec3 } from "../physics/vector.ts";
import { pixelRatioFor } from "../pixels.ts";
import type { RocketPose } from "../pose.ts";
import { darkness, EARTH_KM, hazeBetween, throughAir } from "./air.ts";
import { between, broadside, type CameraName, chase, drawnBack, fromTower, ground, map, moved, onBoard, type Reader, type Shot, type Sides, type Spot, type Subject, sideAt, sidesOf, spotsOf, tremble } from "./cameras.ts";
import { endOf, type Timeline, trackOf } from "./clock.ts";
import { drawn, drop, type Mover, moves, painted, turnParts, Wardrobe } from "./craft.ts";
import { Cloud, EntryGlow, Plume, Wisps } from "./effects.ts";
import { FlightSky } from "./flight-sky.ts";
import { Floodlight } from "./floodlight.ts";
import { FROM_TOWER_1, padMap, siteOf, wrapGround } from "./ground.ts";
import { hullAt, leaving, SHELLS, shedAt } from "./hull.ts";
import { type Aside, awayFrom, type Box, colourOf, type Mark } from "./marks.ts";
import { add, ease, type Frame, frameAt, heightOf, into, mix, outOf, RAD, sizeOf, sunAt, turned, turnInto, unit } from "./place.ts";
import { armsAt, glowAt, HELD, poseAt, pressureAt } from "./pose.ts";
import { droneShip, LaunchTower, ON_DECK, stand, tanks } from "./site.ts";
import { Sky, wrapEarth } from "./sky.ts";
import { Stars, Way } from "./track.ts";
import { type CraftDraw, drawOf, type Rocket } from "./vehicles.ts";
import { cloudBase, type FlightWeather, orbitalSky } from "./weather.ts";
import type { Lost, Remains } from "./wreck.ts";

/** The layer the flames are on while there is a sky. */
const FLAMES = 1;

export interface ViewOptions {
  weather?: FlightWeather | undefined;
  /** Where the package's `assets` folder is served from, ending in a slash. */
  assets: string;
  /** A folder of pictures of the whole Earth (`day-2048.webp` and so on), or null for plain land and sea. */
  earth: string | null;
  /** A phone or another small or weak screen: fewer dots, the cheaper skins, no shadows. */
  light: boolean;
  /** The reader asked for less motion: the camera never trembles. */
  still: boolean;
  /** Something has come (a model, a picture) and the picture should be drawn again. */
  changed: () => void;
}

/** What the reader is looking at. */
export interface Looking {
  follow: string;
  camera: CameraName;
  /** Which of the cameras on the hull, on board. The default is the craft's first. */
  hull?: string | null;
  reader: Reader;
  /** The reader asked for the tower while the craft was already high: the tower's camera is kept, else it is the ground's for as long as the craft is out of the tower's reach. */
  kept?: boolean;
  /** Where the craft stands in the picture, if not in its middle. On board it changes nothing. */
  aside?: Aside;
  /** The followed craft is flown by hand: this is where it is, in place of its path. */
  hand?: ByHand;
}

/** A second picture, in a corner of the first. */
export interface Small {
  looking: Looking;
  box: Box;
}

/** A craft that does not follow its path. */
export interface ByHand {
  state: CraftState;
  pose: RocketPose;
  /** Null leaves it to the chosen camera, which then keeps `tall` metres in the picture. */
  shot: Shot | null;
  tall?: number;
  /** How far the tower's arms have closed, 0 to 1. Below 0 they stand wider than for a launch. */
  arms: number;
  /** Seconds since its flame first blew up dust or spray, for how long it does, where, how many metres wide and how thick, 0 to 1. */
  dust: { since: number; lasts: number; at: Frame; wide: number; thick: number } | null;
  /** How far each leg still stands out at its foot, 1 to 0: at 45, 135, 225 and 315 degrees round the craft. Null has them as `pose` does. */
  legs: readonly number[] | null;
  /** What is left of it, once it is lost. */
  lost: Lost | null;
}

/** How long a lost craft takes to fade, seconds. */
const FADE = 2.5;
/** Where the camera beside a landing pad stands, from its middle: outside its edge, to the southeast, so that the pad beside it is behind the craft. */
const BESIDE_PAD: Vec3 = [32, 4, 60];
/** The craft that comes down on a ship. */
const atSea = (path: FlightPath) => path.crafts.find(({ ending, pad }) => ending === "landed" && !pad);
/** How high the engines are, metres, when the tower's camera has nothing but flame to show. */
const CLEAR = 260;
const POLE = 1.0033640898;
const SUN = 5;

interface Part {
  draw: CraftDraw;
  /** Stands at the tracked point, turned as the path has it. */
  group: Group;
  /** The craft, moved down so that the tracked point is where it should be. */
  body: Group;
  shape: Group;
  /** A model file is still to come for it. */
  waits: boolean;
  movers: Mover[];
  flames: PartPlumes;
  plume: Plume;
  /** The two shells it sheds, and when. */
  shells: { at: number; halves: Group[] } | null;
  pivot: number;
  /** How long what flies together with it is, and how far its middle is from the tracked point along the nose, from each time that something separates. */
  spans: { from: number; length: number; middle: number }[];
  sides: Sides;
  spots: Spot[];
}

/** What the hulls of one picture reflect, and when that was made. */
interface Mirror {
  target: WebGLRenderTarget | null;
  sun: number;
  orbit: number;
  light: number;
  height: number;
  at: number;
  place: Vec3;
}
const unmade = (): Mirror => ({ target: null, orbit: 1, light: SUN, sun: Number.NaN, height: Number.NaN, at: 0, place: [0, 0, 0] });

export class ReplayView {
  readonly canvas: HTMLCanvasElement;
  private renderer: WebGLRenderer;
  private options: ViewOptions;
  private sky: Sky;
  private weather?: FlightSky;
  private readonly reduced = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : undefined;
  private lastDraw?: { now: number; t: number };
  private padLights: PointLight[] = [];
  private padGlow?: Mesh<CircleGeometry, ShaderMaterial>;
  private stars = new Stars();
  private far = new Scene();
  private farCamera = new PerspectiveCamera(34, 1, 1, 400_000);
  private globe = new Group();
  private hidden: Mesh<SphereGeometry, MeshBasicMaterial>;
  private near = new Scene();
  private camera = new PerspectiveCamera(34, 1, 1, 60_000);
  private sun = new DirectionalLight("#ffffff", 1);
  private fill = new HemisphereLight("#8fb2e8", "#7fa3dc", 0);
  /** Burning engines close to the ground, as light on what stands there. */
  private blaze = new PointLight("#ff9b52", 0);
  private around = new Scene();
  private pmrem: PMREMGenerator;
  /** The main picture's, and the small one's. */
  private mirrors: readonly [Mirror, Mirror] = [unmade(), unmade()];
  private wardrobe: Wardrobe;
  private kit = new PlumeKit();
  private cloud = new Cloud();
  private wisps = new Wisps();
  private shade: Mesh<CircleGeometry, ShadowMaterial>;
  private site = new Group();
  /** Starbase's steel, made when a flight from there is first shown. */
  private tower: LaunchTower | null = null;
  private flood: Floodlight | null = null;
  /** What is left of each craft that a reader has flown, once it is lost. It comes with the first craft flown by hand. */
  private remains: Record<string, Remains> = {};
  private Remains: typeof Remains | null = null;
  private asked = false;
  private twin: Group | null = null;
  private tanks: Group | null = null;
  /** What another rocket leaves from, and the ship it lands on. */
  private mount: Group | null = null;
  private afloat: Group | null = null;
  /** The pads on land that this flight's craft come down on. */
  private zones: { group: Group; place: Frame }[] = [];
  private rocket: Rocket | null = null;
  private parts: Record<string, Part> = {};
  private glow: EntryGlow | null = null;
  /** The craft with heat tiles that comes back through the air. */
  private hot: string | null = null;
  private ways: Way[] = [];
  private path: FlightPath | null = null;
  private pad: Frame = frameAt(0, 0, 0);
  private padTurn = 0;
  /** The pad and the places where the craft come down: the low clouds are laid out round the nearest. */
  private lands: { place: Frame; craft?: string; end: number; ending?: Ending; /** When its flame first reached the water. */ wet: number; /** How high what it stands on is over the ground or the sea, metres, and whether that is on land. */ deck: number; dry: boolean }[] = [];
  /** The sea where a craft comes down, unseen: it only hides what is under water. */
  private water: Mesh<CircleGeometry, MeshBasicMaterial>;
  private towerEye: Frame = frameAt(0, 0, 0);
  /** The same beside a pad on land, by the craft that comes down there. */
  private padEyes: Record<string, Frame> = {};
  /** The water where the drone ship lies, and how it lies there. */
  private sea: Frame = frameAt(0, 0, 0);
  private deckTurn = 0;
  private rails = 123;
  /** The flight leaves from Starbase's second pad. */
  private second = false;
  private size = { width: 1, height: 1, ratio: 1 };
  private slow = 1;
  private states: Record<string, CraftState> = {};
  private gone = false;
  private loading = 0;
  /** What the last picture drew, and what the graphics card holds for this view. */
  drawn = { calls: 0, triangles: 0, geometries: 0, textures: 0 };
  marks: Mark[] = [];
  /** Dots of the main picture and of the small one for one radian from their middles, as they are zoomed. */
  focal: [main: number, small: number] = [1, 1];

  constructor(options: ViewOptions) {
    this.options = options;
    const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer = renderer;
    this.canvas = renderer.domElement;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.autoClear = false;
    renderer.info.autoReset = false;
    renderer.shadowMap.enabled = !options.light;
    renderer.shadowMap.type = PCFShadowMap;
    const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    this.pmrem = new PMREMGenerator(renderer);
    this.wardrobe = new Wardrobe(Math.min(4, anisotropy), options.light);
    this.sky = new Sky(options.light);
    this.sky.uniforms.uLight.value = SUN;
    this.around.add(new Mesh(new BoxGeometry(10, 10, 10), this.sky.round));
    // the Earth's ball as something to be behind, for the track: a little small, so that a low track is never cut
    this.hidden = new Mesh(new SphereGeometry(EARTH_KM - 22, 96, 48), new MeshBasicMaterial({ colorWrite: false }));
    this.globe.add(this.hidden);
    this.globe.matrixAutoUpdate = false;
    this.far.add(this.sky.screen, this.stars.points, this.globe);

    this.kit.setLook(true);
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.12;
    this.shade = new Mesh(new CircleGeometry(700, 40), new ShadowMaterial({ opacity: 0.55, depthWrite: false }));
    this.shade.rotation.x = -Math.PI / 2;
    this.shade.position.y = 0.05;
    this.shade.receiveShadow = true;
    this.shade.visible = !options.light;
    this.water = new Mesh(new CircleGeometry(4_000, 48), new MeshBasicMaterial({ colorWrite: false }));
    // its rim as far down as the Earth has bent away by there, or it would stand above the horizon
    for (let i = 1; i < this.water.geometry.attributes.position!.count; i++) this.water.geometry.attributes.position!.setZ(i, -1.4);
    this.water.renderOrder = -5;
    this.site.add(this.shade);
    this.near.add(this.sun, this.sun.target, this.fill, this.blaze, this.site, this.wisps.mesh, this.cloud.mesh, this.water);
    if (options.weather) {
      options.weather.changed.add(options.changed);
      this.padLights = [-1, 1].map((side) => {
        const lamp = new PointLight("#fff1dc", 0, 260);
        lamp.position.set(side * 48, 34, 44);
        this.site.add(lamp);
        return lamp;
      });
      // the pool of light the floodlights lay on the ground
      this.padGlow = new Mesh(new CircleGeometry(130, 48), new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexShader: "#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec2 at;\nvoid main() {\n  at = position.xy / 130.0;\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n#include <logdepthbuf_vertex>\n}",
        fragmentShader: "#include <logdepthbuf_pars_fragment>\nvarying vec2 at;\nvoid main() {\n#include <logdepthbuf_fragment>\n  float near = max(0.0, 1.0 - length(at));\n  gl_FragColor = vec4(vec3(0.2, 0.17, 0.13) * near * near, 1.0);\n}",
      }));
      this.padGlow.rotation.x = -Math.PI / 2;
      this.padGlow.position.y = 0.5;
      this.site.add(this.padGlow);
    }
    if (options.earth) this.pictures(options.earth, anisotropy);
    else void this.plain(anisotropy);
  }

  /** The pictures of the whole Earth, each put in when it has come. */
  private pictures(folder: string, anisotropy: number): void {
    const wide = this.options.light ? 1024 : 2048;
    const loader = new TextureLoader();
    for (const [file, name] of [["day", "uDay"], ["night", "uNight"], ["clouds", "uCloud"]] as const)
      void loader.loadAsync(`${folder}${file}-${wide}.webp`).then(
        (texture) => {
          if (this.gone) texture.dispose();
          else {
            this.sky.picture(name, wrapEarth(texture, anisotropy));
            this.stale();
            this.options.changed();
          }
        },
        () => undefined,
      );
  }

  /** The sky or the ground has changed: what the hulls reflect is made again. */
  private stale(): void {
    for (const mirror of this.mirrors) mirror.sun = Number.NaN;
  }

  /** Without pictures of the Earth: the outline of the land in one colour, on the sea in another. */
  private async plain(anisotropy: number): Promise<void> {
    const { WORLD } = await import("./world.ts");
    const canvas = document.createElement("canvas");
    canvas.width = this.options.light ? 1024 : 2048;
    canvas.height = canvas.width / 2;
    const c = canvas.getContext("2d");
    if (this.gone || !c) return;
    c.fillStyle = "#142c4e";
    c.fillRect(0, 0, canvas.width, canvas.height);
    // the outline is in steps of a twentieth of a degree
    c.setTransform(canvas.width / 7200, 0, 0, -canvas.height / 3600, canvas.width / 2, canvas.height / 2);
    c.fillStyle = "#6f7350";
    for (const ring of WORLD) {
      let [x, y] = [0, 0];
      c.beginPath();
      for (let i = 0; i < ring.length; i += 2) {
        x += ring[i]!;
        y += ring[i + 1]!;
        c.lineTo(x, y);
      }
      c.fill();
    }
    this.sky.picture("uDay", wrapEarth(new CanvasTexture(canvas), anisotropy));
    this.stale();
    this.options.changed();
  }

  /** What stands at the pad and where the craft comes down, for this flight. */
  private build(rocket: Rocket, longitude: number, path: FlightPath): void {
    const { wardrobe } = this;
    const starbase = rocket.pad === "tower";
    if (starbase && !this.tower) {
      const tower = new LaunchTower(wardrobe);
      this.tower = tower;
      this.tanks = tanks(wardrobe, this.options.weather);
      this.site.add(tower.group, this.tanks);
      this.shadows(this.site);
      void tower.paint(`${this.options.assets}models/`).then(
        () => {
          if (this.gone) return;
          this.pair();
          this.shadows(this.site);
          this.options.changed();
        },
        () => undefined,
      );
    }
    this.second = longitude < -97.156;
    this.pair();
    if (this.tower && this.tanks) {
      this.tower.group.visible = this.tanks.visible = starbase;
      this.tanks.position.set(this.second ? -FROM_TOWER_1[0] : 0, 0, this.second ? -FROM_TOWER_1[1] : 0);
    }
    if (!starbase) {
      this.mount = stand(wardrobe, craftAt(path, "stack", 0).base, rocket.wide);
      this.site.add(this.mount);
      this.shadows(this.mount);
    }
    if (rocket.lands && atSea(path)) {
      this.afloat = droneShip(wardrobe, rocket.lands);
      this.near.add(this.afloat);
      this.shadows(this.afloat);
    }
  }

  /** The other of Starbase's two towers, on the side where it is from this pad. */
  private pair(): void {
    this.twin?.removeFromParent();
    this.twin = this.tower?.painted ? this.tower.twin(!this.second) : null;
    if (this.twin && this.rocket?.pad === "tower") this.site.add(this.twin);
  }

  private shadows(group: Group): void {
    group.traverse((node) => {
      if (node instanceof Mesh && node !== this.shade) node.castShadow = node.receiveShadow = true;
    });
  }

  /** Puts a flight on the stage. Its craft show in this package's own shapes until the painted ones have come. */
  show(path: FlightPath, rocket: Rocket): void {
    const turn = ++this.loading;
    this.clear();
    this.path = path;
    this.rocket = rocket;
    const start = craftAt(path, "stack", 0);
    this.pad = frameAt(start.latitude, start.longitude, 0);
    // the tiles face away from the tower
    const tiles = turned(start.turn, [0, 0, 1]);
    this.padTurn = Math.atan2(-tiles[2], tiles[0]);
    this.build(rocket, start.longitude, path);
    const { at: _, ...axes } = this.pad;
    const eye = this.fromPad([-19, 0, 8.6]);
    this.towerEye = { at: outOf(this.pad, [eye[0], 131, eye[2]]), ...axes };
    for (const { id: craft, mount } of path.crafts) {
      const track = path.tracks[craft];
      const draw = drawOf(rocket, craft);
      const { group: shape, movers } = drawn(draw.pieces, this.wardrobe, draw.tiled);
      const [group, body] = [new Group(), new Group()];
      const flames = new PartPlumes(this.kit, draw.bells, rocket.flame);
      const plume = rocket.flame === "kerosene" ? new Plume("#fff0c4", "#ff8a2a", "#e0a684") : new Plume();
      const { stack } = path.tracks;
      // a ship with no path of its own stands on the booster all the same
      const pivot = track?.pivot ?? (mount[1] ? mount[1] + stack.pivot - rocket.mate : stack.pivot);
      body.position.y = -pivot;
      body.add(shape, flames.group, plume.mesh);
      group.add(body);
      this.near.add(group);
      const sides = sidesOf(path, craft);
      const shells = draw.sheds ? { at: shedAt(path, draw), halves: draw.sheds.pieces.map((pieces) => drawn(pieces, this.wardrobe, false).group) } : null;
      if (shells) {
        body.add(...shells.halves);
        for (const half of shells.halves) this.shadows(half);
      }
      const part: Part = { draw, group, body, shape, waits: Boolean(draw.file), movers, flames, plume, shells, pivot, spans: [], sides, spots: spotsOf(path, craft, sides, endOf(path, craft)) };
      this.parts[craft] = part;
      this.states[craft] = emptyState();
      this.shadows(shape);
      if (draw.file)
        void painted(`${this.options.assets}models/${draw.file}`, this.wardrobe, draw.tiled).then(
          (model) => {
            part.waits = false;
            if (this.gone || turn !== this.loading || (draw.folding && !moves(model, part))) return drop(model.group, this.wardrobe);
            drop(part.shape, this.wardrobe);
            part.shape = model.group;
            part.movers = model.movers;
            body.add(model.group);
            this.shadows(model.group);
            this.options.changed();
          },
          () => {
            part.waits = false;
          },
        );
    }
    for (const [craft, part] of Object.entries(this.parts)) part.spans = this.spansOf(path, craft);
    this.hot = path.crafts.find(({ id }) => this.parts[id]!.draw.tiled && path.tracks[id] && craftAt(path, id, endOf(path, id)).height < 100_000)?.id ?? null;
    if (this.hot) {
      const { draw, body } = this.parts[this.hot]!;
      this.glow = new EntryGlow(draw.hull, draw.height * 1.25);
      body.add(this.glow.mesh);
    }
    this.ways = path.crafts.map(({ id }, i) => new Way(path, id, colourOf(i)));
    for (const way of this.ways) this.globe.add(way.mesh);
    this.lands = [{ place: this.pad, end: 0, wet: 0, deck: 0, dry: true }, ...path.crafts.filter(({ id, ending }) => path.tracks[id] && ending !== "orbit").map(({ id: craft, pad }) => {
      const last = craftAt(path, craft, endOf(path, craft));
      let wet = last.t;
      while (last.t - wet < 15 && craftAt(path, craft, wet).base < 35) wet -= 0.25;
      return { place: frameAt(last.latitude, last.longitude, 0), craft, end: last.t, ending: path.tracks[craft]!.ending, wet, deck: path.tracks[craft]!.ending !== "landed" ? 0 : pad ? (rocket.zones?.[pad]?.top ?? 0) : (rocket.lands?.deck ?? 0), dry: Boolean(pad) };
    })];
    for (const { craft, place } of this.lands) {
      const zone = craft && rocket.zones?.[craftOf(path, craft)?.pad ?? ""];
      if (!zone) continue;
      const { group } = drawn(zone.pieces, this.wardrobe);
      this.near.add(group);
      this.shadows(group);
      this.zones.push({ group, place });
      const { at: ___, ...level } = place;
      this.padEyes[craft] = { at: outOf(place, BESIDE_PAD), ...level };
    }
    if (this.afloat) {
      const { id } = atSea(path)!;
      const last = craftAt(path, id, endOf(path, id));
      this.sea = frameAt(last.latitude, last.longitude, 0);
      this.deckTurn = broadside(sideAt(this.parts[id]!.sides, last.t));
      const [c, z] = [Math.cos(this.deckTurn), Math.sin(this.deckTurn)];
      const { at: __, ...level } = this.sea;
      this.towerEye = { at: outOf(this.sea, [ON_DECK[0] * c + ON_DECK[2] * z, rocket.lands!.deck + ON_DECK[1], ON_DECK[2] * c - ON_DECK[0] * z]), ...level };
    }
    this.ground(start.latitude, start.longitude, turn);
    this.stale();
  }

  /** A flight whose stages part only when the reader says so: it has changed, and what flies together with it. */
  again(path: FlightPath): void {
    for (const part of Object.values(this.parts)) if (part.shells) part.shells.at = Math.min(1e9, shedAt(path, part.draw));
    for (const [craft, part] of Object.entries(this.parts)) part.spans = this.spansOf(path, craft);
  }

  /** What flies together with a craft, from each time that something separates: its own place in it is what its middle is measured from. */
  private spansOf(path: FlightPath, craft: string): Part["spans"] {
    const partings = [...new Set([...path.crafts.flatMap(({ parted }) => parted ?? []), ...Object.values(this.parts).flatMap(({ shells }) => (shells && shells.at < path.end ? shells.at : []))])].sort((a, b) => a - b);
    return [0, ...partings].map((from) => {
      const carrier = carrierAt(path, craft, from);
      const up = (id: string): number => (id === carrier ? 0 : craftOf(path, id)!.mount[1] + up(craftOf(path, id)!.from));
      const ends = path.crafts.filter(({ id }) => carrierAt(path, id, from) === carrier).map(({ id }) => [up(id) - this.parts[id]!.pivot - (this.parts[id]!.draw.hangs ?? 0), up(id) - this.parts[id]!.pivot + tallAt(this.parts[id]!, from + 4)] as const);
      const [bottom, top] = [Math.min(...ends.map(([low]) => low)), Math.max(...ends.map(([, high]) => high))];
      return { from, length: top - bottom, middle: (top + bottom) / 2 - up(craft) };
    });
  }

  /** The ground round the pad: our own map of it at once, and the photographs when they have come. */
  private ground(latitude: number, longitude: number, turn: number): void {
    const { uniforms } = this.sky;
    const size = this.options.light ? 1024 : 2048;
    const site = siteOf(latitude, longitude);
    uniforms.uPadAt.value.set(...site.at);
    uniforms.uGround.value.set(0, 1);
    this.sky.picture("uNear", padMap(site, size));
    const loader = new TextureLoader();
    void Promise.all((["site", "coast", "region"] as const).map((sheet) => loader.loadAsync(`${this.options.assets}ground/${site.name}-${sheet}.webp`))).then(
      (sheets) => {
        if (this.gone || turn !== this.loading) {
          for (const one of sheets) one.dispose();
          return;
        }
        this.sky.picture("uNear", padMap(site, size, sheets[0]!.image as HTMLImageElement));
        for (const [i, name] of (["uSite", "uCoast", "uRegion"] as const).entries()) this.sky.picture(name, wrapGround(sheets[i]!));
        uniforms.uGround.value.x = 1;
        this.stale();
        this.options.changed();
      },
      () => undefined,
    );
  }

  /** A place given in the tower's own metres, in the pad's. */
  private fromPad([x, y, z]: Vec3): Vec3 {
    const [c, s] = [Math.cos(this.padTurn), Math.sin(this.padTurn)];
    return [x * c + z * s, y, z * c - x * s];
  }

  private clear(): void {
    for (const part of Object.values(this.parts)) {
      for (const group of [part.shape, ...(part.shells?.halves ?? [])]) drop(group, this.wardrobe);
      part.flames.dispose();
      part.plume.dispose();
      part.group.removeFromParent();
    }
    this.parts = {};
    this.states = {};
    this.glow?.dispose();
    this.glow = null;
    for (const way of this.ways) way.dispose();
    this.ways = [];
    for (const group of [this.mount, this.afloat, ...this.zones.map((one) => one.group)]) if (group) drop(group, this.wardrobe);
    this.mount = this.afloat = null;
    this.zones = [];
    this.padEyes = {};
  }

  resize(width: number, height: number): void {
    const ratio = Math.min(pixelRatioFor(width, height, globalThis.devicePixelRatio), this.options.light ? 1.5 : 2) * this.slow;
    if (this.size.width === width && this.size.height === height && this.size.ratio === ratio) return;
    this.size = { width, height, ratio };
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
  }

  /** Fewer dots, for a screen that cannot keep up. Not below half. */
  ease(): boolean {
    if (this.slow <= 0.5) return false;
    this.slow *= 0.8;
    const { width, height } = this.size;
    this.resize(width, height);
    return true;
  }

  /** Where the chosen camera stands at this moment. */
  private shot(path: FlightPath, line: Timeline, here: Frame, subject: Subject, looking: Looking, rate: number, aspect: number): Shot {
    const { follow, reader } = looking;
    const { draw, pivot, sides, spots } = this.parts[follow]!;
    const carrier = craftAt(path, carrierAt(path, follow, subject.state.t), subject.state.t);
    const lowest = carrier.base;
    // a drone ship's camera has nothing to see of the launch, hundreds of kilometres away
    const out = (!looking.kept && lowest > (subject.state.climb < 0 ? 1.7 * CLEAR : CLEAR)) || (this.afloat && subject.state.t < (craftOf(path, follow)?.parted ?? path.parted));
    const camera = looking.camera === "tower" && out ? "ground" : looking.camera;
    const { state } = subject;
    if (camera === "map") return moved(map(path, follow, line, here, state.t, aspect), reader, here);
    const away = sizeOf(into(here, this.pad.at));
    const behind = () => chase(subject, sideAt(sides, state.t), away < 3_000 && this.rocket?.pad === "tower" ? 172 : 0, aspect);
    const hull = camera === "board" && !looking.hand?.lost && hullAt(path, draw, state.t, looking.hull ?? null);
    if (hull) {
      const { yaw, tilt } = reader;
      const own = moved(onBoard(state, pivot, hull), { ...reader, yaw: 0, tilt: 0 }, here);
      // to go round the craft the camera has to leave the hull
      return yaw || tilt ? between(own, moved(behind(), reader, here), ease(0, 15, Math.hypot(yaw, tilt))) : own;
    }
    const end = endOf(path, follow);
    const near = camera === "ground" ? ground(spots, here, subject, Math.max(ease(38, 16, state.t), ease(end - 13, end - 7, state.t) * ease(6_000, 3_000, state.height))) : camera === "tower" ? fromTower(this.padEyes[follow] ?? this.towerEye, spots, here, subject, this.afloat !== null) : behind();
    const back = drawnBack(rate);
    if (back > 0) return moved(between(near, map(path, follow, line, here, state.t, aspect), back), reader, here);
    // engines close to the ground and to the camera
    const force = this.options.still ? 0 : Math.min(1, carrier.engines / 12) * ease(1_500, 120, state.base) * ease(2_600, 300, sizeOf(near.eye));
    return moved(tremble(near, state.t, force / Math.max(1, reader.zoom)), reader, here);
  }

  /** Draws one moment, and a second picture in a corner of it. `rate` is how many times faster than flown the clock runs, 0 or 1 when it stands. */
  draw(line: Timeline, t: number, rate: number, looking: Looking, now: number, small?: Small): void {
    const { path, renderer } = this;
    if (!path || this.gone) return;
    for (const [craft, state] of Object.entries(this.states)) craftAt(path, craft, t, state);
    const { weather } = this.options;
    if (weather) {
      if (!this.weather) {
        this.weather = new FlightSky(renderer, weather.createSky, weather.choice);
        const { dome, sun } = this.weather.sky;
        // The Earth paints over the dome only where the ray meets the ground.
        dome.renderOrder = -20;
        this.far.add(dome);
        this.near.add(sun, sun.target);
      }
      this.weather.set(weather.choice);
      if (this.lastDraw && this.lastDraw.t !== t) this.weather.drift((now - this.lastDraw.now) / 1000, this.options.still || !!this.reduced?.matches);
      this.lastDraw = { t, now };
    }
    renderer.info.reset();
    if ((looking.hand ?? small?.looking.hand) && !this.asked) void this.ready();
    this.picture(path, line, t, rate, looking, now, { x: 0, y: 0, ...this.size }, true);
    if (small) {
      // the shadows were cast round the main picture's craft: the small one is lit without them, and nothing is cast again
      renderer.setScissorTest(true);
      renderer.shadowMap.autoUpdate = false;
      this.sun.shadow.intensity = 0;
      if (this.weather) this.weather.sky.sun.shadow.intensity = 0;
      this.picture(path, line, t, rate, small.looking, now, small.box, false);
      this.sun.shadow.intensity = 1;
      if (this.weather) this.weather.sky.sun.shadow.intensity = 1;
      renderer.shadowMap.autoUpdate = true;
      renderer.setScissorTest(false);
    }
    const { render, memory } = renderer.info;
    this.drawn = { calls: render.calls, triangles: render.triangles, geometries: memory.geometries, textures: memory.textures };
  }

  private async ready(): Promise<void> {
    this.asked = true;
    const { Remains } = await import("./wreck.ts");
    if (this.gone) return;
    this.Remains = Remains;
    this.options.changed();
  }

  /** One picture: the followed craft and what is round it, in a rectangle of the canvas. */
  private picture(path: FlightPath, line: Timeline, t: number, rate: number, looking: Looking, now: number, box: Box, main: boolean): void {
    const { renderer } = this;
    const { follow, hand = null } = looking;
    const states = hand ? { ...this.states, [follow]: hand.state } : this.states;
    const state = states[follow]!;
    const here = frameAt(state.latitude, state.longitude, state.height);
    const { width, height } = box;
    const aspect = width / height;
    const subject: Subject = { state, ...this.spanAt(follow, t) };
    subject.length = Math.max(subject.length, hand?.tall ?? 0);
    const shot = { ...(hand?.shot ?? this.shot(path, line, here, subject, looking, rate, aspect)) };
    const aside = looking.camera === "board" ? undefined : looking.aside;
    if (aside) shot.fov = (2 * Math.atan(Math.tan((shot.fov / 2) * RAD) * aside.wide)) / RAD;
    const half = Math.tan((shot.fov / 2) * RAD);
    const real = sunAt(Date.parse(path.liftoff) + t * 1000);
    const { turn } = real;
    const eye = outOf(here, shot.eye);
    const eyeKm = Math.max(0.002, heightOf(eye) / 1000);
    const weather = this.weather;
    const choice = this.options.weather?.choice;
    const time = choice?.time;
    const orbit = weather ? orbitalSky(eyeKm) : 1;
    const local = weather?.sky.sun;
    let sunlight = local?.intensity ?? SUN;
    const away = sizeOf(shot.eye);
    const reach = away < 1_500 ? 170 : 90;
    let sun = real.sun;
    if (weather && local) {
      weather.sky.dome.visible = orbit < 1;
      this.sun.visible = false;
      weather.sky.aim(new Vector3(0, state.height < 400 ? -state.height * 0.4 : 0, 0), reach);
      local.castShadow = !this.options.light && away < 4_000 && time !== "night";
      const direction = local.position.clone().sub(local.target.position).normalize();
      // The pad light already accounts for sunset and cloud cover. The globe scatters the incident light itself.
      if (orbit > 0 && (time === "dusk" || time === "golden")) {
        const elevation = mix(Math.asin(direction.y), (time === "dusk" ? -0.5 : 5) * RAD, orbit);
        direction.setFromSphericalCoords(1, Math.PI / 2 - elevation, Math.atan2(direction.x, direction.z));
        sunlight = mix(sunlight, 3.45, orbit);
      } else if (time === "night" && sunlight < 0.16) {
        sunlight = mix(sunlight, 0.16, orbit);
      }
      sun = unit(add(outOf(here, [direction.x, direction.y, direction.z]), here.at, -1));
    }
    const sunHere = turnInto(here, sun);

    this.camera.position.set(...shot.eye);
    this.camera.up.set(...shot.up);
    this.camera.lookAt(...shot.look);
    if (aside) this.camera.rotateX(-Math.atan(2 * aside.y * half)).rotateY(Math.atan(2 * aside.x * half * aspect));
    this.camera.fov = shot.fov;
    this.camera.aspect = aspect;
    // on the hull, the hull itself is a hand's breadth away
    this.camera.near = looking.camera === "board" && !looking.reader.yaw && !looking.reader.tilt ? 0.1 : Math.min(4, Math.max(0.3, away * 0.004));
    // as far as the furthest craft that is drawn
    const furthest = Math.max(...Object.values(states).map((one) => sizeOf(into(here, frameAt(one.latitude, one.longitude, one.height).at))).filter((far) => far < 40_000));
    this.camera.far = Math.max(hand ? 12_000 : 6_000, away * 1.5 + 2_000, away + furthest + 200);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();

    // what is far
    const { uniforms } = this.sky;
    uniforms.uHalf.value.set(half * aspect, half);
    uniforms.uTurn.value.setFromMatrix4(this.camera.matrixWorld);
    this.look(eye, here, sun);
    uniforms.uHigh.value = orbit * ease(6, 60, eyeKm);
    uniforms.uOrbit.value = orbit;
    uniforms.uWeather.value = !!weather;
    // The night preset's directional light is the Moon, above the horizon.
    uniforms.uMoon.value = time === "night" ? orbit : 0;
    uniforms.uGroundFade.value = weather?.groundFade(eyeKm) ?? 0;
    const groundMaterial = this.sky.screen.material;
    groundMaterial.blending = uniforms.uGroundFade.value > 0 || (orbit > 0 && orbit < 1) ? CustomBlending : NormalBlending;
    groundMaterial.blendSrcAlpha = OneFactor;
    // Low clouds fade with the scattered light they are drawn into.
    uniforms.uLow.value = choice?.sky === "clear" || !orbit ? 0 : ease(62, 28, eyeKm);
    uniforms.uLight.value = sunlight;
    uniforms.uTime.value = Math.abs(t) % 5_000;
    const nearest = (among: typeof this.lands) => among.map((one) => ({ one, away: sizeOf(into(here, one.place.at)) })).sort((x, y) => x.away - y.away)[0]!.one;
    const { place: spot, ending, end, wet, dry } = nearest(this.lands);
    // one layer of clouds serves the pad and all the sea near it, so that nothing jumps on the way
    const land = nearest(this.lands.filter(({ place }) => place === this.pad || sizeOf(into(this.pad, place.at)) > 200_000)).place;
    const off = into(land, spot.at);
    uniforms.uSpot.value.set(off[0], off[2]);
    // the engines tear the water open, and the foam spreads and thins once they are out
    if (ending === "splashdown") uniforms.uFoam.value.set(14 + 40 * ease(wet, end + 1, t) + 45 * (1 - Math.exp(-Math.max(0, t - end) / 9)), ease(wet, wet + 3, t) * mix(1, 0.45, ease(end + 3, end + 40, t)));
    else uniforms.uFoam.value.set(1, 0);
    const ship = ending === "landed" && !dry;
    uniforms.uHull.value.set(ship ? Math.cos(this.deckTurn) : 0, ship ? -Math.sin(this.deckTurn) : 0);
    const sea = hand?.lost?.sea;
    this.water.visible = Boolean(sea) || (ending !== undefined && ending !== "caught" && !dry);
    if (this.water.visible) {
      set(this.water, here, sea ?? spot);
      this.water.rotateX(-Math.PI / 2);
    }
    uniforms.uFromLow.value.set(...into(land, eye));
    turnTo(uniforms.uLowTurn.value, land, here);
    const under = into(land, here.at);
    this.wisps.set(under[0], state.height, under[2]);
    if (weather) this.wisps.mesh.visible = false; // the chosen sky has its own clouds, or none
    const back = looking.camera === "map" ? 1 : drawnBack(rate);
    uniforms.uLift.value = 0.05 * back + 0.08 * uniforms.uMoon.value;
    this.farCamera.quaternion.copy(this.camera.quaternion);
    this.farCamera.fov = shot.fov;
    this.farCamera.aspect = aspect;
    this.farCamera.near = Math.max(0.5, Math.min(2_000, sizeOf(shot.eye) / 1e6));
    this.farCamera.updateProjectionMatrix();
    // the ways are for a camera high above: from the ground they would be lines across the sky
    const shown = ease(25_000, 500_000, away) * ease(6, 60, eyeKm);
    for (const way of this.ways) way.set(t, shown, width, height, this.size.ratio);
    const { east, up, south } = here;
    this.globe.visible = shown > 0.01;
    // the Earth's axes to the scene's, seen from the eye
    const place = turnInto(here, [-eye[0] / 1000, -eye[1] / 1000, -eye[2] / 1000]);
    this.globe.matrix.set(east[0], east[1], east[2], place[0], up[0], up[1], up[2], place[1], south[0], south[1], south[2], place[2], 0, 0, 0, 1);
    const spun = new Matrix4().makeRotationZ(-turn);
    this.stars.points.quaternion.setFromRotationMatrix(new Matrix4().set(east[0], east[1], east[2], 0, up[0], up[1], up[2], 0, south[0], south[1], south[2], 0, 0, 0, 0, 1).multiply(spun));
    const star = this.stars.points.material.uniforms;
    const sine = (eye[0] * sun[0] + eye[1] * sun[1] + eye[2] * sun[2]) / sizeOf(eye);
    star.uDark!.value = orbit * (time === "night" ? 1 : darkness(eyeKm, sine)) * (1 - 0.6 * back);
    this.stars.points.visible = star.uDark!.value > 0.01;
    star.uRatio!.value = this.size.ratio;
    star.uOver!.value = uniforms.uOver.value;
    (star.uEye!.value as Vector3).set(...turnInto(here, [eye[0] / 1000, eye[1] / 1000, eye[2] / 1000]));

    // how dark it is here, 0 to 1
    const dark = weather ? (time === "night" ? 1 : time === "dusk" ? 0.5 : 0) : ease(0.1, -0.1, sunHere[1]);
    uniforms.uLeast.value = mix(0.03, 0.01, orbit) * dark * ease(20_000, 5_000, state.height) * (1 - back);

    // the light on what is near
    let light: Vec3 = orbit ? throughAir(state.height / 1000, sunHere[1]) : [1, 1, 1];
    if (weather && local) {
      local.color.setRGB(...light).lerp(weather.tint, 1 - orbit);
      const scale = local.intensity / SUN;
      light = [local.color.r * scale, local.color.g * scale, local.color.b * scale];
    }
    const lit = Math.max(...light);
    this.near.environmentIntensity = 1.35;
    this.fill.intensity = orbit * mix(0.85, 0.3, Math.min(1, lit * 3));
    if (!local) {
      this.sun.color.setRGB(light[0], light[1], light[2]);
      this.sun.intensity = SUN;
      this.sun.position.set(sunHere[0] * 900, sunHere[1] * 900, sunHere[2] * 900);
      const cast = this.sun.shadow.camera;
      if (main) this.sun.castShadow = !this.options.light && lit > 0.02 && away < 4_000;
      if (main && this.sun.castShadow && cast.top !== reach) {
        cast.left = cast.bottom = -reach;
        cast.right = cast.top = reach;
        cast.near = 10;
        cast.far = 2_000;
        cast.updateProjectionMatrix();
      }
      this.sun.target.position.set(0, state.height < 400 ? -state.height * 0.4 : 0, 0);
      this.sun.position.add(this.sun.target.position);
    }
    const exposure = mix(1 + 0.4 * dark, mix(1.9, 0.92, Math.min(1, lit * 1.6)), orbit);
    // a landing by hand in the dark is drawn brighter, so that the reader sees the place to land and the ground round it
    const lifted = hand && !weather ? ease(0, 0.3, dark) : 0;
    if (weather && orbit === 0) {
      this.near.environment = weather.sky.environment;
      this.wardrobe.haze.uThrough.value.setScalar(1);
      this.wardrobe.haze.uAdded.value.setScalar(0);
    } else {
      const toCraft = unit(add([0, 0, 0], shot.eye, -1));
      const eyeUp = turnInto(here, unit(eye));
      const wayUp = toCraft[0] * eyeUp[0] + toCraft[1] * eyeUp[1] + toCraft[2] * eyeUp[2];
      const haze = hazeBetween(eyeKm, wayUp, Math.min(2_000, away / 1000), sine, toCraft[0] * sunHere[0] + toCraft[1] * sunHere[1] + toCraft[2] * sunHere[2]);
      this.wardrobe.haze.uThrough.value.setRGB(mix(1, haze.through[0], orbit), mix(1, haze.through[1], orbit), mix(1, haze.through[2], orbit));
      this.wardrobe.haze.uAdded.value.setRGB(...haze.added).multiplyScalar(uniforms.uLight.value * orbit);
      this.wardrobe.haze.uRange.value = Math.max(1, away);
      this.reflect(main, here, sun, sunHere[1], state.height, now);
    }
    this.stand(path, here, t, states, light, dark, looking, local ?? this.sun);
    const fire = this.burn(here, states, shot.eye, land, dark, looking);
    if (main) this.mark(path, follow, states, here, t, height);
    this.focal[main ? 0 : 1] = height / 2 / half;

    const bottom = this.size.height - box.y - height;
    renderer.setViewport(box.x, bottom, width, height);
    renderer.setScissor(box.x, bottom, width, height);
    if (weather) for (const { flames, plume } of Object.values(this.parts)) for (const flame of [flames.group, plume.mesh]) flame.traverse((node) => node.layers.set(FLAMES));
    if (weather) weather.begin(width, height, main);
    else renderer.clear();
    renderer.toneMappingExposure = exposure * (1 + 3.6 * lifted);
    renderer.render(this.far, this.farCamera);
    renderer.toneMappingExposure = exposure * (1 + 1.4 * lifted);
    if (away < 3e6) {
      renderer.clearDepth();
      renderer.render(this.near, this.camera);
    }
    weather?.finish(this.camera, eyeKm * 1000, main, fire);
    if (weather) {
      // The flames write no depth, so they are drawn after the air: a cloud behind them would cover them.
      const { autoClear } = renderer;
      const { autoUpdate } = renderer.shadowMap;
      renderer.autoClear = renderer.shadowMap.autoUpdate = false;
      this.camera.layers.set(FLAMES);
      renderer.render(this.near, this.camera);
      this.camera.layers.set(0);
      renderer.autoClear = autoClear;
      renderer.shadowMap.autoUpdate = autoUpdate;
    }
  }

  /** How long what flies together with a craft is at a time, and where its middle is: the camera comes closer over a few seconds when something separates. */
  private spanAt(craft: string, t: number): { length: number; middle: number } {
    const [first, ...later] = this.parts[craft]!.spans;
    let { length, middle } = first!;
    for (const one of later) {
      const s = ease(one.from + 0.4, one.from + 7, t);
      [length, middle] = [mix(length, one.length, s), mix(middle, one.middle, s)];
    }
    return { length, middle };
  }

  /** Tells the sky's shader where the eye is. */
  private look(eye: Vec3, here: Frame, sun: Vec3): void {
    const { uniforms } = this.sky;
    const { east, up, south } = here;
    const [x, y, z] = [eye[0] / 1000, eye[1] / 1000, (eye[2] / 1000) * POLE];
    uniforms.uEye.value.set(x, y, z);
    uniforms.uOver.value = Math.max(0.02, x * x + y * y + z * z - EARTH_KM * EARTH_KM);
    uniforms.uEarth.value.set(east[0], up[0], south[0], east[1], up[1], south[1], east[2], up[2], south[2]);
    uniforms.uSun.value.set(...sun);
    const from = into(this.pad, eye);
    uniforms.uFromPad.value.set(...from);
    turnTo(uniforms.uPad.value, this.pad, here);
  }

  /** What the hull reflects: the same sky and Earth, looked at from the craft. Made again when the light or the height has changed enough to see, and at most about twice a second. While the two craft are close to each other the small picture has the main one's. */
  private reflect(main: boolean, here: Frame, sun: Vec3, sine: number, height: number, now: number): void {
    const { uniforms, round } = this.sky;
    const orbit = uniforms.uOrbit.value;
    const light = uniforms.uLight.value;
    const level = Math.log(height + 400);
    const fits = (one: Mirror): boolean => one.light === light && Math.abs(one.orbit - orbit) < 0.05 && Math.abs(one.sun - sine) < 0.02 && Math.abs(one.height - level) < 0.12 && sizeOf(add(here.at, one.place, -1)) <= Math.max(40_000, height * 2);
    const mirror = this.mirrors[main || fits(this.mirrors[0]) ? 0 : 1];
    this.near.environment = mirror.target?.texture ?? null;
    if (fits(mirror) || (mirror.light === light && !Number.isNaN(mirror.sun) && now - mirror.at < 450 && now >= mirror.at)) return;
    Object.assign(mirror, { sun: sine, height: level, at: now, place: here.at, orbit, light });
    this.around.background = orbit < 1 ? this.weather!.sky.environment : null;
    round.blending = orbit < 1 ? CustomBlending : NormalBlending;
    round.blendSrcAlpha = OneFactor;
    const kept = { eye: uniforms.uEye.value.clone(), over: uniforms.uOver.value, pad: uniforms.uFromPad.value.clone(), high: uniforms.uHigh.value };
    const lifted: Vec3 = height < 30 ? outOf(here, [0, 30 - height, 0]) : here.at;
    this.look(lifted, here, sun);
    uniforms.uHigh.value = orbit * ease(6, 60, height / 1000);
    const old = mirror.target;
    mirror.target = this.pmrem.fromScene(this.around, 0, 0.1, 100);
    this.near.environment = mirror.target.texture;
    old?.dispose();
    uniforms.uEye.value.copy(kept.eye);
    uniforms.uOver.value = kept.over;
    uniforms.uFromPad.value.copy(kept.pad);
    uniforms.uHigh.value = kept.high;
  }

  /** Stands the craft, the tower, the flames and the glow where they are at this moment. */
  private stand(path: FlightPath, here: Frame, t: number, states: Record<string, CraftState>, light: readonly [number, number, number], dark: number, { follow, hand }: Looking, sun: DirectionalLight): void {
    this.wardrobe.loss.uLeft.value = 1;
    // each picture shows only what its own craft has left
    for (const { group } of Object.values(this.remains)) group.visible = false;
    const seconds = Math.abs(t) % 5_000;
    const turnHere = new Matrix4();
    // the flames share a few settings: what the followed craft needs is set last
    const carrier = carrierAt(path, follow, t);
    const together = (craft: string) => Number(carrierAt(path, craft, t) === carrier);
    for (const craft of Object.keys(states).sort((a, b) => together(a) - together(b))) {
      const part = this.parts[craft]!;
      const state = states[craft]!;
      const track = trackOf(path, craft);
      const frame = frameAt(state.latitude, state.longitude, state.height);
      const at = into(here, frame.at);
      const away = sizeOf(at);
      const own = craft === follow ? hand : undefined;
      const since = own ? -1 : t - endOf(path, craft);
      const lost = track?.ending === "lost";
      // a craft whose own path nobody knows goes out of the picture where it leaves the others
      const over = track ? state.phase === "ended" && since > (lost ? FADE : HELD) : t >= path.parted;
      if (lost && since >= 0 && since < FADE) {
        const { uGone, uLeft } = this.wardrobe.loss;
        const middle = new Vector3(...at).applyMatrix4(this.camera.matrixWorldInverse);
        uGone.value.set(middle.x, middle.y, middle.z, track === path.tracks.stack ? 200 : part.draw.height * 1.2);
        uLeft.value = 1 - since / FADE;
      }
      part.group.visible = away < 40_000 && !over;
      if (!part.group.visible) continue;
      part.group.position.set(...at);
      const [a, b, c] = [turnInto(here, frame.east), turnInto(here, frame.up), turnInto(here, frame.south)];
      turnHere.set(a[0], b[0], c[0], 0, a[1], b[1], c[1], 0, a[2], b[2], c[2], 0, 0, 0, 0, 1);
      part.group.quaternion.setFromRotationMatrix(turnHere).multiply(new Quaternion(...state.turn));
      turnParts(part.movers, own?.pose ?? poseAt(path, craft, state, part.draw.folding));
      if (own) this.wreck(own, craft, part, here);
      const burning = state.engines;
      const floor = -state.height + (state.base < 3_000 && t > path.parted ? (this.lands.find((one) => one.craft === craft)?.deck ?? 0) : 0);
      const lit = pickBells(part.draw.bells, burning);
      part.flames.light(lit);
      part.plume.set(Math.max(0, ...lit.map((bell) => Math.hypot(bell.x, bell.z) + bell.exit)), pressureAt(state.base), seconds, floor, track?.ending === "splashdown" ? 14 : 2);
      part.plume.mesh.position.y = Math.min(...part.draw.bells.map((bell) => bell.y), 0) + 0.2;
      for (const [i, half] of (part.shells?.halves ?? []).entries()) {
        const s = Math.max(0, t - part.shells!.at);
        const { y, z, turn } = leaving(s, i ? -1 : 1);
        half.visible = s < SHELLS;
        half.position.set(0, y, z);
        half.rotation.x = turn;
      }
      if (burning > 0) {
        this.kit.setBurning(burning);
        this.kit.setAir(1 - Math.min(1, pressureAt(state.base) ** 0.32));
        this.kit.setFloor(floor);
        this.kit.setTime(seconds);
      }
    }
    if (this.hot) this.heat(states[this.hot]!, seconds);
    for (const { mesh } of [this.cloud, this.wisps]) {
      const { uniforms } = mesh.material;
      uniforms.uSun!.value.setRGB(light[0] * SUN, light[1] * SUN, light[2] * SUN);
      uniforms.uSky!.value.setRGB(0.32, 0.44, 0.62).multiplyScalar(SUN * (0.32 * Math.max(...light) + 0.05 * dark));
      (uniforms.uToSun!.value as Vector3).copy(sun.position).sub(sun.target.position).normalize().transformDirection(this.camera.matrixWorldInverse);
    }

    this.site.visible = true;
    set(this.site, here, this.pad);
    if (this.mount) this.mount.rotation.y = this.padTurn;
    const floodlit = this.options.weather?.choice.time === "night";
    for (const lamp of this.padLights) lamp.intensity = floodlit ? 14_000 : 0;
    if (this.padGlow) this.padGlow.visible = floodlit;
    if (this.tower) {
      this.tower.group.rotation.y = this.padTurn;
      this.tower.set(hand?.arms ?? armsAt(path, t), this.rails);
      if (hand || this.options.weather) {
        this.flood ??= new Floodlight(this.tower, this.rails);
        this.flood.set(this.options.weather ? Number(this.options.weather.choice.time === "night") : ease(0, 0.3, dark));
      }
    }
    if (this.afloat) {
      this.afloat.visible = true;
      set(this.afloat, here, this.sea);
      this.afloat.rotateY(this.deckTurn);
    }
    for (const { group, place } of this.zones) {
      group.visible = true;
      set(group, here, place);
    }
    this.clouds(here, t, dark, hand);
  }

  /** What is left of a craft flown by hand: its legs as they fold, and once it is in pieces those in its place. */
  private wreck({ legs, lost }: ByHand, craft: string, part: Part, here: Frame): void {
    if (legs)
      for (const mover of part.movers.filter(({ name }) => name === "legs")) {
        const { x, z } = mover.node.position;
        // from its foot at the height of the hull's lower end to standing is that part of a leg's whole turn
        turnParts([mover], { legs: 1 - 0.18 * (1 - legs[Math.round((Math.atan2(x, z) / RAD / 360) * legs.length + legs.length - 0.5) % legs.length]!) });
      }
    const { renderer } = this;
    if (!this.Remains) return;
    if (!this.remains[craft]) {
      const { uSun, uSky, uToSun } = this.cloud.mesh.material.uniforms as Record<"uSun" | "uSky" | "uToSun", { value: Color | Vector3 }>;
      this.remains[craft] = new this.Remains({ uSun, uSky, uToSun });
      this.near.add(this.remains[craft].group);
    }
    const remains = this.remains[craft];
    // not for the shape that stands in until the model's file is here: its materials would be let go while the browser still works on them
    if ((!part.waits || lost) && remains.dress(part.shape, this.wardrobe)) renderer.compile(remains.group, this.camera, this.near);
    if (!lost) remains.hide();
    else {
      set(remains.group, here, lost.home);
      part.group.visible = !remains.show(lost, this.camera);
    }
  }

  /** The light that engines burning close to the ground throw on the hull, the tower and the sea, or the fire of a craft that is lost. By day the Sun is far brighter. */
  private burn(here: Frame, states: Record<string, CraftState>, eye: Vec3, land: Frame, dark: number, { follow, hand }: Looking) {
    const fire = hand?.lost && this.remains[follow]?.light;
    if (fire) {
      const at = outOf(hand!.lost!.home, fire.at);
      const strong = fire.strong * fire.wide * mix(1, 2.5, dark);
      this.blaze.position.set(...into(here, at));
      this.blaze.intensity = strong;
      const [x, , z] = into(land, at);
      this.sky.uniforms.uBlaze.value.set(x, Math.max(5, fire.at[1]), z, Math.min(9_000, dark * strong));
      return;
    }
    // the lowest of the craft that burn
    const craft = Object.keys(states).filter((one) => states[one]!.engines > 0).sort((a, b) => states[a]!.base - states[b]!.base)[0];
    const state = craft ? states[craft]! : emptyState();
    const strong = dark * Math.sqrt(state.engines / 3) * ease(320, 40, state.base);
    this.sky.uniforms.uBlaze.value.w = 0;
    this.blaze.intensity = strong * 2_600;
    const engine = craft && this.parts[craft]!.group.position;
    const glow = engine && this.options.weather?.choice.time === "night" && state.base < cloudBase
      ? { x: engine.x, y: state.base, z: engine.z, w: 3000 * Math.sqrt(state.engines / 3), color: this.blaze.color }
      : undefined;
    if (!strong) return glow;
    // the flame itself is under the engines, where the hull cannot see it: the light comes from the steam and the water round it
    const at = this.parts[craft!]!.group.position;
    const side = unit([eye[0] - at.x, 0, eye[2] - at.z]);
    this.blaze.position.set(at.x + side[0] * 24, at.y - state.height + Math.max(5, state.base * 0.8), at.z + side[2] * 24);
    const under = into(land, frameAt(state.latitude, state.longitude, 0).at);
    this.sky.uniforms.uBlaze.value.set(under[0], Math.max(5, state.base * 0.5), under[2], strong * 6_000);
    return glow;
  }

  /** The steam of the launch, and what the last engines blow up where a craft comes down. */
  private clouds(here: Frame, t: number, dark: number, hand?: ByHand): void {
    const { uniforms } = this.cloud.mesh.material;
    (uniforms.uWind!.value as Vector3).set(-2.4, 0, -1.2);
    const big = this.rocket!.pad === "tower" ? 1 : 0.45;
    if (hand) {
      this.dust(here, dark, hand);
      return;
    }
    const back = this.lands.filter(({ end, ending, wet }) => ending !== "lost" && ending !== undefined && t > Math.min(end - 8, wet) && t < end + 60).sort((a, b) => sizeOf(into(here, a.place.at)) - sizeOf(into(here, b.place.at)))[0];
    if (!back) this.cloud.set(t + 1.5, 9, 210 * big, 0.6);
    else if (back.ending === "landed") this.cloud.set(t - back.end + 5.5, 5, 40, 0.3);
    else if (back.ending === "splashdown") this.cloud.set(t - back.wet, back.end - back.wet, 62, 0.5 * mix(1, 0.45, dark * ease(back.end, back.end + 5, t)));
    else this.cloud.set(t - back.end + 7.5, 6, 85, 0.42);
    const place = back?.place ?? this.pad;
    set(this.cloud.mesh, here, back?.deck ? { ...place, at: outOf(place, [0, back.deck, 0]) } : place);
    // spray is water: whiter than the dust of a pad
    if (back && back.ending !== "caught" && !back.dry) {
      const sun = uniforms.uSun!.value as Color;
      sun.lerp(new Color().setScalar((sun.r + sun.g + sun.b) / 3), 0.55);
    }
    const fire = back ? mix(0.25, 2.2, dark) * ease(Math.min(back.wet, back.end - 7), Math.min(back.wet, back.end - 7) + 1.5, t) * ease(back.end + 0.5, back.end - 0.5, t) : ease(-1, 1, t) * ease(16, 5, t);
    this.cloud.hearth(6, back ? mix(1e6, 16, dark) : 1e6);
    uniforms.uFire!.value.setRGB(1.6 * fire, 0.62 * fire, 0.2 * fire);
  }

  /** What a craft flown by hand blows up from the deck or the water under it. */
  private dust(here: Frame, dark: number, { dust }: ByHand): void {
    const { mesh } = this.cloud;
    this.cloud.set(dust ? dust.since : -1, dust?.lasts ?? 5, dust?.wide ?? 40, dust?.thick ?? 0.3);
    if (!dust) return;
    set(mesh, here, dust.at);
    const fire = mix(0.25, 2.2, dark) * ease(0, 1, dust.since) * ease(dust.lasts + 0.5, dust.lasts, dust.since);
    this.cloud.hearth(6, mix(1e6, 16, dark));
    mesh.material.uniforms.uFire!.value.setRGB(1.6 * fire, 0.62 * fire, 0.2 * fire);
  }

  /** The glow of an entry, from how fast the ship meets how much air. */
  private heat(state: CraftState, seconds: number): void {
    const glow = !this.glow || state.phase !== "flying" || state.climb > 200 ? 0 : glowAt(state.height, state.speed);
    this.wardrobe.heat.value = glow * 0.55;
    if (!this.glow) return;
    const flat = Math.sqrt(Math.max(0, state.speed ** 2 - state.climb ** 2));
    const heading = (state.heading ?? 0) * RAD;
    const way = unit([flat * Math.sin(heading), state.climb, -flat * Math.cos(heading)]);
    const [x, y, z, w] = state.turn;
    this.glow.set(glow, turned([-x, -y, -z, w], way) as [number, number, number], seconds);
  }

  /** Where each craft is on the picture, or which way from its middle. */
  private mark(path: FlightPath, follow: string, states: Record<string, CraftState>, here: Frame, t: number, height: number): void {
    const half = Math.tan((this.camera.fov / 2) * RAD);
    const eye = this.camera.position;
    const from = outOf(here, [eye.x, eye.y, eye.z]);
    const over = from[0] ** 2 + from[1] ** 2 + from[2] ** 2 - 6_350_000 ** 2;
    this.marks = Object.entries(states).map(([craft, state]) => {
      const { pivot } = this.parts[craft]!;
      const high = tallAt(this.parts[craft]!, t);
      const own = frameAt(state.latitude, state.longitude, state.height);
      const at = new Vector3(...into(here, own.at));
      const [x, y, z] = turned(state.turn, [0, 1, 0]);
      const nose = new Vector3(...turnInto(here, add(add(add([0, 0, 0], own.east, x), own.up, y), own.south, z)));
      const away = at.distanceTo(eye);
      const d = unit(add(own.at, from, -1));
      const b = from[0] * d[0] + from[1] * d[1] + from[2] * d[2];
      const inside = at.clone().applyMatrix4(this.camera.matrixWorldInverse);
      const on = (along: number) => at.clone().addScaledVector(nose, along).project(this.camera);
      const [middle, tail, tip] = [on(high / 2 - pivot), on(-pivot), on(high - pivot)];
      return {
        craft,
        x: middle.x / 2 + 0.5,
        y: 0.5 - middle.y / 2,
        ends: [tail.x / 2 + 0.5, 0.5 - tail.y / 2, tip.x / 2 + 0.5, 0.5 - tip.y / 2],
        tall: (high / away / (2 * half)) * height,
        seen: inside.z < 0 && Math.abs(middle.x) <= 1 && Math.abs(middle.y) <= 1,
        hidden: b < 0 && b * b > over && over / (-b + Math.sqrt(b * b - over)) < away,
        way: [inside.x, -inside.y],
        away: craft === follow ? 0 : awayFrom(path, follow, craft, t),
        lost: trackOf(path, craft)?.ending === "lost" && state.phase === "ended",
      };
    });
  }

  dispose(): void {
    this.gone = true;
    this.clear();
    this.flood?.dispose();
    for (const one of Object.values(this.remains)) one.dispose();
    this.tower?.dispose();
    if (this.tanks) drop(this.tanks, this.wardrobe);
    this.water.geometry.dispose();
    this.water.material.dispose();
    this.shade.geometry.dispose();
    this.shade.material.dispose();
    this.cloud.dispose();
    this.wisps.dispose();
    this.kit.dispose();
    this.wardrobe.dispose();
    this.stars.dispose();
    this.hidden.geometry.dispose();
    this.hidden.material.dispose();
    this.around.traverse((node) => {
      if (node instanceof Mesh) node.geometry.dispose();
    });
    this.options.weather?.changed.delete(this.options.changed);
    this.weather?.dispose();
    for (const lamp of this.padLights) lamp.dispose();
    this.padGlow?.geometry.dispose();
    this.padGlow?.material.dispose();
    this.sky.dispose();
    for (const { target } of this.mirrors) target?.dispose();
    this.pmrem.dispose();
    this.sun.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }
}

/** How high a craft is at a time: lower once it has shed its shells. */
const tallAt = ({ draw, shells }: Part, t: number): number => mix(draw.height, draw.sheds?.height ?? draw.height, shells ? ease(shells.at, shells.at + 4, t) : 0);

/** The turn from one place's axes to another's. */
function turnTo(out: Matrix3, to: Frame, from: Frame): void {
  const [a, b, c] = [turnInto(to, from.east), turnInto(to, from.up), turnInto(to, from.south)];
  out.set(a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]);
}

/** Stands a group at a place, turned as the place is, seen from another. Far off it is not drawn. */
function set(group: Object3D, here: Frame, there: Frame): void {
  const at = into(here, there.at);
  group.visible = group.visible && sizeOf(at) < 60_000;
  group.position.set(...at);
  const [a, b, c] = [turnInto(here, there.east), turnInto(here, there.up), turnInto(here, there.south)];
  group.quaternion.setFromRotationMatrix(new Matrix4().set(a[0], b[0], c[0], 0, a[1], b[1], c[1], 0, a[2], b[2], c[2], 0, 0, 0, 0, 1));
}
