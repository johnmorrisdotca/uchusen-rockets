// <uchusen-replay>: one real flight, from the pad to space and back. This file has the clock and the words. The 3D view and three.js load when the element is on screen. It requests no frames while it is paused, off screen, in a hidden tab or at its end.
import { FLIGHT_PATHS, type FlightPathId, loadFlightPath } from "../flightpath/catalogue.ts";
import { carrierAt, craftAt, craftOf, emptyState } from "../flightpath/state.ts";
import type { Ending, FlightPath } from "../flightpath/types.ts";
import type { HullCamera } from "../data/hullCameras.ts";
import { type CameraName, type Reader, UNMOVED } from "./cameras.ts";
import { type Bar, barAt, barOf, endOf, flyers, hurryAt, Pace, RUN_OUT, step, type Timeline, timelineOf, timeOnBar, watched } from "./clock.ts";
import type { FlatMap } from "./flat.ts";
import { bindHands, type Hands } from "./hands.ts";
import { hullAt, hullsAt, type OnHull } from "./hull.ts";
import { type Aside, asideAt, asideOf, craftUnder, MIDDLE } from "./marks.ts";
import { media, openView } from "./open.ts";
import { goneAt, type InsetSize, Overlay, SIZES } from "./overlay.ts";
import { ease, mix } from "./place.ts";
import { readingAt } from "./read.ts";
import { CSS } from "./styles.ts";
import type { CraftDraw, Rocket } from "./vehicles.ts";
import type { ReplayView } from "./view.ts";
import { basisText, engineText, eventName, hurryText, type Language, lengthText, lensText, nameOf, readTime, say, speedText, timeText } from "./words.ts";

const CAMERA_NAMES: readonly CameraName[] = ["chase", "ground", "tower", "board", "map"];

/**
 * An event of a flight, for a list of buttons: its time in seconds from liftoff, its name in the element's language, and its craft. Pass the `id` to `UchusenReplay.jump`.
 *
 * @example
 * ```ts no-run
 * import type { ReplayEvent, UchusenReplay } from "@johnmorrisdotca/uchusen-rockets/replay";
 *
 * const replay = document.querySelector("uchusen-replay") as UchusenReplay;
 * const names = replay.events.map((event: ReplayEvent) => `${event.t}: ${event.name}`);
 * console.log(names);
 * ```
 */
export interface ReplayEvent {
  id: string;
  t: number;
  name: string;
  /** The id of its craft, or `both` for the whole rocket. */
  craft: string;
}

/**
 * A craft of a flight that can be followed on its own: its id for the `follow` and `second` attributes, its name in the element's language, when it separates and when its path ends, in seconds from liftoff, and how.
 *
 * @example
 * ```ts no-run
 * import type { ReplayCraft, UchusenReplay } from "@johnmorrisdotca/uchusen-rockets/replay";
 *
 * const replay = document.querySelector("uchusen-replay") as UchusenReplay;
 * console.log(replay.crafts.map((craft: ReplayCraft) => `${craft.name}: ${craft.ending}`));
 * ```
 */
export interface ReplayCraft {
  id: string;
  name: string;
  parted: number;
  end: number;
  ending: Ending;
  /** The landing pad on land that it came down on, such as `lz-1`. */
  pad?: string;
}

/**
 * The `detail` of a `uchusen-replay` event. The element dispatches the event when something other than the time changes, not on every frame.
 *
 * @example
 * ```ts no-run
 * import type { ReplayState } from "@johnmorrisdotca/uchusen-rockets/replay";
 *
 * document.querySelector("uchusen-replay")?.addEventListener("uchusen-replay", (event) => {
 *   const { flight, playing, t } = (event as CustomEvent<ReplayState>).detail;
 *   console.log(flight, playing, t);
 * });
 * ```
 */
export interface ReplayState {
  flight: string;
  ready: boolean;
  playing: boolean;
  /** At the end of the followed craft's flight. */
  ended: boolean;
  t: number;
  /** The id of the followed craft's last event before `t`, or null before liftoff. */
  passed: string | null;
  follow: string;
  camera: CameraName;
  /** The id of the camera on the hull that the main picture is from, or null while its camera is not `board`. */
  hullCamera: string | null;
  /** The craft in the small picture now, or null while there is none. */
  second: string | null;
  secondCamera: CameraName;
  /** The same for the small picture. */
  secondHullCamera: string | null;
  /** Whether the small picture may open. */
  inset: boolean;
  /** How large the small picture is, and in which lower corner it stands. */
  insetSize: InsetSize;
  insetSide: "left" | "right";
  /** How the reader has turned, moved and zoomed the main picture, and whether that is any different from the camera's own view. */
  view: Reader;
  moved: boolean;
  /** The same for the small picture. */
  secondView: Reader;
  secondMoved: boolean;
  /** Whether long coasts are played fast. */
  hurry: boolean;
  speed: number;
  /** Shown on a flat map, because this browser has no WebGL. The camera then has no effect. */
  flat: boolean;
}

/** One of the two pictures of the flight view. */
type Picture = "large" | "small";
/** How the reader has moved a picture's view. On its way back to its craft: from where, to where and since when. */
interface Held {
  reader: Reader;
  back: { from: Reader; to: Reader; since: number } | null;
}
const still = (): Held => ({ reader: UNMOVED, back: null });

const Base = (typeof HTMLElement === "undefined" ? class {} : HTMLElement) as typeof HTMLElement;

/**
 * The `<uchusen-replay>` element: a real flight in 3D, with its height, speed, distance and engines, and a time bar. Without WebGL it shows the path on a flat map.
 *
 * Attributes:
 *
 * - `flight`: an id from `FLIGHT_PATHS`. The default is the newest flight.
 * - `follow`: the craft in the main picture, such as `ship` or `booster`: an id from `crafts`.
 * - `camera`: `chase`, `ground`, `tower`, `board` or `map`. `board` is the first of the cameras on the craft's hull, and `board:grid-fin` is the one with that id: the ids are in `hullCameras`.
 * - `second`: the craft in the small picture, which opens when the craft separate. The default is another craft than `follow`.
 * - `second-camera`: the camera of the small picture, one of the same five. The default is `chase`.
 * - `inset`: `off` hides the small picture.
 * - `inset-size`: `small` (the default), `medium` or `large`.
 * - `inset-side`: `right` (the default) or `left`: the lower corner where the small picture stands.
 * - `at`: seconds from liftoff, such as `390`, `T+390` or `T-5`.
 * - `speed`: how many times faster than real time. The default is 1.
 * - `coast`: `fast` (the default) or `flown`, which plays long coasts in real time.
 * - `playing`: starts to play as soon as the flight has loaded, unless the reader prefers reduced motion.
 * - `lang`: `en` or `ja`.
 * - `assets`: the folder with this package's assets.
 * - `earth-texture`: a folder with `day-2048.webp`, `night-2048.webp` and `clouds-2048.webp`. Without it the Earth has flat land and sea colours.
 *
 * @example
 * ```ts no-run
 * import type { UchusenReplay } from "@johnmorrisdotca/uchusen-rockets/replay";
 *
 * const replay = document.createElement("uchusen-replay") as UchusenReplay;
 * replay.setAttribute("flight", "starship-flight-16");
 * replay.setAttribute("follow", "booster");
 * replay.setAttribute("at", "T+300");
 * document.body.append(replay);
 * replay.play();
 * ```
 */
export class UchusenReplay extends Base {
  static readonly observedAttributes = ["flight", "follow", "second", "camera", "second-camera", "inset", "inset-size", "inset-side", "at", "speed", "coast", "playing", "lang"];

  /** How many frames the element has drawn. */
  frames = 0;
  private path: FlightPath | null = null;
  private rocket: Rocket | null = null;
  private line: Timeline | null = null;
  private scale: Bar | null = null;
  private view: ReplayView | FlatMap | null = null;
  private making = false;
  private t = 0;
  private running = false;
  private frame = 0;
  private last = 0;
  private pace = new Pace();
  /** How often the browser has taken the WebGL context away. */
  private losses = 0;
  private kept = false;
  /** Height of the lowest engines over the ground at the last picture. */
  private low = 0;
  private seen = false;
  private watch: IntersectionObserver | null = null;
  private measure: ResizeObserver | null = null;
  private turn = 0;
  private views: Record<Picture, Held> = { large: still(), small: still() };
  /** Where the followed craft stands in the large picture: it makes room for the small one, over a moment. */
  private aside: { from: Aside; to: Aside; at: Aside; since: number } = { from: MIDDLE, to: MIDDLE, at: MIDDLE, since: Number.NEGATIVE_INFINITY };
  /** The craft that the small picture's view was set up for. */
  private setFor: string | null = null;
  private overlay!: Overlay;
  /** The craft in the two pictures at the last change. */
  private main = "";
  private beside: string | null = null;
  /** What each craft is drawn with. */
  private draws: Record<string, CraftDraw> = {};
  /** The cameras on the hull at the last change. */
  private lenses = "";
  /** Several attributes are being changed at once. */
  private busy = false;
  private state = emptyState();
  private told = "";
  private nodes!: { stage: HTMLElement; line: HTMLElement; done: HTMLElement; ticks: HTMLElement; range: HTMLInputElement; clock: HTMLElement; kind: HTMLElement; why: HTMLElement; lens: HTMLElement; lensOf: Record<"name" | "basis" | "fact", HTMLElement>; said: HTMLElement; swatch: HTMLElement; numbers: Record<"height" | "speed" | "away" | "engines", readonly [HTMLElement, HTMLElement]>; time: HTMLElement };

  connectedCallback(): void {
    if (!this.shadowRoot) this.build();
    this.watch = new IntersectionObserver(([entry]) => {
      this.seen = Boolean(entry?.isIntersecting);
      if (this.seen) void this.open();
      this.wake();
    });
    this.watch.observe(this);
    this.measure = new ResizeObserver(() => this.redraw());
    this.measure.observe(this.nodes.stage);
    document.addEventListener("visibilitychange", this.wake);
    if (this.hasAttribute("playing") && !media("(prefers-reduced-motion: reduce)")) this.running = true;
    void this.fetch();
  }

  disconnectedCallback(): void {
    this.turn++;
    this.watch?.disconnect();
    this.measure?.disconnect();
    document.removeEventListener("visibilitychange", this.wake);
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.view?.dispose();
    this.view = null;
    this.making = false;
  }

  attributeChangedCallback(name: string, before: string | null, after: string | null): void {
    if (!this.shadowRoot) return;
    // the tower asked for once more, or while the craft is already high: then it is kept
    if (name === "camera") this.kept = after === "tower" && this.low > 300;
    if (before === after) {
      if (name === "camera") this.redraw();
      return;
    }
    if (name === "flight") {
      this.name();
      void this.fetch();
    } else if (name === "at") {
      const t = readTime(after);
      if (t !== null) this.seek(t);
    } else if (name === "playing") {
      if (after === null) this.pause();
      else if (!media("(prefers-reduced-motion: reduce)")) this.play();
    } else {
      if (name === "follow" || name === "camera") this.views.large = still();
      if (name === "second" || name === "second-camera") this.views.small = still();
      // the craft that leaves the main picture goes into the small one, if that is where the new one was
      if (name === "follow" && this.main && this.follow === this.beside && !this.busy) this.together(() => this.setAttribute("second", this.main));
      if (this.busy) return;
      if (name === "follow" || name === "inset") this.lay(this.t);
      if (name === "lang") this.name();
      this.redraw();
      this.tell();
    }
  }

  /** Changes several attributes as one. */
  private together(change: () => void): void {
    this.busy = true;
    change();
    this.busy = false;
  }

  get language(): Language {
    return (this.getAttribute("lang") ?? this.closest("[lang]")?.getAttribute("lang") ?? "en").toLowerCase().startsWith("ja") ? "ja" : "en";
  }

  get flight(): FlightPathId {
    const asked = this.getAttribute("flight");
    return FLIGHT_PATHS.find((one) => one.id === asked)?.id ?? FLIGHT_PATHS[0].id;
  }

  /** The ids of the craft that fly on their own at some time. */
  private get ids(): string[] {
    const { ends } = FLIGHT_PATHS.find((one) => one.id === this.flight)!;
    return this.path ? flyers(this.path) : ["ship", "booster"].filter((one) => one in ends);
  }

  /** The craft in the main picture. The default is the first of the flight: the ship where it has one. */
  get follow(): string {
    const { ids } = this;
    return ids.find((one) => one === this.getAttribute("follow")) ?? ids[0] ?? "ship";
  }

  /** The craft in the small picture now, or null while there is none: before the craft separate, some seconds after the last of the others has come down, and where it is hidden. */
  get second(): string | null {
    return this.inset && !this.flat ? (this.live()[0] ?? null) : null;
  }

  /** The craft that the small picture can show now, the one that was asked for first. */
  private live(): string[] {
    const { path, follow } = this;
    if (!path) return [];
    const asked = this.getAttribute("second");
    return this.ids.filter((id) => id !== follow && this.t >= craftOf(path, id)!.parted! && this.t <= endOf(path, id) + RUN_OUT).sort((a, b) => Number(b === asked) - Number(a === asked));
  }

  get camera(): CameraName {
    return this.lens("large")[0];
  }

  get secondCamera(): CameraName {
    return this.lens("small")[0];
  }

  /** A picture's camera, and which of those on the hull was asked for. */
  private lens(picture: Picture): readonly [CameraName, string | null] {
    const [asked, id] = (this.getAttribute(picture === "large" ? "camera" : "second-camera") ?? "").split(":");
    return [CAMERA_NAMES.find((one) => one === asked) ?? "chase", id ?? null];
  }

  /** The camera on the hull that a picture is from now. */
  private onHull(picture: Picture): OnHull | undefined {
    const [craft, [camera, id]] = [picture === "large" ? this.follow : this.second, this.lens(picture)];
    const draw = craft && camera === "board" && !this.flat ? this.draws[craft] : undefined;
    return draw && hullAt(this.path!, draw, this.t, id);
  }

  private hulls(craft: string): readonly HullCamera[] {
    const draw = this.draws[craft];
    return this.path && draw && !this.flat ? hullsAt(this.path, draw, this.t).map(({ camera }) => camera) : [];
  }

  /** The cameras on the hull of the craft in the main picture, the most telling first. Set `camera` to `board:` and the id of one to look from it. Empty until the flight has loaded, and on the flat map. */
  get hullCameras(): readonly HullCamera[] {
    return this.hulls(this.follow);
  }

  /** Whether the small picture may open. */
  get inset(): boolean {
    return this.getAttribute("inset") !== "off";
  }

  get insetSize(): InsetSize {
    return SIZES.find((one) => one === this.getAttribute("inset-size")) ?? "small";
  }

  get insetSide(): "left" | "right" {
    return this.getAttribute("inset-side") === "left" ? "left" : "right";
  }

  /** Whether the reader has turned, moved or zoomed the main picture's view. */
  get moved(): boolean {
    return this.isMoved("large");
  }

  /** How a picture's view stands, or will once it is back at its craft. */
  private viewOf(picture: Picture): Reader {
    return this.views[picture].back?.to ?? this.views[picture].reader;
  }

  private isMoved(picture: Picture): boolean {
    const { yaw, tilt, zoom, pan, nod, roll } = this.viewOf(picture);
    return Math.abs(yaw) + Math.abs(tilt) + Math.abs(pan) + Math.abs(nod) + Math.abs(roll) + 50 * Math.abs(zoom - 1) > 0.5;
  }

  /** The craft that can be followed on their own, with names in the element's language. Empty until the flight has loaded, and for a rocket whose stages never separated. */
  get crafts(): ReplayCraft[] {
    const { path, language } = this;
    return path ? flyers(path).map((id) => craftOf(path, id)!).map((one) => ({ id: one.id, name: nameOf(one, language), parted: one.parted!, end: endOf(path, one.id), ending: one.ending, ...(one.pad ? { pad: one.pad } : {}) })) : [];
  }

  get speed(): number {
    const asked = Number(this.getAttribute("speed") ?? 1);
    return Number.isFinite(asked) && asked > 0 ? Math.min(asked, 1000) : 1;
  }

  get hurry(): boolean {
    return this.getAttribute("coast") !== "flown";
  }

  get playing(): boolean {
    return this.running;
  }

  /** The current time, in seconds from liftoff. */
  get time(): number {
    return this.t;
  }

  /** The first time that can be shown, in seconds from liftoff: a few seconds before it. */
  get start(): number {
    return this.line?.from ?? 0;
  }

  /** When the path of the followed craft ends, in seconds from liftoff. */
  get end(): number {
    return this.path ? endOf(this.path, this.follow) : 0;
  }

  /** The time of liftoff in UTC, or null until the flight has loaded. */
  get liftoff(): string | null {
    return this.path?.liftoff ?? null;
  }

  /** The id of the last event before the current time, or null before liftoff. */
  get passed(): string | null {
    return this.path ? (craftAt(this.path, this.follow, this.t, this.state).event?.id ?? null) : null;
  }

  /** The events of the flight, with names in the element's language. */
  get events(): ReplayEvent[] {
    return (this.path?.events ?? []).map((event) => ({ id: event.id, t: event.t, name: eventName(event, this.language), craft: event.vehicle === "stack" ? "both" : event.vehicle }));
  }

  /** Starts to play. At the end it starts again from the beginning. */
  play(): void {
    if (!this.line) {
      this.running = true;
      return;
    }
    if (this.t >= this.line.to) this.t = this.line.from;
    this.running = true;
    this.pace = new Pace();
    this.wake();
    this.tell();
  }

  /** Stops at the current time. */
  pause(): void {
    this.running = false;
    this.tell();
  }

  /** Goes to a time, in seconds from liftoff. Ignores what is not a number. */
  seek(t: number): void {
    if (!Number.isFinite(t)) return;
    this.t = this.line ? Math.min(this.line.to, Math.max(this.line.from, t)) : t;
    this.redraw();
    this.tell();
  }

  /** Goes to two seconds before an event, and follows that event's craft. Ignores an unknown id. */
  jump(id: string): void {
    const event = this.path?.events.find((one) => one.id === id);
    if (!event) return;
    if (event.vehicle !== "stack" && event.vehicle !== this.follow) this.setAttribute("follow", event.vehicle);
    this.seek(event.t - 2);
  }

  /** Moves the camera of a picture, the main one unless `small` is asked for: round the craft with `yaw` and `tilt`, or turning where it is with `pan` and `nod`, in degrees, `roll`, and `zoom`. The values are added to the camera's own position. The other picture stays as it is. */
  look(reader: Partial<Reader>, picture: "large" | "small" = "large"): void {
    this.views[picture] = { reader: { ...this.viewOf(picture), ...reader }, back: null };
    this.redraw();
    this.tell();
  }

  /** Turns a picture's view, the main one's unless `small` is asked for, back to its craft: smoothly, or at once if the reader prefers reduced motion. What is given here stays as it is given. */
  centre(kept: Partial<Reader> = {}, picture: "large" | "small" = "large"): void {
    const [{ reader }, to, near] = [this.views[picture], { ...UNMOVED, ...kept }, (angle: number, other: number): number => angle - 360 * Math.round((angle - other) / 360)];
    const from = { ...reader, yaw: near(reader.yaw, to.yaw), pan: near(reader.pan, to.pan), roll: near(reader.roll, to.roll) };
    this.views[picture] = media("(prefers-reduced-motion: reduce)") ? { reader: to, back: null } : { reader, back: { from, to, since: Number.NaN } };
    this.redraw();
    this.tell();
  }

  /** Swaps the two pictures at the same moment of the flight: each craft takes its camera and its view with it. */
  swap(): void {
    const { second, follow } = this;
    const [camera, secondCamera] = ["camera", "second-camera"].map((name) => this.getAttribute(name) ?? "chase") as [string, string];
    const { large, small } = this.views;
    if (!second) return;
    this.together(() => {
      for (const [name, value] of [["second", follow], ["second-camera", camera], ["follow", second], ["camera", secondCamera]] as const) this.setAttribute(name, value);
    });
    [this.views, this.setFor] = [{ large: small, small: large }, follow];
    this.lay(this.t);
    this.redraw();
    this.tell();
  }

  /** A picture's view this far on its way back to its craft. */
  private settle(held: Held, now: number): void {
    const { back } = held;
    if (!back) return;
    if (Number.isNaN(back.since)) back.since = now;
    const [s, { from, to }] = [ease(0, 450, now - back.since), back];
    const turn = (key: Exclude<keyof Reader, "zoom">): number => mix(from[key], to[key], s);
    held.reader = { yaw: turn("yaw"), tilt: turn("tilt"), zoom: from.zoom ** (1 - s) * to.zoom ** s, pan: turn("pan"), nod: turn("nod"), roll: turn("roll") };
    if (s >= 1) held.back = null;
  }

  /** How many dots of the main picture one radian of turning takes, unzoomed: with it a drag that turns the camera keeps up with the pointer. */
  get grab(): number {
    return this.view && "focal" in this.view ? this.view.focal[0] / this.views.large.reader.zoom : 0;
  }

  /** Draw calls and triangles of the last frame, and the geometries and textures in memory. */
  get cost(): { calls: number; triangles: number; geometries: number; textures: number } {
    return this.view?.drawn ?? { calls: 0, triangles: 0, geometries: 0, textures: 0 };
  }

  private build(): void {
    const root = this.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = CSS;
    const make = (tag: string, className = "", into: Node = root): HTMLElement => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      into.appendChild(node);
      return node;
    };
    root.append(style);
    const stage = make("div", "stage");
    stage.setAttribute("role", "group");
    const read = make("dl", "over read", stage);
    const time = make("dt", "", read);
    time.hidden = true;
    const clock = make("dd", "clock", read);
    clock.style.textAlign = "left";
    const row = () => [make("dt", "", read), make("dd", "", read)] as const;
    const numbers = { height: row(), speed: row(), away: row(), engines: row() };
    const how = make("div", "over how", stage);
    const kindLine = make("p", "kind", how);
    const swatch = make("i", "swatch", kindLine);
    const kind = make("span", "", kindLine);
    const why = make("p", "why", how);
    const lens = make("p", "lens", how);
    const lensOf = { name: make("b", "", lens), basis: make("span", "", lens), fact: make("span", "why", lens) };
    this.overlay = new Overlay(stage, {
      follow: (craft) => this.setAttribute("follow", craft),
      second: (craft) => this.setAttribute("second", craft),
      swap: () => this.swap(),
      fold: () => (this.inset ? this.setAttribute("inset", "off") : this.removeAttribute("inset")),
      centre: () => this.centre(),
      goOn: (craft) => {
        this.setAttribute("follow", craft);
        this.play();
      },
      hands: this.hands("small"),
      hulls: (craft) => this.hulls(craft),
      camera: (camera) => this.setAttribute("second-camera", camera),
      size: (size) => this.setAttribute("inset-size", size),
      side: (side) => this.setAttribute("inset-side", side),
    });
    this.pressed(stage);
    bindHands(stage, { ...this.hands("large"), barred: () => this.hasAttribute("data-kazoku-bar") });
    // a view bar says so when it takes the picture and when it leaves it
    this.addEventListener("kazoku-viewbar", () => this.bar());
    const said = make("p", "over said", stage);
    said.style.margin = "0";
    said.setAttribute("role", "status");
    const foot = make("div", "foot");
    const line = make("div", "line", foot);
    const done = make("b", "done", line);
    const ticks = make("div", "ticks", foot);
    ticks.setAttribute("aria-hidden", "true");
    const range = make("input", "", foot) as HTMLInputElement;
    range.type = "range";
    range.min = "0";
    range.max = "1000";
    range.step = "0.01";
    range.addEventListener("input", () => {
      if (this.scale) this.seek(timeOnBar(this.scale, Number(range.value) / 1000));
    });
    range.addEventListener("keydown", (event) => this.key(event));
    this.nodes = { stage, line, done, ticks, range, clock, kind, why, lens, lensOf, said, swatch, numbers, time };
    this.name();
    this.bar();
  }

  private hands(picture: Picture): Hands {
    return { reader: () => this.viewOf(picture), focal: () => (this.view && "focal" in this.view ? this.view.focal[picture === "large" ? 0 : 1] : 1), look: (reader) => this.look(reader, picture), centre: () => this.centre({}, picture) };
  }

  /** The large picture has the keys and the fingers itself while no view bar is bound to the element. */
  private bar(): void {
    const { stage } = this.nodes;
    const barred = this.hasAttribute("data-kazoku-bar");
    if (barred) stage.removeAttribute("tabindex");
    else stage.setAttribute("tabindex", "0");
    stage.style.touchAction = barred ? "" : "none";
  }

  /** A short press on a craft in the picture follows it. */
  private pressed(stage: HTMLElement): void {
    let down: { x: number; y: number; at: number } | null = null;
    stage.addEventListener("pointerdown", (event) => {
      down = event.isPrimary && !event.button && !(event.target as Element).closest?.("button") ? { x: event.clientX, y: event.clientY, at: event.timeStamp } : null;
    });
    // on the element: whoever drags the view may have taken the pointer
    this.addEventListener("pointerup", (event) => {
      if (!down || !this.view || Math.hypot(event.clientX - down.x, event.clientY - down.y) > 6 || event.timeStamp - down.at > 600) return;
      const { left, top, width, height } = stage.getBoundingClientRect();
      const craft = craftUnder(this.view.marks.filter((one) => this.t >= (craftOf(this.path!, one.craft)?.parted ?? Number.POSITIVE_INFINITY)), event.clientX - left, event.clientY - top, { width, height }, 22);
      if (craft && craft !== this.follow) this.setAttribute("follow", craft);
    });
  }

  /** The keys of the time bar: the arrows by five seconds, page up and down by an event, space to play and pause. */
  private key(event: KeyboardEvent): void {
    if (!this.line || event.altKey || event.ctrlKey || event.metaKey) return;
    const own = [this.line.from, ...this.path!.events.filter((one) => one.vehicle === "stack" || one.vehicle === this.follow).map((one) => one.t), this.line.to];
    const by: Record<string, () => void> = {
      ArrowRight: () => this.seek(step(this.line!, this.t, 5, this.hurry)),
      ArrowUp: () => this.seek(step(this.line!, this.t, 5, this.hurry)),
      ArrowLeft: () => this.seek(this.back(5)),
      ArrowDown: () => this.seek(this.back(5)),
      PageUp: () => this.seek(own.find((t) => t > this.t + 0.5) ?? this.line!.to),
      PageDown: () => this.seek([...own].reverse().find((t) => t < this.t - 0.5) ?? this.line!.from),
      Home: () => this.seek(this.line!.from),
      End: () => this.seek(this.line!.to),
      " ": () => (this.running ? this.pause() : this.play()),
    };
    if (!by[event.key]) return;
    event.preventDefault();
    by[event.key]!();
  }

  private back(seconds: number): number {
    return this.t - seconds * (this.hurry && this.line ? hurryAt(this.line, this.t) : 1);
  }

  /** The words that stay, in the element's language. */
  private name(): void {
    const { language, nodes } = this;
    nodes.time.textContent = say(language, "time");
    nodes.stage.setAttribute("aria-label", say(language, "large"));
    for (const key of ["height", "speed", "away", "engines"] as const) nodes.numbers[key][0].textContent = say(language, key);
    nodes.range.setAttribute("aria-label", say(language, "bar"));
    if (this.path) this.overlay.name(this.path, language);
  }

  private async fetch(): Promise<void> {
    const turn = ++this.turn;
    this.path = null;
    this.nodes.said.textContent = say(this.language, "loading");
    const entry = FLIGHT_PATHS.find((one) => one.id === this.flight)!;
    try {
      const { drawOf, loadRocket } = await import("./vehicles.ts");
      const [path, rocket] = await Promise.all([loadFlightPath(entry.id), loadRocket(entry.rocket, entry.variant)]);
      if (turn !== this.turn) return;
      this.path = watched(path);
      this.rocket = rocket;
      this.draws = Object.fromEntries(path.crafts.map(({ id }) => [id, drawOf(rocket, id)]));
      this.nodes.said.textContent = "";
      this.t = readTime(this.getAttribute("at")) ?? this.t;
      this.lay();
      this.name();
      if (this.view) this.view.show(this.path, rocket);
      else void this.open();
      this.redraw();
      this.wake();
      this.tell();
    } catch {
      if (turn === this.turn) this.nodes.said.textContent = say(this.language, "failed");
    }
  }

  /** Lays the time bar out for the followed craft. It reaches to `now` where there is still something of the craft to see then, so that following another craft never moves the time. */
  private lay(now = 0): void {
    const { path, nodes } = this;
    if (!path) return;
    const { follow } = this;
    this.main = follow;
    this.line = timelineOf(path, follow, this.inset ? this.ids.filter((id) => id !== follow) : [], now <= goneAt(path, follow) ? now : 0);
    const own = path.events.filter((event) => event.vehicle === "stack" || event.vehicle === follow);
    const others = path.events.filter((event) => !own.includes(event) && event.t < this.line!.to);
    this.scale = barOf(this.line, own.map((event) => event.t));
    this.t = Math.min(this.line.to, Math.max(this.line.from, this.t));
    nodes.line.replaceChildren(nodes.done);
    const track = path.tracks[follow] ?? path.tracks.stack;
    const changes = [...path.tracks.stack.basis.filter(([from]) => from < path.parted), ...(track === path.tracks.stack ? [] : track.basis.map(([from, basis]) => [Math.max(from, path.parted), basis] as const))];
    changes.forEach(([from, basis], i) => {
      const [a, b] = [barAt(this.scale!, i ? from : this.line!.from), barAt(this.scale!, changes[i + 1]?.[0] ?? this.line!.to)];
      if (b <= a) return;
      const piece = document.createElement("b");
      piece.className = basis;
      piece.style.left = `${a * 100}%`;
      piece.style.width = `${(b - a) * 100}%`;
      nodes.line.insertBefore(piece, nodes.done);
    });
    let free = -1;
    const tickOf = (event: (typeof own)[number]) => {
      const tick = document.createElement("i");
      tick.style.left = `${barAt(this.scale!, event.t) * 100}%`;
      tick.title = eventName(event, this.language);
      return tick;
    };
    nodes.ticks.replaceChildren(
      ...others.map((event) => Object.assign(tickOf(event), { className: "other" })),
      ...own.flatMap((event) => {
        const x = barAt(this.scale!, event.t);
        const tick = tickOf(event);
        if (x < free || x > 0.97) return [tick];
        const label = document.createElement("span");
        label.style.left = `${x * 100}%`;
        label.textContent = timeText(event.t);
        free = x + 0.085;
        return [tick, label];
      }),
    );
  }

  /** Makes the picture, once the element is on screen and the flight has come. */
  private async open(): Promise<void> {
    if (this.view || this.making || !this.path || !this.rocket || !this.seen) return;
    this.making = true;
    const view = (await this.picture()) ?? new (await import("./flat.ts")).FlatMap();
    this.making = false;
    // the element may have left the page, or been given another flight, while the code came
    if (!this.isConnected || this.view || !this.path || !this.rocket) return view.dispose();
    this.view = view;
    this.nodes.stage.prepend(view.canvas);
    view.canvas.setAttribute("aria-hidden", "true");
    view.show(this.path, this.rocket);
    this.redraw();
    this.tell();
  }

  /** The 3D view, or null where the browser has no WebGL or keeps taking it away. */
  private async picture(): Promise<ReplayView | null> {
    if (this.losses > 2) return null;
    return openView(this, () => this.redraw(), (view) => {
      if (this.view !== view) return;
      this.losses++;
      this.view = null;
      view.dispose();
      void this.open();
    });
  }

  /** Whether the flight is shown on the flat map, because the browser cannot draw it in 3D. */
  get flat(): boolean {
    return this.view !== null && !(this.view.canvas instanceof HTMLCanvasElement);
  }

  private get awake(): boolean {
    return this.seen && document.visibilityState === "visible" && this.isConnected;
  }

  /** Starts the frames when the flight comes into sight. One that stands still gets one picture, for whatever changed meanwhile. */
  private wake = (): void => {
    if (this.frame || !this.awake || !this.line) return;
    this.last = 0;
    this.frame = requestAnimationFrame(this.tick);
  };

  /** One picture for something that has changed while the flight stands still. */
  private redraw(): void {
    if (this.frame || !this.awake) return;
    this.last = 0;
    this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (now: number): void => {
    this.frame = 0;
    if (!this.awake || !this.line || !this.path) return;
    // a fast screen asks twice as often as anyone can see: 60 pictures a second are enough
    if (this.running && this.last && now - this.last < this.pace.least) {
      this.frame = requestAnimationFrame(this.tick);
      return;
    }
    const passed = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0;
    const before = this.t;
    if (this.running && passed) {
      this.t = step(this.line, this.t, passed * this.speed, this.hurry);
      if (this.pace.add(now - this.last)) this.view?.ease();
      if (this.t >= this.line.to) {
        this.running = false;
        this.tell();
      }
    }
    this.last = now;
    const rate = this.running ? this.speed * (this.hurry ? hurryAt(this.line, before) : 1) : this.hurry ? hurryAt(this.line, this.t) : 1;
    const [event, second] = [this.state.event?.id, this.beside];
    for (const held of Object.values(this.views)) this.settle(held, now);
    this.paint(now, rate);
    const lenses = `${this.hullCameras.length} ${this.onHull("large")?.camera.id} ${this.onHull("small")?.camera.id}`;
    if (this.state.event?.id !== event || this.beside !== second || this.lenses !== lenses) this.tell();
    this.lenses = lenses;
    if (this.running || this.views.large.back || this.views.small.back || this.aside.at !== this.aside.to) this.frame = requestAnimationFrame(this.tick);
  };

  private paint(now: number, rate: number): void {
    const path = this.path!;
    const { nodes, follow, view } = this;
    craftAt(path, follow, this.t, this.state);
    this.write(rate);
    if (!view) return;
    const { clientWidth, clientHeight } = nodes.stage;
    if (!clientWidth || !clientHeight) return;
    view.resize(clientWidth, clientHeight);
    const second = this.second;
    this.beside = second;
    // another craft than the one that the view was set up for is seen as its camera has it
    if (second && this.setFor && second !== this.setFor) this.views.small = still();
    this.setFor = second ?? this.setFor;
    const moment = { t: this.t, width: clientWidth, height: clientHeight, follow, second, live: this.flat ? [] : this.live(), open: this.inset, moved: this.moved, secondMoved: this.isMoved("small"), secondCamera: this.secondCamera, aboard: Boolean(this.onHull("large")), secondHull: this.onHull("small")?.camera ?? null, size: this.insetSize, side: this.insetSide };
    this.overlay.lay(moment);
    const { box } = this.overlay;
    view.draw(this.line!, this.t, rate, { follow, camera: this.camera, hull: this.lens("large")[1], reader: this.views.large.reader, kept: this.kept, aside: this.room(this.flat ? MIDDLE : asideOf(second ? box : null, this.overlay.top, moment), now) }, now, second && box ? { looking: { follow: second, camera: this.secondCamera, hull: this.lens("small")[1], reader: this.views.small.reader }, box } : undefined);
    this.frames++;
    this.overlay.place({ ...moment, marks: view.marks }, now);
  }

  /** Moves the craft of the large picture to its place there: smoothly, or at once if the reader prefers reduced motion. */
  private room(to: Aside, now: number): Aside {
    const { aside } = this;
    if (to.x !== aside.to.x || to.y !== aside.to.y || to.wide !== aside.to.wide) Object.assign(aside, { from: aside.at, to, since: media("(prefers-reduced-motion: reduce)") ? Number.NEGATIVE_INFINITY : now });
    const s = ease(0, 450, now - aside.since);
    aside.at = s < 1 ? asideAt(aside.from, aside.to, s) : aside.to;
    return aside.at;
  }

  /** The numbers and words of this moment. */
  private write(rate: number): void {
    const { nodes, language, follow, state, line } = this;
    const path = this.path!;
    const set = (node: HTMLElement, text: string) => {
      if (node.textContent !== text) node.textContent = text;
    };
    set(nodes.clock, timeText(this.t));
    const read = readingAt(path, follow, this.t, state);
    this.low = read.low;
    if (this.low < 250) this.kept = false;
    set(nodes.numbers.height[1], lengthText(read.height, language));
    set(nodes.numbers.speed[1], speedText(read.speed, language));
    set(nodes.numbers.away[1], lengthText(read.away, language));
    set(nodes.numbers.engines[1], engineText(read.engines, read.of.reduce((all, id) => all + this.draws[id]!.bells.length, 0), language));
    const [name, why] = basisText(read.basis, language);
    set(nodes.kind, name);
    set(nodes.why, why);
    if (nodes.swatch.className !== `swatch ${read.basis}`) nodes.swatch.className = `swatch ${read.basis}`;
    const lens = this.onHull("large")?.camera;
    nodes.lens.hidden = !lens;
    if (lens) {
      set(nodes.lensOf.name, lens.name[language]);
      set(nodes.lensOf.basis, lensText(lens.basis, language));
      set(nodes.lensOf.fact, lens.fact?.[language] ?? say(language, "lensOurs"));
    }
    const lost = read.lost ? say(language, carrierAt(path, follow, this.t) !== follow ? "lostStack" : follow === "ship" ? "lostShip" : follow === "booster" ? "lostBooster" : "lostCraft").replace("{craft}", nameOf(craftOf(path, follow)!, language)) : null;
    set(nodes.said, lost ?? (rate / this.speed > 1.5 && this.hurry ? hurryText(rate / this.speed, language) : this.flat ? say(language, "flat") : ""));
    const x = barAt(this.scale!, this.t);
    nodes.done.style.width = `${x * 100}%`;
    if (this.shadowRoot!.activeElement !== nodes.range || Math.abs(Number(nodes.range.value) - x * 1000) > 0.02) nodes.range.value = String(x * 1000);
    const spoken = `${timeText(this.t)}, ${state.event && state.event.t <= this.t ? eventName(state.event, language) : timeText(line!.from)}`;
    if (!this.running && nodes.range.getAttribute("aria-valuetext") !== spoken) nodes.range.setAttribute("aria-valuetext", spoken);
  }

  /** Tells the page when something other than the time has changed. */
  private tell(): void {
    const detail: ReplayState = { flight: this.flight, ready: this.path !== null, playing: this.running, ended: this.line !== null && this.t >= this.line.to, t: this.t, passed: this.passed, follow: this.follow, camera: this.camera, hullCamera: this.onHull("large")?.camera.id ?? null, second: this.second, secondCamera: this.secondCamera, secondHullCamera: this.onHull("small")?.camera.id ?? null, inset: this.inset, insetSize: this.insetSize, insetSide: this.insetSide, view: this.viewOf("large"), moved: this.moved, secondView: this.viewOf("small"), secondMoved: this.isMoved("small"), hurry: this.hurry, speed: this.speed, flat: this.flat };
    const { t, ...rest } = detail;
    const key = JSON.stringify(rest) + (this.running ? "" : t.toFixed(1));
    if (key === this.told) return;
    this.told = key;
    this.dispatchEvent(new CustomEvent("uchusen-replay", { detail, bubbles: true, composed: true }));
  }
}

export { setReplayAssets } from "./open.ts";

if (typeof customElements !== "undefined" && !customElements.get("uchusen-replay")) customElements.define("uchusen-replay", UchusenReplay);
