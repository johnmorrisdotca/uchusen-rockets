// What stands over the picture of a flight and can be pressed: a name tag for each craft, the frame of the small picture with its own few controls, the button that centres the view, and the offer to go on with another craft. It draws no picture itself: it says where the small one goes.
import type { HullCamera } from "../data/hullCameras.ts";
import { craftAt, craftOf, emptyState } from "../flightpath/state.ts";
import type { FlightPath } from "../flightpath/types.ts";
import { CAMERAS, type CameraName } from "./cameras.ts";
import { endOf, flyers } from "./clock.ts";
import { bindHands, type Hands, ZOOM_STEP, zoomBy } from "./hands.ts";
import { type Box, clearOf, colourOf, edgeAt, type Mark } from "./marks.ts";
import { HELD } from "./pose.ts";
import { readingAt } from "./read.ts";
import { type Language, LENS_MARKS, lengthText, lensText, nameOf, say, speedText, timeText } from "./words.ts";

/** What the reader can ask for here. */
export interface Asks {
  follow: (craft: string) => void;
  /** Shows a craft in the small picture. */
  second: (craft: string) => void;
  swap: () => void;
  fold: () => void;
  centre: () => void;
  goOn: (craft: string) => void;
  /** Turns, moves and zooms the small picture. */
  hands: Hands;
  /** The cameras on a craft's hull now. */
  hulls: (craft: string) => readonly HullCamera[];
  /** Chooses the small picture's camera, one on the hull as `board:` and its id, and its size and side. */
  camera: (camera: string) => void;
  size: (size: InsetSize) => void;
  side: (side: "left" | "right") => void;
}

export const SIZES = ["small", "medium", "large"] as const;
/**
 * How large the small picture of the flight view is.
 *
 * @example
 * ```ts no-run
 * import type { InsetSize } from "@johnmorrisdotca/uchusen-rockets/replay";
 *
 * const size: InsetSize = "large";
 * document.querySelector("uchusen-replay")?.setAttribute("inset-size", size);
 * ```
 */
export type InsetSize = (typeof SIZES)[number];

/** What the picture shows at a moment. */
export interface Moment {
  t: number;
  width: number;
  height: number;
  marks: readonly Mark[];
  follow: string;
  /** The craft in the small picture, or null while there is none. */
  second: string | null;
  /** The craft that the small picture could show. */
  live: readonly string[];
  /** The reader wants a small picture. */
  open: boolean;
  /** The view is not where the camera has it by itself: the large picture's, and the small one's. */
  moved: boolean;
  secondMoved: boolean;
  secondCamera: CameraName;
  /** The large picture is from a camera on its craft's hull. */
  aboard: boolean;
  /** The camera on the hull that the small picture is from, if it is from one. */
  secondHull: HullCamera | null;
  size: InsetSize;
  side: "left" | "right";
}

/** Seconds a lost craft's tag stays. */
const MOURNED = 60;
/** From this time on there is nothing left of a craft to see. */
export const goneAt = (path: FlightPath, craft: string): number => endOf(path, craft) + (craftOf(path, craft)?.ending === "lost" ? MOURNED : HELD);

const GAP = 10;
/** Dots kept free over the small picture for its controls. */
const TOOLS = 52;
/** Dots kept free at the top right, at the least, for the words on what the numbers rest on. */
const BASIS = 56;
/** So many dots long a craft is seen for what it is, and needs no mark. */
const LARGE = 30;
/** From a tag's end to the middle of its dot, dots. */
const DOT = 14.5;
const SVG = "http://www.w3.org/2000/svg";
const ICONS = { swap: "M7 4 3 8l4 4M3 8h11M13 12l4 4-4 4M17 16H6", fold: "M5 5l10 10M15 5 5 15", open: "M2 4h16v12H2zM10 10h6v4h-6z", centre: "M10 2v4M10 14v4M2 10h4M14 10h4M10 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z", in: "M4 10h12M10 4v12", out: "M4 10h12", size: "M11 3h6v6M17 3l-6 6M9 17H3v-6M3 17l6-6", left: "M16 10H4M9 5l-5 5 5 5", right: "M4 10h12M11 5l5 5-5 5" } as const;

export class Overlay {
  /** Where the small picture goes, or null. */
  box: Box | null = null;
  /** Where the numbers end, in dots from the top. */
  top = 0;
  private stage: HTMLElement;
  private asks: Asks;
  private nodes: { tags: HTMLElement; stack: HTMLElement; inset: HTMLElement; swap: HTMLElement; name: HTMLElement; lens: HTMLElement; numbers: HTMLElement; tools: HTMLElement; back: HTMLElement; out: HTMLElement; in: HTMLElement; camera: HTMLSelectElement; size: HTMLElement; side: HTMLElement; row: HTMLElement; fold: HTMLElement; centre: HTMLElement; offer: HTMLElement };
  private tags = new Map<string, HTMLElement>();
  private path: FlightPath | null = null;
  private language: Language = "en";
  private size: InsetSize = "small";
  private side: "left" | "right" = "right";
  /** Parts of the picture that a tag keeps off, and when they were measured. */
  private taken: Box[] = [];
  private measured = Number.NEGATIVE_INFINITY;
  /** The small picture's controls are out. */
  private busy = false;
  private last: Moment | null = null;
  private state = emptyState();
  private told = "";

  constructor(stage: HTMLElement, asks: Asks) {
    this.stage = stage;
    this.asks = asks;
    const tags = this.make("div", "tags", stage);
    const stack = this.make("div", "over mark", tags);
    stack.setAttribute("aria-hidden", "true");
    this.make("i", "", stack);
    this.make("span", "", stack);
    const inset = this.make("div", "inset", stage);
    inset.tabIndex = 0;
    const name = this.make("b", "", inset);
    const numbers = this.make("span", "", inset);
    const lens = this.make("small", "", inset);
    const swap = this.button("swap", inset, () => this.asks.swap());
    this.icon("swap", swap);
    const { hands } = asks;
    bindHands(inset, hands);
    const tools = this.make("div", "tools", inset);
    const zoom = (name: "in" | "out", times: number) => {
      const one = this.button(name, tools, () => hands.look({ zoom: zoomBy(hands.reader().zoom, times) }));
      this.icon(name, one);
      return one;
    };
    const [out, into] = [zoom("out", 1 / ZOOM_STEP), zoom("in", ZOOM_STEP)];
    const camera = this.make("select", "", tools) as HTMLSelectElement;
    camera.addEventListener("change", () => this.asks.camera(camera.value));
    // a second press can come before the next picture has told of the first
    const size = this.button("size", tools, () => {
      this.size = SIZES[(SIZES.indexOf(this.size) + 1) % SIZES.length]!;
      this.asks.size(this.size);
    });
    this.icon("size", size);
    const side = this.button("side", tools, () => {
      this.side = this.side === "left" ? "right" : "left";
      this.asks.side(this.side);
    });
    const back = this.button("back", tools, () => hands.centre());
    this.make("span", "", back);
    this.icon("centre", back);
    const row = this.make("div", "row", stage);
    const fold = this.button("fold", stage, () => this.asks.fold());
    const centre = this.button("centre", stage, () => this.asks.centre());
    this.make("span", "", centre);
    this.icon("centre", centre);
    const offer = this.make("div", "offer", stage);
    for (const node of [stack, inset, row, fold, centre, offer]) node.hidden = true;
    for (const node of [inset, row]) node.setAttribute("role", "group");
    tags.setAttribute("role", "group");
    this.nodes = { tags, stack, inset, swap, name, lens, numbers, tools, back, out, in: into, camera, size, side, row, fold, centre, offer };
    // a press beside the small picture puts its controls away
    stage.addEventListener("pointerdown", () => {
      const held = (stage.getRootNode() as ShadowRoot).activeElement as HTMLElement | null;
      if (held && inset.contains(held)) held.blur();
    });
    // the tags make room for its controls, on a picture that stands still too
    for (const type of ["pointerenter", "pointerleave", "focusin", "focusout"]) {
      inset.addEventListener(type, () => {
        const busy = inset.matches(":hover, :focus-within");
        if (busy === this.busy || !this.last) return;
        this.busy = busy;
        this.place(this.last, Number.NEGATIVE_INFINITY);
      });
    }
    // whoever has the space bar for moving the view keeps it from the buttons in here. It is heard on its way in: the small picture lets no key out
    stage.addEventListener("keydown", (event) => {
      if (event.key === " " && event.defaultPrevented && !event.repeat) (event.target as Element).closest<HTMLElement>("button")?.click();
    }, true);
  }

  private make(tag: string, className: string, into: HTMLElement): HTMLElement {
    const node = document.createElement(tag);
    node.className = className;
    into.appendChild(node);
    return node;
  }

  private button(className: string, into: HTMLElement, press: () => void): HTMLElement {
    const node = this.make("button", className, into);
    node.setAttribute("type", "button");
    node.addEventListener("click", press);
    return node;
  }

  private icon(name: keyof typeof ICONS, into: HTMLElement): void {
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "0 0 20 20");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(SVG, "path");
    path.setAttribute("d", ICONS[name]);
    svg.appendChild(path);
    into.replaceChildren(...[...into.children].filter((one) => one.tagName.toLowerCase() !== "svg"), svg);
  }

  /** Makes the tags of a flight, in a language. */
  name(path: FlightPath, language: Language): void {
    const { nodes } = this;
    [this.path, this.language, this.told, this.measured] = [path, language, "", Number.NEGATIVE_INFINITY];
    nodes.tags.setAttribute("aria-label", say(language, "tags"));
    nodes.stack.lastElementChild!.textContent = say(language, "stack");
    (nodes.stack.firstElementChild as HTMLElement).style.background = colourOf(0);
    nodes.out.setAttribute("aria-label", say(language, "zoomOut"));
    nodes.in.setAttribute("aria-label", say(language, "zoomIn"));
    nodes.camera.setAttribute("aria-label", say(language, "camera"));
    nodes.camera.removeAttribute("data-for");
    nodes.row.setAttribute("aria-label", say(language, "small"));
    const ids = flyers(path);
    this.tags = new Map(
      ids.map((id) => {
        const name = nameOf(craftOf(path, id)!, language);
        const tag = this.button("mark", nodes.tags, () => this.asks.follow(id));
        const dot = this.make("i", "", tag);
        dot.style.background = colourOf(path.crafts.findIndex((one) => one.id === id));
        this.make("span", "", tag).textContent = name;
        this.make("small", "", tag);
        tag.setAttribute("aria-label", say(language, "follow").replace("{craft}", name));
        tag.setAttribute("data-craft", id);
        return [id, tag];
      }),
    );
    nodes.tags.replaceChildren(nodes.stack, ...this.tags.values());
  }

  /** The cameras that the small picture can have: those on its craft's hull are together under one name. */
  private cameras(craft: string): void {
    const { language, nodes, path } = this;
    const hulls = this.asks.hulls(craft);
    const key = [craft, ...hulls.map(({ id }) => id)].join();
    if (nodes.camera.getAttribute("data-for") === key) return;
    nodes.camera.setAttribute("data-for", key);
    const option = (value: string, text: string): HTMLOptionElement => Object.assign(document.createElement("option"), { value, textContent: text });
    // the tower's camera is the drone ship's where a stage lands on one, and the pad's for a booster that lands on land
    const { pad } = craftOf(path!, craft)!;
    const deck = pad ? "pad" : path!.crafts.some((one) => one.ending === "landed") ? "deck" : "tower";
    nodes.camera.replaceChildren(
      ...CAMERAS.map((camera) => {
        const name = say(language, `camera_${camera === "tower" ? deck : camera}`);
        if (camera !== "board" || !hulls.length) return option(camera, name);
        const group = Object.assign(document.createElement("optgroup"), { label: name });
        group.append(...hulls.map((one) => option(`board:${one.id}`, `${LENS_MARKS[one.basis]} ${one.name[language]}`)));
        return group;
      }),
    );
  }

  /** Lays the small picture out, before the pictures are drawn. */
  lay({ width, height, second, live, open, size, side }: Pick<Moment, "width" | "height" | "second" | "live" | "open" | "size" | "side">): void {
    const { nodes } = this;
    const row = live.length > 1 ? 50 : 0;
    const small = Math.min(300, Math.max(width * 0.3, Math.min(170, width * 0.44)), (height * 0.46) / 0.75);
    // as large as it can be beside the followed craft, or under it where the screen is narrow, with room for its controls: under the numbers, or on a wide screen's right side only under the line that says what they rest on
    const read = this.stage.querySelector<HTMLElement>(".read");
    this.top = read ? read.offsetTop + read.offsetHeight : 0;
    const how = this.stage.querySelector<HTMLElement>(".how");
    const basis = Math.max(BASIS, how ? how.offsetTop + how.offsetHeight + 6 : 0);
    const free = side === "right" ? (width >= 560 ? basis : Math.max(basis, this.top)) : this.top;
    const under = height - free - TOOLS - GAP - row;
    const large = Math.max(small, Math.min(Math.max(width / 2 - 24, Math.min(width - 2 * GAP, (height / 2 - 30 - GAP - row) / 0.75)), under / 0.75));
    const wide = Math.round(size === "large" ? large : size === "medium" ? (small + large) / 2 : small);
    const tall = Math.round(wide * 0.75);
    const box: Box = { x: side === "left" ? GAP : width - GAP - wide, y: height - GAP - row - tall, width: wide, height: tall };
    // above the small picture and its controls, or beside it where the words at the top need that room
    const beside = box.y - TOOLS - (nodes.offer.offsetHeight || 44) < free && width - wide >= 340;
    this.box = second && open ? box : null;
    const key = JSON.stringify([box, beside, second, open, live, size, side, this.language]);
    if (key === this.told) return;
    this.told = key;
    this.measured = Number.NEGATIVE_INFINITY;
    [this.size, this.side] = [size, side];
    const [near, far] = side === "left" ? (["left", "right"] as const) : (["right", "left"] as const);
    nodes.inset.hidden = !this.box;
    Object.assign(nodes.inset.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.width}px`, height: `${box.height}px` });
    Object.assign(nodes.tools.style, { [near]: "-1px", [far]: "auto", width: `${width - 2 * GAP}px`, justifyContent: side === "left" ? "flex-start" : "flex-end" });
    nodes.row.hidden = !this.box || !row;
    Object.assign(nodes.row.style, { [near]: `${GAP}px`, [far]: "auto", bottom: `${GAP}px` });
    nodes.fold.hidden = !live.length;
    Object.assign(nodes.fold.style, { right: `${width - box.x - box.width}px`, top: `${box.y}px` });
    Object.assign(nodes.centre.style, { [far]: `${GAP}px`, [near]: "auto" });
    Object.assign(nodes.offer.style, { [near]: `${beside ? 2 * GAP + wide : GAP}px`, [far]: "auto", bottom: `${GAP + row + (beside ? 0 : tall + TOOLS)}px`, alignItems: side === "left" ? "flex-start" : "flex-end" });
    nodes.size.hidden = large - small < 20;
    nodes.size.setAttribute("aria-label", say(this.language, `size_${size}`));
    this.icon(side === "left" ? "right" : "left", nodes.side);
    nodes.side.setAttribute("aria-label", say(this.language, side === "left" ? "toRight" : "toLeft"));
    this.icon(open ? "fold" : "open", nodes.fold);
    nodes.fold.setAttribute("aria-label", say(this.language, open ? "hideSmall" : "showSmall"));
    if (second) {
      const name = this.nameOf(second);
      nodes.name.textContent = name;
      nodes.inset.setAttribute("aria-label", say(this.language, "smallOf").replace("{craft}", name));
      nodes.back.firstElementChild!.textContent = this.backTo(name);
      nodes.back.setAttribute("aria-label", this.backTo(name));
      nodes.swap.setAttribute("aria-label", say(this.language, "swap").replace("{craft}", name));
    }
    nodes.row.replaceChildren(
      ...live.map((id) => {
        const one = this.button("pick", nodes.row, () => this.asks.second(id));
        one.textContent = this.nameOf(id);
        one.setAttribute("aria-pressed", String(id === second));
        return one;
      }),
    );
  }

  private backTo(name: string): string {
    return say(this.language, "back").replace("{craft}", this.language === "en" ? name.toLowerCase() : name);
  }

  private nameOf(craft: string): string {
    return nameOf(craftOf(this.path!, craft)!, this.language);
  }

  /** Puts the tags where their craft are, once the pictures are drawn. */
  place(moment: Moment, now: number): void {
    const { nodes, path, language } = this;
    const { t, width, height, marks, follow, second, live, moved, secondMoved, secondCamera, aboard, secondHull } = moment;
    if (!path) return;
    this.last = moment;
    nodes.back.hidden = !secondMoved;
    if (second) this.cameras(second);
    const camera = secondHull ? `board:${secondHull.id}` : secondCamera;
    if (nodes.camera.value !== camera) nodes.camera.value = camera;
    const lens = secondHull ? `${secondHull.name[language]}\n${lensText(secondHull.basis, language)}` : "";
    if (nodes.lens.textContent !== lens) nodes.lens.textContent = lens;
    if (second && this.box) {
      const { phase } = craftAt(path, second, t, this.state);
      const { height: high, speed } = readingAt(path, second, t, this.state);
      const { ending } = craftOf(path, second)!;
      const text = phase === "ended" ? `${say(language, `end_${ending}` as "end_caught")} ${timeText(endOf(path, second))}` : `${lengthText(high, language)}  ${speedText(speed, language)}`.replace(/(?<=\d) /g, "\u00a0");
      if (nodes.numbers.textContent !== text) nodes.numbers.textContent = text;
    }
    if (nodes.centre.hidden === moved) {
      nodes.centre.hidden = !moved;
      this.measured = Number.NEGATIVE_INFINITY;
    }
    const alone = (craftOf(path, follow)?.parted ?? Number.POSITIVE_INFINITY) <= t;
    const name = alone ? this.nameOf(follow) : say(language, "stack");
    const back = this.backTo(name);
    if (nodes.centre.children[0]!.textContent !== back) {
      nodes.centre.children[0]!.textContent = back;
      nodes.centre.setAttribute("aria-label", back);
      this.measured = Number.NEGATIVE_INFINITY;
    }
    const ended = t >= endOf(path, follow);
    const going = ended ? live.filter((id) => t < endOf(path, id)) : [];
    if (nodes.offer.getAttribute("data-for") !== going.join() + language) {
      nodes.offer.setAttribute("data-for", going.join() + language);
      nodes.offer.replaceChildren(
        ...going.map((id) => {
          const one = this.button("go", nodes.offer, () => this.asks.goOn(id));
          one.textContent = say(language, "goOn").replace("{craft}", this.nameOf(id));
          return one;
        }),
      );
      this.measured = Number.NEGATIVE_INFINITY;
    }
    nodes.offer.hidden = !going.length;
    if (now - this.measured > 500 || now <= this.measured) this.measure(now, width);
    // the line of words goes over the small picture where there is no room beside it
    const said = this.stage.querySelector<HTMLElement>(".said");
    const beside = !this.box || !said || (this.side === "left" ? this.box.x + this.box.width < (width - said.offsetWidth) / 2 : this.box.x > (width + said.offsetWidth) / 2);
    if (said) said.style.bottom = beside && !(moved && width < 560) ? "" : `${height - (this.box?.y ?? height - 44) + (this.box && this.busy ? TOOLS : 8)}px`;

    const own = marks.find((one) => one.craft === follow);
    nodes.stack.hidden = alone || aboard || !own?.seen || !(own.lost || own.tall < LARGE);
    nodes.stack.classList.toggle("lost", Boolean(own?.lost));
    if (own && !nodes.stack.hidden) nodes.stack.style.transform = `translate(${(own.x * width).toFixed(1)}px, ${(own.y * height).toFixed(1)}px) translateY(-50%)`;

    const placed: Box[] = [...this.taken, ...(this.box ? [this.box] : [])];
    for (const [id, tag] of this.tags) {
      const mark = marks.find((one) => one.craft === id);
      tag.hidden = !mark || t < craftOf(path, id)!.parted! || t > goneAt(path, id) || (aboard && id === follow);
      if (!mark || tag.hidden) continue;
      this.tag(tag, mark, id === follow, placed, width, height);
    }
  }

  private tag(tag: HTMLElement, mark: Mark, main: boolean, placed: Box[], width: number, height: number): void {
    const [dot, , far] = tag.children as unknown as [HTMLElement, HTMLElement, HTMLElement];
    tag.setAttribute("aria-pressed", String(main));
    tag.classList.toggle("lost", mark.lost);
    tag.classList.toggle("out", !mark.seen);
    tag.classList.toggle("hidden", mark.seen && mark.hidden);
    // a hull that can be seen needs no name on it: its button is there for the keyboard and for readers of the page
    const large = mark.seen && !mark.lost && mark.tall >= LARGE;
    tag.classList.toggle("quiet", large);
    const text = main ? "" : lengthText(mark.away, this.language);
    if (far.textContent !== text) far.textContent = text;
    const [wide, tall] = [tag.clientWidth, tag.clientHeight];
    let box: Box;
    if (mark.seen) {
      // its dot on the craft, and its name beside that
      const x = mark.x * width;
      const flip = x + wide > width;
      tag.classList.toggle("flip", flip);
      box = { x: flip ? x - wide + DOT : x - DOT, y: mark.y * height - tall / 2, width: wide, height: tall };
      dot.style.transform = "";
    } else {
      const [x, y] = edgeAt(mark.way, { width, height }, 6);
      box = { x: x - wide / 2, y: y - tall / 2, width: wide, height: tall };
      dot.style.transform = `rotate(${Math.round((Math.atan2(mark.way[1], mark.way[0]) * 180) / Math.PI)}deg)`;
    }
    if (!large) box = clearOf({ ...box, x: Math.max(4, Math.min(width - wide - 4, box.x)), y: Math.max(4, Math.min(height - tall - 4, box.y)) }, placed, { width, height });
    if (!large) placed.push(box);
    tag.style.transform = `translate(${box.x.toFixed(1)}px, ${box.y.toFixed(1)}px)`;
  }

  /** The numbers, the words and the buttons that a tag must not cover. */
  private measure(now: number, width: number): void {
    this.measured = now;
    const { centre, tools } = this.nodes;
    // its words go where the small picture leaves no room for them
    centre.classList.remove("bare");
    centre.classList.toggle("bare", Boolean(this.box) && centre.offsetWidth > width - this.box!.width - 3 * GAP);
    const from = this.stage.getBoundingClientRect();
    this.taken = [...this.stage.children, ...(this.box && this.busy ? tools.children : [])]
      .filter((node) => node !== this.nodes.tags && node !== this.nodes.inset && node.tagName.toLowerCase() !== "canvas" && node.tagName.toLowerCase() !== "svg" && !(node as HTMLElement).hidden)
      .map((node) => node.getBoundingClientRect())
      .map((one) => ({ x: one.left - from.left, y: one.top - from.top, width: one.width, height: one.height }))
      .filter((one) => one.width > 0 && one.height > 0);
  }
}
