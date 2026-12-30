// Rockets and what to compare them with, side by side on one baseline at one scale, as one drawing with a ruler. Orthographic, so a metre is the same on every one. Pure.
import { BESIDE_NAME } from "../beside.ts";
import { build, type Built, drawnPieces } from "./index.ts";
import { check } from "../fit.ts";
import { type Angle, axesOf, cleanView, directionOf, VIEWS, type ViewName } from "../framing.ts";
import { DEFAULT_LOOK, LOOKS, type LookName } from "../looks.ts";
import { type Camera, defsOf, drawPart, orthographic } from "../draw/svg.ts";
import { MATERIALS } from "../model/materials.ts";
import type { Bounds } from "../model/pieces.ts";
import { variantOf } from "../rockets.ts";
import { cloudSvg } from "./clouds.ts";
import { jetDrawing } from "./jet.ts";
import { englishName, japaneseName, REAL_JA, shortName } from "./lineupNames.ts";

/**
 * Comparison shapes for scale. The person and building use round sizes. The three landmarks use published heights. The 747 is this package's own drawing; the others are drawn by the optional peer `@johnmorrisdotca/tatemono-towers` (see `LandmarkDrawings`).
 *
 * @example
 * ```ts
 * import { COMPARES } from "@johnmorrisdotca/uchusen-rockets/build";
 *
 * console.log(COMPARES.person.height, COMPARES.building.height);
 * ```
 */
export const COMPARES = {
  person: { name: "A person, 1.8 m", ja: "人、\u200b1.8 m", height: 1.8, width: 0.5 },
  building: { name: "A ten-storey building, 30 m", ja: "10階建ての\u200bビル、\u200b30 m", height: 30, width: 18 },
  // National Park Service, Statue Statistics: 92.99 m from the ground to the tip of the torch. The silhouette uses 93 m.
  liberty: { name: "Statue of Liberty, 93 m", ja: "自由の\u200b女神像、\u200b93 m", height: 93, width: 111 },
  // Boeing, 747-400 Airplane Characteristics for Airport Planning: the tail stands at 19.4 m (`jet.ts`).
  jet: { name: "A 747-400, 19.4 m", ja: "747-400、\u200b19.4 m", height: 19.4, width: 68.6 },
  // The Eiffel Tower's operator records 330 m to the tip after the antenna installation of March 2022.
  tower: { name: "The Eiffel Tower, 330 m", ja: "エッフェル塔、\u200b330 m", height: 330, width: 125 },
} as const;
/**
 * The name of a comparison shape that can stand in a lineup: `person`, `building`, `liberty`, `jet` or `tower`.
 *
 * @example
 * ```ts
 * import type { CompareId } from "@johnmorrisdotca/uchusen-rockets/build";
 *
 * const id: CompareId = "person";
 * console.log(id);
 * ```
 */
export type CompareId = keyof typeof COMPARES;

/**
 * The real craft that lie in the fleet band for scale: Starship with Super Heavy, Saturn V, SLS and the International Space Station. Each is a variant of the package, so its length is the sourced figure, `axis` is the way its length runs in its own model
 * (`y` up the stack, nose up; `x` along the station's long axis), and a rocket points its nose right. They are never scaled: they are drawn at the lineup's own scale.
 *
 * @example
 * ```ts
 * import { REAL_CRAFT } from "@johnmorrisdotca/uchusen-rockets/build";
 *
 * console.log(REAL_CRAFT.map((craft) => craft.name));
 * ```
 */
export const REAL_CRAFT = [
  { key: "starship:v3", name: BESIDE_NAME, axis: "y" },
  { key: "saturn-v:saturn-v", name: "Saturn V", axis: "y" },
  { key: "sls:block-1", name: "SLS Block 1", axis: "y" },
  { key: "iss:iss", name: "ISS", axis: "x" },
] as const;

/**
 * One thing standing in a lineup: its key (`starship:v3` or a comparison's name), its label and its height in metres.
 *
 * @example
 * ```ts
 * import { lineupSvg, type LineupItem } from "@johnmorrisdotca/uchusen-rockets/build";
 *
 * const items: LineupItem[] = lineupSvg({ items: ["starship:v3", "person"], unit: 3 }).items;
 * console.log(items.map((item) => item.label));
 * ```
 */
export interface LineupItem {
  /** "starship:v3" or a comparison's name. */
  key: string;
  label: string;
  height: number;
}

const xmlText = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const n = (v: number) => (Math.round(v * 10) / 10).toString();

/** A rocket painted black all over vanishes on the dark ground of a lineup, so it takes the line look's colour for its outline. Only the lines change: its shape and its figures stay. */
const edgeOf = (built: Built, look: LookName): string | undefined => {
  if (look !== "painted") return undefined;
  const hulls = built.parts.flatMap((part) => part.pieces).filter((piece) => piece.kind === "lathe" && piece.body);
  return hulls.length && hulls.every((piece) => piece.kind === "lathe" && MATERIALS[piece.material].fill === "dark") ? LOOKS.line.line : undefined;
};

/** The painted look's black parts would be lost against a dark ground: a light line is laid under them, so that only the craft's outline shows it and its own colours stay. */
const rimOf = (drawn: string, look: LookName): string => {
  if (look !== "painted") return "";
  const d = [...drawn.matchAll(/<path d="([^"]+)" fill="url\(#(?:dark|tile|bell)\)"/g)].map((found) => found[1]).join("");
  return d && `<path data-rim="" d="${d}" fill="none" stroke="#9aa4b0" stroke-width="1.4" stroke-linejoin="round"/>`;
};

/**
 * What draws the person, the building, the Statue of Liberty and the Eiffel Tower: the `@johnmorrisdotca/tatemono-towers` package itself, or anything with its `svgGroupOf`. Written out here, so no type of this package reaches the optional peer.
 *
 * @example
 * ```ts
 * import { lineupSvg, type LandmarkDrawings } from "@johnmorrisdotca/uchusen-rockets/build";
 *
 * const box: LandmarkDrawings = { svgGroupOf: (id, { unit }) => ({ svg: `<rect data-id="${id}" y="${-unit}" width="${unit}" height="${unit}"/>`, left: 0, right: unit }) };
 * console.log(lineupSvg({ items: ["person"], unit: 3, landmarks: box }).svg.includes('data-id="person"'));
 * ```
 */
export interface LandmarkDrawings {
  svgGroupOf(id: string, options: { x: number; y: number; unit: number; detail: "light" }): { svg: string; left: number; right: number };
  /** Its own list of what it draws. An item `landmark:<id>` is named and sized from it. */
  LANDMARKS?: readonly { id: string; name: { en: string; ja: string }; height: number }[];
}

/**
 * What a lineup is asked for: the items by key, how many pixels make a metre, and optionally the look, the view, what to show, a ruler and labels.
 *
 * @example
 * ```ts
 * import { lineupSvg, type LineupOptions } from "@johnmorrisdotca/uchusen-rockets/build";
 *
 * const options: LineupOptions = { items: ["starship:v2", "starship:v3", "building"], unit: 3, ruler: true, labels: true };
 * console.log(lineupSvg(options).width);
 * ```
 */
export interface LineupOptions {
  /** "starship:v1,starship:v3,person,building". */
  items: readonly string[];
  /** Pixels a metre. */
  unit: number;
  look?: LookName;
  view?: ViewName;
  show?: string;
  ruler?: boolean;
  labels?: boolean;
  /** Low clouds around the lineup at 600–2,000 m, or distant clouds in a shorter view. Off by default. */
  clouds?: boolean;
  /** Real craft for scale: Starship with Super Heavy, Saturn V, SLS and the ISS lie sideways in the fleet band, at the same scale as the fleet ships, nose right, each labelled with its name and length. One of a rocket that already stands in the row is left out. Left out: not drawn. Only where the fleet band is. */
  real?: boolean;
  /** `rockets` or `fleet` leaves out the other kind; `all` (the default) draws both. A fleet ship (a rocket whose id starts with `fleet-`) lies lengthwise in its own band below the rockets, unless `pose` is `stand`. */
  filter?: "all" | "rockets" | "fleet";
  /** Shrinks the scale, never grows it, until the whole drawing fits this many pixels across and down (either may be left out). Without it the scale is `unit`, as it always was. */
  fit?: { width?: number; height?: number };
  /** The drawing is this many pixels high and at least this wide, with the ground near its foot: the tallest thing fills the height, and a row wider than the frame is for the frame to scroll. `head` keeps that many pixels clear at the top. It takes the place of `fit`. */
  fill?: { width: number; height: number; head?: number };
  /** `stand` draws each fleet ship upright in the row, beside the others, at the same scale, and `view` turns it. Left out, a fleet ship lies in its own band, as it always has. */
  pose?: "stand";
  /** Degrees added to the view's turn about the ship's own upright axis, so a standing ship can be drawn at any angle and not only the named views. 0 (the default) is the view as named. A nonsense value is 0. */
  turn?: number;
  /** `ja` labels in Japanese: the comparisons, and each craft this package has a Japanese name for. Anything else, and left out, is English. */
  lang?: string;
  /** Draws the person, the building, the statue and the tower: pass `await import("@johnmorrisdotca/tatemono-towers")`. Left out, each of them is only a mark at its height. The element loads it by itself. */
  landmarks?: LandmarkDrawings;
}

const isFleet = (key: string): boolean => key.startsWith("fleet-");

/** How much room a label takes, in Latin letters: a Japanese character takes two. */
const widthOf = (text: string): number => [...text].reduce((sum, letter) => sum + (letter >= "\u2e80" ? 2 : 1), 0);

/** A label broken at its spaces (in Japanese, at its zero-width spaces too) into lines of about `room` letters, one word at least to a line. A number keeps its unit: "30 m" is not broken. */
function wrapWords(label: string, room: number): string[] {
  const out: string[] = [];
  for (const [, space, word] of label.replace(/(\d) (m)\b/g, "$1\u0000$2").replace(/Block (?=\d)/g, "Block\u0000").matchAll(/([ \u200b]?)([^ \u200b・]*・|[^ \u200b・]+)/g)) {
    const text = word.replaceAll("\u0000", " ");
    const glue = space === " " ? " " : "";
    const last = out[out.length - 1];
    if (last !== undefined && widthOf(last) + glue.length + widthOf(text) <= room) out[out.length - 1] = `${last}${glue}${text}`;
    else out.push(text);
  }
  return out.length ? out : [label];
}

/** A label as it is read aloud or listed, without its marks for breaking. */
const plain = (label: string): string => label.replace(/\u200b/g, "");

/** Each comparison's id in Tatemono Towers. The 747 is drawn here. */
const TOWERS = { person: "person", building: "ten-storey-building", liberty: "statue-of-liberty", tower: "eiffel-tower" } as const;
/** A comparison is drawn once and then scaled to the lineup's: at most this many pixels a metre, and about this many pixels high, as tall as a lineup is shown. A finer drawing of a tall tower is megabytes of lines too thin to see. */
const DRAWN_AT = 3;
const DRAWN_TALL = 600;
interface Comparison {
  svg: string;
  /** Pixels for a metre in `svg`, with the ground at y 0 and the point it stands on at x 0. */
  unit: number;
  /** How far it reaches from that point, in metres. */
  left: number;
  right: number;
}
let jet: Comparison | undefined;
const fromTowers = new WeakMap<LandmarkDrawings, Map<string, Comparison>>();

/** A comparison's drawing, made once: a fitted lineup is laid out many times over, and a landmark is a large one. */
function comparison(id: string, height: number, towers: LandmarkDrawings | undefined): Comparison | undefined {
  if (!towers) return undefined;
  const made = fromTowers.get(towers) ?? new Map<string, Comparison>();
  fromTowers.set(towers, made);
  let one = made.get(id);
  if (!one) {
    const at = Math.min(DRAWN_AT, DRAWN_TALL / height);
    const { svg, left, right } = towers.svgGroupOf(id, { x: 0, y: 0, unit: at, detail: "light" });
    one = { svg, unit: at, left: left / at, right: right / at };
    made.set(id, one);
  }
  return one;
}

/**
 * The whole picture as SVG text. Unknown items are left out.
 *
 * @param options The items and how they are drawn.
 * @returns The picture as SVG text, the items it holds, the real craft lying beside the fleet (`real`, with their lengths), its width and height and the scale it was drawn at (pixels a metre: less than `unit` when `fit` shrank it).
 * @example
 * ```ts
 * import { lineupSvg } from "@johnmorrisdotca/uchusen-rockets/build";
 *
 * const picture = lineupSvg({ items: ["falcon-9:block-5", "falcon-heavy:falcon-heavy", "person"], unit: 4, ruler: true });
 * console.log(picture.items.length, picture.svg.startsWith("<svg"));
 * ```
 */
export function lineupSvg(options: LineupOptions): { svg: string; items: LineupItem[]; real: LineupItem[]; width: number; height: number; unit: number } {
  const filter = options.filter ?? "all";
  const stand = options.pose === "stand";
  const keys = options.items.map((raw) => raw.trim()).filter((key) => (isFleet(key) ? filter !== "rockets" : filter !== "fleet" || false));
  const fleetKeys = stand ? [] : keys.filter(isFleet);
  const rocketKeys = stand ? keys : keys.filter((key) => !isFleet(key));
  // the fleet filter shows ships only: no person, no building. Standing puts those ships upright in the row.
  const standing = filter === "fleet" && !stand ? [] : rocketKeys;
  if (options.fill) return filled({ ...options, items: standing }, fleetKeys, options.fill);
  let unit = options.unit;
  let drawn = draw({ ...options, items: standing }, fleetKeys, unit);
  const room = options.fit;
  if (room) {
    // A row with the comparisons can be wider than its frame even with every cell at its narrowest. Shrinking the landmarks' wide cells further would only make everything unreadable: the tallest keeps half the frame.
    const scrolls = !stand && !fleetKeys.length && drawn.items.some((item) => Object.hasOwn(COMPARES, item.key)) && room.width !== undefined && room.width < drawn.items.length * 96 * 0.75;
    const least = scrolls ? (room.height ?? 0) / 2 / Math.max(...drawn.items.map((item) => item.height)) : 0;
    for (let i = 0; i < 40; i++) {
      const tooWide = room.width !== undefined && drawn.width > room.width;
      const tooTall = room.height !== undefined && drawn.height > room.height;
      if (!tooTall && (!tooWide || unit * 0.88 < least)) break;
      const next = draw({ ...options, items: standing }, fleetKeys, unit * 0.88, Math.max(0.75, (unit * 0.88) / options.unit));
      // a frame narrower than the cells themselves: shrinking the craft further would only make them unreadable, and the page's frame scrolls
      if (!tooTall && next.width >= drawn.width - 0.5) break;
      unit *= 0.88;
      drawn = next;
    }
    // a desk's frame does not scroll by itself: a row still wider than it is drawn smaller as a whole, so that nothing is cut off
    if (room.width !== undefined && room.width >= 600 && drawn.width > room.width && drawn.width * 0.75 <= room.width) {
      const k = room.width / drawn.width;
      const width = room.width;
      const height = drawn.height * k;
      return { ...drawn, svg: drawn.svg.replace(`width="${n(drawn.width)}" height="${n(drawn.height)}"`, `width="${n(width)}" height="${n(height)}"`), width, height, unit: unit * k };
    }
  }
  return { ...drawn, unit };
}

/** A lineup as high as its frame: the scale is whatever makes it so. */
function filled(options: LineupOptions, fleetKeys: readonly string[], { width, height, head = 0 }: NonNullable<LineupOptions["fill"]>): ReturnType<typeof lineupSvg> {
  const room = Math.max(120, height - head);
  const at = (unit: number) => ({ unit, drawn: draw(options, fleetKeys, unit, 1, width) });
  // the height grows with the scale in all but a straight line: two drawings give the line, and a few steps along it settle the labels
  let before = at(0.5);
  let now = at(1);
  for (let i = 0; i < 6 && Math.abs(room - now.drawn.height) >= 2 && now.drawn.height !== before.drawn.height; i++) {
    const unit = Math.min(100, Math.max(0.02, now.unit + ((room - now.drawn.height) * (now.unit - before.unit)) / (now.drawn.height - before.drawn.height)));
    before = now;
    now = at(unit);
  }
  while (now.drawn.height > room + 0.5 && now.unit > 0.02) now = at(now.unit * 0.97);
  const { drawn, unit } = now;
  const tall = Math.max(height, drawn.height);
  const svg = drawn.svg.replace(`viewBox="0 0 ${n(drawn.width)} ${n(drawn.height)}" width="${n(drawn.width)}" height="${n(drawn.height)}"`, `viewBox="0 ${n(drawn.height - tall)} ${n(drawn.width)} ${n(tall)}" width="${n(drawn.width)}" height="${n(tall)}"`);
  return { ...drawn, svg, height: tall, unit };
}

/** The pieces' extent, front to back and side to side and up and down, in metres, of a ship lying lengthwise (its long axis y drawn across the page, z up). */
function lying(built: Built): { length: number; beam: number; height: number; from: number; low: number } {
  const b = built.boundsOf("together");
  return { length: b.max[1] - b.min[1], beam: b.max[0] - b.min[0], height: b.max[2] - b.min[2], from: b.min[1], low: b.min[2] };
}

/**
 * The camera of a real craft lying in the fleet band, square on to its windward side: a rocket (`y`) points its nose right with its windward side towards us, and the station (`x`) runs along its long axis with y up. Orthographic at the lineup's scale, so
 * a metre is the same on it as on every ship.
 */
export function lyingCamera(axis: "x" | "y", b: Bounds, x0: number, baseY: number, unit: number): Camera {
  const along = axis === "y" ? 1 : 0;
  return {
    project: (p) => [x0 + (p[along] - b.min[along]) * unit, axis === "y" ? baseY + (p[0] - b.max[0]) * unit : baseY - (p[1] - b.min[1]) * unit],
    depth: (p) => -p[2],
    toward: () => [0, 0, 1],
    above: false,
  };
}

function draw(options: LineupOptions, fleetKeys: readonly string[], unit: number, squeeze = 1, least = 0): { svg: string; items: LineupItem[]; real: LineupItem[]; width: number; height: number } {
  const { items, look = DEFAULT_LOOK, view = "front", ruler = true, labels = true } = options;
  const ja = options.lang?.startsWith("ja") ?? false;
  const turn = Number.isFinite(options.turn) ? (options.turn as number) : 0;
  const turned = (named: Angle): Angle => (turn === 0 ? named : { az: named.az + turn, el: named.el });
  const angle = turned(VIEWS[cleanView(view)]);
  const known: { key: string; built?: Built; compare?: string; drawing?: Comparison; height: number; width: number; label: string; short: string }[] = [];
  for (const raw of items) {
    const key = raw.trim();
    if (Object.hasOwn(COMPARES, key)) {
      const c = COMPARES[key as CompareId];
      if (key === "jet") jet ??= { ...jetDrawing(), unit: 1 };
      const drawing = key === "jet" ? jet : comparison(TOWERS[key as keyof typeof TOWERS], c.height, options.landmarks);
      const label = ja ? c.ja : c.name;
      known.push({ key, compare: key, drawing, height: c.height, width: drawing ? drawing.left + drawing.right : c.width, label, short: label.replace(/, |、\u200b?/, "\n") });
      continue;
    }
    if (key.startsWith("landmark:")) {
      const one = options.landmarks?.LANDMARKS?.find((landmark) => `landmark:${landmark.id}` === key);
      const drawing = one && comparison(one.id, one.height, options.landmarks);
      if (!one || !drawing) continue;
      const name = ja ? one.name.ja : one.name.en;
      const metres = `${one.height.toLocaleString("en-US")} m`;
      known.push({ key, compare: key, drawing, height: one.height, width: drawing.left + drawing.right, label: `${name}${ja ? "、\u200b" : ", "}${metres}`, short: `${name}\n${metres}` });
      continue;
    }
    const [rocket, variant] = key.split(":");
    const named = variantOf(rocket, variant);
    if (!named) continue;
    const report = check({ rocket, variant: named.id });
    if (!report.ok) continue;
    const built = build({ rocket, variant: named.id });
    const show = options.show && built.shows.includes(options.show) ? options.show : built.shows[0];
    const b = built.boundsOf(show);
    const label = (ja ? japaneseName : englishName)(`${rocket}:${named.id}`, named.name);
    known.push({ key, built, height: b.max[1], width: Math.max(Math.abs(b.min[0]), Math.abs(b.max[0]), Math.abs(b.min[2]), Math.abs(b.max[2])) * 2, label, short: shortName(`${rocket}:${named.id}`, label, ja) });
  }
  // a narrow frame shrinks the room between the craft along with the craft
  // a filled frame packs the row: a cell is as wide as its craft, or as the first line of a craft's name, or as the longest word of anything else
  const tight = options.fill !== undefined && options.pose !== "stand";
  const gap = (tight ? 12 : 28) * squeeze;
  const top = 26;
  const minCell = (options.pose === "stand" ? 220 : tight ? 56 : 96) * squeeze;
  // a label is wrapped to its own cell, so neighbours never run into each other. A standing ship's name is long, and 11px type is wider than the 5.5 estimate.
  const per = options.pose === "stand" ? 8 : tight ? 6 : 5.5;
  const rulerRoom = ruler ? 46 : 8;
  // a filled frame keeps a little clear after the last thing
  const after = tight ? 14 : 8;
  let cells = known.map((item) => Math.max(minCell, item.width * unit + gap, tight ? Math.min(Math.max(...(item.compare ? item.short.split(/[ \n\u200b]/) : [plain(item.short.split("\n")[0])]).map(widthOf)), 18) * per + 8 : 0));
  // a narrow frame that the row does not fit, though its drawings do: the labels take turns on two levels, so that each may be nearly two cells wide
  const across = (options.fill?.width ?? 0) - rulerRoom - after;
  // on a phone the thinnest things give up room first, so that the wide ones still fit
  const squeezed = ((options.fill?.width ?? 0) < 600 ? [38, 32, 28, 24] : [38]).map((thin) => known.map((item) => Math.max(thin, item.width * unit + 4)));
  const narrow = squeezed.find((row) => row.reduce((sum, cell) => sum + cell, 0) <= across) ?? squeezed[0];
  const spare = across - narrow.reduce((sum, cell) => sum + cell, 0);
  const turns = tight && labels && !fleetKeys.length && known.length > 1 && spare >= 0 && cells.reduce((sum, cell) => sum + cell, 0) > across;
  if (turns) cells = narrow.map((cell) => cell + spare / known.length);
  // and a row short of its frame is spread across it
  else if (tight && !fleetKeys.length) {
    const short = across - cells.reduce((sum, cell) => sum + cell, 0);
    if (short > 0) cells = cells.map((cell) => cell + short / known.length);
  }
  const room = (i: number) => (turns ? cells[i] + Math.min(cells[i - 1] ?? cells[i], cells[i + 1] ?? cells[i]) - 4 : cells[i] - (tight ? 8 : 12));
  const lines = known.map((item, i) => item.short.split("\n").flatMap((part) => wrapWords(part, Math.floor(room(i) / per))));
  const deepest = (level: number) => Math.max(0, ...lines.filter((_, i) => !turns || i % 2 === level).map((one) => one.length));
  const lower = turns ? 13 * deepest(0) + 3 : 0;
  const labelRoom = labels ? Math.max(44, 18 + (turns ? lower + 13 * deepest(1) : 13 * deepest(0))) : 0;
  const tallest = known.length ? Math.max(10, ...known.map((item) => item.height)) : 0;
  const bandHeight = known.length ? top + tallest * unit + labelRoom + 10 : 0;
  const base = top + tallest * unit;
  let x = rulerRoom;
  const body: string[] = [];
  let towerX: number | null = null;
  for (const [index, item] of known.entries()) {
    const cell = cells[index];
    const cx = x + cell / 2;
    if (item.height === tallest && tallest >= 600) towerX = cx;
    if (item.drawing) body.push(`<g data-compare="${item.compare}" transform="translate(${n(cx + ((item.drawing.left - item.drawing.right) * unit) / 2)} ${n(base)}) scale(${Number((unit / item.drawing.unit).toFixed(5))})">${item.drawing.svg}</g>`);
    // without the drawings, only a mark as high as the thing: no shape that might be taken for it
    else if (item.compare) body.push(`<path data-compare="${item.compare}" d="M${n(cx)} ${n(base)}v${n(-item.height * unit)}m-5 0h10" fill="none" stroke="currentColor" stroke-width="1" opacity=".7"/>`);
    else if (item.built) {
      const show = options.show && item.built.shows.includes(options.show) ? options.show : item.built.shows[0];
      const faced = cleanView(view) === "front" ? variantOf(item.key.split(":")[0], item.key.split(":")[1])?.lineupView : undefined;
      const facing = faced ? turned(VIEWS[faced]) : angle;
      const cam = orthographic(facing, unit, cx, base);
      const places = item.built.placesOf(show).filter((place) => place.shown);
      const { forward } = axesOf(directionOf(facing));
      const edge = edgeOf(item.built, look);
      let drawn = "";
      for (const place of places.sort((a, b) => b.at[0] * forward[0] + b.at[2] * forward[2] - a.at[0] * forward[0] - a.at[2] * forward[2])) {
        const part = item.built.parts.find((p) => p.slot === place.slot);
        if (part) drawn += drawPart(drawnPieces(part, show === "together"), place.at, cam, look, 0.7, edge);
      }
      body.push(edge ? "" : rimOf(drawn, look), drawn);
    }
    if (labels) {
      const down = turns && index % 2 ? lower : 0;
      // a label on the lower level is tied to its thing, and one at an end stays inside the picture
      if (down) body.push(`<path d="M${n(cx)} ${n(base + 3)}v${n(down)}" stroke="currentColor" stroke-width="1" opacity=".35"/>`);
      const half = (Math.max(...lines[index].map(widthOf)) * per) / 2;
      const at = turns ? Math.max(half + 2, Math.min(cx, rulerRoom + across + after - half - 2)) : cx;
      body.push(`<text x="${n(at)}" y="${n(base + 16 + down)}" text-anchor="middle" font-size="11" fill="currentColor">${lines[index].map((word, i) => `<tspan x="${n(at)}" dy="${i ? 13 : 0}">${xmlText(word)}</tspan>`).join("")}</text>`);
    }
    x += cell;
  }
  let width = known.length ? x + after : rulerRoom + 8;
  // the fleet: each ship lies lengthwise (its long axis across the page) in its own band below the rockets, at the same scale
  const ships: { key: string; label: string; built: Built; size: ReturnType<typeof lying> }[] = [];
  for (const key of fleetKeys) {
    const [rocket, variant] = key.split(":");
    const named = variantOf(rocket, variant);
    if (!named || !check({ rocket, variant: named.id }).ok) continue;
    const built = build({ rocket, variant: named.id });
    ships.push({ key, label: (ja ? japaneseName : englishName)(`${rocket}:${named.id}`, named.name), built, size: lying(built) });
  }
  // in a filled frame the fleet stands beside the row and not under it, so that the two heights do not add up
  const beside = options.fill !== undefined && known.length > 0 && ships.length > 0;
  const rowEnd = width;
  let fleetY = beside ? 0 : bandHeight + (known.length && ships.length ? 12 : 0);
  const fleetBody: string[] = [];
  let longest = 0;
  const fleetBase: number[] = [];
  let realEnd = 0;
  const compact = options.fill && labels && options.fill.height - (options.fill.head ?? 0) - 28 < 42 * ships.length;
  for (const ship of ships) {
    const { length, height: tall, from, low } = ship.size;
    const baseY = fleetY + (compact ? 2 : 8) + tall * unit;
    const x0 = rulerRoom;
    const cam: Camera = { project: (p) => [x0 + (p[1] - from) * unit, baseY - (p[2] - low) * unit], depth: (p) => -p[0], toward: () => [1, 0, 0], above: false };
    const show = options.show && ship.built.shows.includes(options.show) ? options.show : ship.built.shows[0];
    const places = ship.built.placesOf(show).filter((place) => place.shown).sort((a, b) => a.at[0] - b.at[0]);
    const edge = edgeOf(ship.built, look);
    let drawn = "";
    for (const place of places) {
      const part = ship.built.parts.find((p) => p.slot === place.slot);
      if (part) drawn += drawPart(drawnPieces(part, show === "together"), place.at, cam, look, 0.7, edge);
    }
    fleetBody.push(edge ? "" : rimOf(drawn, look), drawn);
    fleetBody.push(`<path d="M${n(x0)} ${n(baseY)}H${n(x0 + length * unit)}" stroke="currentColor" stroke-width=".6" opacity=".4"/>`);
    if (labels) fleetBody.push(`<text x="${n(x0)}" y="${n(baseY + (compact ? 11 : 15))}" font-size="11" fill="currentColor">${xmlText(plain(ship.label))}</text>`);
    if (labels && options.fill) realEnd = Math.max(realEnd, x0 + widthOf(plain(ship.label)) * 6.2);
    fleetBase.push(baseY);
    longest = Math.max(longest, length);
    fleetY = baseY + (compact ? 15 : labels ? 26 : 12);
  }
  // the real craft for scale lie in the same band, one row each, at the same scale: a rocket nose right, the station along its long axis
  const real: LineupItem[] = [];
  if (ships.length && options.real)
    for (const craft of REAL_CRAFT) {
      const [rocket, variant] = craft.key.split(":");
      const named = variantOf(rocket, variant);
      // a craft already standing in the row is not drawn a second time
      if (!named || !check({ rocket, variant: named.id }).ok || known.some((item) => item.built && item.key.split(":")[0] === rocket)) continue;
      const built = build({ rocket, variant: named.id });
      const b = built.boundsOf("together");
      // a rocket's long axis is y and the picture's up is -x (its windward side faces us); the station's is x, with y up
      const along = craft.axis === "y" ? 1 : 0;
      const length = b.max[along] - b.min[along];
      const tall = craft.axis === "y" ? b.max[0] - b.min[0] : b.max[1] - b.min[1];
      const baseY = fleetY + 6 + tall * unit;
      const x0 = rulerRoom;
      const cam = lyingCamera(craft.axis, b, x0, baseY, unit);
      const show = built.shows[0];
      const edge = edgeOf(built, look);
      let drawn = "";
      for (const place of built.placesOf(show).filter((one) => one.shown).sort((a, c) => a.at[2] - c.at[2])) {
        const part = built.parts.find((p) => p.slot === place.slot);
        if (part) drawn += drawPart(drawnPieces(part, show === "together"), place.at, cam, look, 0.7, edge);
      }
      fleetBody.push(edge ? "" : rimOf(drawn, look), drawn);
      fleetBody.push(`<path d="M${n(x0)} ${n(baseY)}H${n(x0 + length * unit)}" stroke="currentColor" stroke-width=".6" opacity=".4"/>`);
      // the length is the sourced one: a rocket's height, the station's overall length
      const sourced = craft.axis === "y" ? named.facts.height.value : named.facts.diameter.value;
      const metres = typeof sourced === "number" ? sourced : Math.round(length * 10) / 10;
      const name = ja ? REAL_JA[craft.key] : craft.name;
      const text = `${name}${ja ? "、" : ", "}${metres.toLocaleString("en-US")} m`;
      if (labels) fleetBody.push(`<text x="${n(x0 + length * unit + 8)}" y="${n(baseY - 2)}" font-size="11" fill="currentColor">${xmlText(text)}</text>`);
      real.push({ key: craft.key, label: name, height: metres });
      realEnd = Math.max(realEnd, x0 + length * unit + (labels ? 8 + widthOf(text) * 6.2 : 0));
      fleetY = baseY + 10;
    }
  if (ships.length) {
    // the ruler's last number and its unit sit past the end of the longest ship
    width = Math.max(width, rulerRoom + longest * unit + (ruler ? 34 : 8), realEnd + 8);
    if (ruler) {
      // the metres, along the ground of the fleet band, the same scale as the rockets' ruler
      const steps = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000];
      const step = steps.find((v) => v * unit >= 56) ?? 2000;
      const yy = fleetY + 4;
      fleetBody.push(`<path d="M${n(rulerRoom)} ${n(yy)}H${n(rulerRoom + longest * unit)}" stroke="currentColor" stroke-width="1" opacity=".7"/>`);
      for (let m = 0; m <= longest + 0.001; m += step) fleetBody.push(`<path d="M${n(rulerRoom + m * unit)} ${n(yy)}v5" stroke="currentColor" stroke-width="1" opacity=".7"/><text x="${n(rulerRoom + m * unit)}" y="${n(yy + 16)}" text-anchor="middle" font-size="10" fill="currentColor" opacity=".85">${m.toLocaleString("en-US")}</text>`);
      fleetBody.push(`<text x="${n(rulerRoom + longest * unit + 22)}" y="${n(yy + 16)}" font-size="10" fill="currentColor" opacity=".85">m</text>`);
      fleetY = yy + 24;
    }
  }
  let height = known.length || ships.length ? Math.max(bandHeight, 0) + (ships.length ? fleetY - bandHeight : 0) : 36;
  const shift = rowEnd + 16 - rulerRoom;
  if (beside) {
    width = rowEnd + 16 - rulerRoom + Math.max(rulerRoom + longest * unit + (ruler ? 34 : 8), realEnd + 8);
    height = Math.max(bandHeight, fleetY);
  }
  width = Math.max(width, least);
  let rule = "";
  if (ruler && known.length) {
    // a number every 24 pixels at the least, so the numbers never lie on each other
    const step = [10, 20, 50, 100, 200, 500, 1000, 2000].find((v) => v * unit >= 24) ?? 2000;
    rule += `<path d="M${rulerRoom - 8} ${n(base)}V${n(base - tallest * unit)}" stroke="currentColor" stroke-width="1" opacity=".7"/>`;
    for (let m = 0; m <= tallest + 0.001; m += step) rule += `<path d="M${rulerRoom - 8} ${n(base - m * unit)}h-5" stroke="currentColor" stroke-width="1" opacity=".7"/><text x="${rulerRoom - 16}" y="${n(base - m * unit + 3.5)}" text-anchor="end" font-size="10" fill="currentColor" opacity=".85">${m}</text>`;
    rule += `<text x="${rulerRoom - 16}" y="${n(base - tallest * unit - 10)}" text-anchor="end" font-size="10" fill="currentColor" opacity=".85">m</text><path d="M${rulerRoom - 8} ${n(base)}H${n(beside ? rowEnd : width)}" stroke="currentColor" stroke-width=".6" opacity=".4"/>`;
  }
  const ground = known.length ? base + (beside ? height - bandHeight : 0) : height;
  const clouds = options.clouds && (known.length || ships.length) ? cloudSvg(width, ground, unit, towerX) : "";
  const front = clouds && towerX !== null ? cloudSvg(width, ground, unit, towerX, { left: rulerRoom, right: rowEnd }) : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(width)} ${n(height)}" width="${n(width)}" height="${n(height)}" role="img" aria-label="${xmlText(plain(`${ja ? "同じ縮尺で並べた図：" : "To scale: "}${[...known.map((item) => item.label), ...ships.map((ship) => ship.label)].join(ja ? "、" : ", ")}`))}">${defsOf(look)}${clouds}${beside ? `<g transform="translate(0 ${n(height - bandHeight)})">${rule}${body.join("")}</g><g transform="translate(${n(shift)} ${n(height - fleetY)})">${fleetBody.join("")}</g>` : `${rule}${body.join("")}${fleetBody.join("")}`}${front}</svg>`;
  return { svg, width, height, real, items: [...known.map(({ key, label, height: h }) => ({ key, label: plain(label), height: h })), ...ships.map((ship) => ({ key: ship.key, label: plain(ship.label), height: ship.size.length }))] };
}
