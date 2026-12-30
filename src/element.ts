// The viewer: `<uchusen-rocket rocket="starship" variant="v3" show="together" look="line">` in any page. The drawing first, then, when it comes on screen and the browser can draw WebGL, the 3D view
// crossfading in over it; drag to turn, keyboard, tilt on phones, a slow spin, reduced motion; the drawing stays on no WebGL, Save-Data or any failure. Importing this file defines the elements. three.js is
// loaded only when a 3D view is wanted, and a licensed model only when the painted look asks for one.
import { build, buildPart, type Built, FitError } from "./build/index.ts";
import type { DetailLevel } from "./model/detail.ts";
import { buildOf } from "./buildPlay.ts";
import { bellsOf, enginesWanted, pickBells } from "./engines.ts";
import { lightMode } from "./model/fleet/lights.ts";
import { thrusterMode } from "./thrusters.ts";
import { parseSun } from "./sun.ts";
import { moveGroups } from "./model/pieces.ts";
import { anglesOf, type RocketPose } from "./pose.ts";
import { idleStopSeconds } from "./element/idleStop.ts";
import { motionsOf, motionSpeed, motionWanted } from "./model/fleet/motion.ts";
import { engineChart } from "./draw/plume.ts";
import { burnsOf, FlightClock, flightOf, frameAt, phaseAt, phasePosition, type Flight } from "./flight.ts";
import { defineUchusenFlight, UchusenFlight } from "./flightbar.ts";
import { CLOUD_CSS } from "./build/clouds.ts";
import { type LandmarkDrawings, lineupSvg } from "./build/lineup.ts";
import { CROSSFADE_MS, REDUCED_FADE_MS, revealDelay } from "./crossfade.ts";
import type { Description, FitReport } from "./fit.ts";
import { type Angle, cleanView, turnedBy, type ViewChoice, VIEWS } from "./framing.ts";
import { showcasePreset, wholeShowcase } from "./element/showcaseView.ts";
import { besideCraft } from "./beside.ts";
import { canScale, scalePercent } from "./concepts.ts";
import { cleanShow } from "./layout.ts";
import { cleanLook, type LookName } from "./looks.ts";
import { partsOf, type PartInfo } from "./partList.ts";
import { ROCKETS, SLOT_NAMES } from "./rockets.ts";
import { type Reading, tiltMode, tiltTurn } from "./tilt.ts";
import type { RocketViewer, ViewerFocus } from "./element/scene.ts";
import { skyQuery, type SkyShown } from "./element/solarGroups.ts";
import { Panel } from "./element/panel.ts";
import { afterProbeRetry, glProbe } from "./element/probe.ts";
import { frameHost, shownInWindow } from "./element/onScreen.ts";
import type { Inspector } from "./data/types.ts";
import { type Spin, spinOf } from "./spin.ts";
import { flagSvg } from "./element/flag.ts";

/**
 * What a `<uchusen-rocket>` is doing, as its `data-state` attribute says: `picture` (the drawing), `loading` (the 3D view is on its way), `3d`, `fallback` (no WebGL, so the drawing stays) or `error`.
 *
 * @example
 * ```ts
 * import type { RocketState } from "@johnmorrisdotca/uchusen-rockets/element";
 *
 * const states: RocketState[] = ["picture", "loading", "3d", "fallback", "error"];
 * console.log(states.length);
 * ```
 */
export type RocketState = "picture" | "loading" | "3d" | "fallback" | "error";

const HTMLBase: typeof HTMLElement = typeof HTMLElement === "undefined" ? (class {} as unknown as typeof HTMLElement) : HTMLElement;

/** A view out of sight keeps its WebGL canvas this long before letting it go (a browser allows only a few at a time). */
const RELEASE_MS = 30_000;
/** The drawing, followed along a turn, is made again at most this often. */
const PLACE_MS = 50;
/** The carriers whose docked craft are whole ships of this package. */
const CARRIERS = new Set(["fleet-romaryu"]);

let assetBase: string | null = null;
/**
 * Where the licensed models are, for every element with no `assets` attribute of its own. Left unset: beside this module, in ./assets/.
 *
 * @param url The folder the licensed models are in. A trailing slash is added if it has none.
 * @example
 * ```ts no-run
 * import { setAssetBase } from "@johnmorrisdotca/uchusen-rockets/element";
 *
 * setAssetBase("/static/uchusen-assets/");
 * ```
 */
export function setAssetBase(url: string): void {
  assetBase = url.endsWith("/") ? url : `${url}/`;
}
const defaultBase = () => assetBase ?? new URL("./assets/", import.meta.url).href;

/** A country's name in the page's language, or its code where the browser has no name for it. */
function regionName(code: string, lang: string | null | undefined): string {
  try {
    return new Intl.DisplayNames([lang || "en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

const CSS = `
:host { display: block; position: relative; color: inherit; }
:host([hidden]) { display: none; }
.picture { position: relative; width: 100%; aspect-ratio: var(--uchusen-aspect, 3 / 4); margin: 0; border-radius: inherit; }
.drawing, .drawing svg { display: block; width: 100%; height: 100%; }
.drawing, .canvas { transition: opacity var(--uchusen-fade, 1500ms) ease-in-out, filter var(--uchusen-fade, 1500ms) ease-in-out; }
.stage, .canvas { position: absolute; inset: 0; touch-action: none; }
.panel button, .tilt { touch-action: manipulation; }
:host([look="painted"]) .picture:not([data-state="3d"]) .drawing { opacity: 0; }
:host([data-driven]) .picture { overflow: hidden; }
:host([data-showcase]) .picture {
  height: 100%;
  background: var(--uchusen-showcase-sky, radial-gradient(ellipse at 65% 41%, #0b1018, #04060a 53%, #020306 90%));
}
:host([data-showcase]) .picture:not([data-state="3d"]) .drawing { opacity: 1; }
.canvas { display: block; width: 100%; height: 100%; opacity: 0; filter: blur(3px); cursor: grab; border-radius: inherit; touch-action: none; }
.canvas:active { cursor: grabbing; }
.canvas[data-aboard] { cursor: default; outline: 1px solid color-mix(in srgb, currentColor 40%, transparent); outline-offset: -1px; }
.canvas[data-aboard] ~ *, .stage:has(> .canvas[data-aboard]) ~ .tilt { visibility: hidden; }
.canvas:focus-visible { outline: 2px solid currentColor; outline-offset: -2px; }
.picture[data-state="3d"] .drawing { display: none; visibility: hidden; opacity: 0; filter: none; }
.picture[data-state="3d"] .canvas { opacity: 1; filter: none; }
.panel { font: 0.85rem/1.4 system-ui, sans-serif; margin-top: 0.5rem; }
.panel .bar { display: flex; flex-wrap: nowrap; gap: 0.3rem; overflow-x: auto; padding-bottom: 0.2rem; scrollbar-width: thin; }
.panel button { flex: none; white-space: nowrap; min-height: 1.75rem; padding: 0.1rem 0.6rem; border: 1px solid currentColor; border-radius: 1rem; background: transparent; color: inherit; font: inherit; font-size: 0.8rem; cursor: pointer; }
.panel button[aria-selected="true"], .panel button[aria-pressed="true"] { background: color-mix(in srgb, currentColor 22%, transparent); box-shadow: inset 0 0 0 1px currentColor; font-weight: 600; }
.panel button:disabled { opacity: 0.5; cursor: default; }
.panel .body { margin-top: 0.4rem; max-height: var(--uchusen-panel-height, 7rem); overflow: auto; }
.panel .body button { margin: 0 0.35rem 0.35rem 0; }
.panel td button.link { margin: 0; min-height: 0; padding: 0; border: 0; border-radius: 0; text-decoration: underline; text-align: left; }
.panel table { border-collapse: collapse; width: 100%; }
.panel th, .panel td { text-align: left; padding: 0.15rem 0.4rem; border-bottom: 1px solid color-mix(in srgb, currentColor 25%, transparent); vertical-align: top; }
.panel p { margin: 0 0 0.5rem; }
.flag { position: absolute; top: 0.5rem; left: 0.5rem; display: block; width: 1.5rem; aspect-ratio: 4 / 3; line-height: 0; pointer-events: none; box-shadow: 0 0 0 1px color-mix(in srgb, currentColor 35%, transparent); }
.flag svg { display: block; width: 100%; height: 100%; }
.tilt { position: absolute; right: 0.5rem; bottom: 0.5rem; min-height: 2rem; padding: 0.25rem 0.75rem; border: 1px solid currentColor; border-radius: 1rem; background: transparent; color: inherit; font: inherit; font-size: 0.8rem; cursor: pointer; }
@media (prefers-reduced-motion: reduce) {
  .drawing, .canvas { filter: none !important; transition: opacity var(--uchusen-fade, 400ms) ease; }
}
:where(button,select,summary,label,input[type=range],input[type=checkbox],input[type=radio],[role=button],[role=tab]){-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
`;

function adopt(root: ShadowRoot, css: string, holder: { sheet: CSSStyleSheet | null }): void {
  try {
    if (!holder.sheet) {
      holder.sheet = new CSSStyleSheet();
      holder.sheet.replaceSync(css);
    }
    root.adoptedStyleSheets = [holder.sheet];
  } catch {
    const style = document.createElement("style");
    style.textContent = css;
    root.appendChild(style);
  }
}

const rocketSheet: { sheet: CSSStyleSheet | null } = { sheet: null };
const lineupSheet: { sheet: CSSStyleSheet | null } = { sheet: null };
const media = (query: string): boolean => typeof matchMedia === "function" && matchMedia(query).matches;

/** Why the 3D view is not wanted, from what is known without making a WebGL context. Whether WebGL works is asked once, when the first element comes on screen. */
function whyNot(mode: string): string {
  if (mode === "drawing") return "off";
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData || media("(prefers-reduced-data: reduce)")) return "reduced-data";
  return "";
}

type OrientationCtor = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> };

/**
 * The `<uchusen-rocket>` element: a rocket as a drawing that a 3D view takes over from when the browser can draw WebGL. Its attributes are the words of `RocketOptions`. It exposes its state as `data-state` and loads three.js only for a 3D view.
 *
 * @example
 * ```ts no-run
 * import { UchusenRocket } from "@johnmorrisdotca/uchusen-rockets/element";
 *
 * const rocket: UchusenRocket = document.createElement("uchusen-rocket") as UchusenRocket;
 * rocket.setAttribute("rocket", "starship");
 * rocket.setAttribute("variant", "v3");
 * rocket.setAttribute("look", "painted");
 * document.body.append(rocket);
 * ```
 */
export class UchusenRocket extends HTMLBase {
  static readonly observedAttributes = ["rocket", "variant", "show", "look", "view", "build", "mode", "assets", "spin", "way", "label", "engines", "lights", "thrusters", "phase", "motion", "labels", "inspector", "beside", "captions", "scale-note", "off-screen", "scale", "progress", "float", "idle-stop", "names", "leave", "docked", "edges", "world", "world-turn", "form", "sun", "sun-track", "flags", "part", "showcase", "showcase-paused", "aboard"];

  private descriptionValue: Description | null = null;
  private picture: HTMLElement | null = null;
  private holder: HTMLElement | null = null;
  private drawing: HTMLElement | null = null;
  private viewer: RocketViewer | null = null;
  /** Drones looking over the finished ship, put back after a rocket loads. */
  private inspectNow: { count: number; playing: boolean; speed: number } | null = null;
  /** The inset the page asked for, put back after a rocket loads, and the words that mark its point. */
  private framed: ViewerFocus | null = null;
  private frameLabel = "";
  private watch: IntersectionObserver | null = null;
  private showcaseWatch: IntersectionObserver | null = null;
  private showcaseVisible = false;
  /** Asks again when the picture gets a size after the first look. */
  private boxWatch: ResizeObserver | null = null;
  private releaseTimer = 0;
  private revealTimer = 0;
  private generation = 0;
  private builtNow: Built | null = null;
  private queued = false;
  private stateNow: RocketState = "picture";
  /** What the flag in the corner is for: a country's code, "" for none, "off", or "-" before the first look. */
  private flagKey = "-";
  private shownAt = 0;
  private starting = false;
  /** Whether this element has asked the page's WebGL answer since it started watching. */
  private glAsked = false;
  /** Drops the wait for another look at WebGL after a failure. */
  private stopProbeRetry: (() => void) | null = null;
  private key = "";
  private driven: ViewChoice | null = null;
  private placeFrame = 0;
  private placedAt = 0;
  private stale = false;
  private onScreen = true;
  private drawn = { key: "", box: [0, 0, 1, 1] as [number, number, number, number] };
  private tiltCleanups: (() => void)[] = [];
  private clock: FlightClock | null = null;
  private flightFrame = 0;
  private flightLast = 0;
  private flightDrawn = -1;
  private noted = { index: -1, at: 0 };
  private phaseSeen: string | null = null;
  private flightSeen: string | null = null;

  /** What is showing now. */
  /** The slot drawn at full strength, such as `zarya`. Empty when every part is full. Setting it asks for one frame and leaves the rest dimmed. The attribute is `part`; this property is not named `part` because that name is HTML's own token list. */
  get picked(): string {
    return this.getAttribute("part") ?? "";
  }

  set picked(value: string) {
    if (value) this.setAttribute("part", value);
    else this.removeAttribute("part");
  }

  /** Each part of the craft on screen: its id, English and Japanese names, and the launch date and size where the data has them. */
  parts(): PartInfo[] {
    const variant = this.getAttribute("variant");
    return partsOf(this.getAttribute("rocket") ?? "starship", variant ?? undefined);
  }

  get state(): RocketState {
    return this.stateNow;
  }

  /** What the fit check said about what is showing: its label, parts and credits. */
  get report(): FitReport | null {
    return this.builtNow?.report ?? null;
  }

  /** A rocket from parts, as a property: the same as the `build` attribute's JSON. */
  get description(): Description | null {
    return this.descriptionValue;
  }
  set description(value: Description | null) {
    this.descriptionValue = value;
    this.queue();
  }

  /** Where the camera is looking from, while there is a 3D view. */
  get angle(): Angle | null {
    return this.viewer?.currentAngle() ?? null;
  }

  /**
   * Where a point of the model, in metres, is on the picture now: in CSS pixels from the element's top left, and whether it is in front and inside. A page's label that follows a part calls it each time the element
   * says `uchusen-draw`, so the label moves as the model turns and stands still when it does not. Without a 3D view it gives null.
   *
   * @param point A point of the model in metres, as `labelsOf` gives them.
   * @returns The place on the picture, or null.
   */
  screenPoint(point: readonly [number, number, number]): { x: number; y: number; visible: boolean } | null {
    return this.viewer?.screenPoint([point[0], point[1], point[2]]) ?? null;
  }

  /**
   * Points the camera at one point of the model, in metres, and keeps every part on screen. A close picture of a lamp uses it, because the bow view frames the dome.
   *
   * @param target The point to look at.
   * @param direction From that point toward the camera.
   * @param distance How far the camera stands, in metres.
   */
  lookAt(target: readonly [number, number, number], direction: readonly [number, number, number], distance: number): void {
    const slots = this.builtNow?.parts.map((part) => part.slot) ?? [];
    if (slots.length === 0 || !this.viewer) return;
    const aim = { slots, target: [target[0], target[1], target[2]] as [number, number, number], direction: [direction[0], direction[1], direction[2]] as [number, number, number], distance };
    void this.upgrade().then(() => this.viewer?.focusOn(aim));
  }

  /** Isolate the named slots, look at a point and, when `label` is given, mark that point. `null` shows the whole ship again. */
  focusAt(focus: ViewerFocus | null, label = ""): void {
    this.framed = focus;
    this.frameLabel = label;
    if (focus) this.endFlight();
    this.applyFrame();
  }

  private applyFrame(): void {
    const focus = this.framed;
    if (focus) this.dataset.focus = focus.slots.join(" ");
    else delete this.dataset.focus;
    this.viewer?.focusOn(focus);
    const slot = focus?.slots[0];
    this.viewer?.setMarks(focus && slot && this.frameLabel ? [{ id: "module", text: this.frameLabel, at: focus.target, slot }] : null);
  }

  /** Lets a page choose the turn, tip, roll, zoom and pan, as the family's `<kazoku-view-controls>` reports them in `kazoku-viewchange` (`element.drive(event.detail)`): the element's own drag, wheel, keys and spin stand down, and the 3D view and the drawing both follow. `null` takes them back. */
  drive(choice: (Partial<ViewChoice> & { reason?: string }) | null): void {
    const reason = typeof choice?.reason === "string" ? choice.reason : "";
    const before = this.driven;
    if (choice === null) {
      this.driven = null;
      delete this.dataset.driven;
    } else {
      const number = (value: unknown, fallback: number, lo: number, hi: number) => (typeof value === "number" && Number.isFinite(value) ? Math.min(hi, Math.max(lo, value)) : fallback);
      this.driven = {
        yaw: number(choice.yaw, this.driven?.yaw ?? 0, -3600, 3600),
        tilt: number(choice.tilt, this.driven?.tilt ?? 0, -90, 90),
        roll: number(choice.roll, this.driven?.roll ?? 0, -180, 180),
        zoom: number(choice.zoom, this.driven?.zoom ?? 1, 1e-12, 8),
        panX: number(choice.panX, this.driven?.panX ?? 0, -5000, 5000),
        panY: number(choice.panY, this.driven?.panY ?? 0, -5000, 5000),
      };
      this.dataset.driven = "true";
    }
    const now = this.driven;
    if (before && now && (Object.keys(now) as (keyof ViewChoice)[]).every((key) => before[key] === now[key])) return;
    this.viewer?.drive(this.driven, reason);
    this.place();
  }

  /** Drones fly around the finished ship. A count of 0 clears them. The ship is not built and does not move. */
  setInspect(count: number, playing = !media("(prefers-reduced-motion: reduce)"), speed = 1): void {
    const n = Math.max(0, Math.min(100, Math.round(Number(count)) || 0));
    const rate = Math.max(0.25, Math.min(4, Number(speed) || 1));
    this.inspectNow = { count: n, playing, speed: rate };
    this.viewer?.setInspect(n, playing, rate);
  }

  private pivotWanted: { at: readonly [number, number, number] | null; label: string } | null = null;
  private poseNow: RocketPose | null = null;
  private pathsWanted: boolean | null = null;
  private whenWanted: number | null = null;
  private groupsWanted: SkyShown | null = null;

  /** How the ship's moving parts stand: flaps, grid fins and legs. It goes before what a flight does with them, and a part the ship does not have is passed over. Null lets them go. */
  get pose(): RocketPose | null {
    return this.poseNow;
  }

  set pose(value: RocketPose | null | undefined) {
    this.poseNow = value ?? null;
    this.viewer?.setPose(this.poseNow);
    this.redraw();
  }

  /** Moves the camera's pivot onto a body in the scene, or back to the craft when `at` is null. */
  setPivot(at: readonly [number, number, number] | null, label = "craft"): void {
    this.pivotWanted = { at, label };
    this.viewer?.setPivot(at, label);
  }

  /** Shows or hides the faint orbit lines and the two belts. */
  setPaths(on: boolean): void {
    this.pathsWanted = on;
    this.viewer?.setPaths(on);
  }

  /** Puts the Moon and the major moons where they are at `ms`. */
  setWhen(ms: number): void {
    this.whenWanted = ms;
    this.viewer?.setWhen(ms);
  }

  /** Shows or hides the planets, moons, dwarf planets, belts and craft marks. */
  setGroups(groups: SkyShown): void {
    this.groupsWanted = groups;
    this.dataset.groups = skyQuery(groups) ?? "all";
    this.viewer?.setGroups(groups);
  }

  /** The drawing, turned and moved to the chosen view. The 3D view moves itself, so only the drawing needs it, and only until the 3D view shows. It is drawn at most about 20 times a second and never while out of sight: it is made again when it comes back. */
  private place(): void {
    if (this.stateNow === "3d" && this.viewer) return;
    if (!this.onScreen || document.hidden) {
      this.stale = true;
      return;
    }
    window.cancelAnimationFrame(this.placeFrame);
    const frame = (time: number) => {
      if (time - this.placedAt < PLACE_MS) {
        this.placeFrame = window.requestAnimationFrame(frame);
        return;
      }
      this.placedAt = time;
      this.stale = false;
      this.redraw();
    };
    this.placeFrame = window.requestAnimationFrame(frame);
  }

  private seen = () => {
    if (!document.hidden && this.stale) this.place();
    this.kickFlight();
  };

  /** A reader who changes the setting while the page is open is followed at once. */
  private motionChanged = () => {
    if (this.inspectNow?.playing) this.setInspect(this.inspectNow.count, false, this.inspectNow.speed);
    this.queue();
  };
  private motion: MediaQueryList | null = null;

  connectedCallback(): void {
    if (!this.shadowRoot) adopt(this.attachShadow({ mode: "open" }), CSS, rocketSheet);
    document.addEventListener("visibilitychange", this.seen);
    this.motion = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
    this.motion?.addEventListener("change", this.motionChanged);
    this.queue();
  }

  disconnectedCallback(): void {
    document.removeEventListener("visibilitychange", this.seen);
    this.motion?.removeEventListener("change", this.motionChanged);
    this.teardown();
    this.key = "";
  }

  attributeChangedCallback(name: string, before: string | null, after: string | null): void {
    if (before === after) return;
    if (name === "part") {
      this.drawn.key = "";
      this.redraw();
      this.viewer?.highlight(after || null);
      this.emit("uchusen-part", { id: after ?? "" });
      return;
    }
    if (name === "flags") this.syncFlag();
    else if (name === "scale") {
      this.viewer?.setScaleMode(after === "true");
      // `scale="true"` is the true-scale view. A number is a Kaminari size, which rebuilds the craft.
      if (after !== "true" && after !== "false") this.queue();
    }
    else if (name === "spin" || name === "way") this.viewer?.setSpin(this.spin());
    else if (name === "motion") {
      if (this.viewer) this.lightViewer(this.viewer);
      this.dataset.motion = motionWanted(after, media("(prefers-reduced-motion: reduce)")) ? (motionSpeed(after) === 10 ? "fast" : "on") : "off";
    } else if (name === "lights" || name === "thrusters") {
      if (this.viewer) this.lightViewer(this.viewer);
    } else if (name === "showcase-paused") this.viewer?.setShowcasePaused(after !== null);
    else if (name === "scale-note") this.viewer?.setScaleNote(after);
    else if (name === "off-screen") this.viewer?.setOffScreen(after);
    else if (name === "float") this.viewer?.setFloating(after !== null);
    else if (name === "idle-stop") this.viewer?.setIdleStop(idleStopSeconds(after));
    else if (name === "edges") this.viewer?.setEdges(after === "open");
    else if (name === "sun") this.viewer?.setSun(parseSun(after));
    else if (name === "sun-track") this.viewer?.setArrayTrack(after === "on" || after === "off" ? after : null);
    else if (name === "aboard") void this.goAboard();
    else if (name === "world") this.viewer?.setOrbit(after === "earth");
    else if (name === "world-turn") this.viewer?.setWorldTurn(Number(after));
    else if (name === "names") this.viewer?.setNameLabels(after !== "off");
    else if (name === "progress") this.viewer?.setProgress(this.progress(), buildOf(this.getAttribute("variant") ?? "") ?? null);
    else if (name === "leave") this.viewer?.setLeave(...this.leaveNow());
    else if (name === "labels" || name === "inspector") this.syncPanel();
    else {
      // choosing what to show leaves the flight
      if (name === "show") this.endFlight();
      this.queue();
    }
  }

  // ---------------------------------------------------------------------------------------------------------------------------------

  private leaveNow(): [string | null, number] {
    const raw = this.getAttribute("leave");
    if (!raw) return [null, 0];
    const [slot, at] = raw.split(":");
    const value = Number(at);
    if (!slot || !Number.isFinite(value)) return [null, 0];
    return [slot, value];
  }

  /** Looks from the camera on the hull that `aboard` names, or from outside when the craft on screen has none by that name. */
  private async goAboard(): Promise<void> {
    const { viewer, builtNow } = this;
    const id = this.getAttribute("aboard");
    const variant = builtNow?.report.variant;
    if (!viewer) return;
    if (!id || !variant) return viewer.setAboard(null);
    const { aboard, hullCameras } = await import("./data/hullCameras.ts");
    if (this.viewer !== viewer || this.builtNow !== builtNow || this.getAttribute("aboard") !== id) return;
    const camera = hullCameras(variant.rocket, variant.id).find((one) => one.id === id);
    viewer.setAboard(camera ? { slot: camera.slot, fov: camera.fov, ...aboard(camera) } : null);
  }

  private progress(): number | null {
    const raw = this.getAttribute("progress");
    if (raw === null || raw === "") return null;
    const value = Number(raw);
    return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : null;
  }

  private spin(): Spin {
    const showcase = this.builtNow && this.settings(this.builtNow).showcase;
    return spinOf(this.getAttribute("spin") ?? (showcase ? "off" : null), this.getAttribute("way"));
  }

  private descriptionNow(): Description {
    if (this.descriptionValue) return this.descriptionValue;
    const raw = this.getAttribute("build");
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<Description>;
        return { rocket: String(parsed.rocket ?? ""), ...(parsed.variant ? { variant: String(parsed.variant) } : {}), ...(parsed.parts ? { parts: parsed.parts } : {}) };
      } catch {
        return { rocket: "" };
      }
    }
    const variant = this.getAttribute("variant");
    const form = this.getAttribute("form") === "space" ? "space" : undefined;
    return { rocket: this.getAttribute("rocket") ?? "starship", ...(variant ? { variant } : {}), ...(form ? { form } : {}) };
  }

  private queue(): void {
    if (this.queued) return;
    this.queued = true;
    queueMicrotask(() => {
      this.queued = false;
      if (this.isConnected) this.update();
    });
  }

  private teardown(): void {
    this.generation++;
    this.stopProbeRetry?.();
    this.stopProbeRetry = null;
    this.watch?.disconnect();
    this.watch = null;
    this.stopShowcaseWatch();
    this.boxWatch?.disconnect();
    this.boxWatch = null;
    window.clearTimeout(this.releaseTimer);
    window.clearTimeout(this.revealTimer);
    window.cancelAnimationFrame(this.placeFrame);
    window.cancelAnimationFrame(this.flightFrame);
    this.flightFrame = 0;
    this.stopTilt();
    this.viewer?.dispose();
    this.viewer = null;
  }

  private setState(state: RocketState, why = ""): void {
    const was = this.stateNow;
    this.stateNow = state;
    if (this.picture) this.picture.dataset.state = state;
    this.dataset.state = state;
    // Opacity left the still drawing in the render tree, so its tiles stayed put while the ship turned.
    if (this.drawing) this.drawing.toggleAttribute("hidden", state === "3d");
    if (why) this.dataset.why = why;
    else delete this.dataset.why;
    // The still drawing is the first picture. Once the 3D view is in it is removed, and it comes back only if the 3D view is given up.
    if (state === "3d" || was === "3d") this.redraw();
  }

  private emit(name: string, detail: unknown): void {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
  }

  private showcaseFor(rocket: string | undefined, variant: string | undefined) {
    return this.hasAttribute("showcase") ? showcasePreset(rocket, variant) : undefined;
  }

  /** What to draw from the attributes, every value checked. */
  private settings(built: Built) {
    const variant = built.report.variant;
    const preset = built.report.custom ? undefined : this.showcaseFor(variant?.rocket, variant?.id);
    const allowed = Boolean(preset);
    const look: LookName = cleanLook(this.getAttribute("look") ?? (allowed ? "painted" : null));
    const show = cleanShow(this.getAttribute("show"), built.parts.map((part) => part.slot));
    const view = this.getAttribute("view");
    const viewName = cleanView(view);
    const showcase = allowed && look === "painted" && wholeShowcase(show, built.parts);
    const viewKey = showcase && preset ? `showcase/${preset.rocket}/${variant?.id ?? ""}/${view ?? ""}` : viewName;
    return { look, show, viewName, viewKey, showcase, preset, angle: showcase && view === null ? null : VIEWS[viewName] };
  }

  // ---------------------------------------------------------------------------------------------------------------------------------
  // the flight

  /** The flight a page gives for what is showing, or null: a custom build never has one. */
  get flight(): Flight | null {
    const report = this.builtNow?.report;
    return report && !report.custom && report.variant ? flightOf(report.variant.rocket, report.variant.id) : null;
  }

  /** Where the timeline is: `active` once it has been started or moved, until `endFlight`. */
  get flightState(): { active: boolean; playing: boolean; ended: boolean; position: number; phase: string } {
    const clock = this.clock;
    const flight = this.flight;
    return { active: clock !== null, playing: clock?.playing ?? false, ended: clock?.ended ?? false, position: clock?.position ?? 0, phase: clock ? phaseAt(clock.flight, clock.position).phase.id : (flight?.phases[0].id ?? "") };
  }

  /** Plays the flight from where it is. It stands still out of sight, and does not play at all for a reader who asked for reduced motion: `seek` still moves it, by hand. */
  play(): void {
    const flight = this.flight;
    if (!flight || media("(prefers-reduced-motion: reduce)")) return;
    this.clock ??= new FlightClock(flight);
    this.clock.play();
    this.flightMoved();
  }

  pause(): void {
    this.clock?.pause();
    this.flightMoved();
  }

  /** Moves the timeline to a place, where 0 is the first phase, 1 the next and so on: `2.5` is half way from the third to the fourth. */
  seek(position: number): void {
    const flight = this.flight;
    if (!flight) return;
    this.clock ??= new FlightClock(flight);
    this.clock.seek(position);
    this.flightMoved();
  }

  /** Leaves the flight: the rocket as it was. */
  endFlight(): void {
    if (!this.clock) return;
    this.clock = null;
    this.phaseSeen = null;
    window.cancelAnimationFrame(this.flightFrame);
    this.flightFrame = 0;
    this.viewer?.setFlight(null);
    this.place();
    this.mark();
    this.noteFlight(true);
  }

  /** For each part with engines, which burn: at a named phase, where the timeline is, or else as the attributes have them. */
  engineCharts(phaseId: string | null = null): { slot: string; burning: number; total: number; words: string; svg: string }[] {
    const built = this.builtNow;
    if (!built) return [];
    const flight = this.flight;
    const fromPhase = phaseId && flight ? flight.phases.find((phase) => phase.id === phaseId) : null;
    const phase = fromPhase ?? (this.clock ? phaseAt(this.clock.flight, this.clock.position).phase : null);
    const burns = phase ? burnsOf(phase) : null;
    return built.parts.flatMap((part) => {
      const bells = bellsOf(part.pieces);
      if (bells.length === 0) return [];
      const fired = pickBells(bells, burns ? (burns[part.slot] ?? 0) : this.engineLights() ? bells.length : 0);
      const name = SLOT_NAMES[part.slot] ?? part.slot;
      const figure = phase?.burns[part.slot]?.engines;
      const words = `${name}: ${figure && figure.value === null ? `${fired.length} drawn, no source says how many` : `${fired.length} of ${bells.length}`}`;
      return [{ slot: part.slot, burning: fired.length, total: bells.length, words, svg: engineChart(bells, fired, words) }];
    });
  }

  private flightMoved(): void {
    if (this.clock) this.viewer?.setFlight(this.clock);
    if (this.viewer) this.noteFlight(true);
    else {
      this.place();
      this.noteFlight(true);
      this.kickFlight();
    }
    this.mark();
  }

  /** With no 3D view the drawing follows the timeline, by one frame request at a time, at most 20 drawings a second, never out of sight. */
  private kickFlight(): void {
    if (this.viewer || this.flightFrame || !this.clock?.playing || !this.onScreen || document.hidden) return;
    this.flightLast = 0;
    this.flightFrame = window.requestAnimationFrame(this.flightStep);
  }

  private flightStep = (time: number): void => {
    this.flightFrame = 0;
    const clock = this.clock;
    if (!clock?.playing || this.viewer || !this.onScreen || document.hidden) return;
    if (this.flightLast) clock.advance(Math.min(0.1, (time - this.flightLast) / 1000));
    this.flightLast = time;
    if (phaseAt(clock.flight, clock.position).index !== this.flightDrawn) {
      this.flightDrawn = phaseAt(clock.flight, clock.position).index;
      this.place();
    }
    this.noteFlight(!clock.playing);
    if (clock.playing) this.flightFrame = window.requestAnimationFrame(this.flightStep);
  };

  /** Tells the page where the timeline is: at once for a new phase or a stop, otherwise at most 8 times a second. */
  private noteFlight(now = false): void {
    const clock = this.clock;
    const index = clock ? phaseAt(clock.flight, clock.position).index : -1;
    const time = performance.now();
    if (!now && index === this.noted.index && time - this.noted.at < 125) return;
    this.noted = { index, at: time };
    this.dataset.phase = this.flightState.active ? this.flightState.phase : "";
    this.emit("uchusen-flight", this.flightState);
  }

  /** The craft that stand beside it: `beside="on"` is Starship (never beside Starship itself), and a list such as `beside="saturn-v:saturn-v,iss:iss"` is those craft, at most seven, each named in the picture. */
  private besideList(description: Description): Description[] {
    return besideCraft(this.getAttribute("beside"), description.rocket);
  }

  /** The options of a build for what stands beside it. */
  private besideOptions(description: Description): { beside: readonly Description[]; named: boolean } {
    const beside = this.besideList(description);
    // `captions` names the craft on screen even when it stands alone, so a phone's one craft still has its name
    const named = this.hasAttribute("captions") || (beside.length > 0 && this.getAttribute("beside") !== "on");
    return { beside, named };
  }

  /** The size of a Kaminari concept hull in per cent, `scale="80"`: 60 to 100 in steps of 5. Any other craft stays at 100. */
  private sizeNow(description: Description): number {
    const variant = description.variant ?? ROCKETS[description.rocket]?.defaultVariant ?? "";
    return canScale(description.rocket, variant) ? scalePercent(this.getAttribute("scale")) : 100;
  }

  /** Whether the engines are lit: `engines="on"`, and never for a reader who asked for reduced motion. */
  private engineLights(): boolean {
    return enginesWanted(this.getAttribute("engines"), media("(prefers-reduced-motion: reduce)"));
  }

  /** Hands the 3D view what the attributes say about the engines, and its reader's motion setting. */
  private lightViewer(viewer: RocketViewer): void {
    viewer.setReduced(media("(prefers-reduced-motion: reduce)"));
    viewer.setScaleMode(this.getAttribute("scale") === "true");
    viewer.setEngines(this.engineLights() ? "full" : null);
    viewer.setLights(lightMode(this.getAttribute("lights")));
    viewer.setThrusters(thrusterMode(this.getAttribute("thrusters")));
    viewer.setMotion(motionsOf(this.descriptionNow().rocket), motionWanted(this.getAttribute("motion"), media("(prefers-reduced-motion: reduce)")), motionSpeed(this.getAttribute("motion")));
  }

  /** `docked="dragon@crew-s"` mates those craft. Absent: the ship keeps the visitors it already draws. */
  private dockedOption(): { docked?: string } {
    return this.hasAttribute("docked") ? { docked: this.getAttribute("docked") ?? "" } : {};
  }

  private update(): void {
    const description = this.descriptionNow();
    const size = this.sizeNow(description);
    const docked = this.dockedOption();
    const showcase = Boolean(this.showcaseFor(description.rocket, description.variant));
    const key = `${JSON.stringify(description)}|${JSON.stringify(this.besideOptions(description))}|${size}|${docked.docked ?? "-"}|${showcase}`;
    if (key !== this.key || !this.builtNow) {
      this.key = key;
      try {
        this.builtNow = build(description, { detail: this.detailFor(description), dockedDetail: this.dockedFine || showcase ? "full" : "coarse", ...this.besideOptions(description), scale: size, ...docked });
      } catch (error) {
        this.builtNow = null;
        this.renderShell();
        this.setState("error", error instanceof FitError ? error.report.issues[0]?.code ?? "error" : "error");
        this.emit("uchusen-error", { error });
        return;
      }
      if (!this.picture) this.renderShell();
      void this.applyRocket();
      this.settleFlight();
      return;
    }
    this.applySettings();
    this.settleFlight();
  }

  /** After a change: a timeline of another rocket ends, and the `phase` attribute moves it. */
  private settleFlight(): void {
    const flight = this.flight;
    if (this.clock && this.clock.flight.id !== flight?.id) this.endFlight();
    if ((flight?.id ?? null) !== this.flightSeen) {
      this.flightSeen = flight?.id ?? null;
      this.phaseSeen = null;
      this.noteFlight(true);
    }
    const asked = this.getAttribute("phase");
    if (asked !== this.phaseSeen) {
      this.phaseSeen = asked;
      const place = flight ? phasePosition(flight, asked) : null;
      if (place !== null) this.seek(place);
      else if (asked === null) this.endFlight();
    }
  }

  private renderShell(): void {
    const root = this.shadowRoot;
    if (!root) return;
    for (const child of [...root.childNodes]) child.remove();
    const reduced = media("(prefers-reduced-motion: reduce)");
    const picture = document.createElement("figure");
    picture.className = "picture";
    picture.setAttribute("part", "figure");
    picture.style.setProperty("--uchusen-fade", `${reduced ? REDUCED_FADE_MS : CROSSFADE_MS}ms`);
    const drawing = document.createElement("div");
    drawing.className = "drawing";
    drawing.setAttribute("part", "drawing");
    const holder = document.createElement("div");
    holder.className = "stage";
    picture.append(drawing, holder);
    root.appendChild(picture);
    this.flagKey = "-";
    this.picture = picture;
    this.drawing = drawing;
    drawing.addEventListener("click", (event) => {
      const slot = (event.target as Element | null)?.closest?.("[data-slot]")?.getAttribute("data-slot");
      if (slot) this.picked = slot;
    });
    this.holder = holder;
    this.startWatching();
  }

  /** The drawing for what the attributes say now. It is made from code, so it needs no file. A zoom or a move only changes which part of it the box shows (its viewBox), so the drawing is as sharp as the box and never grows past it. */
  private redraw(): void {
    if (!this.builtNow || !this.drawing) return;
    // A transparent drawing still paints on a phone. While the 3D view is showing, the drawing is not in the tree.
    if (this.stateNow === "3d") {
      if (this.drawing.childElementCount) this.drawing.replaceChildren();
      this.drawn = { key: "", box: [0, 0, 1, 1] };
      return;
    }
    const { look, show: chosen, angle, preset, viewName } = this.settings(this.builtNow);
    const aspect = Math.max(1, this.drawing.clientWidth) / Math.max(1, this.drawing.clientHeight);
    const home = angle ?? (preset ? preset.shot(aspect).angle : VIEWS[viewName]);
    const flying = this.clock ? frameAt(this.clock.flight, this.clock.position, this.builtNow.parts.map((part) => ({ slot: part.slot, baseY: 0 })), 1) : null;
    const show = flying ? (flying.separated ? "apart" : "together") : chosen;
    // The still picture is only drawn while the 3D view is not in. A turn must not put it back behind the canvas.
    const from = this.driven ? turnedBy(home, this.driven.yaw, this.driven.tilt) : (this.viewer?.currentAngle() ?? home);
    const label = this.getAttribute("label") ?? this.builtNow.report.label;
    const lit = flying ? (media("(prefers-reduced-motion: reduce)") ? false : flying.burns) : this.engineLights();
    // the angles the 3D view has now, to 5 degrees: the drawing changes a few times a phase, not once a frame
    const moves: Record<string, Record<string, number>> = {};
    if (flying || this.poseNow)
      for (const { slot, pieces } of this.builtNow.parts) {
        const angles = { ...flying?.poses[slot]?.moves, ...(this.poseNow ? anglesOf(this.poseNow, slot, moveGroups(pieces)) : {}) };
        const turned = Object.entries(angles).map(([name, angle]) => [name, Math.round(angle / 5) * 5] as const).filter(([name, angle]) => angle !== 0 || name.includes("~"));
        if (turned.length) moves[slot] = Object.fromEntries(turned);
      }
    const part = this.getAttribute("part") ?? "";
    const key = `${this.key}|${look}|${show}|${from.az.toFixed(2)}|${from.el.toFixed(2)}|${label}|${flying ? flying.index : ""}|${JSON.stringify(lit)}|${JSON.stringify(moves)}|${part}`;
    let node = this.drawing.firstElementChild;
    if (key !== this.drawn.key || !node) {
      const template = document.createElement("template");
      template.innerHTML = this.builtNow.svg({ look, show, view: from, engines: lit, moves, ...(part ? { part } : {}) });
      node = template.content.firstElementChild;
      if (!node) return;
      node.setAttribute("aria-label", label);
      this.drawing.replaceChildren(node);
      const [x = 0, y = 0, w = 1, h = 1] = (node.getAttribute("viewBox") ?? "").split(/[\s,]+/).map(Number);
      this.drawn = { key, box: [x, y, w, h] };
    }
    const { zoom = 1, panX = 0, panY = 0 } = this.driven ?? {};
    const [x, y, w, h] = this.drawn.box;
    // the picture fits the box (meet), so a user unit is `unit` pixels; the zoom is about the box's middle and the move is in pixels
    const unit = Math.min(this.drawing.clientWidth / w, this.drawing.clientHeight / h) || 1;
    const view = zoom === 1 && panX === 0 && panY === 0 ? [x, y, w, h] : [x + w / 2 - w / (2 * zoom) - panX / (unit * zoom), y + h / 2 - h / (2 * zoom) - panY / (unit * zoom), w / zoom, h / zoom];
    node.setAttribute("viewBox", view.map((n) => +n.toFixed(3)).join(" "));
    if (node instanceof SVGElement) node.style.transform = (this.driven?.roll ?? 0) === 0 ? "" : `rotate(${this.driven?.roll}deg)`;
    this.drawing.dataset.zoom = zoom.toFixed(2);
    this.drawing.dataset.pan = `${Math.round(panX)},${Math.round(panY)}`;
  }

  private mark(): void {
    if (!this.builtNow) return;
    const description = this.descriptionNow();
    const { look, show, viewName, showcase } = this.settings(this.builtNow);
    if (showcase) this.dataset.showcase = "on";
    else delete this.dataset.showcase;
    this.watchShowcase(showcase);
    this.dataset.look = look;
    this.dataset.engines = this.engineLights() ? "on" : "off";
    this.dataset.motion = motionWanted(this.getAttribute("motion"), media("(prefers-reduced-motion: reduce)")) ? (motionSpeed(this.getAttribute("motion")) === 10 ? "fast" : "on") : "off";
    this.dataset.beside = this.builtNow.beside.length ? "on" : "off";
    this.dataset.size = String(this.sizeNow(description));
    this.dataset.flight = this.flight?.id ?? "";
    this.dataset.show = show;
    this.dataset.viewAngle = viewName;
    this.dataset.variant = this.builtNow.report.variant?.id ?? "";
    this.dataset.slots = this.builtNow.parts.map((part) => part.slot).join(",");
    this.dataset.form = description.form ?? "stack";
    this.dataset.detail = this.detailFor(description);
    if (CARRIERS.has(description.rocket)) this.dataset.docked = this.dockedFine || this.showcaseFor(description.rocket, description.variant) ? "full" : "coarse";
    else delete this.dataset.docked;
    this.dataset.custom = String(this.builtNow.report.custom);
    this.syncFlag();
  }

  /** `flags`: the rocket's country's flag in the picture's corner, from hata (an optional peer) when the page has it. `data-flag` is the code shown, or empty once it is settled that none is; it is absent while one is loading or the attribute is off. */
  private syncFlag(): void {
    const picture = this.picture;
    if (!picture) return;
    const on = this.hasAttribute("flags") && this.getAttribute("flags") !== "off";
    const code = on && this.builtNow ? (ROCKETS[this.descriptionNow().rocket]?.country.value ?? "") : "";
    const key = on ? code : "off";
    if (key === this.flagKey) return;
    this.flagKey = key;
    picture.querySelector(".flag")?.remove();
    if (!on) return void delete this.dataset.flag;
    if (!code) {
      this.dataset.flag = "";
      return;
    }
    delete this.dataset.flag;
    void flagSvg(code).then((svg) => {
      if (this.flagKey !== key || this.picture !== picture) return;
      if (svg) {
        const badge = document.createElement("span");
        badge.className = "flag";
        badge.setAttribute("part", "flag");
        badge.setAttribute("role", "img");
        badge.setAttribute("aria-label", regionName(code, this.closest("[lang]")?.getAttribute("lang")));
        badge.innerHTML = svg;
        badge.firstElementChild?.setAttribute("aria-hidden", "true");
        picture.append(badge);
      }
      this.dataset.flag = svg ? code : "";
    });
  }

  private async applyRocket(): Promise<void> {
    this.mark();
    this.redraw();
    if (!this.builtNow) return;
    if (this.viewer) {
      const { look, show, viewKey, showcase, angle } = this.settings(this.builtNow);
      this.viewer.setLabel(this.getAttribute("label") ?? this.builtNow.report.label);
      // a new rocket keeps the angle, unless the same change named another view
      const from = viewKey !== this.lastView || this.driven ? angle : this.viewer.currentAngle();
      const wasShowcase = this.lastView.startsWith("showcase/");
      this.lastView = viewKey;
      const viewer = this.viewer;
      const built = this.builtNow;
      viewer.setShowcase(showcase);
      if (showcase !== wasShowcase) viewer.setSpin(this.spin());
      await viewer.load(built, show, look, from);
      if (this.viewer !== viewer || this.builtNow !== built) return;
      // a look or part chosen while the rocket loaded
      const now = this.settings(built);
      if (now.look !== look) viewer.setLook(now.look);
      if (now.show !== show) viewer.setShow(now.show);
      viewer.setShowcase(now.showcase);
      if ((showcase || now.showcase) && now.viewKey !== viewKey) viewer.setAngle(now.angle, true);
      viewer.setProgress(this.progress(), buildOf(built.report.variant?.id ?? "") ?? null);
      if (this.inspectNow) viewer.setInspect(this.inspectNow.count, this.inspectNow.playing, this.inspectNow.speed);
      viewer.setLeave(...this.leaveNow());
      this.lightViewer(viewer);
      this.applyFrame();
      void this.goAboard();
      this.emit("uchusen-change", { report: built.report });
    }
    this.syncPanel();
    this.panel?.refresh();
  }

  /** A fleet ship is built coarse first (the first picture and the far view) and fine when the camera comes near, an inset opens or one part is shown alone: once per visit, never on a turn or a look change. */
  private fine = false;
  private detailFor(description: Description): DetailLevel {
    if (this.showcaseFor(description.rocket, description.variant)) return "full";
    const fictional = ROCKETS[description.rocket]?.variants.some((v) => v.status === "fictional");
    return fictional && !this.fine ? "coarse" : "full";
  }

  private async upgrade(): Promise<void> {
    if (this.fine || !this.builtNow) return;
    const description = this.descriptionNow();
    if (this.detailFor(description) === "full") return;
    this.fine = true;
    try {
      this.builtNow = build(description, { detail: "full", dockedDetail: this.dockedFine ? "full" : "coarse", ...this.besideOptions(description), scale: this.sizeNow(description), ...this.dockedOption() });
    } catch {
      return;
    }
    await this.applyRocket();
  }

  /** The whole ships docked to a carrier (Romaryū's four) stay coarse in its fine build, where they are a small part of the picture and most of its triangles, until the view is zoomed in on the carrier: then they are built in full, once. */
  private dockedFine = false;

  /** True once there is nothing left to do; false while the fine build or a carrier is still to come, so the viewer asks again. */
  private upgradeDocked(): boolean {
    if (this.dockedFine) return true;
    const description = this.descriptionNow();
    if (!this.builtNow || !CARRIERS.has(description.rocket)) return false;
    if (this.showcaseFor(description.rocket, description.variant)) return true;
    // A page that zooms the picture and leaves the camera where it is never brings the fine build in by distance, so the carrier is brought to its full build here too.
    this.dockedFine = true;
    this.fine = true;
    try {
      this.builtNow = build(description, { detail: "full", dockedDetail: "full", ...this.besideOptions(description), scale: this.sizeNow(description), ...this.dockedOption() });
    } catch {
      return true;
    }
    void this.applyRocket();
    return true;
  }

  private panel: Panel | null = null;
  private panelFor: Inspector | null = null;

  /** The panel of a ship that has one: tabs, a Labels toggle and insets that open on a click. `inspector="off"` leaves it out; `labels="on"` starts with the labels showing. */
  private syncPanel(): void {
    const root = this.shadowRoot;
    if (!root) return;
    const inspector = this.builtNow?.report.variant?.inspector ?? null;
    if (!inspector || this.getAttribute("inspector") === "off") {
      this.panel?.el.remove();
      this.panel = null;
      this.panelFor = null;
      delete this.dataset.panel;
      if (!this.framed) this.viewer?.setMarks(null);
      return;
    }
    if (this.panelFor !== inspector || !this.panel || !this.panel.el.isConnected) {
      this.panel?.el.remove();
      this.panel = new Panel(inspector, {
        marks: (marks) => this.viewer?.setMarks(marks),
        focus: (focus) => {
          void (focus ? this.upgrade() : Promise.resolve()).then(() => this.viewer?.focusOn(focus));
        },
        drawn: () => Boolean(this.viewer),
        onLabels: (on) => (on ? this.setAttribute("labels", "on") : this.removeAttribute("labels")),
        download: () => this.downloadModel(),
        go: (rocket, variant) => {
          this.setAttribute("rocket", rocket);
          this.setAttribute("variant", variant);
        },
      });
      root.appendChild(this.panel.el);
      this.panelFor = inspector;
    }
    this.dataset.panel = "on";
    this.panel.labels(this.getAttribute("labels") === "on");
  }

  /** Saves the model on screen as a .glb: the whole ship, or the one part shown alone. It is made here, in the browser, from the same parts, because a fleet ship's file is far too big to ship. */
  private downloadModel(): void {
    if (!this.builtNow) return;
    // always the full detail, whatever level is on screen
    const built = build(this.descriptionNow(), { detail: "full" });
    const { show } = this.settings(built);
    const part = built.parts.find((p) => p.slot === show);
    const glb = part ? buildPart(part.record.id).glb() : built.glb();
    const bytes = glb.bytes;
    const blob = new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], { type: "model/gltf-binary" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${built.report.variant?.rocket ?? "rocket"}-${built.report.variant?.id ?? "model"}${part ? `-${part.slot}` : ""}.glb`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    this.emit("uchusen-download", { triangles: glb.triangles, bytes: bytes.byteLength });
  }

  private lastView = "";
  private applySettings(): void {
    if (!this.builtNow) return;
    this.mark();
    const { look, show, viewKey, showcase, angle } = this.settings(this.builtNow);
    if (show !== "together" && show !== "apart") void this.upgrade();
    if (this.viewer) {
      this.viewer.setLook(look);
      this.viewer.setShow(show);
      this.viewer.setShowcase(showcase);
      if (showcase !== this.lastView.startsWith("showcase/")) this.viewer.setSpin(this.spin());
      this.lightViewer(this.viewer);
      if (viewKey !== this.lastView) this.viewer.setAngle(angle, true);
      this.viewer.setHome(angle);
    }
    this.lastView = viewKey;
    this.redraw();
  }

  // The viewer is kept warm within its normal margin. The showcase effect runs only while pixels are actually in view.
  private watchShowcase(on: boolean): void {
    if (!on) {
      const wasShowcase = this.showcaseWatch !== null;
      this.stopShowcaseWatch();
      if (wasShowcase && this.stateNow === "3d") this.startTilt();
      return;
    }
    if (this.showcaseWatch) return;
    this.stopTilt();
    const observer = new IntersectionObserver(([entry]) => {
      if (this.showcaseWatch !== observer) return;
      this.showcaseVisible = entry.intersectionRatio > 0;
      this.viewer?.setShowcaseVisible(this.showcaseVisible);
    }, { threshold: [0, 0.001] });
    this.showcaseWatch = observer;
    observer.observe(this);
  }

  private stopShowcaseWatch(): void {
    this.showcaseWatch?.disconnect();
    this.showcaseWatch = null;
    this.showcaseVisible = false;
    this.viewer?.setShowcaseVisible(false);
  }

  /** A failed look is not the last one: when a context comes back, or the page is shown again, ask once more. */
  private watchForWebGl(setReason: (why: string) => void): void {
    this.stopProbeRetry?.();
    this.stopProbeRetry = afterProbeRetry(() => {
      if (this.dataset.why !== "no-webgl") return;
      setReason("");
      this.glAsked = false;
      delete this.dataset.why;
      this.setState("picture");
      if (!this.onScreen) return;
      this.glAsked = true;
      if (!glProbe().works) {
        setReason("no-webgl");
        this.setState("fallback", "no-webgl");
        this.emit("uchusen-fallback", { reason: "no-webgl" });
        return;
      }
      this.stopProbeRetry?.();
      this.stopProbeRetry = null;
      this.shownAt ||= performance.now();
      window.clearTimeout(this.releaseTimer);
      if (this.viewer) this.viewer.setVisible(true);
      else if (!this.starting) void this.start();
    });
  }

  private startWatching(): void {
    this.watch?.disconnect();
    let reason = whyNot(this.getAttribute("mode") ?? "auto");
    this.glAsked = false;
    if (reason) {
      this.setState(reason === "off" ? "picture" : "fallback", reason);
      if (reason !== "off") this.emit("uchusen-fallback", { reason });
    } else this.setState("picture");
    this.watch = new IntersectionObserver(
      ([seen]) => {
        // A stuck stage sits in the window while the observer still says it is outside. The box decides.
        const shown = shownInWindow(seen.isIntersecting, this.getBoundingClientRect(), { width: window.innerWidth, height: window.innerHeight }, 200, frameHost(window));
        this.onScreen = shown;
        if (shown && this.stale) this.place();
        if (shown) this.kickFlight();
        if (reason) return;
        if (shown && !this.glAsked) {
          // The probe makes a context, which software drawing takes seconds over: it waits until a view is about to draw. A working answer is kept for the page. A failure is asked again when a context is restored or the page is shown.
          this.glAsked = true;
          if (!glProbe().works) {
            reason = "no-webgl";
            this.setState("fallback", reason);
            this.emit("uchusen-fallback", { reason });
            this.watchForWebGl((why) => { reason = why; });
            return;
          }
        }
        if (shown) {
          this.shownAt ||= performance.now();
          window.clearTimeout(this.releaseTimer);
          if (this.viewer) this.viewer.setVisible(true);
          else if (!this.starting) void this.start();
        } else if (this.viewer) {
          this.viewer.setVisible(false);
          const generation = this.generation;
          this.releaseTimer = window.setTimeout(() => {
            this.viewer?.dispose();
            this.viewer = null;
            this.stopTilt();
            this.kickFlight();
            if (generation === this.generation) {
              this.setState("picture");
              if (this.driven) this.place();
            }
          }, RELEASE_MS);
        }
      },
      { rootMargin: "200px 0px" },
    );
    this.watch.observe(this);
    // The first look can run before a phone stage has a height, and that look is not always repeated when the height arrives. Ask again once the box is there, while the drawing is still all there is.
    const lookAgain = () => {
      if (!this.watch || this.viewer || this.starting) return;
      if (this.stateNow !== "picture") return;
      const box = this.getBoundingClientRect();
      if (box.width < 1 || box.height < 1) return;
      this.watch.unobserve(this);
      this.watch.observe(this);
    };
    this.boxWatch?.disconnect();
    this.boxWatch = new ResizeObserver(lookAgain);
    this.boxWatch.observe(this);
    requestAnimationFrame(lookAgain);
  }

  private stopTilt(): void {
    for (const clean of this.tiltCleanups.splice(0)) clean();
  }

  private fallBack(why: string): void {
    this.stopTilt();
    this.viewer?.dispose();
    this.viewer = null;
    this.kickFlight();
    this.setState("fallback", why);
    this.emit("uchusen-fallback", { reason: why });
  }

  private async start(): Promise<void> {
    const generation = this.generation;
    const built = this.builtNow;
    const holder = this.holder;
    if (!built || !holder) return;
    this.starting = true;
    this.setState("loading");
    const reduced = media("(prefers-reduced-motion: reduce)");
    try {
      const loading = import("./element/scene.ts");
      // A navigation can abort this load. The rejection is handled here so it is not also an unhandled rejection.
      loading.catch(() => undefined);
      const { RocketViewer } = await loading;
      if (generation !== this.generation) return;
      const assets = this.getAttribute("assets");
      const { look, show, viewKey, showcase, angle } = this.settings(this.builtNow ?? built);
      const made = new RocketViewer(holder, {
        label: this.getAttribute("label") ?? built.report.label,
        reducedMotion: reduced,
        idleStopSeconds: idleStopSeconds(this.getAttribute("idle-stop")),
        onLost: () => this.fallBack("context-lost"),
        onNear: () => void this.upgrade(),
        onZoomedIn: () => this.upgradeDocked(),
        assets: assets ? `${assets.replace(/\/$/, "")}/` : defaultBase(),
        onPainted: (state) => {
          this.dataset.painted = state;
          if (state) this.emit("uchusen-painted", { state });
        },
        onFlight: () => this.noteFlight(!this.clock?.playing),
        onDraw: () => this.dispatchEvent(new CustomEvent("uchusen-draw")),
        onSlot: (slot) => {
          this.picked = slot;
        },
        orbit: this.hasAttribute("world"),
        compare: this.hasAttribute("data-compare") ? this : undefined,
        showcase,
      });
      this.viewer = made;
      made.setOrbit(this.getAttribute("world") === "earth");
      made.setWorldTurn(Number(this.getAttribute("world-turn")));
      if (this.pivotWanted) made.setPivot(this.pivotWanted.at, this.pivotWanted.label);
      if (this.poseNow) made.setPose(this.poseNow);
      if (this.pathsWanted !== null) made.setPaths(this.pathsWanted);
      if (this.whenWanted !== null) made.setWhen(this.whenWanted);
      if (this.groupsWanted) made.setGroups(this.groupsWanted);
      window.cancelAnimationFrame(this.flightFrame);
      this.flightFrame = 0;
      if (this.clock) made.setFlight(this.clock);
      if (this.driven) made.drive(this.driven);
      made.setFloating(this.hasAttribute("float"));
      made.setEdges(this.getAttribute("edges") === "open");
      made.setSun(parseSun(this.getAttribute("sun")));
      const track = this.getAttribute("sun-track");
      made.setArrayTrack(track === "on" || track === "off" ? track : null);
      made.setNameLabels(this.getAttribute("names") !== "off");
      made.setShowcaseVisible(this.showcaseVisible);
      made.setShowcasePaused(this.hasAttribute("showcase-paused"));
      made.setVisible(true);
      this.lastView = viewKey;
      await made.load(this.builtNow ?? built, show, look, angle);
      if (generation !== this.generation || this.viewer !== made) return;
      const now = this.settings(this.builtNow ?? built);
      if (now.look !== look) made.setLook(now.look);
      if (now.show !== show) made.setShow(now.show);
      made.setShowcase(now.showcase);
      if ((showcase || now.showcase) && now.viewKey !== viewKey) made.setAngle(now.angle, true);
      made.setProgress(this.progress(), buildOf((this.builtNow ?? built).report.variant?.id ?? "") ?? null);
      if (this.inspectNow) made.setInspect(this.inspectNow.count, this.inspectNow.playing, this.inspectNow.speed);
      made.setLeave(...this.leaveNow());
      made.highlight(this.getAttribute("part"));
      this.lightViewer(made);
      this.applyFrame();
      void this.goAboard();
      made.setSpin(this.spin());
      made.setScaleNote(this.getAttribute("scale-note"));
      made.setOffScreen(this.getAttribute("off-screen"));
      made.setFloating(this.hasAttribute("float"));
      made.setEdges(this.getAttribute("edges") === "open");
      made.setNameLabels(this.getAttribute("names") !== "off");
      const wait = revealDelay(this.shownAt, performance.now(), reduced);
      this.revealTimer = window.setTimeout(() => {
        if (generation === this.generation && this.viewer === made) {
          if (made.fadeHeld()) {
            made.pinFade();
            this.setState("3d");
            made.settleFade();
          } else this.setState("3d");
          this.emit("uchusen-ready", { frames: made.frames });
          this.startTilt();
        }
      }, wait);
    } catch (error) {
      if (generation === this.generation) {
        this.emit("uchusen-error", { error });
        this.fallBack("error");
      }
    } finally {
      this.starting = false;
    }
  }

  private startTilt(): void {
    this.stopTilt();
    if (this.dataset.showcase === "on") return;
    const Orientation = (typeof DeviceOrientationEvent === "undefined" ? undefined : DeviceOrientationEvent) as OrientationCtor | undefined;
    const mode = tiltMode({
      reducedMotion: media("(prefers-reduced-motion: reduce)"),
      coarsePointer: media("(pointer: coarse)"),
      hasOrientation: Orientation !== undefined,
      needsPermission: typeof Orientation?.requestPermission === "function",
    });
    const listen = () => {
      let rest: Reading | null = null;
      const onTilt = (event: DeviceOrientationEvent) => {
        if (!this.onScreen || document.hidden) return;
        const reading = { beta: event.beta, gamma: event.gamma };
        rest ??= reading;
        const turn = tiltTurn(reading, rest, window.screen.orientation?.angle ?? 0);
        if (turn) this.viewer?.setTilt(turn.azimuth, turn.polar);
      };
      window.addEventListener("deviceorientation", onTilt);
      this.tiltCleanups.push(() => window.removeEventListener("deviceorientation", onTilt));
    };
    if (mode === "on") listen();
    if (mode === "ask" && this.picture) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "tilt";
      button.setAttribute("part", "tilt");
      button.textContent = "Tilt to turn";
      button.addEventListener("click", async () => {
        button.remove();
        try {
          if ((await Orientation?.requestPermission?.()) === "granted") listen();
        } catch {
          // no tilt, then: the view still turns by finger
        }
      });
      this.picture.appendChild(button);
      this.tiltCleanups.push(() => button.remove());
    }
  }
}

// The person, the building and the landmarks of a lineup are drawn by @johnmorrisdotca/tatemono-towers, an optional peer loaded only when a lineup that holds one comes on screen. Without it, each is a mark at its height.
let towers: LandmarkDrawings | undefined;
let towersAsked: Promise<void> | undefined;
// Inside `try`, webpack takes a package that is not installed for an optional one, and the build goes on.
const loadTowers = (): Promise<void> =>
  (towersAsked ??= (async () => {
    try {
      towers = await import("@johnmorrisdotca/tatemono-towers");
    } catch {
      // not installed
    }
  })());
const FROM_TOWERS = /^(person|building|liberty|tower|landmark:.*)$/;

const LINEUP_CSS = `
${CLOUD_CSS}
:host(:not([data-awake])) [data-clouds] { animation-play-state: paused; }

:host { display: block; overflow-x: auto; color: inherit; }
svg { display: block; }
`;

/**
 * The optional `clouds` attribute draws low clouds. They drift only on screen with motion allowed.
 * Rockets side by side on one baseline at one scale: `<uchusen-lineup items="starship:v1,starship:v3,person,building" unit="4" ruler labels>`. `pose="stand"` draws a fleet ship upright in that row, and `view` turns it; without it a fleet ship still lies in its own band. `turn` adds degrees to the view's angle, about the upright axis, so a page can turn the row by itself.
 *
 * @example
 * ```ts no-run
 * import { UchusenLineup } from "@johnmorrisdotca/uchusen-rockets/element";
 *
 * const lineup: UchusenLineup = document.createElement("uchusen-lineup") as UchusenLineup;
 * lineup.setAttribute("items", "starship:v2,starship:v3,person");
 * lineup.setAttribute("unit", "3");
 * lineup.toggleAttribute("ruler", true);
 * document.body.append(lineup);
 * ```
 */
export class UchusenLineup extends HTMLBase {
  static readonly observedAttributes = ["items", "unit", "look", "view", "show", "ruler", "labels", "clouds", "filter", "fit", "fill", "real", "pose", "turn", "wide", "contain", "lang"];

  private watch: IntersectionObserver | null = null;
  private sky: IntersectionObserver | undefined;
  private visible = false;
  private readonly wakeClouds = () => this.toggleAttribute("data-awake", this.visible && !document.hidden);

  private watchClouds(on: boolean): void {
    if (on) {
      if (this.sky || typeof IntersectionObserver === "undefined") return;
      this.sky = new IntersectionObserver((entries) => {
        this.visible = entries[entries.length - 1].isIntersecting;
        this.wakeClouds();
      });
      this.sky.observe(this);
      document.addEventListener("visibilitychange", this.wakeClouds);
    } else if (this.sky) {
      this.sky.disconnect();
      this.sky = undefined;
      document.removeEventListener("visibilitychange", this.wakeClouds);
      this.visible = false;
      this.wakeClouds();
    }
  }

  connectedCallback(): void {
    if (!this.shadowRoot) adopt(this.attachShadow({ mode: "open" }), LINEUP_CSS, lineupSheet);
    this.render();
  }

  disconnectedCallback(): void {
    this.watch?.disconnect();
    this.watch = null;
    this.watchClouds(false);
  }

  /** Fetches the drawings when this lineup is first seen, and draws it again with them. */
  private wantTowers(): void {
    const draw = () => void loadTowers().then(() => towers && this.render());
    if (typeof IntersectionObserver === "undefined") {
      draw();
      return;
    }
    if (this.watch) return;
    this.watch = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      this.watch?.disconnect();
      draw();
    }, { rootMargin: "200px" });
    this.watch.observe(this);
  }

  attributeChangedCallback(name: string, before: string | null, after: string | null): void {
    if (before !== after && this.shadowRoot) this.render();
  }

  private render(): void {
    const root = this.shadowRoot;
    if (!root) return;
    const raw = Number.parseFloat(this.getAttribute("unit") ?? "3");
    const unit = Number.isFinite(raw) && raw > 0 && raw <= 100 ? raw : 3;
    const items = (this.getAttribute("items") ?? "").split(",").map((item) => item.trim()).filter(Boolean);
    const clouds = this.hasAttribute("clouds");
    this.watchClouds(clouds && this.isConnected);
    const { svg, items: shown, real: shownReal, unit: drawnUnit } = lineupSvg({
      clouds,
      real: this.getAttribute("real") === "on",
      landmarks: towers,
      // Japanese labels on a Japanese page: the element's own `lang`, or the nearest one above it
      lang: this.closest("[lang]")?.getAttribute("lang") ?? undefined,
      items,
      unit,
      look: cleanLook(this.getAttribute("look")),
      view: cleanView(this.getAttribute("view") ?? "front"),
      show: this.getAttribute("show") ?? undefined,
      ruler: this.hasAttribute("ruler"),
      labels: this.hasAttribute("labels"),
      filter: ((value) => (value === "rockets" || value === "fleet" ? value : "all"))(this.getAttribute("filter")),
      ...(this.getAttribute("pose") === "stand" ? { pose: "stand" as const } : {}),
      ...(Number.isFinite(Number.parseFloat(this.getAttribute("turn") ?? "")) ? { turn: Number.parseFloat(this.getAttribute("turn") ?? "") } : {}),
      ...((room) => (room.length === 2 && room.every((v) => Number.isFinite(v) && v > 0) ? { fit: { width: room[0], height: room[1] } } : {}))((this.getAttribute("fit") ?? "").split(",").map(Number)),
      // fill="width,height" or "width,height,head": the drawing is as high as that frame, with the ground near its foot
      ...(([width = 0, height = 0, head = 0]) => (width > 0 && height > 0 && head >= 0 ? { fill: { width, height, head } } : {}))((this.getAttribute("fill") ?? "").split(",").map(Number)),
    });
    this.dataset.unit = String(Math.round(drawnUnit * 100) / 100);
    const template = document.createElement("template");
    template.innerHTML = svg;
    if (clouds) template.content.querySelector("style")?.remove();
    const node = template.content.firstElementChild;
    if (!node) return;
    // wide: the picture uses the width of its frame and grows taller than the frame, which scrolls. Left out, the picture keeps the pixel size it was drawn at.
    if (this.hasAttribute("wide") && node instanceof SVGElement) {
      node.setAttribute("width", "100%");
      node.removeAttribute("height");
      node.style.width = "100%";
      node.style.height = "auto";
    }
    // contain: the drawing scales to the frame, so a phone shows every ship instead of the left-hand part
    if (this.hasAttribute("contain") && node instanceof SVGElement) {
      node.setAttribute("width", "100%");
      node.setAttribute("height", "100%");
      node.setAttribute("preserveAspectRatio", "xMidYMid meet");
    }
    root.querySelector("svg")?.remove();
    root.appendChild(node);
    this.dataset.count = String(shown.length);
    this.dataset.real = String(shownReal.length);
    if (!towers && items.some((item) => FROM_TOWERS.test(item))) this.wantTowers();
  }
}

/**
 * Defines both elements, once. Importing this module does it.
 *
 * @example
 * ```ts no-run
 * import { defineUchusenRocket } from "@johnmorrisdotca/uchusen-rockets/element";
 *
 * defineUchusenRocket();
 * console.log(customElements.get("uchusen-rocket") !== undefined);
 * ```
 */
export function defineUchusenRocket(): void {
  if (typeof customElements === "undefined") return;
  if (!customElements.get("uchusen-rocket")) customElements.define("uchusen-rocket", UchusenRocket);
  if (!customElements.get("uchusen-lineup")) customElements.define("uchusen-lineup", UchusenLineup);
  defineUchusenFlight();
}

defineUchusenRocket();

export { ROCKETS, UchusenFlight };
export { setFlagLoader, type FlagSource } from "./element/flag.ts";
export type { FlightWords } from "./flightbar.ts";

declare global {
  interface HTMLElementTagNameMap {
    "uchusen-rocket": UchusenRocket;
    "uchusen-lineup": UchusenLineup;
  }
}
