// One kids' sheet as one SVG measured in millimetres: a rocket to colour, a rocket to cut out and stand up, or rockets beside a person and a building at one scale. Drawn from the package's own pieces at their sourced
// sizes, in black on white, with no mark of any kind. Pure: a string, no DOM, no dependency.
import { type Built, build, COMPARES, drawnPieces } from "../build/index.ts";
import { lyingCamera } from "../build/lineup.ts";
import { check } from "../fit.ts";
import { axesOf, cleanView, directionOf, VIEWS } from "../framing.ts";
import { type Camera, drawPart, orthographic } from "../draw/svg.ts";
import { LOOKS } from "../looks.ts";
import { variantOf } from "../rockets.ts";
import { buildingsHigh, cleanKidsKind, cleanKidsRocket, kidsFacts, kidsHeight, kidsNumber, kidsRocketSay, kidsTitle, LINEUP_ROCKETS, peopleHigh, SAY, type KidsKind, type KidsRocket, type Lang } from "./data.ts";

export type Orientation = "portrait" | "landscape";
export type PageName = "a4" | "letter" | "a3" | "tabloid";

const PT = 25.4 / 72;
/** The kid type of kazoku-ui's print part: body 18 pt, names 28 pt, lines 1.2 mm. */
export const BODY_MM = 18 * PT;
export const NAME_MM = 28 * PT;
/** The thickness of a picture's outline in millimetres, the kid type's line. */
export const OUTLINE_MM = 1.2;
const PAPER: Readonly<Record<PageName, readonly [number, number]>> = { a4: [210, 297], letter: [215.9, 279.4], a3: [297, 420], tabloid: [279.4, 431.8] };
const MARGIN_MM = 12.7;
/** What the sheet's header, footer and gaps take from the page's height, in millimetres, as measured; a browser measures the real room (`kidsSheet` in the demo). */
const FRAME_MM = 89;
const WIDE_FRAME_MM = 77;

/**
 * Which way the paper is turned: the colouring sheet lies on its side, for the rocket lies across it; the cut-out and the line-up stand.
 *
 * @param kind A kind of sheet.
 * @returns `landscape` or `portrait`.
 * @example
 * ```ts
 * import { kidsOrientation } from "@johnmorrisdotca/uchusen-rockets/sheets";
 *
 * console.log(kidsOrientation("colouring"), kidsOrientation("cutout"));
 * ```
 */
export const kidsOrientation = (kind: KidsKind): Orientation => (cleanKidsKind(kind) === "colouring" ? "landscape" : "portrait");

/**
 * The room a sheet's picture has on a page, in millimetres: the page inside its margins, less the header and the footer.
 *
 * @param page `a4`, `letter`, `a3` or `tabloid`.
 * @param orientation `portrait` or `landscape`.
 * @returns The width and height.
 * @example
 * ```ts
 * import { kidsRoom } from "@johnmorrisdotca/uchusen-rockets/sheets";
 *
 * console.log(kidsRoom("a4", "portrait"));
 * ```
 */
export function kidsRoom(page: PageName, orientation: Orientation = "portrait"): { widthMm: number; heightMm: number } {
  const [w, h] = PAPER[Object.hasOwn(PAPER, page) ? page : "a4"];
  const [width, height] = orientation === "landscape" ? [h, w] : [w, h];
  const inner = { widthMm: width - MARGIN_MM * 2, heightMm: height - MARGIN_MM * 2 };
  return { widthMm: inner.widthMm, heightMm: inner.heightMm - (inner.widthMm >= 240 ? WIDE_FRAME_MM : FRAME_MM) };
}

const esc = (text: string): string => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const n = (v: number): string => (Math.round(v * 100) / 100).toString();

/** The width of a text in millimetres, estimated on the wide side so a font wider than the rounded ones (a fallback on a server) still fits: a full-width character is as wide as the type is tall, a Latin capital or a digit 0.82 of it, a small letter 0.7, a space or a stop 0.38. */
export function textWidth(text: string, sizeMm: number): number {
  let total = 0;
  for (const ch of text) total += /[\u3000-\u30ff\u4e00-\u9fff\uff00-\uffef]/.test(ch) ? sizeMm : /[\u00a0 .,:;!'|]/.test(ch) ? 0.38 * sizeMm : /[A-Z0-9]/.test(ch) ? 0.82 * sizeMm : 0.7 * sizeMm;
  return total;
}

/** Break a sentence into lines no wider than `maxMm`: at spaces for English, after a full stop (or anywhere) for Japanese. */
export function wrap(text: string, maxMm: number, sizeMm: number): string[] {
  const japanese = /[\u3040-\u30ff\u4e00-\u9fff]/.test(text);
  const pieces = japanese ? (text.match(/[^。]+。?/g) ?? [text]) : text.split(" ");
  const joiner = japanese ? "" : " ";
  const lines: string[] = [];
  let line = "";
  for (const piece of pieces) {
    const next = line === "" ? piece : line + joiner + piece;
    if (line !== "" && textWidth(next, sizeMm) > maxMm) {
      lines.push(line);
      line = piece;
    } else line = next;
  }
  if (line !== "") lines.push(line);
  return japanese ? lines.flatMap((one) => cut(one, maxMm, sizeMm)) : lines;
}

function cut(line: string, maxMm: number, sizeMm: number): string[] {
  const out: string[] = [];
  let current = "";
  for (const ch of line) {
    if (current !== "" && textWidth(current + ch, sizeMm) > maxMm) {
      out.push(current);
      current = ch;
    } else current += ch;
  }
  return current === "" ? out : [...out, current];
}

interface Block {
  markup: string;
  height: number;
}

const text = (x: number, y: number, size: number, body: string, extra = ""): string => `<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" font-weight="700" fill="#000"${extra}>${esc(body)}</text>`;

/** Lines of words, each with a number in a dot at its left. */
function numbered(list: readonly string[], width: number, y: number, mark: string): Block {
  const dot = 4.6;
  const left = 2 * dot + 4;
  const lineHeight = BODY_MM * 1.3;
  const out: string[] = [];
  let at = y;
  list.forEach((fact, i) => {
    const lines = wrap(fact, width - left, BODY_MM);
    const rowHeight = Math.max(2 * dot, lines.length * lineHeight);
    const mid = at + rowHeight / 2;
    out.push(`<circle cx="${n(dot)}" cy="${n(mid)}" r="${dot}" fill="#000"/>`, `<text x="${n(dot)}" y="${n(mid + BODY_MM * 0.36)}" font-size="${n(BODY_MM)}" font-weight="700" fill="#fff" text-anchor="middle">${i + 1}</text>`);
    out.push(`<g data-${mark}="">`);
    lines.forEach((line, k) => {
      out.push(text(left, mid - (lines.length * lineHeight) / 2 + lineHeight * (k + 0.72), BODY_MM, line));
    });
    out.push("</g>");
    at += rowHeight + 3.5;
  });
  return { markup: `<g data-${mark}s="">${out.join("")}</g>`, height: at - y - 3.5 };
}

/** What a rocket's picture is made of: its build, what it shows and where, and its sourced height. */
interface Drawn {
  built: Built;
  show: string;
  height: number;
  /** The widest it reaches from its axis, doubled, in metres. */
  width: number;
  /** The front view a rocket stands in: its own where it names one, else the front. */
  facing: (typeof VIEWS)[keyof typeof VIEWS];
}

function drawn(key: KidsRocket): Drawn {
  const [rocket, variant] = key.split(":");
  const named = variantOf(rocket, variant);
  if (!named || !check({ rocket, variant: named.id }).ok) throw new Error(`${key} does not build`);
  const built = build({ rocket, variant: named.id });
  const show = built.shows[0];
  const b = built.boundsOf(show);
  return { built, show, height: kidsHeight(key), width: Math.max(Math.abs(b.min[0]), Math.abs(b.max[0]), Math.abs(b.min[2]), Math.abs(b.max[2])) * 2, facing: VIEWS[cleanView(named.lineupView ?? "front")] };
}

/** The picture's flat white fills: every fill the looks name is white, and the tiles' hexagons are left empty. */
const DEFS = `<defs>${Object.keys(LOOKS.thick.fills)
  .map((id) => `<linearGradient id="${id}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff"/></linearGradient>`)
  .join("")}</defs>`;

/** A rocket's drawing for a child: without the weld lines between its sections and any strip finer than two fifths of its outline and the tiles' hexagons, with an outline round a hull that the dark look leaves to its fill, and each point of a path once. */
const plain = (markup: string, outline: number): string =>
  markup
    .replace(/(L-?[\d.]+ -?[\d.]+)\1+/g, "$1")
    .replace(/<path d="[^"]*" fill="url\(#hex\)"\/>/g, "")
    .replace(/<path d="[^"]*" fill="[^"]*" stroke="#000" stroke-width="([\d.]+)"[^>]*\/>/g, (all, width: string) => (Number(width) < outline * 0.4 ? "" : all))
    .replace(/<path d="([^"]*)" fill="url\(#(hull|white|tile|metal|foam)\)"\/>/g, (_, d: string, fill: string) => `<path d="${d}" fill="url(#${fill})" stroke="#000" stroke-width="${n(outline)}" stroke-linejoin="round"/>`);

/** A rocket standing with its base at (`cx`, `base`), `unit` millimetres to the metre, its outline `outline` millimetres thick. */
function standing(shape: Drawn, cx: number, base: number, unit: number, outline = OUTLINE_MM): string {
  const cam = orthographic(shape.facing, unit, cx, base);
  const { forward } = axesOf(directionOf(shape.facing));
  const weight = outline / LOOKS.thick.outline;
  const places = shape.built.placesOf(shape.show).filter((place) => place.shown);
  const depth = (at: readonly number[]): number => at[0] * forward[0] + at[2] * forward[2];
  const out: string[] = [];
  for (const place of places.sort((a, b) => depth(b.at) - depth(a.at))) {
    const part = shape.built.parts.find((one) => one.slot === place.slot);
    if (part) out.push(drawPart(drawnPieces(part, shape.show === "together"), place.at, cam, "thick", weight, "#000"));
  }
  return plain(out.join(""), outline);
}

/** A rocket lying with its nose to the right, its lower edge on `base`, its tail at `x0`, `unit` millimetres to the metre. A rocket whose own view is the back (the Space Shuttle, whose orbiter is on that side) is seen from that side. */
function lying(shape: Drawn, x0: number, base: number, unit: number): string {
  const b = shape.built.boundsOf(shape.show);
  const back = shape.facing.az === 180;
  const cam: Camera = back ? { project: (p) => [x0 + (p[1] - b.min[1]) * unit, base - (p[0] - b.min[0]) * unit], depth: (p) => p[2], toward: () => [0, 0, -1], above: false } : lyingCamera("y", b, x0, base, unit);
  const weight = OUTLINE_MM / LOOKS.thick.outline;
  const out: string[] = [];
  const far = (a: { at: readonly number[] }, c: { at: readonly number[] }): number => (back ? c.at[2]! - a.at[2]! : a.at[2]! - c.at[2]!);
  for (const place of shape.built.placesOf(shape.show).filter((one) => one.shown).sort(far)) {
    const part = shape.built.parts.find((one) => one.slot === place.slot);
    if (part) out.push(drawPart(drawnPieces(part, shape.show === "together"), place.at, cam, "thick", weight, "#000"));
  }
  return plain(out.join(""), OUTLINE_MM);
}

/** The extent of a rocket lying down, in metres: its length (along y) and its thickness (along x), as the lying camera sees them. */
function lyingSize(shape: Drawn): { length: number; thick: number } {
  const b = shape.built.boundsOf(shape.show);
  return { length: b.max[1] - b.min[1], thick: b.max[0] - b.min[0] };
}

/** The colouring sheet: the rocket across the page, nose to the right, as large as the room allows, and three facts under it. */
function colouringSheet(key: KidsRocket, lang: Lang, width: number, height: number): string {
  const facts = numbered(kidsFacts(key, lang), width, 0, "fact");
  const gap = 7;
  const room = height - facts.height - gap;
  const shape = drawn(key);
  const size = lyingSize(shape);
  const pad = OUTLINE_MM;
  const unit = Math.min((width - 2 * pad) / size.length, (room - 2 * pad) / size.thick);
  const base = (room + size.thick * unit) / 2;
  const x0 = (width - size.length * unit) / 2;
  return `<g data-rocket="${key}" data-unit="${n(unit)}" data-height-mm="${n(size.length * unit)}">${lying(shape, x0, base, unit)}</g><g transform="translate(0 ${n(room + gap)})">${facts.markup}</g>`;
}

const FOOT_MM = 14;
const NECK_MM = 4;
const FOOT_WIDE_MM = 36;
const SIDE_MM = 6;

/** The cut-out sheet: the rocket standing on the left, its feet under it (solid is cut, dashed is folded), and three steps beside it. */
function cutoutSheet(key: KidsRocket, lang: Lang, width: number, height: number): string {
  const words = SAY[lang];
  const shape = drawn(key);
  const stand = NECK_MM + FOOT_MM;
  const unit = Math.min((height - 2 * OUTLINE_MM - stand) / shape.height, (0.45 * width - 2 * SIDE_MM) / shape.width);
  const wide = Math.max(FOOT_WIDE_MM, shape.width * unit);
  const column = wide + 2 * SIDE_MM;
  const cx = column / 2;
  const base = OUTLINE_MM + shape.height * unit;
  const fold = base + NECK_MM;
  const bottom = fold + FOOT_MM;
  const left = cx - wide / 2;
  const right = cx + wide / 2;
  const centimetres = Math.round(shape.height * unit) / 10;
  const steps = words.steps.map((step) => step.replace("{h}", kidsNumber(shape.height, lang)).replace("{c}", kidsNumber(centimetres, lang)));
  const block = numbered(steps, width - column - 8, 0, "step");
  const line = (d: string, extra: string, name: string): string => `<path d="${d}" fill="none" stroke="#000" ${extra} stroke-linecap="round" stroke-linejoin="round" data-${name}=""/>`;
  const feet = `${line(`M${n(left)} ${n(base)}V${n(bottom)}H${n(right)}V${n(base)}`, `stroke-width="${OUTLINE_MM}"`, "cut-foot")}${line(`M${n(cx)} ${n(bottom)}V${n(fold)}`, `stroke-width="${OUTLINE_MM}"`, "cut-slit")}${line(`M${n(left)} ${n(fold)}H${n(right)}`, 'stroke-width="1" stroke-dasharray="3 2.5"', "fold")}`;
  const picture = `<g data-rocket="${key}" data-unit="${n(unit)}" data-height-mm="${n(shape.height * unit)}">${standing(shape, cx, base, unit)}</g>`;
  return `${picture}${feet}<g transform="translate(${n(column + 8)} ${n((height - block.height) / 2)})">${block.markup}</g>`;
}

interface Item {
  name: string;
  height: number;
  rocket?: KidsRocket;
  /** The person and the building are drawn here; a rocket by its pieces. */
  shape?: "person" | "building";
  /** How wide it stands, in metres. */
  wide: number;
}

/** The items of the line-up, by height from the shortest: the person, the building and the rockets. */
function lineupItems(lang: Lang): Item[] {
  const words = SAY[lang];
  const items: Item[] = [
    { name: words.person, height: COMPARES.person.height, shape: "person", wide: COMPARES.person.width },
    { name: words.building, height: COMPARES.building.height, shape: "building", wide: COMPARES.building.width },
    ...LINEUP_ROCKETS.map((key): Item => ({ name: kidsRocketSay(key, lang), height: kidsHeight(key), rocket: key, wide: drawn(key).width })),
  ];
  return items.sort((a, b) => a.height - b.height);
}

const person = (cx: number, base: number, h: number): string => {
  const head = Math.max(0.5, h * 0.11);
  const w = COMPARES.person.width * (h / COMPARES.person.height);
  return `<circle cx="${n(cx)}" cy="${n(base - h + head)}" r="${n(head)}" fill="#000"/><path d="M${n(cx - w * 0.38)} ${n(base)}L${n(cx - w * 0.3)} ${n(base - h * 0.76)}H${n(cx + w * 0.3)}L${n(cx + w * 0.38)} ${n(base)}Z" fill="#000"/>`;
};

const building = (cx: number, base: number, h: number, w: number): string => {
  let floors = "";
  for (let i = 1; i < 10; i += 1) floors += `M${n(cx - w / 2)} ${n(base - (h * i) / 10)}h${n(w)}`;
  return `<rect x="${n(cx - w / 2)}" y="${n(base - h)}" width="${n(w)}" height="${n(h)}" fill="#fff" stroke="#000" stroke-width="${OUTLINE_MM}" stroke-linejoin="round"/><path d="${floors}" fill="none" stroke="#000" stroke-width="0.5"/>`;
};

/** The outline of a rocket in the line-up: as thick as a child's line where the rocket is wide, a quarter of its width where it is thin. */
const outlineFor = (widthMm: number): number => Math.min(OUTLINE_MM, Math.max(0.3, widthMm / 4));

/** The line-up: the person, the building and the rockets standing on one ground at one scale, each with a number under it, and the numbers with the names and heights below. */
function lineupSheet(lang: Lang, width: number, height: number): string {
  const words = SAY[lang];
  const items = lineupItems(lang);
  const badge = 4.4;
  const rows = Math.ceil(items.length / 2);
  const pitch = BODY_MM * 1.5;
  const tallest = items[items.length - 1]!;
  const facts = numbered([words.tallest.replace("{name}", tallest.name).replace("{h}", kidsNumber(tallest.height, lang)), words.same.replace("{name}", tallest.name).replace("{b}", String(Math.round(buildingsHigh(tallest.height)))).replace("{p}", String(peopleHigh(tallest.height)))], width, 0, "fact");
  // the scale: as tall as the room allows, then smaller if the numbers under the items would touch
  let k = (height - facts.height - rows * pitch - 2 * badge - 22) / tallest.height;
  const spacing = 2 * badge + 2.4;
  const between = (i: number, scale: number): number => Math.max(spacing, ((items[i - 1]!.wide + items[i]!.wide) * scale) / 2 + 3);
  const spread = (scale: number): number => items.reduce((total, _, i) => total + (i === 0 ? 0 : between(i, scale)), 2 * badge);
  for (let pass = 0; pass < 12 && spread(k) > width; pass += 1) k *= (width / spread(k)) * 0.998;
  const base = tallest.height * k + OUTLINE_MM;
  const badgeY = base + 3 + badge;
  const slack = (width - spread(k)) / (items.length - 1);
  const out: string[] = [];
  let cx = badge;
  items.forEach((one, i) => {
    if (i > 0) cx += between(i, k) + slack;
    const mark = `data-unit="${n(k)}" data-height-mm="${n(one.height * k)}"`;
    if (one.shape === "person") out.push(`<g data-item="person" ${mark}>${person(cx, base, one.height * k)}</g>`);
    else if (one.shape === "building") out.push(`<g data-item="building" ${mark}>${building(cx, base, one.height * k, one.wide * k)}</g>`);
    else out.push(`<g data-rocket="${one.rocket}" ${mark}>${standing(drawn(one.rocket!), cx, base, k, outlineFor(one.wide * k))}</g>`);
    out.push(`<path d="M${n(cx)} ${n(base + 1.5)}L${n(cx)} ${n(badgeY - badge)}" fill="none" stroke="#000" stroke-width="0.8" stroke-linecap="round" data-leader=""/>`);
    out.push(`<circle cx="${n(cx)}" cy="${n(badgeY)}" r="${badge}" fill="#000" data-badge="${i + 1}"/>`, `<text x="${n(cx)}" y="${n(badgeY + BODY_MM * 0.36)}" font-size="${n(BODY_MM)}" font-weight="700" fill="#fff" text-anchor="middle">${i + 1}</text>`);
  });
  out.push(`<path d="M0 ${n(base)}H${n(width)}" fill="none" stroke="#000" stroke-width="0.8" stroke-linecap="round" data-ground=""/>`);
  const legendTop = badgeY + badge + 8;
  const cell = width / 2;
  items.forEach((one, i) => {
    const y = legendTop + (i % rows) * pitch + BODY_MM;
    const dotX = Math.floor(i / rows) * cell + badge;
    out.push(`<circle cx="${n(dotX)}" cy="${n(y - BODY_MM * 0.33)}" r="${badge}" fill="#000"/>`, `<text x="${n(dotX)}" y="${n(y - BODY_MM * 0.33 + BODY_MM * 0.36)}" font-size="${n(BODY_MM)}" font-weight="700" fill="#fff" text-anchor="middle">${i + 1}</text>`);
    out.push(text(Math.floor(i / rows) * cell + 2 * badge + 2, y, BODY_MM, `${one.name} ${lang === "ja" ? `${one.height}m` : lang === "fr" ? `${kidsNumber(one.height, lang)}\u00a0m` : `${one.height} m`}`, ' data-item-name=""'));
  });
  out.push(`<g transform="translate(0 ${n(height - facts.height)})">${facts.markup}</g>`);
  return out.join("");
}

/**
 * One sheet as an SVG string measured in millimetres: a rocket to colour with three facts, a rocket to cut out and stand up with its steps, or the line-up of rockets beside a person and a building at one scale, in English, Japanese or French.
 * `widthMm` and `heightMm` are the room it is drawn for (`kidsRoom`), and the viewBox is that room, so a millimetre is a millimetre on paper. Every height is the rocket's sourced height; the person (1.8 m) and the building (30 m) are the line-up's plain round sizes.
 *
 * @param kind `colouring`, `cutout` or `lineup`.
 * @param rocket A rocket from `KIDS_ROCKETS`; any other value is the first, and the line-up has no one rocket.
 * @param options The room, and the language.
 * @returns The `<svg>` markup.
 * @example
 * ```ts
 * import { kidsOrientation, kidsRoom, kidsSvg } from "@johnmorrisdotca/uchusen-rockets/sheets";
 *
 * const room = kidsRoom("a4", kidsOrientation("colouring"));
 * console.log(kidsSvg("colouring", "saturn-v:saturn-v", { ...room, lang: "en" }).includes("data-rocket"));
 * ```
 */
export function kidsSvg(kind: KidsKind, rocket: string, options: { widthMm: number; heightMm: number; lang?: Lang }): string {
  const sheet = cleanKidsKind(kind);
  const key = cleanKidsRocket(rocket);
  const lang: Lang = options.lang === "ja" || options.lang === "fr" ? options.lang : "en";
  const w = Number.isFinite(options.widthMm) && options.widthMm > 0 ? options.widthMm : 100;
  const h = Number.isFinite(options.heightMm) && options.heightMm > 0 ? options.heightMm : 100;
  const label = kidsTitle(sheet, key, lang);
  const inner = sheet === "lineup" ? lineupSheet(lang, w, h) : sheet === "cutout" ? cutoutSheet(key, lang, w, h) : colouringSheet(key, lang, w, h);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(w)} ${n(h)}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(label)}" data-kids-sheet="${sheet}" font-family="inherit"><title>${esc(label)}</title>${DEFS}${inner}</svg>`;
}

