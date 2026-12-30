// <uchusen-mission>: one flight with both of its stages brought to where they belong. The reader flies one, and the computer the other in the small picture. This file has the controls, the clock and the words. The scene is the flight view's, and loads with three.js when the element is on screen. It asks for no frames while it stands still, is off screen or is in a hidden tab.
import { heightOf, STEP, speedOf, type Way, wayOf } from "../entry/fly.ts";
import { powerAt as burnAt, courseOf, missOf } from "../entry/guide.ts";
import { busyAt, adviceAt as fallAdvice } from "../entry/judge.ts";
import { HOMEWARD } from "../entry/stages.ts";
import { WORDS as FALL, adviceText as fallText } from "../entry/words.ts";
import { RAD } from "../flightpath/earth.ts";
import { craftAt, emptyState } from "../flightpath/state.ts";
import type { FlightPath } from "../flightpath/types.ts";
import { bestOf, keepBest } from "../land/best.ts";
import { onPicture, sidesFrom } from "../land/camera.ts";
import { wreckAt, wreckOf } from "../land/crash.ts";
import { comesDown, needed, wanted } from "../land/fly.ts";
import { adviceAt, scoreOf } from "../land/judge.ts";
import { shutter } from "../land/shut.ts";
import { landingOf, leastOf, powerAt, wayTo } from "../land/landings.ts";
import { apart, markOn, pin } from "../land/marks.ts";
import { clearance, fieldOf, leftIn, type Pair } from "../land/places.ts";
import { loadWay } from "../land/way.ts";
import { adviceText, kiloText, type Language, metresText, paceText, powerText, say } from "../land/words.ts";
import { type Breakup, breakupOf, comingDown, fallingAt } from "../launch/breakup.ts";
import { coastAt, coastOf } from "../launch/coast.ts";
import { groundSpeed, type Launch, launchOf, leftNow, orbitOf, type Fly as Rising, secondsOf, stageOf, heightOf as upAt } from "../launch/fly.ts";
import { wishAt } from "../launch/guide.ts";
import { busyAt as risesBusy, adviceAt as wayUp } from "../launch/judge.ts";
import { Live } from "../launch/live.ts";
import { drawOrbit } from "../launch/orbit.ts";
import { adviceOf, clockText, say as launchWords, partText, pointText } from "../launch/words.ts";
import { length } from "../physics/vector.ts";
import { broadside, type Reader, type Shot, sideAt, sidesOf, UNMOVED } from "../replay/cameras.ts";
import { Pace, type Timeline, timelineOf } from "../replay/clock.ts";
import { bindHands } from "../replay/hands.ts";
import { openView } from "../replay/open.ts";
import { ease, frameAt, mix } from "../replay/place.ts";
import type { Rocket } from "../replay/vehicles.ts";
import type { ByHand, Looking, ReplayView, Small } from "../replay/view.ts";
import { type Asks, type Craft, type Flight, flightOf, goBoth, isOver, type Mind, secondsIn } from "./flight.ts";
import { ALONE, askOf, type Help, type Home, THINKS } from "./home.ts";
import { resultOf } from "./judge.ts";
import { planOf } from "./plan.ts";
import { fillScore, put } from "./result.ts";
import { firstStage, type Gone, inPieces, nothingGone, onPath, whole } from "./scene.ts";
import { CSS } from "./styles.ts";
import { WORDS } from "./words.ts";

/**
 * What the computer helps the reader with: it holds the rocket the right way (it leans the nose over on the way up, and holds the stage upright in its fall), it sets the power, both or neither. With both it also lets go of the first stage and turns that round.
 *
 * @example
 * ```ts no-run
 * import type { MissionAssist } from "@johnmorrisdotca/uchusen-rockets/mission";
 *
 * const assist: MissionAssist = "upright";
 * document.querySelector("uchusen-mission")?.setAttribute("assist", assist);
 * ```
 */
export type MissionAssist = "both" | "upright" | "power" | "none";
const HELP: Readonly<Record<MissionAssist, Help>> = { both: { upright: true, power: true }, upright: { upright: true, power: false }, power: { upright: false, power: true }, none: { upright: false, power: false } };

/** Where a flight may begin: on the pad, or where the stages part, for the way home alone. */
export const STARTS = ["pad", "separation"] as const;

/** How many times faster than real the clock may run. */
export const SPEEDS = [1, 2, 4, 8] as const;

/**
 * The `detail` of a `uchusen-mission` event, which the element dispatches when a flight is ready, starts, pauses or is over.
 *
 * @example
 * ```ts no-run
 * import type { MissionState } from "@johnmorrisdotca/uchusen-rockets/mission";
 *
 * document.querySelector("uchusen-mission")?.addEventListener("uchusen-mission", (event) => {
 *   const { phase, first, second, score } = (event as CustomEvent<MissionState>).detail;
 *   console.log(phase, first, second, score);
 * });
 * ```
 */
export interface MissionState {
  start: (typeof STARTS)[number];
  /** The stage that the reader flies: until the two part that is the whole rocket. */
  craft: Craft;
  assist: MissionAssist;
  phase: "loading" | "ready" | "flying" | "paused" | "over";
  /** How the first stage ended: `landed`, or how it was lost. Null until then. */
  first: Home["end"];
  /** How the second stage ended: `orbit`, or how it was lost, with the first stage where that had not left it. Null until then, and where the flight begins at stage separation. */
  second: Rising["end"];
  /** Out of 100, once it is over. */
  score: number | null;
  /** The best score with this start and this help, in this browser. */
  best: number | null;
}

/** The part of the lever, from its lower end, where the engines are off, as on the hand landing's. */
const OFF = 0.14;
/** Seconds after the end that the score comes, and that the picture goes on. */
const [SCORE_AT, AFTER] = [{ well: 1.6, lost: 4 }, 12] as const;
/** The greatest lean that the dial shows, degrees. */
const DIAL = 100;
/** The mark on the stick is this many dots from its middle where the stage comes down so many metres beside its place, on a scale that grows by tens. */
const [EDGE, FAR, NEAR] = [44, 30_000, 25] as const;
const KEYS: Readonly<Record<string, Pair>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
const READS = ["time", "height", "speed", "high", "low", "strain", "left"] as const;

const Base = (typeof HTMLElement === "undefined" ? class {} : HTMLElement) as typeof HTMLElement;
const set = (node: Element, text: string): void => {
  if (node.textContent !== text) node.textContent = text;
};

/**
 * The `<uchusen-mission>` element: one real flight flown by hand in the browser, from the pad until its first stage stands on its ship and its second stage is in orbit, with one score out of 100 for both. The reader flies one of the two stages and the computer the other, in the small picture, and X swaps them at any time. W and S set the power. On the way up the left and right arrows lean the nose, and Space drops the first stage. On the way home T turns the stage round and the arrows steer it. P pauses and R starts again. A stick or a dial, a lever and a button on the picture do the same for a thumb or a mouse, and a drag on either picture turns its view.
 *
 * Attributes:
 *
 * - `start`: `pad` (the default), or `separation` for the way home alone: the second stage then goes its real way in the small picture.
 * - `craft`: the stage that the reader flies once the two have parted: `first` (the default) or `second`. A swap changes it.
 * - `assist`: `both` (the default), `upright`, `power` or `none`.
 * - `speed`: how many times faster than real it flies: `1`, `2`, `4` (the default) or `8`.
 * - `slow`: `on` (the default) brings the clock back to 1 shortly before there is something to do. `off` leaves it at `speed`. A landing by the reader is always flown at 1.
 * - `hints`: `on` (the default) says in one line what to do next.
 * - `lang`: `en` or `ja`.
 * - `assets`: the folder with this package's assets.
 * - `earth-texture`: a folder with `day-2048.webp`, `night-2048.webp` and `clouds-2048.webp`. Without it the Earth has flat land and sea colours.
 *
 * @example
 * ```ts no-run
 * import type { UchusenMission } from "@johnmorrisdotca/uchusen-rockets/mission";
 *
 * const mission = document.createElement("uchusen-mission") as UchusenMission;
 * mission.setAttribute("assist", "upright");
 * document.body.append(mission);
 * mission.play();
 * ```
 */
export class UchusenMission extends Base {
  static readonly observedAttributes = ["start", "craft", "assist", "speed", "slow", "hints", "lang"];

  /** How many frames the element has drawn. */
  frames = 0;
  private path: FlightPath | null = null;
  /** The first stage's way home, as this flight begins with it. */
  private base: Way | null = null;
  private launch: Launch | null = null;
  private live: Live | null = null;
  private rocket: Rocket | null = null;
  private line: Timeline | null = null;
  private view: ReplayView | null = null;
  private flight: Flight | null = null;
  private was: Flight | null = null;
  private mind: Mind = { wish: { tilt: 0, power: 1 }, home: { steer: [0, 0], power: 0, turn: false }, own: 0 };
  /** Where it comes down beside its place at its present course: to the right of its way and along it, or east and south in the landing. */
  private miss: Pair = [0, 0];
  private advice = { text: "", good: false, urgent: false };
  private running = false;
  private started = false;
  private making = false;
  private blind = false;
  private seen = false;
  private turn = 0;
  private frame = 0;
  private last = 0;
  private spare = 0;
  private since = 0;
  private pace = new Pace();
  /** Out of 100, once it is over. */
  private total: number | null = null;
  private record = false;
  /** The card with the score was taken off the picture. */
  private shut = false;
  private gone: Record<Craft, Gone> = { first: nothingGone(), second: nothingGone() };
  private held = new Set<string>();
  private stick: Pair = [0, 0];
  private lever = 0;
  private turns = false;
  private drops = false;
  private readers: Record<Craft, Reader> = { first: { ...UNMOVED }, second: { ...UNMOVED } };
  private told = "";
  private states = { first: emptyState(), second: emptyState() };
  private watch: IntersectionObserver | null = null;
  private measure: ResizeObserver | null = null;
  private nodes!: Record<"stage" | "view" | "other" | "advice" | "stick" | "knob" | "mark" | "lever" | "fire" | "hold" | "need" | "flip" | "dial" | "needle" | "wish" | "drop" | "swap" | "centre" | "hint" | "said" | "score" | "gauge" | "bar" | "strain" | "deck" | "lands", HTMLElement> & { round: HTMLCanvasElement; rows: Record<(typeof READS)[number], readonly [HTMLElement, HTMLElement]> };

  connectedCallback(): void {
    if (!this.shadowRoot) this.build();
    this.watch = new IntersectionObserver((entries) => this.shows(entries.at(-1)!.isIntersecting));
    this.measure = new ResizeObserver(() => this.redraw());
    this.watch.observe(this);
    this.measure.observe(this.nodes.stage);
    document.addEventListener("visibilitychange", this.hides);
    if (!this.flight) void this.load();
  }

  disconnectedCallback(): void {
    this.pause();
    this.turn++;
    this.watch?.disconnect();
    this.measure?.disconnect();
    document.removeEventListener("visibilitychange", this.hides);
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.view?.dispose();
    this.view = null;
  }

  attributeChangedCallback(name: string, before: string | null, after: string | null): void {
    if (before === after || !this.shadowRoot) return;
    if (name === "start") this.prepare();
    else if (name === "assist") this.reset();
    else if (name === "craft") this.takes();
    this.name();
    this.redraw();
  }

  get language(): Language {
    return (this.lang || this.closest("[lang]")?.getAttribute("lang") || "en").toLowerCase().startsWith("ja") ? "ja" : "en";
  }

  /** Where the flight begins. */
  get start(): (typeof STARTS)[number] {
    return this.getAttribute("start") === "separation" ? "separation" : "pad";
  }

  /** The stage that the reader flies once the two have parted. */
  get craft(): Craft {
    return this.start === "pad" && this.getAttribute("craft") === "second" ? "second" : "first";
  }

  get assist(): MissionAssist {
    const asked = this.getAttribute("assist") ?? "";
    return Object.hasOwn(HELP, asked) ? (asked as MissionAssist) : "both";
  }

  /** How many times faster than real it flies. */
  get speed(): number {
    return SPEEDS.find((one) => String(one) === this.getAttribute("speed")) ?? 4;
  }

  private switched(name: "slow" | "hints"): "on" | "off" {
    return this.getAttribute(name) === "off" ? "off" : "on";
  }

  /** Whether the clock comes back to 1 shortly before there is something to do. */
  get slow(): "on" | "off" {
    return this.switched("slow");
  }

  /** Whether it says what to do next. */
  get hints(): "on" | "off" {
    return this.switched("hints");
  }

  /** How fast the clock runs at this moment. */
  get clock(): number {
    const { flight, craft, launch, gone } = this;
    if (!flight || isOver(flight)) return 1;
    const { up, home, way } = flight;
    if (this.done) return gone[craft].since < SCORE_AT.lost ? 1 : this.speed;
    if (!this.rises) return home!.land || (this.slow === "on" && busyAt(way, home!.fall)) ? 1 : this.speed;
    return this.slow === "on" && risesBusy(launch!, up!) ? 1 : this.speed;
  }

  /** Whether the reader flies the rocket up, or its second stage. */
  private get rises(): boolean {
    const { up, home } = this.flight!;
    return up !== null && (!home || this.craft === "second");
  }

  /** Whether the stage that the reader flies has come to its end. */
  private get done(): boolean {
    const { up, home } = this.flight!;
    return (this.rises ? up!.end : home!.end) !== null;
  }

  get playing(): boolean {
    return this.running;
  }

  /** The score out of 100, or null until it is over. */
  get score(): number | null {
    return this.total;
  }

  /** Draw calls and triangles of the last frame, and the geometries and textures in memory. */
  get cost(): { calls: number; triangles: number; geometries: number; textures: number } {
    return this.view?.drawn ?? { calls: 0, triangles: 0, geometries: 0, textures: 0 };
  }

  /** Starts, or goes on after a pause. When it is over it starts again. The keys work from then on. */
  play(): void {
    if (!this.flight || !this.awake) return;
    if (isOver(this.flight)) this.reset();
    [this.running, this.started] = [true, true];
    [this.spare, this.pace] = [0, new Pace()];
    this.nodes.stage.focus({ preventScroll: true });
    this.redraw();
    this.tell();
  }

  /** Stops where it is. */
  pause(): void {
    if (!this.running) return;
    this.running = false;
    this.rest();
    this.redraw();
    this.tell();
  }

  /** Goes back to where it began and flies at once. */
  restart(): void {
    this.reset();
    this.play();
  }

  /** The reader takes the other stage, and the computer the one that the reader flew. */
  swap(): void {
    if (this.start === "pad") this.setAttribute("craft", this.craft === "first" ? "second" : "first");
  }

  /** Turns both views back to their craft. */
  centre(): void {
    this.readers = { first: { ...UNMOVED }, second: { ...UNMOVED } };
    this.redraw();
  }

  private rest(): void {
    this.held.clear();
    this.stick = [0, 0];
    this.drops = false;
  }

  /** The reader flies another stage now: the lever stands where the computer had it, so nothing jumps. */
  private takes(): void {
    const { flight, craft, mind } = this;
    this.rest();
    if (flight?.home && flight.up) {
      const { home } = flight;
      this.turns = home.fall.turns;
      this.lever = craft === "second" ? 1 : HELP[this.assist].power ? 0 : this.leverOf(home.land ? home.land.power : mind.home.power) / 100;
      this.think();
    }
    this.tell();
  }

  private reset(): void {
    this.rest();
    this.running = this.started = this.record = this.turns = false;
    this.total = null;
    this.gone = { first: nothingGone(), second: nothingGone() };
    this.spare = this.since = 0;
    // on the pad the engines are to be lit, and at stage separation they are out
    this.lever = this.launch ? 1 : 0;
    const { base, path, launch, live } = this;
    if (base && path) {
      this.flight = this.was = flightOf({ path, launch }, base);
      if (live) {
        live.start(this.flight.up!);
        this.view?.again(live.path);
      }
      this.think();
    }
    this.nodes.score.hidden = true;
    this.shut = false;
    this.redraw();
    this.tell();
  }

  private get awake(): boolean {
    return this.isConnected && this.seen && document.visibilityState === "visible";
  }

  private shows(seen: boolean): void {
    this.seen = seen;
    if (seen) void this.open();
    else this.pause();
    this.redraw();
  }

  private hides = (): void => {
    if (document.visibilityState !== "visible") this.pause();
    this.redraw();
  };

  private build(): void {
    const root = this.attachShadow({ mode: "open" });
    put(root, "style", "", CSS);
    const stage = put(root, "div", "stage");
    stage.tabIndex = 0;
    stage.setAttribute("role", "application");
    const view = put(stage, "div", "view");
    const other = put(stage, "div", "view other");
    put(other, "p");
    const swap = put(other, "button", "swap");
    swap.setAttribute("type", "button");
    const icon = swap.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "svg"));
    icon.setAttribute("viewBox", "0 0 20 20");
    icon.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "path")).setAttribute("d", "M7 4 3 8l4 4M3 8h11M13 12l4 4-4 4M17 16H6");
    const round = put(stage, "canvas", "over round") as HTMLCanvasElement;
    round.setAttribute("role", "img");
    const [deck, lands] = [markOn(stage, "deck"), markOn(stage, "lands")];
    deck.hidden = lands.hidden = true;
    const read = put(stage, "dl", "over read");
    const rows = Object.fromEntries(READS.map((key) => [key, [put(read, "dt"), put(read, "dd", key === "height" || key === "speed" ? "big" : "")]])) as unknown as (typeof this.nodes)["rows"];
    const strain = put(rows.strain[1], "span");
    const gauge = put(rows.strain[1], "span", "bar");
    const bar = put(gauge, "i");
    const [advice, said] = ["advice", "said"].map((name) => put(stage, "p", `over ${name}`)) as [HTMLElement, HTMLElement];
    for (const node of [advice, said]) node.setAttribute("role", "status");
    const [stick, dial, lever, flip, drop] = ["stick", "dial", "lever", "flip", "drop"].map((name) => {
      const pad = put(stage, "div", `pad ${name}`);
      pad.setAttribute("aria-hidden", "true");
      put(pad, "p");
      return pad;
    }) as [HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement];
    const face = put(dial, "div", "face");
    for (const [name, text] of [["back", "◀"], ["over-to", "▶"]] as const) put(face, "span", `way ${name}`, text);
    const [wish, needle] = [put(face, "div", "mark-to"), put(face, "div", "needle")];
    for (const name of ["ring", "goal"]) put(stick, "div", name);
    const [knob, mark] = [put(stick, "div", "knob"), put(stick, "div", "mark-at")];
    const slot = put(lever, "div", "slot");
    const fire = put(slot, "div", "fire");
    put(slot, "div", "zero");
    const [hold, need] = [put(lever, "div", "hold"), put(lever, "div", "need")];
    const hint = put(stage, "p", "over hint");
    const centre = put(stage, "button", "centre");
    centre.setAttribute("type", "button");
    const score = put(stage, "section", "score");
    score.setAttribute("role", "region");
    score.hidden = true;
    this.nodes = { stage, view, other, advice, stick, knob, mark, lever, fire, hold, need, flip, dial, needle, wish, drop, swap, centre, hint, said, score, gauge, bar, strain, deck, lands, round, rows };
    this.hands();
    this.name();
  }

  /** The keys; the stick, the lever and the button; and a drag on either picture to look round. */
  private hands(): void {
    const { stage, view, other, stick, dial, lever, flip, drop, swap, centre } = this.nodes;
    const acts: Readonly<Record<string, () => void>> = { KeyP: () => (this.running ? this.pause() : this.play()), KeyR: () => this.restart(), KeyT: () => this.press("turns"), Space: () => this.press("drops"), KeyX: () => this.swap() };
    stage.addEventListener("keydown", (event) => {
      const { code } = event;
      if (event.target !== stage || event.altKey || event.ctrlKey || event.metaKey || !(code in acts || code in KEYS || code === "KeyW" || code === "KeyS")) return;
      // once it is over, the arrows and Space move the page
      if (this.total !== null && code !== "KeyP" && code !== "KeyR") return;
      event.preventDefault();
      if (!event.repeat) (acts[code] ?? (() => this.held.add(code)))();
      this.redraw();
    });
    stage.addEventListener("keyup", (event) => this.held.delete(event.code));
    stage.addEventListener("blur", () => this.held.clear());
    for (const node of [view, other]) {
      // each view belongs to its craft, and goes with it when the two are swapped
      const which = (): Craft => ((node === view) === (this.craft === "first") ? "first" : "second");
      bindHands(node, {
        over: () => this.total !== null,
        reader: () => this.readers[which()],
        focal: () => this.view?.focal[node === view ? 0 : 1] ?? 900,
        look: (change) => {
          this.readers[which()] = { ...this.readers[which()], ...change };
          this.redraw();
        },
        centre: () => {
          this.readers[which()] = { ...UNMOVED };
          this.redraw();
        },
      });
      node.addEventListener("pointerdown", () => stage.focus({ preventScroll: true }));
    }
    const pressed = (pad: HTMLElement, at: (x: number, y: number) => void, up: () => void = () => undefined): void => {
      let one: number | null = null;
      const follow = ({ clientX, clientY, pointerId }: PointerEvent): void => {
        if (pointerId !== one) return;
        const box = pad.getBoundingClientRect();
        at((clientX - box.left) / box.width, (clientY - box.top) / box.height);
        this.redraw();
      };
      const lets = ({ pointerId }: PointerEvent): void => {
        if (pointerId !== one) return;
        one = null;
        up();
        this.redraw();
      };
      pad.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        stage.focus({ preventScroll: true });
        one = event.pointerId;
        pad.setPointerCapture(one);
        follow(event);
      });
      pad.addEventListener("pointermove", follow);
      pad.addEventListener("pointerup", lets);
      pad.addEventListener("pointercancel", lets);
    };
    pressed(stick, (x, y) => {
      const push = [(x - 0.5) * 2.6, (0.5 - y) * 2.6] as const;
      const size = Math.max(1, Math.hypot(...push));
      this.stick = [push[0] / size, push[1] / size];
    }, () => {
      this.stick = [0, 0];
    });
    pressed(lever, (_, y) => {
      this.lever = Math.min(1, Math.max(0, 1.04 - y * 1.08));
    });
    pressed(dial, (x) => {
      this.stick = [Math.min(1, Math.max(-1, (x - 0.5) * 2.6)), 0];
    }, () => {
      this.stick = [0, 0];
    });
    pressed(flip, () => this.press("turns"));
    pressed(drop, () => this.press("drops"));
    // a press on the button is not a drag on the picture under it
    swap.addEventListener("pointerdown", (event) => event.stopPropagation());
    swap.addEventListener("click", () => {
      this.swap();
      stage.focus({ preventScroll: true });
    });
    centre.addEventListener("click", () => {
      this.centre();
      stage.focus({ preventScroll: true });
    });
  }

  private press(what: "turns" | "drops"): void {
    if (this.running) this[what] = true;
  }

  private words(key: keyof (typeof WORDS)["en"]): string {
    return WORDS[this.language][key];
  }

  /** The words that stay, in the element's language. */
  private name(): void {
    const { nodes, language } = this;
    const alone = this.start === "separation";
    const other = this.craft === "first" ? "second" : "first";
    nodes.stage.setAttribute("aria-label", this.words(alone ? "game-home" : "game"));
    set(nodes.hint, this.words(alone ? "keys-home" : "keys"));
    set(nodes.centre, this.words("centre"));
    set(nodes.other.firstElementChild!, this.words(other));
    nodes.swap.setAttribute("aria-label", this.words(`fly-${other}`));
    nodes.swap.title = this.words(`fly-${other}`);
    nodes.swap.hidden = alone;
    set(nodes.drop.firstElementChild!, launchWords(language, "drop"));
    nodes.round.setAttribute("aria-label", launchWords(language, "orbit"));
    set(nodes.stick.firstElementChild!, say(language, "steer"));
    set(nodes.need, say(language, "needs"));
    set(nodes.deck.lastElementChild!, say(language, "middle"));
    set(nodes.lands.lastElementChild!, say(language, "lands"));
    set(nodes.flip.firstElementChild!, FALL[language].turn);
    if (this.flight) this.think();
    if (!nodes.score.hidden) this.tally();
  }

  private async load(): Promise<void> {
    const turn = ++this.turn;
    set(this.nodes.said, this.words("loading"));
    try {
      const [path, rocket] = await loadWay(landingOf(HOMEWARD[0].landing));
      if (turn !== this.turn) return;
      [this.path, this.rocket] = [path, rocket];
      this.prepare();
      void this.open();
    } catch {
      if (turn === this.turn) set(this.nodes.said, this.words("failed"));
    }
  }

  /** The flight for the start that was chosen: from stage separation on the real path, or a rocket on its pad that keeps something back for its first stage. */
  private prepare(): void {
    const { path } = this;
    if (!path) return;
    const plan = this.start === "pad" ? planOf() : null;
    const stage = plan?.stage ?? HOMEWARD[0];
    const landing = landingOf(stage.landing);
    const deck = broadside(sideAt(sidesOf(path, landing.craft), path.tracks[landing.craft]!.t.at(-1)!));
    this.base = wayOf(stage, fieldOf(landing, path, [Math.cos(deck), -Math.sin(deck)]), path);
    const { latitude, longitude, height, turn } = craftAt(path, "stack", 0);
    this.launch = plan && launchOf(plan.rocket, { latitude, longitude, height }, path.shipOnStack);
    this.live = this.launch && new Live(this.launch, path, [...turn]);
    this.line = this.live ? timelineOf(this.live.path, "ship") : timelineOf(path, landing.craft);
    this.stand();
    this.reset();
  }

  /** Shows the flight in the view: the cameras' places and the ship come from the real one, and the one by hand takes its place at once. */
  private stand(): void {
    const { view, live, path, rocket } = this;
    if (!view || !path || !rocket) return;
    if (!live) {
      view.show(path, rocket);
      return;
    }
    const { tracks, events, parted, end, crafts } = live.path;
    Object.assign(live.path, { tracks: path.tracks, events: [], parted: path.parted, end: path.end, crafts: path.crafts });
    view.show(live.path, rocket);
    Object.assign(live.path, { tracks, events, parted, end, crafts });
    view.again(live.path);
  }

  private async open(): Promise<void> {
    if (this.view || this.blind || this.making || !this.path || !this.seen) return;
    this.making = true;
    const view = await openView(this, () => this.redraw(), (lost) => {
      lost.dispose();
      if (this.view === lost) [this.view, this.blind] = [null, true];
      this.redraw();
    });
    this.making = false;
    this.blind = !view;
    if (view && !this.isConnected) return view.dispose();
    if (view) {
      this.view = view;
      view.canvas.setAttribute("aria-hidden", "true");
      this.nodes.view.replaceChildren(view.canvas);
      this.stand();
    }
    this.redraw();
    this.tell();
  }

  private redraw(): void {
    if (this.frame || !this.flight || !this.awake) return;
    this.last = 0;
    this.frame = requestAnimationFrame(this.tick);
  }

  private get moving(): boolean {
    return this.running || (this.total !== null && (this.since < AFTER || Object.values(this.gone).some(({ broken, coast, since, fell }) => (broken ? since < fell + broken.rests : coast && since < coast.shown))));
  }

  private tick = (now: number): void => {
    this.frame = 0;
    if (!this.flight || !this.awake) return;
    const passed = this.moving && this.last ? now - this.last : 0;
    if (passed && passed < this.pace.least) {
      this.frame = requestAnimationFrame(this.tick);
      return;
    }
    if (passed) {
      const seconds = Math.min(0.1, passed / 1000);
      const { up, home } = this.flight;
      // what has come to its end goes on in its own time, while the other still flies
      for (const [gone, end] of [[this.gone.first, home?.end], [this.gone.second, up?.end]] as const) {
        if (!end) continue;
        gone.since += seconds;
        if (gone.wreck) wreckAt(gone.wreck, gone.since);
      }
      this.sinks();
      if (this.running) this.pass(seconds * this.clock);
      else {
        this.since += seconds;
        const well = (!home || home.end === "landed") && (!up || up.end === "orbit");
        if (!this.shut && this.nodes.score.hidden && this.since >= SCORE_AT[well ? "well" : "lost"]) this.tally();
      }
      if (this.pace.add(passed)) this.view?.ease();
    }
    this.last = now;
    this.paint(now);
    if (this.moving) this.frame = requestAnimationFrame(this.tick);
  };

  /** Where the reader pushes: to the right, and away. */
  private get push(): Pair {
    const sum = [...this.held].reduce<Pair>(([x, y], key) => [x + (KEYS[key]?.[0] ?? 0), y + (KEYS[key]?.[1] ?? 0)], this.stick);
    return [Math.min(1, Math.max(-1, sum[0])), Math.min(1, Math.max(-1, sum[1]))];
  }

  /** The bearing that the stage comes in on, degrees: the camera of the landing stands behind it, so that right and away stay what they were in the fall. */
  private get bearing(): number {
    const { landing } = this.base!.field;
    const track = this.path!.tracks[landing.craft]!;
    return craftAt(this.path!, landing.craft, track.t.at(-1)! - landing.from).heading!;
  }

  private get asks(): Asks {
    const [x, y] = this.push;
    const { up, home } = this.flight!;
    const { landing } = this.base!.field;
    const { right, away } = sidesFrom(this.bearing + 180);
    const lever = this.lever < OFF ? null : (this.lever - OFF) / (1 - OFF);
    const least = up ? stageOf(this.launch!, up).least.value! : 0;
    return {
      up: { tilt: x, power: lever === null ? 0 : mix(least, 1, lever), drop: this.drops },
      home: { steer: home?.land ? [x * right[0] + y * away[0], x * right[1] + y * away[1]] : [x, y], power: lever === null ? 0 : powerAt(landing, lever), turn: this.turns },
    };
  }

  /** Flies on by so many seconds, in even steps. */
  private pass(seconds: number): void {
    const { path, launch, live, craft } = this;
    this.spare += seconds;
    while (this.spare >= STEP && this.running) {
      this.spare -= STEP;
      this.lever = Math.min(1, Math.max(0, this.lever + ((Number(this.held.has("KeyW")) - Number(this.held.has("KeyS"))) * STEP) / this.clock));
      const was = this.flight!;
      const now = goBoth({ path: path!, launch }, was, craft, this.asks, HELP[this.assist], this.mind);
      [this.was, this.flight, this.drops] = [was, now, false];
      if (live && now.up !== was.up) {
        live.follow(was.up!, now.up!);
        if (live.changed) this.view?.again(live.path);
        live.changed = false;
      }
      if (now.home && !was.home) this.parts();
      else if (now.n % (now.home?.land ? THINKS / 2 : THINKS) === 0) this.think();
      if (now.home?.end && !was.home?.end) this.ends("first");
      if (now.up?.end && !was.up?.end) this.ends("second");
      if (isOver(now)) this.finish();
      else if (now.home?.end !== was.home?.end || now.up?.end !== was.up?.end) this.tell();
    }
  }

  /** The stages have parted: the first one's engines are out, and its lever with them. */
  private parts(): void {
    if (this.craft === "first") {
      this.rest();
      this.lever = 0;
    }
    this.think();
    this.tell();
  }

  /** Where it comes down, what the computer would burn, and what to say. */
  private think(): void {
    const { flight, language, launch, mind, craft } = this;
    const { way, up, home } = flight!;
    if (up && !up.end) mind.wish = wishAt(launch!, up);
    if (home && !home.end && craft === "second") mind.home = askOf(way, home);
    if (this.done) {
      this.advice = { text: this.words(craft === "first" ? "goes-second" : "goes-first"), good: true, urgent: false };
      return;
    }
    if (this.rises) {
      const said = wayUp(launch!, up!, mind.wish);
      this.advice = { text: adviceOf(said, language), good: ["up", "first", "second", "off"].includes(said), urgent: ["bend", "less", "drop", "falls"].includes(said) };
      return;
    }
    const { fall, land } = home!;
    if (land) {
      this.miss = comesDown(way.field, land, !HELP[this.assist].upright);
      const said = adviceAt(way.field, land, this.miss, sidesFrom(this.bearing + 180), HELP[this.assist]);
      this.advice = { text: adviceText(said, language), good: said.say === "good", urgent: ["fast", "light", "out"].includes(said.say) };
      return;
    }
    const { lands, strain } = courseOf(way, fall);
    this.miss = missOf(way, fall, lands);
    mind.own = burnAt(way, fall, this.miss, strain);
    const said = fallAdvice(way, fall, this.miss);
    this.advice = { text: fallText(said, language), good: ["good", "wait", "turns"].includes(said.say), urgent: ["light", "stop", "hot", "push", "bend"].includes(said.say) };
  }

  /** One of the two has come to its end: what is left of it, where it was lost. */
  private ends(craft: Craft): void {
    const { rocket } = this;
    const { up, home, way } = this.flight!;
    const gone = this.gone[craft];
    const { field } = way;
    if (craft === "second") {
      if (up!.end === "dry" || up!.end === "back") gone.coast = coastOf(this.launch!, up!);
      if (up!.end === "broke" || up!.end === "fell") this.breaks(up!);
      return;
    }
    const { height: tall, radius } = rocket![field.landing.craft];
    if (home!.land) {
      const { loss } = scoreOf(home!.land.touch!, field.landing);
      if (loss) gone.wreck = wreckOf(field, this.was!.home!.land!, home!.land, loss, { tall, radius });
      return;
    }
    const { fall } = home!;
    this.hand(1, () => [0, 0]);
    const { latitude, longitude, turn } = this.states.first;
    this.falls(gone, breakupOf({ ...fall, stage: 1, left: [Math.max(0, fall.mass - field.landing.empty.value!), 0], end: "broke" } as unknown as Rising, secondsIn(this.flight!), frameAt(latitude, longitude, 0), { tall, radius, pivot: field.pivot, turn: [...turn] }));
  }

  /** The second stage falls on, whole, until the air breaks it. */
  private sinks(): void {
    const { gone: { second }, live } = this;
    const { coast, broken, since } = second;
    if (!coast || broken) return;
    const over = since >= coast.shown;
    const was = second.low ?? this.flight!.up!;
    const now = coastAt(coast, since).fly;
    second.low = over && coast.breaks ? { ...now, end: "broke" } : now;
    if (second.low.n > was.n) live!.follow(was, second.low);
    if (!over || !coast.breaks) return;
    second.fell = coast.shown;
    this.breaks(second.low);
  }

  /** The second stage comes apart. */
  private breaks(up: Rising): void {
    const { rocket, live } = this;
    const id = this.idOf("second");
    const { latitude, longitude, turn } = craftAt(live!.path, id, secondsOf(up));
    this.falls(this.gone.second, breakupOf(up, secondsOf(up), frameAt(latitude, longitude, 0), { tall: rocket![id].height, radius: rocket![id].radius, pivot: live!.path.tracks[id]!.pivot, turn: [...turn] }));
  }

  private falls(gone: Gone, broken: Breakup): void {
    gone.broken = broken;
    void comingDown(broken, craftAt(this.path!, "stack", 0)).then((known) => {
      if (gone.broken === broken) gone.broken = known;
    });
  }

  private finish(): void {
    const { up, home, way } = this.flight!;
    const { landing } = way.field;
    this.running = false;
    this.total = up ? resultOf(this.launch!, landing, up, home).total : home!.land ? scoreOf(home!.land.touch!, landing).total : 0;
    this.record = this.total > 0 && keepBest(this.kept, this.assist, this.total);
    if (globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      this.since = AFTER;
      for (const gone of Object.values(this.gone)) {
        gone.since = Math.max(AFTER, gone.broken?.rests ?? gone.coast?.shown ?? 0);
        if (gone.coast) this.sinks();
        if (gone.coast && gone.broken) gone.since = gone.fell + gone.broken.rests;
        if (gone.wreck) wreckAt(gone.wreck, AFTER);
      }
      this.tally();
    }
    this.rest();
    this.tell();
  }

  /** What the best score is kept under. */
  private get kept(): string {
    return this.start === "pad" ? "mission" : "mission-home";
  }

  /** The name that the path has for a stage. A rocket that was lost before its stages parted is all the first one's. */
  private idOf(craft: Craft): "ship" | "booster" {
    const { up } = this.flight!;
    return craft === "second" && !(up?.stage === 1 && (up.end === "broke" || up.end === "fell")) ? "ship" : "booster";
  }

  /** How long the whole rocket is, metres. */
  private get joined(): number {
    return this.rocket!.mate + this.rocket!.ship.height;
  }

  /** The first stage where it is now, for the view. */
  private hand(aspect: number, covered: (gap: number) => readonly [number, number]): ByHand {
    const { path, rocket, gone, bearing, readers, states } = this;
    const { way, home } = this.flight!;
    return firstStage({ path: path!, rocket: rocket!, way, home: home!, gone: gone.first, bearing, joined: this.launch ? this.joined : rocket!.booster.height, reader: readers.first, aspect, covered }, states.first);
  }

  private paint(now: number): void {
    const { nodes, view, flight, line, live, craft, spare } = this;
    this.frames++;
    nodes.stage.classList.toggle("flat", this.blind);
    nodes.stage.classList.toggle("ended", this.total !== null);
    this.write();
    const { clientWidth: width, clientHeight: height } = nodes.stage;
    if (!view || !flight || !line || !width || !height) return;
    view.resize(width, height);
    const { up, home } = flight;
    const small = width <= 640 || height <= 400;
    const [rises, over] = [this.rises, this.total !== null];
    // while both are one rocket the ground is near, and it moves evenly between two steps
    const t = secondsIn(flight) + (up ? (this.running && !home ? spare - STEP : 0) : this.gone.first.since);
    const shown = over && !this.shut ? ease(1, 2.4, this.since) : 0;
    // on a phone the numbers, the small picture and the advice lie over the top
    const low = home?.land && !rises ? 0 : 0.05 * (1 - shown);
    const right = rises ? -0.07 * (1 - shown) : 0;
    const aside = width <= 480 ? { x: right, y: 0.2 * shown - low, wide: 1 + 0.3 * shown + 4 * low } : { x: (-shown * Math.min(430, width * 0.6)) / (2 * width), y: 0, wide: 1 + 0.3 * shown };
    const covers = (gap: number) => [(small ? 80 : 56) / height, small ? (width <= 480 ? mix(0.04, 0.3, gap / (gap + 350)) : 0.04) : 0] as const;
    const first = rises ? null : this.looksAt("first", width / height, covers, t);
    const main = first ?? this.looksAt("second", width / height, covers, t);
    const { offsetLeft: x, offsetTop: y, offsetWidth, offsetHeight } = nodes.other;
    const box = { x, y, width: offsetWidth, height: offsetHeight };
    const inset: Small | undefined = nodes.other.hidden || !offsetWidth ? undefined : { looking: this.looksAt(craft === "first" ? "second" : "first", offsetWidth / offsetHeight, () => [0.12, 0], t), box };
    if (live && home) onPath(live.path.tracks.booster!, this.states.first, t);
    view.draw(line, t, 1, { ...main, aside }, now, inset);
    if (first) this.marks(first.hand!.shot!, width, height);
    else nodes.deck.hidden = nodes.lands.hidden = true;
  }

  /** What a picture of one of the two has to show. */
  private looksAt(craft: Craft, aspect: number, covered: (gap: number) => readonly [number, number], t: number): Looking {
    const reader = this.readers[craft];
    if (craft === "first") return { follow: this.base!.field.landing.craft, camera: "chase", reader: UNMOVED, hand: this.hand(aspect, covered) };
    const { broken, since, low, fell } = this.gone.second;
    const follow = this.idOf("second");
    if (low && !broken) return { follow, camera: "chase", reader, kept: false, hand: whole(craftAt(this.live!.path, follow, secondsOf(low), this.states.second), this.rocket![follow].height) };
    return { follow, camera: "chase", reader, kept: false, ...(broken && { hand: inPieces(craftAt(this.live!.path, follow, t, this.states.second), broken, since - fell) }) };
  }

  /** In the landing: a frame round the ship, which is small from high up, and where the stage comes down. */
  private marks(shot: Shot, width: number, height: number): void {
    const { deck, lands } = this.nodes;
    const { field } = this.base!;
    const { land, end } = this.flight!.home!;
    const [x, y, z] = land?.position ?? [0, 0, 0];
    const { stands, near } = field.landing;
    const top = (stands.kind === "deck" ? stands.deck : 0) - y;
    const gap = land && !end ? clearance(field, land) : 0;
    const frame = pin(deck, onPicture(shot, width / height, [-x, top, -z]), width, height, gap > 180);
    const at = pin(lands, onPicture(shot, width / height, [this.miss[0] - x, top, this.miss[1] - z]), width, height, gap > 12);
    apart(lands, at, frame, width);
    lands.classList.toggle("good", Math.hypot(...this.miss) <= near);
  }

  /** Where on the lever a part of full power is, percent of its height. */
  private leverOf(part: number): number {
    const { landing } = this.base!.field;
    const up = this.flight!.up;
    const rises = this.rises;
    const least = rises ? stageOf(this.launch!, up!).least.value! : leastOf(landing);
    return 100 * (part < least ? (part / least) * OFF : OFF + (rises ? (part - least) / (1 - least) : wayTo(landing, part)) * (1 - OFF));
  }

  /** The numbers and words of this moment, the stick or the dial, and the lever. */
  private write(): void {
    const { nodes, language, advice, flight, rises, done } = this;
    const { up, home } = flight!;
    const over = this.total !== null;
    this.counts(over);
    const speaks = this.running && this.hints === "on";
    set(nodes.advice, speaks ? advice.text : "");
    nodes.advice.classList.toggle("good", speaks && advice.good);
    nodes.advice.classList.toggle("urgent", speaks && advice.urgent);
    set(nodes.said, over || this.running ? "" : say(language, this.started ? "paused" : "ready"));
    nodes.hint.hidden = this.started;

    nodes.stick.hidden = done || rises;
    nodes.dial.hidden = done || !rises;
    nodes.lever.hidden = done;
    if (rises) this.leans(up!);
    else this.steers(home!);
    const power = done ? 0 : rises ? up!.power : home!.land ? home!.land.power : home!.fall.power;
    nodes.fire.style.height = `${this.leverOf(power).toFixed(1)}%`;
    nodes.hold.style.bottom = `${(this.lever * 100).toFixed(1)}%`;
    set(nodes.lever.firstElementChild!, `${say(language, "power")} ${powerText(power, language)}`);
    nodes.drop.hidden = done || !rises || home !== null;
    nodes.drop.classList.toggle("now", this.running && !nodes.drop.hidden && up!.left[0] <= 0);
    nodes.other.hidden = !this.view || !home || !nodes.score.hidden;
    nodes.centre.hidden = !this.view || over || Object.values(this.readers).every((one) => JSON.stringify(one) === JSON.stringify(UNMOVED));
    this.circle();
  }

  private counts(over: boolean): void {
    const { nodes, language, flight, rises } = this;
    const { up, home, way } = flight!;
    const { rows } = nodes;
    const { landing } = way.field;
    const land = rises ? null : home!.land;
    // the second stage's numbers go on while it falls
    const { broken, low: falls, since, fell } = this.gone.second;
    const seen = falls ?? up;
    const falling = rises && broken && !broken.down ? fallingAt(broken, since - fell) : null;
    set(rows.time[0], `${launchWords(language, "time")} ${launchWords(language, "clock", { n: this.clock })}`);
    set(rows.time[1], `T+${clockText(secondsIn(flight!))}`);
    set(rows.height[0], say(language, "height"));
    set(rows.height[1], metresText(falling ? (falling.speed ? falling.height : 0) : rises ? Math.max(0, upAt(seen!) - this.launch!.pad.height) : land ? Math.max(0, clearance(way.field, land)) : heightOf(home!.fall), language));
    set(rows.speed[0], launchWords(language, "speed"));
    set(rows.speed[1], paceText(falling ? falling.speed : rises ? groundSpeed(seen!) : land ? length(land.velocity) : speedOf(home!.fall), language));
    for (const key of ["high", "low"] as const) {
      for (const node of rows[key]) node.hidden = !rises;
      set(rows[key][0], launchWords(language, key));
    }
    if (rises) {
      const { high, low } = orbitOf(seen!);
      set(rows.high[1], pointText(Math.max(upAt(seen!), high), language));
      set(rows.low[1], pointText(low, language));
    }
    // in the landing the air no longer endangers it, and what counts is how it slides
    set(rows.strain[0], rises ? launchWords(language, "strain") : land ? say(language, "aside") : FALL[language].strain);
    const strain = rises ? (falls?.strain ?? (over ? up!.worst.strain : up!.strain)) : home!.fall.strain;
    set(nodes.strain, land ? paceText(Math.hypot(land.velocity[0], land.velocity[2]), language) : partText(strain));
    nodes.gauge.hidden = land !== null;
    nodes.bar.style.transform = `scaleX(${Math.min(1, strain).toFixed(3)})`;
    const [warn, bad] = rises ? [0.55, 0.75] : [0.75, 0.85];
    nodes.bar.className = strain > bad ? "bad" : strain > warn ? "warn" : "";
    const left = rises ? leftNow(up!) : land ? leftIn(landing, land) : Math.max(0, home!.fall.mass - landing.empty.value!);
    set(rows.left[0], say(language, "left"));
    set(rows.left[1], kiloText(left, language));
    rows.left[1].classList.toggle("low", rises ? left <= 0 : left < 1_000);
  }

  /** The dial of the nose, with a mark where the computer would have it. */
  private leans({ tilt }: Rising): void {
    const { nodes, language, mind } = this;
    const at = (angle: number): string => `rotate(${((Math.max(-DIAL, Math.min(DIAL, angle / RAD)) * 90) / DIAL).toFixed(1)}deg)`;
    nodes.needle.style.transform = at(tilt);
    nodes.wish.style.transform = at(mind.wish.tilt);
    const [asked] = this.push;
    nodes.dial.classList.toggle("back", asked < 0);
    nodes.dial.classList.toggle("over-to", asked > 0);
    set(nodes.dial.firstElementChild!, `${launchWords(language, "tilt")} ${Math.round(tilt / RAD)}°`);
    nodes.need.hidden = nodes.flip.hidden = true;
  }

  /** The stick, with a mark where the first stage comes down, and the button that turns it round. */
  private steers({ fall, land, end }: Home): void {
    const { nodes } = this;
    const { field } = this.base!;
    const { landing } = field;
    const [x, y] = this.push;
    nodes.knob.style.transform = `translate(${(x * 38).toFixed(1)}px, ${(-y * 38).toFixed(1)}px)`;
    const { right, away } = sidesFrom(this.bearing + 180);
    const [east, south] = this.miss;
    const off: Pair = land ? [east * right[0] + south * right[1], east * away[0] + south * away[1]] : this.miss;
    const metres = Math.hypot(...off);
    const dots = (EDGE * Math.log(1 + Math.min(FAR, metres) / NEAR)) / Math.log(1 + FAR / NEAR) / (metres || 1);
    nodes.mark.style.transform = `translate(${(off[0] * dots).toFixed(1)}px, ${(-off[1] * dots).toFixed(1)}px)`;
    nodes.mark.classList.toggle("good", metres < (land ? landing.near : 250));
    nodes.need.hidden = !land || end !== null;
    if (land) nodes.need.style.bottom = `${this.leverOf(Math.max(wanted(field, land), needed(field, land))).toFixed(1)}%`;
    nodes.flip.hidden = end !== null || land !== null || fall.round < 0.05;
    nodes.flip.classList.toggle("now", this.running && !fall.turns);
    nodes.flip.classList.toggle("done", fall.turns);
  }

  /** The way round the Earth of the stage that the reader flies: beside the picture on the way up, and in its place without WebGL. */
  private circle(): void {
    const { nodes: { round }, blind, rises, flight } = this;
    const { up, home } = flight!;
    round.hidden = !blind && !(rises && this.total === null);
    const size = round.clientWidth;
    const c = !round.hidden && size ? round.getContext("2d") : null;
    if (!c) return;
    const ratio = Math.min(2, globalThis.devicePixelRatio || 1);
    if (round.width !== size * ratio) round.width = round.height = size * ratio;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, size, size);
    drawOrbit(c, 0, 0, size, rises ? up! : (home!.fall as unknown as Rising), planOf().rocket.orbit.least);
  }

  private tally(): void {
    const { nodes, language, assist, flight, launch, base, total, record } = this;
    fillScore(nodes.score, { language, assist, help: HELP[assist], flight: flight!, launch, landing: base!.field.landing, total: total!, best: record ? null : (bestOf(this.kept, assist) ?? total!) });
    nodes.score.prepend(shutter(say(language, "shut"), () => {
      this.shut = nodes.score.hidden = true;
      nodes.stage.focus({ preventScroll: true });
      this.redraw();
    }));
  }

  /** Tells the page when something other than the flight's own numbers has changed. */
  private tell(): void {
    const { start, craft, assist, flight, total } = this;
    const detail: MissionState = { start, craft, assist, phase: !flight ? "loading" : total !== null ? "over" : this.running ? "flying" : this.started ? "paused" : "ready", first: flight?.home?.end ?? null, second: flight?.up?.end ?? null, score: total, best: bestOf(this.kept, assist) };
    const text = JSON.stringify(detail);
    if (text === this.told) return;
    this.told = text;
    this.dispatchEvent(new CustomEvent("uchusen-mission", { detail, bubbles: true, composed: true }));
  }
}

if (typeof customElements !== "undefined" && !customElements.get("uchusen-mission")) customElements.define("uchusen-mission", UchusenMission);
