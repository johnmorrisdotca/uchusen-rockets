// <uchusen-launch>: a rocket flown by hand from its pad to orbit, with a score. This file has the controls, the clock and the words. The scene is the flight view's, and loads with three.js when the element is on screen. It asks for no frames while it stands still, is off screen or is in a hidden tab.
import { loadFlightPath } from "../flightpath/catalogue.ts";
import { RAD } from "../flightpath/earth.ts";
import { craftAt, emptyState } from "../flightpath/state.ts";
import { bestOf, keepBest } from "../land/best.ts";
import { shutter } from "../land/shut.ts";
import { type Reader, UNMOVED } from "../replay/cameras.ts";
import { Pace, type Timeline, timelineOf } from "../replay/clock.ts";
import { bindHands } from "../replay/hands.ts";
import { openView } from "../replay/open.ts";
import { ease, frameAt } from "../replay/place.ts";
import type { Rocket } from "../replay/vehicles.ts";
import type { ByHand, ReplayView } from "../replay/view.ts";
import { type Breakup, breakupOf, comingDown, fallingAt, lostAt } from "./breakup.ts";
import { type Coast, coastAt, coastOf } from "./coast.ts";
import { advance, begin, countOf, type Fly, groundSpeed, type Help, heightOf, type Input, type Launch, launchOf, leftNow, orbitOf, STEP, type Stops, secondsOf, stageOf, type Wish } from "./fly.ts";
import { wishAt } from "./guide.ts";
import { type Advice, adviceAt, busyAt, MEASURES, type Measure, POINTS, reasonOf, type Score, scoreOf } from "./judge.ts";
import { Live, launchFrom } from "./live.ts";
import { drawOrbit } from "./orbit.ts";
import { type LaunchPlan, planOf } from "./plan.ts";
import { LAUNCH_ROCKETS } from "./rockets.ts";
import { CSS } from "./styles.ts";
import { adviceOf, clockText, kiloText, type Language, metresText, paceText, partText, pointText, reasonText, say, valueText, type WordKey } from "./words.ts";

/**
 * What the computer helps with in a launch flown by hand: it leans the nose over, it takes power off where that is too much, both or neither.
 *
 * @example
 * ```ts no-run
 * import type { LaunchAssist } from "@johnmorrisdotca/uchusen-rockets/launch";
 *
 * const assist: LaunchAssist = "tilt";
 * document.querySelector("uchusen-launch")?.setAttribute("assist", assist);
 * ```
 */
export type LaunchAssist = "both" | "tilt" | "power" | "none";

const HELP: Readonly<Record<LaunchAssist, Help>> = { both: { tilt: true, power: true }, tilt: { tilt: true, power: false }, power: { tilt: false, power: true }, none: { tilt: false, power: false } };
const HELP_WORDS: Readonly<Record<LaunchAssist, WordKey>> = { both: "both", tilt: "lean", power: "helped", none: "none" };

/** How many times faster than real the clock may run. */
export const SPEEDS = [1, 2, 4, 8] as const;
/** The cameras: beside the rocket, from the ground, and on its hull. */
export const CAMERAS = ["chase", "ground", "board"] as const;
/**
 * From where a launch flown by hand is seen: beside the rocket, from the ground, or from a camera on its hull.
 *
 * @example
 * ```ts no-run
 * import type { LaunchCamera } from "@johnmorrisdotca/uchusen-rockets/launch";
 *
 * const camera: LaunchCamera = "ground";
 * document.querySelector("uchusen-launch")?.setAttribute("camera", camera);
 * ```
 */
export type LaunchCamera = (typeof CAMERAS)[number];

/**
 * The `detail` of a `uchusen-launch` event, which the element dispatches when a launch is ready, starts, pauses or is over, or is refused: a rocket from parts that cannot be flown here.
 *
 * @example
 * ```ts no-run
 * import type { LaunchState } from "@johnmorrisdotca/uchusen-rockets/launch";
 *
 * document.querySelector("uchusen-launch")?.addEventListener("uchusen-launch", (event) => {
 *   const { phase, end, score } = (event as CustomEvent<LaunchState>).detail;
 *   console.log(phase, end, score);
 * });
 * ```
 */
export interface LaunchState {
  /** Its id, or for a rocket from parts its description as text. */
  rocket: string;
  assist: LaunchAssist;
  phase: "loading" | "refused" | "ready" | "flying" | "paused" | "over";
  /** How it ended: `orbit`, or `fell`, `dry`, `broke` or `back` where it was lost. Null until then. */
  end: Fly["end"];
  /** Out of 100, once it is over. */
  score: number | null;
  /** The best score with this help, in this browser. */
  best: number | null;
  /** What was measured, once it is over: the lowest point of its path and how much higher the highest is, metres, the kilograms of propellant left, and the greatest air load as a part of what breaks it. */
  measures: Readonly<Record<Measure, number>> | null;
  /** The reader went back in it and flew on from there, so its score is not kept as a best one. */
  retried: boolean;
}

/** A launch of the page's own. Its best scores are kept under its `id`. */
export interface GivenLaunch {
  id: string;
  /** It begins on the way up, so many seconds after the real flight left, once the stages have parted. */
  from?: number;
  /** Some of the first stage's engines stop on the way. */
  stops?: Stops;
}

/** The part of the lever, from its lower end, where the engines are off, as on the hand landing's. */
const OFF = 0.14;
/** Seconds after the end that the score comes. */
const SCORE_AT = { orbit: 1, lost: 3 } as const;
/** The flight is kept every so many steps, to go back to. */
const KEEPS = 30;
/** The buttons that go back, seconds. */
const BACKS = [30, 10] as const;
/** Under these parts of a full tank the gauge changes colour. */
const [LOW, EMPTY] = [0.25, 0.1];
/** Steps between two looks at what to say. */
const THINKS = 6;
/** The dial shows up to so many degrees to each side. */
const DIAL = 110;
const KEYS: readonly string[] = ["ArrowLeft", "ArrowRight", "KeyW", "KeyS", "KeyP", "KeyR", "Space"];
const READS = ["time", "height", "speed", "strain", "high", "low", "left"] as const;

const Base = (typeof HTMLElement === "undefined" ? class {} : HTMLElement) as typeof HTMLElement;
/** What the reader did in one step, and where the lever stood. */
interface Did extends Input {
  lever: number;
}
/** The flight as it was at a moment. */
interface Mark {
  fly: Fly;
  wish: Wish;
  advice: Advice;
  back(): void;
}
const put = (node: Element, text: string): void => {
  if (node.textContent !== text) node.textContent = text;
};
function el(tag: string, className = "", into?: Node, text = ""): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  into?.appendChild(node);
  return node;
}

/** The craft that the camera stays with: the upper stage, or the first while that is what breaks. */
const craftOf = ({ stage, end }: Fly, { rocket }: Launch): string => (stage === countOf(rocket) || (end !== "broke" && end !== "fell") ? "ship" : rocket.own ? `stage-${stage}` : "booster");

/**
 * The `<uchusen-launch>` element: a rocket flown by hand from its pad to orbit, in the browser, with a score out of 100. The left and right arrows lean the nose, W and S set the power, Space drops the first stage, P pauses and R starts again. A dial, a lever and a button on the picture do the same for a thumb or a mouse, and a drag on the picture turns the view. Without WebGL it is flown on the small picture of its orbit and its numbers.
 *
 * Attributes:
 *
 * - `assist`: `both` (the default), `tilt`, `power` or `none`.
 * - `speed`: how many times faster than real it flies: `1`, `2` (the default), `4` or `8`.
 * - `slow`: `on` (the default) brings the clock back to 1 shortly before there is something to do, and to `speed` again after it. `off` leaves it at `speed`.
 * - `hints`: `on` (the default) says in one line what to do next. `off` leaves the reader alone.
 * - `camera`: `chase` (the default), `ground` or `board`.
 * - `build`: a rocket from parts in place of the Falcon 9, as JSON, the same as on `<uchusen-rocket>`. One with a part that has no published figures is refused, and says so.
 * - `payload`: with `build`, how many kilograms it carries. Without it the element chooses a load that the rocket can carry.
 * - `lang`: `en` or `ja`.
 * - `assets`: the folder with this package's assets.
 * - `earth-texture`: a folder with `day-2048.webp`, `night-2048.webp` and `clouds-2048.webp`. Without it the Earth has flat land and sea colours.
 *
 * @example
 * ```ts no-run
 * import type { UchusenLaunch } from "@johnmorrisdotca/uchusen-rockets/launch";
 *
 * const launch = document.createElement("uchusen-launch") as UchusenLaunch;
 * launch.setAttribute("assist", "tilt");
 * document.body.append(launch);
 * launch.play();
 * ```
 */
export class UchusenLaunch extends Base {
  static readonly observedAttributes = ["assist", "speed", "slow", "hints", "camera", "lang", "build", "payload"];

  /** How many frames the element has drawn. */
  frames = 0;
  private own: GivenLaunch | null = null;
  private plans: LaunchPlan | null = null;
  /** Why the rocket from parts cannot be flown, and the part that is the reason. */
  private refusal: { why: "fit" | "figures" | "shape" | "single"; part?: string } | null = null;
  private launch: Launch | null = null;
  private live: Live | null = null;
  private rocket: Rocket | null = null;
  private line: Timeline | null = null;
  private fly: Fly | null = null;
  private was: Fly | null = null;
  private wish: Wish = { tilt: 0, power: 1 };
  private advice: Advice = "up";
  private view: ReplayView | null = null;
  private flat = false;
  private making = false;
  private running = false;
  private started = false;
  private frame = 0;
  private last = 0;
  private spare = 0;
  /** Seconds since the end. */
  private since = 0;
  private pace = new Pace();
  private result: Score | null = null;
  private record = false;
  private broken: Breakup | null = null;
  /** Out of propellant, or stopped too soon: how it falls before the air breaks it, where it is on that way, and the seconds since the end at which it broke. */
  private coast: Coast | null = null;
  private low: Fly | null = null;
  private fell = 0;
  /** The card with the score was taken off the picture. */
  private shut = false;
  /** All that the reader did, step by step, and the flight every second: the same steps give the same flight again. */
  private tape: Did[] = [];
  private marks: Mark[] = [];
  /** It is played back, and not flown. */
  private watching = false;
  private retried = false;
  private keys = new Set<string>();
  /** The dial, -1 to 1, and how far up the lever is, 0 to 1. */
  private lean = 0;
  private lever = 1;
  private drops = false;
  private reader: Reader = { ...UNMOVED };
  private seen = false;
  private turn = 0;
  private watch: IntersectionObserver | null = null;
  private measure: ResizeObserver | null = null;
  private told = "";
  private state = emptyState();
  private nodes!: Record<"stage" | "view" | "read" | "advice" | "dial" | "needle" | "mark" | "lever" | "fire" | "hold" | "drop" | "centre" | "hint" | "said" | "score" | "fuel" | "tank" | "times" | "watch", HTMLElement> & { moment: HTMLInputElement; round: HTMLCanvasElement; numbers: Record<(typeof READS)[number], readonly [HTMLElement, HTMLElement]>; strain: HTMLElement; bar: HTMLElement };

  connectedCallback(): void {
    if (!this.shadowRoot) this.build();
    this.watch = new IntersectionObserver((all) => {
      this.seen = all.some((one) => one.isIntersecting);
      if (!this.seen) this.pause();
      else void this.open();
      this.redraw();
    });
    this.watch.observe(this);
    this.measure = new ResizeObserver(() => this.redraw());
    this.measure.observe(this.nodes.stage);
    document.addEventListener("visibilitychange", this.hidden_);
    void this.fetch();
  }

  disconnectedCallback(): void {
    this.turn++;
    this.pause();
    for (const one of [this.watch, this.measure]) one?.disconnect();
    document.removeEventListener("visibilitychange", this.hidden_);
    this.view?.dispose();
    this.view = null;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  attributeChangedCallback(name: string, before: string | null, after: string | null): void {
    if (!this.shadowRoot || before === after) return;
    if (name === "build" || name === "payload") void this.fetch();
    if (name === "assist") this.reset();
    if (name === "camera") this.reader = { ...UNMOVED };
    this.name();
    this.redraw();
  }

  get language(): Language {
    const asked = this.lang || this.closest("[lang]")?.getAttribute("lang") || "en";
    return asked.toLowerCase().startsWith("ja") ? "ja" : "en";
  }

  get assist(): LaunchAssist {
    const asked = this.getAttribute("assist") ?? "";
    return Object.hasOwn(HELP, asked) ? (asked as LaunchAssist) : "both";
  }

  /** How many times faster than real it flies. */
  get speed(): number {
    return SPEEDS.find((one) => String(one) === this.getAttribute("speed")) ?? 2;
  }

  /** Whether the clock comes back to 1 shortly before there is something to do. */
  get slow(): "on" | "off" {
    return this.getAttribute("slow") === "off" ? "off" : "on";
  }

  /** Whether it says what to do next. */
  get hints(): "on" | "off" {
    return this.getAttribute("hints") === "off" ? "off" : "on";
  }

  /** How fast the clock runs at this moment. */
  get clock(): number {
    return this.slow === "on" && !this.watching && this.launch && this.fly && busyAt(this.launch, this.fly) ? 1 : this.speed;
  }

  get camera(): LaunchCamera {
    return CAMERAS.find((one) => one === this.getAttribute("camera")) ?? "chase";
  }

  get playing(): boolean {
    return this.running;
  }

  /** A launch of the page's own in place of the whole way from the pad, or null. */
  get given(): GivenLaunch | null {
    return this.own;
  }

  set given(given: GivenLaunch | null) {
    this.own = given;
    if (this.shadowRoot) void this.fetch();
  }

  /** What its best scores are kept under. */
  private get kept(): string {
    const { rocket } = this.launch ?? {};
    return `launch-${this.own?.id ?? (rocket?.own ? `${rocket.id}-${rocket.payload.value}` : LAUNCH_ROCKETS[0].id)}`;
  }

  /** The score out of 100, or null until the launch is over. */
  get score(): number | null {
    return this.result?.total ?? null;
  }

  /** What decides the flight before it begins, or null while it loads or cannot be flown. */
  get plan(): LaunchPlan | null {
    return this.plans;
  }

  /** Draw calls and triangles of the last frame, and the geometries and textures in memory. */
  get cost(): { calls: number; triangles: number; geometries: number; textures: number } {
    return this.view?.drawn ?? { calls: 0, triangles: 0, geometries: 0, textures: 0 };
  }

  /** Starts, or goes on after a pause. When the launch is over it starts again. The keys work from then on. */
  play(): void {
    if (!this.fly || !this.awake) return;
    if (this.result) this.reset();
    // from a moment that it went back to, it is flown anew
    if (this.at < this.tape.length) {
      this.tape.length = this.at;
      this.marks.length = Math.floor(this.at / KEEPS) + 1;
      this.retried = true;
    }
    this.goes();
  }

  private goes(): void {
    this.nodes.stage.focus({ preventScroll: true });
    this.pace = new Pace();
    this.spare = 0;
    this.runs(true);
  }

  /** How many steps of what was flown lie before this moment. */
  private get at(): number {
    return this.fly && this.marks[0] ? this.fly.n - this.marks[0].fly.n : 0;
  }

  /** Goes to another moment of what has been flown, so many seconds after its start, and waits there. `play` flies on from it, and `watch` plays back what was flown. */
  seek(seconds: number): void {
    if (!this.live || !this.tape.length) return;
    const to = Math.min(this.tape.length, Math.max(0, Math.round(seconds / STEP)));
    const mark = this.marks[Math.min(this.marks.length - 1, Math.floor(to / KEEPS))]!;
    this.letGo();
    this.running = this.watching = this.shut = false;
    this.result = this.broken = this.coast = this.low = null;
    this.since = this.spare = this.fell = 0;
    this.nodes.score.hidden = true;
    mark.back();
    [this.fly, this.was, this.wish, this.advice] = [mark.fly, mark.fly, mark.wish, mark.advice];
    this.lever = this.tape[Math.max(0, mark.fly.n - this.marks[0]!.fly.n - 1)]!.lever;
    this.view?.again(this.live.path);
    while (this.at < to && !this.result) this.step(this.tape[this.at]!);
    this.redraw();
    this.tell();
  }

  /** Goes so many seconds back, and waits there. */
  back(seconds: number): void {
    this.seek(this.at * STEP - seconds);
  }

  /** Plays back what was flown, from this moment or, at its end, from the start. */
  watchBack(): void {
    if (!this.tape.length || !this.awake) return;
    if (this.result || this.at >= this.tape.length) this.seek(0);
    this.watching = true;
    this.goes();
  }

  /** Stops where it is. */
  pause(): void {
    if (!this.running) return;
    this.letGo();
    this.runs(false);
  }

  private runs(on: boolean): void {
    this.running = on;
    this.watching &&= on;
    this.started ||= on;
    this.redraw();
    this.tell();
  }

  /** Goes back to the pad and flies at once. */
  restart(): void {
    this.reset();
    this.play();
  }

  /** Turns the view back to the rocket. */
  centre(): void {
    this.reader = { ...UNMOVED };
    this.redraw();
  }

  private letGo(): void {
    this.keys.clear();
    this.lean = 0;
    this.drops = false;
  }

  /** Back on the pad, waiting. */
  private reset(): void {
    this.letGo();
    this.running = this.started = this.record = this.watching = this.retried = this.shut = false;
    this.result = this.broken = this.coast = this.low = null;
    [this.tape, this.marks] = [[], []];
    this.since = this.spare = this.fell = 0;
    this.lever = 1;
    this.advice = "up";
    this.reader = { ...UNMOVED };
    const { launch, live, view, nodes } = this;
    if (launch && live) {
      this.fly = this.was = begin(launch);
      this.wish = wishAt(launch, this.fly);
      live.start(this.fly);
      view?.again(live.path);
      this.marks.push(this.mark());
    }
    nodes.score.hidden = true;
    this.redraw();
    this.tell();
  }

  private mark(): Mark {
    const { fly, wish, advice, live } = this;
    return { fly: fly!, wish, advice, back: live!.keep() };
  }

  private get awake(): boolean {
    return this.isConnected && this.seen && document.visibilityState === "visible";
  }

  private hidden_ = (): void => {
    if (document.visibilityState !== "visible") this.pause();
    this.redraw();
  };

  private build(): void {
    const root = this.attachShadow({ mode: "open" });
    el("style", "", root).textContent = CSS;
    const stage = el("div", "stage", root);
    stage.tabIndex = 0;
    stage.setAttribute("role", "application");
    const view = el("div", "view", stage);
    const round = el("canvas", "over round", stage) as HTMLCanvasElement;
    round.setAttribute("role", "img");
    const read = el("dl", "over read", stage);
    const numbers = Object.fromEntries(READS.map((key) => [key, [el("dt", "", read), el("dd", key === "height" || key === "speed" ? "big" : "", read)]])) as unknown as (typeof this.nodes)["numbers"];
    const strain = el("span", "", numbers.strain[1]);
    const bar = el("i", "", el("span", "bar", numbers.strain[1]));
    const live = (className: string): HTMLElement => {
      const node = el("p", `over ${className}`, stage);
      node.setAttribute("role", "status");
      return node;
    };
    const [advice, said] = [live("advice"), live("said")];
    const pad = (className: string): HTMLElement => {
      const node = el("div", `pad ${className}`, stage);
      node.setAttribute("aria-hidden", "true");
      el("p", "", node);
      return node;
    };
    const dial = pad("dial");
    const face = el("div", "face", dial);
    el("span", "way back", face, "◀");
    el("span", "way over-to", face, "▶");
    const [mark, needle] = [el("div", "mark-to", face), el("div", "needle", face)];
    const lever = pad("lever");
    const slot = el("div", "slot", lever);
    const fire = el("div", "fire", slot);
    el("div", "zero", slot);
    const hold = el("div", "hold", lever);
    const drop = pad("drop");
    const fuel = pad("fuel");
    const tank = el("i", "", el("div", "tank", fuel));
    const hint = el("p", "over hint", stage);
    const centre = el("button", "centre", stage);
    centre.setAttribute("type", "button");
    centre.addEventListener("click", () => {
      this.centre();
      stage.focus({ preventScroll: true });
    });
    const times = el("div", "times", stage);
    times.hidden = true;
    for (const seconds of BACKS) {
      const button = el("button", "", times);
      button.setAttribute("type", "button");
      button.addEventListener("click", () => {
        this.back(seconds);
        stage.focus({ preventScroll: true });
      });
    }
    const moment = el("input", "", times) as HTMLInputElement;
    Object.assign(moment, { type: "range", min: "0", step: "any" });
    moment.addEventListener("input", () => this.seek(Number(moment.value)));
    const watch = el("button", "", times);
    watch.setAttribute("type", "button");
    watch.addEventListener("click", () => (this.watching ? this.pause() : this.watchBack()));
    const score = el("section", "score", stage);
    score.setAttribute("role", "region");
    score.hidden = true;
    this.nodes = { stage, view, read, advice, dial, needle, mark, lever, fire, hold, drop, centre, hint, said, score, fuel, tank, times, moment, watch, round, numbers, strain, bar };
    this.hands();
    this.name();
  }

  /** The keys, the dial, the lever and the button, and a drag on the picture to look round. */
  private hands(): void {
    const { stage, view, dial, lever, drop } = this.nodes;
    stage.addEventListener("keydown", (event) => {
      if (event.target !== stage || !KEYS.includes(event.code) || event.altKey || event.ctrlKey || event.metaKey) return;
      // once it is over, the arrows and Space move the page
      if (this.result && event.code !== "KeyR" && event.code !== "KeyP") return;
      event.preventDefault();
      if (event.repeat) return;
      if (event.code === "KeyR") this.restart();
      else if (event.code === "KeyP") this[this.running ? "pause" : "play"]();
      else if (event.code === "Space") this.drops = this.running;
      else this.keys.add(event.code);
      this.redraw();
    });
    stage.addEventListener("keyup", ({ code }) => this.keys.delete(code));
    stage.addEventListener("blur", () => this.keys.clear());
    bindHands(view, { over: () => this.result !== null, reader: () => this.reader, focal: () => this.view?.focal[0] ?? 900, look: (moved) => {
      this.reader = { ...this.reader, ...moved };
      this.redraw();
    }, centre: () => this.centre() });
    view.addEventListener("pointerdown", () => stage.focus({ preventScroll: true }));
    const hold = (node: HTMLElement, at: ((x: number, y: number) => void), up?: () => void): void => {
      const move = (event: PointerEvent): void => {
        const box = node.getBoundingClientRect();
        at((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
        this.redraw();
      };
      let finger = -1;
      node.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        stage.focus({ preventScroll: true });
        finger = event.pointerId;
        node.setPointerCapture(finger);
        move(event);
      });
      node.addEventListener("pointermove", (event) => {
        if (event.pointerId === finger) move(event);
      });
      for (const over of ["pointerup", "pointercancel", "lostpointercapture"]) node.addEventListener(over, () => {
        finger = -1;
        up?.();
        this.redraw();
      });
    };
    hold(dial, (x) => {
      this.lean = Math.max(-1, Math.min(1, (x - 0.5) * 2.6));
    }, () => {
      this.lean = 0;
    });
    hold(lever, (_, y) => {
      this.lever = Math.max(0, Math.min(1, 1.04 - y * 1.08));
    });
    hold(drop, () => {
      this.drops = this.running;
    });
  }

  /** The words that stay, in the element's language. */
  private name(): void {
    const { language, nodes } = this;
    nodes.stage.setAttribute("aria-label", say(language, "game"));
    for (const key of READS) put(nodes.numbers[key][0], say(language, key));
    put(nodes.dial.firstElementChild!, say(language, "tilt"));
    put(nodes.drop.firstElementChild!, say(language, "drop"));
    put(nodes.centre, say(language, "centre"));
    for (const [i, n] of BACKS.entries()) {
      const button = nodes.times.children[i]!;
      put(button, say(language, "seconds", { n }));
      button.setAttribute("aria-label", say(language, "back", { n }));
    }
    nodes.moment.setAttribute("aria-label", say(language, "moment"));
    put(nodes.hint, say(language, "keys"));
    nodes.round.setAttribute("aria-label", say(language, "orbit"));
    if (this.refusal) put(nodes.said, say(language, `no-${this.refusal.why}`, { p: this.refusal.part ?? "" }));
    if (this.result && !nodes.score.hidden) this.tally();
  }

  private async fetch(): Promise<void> {
    const turn = ++this.turn;
    this.fly = this.launch = this.live = this.plans = this.refusal = null;
    this.nodes.stage.classList.remove("refused");
    this.reset();
    put(this.nodes.said, say(this.language, "loading"));
    try {
      const chosen = LAUNCH_ROCKETS[0];
      const [{ FLIGHT_PATHS }, { loadRocket }, path] = await Promise.all([import("../flightpath/catalogue.ts"), import("../replay/vehicles.ts"), loadFlightPath(chosen.flight)]);
      const build = this.own ? null : this.getAttribute("build");
      if (build !== null) {
        const { raise } = await import("./raise.ts");
        if (turn !== this.turn) return;
        const asked = Number.parseFloat(this.getAttribute("payload") ?? "");
        const raised = raise(build, Number.isFinite(asked) ? Math.max(0, Math.min(1e6, asked)) : null, path);
        if ("why" in raised) {
          this.refusal = raised;
          this.nodes.stage.classList.add("refused");
          this.name();
          this.tell();
          return;
        }
        this.launch = raised.launch;
        this.live = raised.live;
        this.rocket = raised.draws;
        this.plans = planOf(raised.rocket, raised.label, raised.load);
        this.ready();
        return;
      }
      const entry = FLIGHT_PATHS.find(({ id }) => id === chosen.flight)!;
      const rocket = await loadRocket(entry.rocket, entry.variant);
      if (turn !== this.turn) return;
      const { latitude, longitude, height, turn: stood } = craftAt(path, "stack", 0);
      const whole = { ...launchOf(chosen, { latitude, longitude, height }, path.shipOnStack), stops: this.own?.stops };
      this.launch = this.own?.from ? launchFrom(whole, path, this.own.from) : whole;
      this.live = new Live(this.launch, path, [...stood]);
      this.rocket = rocket;
      this.plans = planOf(chosen);
      this.ready();
    } catch {
      if (turn === this.turn) put(this.nodes.said, say(this.language, "failed"));
    }
  }

  private ready(): void {
    this.line = timelineOf(this.live!.path, "ship");
    this.stand();
    this.reset();
    void this.open();
  }

  /** Shows the flight in the view: it takes its cameras' places from the real path, so that comes first. */
  private stand(): void {
    if (this.view && this.live && this.rocket) this.view.show(this.live.path, this.rocket);
  }

  private async open(): Promise<void> {
    if (this.view || this.flat || this.making || !this.live || !this.seen) return;
    this.making = true;
    const view = await openView(this, () => this.redraw(), (lost) => {
      if (this.view !== lost) return;
      lost.dispose();
      this.view = null;
      this.flat = true;
      this.redraw();
    });
    this.making = false;
    if (!view) this.flat = true;
    else if (!this.isConnected || !this.live) return view.dispose();
    else {
      this.view = view;
      view.canvas.setAttribute("aria-hidden", "true");
      this.nodes.view.replaceChildren(view.canvas);
      // the cameras' places come from the real flight: the one by hand takes its place at once
      const { tracks, events, parted, end } = this.live.path;
      this.live.real();
      this.stand();
      Object.assign(this.live.path, { tracks, events, parted, end });
      if (!this.started) this.live.start(this.fly!);
      view.again(this.live.path);
    }
    this.redraw();
    this.tell();
  }

  private redraw(): void {
    if (this.frame || !this.fly || !this.awake) return;
    this.last = 0;
    this.frame = requestAnimationFrame(this.tick);
  }

  /** The next picture will not be the same as this one. */
  private get moving(): boolean {
    return this.running || (this.result !== null && this.since < (this.broken ? this.fell + this.broken.rests : this.scoreAt + 1));
  }

  /** When the score comes, seconds since the end: after the fall, where it falls whole first. */
  private get scoreAt(): number {
    return this.broken ? this.fell + SCORE_AT.lost : (this.coast?.shown ?? 0) + (this.coast?.breaks ? SCORE_AT.lost : SCORE_AT.orbit);
  }

  private tick = (now: number): void => {
    this.frame = 0;
    if (!this.fly || !this.awake) return;
    const passed = this.last ? now - this.last : 0;
    if (this.moving && passed && passed < this.pace.least) {
      this.frame = requestAnimationFrame(this.tick);
      return;
    }
    if (this.moving && passed) {
      const seconds = Math.min(0.1, passed / 1000);
      if (this.running) this.pass(seconds * this.clock);
      else {
        this.since += seconds;
        this.falls();
      }
      if (this.pace.add(passed)) this.view?.ease();
      if (this.result && !this.shut && this.nodes.score.hidden && this.since >= this.scoreAt) this.tally();
    }
    this.last = now;
    this.paint(now);
    if (this.moving) this.frame = requestAnimationFrame(this.tick);
  };

  /** Flies on by so many seconds, in even steps. */
  private pass(seconds: number): void {
    const launch = this.launch!;
    this.spare += seconds;
    while (this.spare >= STEP && !this.result) {
      this.spare -= STEP;
      if (this.watching) {
        this.step(this.tape[this.at]!);
        // what was not flown to its end is not flown on by itself
        if (!this.result && this.at >= this.tape.length) {
          this.runs(false);
          return;
        }
        continue;
      }
      const way = Number(this.keys.has("KeyW")) - Number(this.keys.has("KeyS"));
      this.lever = Math.max(0, Math.min(1, this.lever + (way * STEP) / this.clock));
      const lean = Math.max(-1, Math.min(1, this.lean + Number(this.keys.has("ArrowRight")) - Number(this.keys.has("ArrowLeft"))));
      const least = stageOf(launch, this.fly!).least.value!;
      const power = this.lever < OFF ? 0 : least + ((this.lever - OFF) / (1 - OFF)) * (1 - least);
      const did = { tilt: lean, power, drop: this.drops, lever: this.lever };
      this.tape.push(did);
      this.drops = false;
      this.step(did);
      if (this.at % KEEPS === 0 && !this.result) this.marks.push(this.mark());
    }
  }

  /** One step of the flight, with what the reader does or did in it. */
  private step(did: Did): void {
    const launch = this.launch!;
    this.lever = did.lever;
    this.was = this.fly!;
    this.fly = advance(launch, this.was, did, HELP[this.assist], this.wish);
    this.live!.follow(this.was, this.fly);
    if (this.live!.changed) {
      this.live!.changed = false;
      this.view?.again(this.live!.path);
    }
    if (this.fly.n % THINKS === 0) {
      this.wish = wishAt(launch, this.fly);
      this.advice = adviceAt(launch, this.fly, this.wish);
    }
    if (this.fly.end) this.finish();
  }

  private finish(): void {
    const { launch, fly } = this;
    this.result = scoreOf(launch!, fly!);
    this.record = !this.watching && !this.retried && fly!.end === "orbit" && keepBest(this.kept, this.assist, this.result.total);
    if (fly!.end === "broke" || fly!.end === "fell") this.breaks(fly!);
    else if (fly!.end === "dry" || fly!.end === "back") this.coast = coastOf(launch!, fly!);
    // with less motion there is one picture, of how it ends
    if ((this.broken || this.coast) && globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      this.since = this.coast?.shown ?? 0;
      this.falls();
      this.since = this.broken ? this.fell + (this.broken as Breakup).rests : this.scoreAt + 1;
      this.tally();
    }
    this.running = this.watching = false;
    this.letGo();
    this.tell();
  }

  /** It falls on, whole, until the air breaks it. */
  private falls(): void {
    const { coast, live } = this;
    if (!coast || this.broken) return;
    const over = this.since >= coast.shown;
    const was = this.low ?? this.fly!;
    const now = coastAt(coast, this.since).fly;
    this.low = over && coast.breaks ? { ...now, end: "broke" } : now;
    if (this.low.n > was.n) live!.follow(was, this.low);
    if (!over || !coast.breaks) return;
    this.fell = coast.shown;
    this.breaks(this.low);
    if (live!.changed) this.view?.again(live!.path);
    live!.changed = false;
  }

  /** It comes apart. */
  private breaks(fly: Fly): void {
    const { rocket, launch } = this;
    const craft = craftOf(fly, launch!);
    const state = craftAt(this.live!.path, craft, secondsOf(fly));
    const { height: tall, radius } = craft === "ship" ? rocket!.ship : (rocket!.others?.[craft] ?? rocket!.booster);
    const pivot = this.live!.path.tracks[craft]!.pivot;
    this.broken = breakupOf(fly, secondsOf(fly), frameAt(state.latitude, state.longitude, 0), { tall, radius, pivot, turn: state.turn.slice() as unknown as Breakup["turn"] });
    const { broken } = this;
    void comingDown(broken, launch!.pad).then((known) => {
      if (this.broken === broken) this.broken = known;
    });
  }

  /** The craft that the camera stays with: the upper stage, or the first while that is what breaks. */
  private get craft(): string {
    const fly = this.low ?? this.fly;
    return fly ? craftOf(fly, this.launch!) : "ship";
  }

  private paint(now: number): void {
    const { view, nodes, live, broken } = this;
    nodes.stage.classList.toggle("flat", this.flat);
    this.write();
    this.frames++;
    const { clientWidth: width, clientHeight: height } = nodes.stage;
    if (!view || !live || !width || !height) return;
    const t = secondsOf(this.low ?? this.fly!) - (this.running ? STEP - this.spare : 0);
    view.resize(width, height);
    const follow = this.craft;
    let hand: ByHand | undefined;
    if (broken) {
      craftAt(live.path, follow, t, this.state);
      const { latitude, longitude, height: high, speed, tall } = fallingAt(broken, this.since - this.fell);
      Object.assign(this.state, { latitude, longitude, speed, height: high, base: high, engines: 0 });
      hand = { state: this.state, pose: { fins: 0, finsOut: 0, legs: 0 }, shot: null, tall, arms: 0, dust: null, legs: null, lost: lostAt(broken, this.since - this.fell) };
    }
    // it makes room for the score, at the side or on a phone over it, and for what else lies on the picture
    const at = this.scoreAt;
    const room = this.result && !this.shut ? ease(at - 0.6, at + 0.6, this.since) : 0;
    const aside = width <= 480 ? { x: -0.07, y: (broken ? 0.24 : 0.36) * room - (height <= 340 ? 0.06 : 0.03) * (1 - room), wide: 1.25 + 0.35 * room } : { x: (-room * Math.min(430, width * 0.6)) / (2 * width), y: -0.09 * room, wide: 1 + 0.4 * room };
    view.draw(this.line!, t, 1, { follow, camera: this.camera, reader: this.reader, kept: false, hand, aside }, now);
  }

  /** The numbers and words of this moment, the dial, the lever and the small picture. */
  private write(): void {
    const { nodes, language, launch, result, advice, wish } = this;
    const fly = this.fly!;
    // in its fall the numbers go on
    const seen = this.low ?? fly;
    const { high, low } = orbitOf(seen);
    const { numbers } = nodes;
    const over = result !== null;
    const falling = this.broken && !this.broken.down ? fallingAt(this.broken, this.since - this.fell) : null;
    const pace = falling?.pace ?? (this.coast ? coastAt(this.coast, this.since).pace : this.clock);
    put(numbers.time[1], `T+${clockText(secondsOf(seen) + (falling?.after ?? 0))}`);
    put(numbers.time[0], `${say(language, "time")} ${say(language, "clock", { n: pace })}`);
    put(numbers.height[1], metresText(falling && this.since > 0 ? (falling.speed ? falling.height : 0) : Math.max(0, heightOf(seen) - launch!.pad.height), language));
    put(numbers.speed[1], paceText(falling?.speed ?? groundSpeed(seen), language));
    put(numbers.high[1], pointText(Math.max(heightOf(seen), high), language));
    put(numbers.low[1], pointText(low, language));
    put(numbers.left[1], kiloText(leftNow(fly), language));
    const strain = this.low ? this.low.strain : over ? fly.worst.strain : fly.strain;
    put(nodes.strain, partText(strain));
    nodes.bar.style.transform = `scaleX(${Math.min(1, strain).toFixed(3)})`;
    nodes.bar.className = strain > 0.75 ? "bad" : strain > 0.55 ? "warn" : "";
    numbers.left[1].classList.toggle("low", leftNow(fly) <= 0);
    put(nodes.advice, this.running && this.hints === "on" ? adviceOf(advice, language, launch!.rocket.own && fly.stage) : this.coast && !this.broken && this.since < this.coast.shown && nodes.score.hidden ? say(language, "falls-back") : "");
    nodes.advice.classList.toggle("good", ["up", "first", "second", "off"].includes(advice));
    nodes.advice.classList.toggle("urgent", ["bend", "less", "drop", "falls"].includes(advice));
    put(nodes.said, over || this.running ? "" : say(language, this.started ? "paused" : "ready"));
    nodes.hint.hidden = this.started;
    nodes.centre.hidden = !this.view || JSON.stringify(this.reader) === JSON.stringify(UNMOVED) || !nodes.score.hidden;
    const turned = (angle: number): string => `rotate(${((Math.max(-DIAL, Math.min(DIAL, angle / RAD)) * 90) / DIAL).toFixed(1)}deg)`;
    nodes.needle.style.transform = turned(fly.tilt);
    nodes.mark.style.transform = turned(wish.tilt);
    const lean = this.lean + Number(this.keys.has("ArrowRight")) - Number(this.keys.has("ArrowLeft"));
    nodes.dial.classList.toggle("back", lean < 0);
    nodes.dial.classList.toggle("over-to", lean > 0);
    put(nodes.dial.firstElementChild!, `${say(language, "tilt")} ${Math.round(fly.tilt / RAD)}°`);
    const least = stageOf(launch!, fly).least.value!;
    const shown = fly.power < least ? (fly.power / least) * OFF : OFF + ((fly.power - least) / (1 - least)) * (1 - OFF);
    nodes.fire.style.height = `${(over ? 0 : shown * 100).toFixed(1)}%`;
    nodes.hold.style.bottom = `${(this.lever * 100).toFixed(1)}%`;
    put(nodes.lever.firstElementChild!, `${say(language, "power")} ${over || fly.power < 0.01 ? say(language, "off") : partText(fly.power)}`);
    nodes.drop.hidden = over || fly.stage === countOf(launch!.rocket);
    nodes.drop.classList.toggle("now", this.running && advice === "drop");
    nodes.dial.hidden = nodes.lever.hidden = nodes.fuel.hidden = over && (this.shut || !nodes.score.hidden);
    const full = leftNow(fly) / stageOf(launch!, fly).propellant.value!;
    put(nodes.fuel.firstElementChild!, `${say(language, "fuel")}\n${partText(full)}`);
    nodes.tank.style.transform = `scaleY(${full.toFixed(3)})`;
    nodes.tank.className = full < EMPTY ? "bad" : full < LOW ? "warn" : "";
    nodes.times.hidden = !this.tape.length;
    nodes.stage.classList.toggle("timed", !nodes.times.hidden);
    nodes.stage.classList.toggle("rests", !this.running);
    nodes.stage.classList.toggle("ended", over);
    nodes.moment.max = String(this.tape.length * STEP);
    nodes.moment.value = String(this.at * STEP);
    nodes.moment.setAttribute("aria-valuetext", `T+${clockText(secondsOf(fly))}`);
    put(nodes.watch, say(language, this.watching ? "stop" : "watch"));
    this.circle(seen);
  }

  private circle(fly: Fly): void {
    const { round } = this.nodes;
    const size = round.clientWidth;
    const ratio = Math.min(2, globalThis.devicePixelRatio || 1);
    if (!size) return;
    if (round.width !== size * ratio) round.width = round.height = size * ratio;
    const c = round.getContext("2d");
    if (!c) return;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, size, size);
    drawOrbit(c, 0, 0, size, fly, this.launch!.rocket.orbit.least);
  }

  /** The score, or what went wrong and what to try. */
  private tally(): void {
    const { language, nodes, assist, launch } = this;
    const fly = this.fly!;
    const { end, total, points, values, reached } = this.result!;
    const box = nodes.score;
    const between = language === "ja" ? "　" : ". ";
    const title = say(language, `end-${end}`);
    const parts = [el("h2", "", undefined, title)];
    const helped = say(language, "assist", { name: say(language, HELP_WORDS[assist]) });
    if (end === "orbit") {
      const best = bestOf(this.kept, assist);
      parts.push(el("p", "total", undefined, say(language, "of", { n: total })), el("p", "how", undefined, [helped, this.record ? say(language, "first") : this.retried ? say(language, "retried") : say(language, "best", { n: best ?? total })].join(between)));
      const table = el("table");
      const line = (into: HTMLElement, tag: "th" | "td", texts: readonly string[]): void => {
        const row = el("tr", "", into);
        for (const [i, text] of texts.entries()) {
          const cell = el(i ? tag : "th", "", row, text);
          if (!i || tag === "th") cell.setAttribute("scope", tag === "th" ? "col" : "row");
        }
      };
      // the real flight lost no engine: then its orbit says nothing of this one
      const flown = launch!.stops ? undefined : launch!.rocket.real;
      const lines = (texts: readonly [string, string, string, string]): readonly string[] => (!flown ? [texts[0], texts[1], texts[3]] : texts);
      line(el("thead", "", table), "th", lines([say(language, "what"), say(language, "yours"), say(language, "real"), say(language, "points")]));
      const real: Partial<Record<Measure, number>> = flown ? { low: flown.low.value!, round: flown.high.value! - flown.low.value! } : {};
      const body = el("tbody", "", table);
      for (const key of MEASURES) line(body, "td", lines([say(language, `row-${key}`), valueText(key, values[key], language), real[key] === undefined ? "–" : valueText(key, real[key], language), `${points[key]} / ${POINTS[key].most}`]));
      const { a } = orbitOf(fly);
      parts.push(table, el("p", "note", undefined, say(language, "orbits", { n: Math.round((2 * Math.PI * Math.sqrt(a ** 3 / 3.986004418e14)) / 60) })), ...(flown ? [el("p", "note", undefined, say(language, "real-from"))] : []));
    } else {
      parts.push(el("p", "why", undefined, reasonText(reasonOf(launch!, fly, HELP[assist]), language, launch!.rocket.own && fly.stage)));
      if (this.coast && !this.coast.breaks) parts.push(el("p", "how", undefined, say(language, "goes-round")));
      if (end !== "heavy") parts.push(el("p", "how", undefined, say(language, "reached", { n: Math.round(reached * 100), m: metresText(Math.max(0, (this.low ?? fly).top - launch!.pad.height), language) })));
      parts.push(el("p", "note", undefined, helped));
    }
    box.setAttribute("aria-label", title);
    box.replaceChildren(shutter(say(language, "shut"), () => {
      this.shut = box.hidden = true;
      nodes.stage.focus({ preventScroll: true });
      this.redraw();
    }), ...parts);
    box.hidden = false;
  }

  /** Tells the page when something other than the flight's own numbers has changed. */
  private tell(): void {
    const { assist, fly, result } = this;
    const phase = this.refusal ? "refused" : !fly ? "loading" : result ? "over" : this.running ? "flying" : this.started ? "paused" : "ready";
    const rocket = this.launch?.rocket.id ?? LAUNCH_ROCKETS[0].id;
    const detail: LaunchState = { rocket, assist, phase, end: fly?.end ?? null, score: this.score, best: bestOf(this.kept, assist), measures: result?.values ?? null, retried: this.retried };
    const text = JSON.stringify(detail);
    if (text === this.told) return;
    this.told = text;
    this.dispatchEvent(new CustomEvent("uchusen-launch", { detail, bubbles: true, composed: true }));
  }
}

if (typeof customElements !== "undefined" && !customElements.get("uchusen-launch")) customElements.define("uchusen-launch", UchusenLaunch);
