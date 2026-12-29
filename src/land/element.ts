// <uchusen-land>: the last part of a real landing, flown by hand, with a score. This file has the controls, the clock and the words. The scene is the flight view's, and loads with three.js when the element is on screen. It asks for no frames while it stands still, is off screen or is in a hidden tab.
import type { ShipId } from "../data/decks.ts";
import { metresToPlace, RAD } from "../flightpath/earth.ts";
import { emptyState } from "../flightpath/state.ts";
import type { FlightPath } from "../flightpath/types.ts";
import type { MoonView } from "../moon/view.ts";
import type { Vec3 } from "../physics/vector.ts";
import { POSE_LIMITS, type RocketPose } from "../pose.ts";
import { broadside, type Shot, sideAt, sidesOf, UNMOVED } from "../replay/cameras.ts";
import { Pace, type Timeline, timelineOf } from "../replay/clock.ts";
import { assetsOf, openView } from "../replay/open.ts";
import { poseAt } from "../replay/pose.ts";
import { shotBehind } from "../moon/shot.ts";
import { add, ease, type Frame, frameAt, mix, outOf, sizeOf, turned } from "../replay/place.ts";
import type { Ground } from "../moon/ground.ts";
import type { Rocket } from "../replay/vehicles.ts";
import type { ByHand, ReplayView } from "../replay/view.ts";
import { enough, type Log, type Look, lookBack, lookText } from "./back.ts";
import { bestOf, keepBest } from "./best.ts";
import { onPicture, shotOf, sidesFrom, VIEWS } from "./camera.ts";
import { remainsOf, type Wreck, wreckAt, wreckOf } from "./crash.ts";
import { advance, begin, comesDown, type Fly, type Help, type Input, STANDS, STEP, wanted } from "./fly.ts";
import { shutter } from "./shut.ts";
import { type Advice, adviceAt, countsFor, type Loss, MEASURES, type Score, type Sides, SPARE, scoreOf } from "./judge.ts";
import { type Deck, type Landing, type LandingId, landingOf, leastOf, placeOf, powerAt, shipsOf, wayTo } from "./landings.ts";
import { apart, markOn, pin } from "./marks.ts";
import { awayFromTower, clearance, closedAt, type Field, fieldOf, leftIn, noseOf, type Open, onShip, restOf, standsAt, type Touch, tiltOf, turnOf } from "./places.ts";
import type { Plain } from "./plain.ts";
import { type Approach, approachOf, flyHome, handover, RETURN } from "./return.ts";
import { CSS } from "./styles.ts";
import { loadWay } from "./way.ts";
import { adviceText, burnText, degreesText, kiloText, type Language, measureText, metresText, paceText, powerText, say, sayAt, secondsText, type WordKey } from "./words.ts";

/**
 * What the computer helps with in a landing flown by hand: it holds the craft upright, it gives the power to stop in time, both or neither.
 *
 * @example
 * ```ts no-run
 * import type { Assist } from "@johnmorrisdotca/uchusen-rockets/land";
 *
 * const assist: Assist = "upright";
 * document.querySelector("uchusen-land")?.setAttribute("assist", assist);
 * ```
 */
export type Assist = "both" | "upright" | "power" | "none";

const HELP: Readonly<Record<Assist, Help>> = { both: { upright: true, power: true }, upright: { upright: true, power: false }, power: { upright: false, power: true }, none: { upright: false, power: false } };
const ASSIST_WORDS: Readonly<Record<Assist, WordKey>> = { both: "both", upright: "upright", power: "helped", none: "none" };

/**
 * The `detail` of a `uchusen-land` event, which the element dispatches when a landing is ready, starts, pauses or is over.
 *
 * @example
 * ```ts no-run
 * import type { LandState } from "@johnmorrisdotca/uchusen-rockets/land";
 *
 * document.querySelector("uchusen-land")?.addEventListener("uchusen-land", (event) => {
 *   const { phase, score, best } = (event as CustomEvent<LandState>).detail;
 *   console.log(phase, score, best);
 * });
 * ```
 */
export interface LandState {
  landing: string;
  /** The ship that it lands on, or null at a tower and on the Moon. */
  ship: string | null;
  assist: Assist;
  phase: "loading" | "ready" | "flying" | "paused" | "over";
  /** Out of 100, once it is over. */
  score: number | null;
  /** The best score of this landing on this ship with this help, in this browser. */
  best: number | null;
  /** It was started again from a look back, so its score is not kept as a best one. */
  retried: boolean;
  /** What was measured when it came down, once it is over, and how it was lost, or null. */
  touch: Touch | null;
  loss: Loss | null;
}

/** A landing of the page's own: its record, and the path that it starts on with the rocket that is drawn. */
export interface Given {
  landing: Landing;
  load(): Promise<readonly [FlightPath, Rocket]>;
}

/** The part of the lever, from its lower end, where the engine is off. */
const OFF = 0.14;
/** How far down the engines first blow up dust or spray, metres still to go, and how wide and thick it is: on a deck, and on the ground far under the arms of a tower. */
const DUST = { deck: { from: 45, wide: 40, thick: 0.3 }, tower: { from: 90, wide: 85, thick: 0.42 } } as const;
/** Seconds after the end that the score comes. */
const SCORE_AT = 1.6;
/** The score of a lost craft waits until so many seconds after its first fire or splash, or so many after the touchdown. */
const [SEEN, LATEST] = [2.2, 7];
/** Seconds the picture goes on after the score, for the smoke. */
const AFTER = { landed: 4.4, lost: 8 } as const;
/** A new try begins so many seconds before the last moment from which a lost craft could be saved. This package's own choice: at the moment itself no hand is quick enough. */
const LEAD = 3;
/** The look back works for so many milliseconds at a time while the picture moves, for so many once it stands, and rests for so many in between. */
const [WORK, MORE, REST] = [4, 12, 12];
/** How far to the side of the arms' own line the camera stands in front of a tower, degrees, so that the tower is not behind the craft. A ship is seen from its side, where its flip shows best. */
const BESIDE = { booster: 24, ship: 62 } as const;
/** How far the arms swing in the flight view itself, degrees. */
const SWING = 14;
const STEERING: Readonly<Record<string, readonly [number, number]>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

const make = (tag: string, text: string, className = ""): HTMLElement => {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
};

const set = (node: HTMLElement, text: string): void => {
  if (node.textContent !== text) node.textContent = text;
};

const Base = (typeof HTMLElement === "undefined" ? class {} : HTMLElement) as typeof HTMLElement;

/**
 * The `<uchusen-land>` element: the last part of a real landing, flown by hand in the browser, with a score out of 100. The arrow keys steer, W and S set the power, F stands up a ship that falls lying flat. P pauses and R starts again. A stick, a lever and a button on the picture do the same for a thumb or a mouse. After a loss it looks back for the last moment from which the craft could still be saved, and a button starts again from there. Without WebGL it is flown on two flat pictures.
 *
 * Attributes:
 *
 * - `landing`: which landing. `falcon-9` is the first stage of a real flight, onto a drone ship. `super-heavy` is the booster of the fifth Starship flight, into the arms of the launch tower. `starship` is the ship of the sixteenth, which falls lying flat, stands up and comes down into the arms. `new-glenn` is the first stage of the second New Glenn, onto the barge Jacklyn. `apollo-11` is the lunar module Eagle, onto the Moon.
 * - `ship`: the ship that `falcon-9` lands on. `ocisly` (the default) is Of Course I Still Love You, `jrti` Just Read the Instructions, `asog` A Shortfall of Gravitas and `jrti-2015` the first Just Read the Instructions, of 2015. Each has its own deck.
 * - `assist`: `both` (the default), `upright`, `power` or `none`.
 * - `lang`: `en` or `ja`.
 * - `assets`: the folder with this package's assets.
 * - `earth-texture`: a folder with `day-2048.webp`, `night-2048.webp` and `clouds-2048.webp`. Without it the Earth has flat land and sea colours.
 *
 * @example
 * ```ts no-run
 * import type { UchusenLand } from "@johnmorrisdotca/uchusen-rockets/land";
 *
 * const land = document.createElement("uchusen-land") as UchusenLand;
 * land.setAttribute("assist", "upright");
 * document.body.append(land);
 * land.play();
 * ```
 */
export class UchusenLand extends Base {
  static readonly observedAttributes = ["landing", "ship", "assist", "lang"];

  /** How many frames the element has drawn. */
  frames = 0;
  private own: Given | null = null;
  private path: FlightPath | null = null;
  private rocket: Rocket | null = null;
  private line: Timeline | null = null;
  /** The ground of a landing on the Moon, in place of a path. */
  private ground: Ground | null = null;
  private first: Fly | null = null;
  private approach: Approach | null = null;
  /** The hull that is drawn: how high it is and half its width, metres. */
  private hull = { height: 1, radius: 1 };
  private field: Field | null = null;
  private sides: Sides = sidesFrom(0);
  private side = 0;
  private fly: Fly | null = null;
  private was: Fly | null = null;
  private lands: readonly [number, number] = [0, 0];
  private advice: Advice | null = null;
  private wanted = { say: "", steps: 0 };
  private view: ReplayView | MoonView | Plain | null = null;
  private making = false;
  private losses = 0;
  private running = false;
  private started = false;
  private frame = 0;
  private last = 0;
  private spare = 0;
  private since = 0;
  private pace = new Pace();
  private result: Score | null = null;
  private record = false;
  private dust: { from: number; until: number | null; at: Frame } | null = null;
  private seen = false;
  private watch: IntersectionObserver | null = null;
  private measure: ResizeObserver | null = null;
  private turn = 0;
  private keys = new Set<string>();
  private stick: readonly [number, number] = [0, 0];
  /** How far up the lever is, 0 to 1. */
  private lever = 0;
  /** The reader has asked for the flip. */
  private stand = false;
  /** Every step so far, and where the lever was at each. */
  private log: Log = { flies: [], inputs: [], help: HELP.both };
  private levers: number[] = [];
  /** The propellant left as a part of what the way down still needs. */
  private spares = Number.POSITIVE_INFINITY;
  private wreck: Wreck | null = null;
  /** What the look back has found: nothing yet while it is looking. */
  private look: Look | null | undefined;
  private looking: ReturnType<typeof setTimeout> | undefined;
  private scoreAt = SCORE_AT;
  /** The card with the score was taken off the picture. */
  private shut = false;
  private retried = false;
  private told = "";
  private state = emptyState();
  private nodes!: Record<"stage" | "read" | "advice" | "deck" | "lands" | "stick" | "knob" | "lever" | "flip" | "fire" | "hold" | "need" | "hint" | "said" | "score", HTMLElement> & { numbers: Record<"height" | "down" | "aside" | "tilt" | "left", readonly [HTMLElement, HTMLElement]> };

  connectedCallback(): void {
    if (!this.shadowRoot) this.build();
    this.watch = new IntersectionObserver(([entry]) => {
      this.seen = Boolean(entry?.isIntersecting);
      if (this.seen) void this.open();
      else this.pause();
      this.redraw();
    });
    this.watch.observe(this);
    this.measure = new ResizeObserver(() => this.redraw());
    this.measure.observe(this.nodes.stage);
    document.addEventListener("visibilitychange", this.away);
    void this.fetch();
  }

  disconnectedCallback(): void {
    this.turn++;
    clearTimeout(this.looking);
    this.pause();
    this.watch?.disconnect();
    this.measure?.disconnect();
    document.removeEventListener("visibilitychange", this.away);
    this.drop();
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private drop(): void {
    this.view?.dispose();
    this.view = null;
    this.making = false;
  }

  attributeChangedCallback(name: string, before: string | null, after: string | null): void {
    if (!this.shadowRoot || before === after) return;
    if (name === "landing" || (name === "ship" && this.ship)) void this.fetch();
    else {
      this.name();
      if (name === "assist") this.reset();
      else this.redraw();
    }
  }

  get language(): Language {
    return (this.getAttribute("lang") ?? this.closest("[lang]")?.getAttribute("lang") ?? "en").toLowerCase().startsWith("ja") ? "ja" : "en";
  }

  get landing(): LandingId {
    return landingOf(this.getAttribute("landing")).id as LandingId;
  }

  /** A landing of the page's own in place of one of these, or null. The `landing` and `ship` attributes wait meanwhile. */
  get given(): Given | null {
    return this.own;
  }

  set given(given: Given | null) {
    this.own = given;
    if (this.shadowRoot) void this.fetch();
  }

  private get chosen(): Landing {
    return this.own?.landing ?? landingOf(this.landing, this.ship);
  }

  /** The ship it lands on, or null at a tower and on the Moon. */
  get ship(): ShipId | null {
    if (this.own) return null;
    const ships = shipsOf(this.landing);
    return ships.find((one) => one === this.getAttribute("ship")) ?? ships[0] ?? null;
  }

  get assist(): Assist {
    const asked = this.getAttribute("assist") ?? "";
    return Object.hasOwn(HELP, asked) ? (asked as Assist) : "both";
  }

  get playing(): boolean {
    return this.running;
  }

  /** The score out of 100, or null until the landing is over. */
  get score(): number | null {
    return this.result?.total ?? null;
  }

  /** Draw calls and triangles of the last frame, and the geometries and textures in memory. */
  get cost(): { calls: number; triangles: number; geometries: number; textures: number } {
    return this.view && "drawn" in this.view ? this.view.drawn : { calls: 0, triangles: 0, geometries: 0, textures: 0 };
  }

  /** Starts, or goes on after a pause. When the landing is over it starts again. The keys work from then on. */
  play(): void {
    if (!this.fly || !this.awake) return;
    if (this.result) this.reset();
    this.running = this.started = true;
    this.spare = 0;
    this.pace = new Pace();
    this.nodes.stage.focus({ preventScroll: true });
    this.redraw();
    this.tell();
  }

  /** Stops where it is. */
  pause(): void {
    if (!this.running) return;
    this.running = false;
    this.letGo();
    this.redraw();
    this.tell();
  }

  /** Goes back to the start and flies at once. */
  restart(): void {
    this.reset();
    this.play();
  }

  /** Starts a lost landing again a little before the last moment from which it could still be saved, and flies at once. Its score is not kept as a best one. */
  retry(): void {
    const { look, log, levers } = this;
    if (!look) return;
    const n = Math.max(0, look.n - LEAD / STEP);
    this.reset();
    this.approach = null;
    this.take({ ...log, flies: log.flies.slice(0, n + 1), inputs: log.inputs.slice(0, n) }, levers.slice(0, n));
    this.stand = this.fly!.flips;
    this.retried = true;
    this.play();
  }

  /** Goes on from the end of a log. */
  private take(log: Log, levers: number[]): void {
    [this.log, this.levers] = [log, levers];
    this.fly = log.flies.at(-1)!;
    this.was = log.flies.at(-2) ?? this.fly;
    this.lever = levers.at(-1) ?? 0;
    this.lands = comesDown(this.field!, this.fly, this.loose);
  }

  /** Back to the start, waiting. */
  private reset(): void {
    this.running = this.started = this.record = this.retried = false;
    this.result = this.dust = this.advice = this.wreck = null;
    this.look = undefined;
    clearTimeout(this.looking);
    this.scoreAt = SCORE_AT;
    this.spares = Number.POSITIVE_INFINITY;
    this.since = this.spare = this.lever = 0;
    this.stand = false;
    this.letGo();
    const help = HELP[this.assist];
    this.approach = this.path && this.field?.landing === RETURN ? approachOf(this.path, this.field) : null;
    // an engine that already burns starts with the lever where it is, unless the computer has it
    if (this.field && this.first) this.take({ flies: [this.first], inputs: [], help }, this.first.power && !help.power ? [OFF + wayTo(this.field.landing, this.first.power) * (1 - OFF)] : []);
    this.nodes.score.hidden = true;
    this.shut = false;
    this.redraw();
    this.tell();
  }

  /** Nobody helps with the leaning, so nobody takes off the sideways speed either. */
  private get loose(): boolean {
    return !HELP[this.assist].upright;
  }

  /** Words that stay the same for every landing, or this place's own. */
  private say(key: WordKey, put?: Readonly<Record<string, string | number>>): string {
    return sayAt(this.language, placeOf(this.chosen), key, put);
  }

  private letGo(): void {
    this.keys.clear();
    this.stick = [0, 0];
  }

  private get awake(): boolean {
    return this.seen && document.visibilityState === "visible" && this.isConnected;
  }

  private away = (): void => {
    if (document.visibilityState !== "visible") this.pause();
    this.redraw();
  };

  private build(): void {
    const root = this.attachShadow({ mode: "open" });
    const make = (tag: string, className = "", into: Node = root): HTMLElement => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      into.appendChild(node);
      return node;
    };
    make("style").textContent = CSS;
    const stage = make("div", "stage");
    stage.tabIndex = 0;
    stage.setAttribute("role", "application");
    const [deck, lands] = [markOn(stage, "deck"), markOn(stage, "lands")];
    const read = make("dl", "over read", stage);
    const row = (className = "") => [make("dt", "", read), make("dd", className, read)] as const;
    const numbers = { height: row("big"), down: row("big"), aside: row(), tilt: row(), left: row() };
    const advice = make("p", "over advice", stage);
    advice.setAttribute("role", "status");
    const pad = (name: string): HTMLElement => {
      const node = make("div", `pad ${name}`, stage);
      node.setAttribute("aria-hidden", "true");
      make("p", "", node);
      return node;
    };
    const stick = pad("stick");
    make("div", "ring", stick);
    const knob = make("div", "knob", stick);
    const lever = pad("lever");
    const slot = make("div", "slot", lever);
    const fire = make("div", "fire", slot);
    make("div", "zero", slot);
    const hold = make("div", "hold", lever);
    const need = make("div", "need", lever);
    const flip = pad("flip");
    const hint = make("p", "over hint", stage);
    const said = make("p", "over said", stage);
    said.setAttribute("role", "status");
    const score = make("section", "score", stage);
    score.setAttribute("role", "region");
    score.hidden = true;
    this.nodes = { stage, read, advice, deck, lands, stick, knob, lever, flip, fire, hold, need, hint, said, score, numbers };
    this.hands();
    this.name();
  }

  /** The keys, and the stick, the lever and the button for a thumb or a mouse. */
  private hands(): void {
    const { stage, stick, lever, flip } = this.nodes;
    const known = (event: KeyboardEvent): string | null => (event.key in STEERING ? event.key : ["KeyW", "KeyS", "KeyP", "KeyR", ...(this.chosen.flip ? ["KeyF"] : [])].includes(event.code) ? event.code : null);
    stage.addEventListener("keydown", (event) => {
      const key = known(event);
      if (!key || event.altKey || event.ctrlKey || event.metaKey) return;
      // once it is over, the arrows move the page
      if (this.result && key !== "KeyP" && key !== "KeyR") return;
      event.preventDefault();
      if (event.repeat) return;
      if (key === "KeyP" && this.running) this.pause();
      else if (key === "KeyP") this.play();
      else if (key === "KeyR") this.restart();
      else if (key === "KeyF") this.stand = this.running && !this.approach;
      else if (key === "KeyW" && this.approach?.fired === null) {
        if (this.waitingForBurn) this.play();
        this.lever = Math.max(this.lever, OFF);
        this.redraw();
      } else this.keys.add(key);
    });
    stage.addEventListener("keyup", (event) => {
      const key = known(event);
      if (key) this.keys.delete(key);
    });
    stage.addEventListener("blur", () => this.keys.clear());
    const held = (node: HTMLElement, move: (x: number, y: number) => void, end: () => void): void => {
      node.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        stage.focus({ preventScroll: true });
        node.setPointerCapture(event.pointerId);
        go(event);
      });
      const go = (event: PointerEvent): void => {
        if (!node.hasPointerCapture(event.pointerId)) return;
        const { left, top, width, height } = node.getBoundingClientRect();
        move((event.clientX - left) / width, (event.clientY - top) / height);
        this.redraw();
      };
      node.addEventListener("pointermove", go);
      for (const over of ["pointerup", "pointercancel", "lostpointercapture"] as const)
        node.addEventListener(over, () => {
          end();
          this.redraw();
        });
    };
    held(stick, (x, y) => {
      const [across, up] = [(x - 0.5) * 2.6, (0.5 - y) * 2.6];
      const size = Math.max(1, Math.hypot(across, up));
      this.stick = [across / size, up / size];
    }, () => {
      this.stick = [0, 0];
    });
    held(flip, () => {
      this.stand = this.running;
    }, () => undefined);
    held(lever, (_, y) => {
      this.lever = Math.min(1, Math.max(0, 1.04 - y * 1.08));
      if (this.waitingForBurn && this.lever >= OFF) this.play();
    }, () => undefined);
  }

  /** The words that stay, in the element's language. */
  private name(): void {
    const { language, nodes } = this;
    const flips = Boolean(this.chosen.flip);
    const also = (key: "game" | "keys", between: string) => say(language, key) + (flips ? between + say(language, `${key}-flip`) : "");
    nodes.stage.setAttribute("aria-label", also("game", " "));
    for (const key of ["height", "down", "aside", "tilt", "left"] as const) nodes.numbers[key][0].textContent = this.say(key);
    nodes.stick.firstElementChild!.textContent = say(language, "steer");
    nodes.lever.firstElementChild!.textContent = say(language, "power");
    nodes.need.textContent = say(language, "needs");
    nodes.flip.firstElementChild!.textContent = say(language, "flip");
    nodes.hint.textContent = also("keys", "　");
    nodes.deck.lastElementChild!.textContent = this.say("middle");
    nodes.lands.lastElementChild!.textContent = this.say("lands");
    if (this.result && !nodes.score.hidden) this.tally();
  }

  private async fetch(): Promise<void> {
    const turn = ++this.turn;
    this.path = this.ground = this.rocket = this.field = this.first = this.fly = null;
    this.reset();
    this.name();
    const { ship } = this;
    const landing = this.chosen;
    const moon = landing.stands.kind === "ground";
    if (this.view && ("moon" in this.view ? !moon : moon && "show" in this.view)) this.drop();
    this.nodes.said.textContent = say(this.language, "loading");
    try {
      if (moon) {
        const { loadGround, moonField, moonStart, SIZE } = await import("../moon/way.ts");
        const ground = await loadGround(assetsOf(this));
        if (turn !== this.turn) return;
        // the reader looks the way that it flies, with the Sun behind
        const field = moonField(landing, ground);
        [this.ground, this.field, this.first, this.hull, this.side] = [ground, field, moonStart(field), SIZE, 90];
        this.sides = sidesFrom(this.side);
        this.reset();
        return void this.open();
      }
      const [path, rocket] = await (this.own?.load() ?? loadWay(landing, ship ?? undefined));
      if (turn !== this.turn) return;
      const track = path.tracks[landing.craft]!;
      const tower = landing.stands.kind === "tower" ? awayFromTower(path) : null;
      this.side = tower ? Math.atan2(tower[0], -tower[1]) / RAD + BESIDE[landing.craft] : sideAt(sidesOf(path, landing.craft), track.t[track.t.length - 1]!);
      this.sides = sidesFrom(this.side);
      const deck = broadside(this.side);
      this.path = path;
      this.rocket = rocket;
      this.line = timelineOf(path, landing.craft);
      this.field = fieldOf(landing, path, tower ?? [Math.cos(deck), -Math.sin(deck)]);
      this.first = begin(this.field, path);
      this.hull = rocket[landing.craft];
      if (this.view && "show" in this.view) this.view.show(path, rocket);
      this.reset();
      void this.open();
    } catch {
      if (turn === this.turn) this.nodes.said.textContent = say(this.language, "failed");
    }
  }

  /** Makes the picture, once the element is on screen and the landing has come. */
  private async open(): Promise<void> {
    const { ground } = this;
    if (this.view || this.making || !this.field || !this.seen) return;
    this.making = true;
    const lost = (view: ReplayView | MoonView): void => {
      if (this.view !== view) return;
      this.losses++;
      this.drop();
      void this.open();
    };
    const opened = this.losses > 2 ? null : ground ? await import("../moon/open.ts").then(({ openMoon }) => openMoon(ground, assetsOf(this), () => this.redraw(), lost)) : await openView(this, () => this.redraw(), lost);
    const view = opened ?? new (await import("./plain.ts")).Plain();
    this.making = false;
    // the element may have left the page or got another landing while the code came
    if (!this.isConnected || this.view || ground !== this.ground || !this.field) {
      view.dispose();
      return void this.open();
    }
    this.view = view;
    this.nodes.stage.prepend(view.canvas);
    view.canvas.setAttribute("aria-hidden", "true");
    if ("show" in view) view.show(this.path!, this.rocket!);
    this.redraw();
    this.tell();
  }

  /** One more picture: the next of a landing that is being flown, or one for something that has changed. */
  private redraw(): void {
    if (this.frame || !this.awake || !this.fly) return;
    this.last = 0;
    this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (now: number): void => {
    this.frame = 0;
    if (!this.awake || !this.fly || !this.field) return;
    const moving = this.moving;
    // a fast screen asks twice as often as anyone can see: 60 pictures a second are enough
    if (moving && this.last && now - this.last < this.pace.least) {
      this.frame = requestAnimationFrame(this.tick);
      return;
    }
    if (moving && this.last) {
      const passed = Math.min(0.1, (now - this.last) / 1000);
      if (this.running) this.pass(passed);
      else {
        this.since += passed;
        this.crash();
      }
      if (this.pace.add(now - this.last) && this.view && "ease" in this.view) this.view.ease();
      if (this.result && !this.shut && this.since >= this.scoreAt && this.nodes.score.hidden) this.tally();
    }
    this.last = now;
    this.paint(now);
    if (this.moving) this.frame = requestAnimationFrame(this.tick);
  };

  /** The next picture will not be the same as this one. */
  private get moving(): boolean {
    return this.running || (this.result !== null && this.since < this.scoreAt + AFTER[this.wreck ? "lost" : "landed"]);
  }

  /** Goes on with what becomes of a lost craft. */
  private crash(): void {
    const { wreck } = this;
    if (!wreck) return;
    const [first] = wreckAt(wreck, this.since).bursts;
    if (first) this.scoreAt = Math.min(LATEST, Math.max(SCORE_AT, first.t + SEEN));
  }

  /** Looks back a piece at a time, so that the picture goes on meanwhile. */
  private search(work: ReturnType<typeof lookBack>): void {
    this.looking = setTimeout(() => {
      const end = performance.now() + (this.moving ? WORK : MORE);
      let next = work.next();
      while (!next.done && performance.now() < end) next = work.next();
      if (!next.done) return this.search(work);
      this.look = next.value;
      if (!this.nodes.score.hidden) this.tally();
    }, REST);
  }

  /** What the reader asks for now. */
  private input(): Input {
    let [x, y] = this.stick;
    for (const key of this.keys) {
      const way = STEERING[key];
      if (way) [x, y] = [x + way[0], y + way[1]];
    }
    const { right, away } = this.sides;
    return { steer: [x * right[0] + y * away[0], x * right[1] + y * away[1]], power: this.lever < OFF ? 0 : powerAt(this.field!.landing, (this.lever - OFF) / (1 - OFF)), stand: this.stand };
  }

  /** Flies on by so many seconds, in even steps. */
  private pass(seconds: number): void {
    const field = this.field!;
    this.spare += seconds;
    while (this.spare >= STEP && !this.result) {
      this.spare -= STEP;
      this.lever = Math.min(1, Math.max(0, this.lever + ((this.keys.has("KeyW") ? 1 : 0) - (this.keys.has("KeyS") ? 1 : 0)) * STEP));
      const input = this.input();
      if (this.approach) {
        const way = this.approach;
        flyHome(way, field, input, HELP[this.assist].power, STEP);
        if (this.waitingForBurn) {
          this.pause();
          this.spare = 0;
          return;
        }
        if (way.state.t >= way.end) {
          this.approach = null;
          this.take({ flies: [handover(way, this.first!)], inputs: [], help: HELP[this.assist] }, []);
          this.keys.delete("KeyW");
          this.keys.delete("KeyS");
          this.think();
        }
        continue;
      }
      this.was = this.fly!;
      this.fly = advance(field, this.was, input, HELP[this.assist]);
      this.log.flies.push(this.fly);
      this.log.inputs.push(input);
      this.levers.push(this.lever);
      if (this.fly.n % 30 === 0) this.spares = enough(field, this.fly);
      if (this.fly.n % 6 === 0) this.think();
      if (!this.dust && field.landing.stands.kind !== "ground" && this.fly.power > 0 && clearance(field, this.fly) < DUST[field.landing.stands.kind].from) this.dust = { from: this.fly.n, until: null, at: this.under() };
      if (this.fly.touch) this.finish();
    }
  }

  private get waitingForBurn(): boolean {
    const way = this.approach;
    return Boolean(way && way.fired === null && way.state.t >= way.burn + 2);
  }

  /** Where it will come down, and what to say about it. A new line waits a moment, so that it does not flicker. */
  private think(): void {
    const field = this.field!;
    this.lands = comesDown(field, this.fly!, this.loose);
    const advice = adviceAt(field, this.fly!, this.lands, this.sides, HELP[this.assist], this.spares);
    this.wanted = { say: advice.say, steps: this.wanted.say === advice.say ? this.wanted.steps + 1 : 0 };
    if (!this.advice || this.advice.say === advice.say || this.wanted.steps >= 3) this.advice = advice;
  }

  /** The place under the craft: the deck, or the sea or the ground. */
  private under(): Frame {
    const { home, landing } = this.field!;
    const [x, y, z] = this.fly!.position;
    const [latitude, longitude] = metresToPlace(outOf(home, [x, y, z]));
    return frameAt(latitude / RAD, longitude / RAD, landing.stands.kind === "deck" && onShip(this.field!, x, z) ? landing.stands.deck : 0);
  }

  private finish(): void {
    const { landing } = this.field!;
    this.result = scoreOf(this.fly!.touch!, landing);
    this.record = !this.retried && keepBest(this.chosen.id, this.assist, this.result.total, this.ship);
    const { loss } = this.result;
    if (!loss && landing.stands.kind !== "ground") this.dust ??= { from: this.fly!.n, until: null, at: this.under() };
    if (this.dust) this.dust.until = this.fly!.n;
    this.running = false;
    if (loss) {
      const { height: tall, radius } = this.hull;
      this.wreck = wreckOf(this.field!, this.was!, this.fly!, loss, { tall, radius });
      this.scoreAt = LATEST;
      this.search(lookBack(this.field!, this.log));
      // with less motion there is one picture, of how it ends
      if (globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        this.since = LATEST + AFTER.lost;
        this.crash();
        this.tally();
      }
    }
    this.letGo();
    this.tell();
  }

  /** Where the craft is in this picture: between the last two steps, or settling on its legs or its pins. */
  private now(): { position: Vec3; lean: readonly [number, number]; lie: number } {
    const [a, b] = [this.was!, this.fly!];
    if (b.touch) {
      const { landing: { stands }, pivot } = this.field!;
      if (this.result!.result !== "landed") return b;
      const s = ease(0, stands.kind === "tower" ? 2 : 0.7, this.since);
      const rest = stands.kind === "ground" ? standsAt(this.field!, b.position[0], b.position[2]).lean : ([0, 0] as const);
      // a craft that hangs swings back under its pins
      const up = stands.kind === "tower" ? stands.pins - pivot : 0;
      return { position: [b.position[0] + b.lean[0] * up * s, mix(b.position[1], restOf(this.field!, b.position), s), b.position[2] + b.lean[1] * up * s], lean: [mix(b.lean[0], rest[0], s), mix(b.lean[1], rest[1], s)], lie: mix(b.lie, 0, s) };
    }
    const s = this.running ? this.spare / STEP : 1;
    return { position: [0, 1, 2].map((i) => mix(a.position[i]!, b.position[i]!, s)) as unknown as Vec3, lean: [mix(a.lean[0], b.lean[0], s), mix(a.lean[1], b.lean[1], s)], lie: mix(a.lie, b.lie, s) };
  }

  private paint(now: number): void {
    const { nodes, view } = this;
    if (this.approach) {
      this.paintApproach(this.approach, now);
      return;
    }
    this.write();
    if (!view) return;
    const { clientWidth: width, clientHeight: height } = nodes.stage;
    nodes.stage.classList.toggle("ended", this.result !== null);
    if (!width || !height) return;
    this.frames++;
    if ("show" in view) this.scene(view, width, height, now);
    else if ("moon" in view) this.overMoon(view, width, height);
    else {
      nodes.deck.hidden = nodes.lands.hidden = true;
      view.draw({ fly: { ...this.fly!, ...this.now() }, lands: this.lands, sides: this.sides, field: this.field!, length: this.hull.height, language: this.language, lost: this.wreck && remainsOf(this.wreck, this.field!, this.since).lost });
    }
  }

  private paintApproach(way: Approach, now: number): void {
    const { nodes, language, view, field, sides } = this;
    const { state, fired, entry, end, offset } = way;
    const { t, height, speed, climb, engines } = state;
    const { numbers } = nodes;
    set(numbers.height[0], say(language, "height"));
    set(numbers.height[1], metresText(height, language));
    set(numbers.down[0], say(language, climb > 0 ? "up" : "down"));
    set(numbers.down[1], paceText(Math.abs(climb), language));
    set(numbers.aside[0], say(language, "speed"));
    set(numbers.aside[1], paceText(speed, language));
    set(numbers.tilt[0], say(language, "course"));
    set(numbers.tilt[1], metresText(Math.hypot(...offset), language));
    set(numbers.left[0], say(language, "to-landing"));
    set(numbers.left[1], `${Math.ceil(end - t)} s`);
    numbers.left[1].classList.remove("low");
    const steering = t >= entry;
    const aim = (axis: readonly [number, number]) => Math.round(-(axis[0] * offset[0] + axis[1] * offset[1]));
    const [right, away] = [aim(sides.right), aim(sides.away)];
    const steer = [right && `${right < 0 ? "←" : "→"} ${metresText(Math.abs(right), language)}`, away && `${away < 0 ? "↓" : "↑"} ${metresText(Math.abs(away), language)}`].filter(Boolean).join("  ");
    let line = steer || say(language, "say-good");
    if (fired === null) line = burnText(way.burn - t, HELP[this.assist].power, language);
    else if (engines) line = say(language, "deorbit");
    else if (!steering) line = say(language, "coast");
    set(nodes.advice, line);
    nodes.advice.classList.toggle("good", steering && !steer);
    nodes.advice.classList.toggle("urgent", this.waitingForBurn);
    set(nodes.said, this.running || this.waitingForBurn ? "" : say(language, this.started ? "paused" : "ready"));
    nodes.hint.hidden = this.started;
    nodes.need.hidden = nodes.flip.hidden = nodes.lands.hidden = nodes.deck.hidden = true;
    nodes.stick.hidden = !steering;
    nodes.lever.hidden = steering || (!engines && (fired !== null || HELP[this.assist].power));
    nodes.hold.style.bottom = `${this.lever * 100}%`;
    nodes.fire.style.height = engines ? "100%" : "0";
    set(nodes.lever.firstElementChild as HTMLElement, say(language, "power"));
    const { steer: push } = this.input();
    const axis = ([a, b]: readonly [number, number]) => Math.max(-1, Math.min(1, a * push[0] + b * push[1]));
    const [x, y] = [axis(sides.right), axis(sides.away)];
    nodes.knob.style.transform = `translate(${x * 38}px, ${-y * 38}px)`;
    if (!view || "moon" in view || !field) return;
    const { clientWidth: width, clientHeight: heightPx } = nodes.stage;
    if (!width || !heightPx) return;
    this.frames++;
    if ("show" in view) {
      const pose = poseAt(way.path, "ship", state, false);
      if (steering) {
        const pair = (base: number) => [base - x * 15, base + x * 15] as const;
        pose.flaps = { fore: pair(38 + y * 10), aft: pair(30 - y * 10) };
      }
      view.resize(width, heightPx);
      const hand: ByHand = { state, pose, shot: null, arms: 0, dust: null, legs: null, lost: null };
      view.draw(this.line!, t, 1, { follow: "ship", camera: "chase", reader: UNMOVED, hand }, now);
    } else {
      const fly: Fly = { ...this.first!, position: [offset[0], height, offset[1]], lean: [0, 0], lie: steering ? Math.PI / 2 : 0 };
      view.draw({ fly, lands: offset, sides, field, length: this.hull.height, language, lost: null });
    }
  }

  /** What of the picture lies under words and controls, 0 to 1 at its top and at its lower end, and how far the craft makes room for the score. On a small picture the numbers are across the top. The score comes over the lower part of a narrow one, and over the right of any other. */
  private framed(width: number, height: number, gap: number): { covered: readonly [number, number]; aside: number } {
    const small = width <= 640 || height <= 400;
    const scored = this.shut ? 0 : ease(this.scoreAt - 0.6, this.scoreAt + 0.6, this.since);
    // while the place to land is far below, it is kept over the stick and the lever of a narrow picture
    const foot = small ? (width <= 480 ? mix(0.04, 0.32, gap / (gap + 350)) : 0.04) : 0;
    return { covered: [(small ? 80 : 56) / height, width <= 480 ? mix(foot, 0.58, scored) : foot], aside: width <= 480 ? 0 : (scored * Math.min(430, width * 0.6)) / (2 * width) };
  }

  /** The same over the Moon. */
  private overMoon(view: MoonView, width: number, height: number): void {
    const { field, fly, nodes, result, wreck, sides } = this;
    const { pivot, ground, landing } = field!;
    const { legs } = landing.stands as Open;
    const { position, lean, lie } = this.now();
    const gap = Math.max(0, clearance(field!, { ...fly!, position, lean, lie }));
    const left = wreck && remainsOf(wreck, field!, this.since);
    const at = left ? left.middle : position;
    const aspect = width / height;
    // it stands as far off as it takes to see every piece
    const spread = left ? Math.max(mix(1, 1.4, ease(0, 3, this.since)), Math.min(2.4, Math.max(...left.lost.chunks.map((one) => sizeOf(add(one.at, at, -1)))) / 8)) : 1;
    // once it stands the camera goes a little round it, to show its shadow
    const from = result && !left ? sidesFrom(this.side + 38 * ease(0.6, 6, this.since)) : sides;
    const shot = shotBehind({ at, gap, sides: from, aspect, ...this.framed(width, height, 60), far: spread, heightAt: ground!.heightAt });
    const power = result ? 0 : fly!.power;
    // with no air to hold it up, the dust is gone soon after the engine is
    const dust = ease(40, 7, gap) * (result ? ease(0.9, 0, this.since) : Math.min(1, power * 4));
    view.resize(width, height);
    view.draw({ at, turn: left ? left.turn : turnOf(field!, { lean, lie }), pivot: pivot + legs, power, dust, time: fly!.n * STEP + this.since, shot, lost: left && left.lost });
    const mark = (node: HTMLElement, [x, z]: readonly [number, number], shown: boolean) => pin(node, onPicture(shot, aspect, [x - at[0], ground!.heightAt(x, z) - at[1], z - at[2]]), width, height, shown && !result);
    const frame = mark(nodes.deck, [0, 0], Math.hypot(at[0], at[2]) > 30);
    apart(nodes.lands, mark(nodes.lands, this.lands, gap > 6 && this.started), frame, width);
  }

  /** The 3D picture and the two marks on it. */
  private scene(view: ReplayView, width: number, height: number, now: number): void {
    const { field, fly, nodes, result, wreck } = this;
    const { landing, home, pivot } = field!;
    const { stands } = landing;
    const [all, few] = landing.burning;
    const { position: flown, lean, lie } = this.now();
    const gap = Math.max(0, clearance(field!, { ...fly!, position: flown, lean, lie }));
    const left = wreck && remainsOf(wreck, field!, this.since);
    const [position, turn] = left ? [left.at, left.turn] : [flown, turnOf(field!, { lean, lie })];
    const nose = left ? turned(turn, [0, 1, 0]) : noseOf(field!, { lean, lie });
    const [latitude, longitude, high] = metresToPlace(outOf(home, position));
    const [u, climb, v] = result ? ([0, 0, 0] as const) : fly!.velocity;
    Object.assign(this.state, { t: this.path!.tracks[landing.craft]!.t.at(-1)! - landing.from + fly!.n * STEP + this.since, latitude: latitude / RAD, longitude: longitude / RAD, height: high, base: high - pivot * nose[1], speed: Math.hypot(u, climb, v), climb, heading: null, turn, engines: fly!.power > 0 && !result ? (fly!.power > few / all ? all : few) : 0, phase: "flying" });
    const aspect = width / height;
    const kind = stands.kind === "tower" ? "tower" : "deck";
    const view0 = VIEWS[landing.flip ? "ship" : kind];
    const from = { gap, length: this.hull.height, pivot, side: this.side, aspect, ...this.framed(width, height, gap) };
    const shot = left ? this.wreckage(left.middle, position, view0, from) : shotOf({ ...from, at: position, nose, view: view0 });
    const time = fly!.n + this.since / STEP;
    const hand: ByHand = {
      state: this.state,
      pose: landing.craft === "ship" ? this.flaps() : { fins: [1, -1, 1, -1].map((way, i) => way * 60 * fly!.swing[i % 2]!), finsOut: 1, legs: ease(190, 70, gap) },
      shot,
      arms: stands.kind === "tower" ? 1 - ((1 - closedAt(field!, fly!)) * stands.open) / SWING : 0,
      dust: this.dust && { since: (time - this.dust.from) * STEP, lasts: Math.max(5, ((this.dust.until ?? time + 60) - this.dust.from) * STEP), at: this.dust.at, ...DUST[kind] },
      // the view asks for a leg on each quarter of the hull: of six, two stand between those
      legs: wreck?.legs.length ? wreck.legs.map(({ out }) => out) : null,
      lost: left && left.lost,
    };
    view.resize(width, height);
    view.draw(this.line!, this.state.t, 1, { follow: landing.craft, camera: "chase", reader: UNMOVED, hand }, now);
    const deck = stands.kind === "tower" ? stands.rails : (stands as Deck).deck;
    const frame = pin(nodes.deck, onPicture(shot, aspect, [-position[0], deck - position[1], -position[2]]), width, height, gap > 180 && !result);
    const at = pin(nodes.lands, onPicture(shot, aspect, [this.lands[0] - position[0], deck - position[1], this.lands[1] - position[2]]), width, height, !result && gap > 12);
    apart(nodes.lands, at, frame, width);
  }

  /** The camera on a craft that is lost. It goes on looking as it did, turns from the place to land to where the craft is and then to its fire, and stands farther off for a large one. */
  private wreckage(whole: Vec3, position: Vec3, view: (typeof VIEWS)["deck" | "tower" | "ship"], from: Omit<Parameters<typeof shotOf>[0], "at" | "nose" | "view">): Shot {
    let [middle, wide] = [whole, 1];
    for (const fire of this.wreck!.bursts.filter(({ kind }) => kind === "fire")) {
      const burns = ease(fire.t, fire.t + 1.5, this.since);
      middle = add(middle, add(fire.at, middle, -1), 0.75 * burns);
      wide = Math.max(wide, mix(1, fire.wide / (48 * view.far), burns));
    }
    const [x, y, z] = add(middle, [0, 1, 0], from.pivot - from.length / 2);
    const away = 1 - ease(0, 2.5, this.since);
    const { eye, look, ...rest } = shotOf({ ...from, at: [x * away, y, z * away], nose: [0, 1, 0], view: { ...view, low: Math.min(view.low, middle[1] * 0.4, middle[1] - 12), far: view.far * wide } });
    const off = add([x, y, z], position, -1);
    return { ...rest, eye: add(eye, off), look: add(look, off) };
  }

  /** The flaps of a ship: out while it lies, and each in or out as it tips to that end or that side. They fold as it stands up. */
  private flaps(): RocketPose {
    const { along: [east, south] } = this.field!;
    const { swing: [x, z], lie } = this.fly!;
    const [dips, rolls] = [60 * (x * east + z * south), 60 * (z * east - x * south)];
    const fold = ease(1.45, 0.5, lie);
    const pair = (rest: number, dip: number) => [mix(rest + dip - rolls, POSE_LIMITS.flaps, fold), mix(rest + dip + rolls, POSE_LIMITS.flaps, fold)] as const;
    return { flaps: { fore: pair(38, dips), aft: pair(30, -dips) } };
  }

  /** The numbers and words of this moment, the stick and the lever. */
  private write(): void {
    const { nodes, language, field, fly, advice, result } = this;
    if (!field || !fly) return;
    if (field.landing === RETURN) {
      for (const key of ["aside", "tilt", "left"] as const) set(nodes.numbers[key][0], this.say(key));
    }
    // of a craft that is lost they stay as it touched down
    const last = result?.loss ? result.touch : null;
    const [u, climb, v] = last ? [last.side, -last.down, 0] : result ? [0, 0, 0] : fly.velocity;
    const gap = clearance(field, fly);
    set(nodes.numbers.height[0], this.say(gap < -1 ? "under" : "height"));
    set(nodes.numbers.height[1], metresText(gap < -1 ? -gap : Math.max(0, gap), language));
    set(nodes.numbers.down[0], this.say(climb > 0.3 ? "up" : "down"));
    set(nodes.numbers.down[1], paceText(Math.abs(climb), language));
    set(nodes.numbers.aside[1], paceText(Math.hypot(u, v), language));
    set(nodes.numbers.tilt[1], degreesText(last || (result && field.ground) ? result!.touch.tilt : result ? 0 : tiltOf(field, fly), language));
    const left = leftIn(field.landing, fly);
    set(nodes.numbers.left[1], kiloText(left, language));
    nodes.numbers.left[1].classList.toggle("low", left < (field.landing.stands.kind === "ground" ? 100 : 1_000) || this.spares < SPARE);
    const line = this.running && advice;
    const low = this.spares < SPARE && line && !["low", "out"].includes(line.say) ? `${say(language, "say-low")}${language === "ja" ? "。" : ". "}` : "";
    set(nodes.advice, line ? low + adviceText(advice, language, placeOf(field.landing)) : "");
    nodes.advice.classList.toggle("good", line !== false && line?.say === "good");
    nodes.advice.classList.toggle("urgent", line !== false && ["fast", "light", "flip", "out"].includes(line?.say ?? ""));
    nodes.lands.classList.toggle("good", Math.hypot(...this.lands) <= field.landing.near);
    set(nodes.said, result || this.running ? "" : say(language, this.started ? "paused" : "ready"));
    nodes.hint.hidden = this.started;

    const [x, y] = [0, 1].map((i) => Math.max(-1, Math.min(1, this.stick[i]! + [...this.keys].reduce((sum, key) => sum + (STEERING[key]?.[i] ?? 0), 0)))) as [number, number];
    nodes.knob.style.transform = `translate(${(x * 38).toFixed(1)}px, ${(-y * 38).toFixed(1)}px)`;
    const least = leastOf(field.landing);
    const onLever = (power: number): number => (power < least ? (power / least) * OFF : OFF + wayTo(field.landing, power) * (1 - OFF));
    nodes.fire.style.height = `${(onLever(result ? 0 : fly.power) * 100).toFixed(1)}%`;
    nodes.hold.style.bottom = `${(this.lever * 100).toFixed(1)}%`;
    nodes.need.style.bottom = `${(onLever(wanted(field, fly)) * 100).toFixed(1)}%`;
    const { flip } = field.landing;
    nodes.need.hidden = result !== null || (fly.lie > STANDS && !fly.flips);
    nodes.stick.hidden = nodes.lever.hidden = Boolean(result?.loss) || this.shut || !nodes.score.hidden;
    nodes.flip.hidden = !flip || nodes.stick.hidden;
    nodes.flip.classList.toggle("now", line !== false && line?.say === "flip");
    nodes.flip.classList.toggle("done", fly.flips);
    set(nodes.lever.firstElementChild as HTMLElement, `${say(language, "power")} ${powerText(result ? 0 : fly.power, language)}`);
  }

  /** The score, and how each thing counted. */
  private tally(): void {
    const { language, nodes, assist } = this;
    const { loss, points, result, total, touch } = this.result!;
    const landing = this.chosen;
    const known = MEASURES.some((key) => landing.real[key]);
    const table = document.createElement("table");
    const head = table.appendChild(document.createElement("thead")).appendChild(document.createElement("tr"));
    const body = table.appendChild(document.createElement("tbody"));
    const cell = (tag: "th" | "td", text: string, scope: "col" | "row" | null, into: HTMLElement): void => {
      const node = make(tag, text);
      if (scope) node.setAttribute("scope", scope);
      into.append(node);
    };
    for (const key of ["what", "yours", ...(known ? ["real" as const] : []), "points"] as const) cell("th", say(language, key), "col", head);
    for (const key of MEASURES) {
      const row = body.appendChild(document.createElement("tr"));
      cell("th", this.say(`row-${key}`), "row", row);
      cell("td", measureText(key, touch[key], language), null, row);
      const real = landing.real[key]?.value;
      if (known) cell("td", real === undefined || real === null ? "" : measureText(key, real, language), null, row);
      cell("td", countsFor(key, loss) ? `${points[key]} / ${landing.points[key].most}` : "–", null, row);
    }
    const best = bestOf(landing.id, assist, this.ship);
    const how = [say(language, "assist", { name: say(language, ASSIST_WORDS[assist]) }), ...(this.retried ? [say(language, "retried")] : best ? [this.record ? say(language, "first") : say(language, "best", { n: best })] : [])];
    nodes.score.setAttribute("aria-label", this.say(result));
    nodes.score.replaceChildren(
      shutter(say(language, "shut"), () => {
        this.shut = nodes.score.hidden = true;
        nodes.stage.focus({ preventScroll: true });
        this.redraw();
      }),
      make("h2", this.say(result)),
      make("p", say(language, "of", { n: total }), "total"),
      make("p", how.join(language === "ja" ? "　" : ". "), "how"),
      ...(this.wreck ? [this.back(result === "dry")] : []),
      table,
      ...(loss ? [make("p", this.say(countsFor("speed", loss) ? "only" : "nothing"), "note")] : []),
      ...(known && !landing.burn ? [] : [make("p", `${known ? "" : `${this.say("unknown")}${language === "ja" ? "" : " "}`}${landing.burn ? this.say("burn", { n: Math.round(touch.burned), m: landing.burn }) : ""}`, "note")]),
    );
    nodes.score.hidden = false;
  }

  /** What the look back says, and the button that goes back there. */
  private back(dry: boolean): HTMLElement {
    const { language, look, log, field, sides } = this;
    const box = make("div", "", "back");
    const lines = look === undefined ? [say(language, "looking")] : lookText(field!, log, look, dry, sides, language);
    box.append(make("h3", say(language, "look")), ...lines.map((line) => make("p", line)));
    if (look === undefined) return box;
    if (look) {
      const button = make("button", say(language, "again"));
      button.setAttribute("type", "button");
      button.addEventListener("click", () => this.retry());
      box.append(button, make("p", say(language, "again-from", { s: secondsText(Math.min(LEAD, look.n * STEP), language) }), "note"));
    }
    box.append(make("p", say(language, "look-how"), "note"));
    return box;
  }

  /** Tells the page when something other than the flight's own numbers has changed. */
  private tell(): void {
    const { ship, assist, chosen: { id: landing } } = this;
    const detail: LandState = { landing, ship, assist, phase: !this.fly ? "loading" : this.result ? "over" : this.running ? "flying" : this.started ? "paused" : "ready", score: this.score, best: bestOf(landing, assist, ship), retried: this.retried, touch: this.result?.touch ?? null, loss: this.result?.loss ?? null };
    const key = JSON.stringify(detail);
    if (key === this.told) return;
    this.told = key;
    this.dispatchEvent(new CustomEvent("uchusen-land", { detail, bubbles: true, composed: true }));
  }
}

if (typeof customElements !== "undefined" && !customElements.get("uchusen-land")) customElements.define("uchusen-land", UchusenLand);
