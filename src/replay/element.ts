// <uchusen-replay>: one real flight, watched from the ground to space and back. It holds the clock and the words, and hands each moment to the picture, which comes with three.js only when the element is on screen. At rest it asks for no frame at all: paused, out of sight, in a hidden tab or at its end, nothing is drawn.
import { glProbe } from "../element/probe.ts";
import { FLIGHT_PATHS, type FlightPathId, loadFlightPath } from "../flightpath/catalogue.ts";
import { craftAt, emptyState } from "../flightpath/state.ts";
import type { FlightPath } from "../flightpath/types.ts";
import { barAt, barOf, type Bar, endOf, hurryAt, step, type Timeline, timelineOf, timeOnBar } from "./clock.ts";
import type { CameraName, Reader } from "./cameras.ts";
import { frameAt, into } from "./place.ts";
import { CSS } from "./styles.ts";
import type { Rocket } from "./vehicles.ts";
import type { ReplayView } from "./view.ts";
import { basisText, engineText, eventName, hurryText, type Language, lengthText, lostText, readTime, say, speedText, timeText } from "./words.ts";

const CAMERA_NAMES: readonly CameraName[] = ["chase", "ground", "tower", "board", "map"];

/** An event of the flight as a page can list it: its time, its name in the element's language, and which craft it is of. */
export interface ReplayEvent {
  id: string;
  t: number;
  name: string;
  craft: "ship" | "booster" | "both";
}

/** What `uchusen-replay` carries in `detail` each time the element's state changes: not on every frame. */
export interface ReplayState {
  flight: string;
  ready: boolean;
  playing: boolean;
  /** At the end of the followed craft's flight. */
  ended: boolean;
  t: number;
  follow: "ship" | "booster";
  camera: CameraName;
  /** Whether the coasts are hurried through. */
  hurry: boolean;
  speed: number;
}

const media = (query: string): boolean => typeof matchMedia === "function" && matchMedia(query).matches;

let assetBase: string | null = null;
const Base = (typeof HTMLElement === "undefined" ? class {} : HTMLElement) as typeof HTMLElement;

/**
 * Attributes: `flight` (an id from `FLIGHT_PATHS`), `follow` (`ship` or `booster`), `camera` (`chase`, `ground`, `tower`, `board` or `map`), `at` (seconds from liftoff, `T+390`), `speed`, `coast` (`fast`, or `flown` to
 * wait through the coasts as they were), `playing`, `lang` (`en` or `ja`), `assets` (where the package's assets are served from) and `earth-texture` (a folder with `day-2048.webp`, `night-2048.webp` and `clouds-2048.webp`).
 */
export class UchusenReplay extends Base {
  static readonly observedAttributes = ["flight", "follow", "camera", "at", "speed", "coast", "playing", "lang"];

  /** Pictures drawn since the element was made. */
  frames = 0;
  private path: FlightPath | null = null;
  private rocket: Rocket | null = null;
  private line: Timeline | null = null;
  private scale: Bar | null = null;
  private view: ReplayView | null = null;
  private making = false;
  private t = 0;
  private running = false;
  private frame = 0;
  private last = 0;
  private late = { sum: 0, count: 0 };
  /** 30 pictures a second instead of 60, for a screen that cannot keep up. */
  private half = false;
  private kept = false;
  /** Height of the lowest engines over the ground at the last picture. */
  private low = 0;
  private seen = false;
  private watch: IntersectionObserver | null = null;
  private measure: ResizeObserver | null = null;
  private turn = 0;
  private reader: Reader = { yaw: 0, tilt: 0, zoom: 1 };
  private state = emptyState();
  private told = "";
  private nodes!: { stage: HTMLElement; line: HTMLElement; done: HTMLElement; ticks: HTMLElement; range: HTMLInputElement; clock: HTMLElement; kind: HTMLElement; why: HTMLElement; said: HTMLElement; swatch: HTMLElement; marks: Record<"ship" | "booster", HTMLElement>; numbers: Record<"height" | "speed" | "away" | "engines", readonly [HTMLElement, HTMLElement]>; time: HTMLElement };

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
      if (name === "follow") this.lay();
      if (name === "camera") this.reader = { yaw: 0, tilt: 0, zoom: 1 };
      if (name === "lang") this.name();
      this.redraw();
      this.tell();
    }
  }

  get language(): Language {
    return (this.getAttribute("lang") ?? this.closest("[lang]")?.getAttribute("lang") ?? "en").toLowerCase().startsWith("ja") ? "ja" : "en";
  }

  get flight(): FlightPathId {
    const asked = this.getAttribute("flight");
    return FLIGHT_PATHS.find((one) => one.id === asked)?.id ?? FLIGHT_PATHS[0].id;
  }

  /** The craft that is followed: the ship where the flight's path has one, unless `follow` says the booster. */
  get follow(): "ship" | "booster" {
    const { booster, ship } = FLIGHT_PATHS.find((one) => one.id === this.flight)!.ends as { booster?: unknown; ship?: unknown };
    return booster && (!ship || this.getAttribute("follow") === "booster") ? "booster" : "ship";
  }

  get camera(): CameraName {
    return CAMERA_NAMES.find((one) => one === this.getAttribute("camera")) ?? "chase";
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

  /** Seconds from liftoff. */
  get time(): number {
    return this.t;
  }

  /** When the view of the followed craft starts, a little before liftoff, and when its path ends, in seconds from liftoff. */
  get start(): number {
    return this.line?.from ?? 0;
  }

  get end(): number {
    return this.path ? endOf(this.path, this.follow) : 0;
  }

  /** Liftoff in UTC, once the flight has come. */
  get liftoff(): string | null {
    return this.path?.liftoff ?? null;
  }

  /** The id of the followed craft's last event by now, or null before liftoff. */
  get passed(): string | null {
    return this.state.event?.id ?? null;
  }

  /** The events of the flight, in the element's language. */
  get events(): ReplayEvent[] {
    return (this.path?.events ?? []).map((event) => ({ id: event.id, t: event.t, name: eventName(event, this.language), craft: event.vehicle === "stack" ? "both" : event.vehicle }));
  }

  play(): void {
    if (!this.line) {
      this.running = true;
      return;
    }
    if (this.t >= this.line.to) this.t = this.line.from;
    this.running = true;
    this.half = false;
    this.wake();
    this.tell();
  }

  pause(): void {
    this.running = false;
    this.tell();
  }

  /** Goes to a time, in seconds from liftoff. An event of the other craft is watched with that craft. */
  seek(t: number): void {
    this.t = this.line ? Math.min(this.line.to, Math.max(this.line.from, t)) : t;
    this.redraw();
    this.tell();
  }

  /** Goes to an event by its id, and follows the craft it is of. */
  jump(id: string): void {
    const event = this.path?.events.find((one) => one.id === id);
    if (!event) return;
    if (event.vehicle !== "stack" && event.vehicle !== this.follow) this.setAttribute("follow", event.vehicle);
    this.seek(event.t - 2);
  }

  /** Turns, tilts and closes in the camera, degrees and times, on top of where it stands by itself. */
  look(reader: Partial<Reader>): void {
    this.reader = { ...this.reader, ...reader };
    this.redraw();
  }

  /** What the last picture cost: draw calls and triangles. */
  get cost(): { calls: number; triangles: number } {
    return this.view?.drawn ?? { calls: 0, triangles: 0 };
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
    const marks = { ship: make("div", "over mark ship", stage), booster: make("div", "over mark booster", stage) };
    for (const mark of Object.values(marks)) {
      make("i", "", mark);
      make("span", "", mark);
      mark.hidden = true;
      mark.setAttribute("aria-hidden", "true");
    }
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
    this.nodes = { stage, line, done, ticks, range, clock, kind, why, said, swatch, marks, numbers, time };
    this.name();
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
    for (const key of ["height", "speed", "away", "engines"] as const) nodes.numbers[key][0].textContent = say(language, key);
    nodes.range.setAttribute("aria-label", say(language, "bar"));
    nodes.marks.ship.lastElementChild!.textContent = say(language, "ship");
    nodes.marks.booster.lastElementChild!.textContent = say(language, this.flight.startsWith("falcon") ? "stage" : "booster");
  }

  private async fetch(): Promise<void> {
    const turn = ++this.turn;
    this.path = null;
    this.nodes.said.textContent = say(this.language, "loading");
    const entry = FLIGHT_PATHS.find((one) => one.id === this.flight)!;
    try {
      const { loadRocket } = await import("./vehicles.ts");
      const [path, rocket] = await Promise.all([loadFlightPath(entry.id), loadRocket(entry.rocket, entry.variant)]);
      if (turn !== this.turn) return;
      this.path = path;
      this.rocket = rocket;
      this.nodes.said.textContent = "";
      this.t = readTime(this.getAttribute("at")) ?? this.t;
      this.lay();
      if (this.view) this.view.show(path, rocket);
      else void this.open();
      this.redraw();
      this.wake();
      this.tell();
    } catch {
      if (turn === this.turn) this.nodes.said.textContent = say(this.language, "failed");
    }
  }

  /** Lays the time bar out for the followed craft. */
  private lay(): void {
    const { path, nodes } = this;
    if (!path) return;
    const { follow } = this;
    this.line = timelineOf(path, follow);
    const own = path.events.filter((event) => event.vehicle === "stack" || event.vehicle === follow);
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
    nodes.ticks.replaceChildren(
      ...own.flatMap((event) => {
        const x = barAt(this.scale!, event.t);
        const tick = document.createElement("i");
        tick.style.left = `${x * 100}%`;
        tick.title = eventName(event, this.language);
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
    if (!glProbe().works) return this.flat();
    this.making = true;
    const { ReplayView: View } = await import("./view.ts");
    if (!this.isConnected || this.view) return;
    const folder = (name: string): string | null => {
      const value = this.getAttribute(name);
      return value ? `${value.replace(/\/$/, "")}/` : null;
    };
    const { software } = glProbe();
    this.view = new View({ assets: folder("assets") ?? assetBase ?? new URL("../assets/", import.meta.url).href, earth: folder("earth-texture"), light: software || media("(pointer: coarse), (max-width: 600px)"), still: media("(prefers-reduced-motion: reduce)"), changed: () => this.redraw() });
    this.nodes.stage.prepend(this.view.canvas);
    this.view.canvas.setAttribute("aria-hidden", "true");
    this.view.show(this.path, this.rocket);
    this.making = false;
    this.redraw();
    this.tell();
  }

  private flat(): void {
    this.nodes.said.textContent = say(this.language, "flat");
  }

  private get awake(): boolean {
    return this.seen && document.visibilityState === "visible" && this.isConnected;
  }

  /** Starts the frames when the flight plays and can be seen. */
  private wake = (): void => {
    if (this.frame || !this.awake || !this.line) return;
    if (!this.running) return;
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
    if (this.running && this.last && now - this.last < (this.half ? 28 : 12)) {
      this.frame = requestAnimationFrame(this.tick);
      return;
    }
    const passed = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0;
    const before = this.t;
    if (this.running && passed) {
      this.t = step(this.line, this.t, passed * this.speed, this.hurry);
      this.pace(now - this.last);
      if (this.t >= this.line.to) {
        this.running = false;
        this.tell();
      }
    }
    this.last = now;
    const rate = this.running ? this.speed * (this.hurry ? hurryAt(this.line, before) : 1) : this.hurry ? hurryAt(this.line, this.t) : 1;
    this.paint(now, rate);
    if (this.running) this.frame = requestAnimationFrame(this.tick);
  };

  /** A screen that cannot keep up for a second and a half gets half the pictures, and if that is not enough, fewer dots. */
  private pace(gap: number): void {
    const { late } = this;
    if (gap > 200) return;
    late.sum += gap;
    late.count++;
    if (late.sum < 1500) return;
    const usual = late.sum / late.count;
    late.sum = late.count = 0;
    if (!this.half) this.half = usual > 21;
    else if (usual > 42) this.view?.ease();
  }

  private paint(now: number, rate: number): void {
    const path = this.path!;
    const { nodes, follow, view } = this;
    craftAt(path, follow, this.t, this.state);
    this.write(rate);
    if (!view) return;
    const { clientWidth, clientHeight } = nodes.stage;
    if (!clientWidth || !clientHeight) return;
    view.resize(clientWidth, clientHeight);
    view.draw(this.line!, this.t, rate, { follow, camera: this.camera, reader: this.reader, kept: this.kept }, now);
    this.frames++;
    for (const craft of ["ship", "booster"] as const) {
      const mark = view.marks.find((one) => one.craft === craft);
      const show = Boolean(mark && (mark.lost || mark.tall < 14) && !(this.t < path.parted && craft !== follow));
      nodes.marks[craft].hidden = !show;
      nodes.marks[craft].classList.toggle("lost", Boolean(mark?.lost));
      if (show) nodes.marks[craft].style.transform = `translate(${(mark!.x * clientWidth).toFixed(1)}px, ${(mark!.y * clientHeight).toFixed(1)}px) translateY(-50%)`;
    }
  }

  /** The numbers and words of this moment. */
  private write(rate: number): void {
    const { nodes, language, follow, state, line } = this;
    const path = this.path!;
    const set = (node: HTMLElement, text: string) => {
      if (node.textContent !== text) node.textContent = text;
    };
    set(nodes.clock, timeText(this.t));
    const start = path.tracks.stack;
    const joined = this.t < path.parted;
    const stack = joined ? craftAt(path, "stack", this.t) : state;
    this.low = stack.base;
    if (this.low < 250) this.kept = false;
    // one zero for every craft: where the stack's engines stood on the pad. What comes down at sea is counted from the sea, from the parting on
    const home = joined || path.tracks[follow]?.ending === "caught";
    set(nodes.numbers.height[1], lengthText(stack.base - (home ? craftAt(path, "stack", 0).base : 0), language));
    const pad = into(frameAt(start.latitude[0]!, start.longitude[0]!, 0), frameAt(state.latitude, state.longitude, 0).at);
    const chord = Math.hypot(pad[0], pad[1], pad[2]);
    set(nodes.numbers.away[1], lengthText(2 * 6_371_000 * Math.asin(Math.min(1, chord / 12_742_000)), language));
    const bells = this.rocket![joined ? "booster" : follow].bells.length;
    set(nodes.numbers.engines[1], engineText(stack.engines, bells, language));
    const [name, why] = basisText(state.basis, language);
    set(nodes.kind, name);
    set(nodes.why, why);
    if (nodes.swatch.className !== `swatch ${state.basis}`) nodes.swatch.className = `swatch ${state.basis}`;
    const lost = state.phase === "ended" ? lostText(follow, path.tracks[follow]?.ending, language) : null;
    // a lost craft did not stop there: its last speed stays
    set(nodes.numbers.speed[1], speedText((lost ? craftAt(path, follow, path.tracks[follow]!.t.at(-1)!) : state).speed, language));
    set(nodes.said, lost ?? (rate / this.speed > 1.5 && this.hurry ? hurryText(rate / this.speed, language) : ""));
    const x = barAt(this.scale!, this.t);
    nodes.done.style.width = `${x * 100}%`;
    if (this.shadowRoot!.activeElement !== nodes.range || Math.abs(Number(nodes.range.value) - x * 1000) > 0.02) nodes.range.value = String(x * 1000);
    const spoken = `${timeText(this.t)}, ${state.event && state.event.t <= this.t ? eventName(state.event, language) : timeText(line!.from)}`;
    if (!this.running && nodes.range.getAttribute("aria-valuetext") !== spoken) nodes.range.setAttribute("aria-valuetext", spoken);
  }

  /** Tells the page when something other than the time has changed. */
  private tell(): void {
    const detail: ReplayState = { flight: this.flight, ready: this.path !== null, playing: this.running, ended: this.line !== null && this.t >= this.line.to, t: this.t, follow: this.follow, camera: this.camera, hurry: this.hurry, speed: this.speed };
    const { t, ...rest } = detail;
    const key = JSON.stringify(rest) + (this.running ? "" : t.toFixed(1));
    if (key === this.told) return;
    this.told = key;
    this.dispatchEvent(new CustomEvent("uchusen-replay", { detail, bubbles: true, composed: true }));
  }
}

/** Where the package's assets are served from, for every flight view with no `assets` attribute of its own. */
export function setReplayAssets(base: string): void {
  assetBase = base.endsWith("/") ? base : `${base}/`;
}

if (typeof customElements !== "undefined" && !customElements.get("uchusen-replay")) customElements.define("uchusen-replay", UchusenReplay);
