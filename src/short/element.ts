// <uchusen-short>: a short part of a real flight with one goal, flown by hand. The flying is <uchusen-land>'s or <uchusen-launch>'s: this puts the right one in its place with its start, and judges what was measured.
import "../land/element.ts";
import type { LandState, UchusenLand } from "../land/element.ts";
import { type LaunchState, SPEEDS, type UchusenLaunch } from "../launch/element.ts";
import { ASSISTS, bestLevel, keepLevel } from "./kept.ts";
import { type Bars, type Level, levelOf } from "./levels.ts";
import { missionOf, type ShortMission, type ShortMissionId } from "./missions.ts";

/**
 * What the computer helps with in a short mission: it leans the craft as it should be, it sets the power, both or neither.
 *
 * @example
 * ```ts no-run
 * import type { ShortAssist } from "@johnmorrisdotca/uchusen-rockets/short";
 *
 * const assist: ShortAssist = "lean";
 * document.querySelector("uchusen-short")?.setAttribute("assist", assist);
 * ```
 */
export type ShortAssist = (typeof ASSISTS)[number];

/**
 * The `detail` of a `uchusen-short` event, which the element dispatches when a mission is ready, starts, pauses or is over.
 *
 * @example
 * ```ts no-run
 * import type { ShortState } from "@johnmorrisdotca/uchusen-rockets/short";
 *
 * document.querySelector("uchusen-short")?.addEventListener("uchusen-short", (event) => {
 *   const { mission, phase, level } = (event as CustomEvent<ShortState>).detail;
 *   if (phase === "over") console.log(mission, ["not passed", "passed", "good", "excellent"][level ?? 0]);
 * });
 * ```
 */
export interface ShortState {
  mission: ShortMissionId;
  assist: ShortAssist;
  /** `next` is between two flights of one mission: `play()` begins the second. */
  phase: "loading" | "ready" | "flying" | "paused" | "next" | "over";
  /** Which of its flights this is, from 1, and how many it has. */
  flight: number;
  flights: number;
  /** Once it is over: 0 not passed, 1 passed, 2 good, 3 excellent. With two flights it is the lower of the two. */
  level: Level | null;
  /** The best level with this help, in this browser: 0 is none yet. */
  best: Level;
  /** What was measured in each flight so far, or null where it was lost or is still to come. Metres a second, metres, degrees and kilograms. */
  measures: readonly (Bars | null)[];
  /** It was started again from a look back, so its level is not kept. */
  retried: boolean;
}

type Player = UchusenLand | UchusenLaunch;
interface Try {
  level: Level;
  values: Bars | null;
  retried: boolean;
}

const LANDS: Readonly<Record<ShortAssist, string>> = { both: "both", lean: "upright", power: "power", none: "none" };
const LAUNCHES: Readonly<Record<ShortAssist, string>> = { both: "both", lean: "tilt", power: "power", none: "none" };
/** Handed on as they are to what flies it. */
const PASSED = ["speed", "lang", "assets", "earth-texture"] as const;
const CSS = ":host { display: block; position: relative; overflow: hidden; min-height: 260px; } :host([hidden]) { display: none; } .player { position: absolute; inset: 0; width: 100%; height: 100%; border-radius: inherit; }";

const Base = (typeof HTMLElement === "undefined" ? class {} : HTMLElement) as typeof HTMLElement;

/**
 * The `<uchusen-short>` element: a short part of a real flight, flown by hand in the browser, with one goal and three levels: passed, good and excellent. It holds a `<uchusen-land>` or a `<uchusen-launch>`, which has the picture, the keys and the controls. It says nothing itself: a page shows the goal and the level, from the `uchusen-short` event.
 *
 * Attributes:
 *
 * - `mission`: which one: `jacklyn` (the default), `sixty`, `last-push`, `to-spare`, `first-ship`, `two-at-once`, `bullseye`, `slide`, `eight`, `arms`, `nearly-empty` or `flip`.
 * - `assist`: `both` (the default), `lean`, `power` or `none`.
 * - `speed`: how many times faster than real a launch flies: `1`, `2`, `4` or `8`. Without it, `4` for the two missions from the pad to orbit and `2` for the last push. A landing always flies at 1.
 * - `lang`: `en` or `ja`.
 * - `assets`: the folder with this package's assets.
 * - `earth-texture`: a folder with `day-2048.webp`, `night-2048.webp` and `clouds-2048.webp`. Without it the Earth has flat land and sea colours.
 *
 * @example
 * ```ts no-run
 * import type { UchusenShort } from "@johnmorrisdotca/uchusen-rockets/short";
 *
 * const short = document.createElement("uchusen-short") as UchusenShort;
 * short.setAttribute("mission", "bullseye");
 * document.body.append(short);
 * short.play();
 * ```
 */
export class UchusenShort extends Base {
  static readonly observedAttributes = ["mission", "assist", ...PASSED];

  private player: Player | null = null;
  private at = 0;
  private tries: (Try | null)[] = [];
  private phase: ShortState["phase"] = "loading";
  /** Flies as soon as the next flight is ready. */
  private goes = false;
  private told = "";

  connectedCallback(): void {
    if (!this.player) this.begin();
  }

  attributeChangedCallback(name: string, before: string | null, after: string | null): void {
    if (!this.player || before === after) return;
    if (name === "mission") this.begin();
    else if (name === "assist") {
      const again = this.at > 0 || this.tries[0];
      if (again) this.begin();
      else this.help();
      this.tell();
    } else this.pass(name);
  }

  get mission(): ShortMissionId {
    return this.chosen.id;
  }

  private get chosen(): ShortMission & { id: ShortMissionId } {
    return missionOf(this.getAttribute("mission"));
  }

  get assist(): ShortAssist {
    return ASSISTS.find((one) => one === this.getAttribute("assist")) ?? "both";
  }

  /** How many times faster than real a launch flies. */
  get speed(): number {
    return SPEEDS.find((one) => String(one) === this.getAttribute("speed")) ?? this.chosen.speed ?? 2;
  }

  get playing(): boolean {
    return this.player?.playing ?? false;
  }

  /** The level of the last flight, or null until the mission is over. */
  get level(): Level | null {
    return this.phase === "over" ? (Math.min(...this.tries.map((one) => one?.level ?? 0)) as Level) : null;
  }

  /** What flies it now: a `<uchusen-land>` or a `<uchusen-launch>`. */
  get flown(): UchusenLand | UchusenLaunch | null {
    return this.player;
  }

  /** Starts, or goes on after a pause or with the next flight. When the mission is over it starts again. */
  play(): void {
    if (this.phase === "next") {
      this.at += 1;
      this.goes = true;
      this.put();
    } else if (this.phase === "over" && this.at > 0) this.restart();
    else if (this.phase === "loading") this.goes = true;
    else this.player?.play();
  }

  pause(): void {
    this.goes = false;
    this.player?.pause();
  }

  /** Goes back to the start of the mission and flies at once. */
  restart(): void {
    const first = this.at === 0;
    this.tries = [];
    this.at = 0;
    if (first && this.phase !== "loading") this.player?.restart();
    else {
      this.goes = true;
      this.put();
    }
  }

  private begin(): void {
    this.at = 0;
    this.tries = [];
    this.goes = false;
    this.put();
  }

  private pass(name: string): void {
    // the page's language does not reach through this element to the one inside
    const value = name === "speed" ? String(this.speed) : this.getAttribute(name) ?? (name === "lang" ? (this.closest("[lang]")?.getAttribute("lang") ?? null) : null);
    if (value === null) this.player!.removeAttribute(name);
    else this.player!.setAttribute(name, value);
  }

  private help(): void {
    this.player!.setAttribute("assist", (this.chosen.flights[this.at]!.land ? LANDS : LAUNCHES)[this.assist]);
  }

  /** Puts the flight in its place: a new one for each, so that nothing of the last one is left. */
  private put(): void {
    const { land, launch } = this.chosen.flights[this.at]!;
    this.phase = "loading";
    const player = document.createElement(land ? "uchusen-land" : "uchusen-launch") as Player;
    player.className = "player";
    this.player = player;
    for (const name of PASSED) this.pass(name);
    this.help();
    if (land) (player as UchusenLand).given = land;
    else (player as UchusenLaunch).given = launch!;
    player.addEventListener("uchusen-land", this.hear);
    player.addEventListener("uchusen-launch", this.hear);
    const root = this.shadowRoot ?? this.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = CSS;
    root.replaceChildren(style, player);
    this.tell();
  }

  private hear = (event: Event): void => {
    if (event.target !== this.player) return;
    const state = (event as CustomEvent<LandState | LaunchState>).detail;
    const { flights } = this.chosen;
    if (state.phase !== "over") {
      this.tries[this.at] = null;
      // no flight of a mission is made from parts, so none is refused
      this.phase = state.phase === "refused" ? "loading" : state.phase;
      this.tell();
      if (state.phase === "ready" && this.goes) {
        this.goes = false;
        this.player!.play();
      }
      return;
    }
    const lands = "touch" in state;
    const safe = lands ? state.loss === null : state.end === "orbit";
    const values: Bars = lands ? { speed: state.touch!.speed, side: state.touch!.side, distance: state.touch!.distance, tilt: state.touch!.tilt, left: state.touch!.left } : state.measures!;
    const level = levelOf(this.chosen.levels, safe, values);
    this.tries[this.at] = { level, values: safe ? values : null, retried: lands && state.retried };
    this.phase = level > 0 && this.at + 1 < flights.length ? "next" : "over";
    if (this.level && !this.retried) keepLevel(this.mission, this.assist, this.level);
    this.tell();
  };

  private get retried(): boolean {
    return this.tries.some((one) => one?.retried);
  }

  /** Tells the page when something has changed. */
  private tell(): void {
    const { mission, assist, phase, level, retried } = this;
    const { flights } = this.chosen;
    const detail: ShortState = { mission, assist, phase, flight: this.at + 1, flights: flights.length, level, best: bestLevel(mission, assist), measures: flights.map((_, i) => this.tries[i]?.values ?? null), retried };
    const text = JSON.stringify(detail);
    if (text === this.told) return;
    this.told = text;
    this.dispatchEvent(new CustomEvent("uchusen-short", { detail, bubbles: true, composed: true }));
  }
}

if (typeof customElements !== "undefined" && !customElements.get("uchusen-short")) customElements.define("uchusen-short", UchusenShort);
