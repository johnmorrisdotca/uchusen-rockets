// <uchusen-mission>: the first stage brought home by hand, from where the stages part to the deck of its ship. This file has the controls, the clock and the words. The scene is the flight view's, and loads with three.js when the element is on screen. It asks for no frames while it stands still, is off screen or is in a hidden tab.
import { type Fly as Falling, heightOf, noseOf, speedOf, timeOf, turnBack, type Way, wayOf, windOf } from "../entry/fly.ts";
import { powerAt as burnAt, courseOf, missOf } from "../entry/guide.ts";
import { busyAt, adviceAt as fallAdvice, reasonOf } from "../entry/judge.ts";
import { HOMEWARD } from "../entry/stages.ts";
import { endText, WORDS as FALL, adviceText as fallText, reasonText } from "../entry/words.ts";
import { metresToPlace, RAD } from "../flightpath/earth.ts";
import { craftAt, emptyState } from "../flightpath/state.ts";
import type { FlightPath } from "../flightpath/types.ts";
import { bestOf, keepBest } from "../land/best.ts";
import { onPicture, shotOf, sidesFrom, VIEWS } from "../land/camera.ts";
import { remainsOf, type Wreck, wreckAt, wreckOf } from "../land/crash.ts";
import { comesDown, needed, wanted } from "../land/fly.ts";
import { adviceAt, MEASURES, type Score, scoreOf } from "../land/judge.ts";
import { landingOf, leastOf, powerAt, wayTo } from "../land/landings.ts";
import { markOn, pin } from "../land/marks.ts";
import { clearance, fieldOf, leftIn, type Pair, restOf, turnOf, upTo } from "../land/places.ts";
import { loadWay } from "../land/way.ts";
import { adviceText, kiloText, type Language, measureText, metresText, paceText, powerText, say } from "../land/words.ts";
import { type Breakup, breakupOf, drift, lostAt, trail } from "../launch/breakup.ts";
import type { Fly as Rising } from "../launch/fly.ts";
import { clockText, say as launchWords, partText } from "../launch/words.ts";
import { length } from "../physics/vector.ts";
import { between, broadside, chase, moved, type Reader, type Shot, sideAt, sidesOf, UNMOVED } from "../replay/cameras.ts";
import { Pace, type Timeline, timelineOf } from "../replay/clock.ts";
import { bindHands } from "../replay/hands.ts";
import { openView } from "../replay/open.ts";
import { add, ease, frameAt, mix, outOf, turned, turnInto } from "../replay/place.ts";
import type { Rocket } from "../replay/vehicles.ts";
import type { ByHand, ReplayView, Small } from "../replay/view.ts";
import { type Ask, goOn, type Help, type Home, homeOf, THINKS } from "./home.ts";
import { CSS } from "./styles.ts";
import { WORDS } from "./words.ts";

/**
 * What the computer helps with on the way home: it holds the stage upright in its fall, it gives the power, both or neither. With both it also turns the stage round.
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
 *   const { phase, end, score } = (event as CustomEvent<MissionState>).detail;
 *   console.log(phase, end, score);
 * });
 * ```
 */
export interface MissionState {
  assist: MissionAssist;
  phase: "loading" | "ready" | "flying" | "paused" | "over";
  /** How the first stage ended: `landed`, or how it was lost. Null until then. */
  end: Home["end"];
  /** Out of 100, once it is over. */
  score: number | null;
  /** The best score with this help, in this browser. */
  best: number | null;
}

/** The part of the lever, from its lower end, where the engines are off, as on the hand landing's. */
const OFF = 0.14;
/** Seconds after the end that the score comes, and that the picture goes on. */
const [SCORE_AT, AFTER] = [{ landed: 1.6, lost: 4 }, 12] as const;
/** The mark on the stick is this many dots from its middle where the stage comes down so many metres beside its place, on a scale that grows by tens. */
const [EDGE, FAR, NEAR] = [44, 30_000, 25] as const;
const KEYS: Readonly<Record<string, Pair>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
const READS = ["time", "height", "speed", "strain", "left"] as const;

const Base = (typeof HTMLElement === "undefined" ? class {} : HTMLElement) as typeof HTMLElement;
const set = (node: Element, text: string): void => {
  if (node.textContent !== text) node.textContent = text;
};
const put = (into: Node, tag: string, className = "", text = ""): HTMLElement => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return into.appendChild(node);
};

/**
 * The `<uchusen-mission>` element: the first stage of a real flight brought home by hand in the browser, from where the stages part to the deck of its ship, with a score out of 100. T turns it round, W and S set the power, the arrow keys steer, P pauses and R starts again. A stick, a lever and a button on the picture do the same for a thumb or a mouse, and a drag on the picture turns the view.
 *
 * Attributes:
 *
 * - `assist`: `both` (the default), `upright`, `power` or `none`.
 * - `speed`: how many times faster than real it flies: `1`, `2`, `4` (the default) or `8`.
 * - `slow`: `on` (the default) brings the clock back to 1 shortly before there is something to do. `off` leaves it at `speed`. The landing is always flown at 1.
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
  static readonly observedAttributes = ["assist", "speed", "slow", "hints", "lang"];

  /** How many frames the element has drawn. */
  frames = 0;
  private path: FlightPath | null = null;
  private way: Way | null = null;
  private rocket: Rocket | null = null;
  private line: Timeline | null = null;
  private view: ReplayView | null = null;
  private home: Home | null = null;
  private was: Home | null = null;
  /** Where it comes down beside its place at its present course: to the right of its way and along it, or east and south in the landing. */
  private miss: Pair = [0, 0];
  private own = 0;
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
  private result: Score | null = null;
  private record = false;
  private wreck: Wreck | null = null;
  private broken: Breakup | null = null;
  private held = new Set<string>();
  private stick: Pair = [0, 0];
  private lever = 0;
  private turns = false;
  private reader: Reader = { ...UNMOVED };
  private other: Reader = { ...UNMOVED };
  private told = "";
  private state = emptyState();
  private watch: IntersectionObserver | null = null;
  private measure: ResizeObserver | null = null;
  private nodes!: Record<"stage" | "view" | "other" | "advice" | "stick" | "knob" | "mark" | "lever" | "fire" | "hold" | "need" | "flip" | "centre" | "hint" | "said" | "score" | "gauge" | "bar" | "strain" | "deck" | "lands", HTMLElement> & { rows: Record<(typeof READS)[number], readonly [HTMLElement, HTMLElement]> };

  connectedCallback(): void {
    if (!this.shadowRoot) this.build();
    this.watch = new IntersectionObserver((entries) => this.shows(entries.at(-1)!.isIntersecting));
    this.measure = new ResizeObserver(() => this.redraw());
    this.watch.observe(this);
    this.measure.observe(this.nodes.stage);
    document.addEventListener("visibilitychange", this.hides);
    if (!this.home) void this.load();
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
    if (name === "assist") this.reset();
    this.name();
    this.redraw();
  }

  get language(): Language {
    return (this.lang || this.closest("[lang]")?.getAttribute("lang") || "en").toLowerCase().startsWith("ja") ? "ja" : "en";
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
    const { home, way } = this;
    return !home || !way || home.land || (this.slow === "on" && busyAt(way, home.fall)) ? 1 : this.speed;
  }

  get playing(): boolean {
    return this.running;
  }

  /** The score out of 100, or null until it is over. */
  get score(): number | null {
    return this.home?.end ? (this.result?.total ?? 0) : null;
  }

  /** Draw calls and triangles of the last frame, and the geometries and textures in memory. */
  get cost(): { calls: number; triangles: number; geometries: number; textures: number } {
    return this.view?.drawn ?? { calls: 0, triangles: 0, geometries: 0, textures: 0 };
  }

  /** Starts, or goes on after a pause. When it is over it starts again. The keys work from then on. */
  play(): void {
    if (!this.home || !this.awake) return;
    if (this.home.end) this.reset();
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

  /** Goes back to where the stages part and flies at once. */
  restart(): void {
    this.reset();
    this.play();
  }

  /** Turns both views back to their craft. */
  centre(): void {
    this.reader = { ...UNMOVED };
    this.other = { ...UNMOVED };
    this.redraw();
  }

  private rest(): void {
    this.held.clear();
    this.stick = [0, 0];
  }

  private reset(): void {
    this.rest();
    this.running = this.started = this.record = this.turns = false;
    this.result = this.wreck = this.broken = null;
    this.spare = this.since = this.lever = this.own = 0;
    if (this.way && this.path) {
      this.home = this.was = homeOf(this.way, this.path);
      this.think();
    }
    this.nodes.score.hidden = true;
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
    const [deck, lands] = [markOn(stage, "deck"), markOn(stage, "lands")];
    deck.hidden = lands.hidden = true;
    const read = put(stage, "dl", "over read");
    const rows = Object.fromEntries(READS.map((key) => [key, [put(read, "dt"), put(read, "dd", key === "height" || key === "speed" ? "big" : "")]])) as unknown as (typeof this.nodes)["rows"];
    const strain = put(rows.strain[1], "span");
    const gauge = put(rows.strain[1], "span", "bar");
    const bar = put(gauge, "i");
    const [advice, said] = ["advice", "said"].map((name) => put(stage, "p", `over ${name}`)) as [HTMLElement, HTMLElement];
    for (const node of [advice, said]) node.setAttribute("role", "status");
    const [stick, lever, flip] = ["stick", "lever", "flip"].map((name) => {
      const pad = put(stage, "div", `pad ${name}`);
      pad.setAttribute("aria-hidden", "true");
      put(pad, "p");
      return pad;
    }) as [HTMLElement, HTMLElement, HTMLElement];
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
    this.nodes = { stage, view, other, advice, stick, knob, mark, lever, fire, hold, need, flip, centre, hint, said, score, gauge, bar, strain, deck, lands, rows };
    this.hands();
    this.name();
  }

  /** The keys; the stick, the lever and the button; and a drag on either picture to look round. */
  private hands(): void {
    const { stage, view, other, stick, lever, flip, centre } = this.nodes;
    const acts: Readonly<Record<string, () => void>> = { KeyP: () => (this.running ? this.pause() : this.play()), KeyR: () => this.restart(), KeyT: () => this.asks() };
    stage.addEventListener("keydown", (event) => {
      const { code } = event;
      if (event.target !== stage || event.altKey || event.ctrlKey || event.metaKey || !(code in acts || code in KEYS || code === "KeyW" || code === "KeyS")) return;
      event.preventDefault();
      if (!event.repeat) (acts[code] ?? (() => this.held.add(code)))();
      this.redraw();
    });
    stage.addEventListener("keyup", (event) => this.held.delete(event.code));
    stage.addEventListener("blur", () => this.held.clear());
    for (const [node, which] of [[view, "reader"], [other, "other"]] as const) {
      bindHands(node, {
        reader: () => this[which],
        focal: () => this.view?.focal[which === "reader" ? 0 : 1] ?? 900,
        look: (change) => {
          this[which] = { ...this[which], ...change };
          this.redraw();
        },
        centre: () => {
          this[which] = { ...UNMOVED };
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
    pressed(flip, () => this.asks());
    centre.addEventListener("click", () => {
      this.centre();
      stage.focus({ preventScroll: true });
    });
  }

  private asks(): void {
    if (this.running) this.turns = true;
  }

  private words(key: keyof (typeof WORDS)["en"]): string {
    return WORDS[this.language][key];
  }

  /** The words that stay, in the element's language. */
  private name(): void {
    const { nodes, language } = this;
    nodes.stage.setAttribute("aria-label", this.words("game"));
    set(nodes.hint, this.words("keys"));
    set(nodes.centre, this.words("centre"));
    set(nodes.other.firstElementChild!, this.words("other"));
    set(nodes.stick.firstElementChild!, say(language, "steer"));
    set(nodes.need, say(language, "needs"));
    set(nodes.deck.lastElementChild!, say(language, "middle"));
    set(nodes.lands.lastElementChild!, say(language, "lands"));
    set(nodes.flip.firstElementChild!, FALL[language].turn);
    if (this.home) this.think();
    if (!nodes.score.hidden) this.tally();
  }

  private async load(): Promise<void> {
    const turn = ++this.turn;
    set(this.nodes.said, this.words("loading"));
    try {
      const [stage] = HOMEWARD;
      const landing = landingOf(stage.landing);
      const [path, rocket] = await loadWay(landing);
      if (turn !== this.turn) return;
      const deck = broadside(sideAt(sidesOf(path, landing.craft), path.tracks[landing.craft]!.t.at(-1)!));
      [this.path, this.rocket, this.line] = [path, rocket, timelineOf(path, landing.craft)];
      this.way = wayOf(stage, fieldOf(landing, path, [Math.cos(deck), -Math.sin(deck)]), path);
      this.reset();
      void this.open();
    } catch {
      if (turn === this.turn) set(this.nodes.said, this.words("failed"));
    }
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
      view.show(this.path, this.rocket!);
    }
    this.redraw();
    this.tell();
  }

  private redraw(): void {
    if (this.frame || !this.home || !this.awake) return;
    this.last = 0;
    this.frame = requestAnimationFrame(this.tick);
  }

  private get moving(): boolean {
    return this.running || (Boolean(this.home?.end) && this.since < AFTER);
  }

  private tick = (now: number): void => {
    this.frame = 0;
    if (!this.home || !this.awake) return;
    const passed = this.moving && this.last ? now - this.last : 0;
    if (passed && passed < this.pace.least) {
      this.frame = requestAnimationFrame(this.tick);
      return;
    }
    if (passed) {
      const seconds = Math.min(0.1, passed / 1000);
      if (this.running) this.pass(seconds * this.clock);
      else {
        this.since += seconds;
        if (this.wreck) wreckAt(this.wreck, this.since);
        if (this.nodes.score.hidden && this.since >= SCORE_AT[this.home.end === "landed" ? "landed" : "lost"]) this.tally();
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
    const track = this.path!.tracks[this.way!.field.landing.craft]!;
    return craftAt(this.path!, this.way!.field.landing.craft, track.t.at(-1)! - this.way!.field.landing.from).heading!;
  }

  private get ask(): Ask {
    const [x, y] = this.push;
    const { landing } = this.way!.field;
    const { right, away } = sidesFrom(this.bearing + 180);
    return { steer: this.home!.land ? [x * right[0] + y * away[0], x * right[1] + y * away[1]] : [x, y], power: this.lever < OFF ? 0 : powerAt(landing, (this.lever - OFF) / (1 - OFF)), turn: this.turns };
  }

  /** Flies on by so many seconds, in even steps. */
  private pass(seconds: number): void {
    const step = 1 / 30;
    this.spare += seconds;
    while (this.spare >= step && !this.home!.end) {
      this.spare -= step;
      this.lever = Math.min(1, Math.max(0, this.lever + ((Number(this.held.has("KeyW")) - Number(this.held.has("KeyS"))) * step) / this.clock));
      this.was = this.home!;
      this.home = goOn(this.way!, this.path!, this.was, this.ask, HELP[this.assist], this.own);
      const steps = this.home.land?.n ?? this.home.fall.n;
      if (steps % THINKS === 0) this.think();
      if (this.home.end) this.finish();
    }
  }

  /** Where it comes down, what the computer would burn, and what to say. */
  private think(): void {
    const { way, home, language } = this;
    const { fall, land } = home!;
    if (land) {
      this.miss = comesDown(way!.field, land, !HELP[this.assist].upright);
      const said = adviceAt(way!.field, land, this.miss, sidesFrom(this.bearing + 180), HELP[this.assist]);
      this.advice = { text: adviceText(said, language), good: said.say === "good", urgent: ["fast", "light", "out"].includes(said.say) };
      return;
    }
    const { lands, strain } = courseOf(way!, fall);
    this.miss = missOf(way!, fall, lands);
    this.own = burnAt(way!, fall, this.miss, strain);
    const said = fallAdvice(way!, fall, this.miss);
    this.advice = { text: fallText(said, language), good: ["good", "wait", "turns"].includes(said.say), urgent: ["light", "stop", "hot", "push", "bend"].includes(said.say) };
  }

  private finish(): void {
    const { field } = this.way!;
    const { land } = this.home!;
    this.running = false;
    const { height: tall, radius } = this.rocket![field.landing.craft];
    if (!land) {
      const { fall } = this.home!;
      const t = timeOf(this.way!, fall);
      this.hand(1, false, 1, 1);
      const { latitude, longitude, turn } = this.state;
      const left = [Math.max(0, fall.mass - field.landing.empty.value!), 0] as const;
      this.broken = breakupOf({ ...fall, stage: 1, left, end: "broke" } as unknown as Rising, t, frameAt(latitude, longitude, 0), { tall, radius, pivot: field.pivot, turn: [...turn] });
    }
    if (land) {
      this.result = scoreOf(land.touch!, field.landing);
      this.record = keepBest("mission", this.assist, this.result.total);
      if (this.result.loss) this.wreck = wreckOf(field, this.was!.land!, land, this.result.loss, { tall, radius });
    }
    if (globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      this.since = AFTER;
      if (this.wreck) wreckAt(this.wreck, this.since);
      this.tally();
    }
    this.rest();
    this.tell();
  }

  /** Seconds after liftoff. */
  private get time(): number {
    return timeOf(this.way!, this.home!.fall) + (this.home!.land?.n ?? 0) / 60 + this.since;
  }

  /** The craft where it is now, for the view: how it moves is written into the state. */
  private hand(aspect: number, small: boolean, width: number, height: number): ByHand {
    const { way, state, wreck } = this;
    const { fall, land, end } = this.home!;
    const { field } = way!;
    const { landing, home, pivot, stood } = field;
    const t = timeOf(way!, fall);
    const { height: tall } = this.rocket![landing.craft];
    const side = sideAt(sidesOf(this.path!, landing.craft), this.time);
    const falls = (fly: Falling) => {
      const at = turnBack(fly.position, t);
      const [latitude, longitude, high] = metresToPlace(at);
      const here = frameAt(latitude / RAD, longitude / RAD, high);
      const [u, climb, v] = turnInto(here, turnBack(windOf(fly.position, fly.velocity), t));
      const nose = turnInto(here, turnBack(noseOf(fly), t));
      Object.assign(state, { t, latitude: latitude / RAD, longitude: longitude / RAD, height: high, base: high - pivot * nose[1], speed: speedOf(fly), climb, heading: (Math.atan2(u, -v) / RAD + 360) % 360, turn: upTo(nose, stood), engines: fly.power > 0 && !end ? way!.stage.engines.value! : 0, phase: "flying" });
      return { here, shot: chase({ state, length: tall, middle: tall / 2 - pivot }, side, 0, aspect) };
    };
    const pose = { finsOut: ease(way!.parted, way!.parted + 12, this.time), fins: 0, legs: 0 };
    const none = { arms: 0, dust: null, legs: null, lost: null };
    if (!land) {
      const { here, shot } = falls(fall);
      const { broken } = this;
      if (broken) {
        // what is left flies on, and the camera with it
        const gone = add(drift(broken, this.since), trail(broken, this.since), 0.5);
        Object.assign(state, { t: this.time, latitude: state.latitude - gone[2] / 111_000, longitude: state.longitude + gone[0] / (111_000 * Math.cos(state.latitude * RAD)), height: state.height + gone[1], base: state.base + gone[1] });
        const back = 1 + 1.5 * ease(0, 1.2, this.since);
        const wide = { ...shot, eye: add(shot.look, add(shot.eye, shot.look, -1), back) };
        return { state, pose, shot: moved(wide, this.reader, here), ...none, lost: lostAt(broken, this.since) };
      }
      return { state, pose: { ...pose, fins: [1, -1, 1, -1].map((one, i) => one * 90 * fall.lean[i % 2]!) }, shot: moved(shot, this.reader, here), ...none };
    }
    const far = falls(fall).shot;
    const left = wreck && remainsOf(wreck, field, this.since);
    const settled = end === "landed" ? ease(0, 0.7, this.since) : 0;
    const lean = land.lean.map((one) => mix(one, 0, settled)) as unknown as Pair;
    const position = left ? left.at : ([land.position[0], mix(land.position[1], restOf(field), settled), land.position[2]] as const);
    const turn = left ? left.turn : turnOf(field, { lean, lie: 0 });
    const nose = turned(turn, [0, 1, 0]);
    const [latitude, longitude, high] = metresToPlace(outOf(home, position));
    const [u, climb, v] = end ? [0, 0, 0] : land.velocity;
    Object.assign(state, { t: this.time, latitude: latitude / RAD, longitude: longitude / RAD, height: high, base: high - pivot * nose[1], speed: Math.hypot(u, climb, v), climb, heading: null, turn, engines: land.power > 0 && !end ? 1 : 0 });
    const here = frameAt(latitude / RAD, longitude / RAD, high);
    const gap = Math.max(0, clearance(field, { ...land, position, lean }));
    const foot = small ? (width <= 480 ? mix(0.04, 0.3, gap / (gap + 350)) : 0.04) : 0;
    const near: Shot = shotOf({ at: position, nose, gap, view: VIEWS.deck, length: tall, pivot, side: this.bearing + 180, aspect, covered: [(small ? 80 : 56) / height, foot], aside: 0 });
    const s = ease(0, 240, land.n);
    return { state, pose: { ...pose, legs: ease(190, 70, gap), fins: [1, -1, 1, -1].map((one, i) => one * 60 * land.swing[i % 2]!) }, shot: moved(s < 1 ? between(near, far, 1 - s) : near, this.reader, here), ...none, legs: wreck?.legs.length ? wreck.legs.map(({ out }) => out) : null, lost: left && left.lost };
  }

  private paint(now: number): void {
    const { nodes, view, home, way, line } = this;
    this.frames++;
    nodes.stage.classList.toggle("flat", this.blind);
    this.write();
    const { clientWidth: width, clientHeight: height } = nodes.stage;
    if (!view || !way || !line || !width || !height) return;
    view.resize(width, height);
    const small = width <= 640 || height <= 400;
    const hand = this.hand(width / height, small, width, height);
    // the second stage goes its own real way in the small picture, for as long as the flight's path has it
    const { offsetLeft: x, offsetTop: y, offsetWidth, offsetHeight } = nodes.other;
    const inset: Small | undefined = nodes.other.hidden || !offsetWidth ? undefined : { looking: { follow: "ship", camera: "chase", reader: this.other }, box: { x, y, width: offsetWidth, height: offsetHeight } };
    const shown = home!.end ? ease(1, 2.4, this.since) : 0;
    // on a phone the numbers, the small picture and the advice lie over the top
    const low = home!.land ? 0 : 0.05 * (1 - shown);
    const aside = width <= 480 ? { x: 0, y: 0.2 * shown - low, wide: 1 + 0.3 * shown + 4 * low } : { x: (-shown * Math.min(430, width * 0.6)) / (2 * width), y: 0, wide: 1 + 0.3 * shown };
    view.draw(line, this.time, 1, { follow: way.field.landing.craft, camera: "chase", reader: UNMOVED, hand, aside }, now, inset);
    this.marks(hand.shot!, width, height);
  }

  /** In the landing: a frame round the ship, which is small from high up, and where the stage comes down. */
  private marks(shot: Shot, width: number, height: number): void {
    const { deck, lands } = this.nodes;
    const { field } = this.way!;
    const { land, end } = this.home!;
    const [x, y, z] = land?.position ?? [0, 0, 0];
    const { stands, near } = field.landing;
    const top = (stands.kind === "deck" ? stands.deck : 0) - y;
    const gap = land && !end ? clearance(field, land) : 0;
    pin(deck, onPicture(shot, width / height, [-x, top, -z]), width, height, gap > 180);
    pin(lands, onPicture(shot, width / height, [this.miss[0] - x, top, this.miss[1] - z]), width, height, gap > 12);
    lands.classList.toggle("good", Math.hypot(...this.miss) <= near);
  }

  /** The numbers and words of this moment, the stick and the lever. */
  private write(): void {
    const { nodes, language, way, advice } = this;
    const { fall, land, end } = this.home!;
    const { landing } = way!.field;
    const { rows } = nodes;
    const over = end !== null;
    set(rows.time[0], `${launchWords(language, "time")} ${launchWords(language, "clock", { n: this.clock })}`);
    set(rows.time[1], `T+${clockText(this.time - this.since)}`);
    set(rows.height[0], say(language, "height"));
    set(rows.height[1], metresText(land ? Math.max(0, clearance(way!.field, land)) : heightOf(fall), language));
    set(rows.speed[0], launchWords(language, "speed"));
    set(rows.speed[1], paceText(land ? length(land.velocity) : speedOf(fall), language));
    // in the landing the air no longer endangers it, and what counts is how it slides
    set(rows.strain[0], land ? say(language, "aside") : FALL[language].strain);
    const { strain } = fall;
    set(nodes.strain, land ? paceText(Math.hypot(land.velocity[0], land.velocity[2]), language) : partText(strain));
    nodes.gauge.hidden = land !== null;
    nodes.bar.style.transform = `scaleX(${Math.min(1, strain).toFixed(3)})`;
    nodes.bar.className = strain > 0.85 ? "bad" : strain > 0.75 ? "warn" : "";
    const left = land ? leftIn(landing, land) : Math.max(0, fall.mass - landing.empty.value!);
    set(rows.left[0], say(language, "left"));
    set(rows.left[1], kiloText(left, language));
    rows.left[1].classList.toggle("low", left < 1_000);
    const speaks = this.running && this.hints === "on";
    set(nodes.advice, speaks ? advice.text : "");
    nodes.advice.classList.toggle("good", speaks && advice.good);
    nodes.advice.classList.toggle("urgent", speaks && advice.urgent);
    set(nodes.said, over || this.running ? "" : say(language, this.started ? "paused" : "ready"));
    nodes.hint.hidden = this.started;

    const [x, y] = this.push;
    nodes.knob.style.transform = `translate(${(x * 38).toFixed(1)}px, ${(-y * 38).toFixed(1)}px)`;
    const { right, away } = sidesFrom(this.bearing + 180);
    const [east, south] = this.miss;
    const off: Pair = land ? [east * right[0] + south * right[1], east * away[0] + south * away[1]] : this.miss;
    const metres = Math.hypot(...off);
    const dots = (EDGE * Math.log(1 + Math.min(FAR, metres) / NEAR)) / Math.log(1 + FAR / NEAR) / (metres || 1);
    nodes.mark.style.transform = `translate(${(off[0] * dots).toFixed(1)}px, ${(-off[1] * dots).toFixed(1)}px)`;
    nodes.mark.classList.toggle("good", metres < (land ? landing.near : 250));
    const least = leastOf(landing);
    const power = land ? land.power : fall.power;
    const onLever = (part: number): number => 100 * (part < least ? (part / least) * OFF : OFF + wayTo(landing, part) * (1 - OFF));
    nodes.fire.style.height = `${onLever(over ? 0 : power).toFixed(1)}%`;
    nodes.hold.style.bottom = `${(this.lever * 100).toFixed(1)}%`;
    nodes.need.hidden = !land || over;
    if (land) nodes.need.style.bottom = `${onLever(Math.max(wanted(way!.field, land), needed(way!.field, land))).toFixed(1)}%`;
    set(nodes.lever.firstElementChild!, `${say(language, "power")} ${powerText(over ? 0 : power, language)}`);
    for (const pad of [nodes.stick, nodes.lever]) pad.hidden = over;
    nodes.flip.hidden = over || land !== null || fall.round < 0.05;
    nodes.flip.classList.toggle("now", this.running && !fall.turns);
    nodes.flip.classList.toggle("done", fall.turns);
    nodes.other.hidden = !this.view || !nodes.score.hidden;
    nodes.centre.hidden = !this.view || over || [this.reader, this.other].every((one) => JSON.stringify(one) === JSON.stringify(UNMOVED));
  }

  /** The score, or what went wrong and what to try. */
  private tally(): void {
    const { nodes, language, result, assist, way } = this;
    const { fall, land, end } = this.home!;
    const box = nodes.score;
    box.replaceChildren();
    const early = land ? null : (end as "hot" | "broke" | "bent");
    const title = early ? endText(early, language) : say(language, end as Exclude<typeof end, null | "hot" | "broke" | "bent" | "struck">);
    put(box, "h2", "", title);
    box.setAttribute("aria-label", title);
    const helped = say(language, "assist", { name: say(language, ({ both: "both", upright: "upright", power: "helped", none: "none" } as const)[assist]) });
    if (early) {
      const reason = reasonOf(way!, fall);
      if (reason) put(box, "p", "why", reasonText(reason, language));
      put(box, "p", "note", helped);
    } else if (result && land) {
      const { landing } = way!.field;
      const best = bestOf("mission", assist);
      put(box, "p", "total", say(language, "of", { n: result.total }));
      put(box, "p", "how", [helped, this.record ? say(language, "first") : say(language, "best", { n: best ?? result.total })].join(language === "ja" ? "　" : ". "));
      const body = put(put(box, "table"), "tbody");
      for (const key of MEASURES) {
        const row = put(body, "tr");
        put(row, "th", "", say(language, `row-${key}`)).setAttribute("scope", "row");
        put(row, "td", "", measureText(key, land.touch![key], language));
        put(row, "td", "", `${result.points[key]} / ${landing.points[key].most}`);
      }
    }
    box.hidden = false;
  }

  /** Tells the page when something other than the flight's own numbers has changed. */
  private tell(): void {
    const { assist, home } = this;
    const detail: MissionState = { assist, phase: !home ? "loading" : home.end ? "over" : this.running ? "flying" : this.started ? "paused" : "ready", end: home?.end ?? null, score: this.score, best: bestOf("mission", assist) };
    const text = JSON.stringify(detail);
    if (text === this.told) return;
    this.told = text;
    this.dispatchEvent(new CustomEvent("uchusen-mission", { detail, bubbles: true, composed: true }));
  }
}

if (typeof customElements !== "undefined" && !customElements.get("uchusen-mission")) customElements.define("uchusen-mission", UchusenMission);
