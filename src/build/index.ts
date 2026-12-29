// The builder: one description into one mesh and one drawing. Works in Node and in a browser, with no dependency: the geometry here is this package's own.
import { arrangements, litPieces, placedCamera, screenMove, type Stage } from "../element/placement.ts";
import { propellantOf, type FlameKind } from "../data/propellants.ts";
import { check, type Description, type FitReport } from "../fit.ts";
import { spaceSlots } from "../inspace.ts";
import { BESIDE_ROCKET, besideBounds, besideLabel, besideLayout, canBeside, craftName } from "../beside.ts";
import { scaleFactor, scalePieces, scaleReport } from "../concepts.ts";
import { type Angle, cleanView, DEFAULT_VIEW, FOV_DEG, PICTURE_H, PICTURE_W, VIEWS, type Vec3, type ViewName } from "../framing.ts";
import { cleanShow, type Place, placesFor, showsOf, turnPoint } from "../layout.ts";
import { DEFAULT_LOOK, type LookName } from "../looks.ts";
import { detail, type DetailLevel } from "../model/detail.ts";
import { dockedNow } from "../model/fleet/dockedState.ts";
import { type PartMesh, boundsOf, boundsOfPieces, type Bounds, meshOf, type Piece } from "../model/pieces.ts";
import { fitBox } from "../fitBox.ts";
import { moved } from "../model/moves.ts";
import { partEntry } from "../model/registry.ts";
import { partIdOf, variantOf } from "../rockets.ts";
import type { PartRecord } from "../parts.ts";
import { plumeMarkup } from "../draw/plume.ts";
import { type Camera, defsOf, drawPart, perspective } from "../draw/svg.ts";
import { bellsOf, litBells, type LitBell, pickBells, plumeLength } from "../engines.ts";
import { type Glb, toGlb } from "./glb.ts";

/**
 * Raised by `build` when a description does not fit. Its `report` says why, in the same words `check` gives.
 *
 * @param report The report of the fit check that failed.
 * @example
 * ```ts
 * import { build, FitError } from "@johnmorrisdotca/uchusen-rockets/build";
 *
 * try {
 *   build({ rocket: "starship", variant: "v3", parts: { booster: "starship-v3-ship" } });
 * } catch (error) {
 *   if (error instanceof FitError) console.log(error.report.issues[0]?.message);
 * }
 * ```
 */
export class FitError extends Error {
  readonly report: FitReport;
  constructor(report: FitReport) {
    super(report.issues.filter((issue) => issue.level === "error").map((issue) => issue.message).join(" "));
    this.name = "FitError";
    this.report = report;
  }
}

/**
 * One part of a built rocket: its slot, its record, the pieces it is made of, its mesh and its bounds in metres.
 *
 * @example
 * ```ts
 * import { build, type BuiltPart } from "@johnmorrisdotca/uchusen-rockets/build";
 *
 * const first: BuiltPart | undefined = build({ rocket: "falcon-9", variant: "block-5" }).parts[0];
 * console.log(first?.slot, first?.record.name);
 * ```
 */
export interface BuiltPart {
  slot: string;
  record: PartRecord;
  pieces: readonly Piece[];
  mesh: PartMesh;
  bounds: Bounds;
  /** The box the painted model fills when it reaches past the pieces' bounds (the record's `reach`, as drawn). The default 3D frame holds it; the drawing, the poster and the compare page do not read it. */
  reach?: Bounds;
  /** The colour of this part's flame, from what a page says its engine burns; `neutral` when none read here says. */
  flame: FlameKind;
  /** Which craft standing beside the rocket this part belongs to (0 is the first); left out for the rocket's own parts. */
  craft?: number;
}

/**
 * What a drawing is asked for: the look, the view, what to show and whether the engines are lit. Anything left out takes its default.
 *
 * @example
 * ```ts
 * import { build, type SvgOptions } from "@johnmorrisdotca/uchusen-rockets/build";
 *
 * const options: SvgOptions = { look: "thick", view: "below", show: "booster" };
 * console.log(build({ rocket: "starship", variant: "v3" }).svg(options).startsWith("<svg"));
 * ```
 */
export interface SvgOptions {
  look?: LookName;
  view?: ViewName | Angle;
  show?: string;
  /** A flame at each engine that is showing, or as many as a count names for each part. The length is a picture, not a measured flame. Left out, the drawing is unchanged. */
  engines?: boolean | Readonly<Record<string, number>>;
  /** Degrees each moving group of each part is turned from where it is drawn at rest, by slot and then by name: `{ booster: { "grid-fins": 12 } }`. A flight asks for them. */
  moves?: Readonly<Record<string, Readonly<Record<string, number>>>>;
  /** Only these slots, closed up into one stack, centred in `frame` when it is given: a rocket after its first stages have gone. Left out, `show` decides. */
  only?: readonly string[];
  /** The bounds the picture is fitted to, from another build's `boundsOf`: parts drawn with it keep the scale of the whole rocket they came from. */
  frame?: Bounds;
  /** One part drawn at full strength, the rest dimmed. A slot id, such as `zarya`. Empty or left out, nothing is dimmed. */
  part?: string;
}

/**
 * A rocket built from a description: the fit report, its parts, and the ways to ask for its size, where each part stands, its lit engines, a `.glb` file and a drawing.
 *
 * @example
 * ```ts
 * import { build, type Built } from "@johnmorrisdotca/uchusen-rockets/build";
 *
 * const rocket: Built = build({ rocket: "starship", variant: "v3" });
 * console.log(rocket.shows.join(", "));
 * console.log(rocket.boundsOf("together").max);
 * ```
 */
export interface Built {
  report: FitReport;
  parts: readonly BuiltPart[];
  /** The parts of the rocket standing beside it, when it was built `beside`; empty otherwise. They are not in `parts`; `placesOf`, `boundsOf`, `glb` and `svg` take them in. Their slots start `beside-`. */
  beside: readonly BuiltPart[];
  /** The words that name each craft in a picture of several, in the order they stand from the left: the rocket first, then each beside it. Empty unless it was built to name them. */
  names: readonly string[];
  /** What can be shown: together, apart and each part. */
  shows: readonly string[];
  /** The bounds of a choice of what to show, in metres, and with `lit` the flames of its engines at full thrust. */
  boundsOf(show?: string, lit?: boolean): Bounds;
  /** What the 3D view's default frame holds for a choice of what to show: `boundsOf`, widened to the box any painted model of a shown part fills. The drawing, the poster and the compare page use `boundsOf` and are not changed by it. */
  frameOf(show?: string, lit?: boolean): Bounds;
  /** The widest, in metres, the default fit holds for a choice of what to show, when a part names one (Juno's arrays run past it); null when the fit holds all of it. */
  fitWidthOf(show?: string): number | null;
  /** Where each part stands for a choice of what to show. */
  placesOf(show?: string): Place[];
  /** The engines alight at full thrust for a choice of what to show: those the drawing has, of the parts whose engines a source tells of. */
  flamesOf(show?: string): LitBell[];
  /** The .glb file's bytes: every part stacked, each its own node to move. */
  glb(): Glb;
  /** The drawing, in a look, from an angle. */
  svg(options?: SvgOptions): string;
}

/**
 * A part with more pieces than this is not meshed until its triangles are asked for, and the mesh is not kept: a fleet ship's parts hold hundreds of thousands of triangles, and keeping them all as arrays of numbers took a gigabyte.
 *
 * @example
 * ```ts
 * import { HEAVY_PIECES } from "@johnmorrisdotca/uchusen-rockets/build";
 *
 * console.log(HEAVY_PIECES);
 * ```
 */
export const HEAVY_PIECES = 2000;

// Bound retained geometry when a page visits many of the large fleet models.
const memo = new Map<string, { pieces: readonly Piece[]; readonly mesh: PartMesh; bounds: Bounds; reach?: Bounds }>();
// A carrier's docked whole ships (its "miyamoto-" slots) are made at the docked level; every other part keeps its key, so building them in full makes nothing else again.
const memoKey = (id: string, k: number) => `${detail.level}${id.includes("-miyamoto-") ? `:${detail.docked}` : ""}/${dockedNow.spec ?? "-"}/${id}${k === 1 ? "" : `@${k}`}`;
const remember = (key: string, value: { pieces: readonly Piece[]; readonly mesh: PartMesh; bounds: Bounds; reach?: Bounds }) => {
  memo.set(key, value);
  if (memo.size > 128) {
    const oldest = memo.keys().next();
    if (!oldest.done) memo.delete(oldest.value);
  }
};
function made(id: string, k = 1) {
  const key = memoKey(id, k);
  const known = memo.get(key);
  if (known) {
    memo.delete(key);
    memo.set(key, known);
    return known;
  }
  const entry = partEntry(id);
  if (!entry) throw new Error(`There is no part "${id}".`);
  const pieces = k === 1 ? entry.pieces() : scalePieces(entry.pieces(), k);
  // the painted model's box, when it reaches past the shape the pieces draw: kept apart from `bounds`, which the drawing, the poster and the compare page size by
  const named = entry.record.reach;
  const reach: Bounds | undefined = named ? { min: named.min.map((v) => v * k) as Vec3, max: named.max.map((v) => v * k) as Vec3 } : undefined;
  if (pieces.length > HEAVY_PIECES) {
    const heavy = { pieces, bounds: boundsOfPieces(pieces), reach, get mesh() { return meshOf(pieces); } };
    remember(key, heavy);
    return heavy;
  }
  const mesh = meshOf(pieces);
  const result = { pieces, mesh, bounds: boundsOf(mesh), reach };
  remember(key, result);
  return result;
}

const xmlText = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function wrap(inner: string, look: LookName, width = PICTURE_W, height = PICTURE_H, label?: string): string {
  const halo = look !== "painted" ? `<ellipse cx="${width / 2}" cy="${height / 2}" rx="${width / 2}" ry="${height / 2}" fill="url(#halo)"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img"${label ? ` aria-label="${xmlText(label)}"` : ""}>${defsOf(look)}${halo}${inner}</svg>`;
}

/** The upright box round a box that is turned. */
function turnedBox({ min, max }: Bounds, turn: Vec3): [Vec3, Vec3] {
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => turnPoint(turn, [k & 1 ? max[0] : min[0], k & 2 ? max[1] : min[1], k & 4 ? max[2] : min[2]]));
  return [[0, 1, 2].map((c) => Math.min(...corners.map((p) => p[c]))) as Vec3, [0, 1, 2].map((c) => Math.max(...corners.map((p) => p[c]))) as Vec3];
}

/** The camera as a turned part sees it: the part is drawn as it stands, and the camera is turned instead. */
function turnedCamera(cam: Camera, at: Vec3, turn: Vec3): Camera {
  const out = (p: Vec3): Vec3 => {
    const q = turnPoint(turn, [p[0] - at[0], p[1] - at[1], p[2] - at[2]]);
    return [q[0] + at[0], q[1] + at[1], q[2] + at[2]];
  };
  return { ...cam, project: (p) => cam.project(out(p)), depth: (p) => cam.depth(out(p)), toward: (p) => turnPoint(turn, cam.toward(out(p)), true) };
}

/** The widest a part reaches from its own axis. */
const widthOf = (id: string, k = 1): number => {
  const { min, max } = made(id, k).bounds;
  return Math.max(Math.abs(min[0]), Math.abs(max[0]), Math.abs(min[2]), Math.abs(max[2]));
};

/** What colour a part's flame is: the kind its engine's page says it burns, found by the engine's name in the data of a variant the part is true for. */
function flameKindOf(part: PartRecord): FlameKind {
  for (const variantId of part.trueTo) {
    const variant = variantOf(part.rocket, variantId);
    for (const [slot, engines] of Object.entries(variant?.facts.engines ?? {})) if (partIdOf(part.rocket, variantId, slot) === part.id) return propellantOf(part.rocket, engines.value)?.flame ?? "neutral";
  }
  return "neutral";
}

function assembled(report: FitReport, others: readonly Built[] = [], naming?: { own: Description; others: readonly string[] }, k = 1, only: readonly string[] | null = null, stage?: Stage): Built {
  const listed = only ? report.parts.filter(({ slot }) => only.includes(slot)) : report.parts;
  // a lone orbiter is strapped to a tank that is no longer there, so it comes back to the axis
  const drawing = only && listed.length > 0 && listed.every(({ part }) => part.strapOn) ? listed.map(({ slot, part }) => ({ slot, part: { ...part, strapOn: undefined } })) : listed;
  const own: BuiltPart[] = drawing.map(({ slot, part }) => {
    const one = made(part.id, k);
    return { slot, record: part, pieces: one.pieces, get mesh() { return one.mesh; }, bounds: one.bounds, ...(one.reach ? { reach: one.reach } : {}), flame: flameKindOf(part) };
  });
  const slots = own.map((part) => part.slot);
  // the first craft beside is "beside-", the next "beside-3-" and so on, so two of one rocket never share a slot
  const prefixOf = (index: number) => (index === 0 ? "beside-" : `beside-${index + 1}-`);
  const beside: BuiltPart[] = others.flatMap((other, index) => other.parts.map((part) => ({ slot: `${prefixOf(index)}${part.slot}`, record: part.record, pieces: part.pieces, get mesh() { return part.mesh; }, bounds: part.bounds, flame: part.flame, craft: index })));
  // what is drawn: the rocket's parts, then the ones beside it
  const parts: BuiltPart[] = [...own, ...beside];
  const ownPlaces = (show?: string) => placesFor(drawing, cleanShow(show, slots), (part) => widthOf(part.id, k));
  const boundsOfPlaces = (places: readonly Place[], reached = false): Bounds => {
    const min: Vec3 = [Infinity, Infinity, Infinity];
    const max: Vec3 = [-Infinity, -Infinity, -Infinity];
    for (const place of places) {
      if (!place.shown) continue;
      const part = parts.find((one) => one.slot === place.slot) as BuiltPart;
      for (const box of reached && part.reach ? [part.bounds, part.reach] : [part.bounds]) {
        const [low, high] = place.turn ? turnedBox(box, place.turn) : [box.min, box.max];
        for (let c = 0; c < 3; c++) {
          min[c] = Math.min(min[c], low[c] + place.at[c]);
          max[c] = Math.max(max[c], high[c] + place.at[c]);
        }
      }
    }
    return { min, max };
  };
  // each other craft stands whole, on the ground, clear of whatever of this one shows and of the ones before it, in a row to the right
  const standing = (mine: Bounds): { at: Vec3[]; box: Bounds } => {
    let box = mine;
    const at = others.map((other) => {
      const laid = besideLayout(box, other.boundsOf("together"));
      box = besideBounds(box, laid.bounds);
      return laid.at;
    });
    return { at, box };
  };
  const placesOf = (show?: string): Place[] => {
    const mine = ownPlaces(show);
    if (others.length === 0) return mine;
    const { at } = standing(boundsOfPlaces(mine));
    return [...mine, ...others.flatMap((other, index) => other.placesOf("together").map((place) => ({ ...place, slot: `${prefixOf(index)}${place.slot}`, at: [place.at[0] + at[index][0], place.at[1] + at[index][1], place.at[2] + at[index][2]] as Vec3, shown: true })))];
  };
  const flamesAt = (places: readonly Place[], together: boolean): LitBell[] =>
    litBells(
      places.map((place) => {
        const part = parts.find((p) => p.slot === place.slot) as BuiltPart;
        const told = report.variant?.facts.engines[part.slot]?.value;
        return { slot: part.slot, atY: place.at[1], shown: place.shown, pieces: part.pieces, beside: place.at[0] !== 0 || place.at[2] !== 0, dark: told === null || told === undefined };
      }),
      together,
    );
  const flamesOf = (show: string | undefined): LitBell[] => flamesAt(placesOf(show), !show || show === "together");
  // the parts that are left, closed up joint to joint, and centred in a frame when there is one
  const stackOf = (only: readonly string[], frame?: Bounds) => {
    const stacked = placesFor(report.parts.filter(({ slot }) => only.includes(slot)), "together", (part) => widthOf(part.id, k));
    if (!frame || stacked.length === 0) return stacked;
    const mine = boundsOfPlaces(stacked);
    const dy = (frame.min[1] + frame.max[1]) / 2 - (mine.min[1] + mine.max[1]) / 2;
    return stacked.map((place) => ({ ...place, at: [place.at[0], place.at[1] + dy, place.at[2]] as Vec3 }));
  };
  const boundsOfShow = (show?: string, lit = false): Bounds => {
    const mine = boundsOfPlaces(ownPlaces(show));
    const { min, max } = standing(mine).box;
    if (lit)
      for (const bell of flamesOf(show)) {
        const place = placesOf(show).find((one) => one.slot === bell.slot);
        min[1] = Math.min(min[1], (place?.at[1] ?? 0) + bell.y - plumeLength(bell.exit));
      }
    return { min, max };
  };
  const fitWidthOf = (show?: string): number | null => {
    if (others.length > 0) return null;
    const shown = ownPlaces(show).filter((place) => place.shown).map((place) => (parts.find((part) => part.slot === place.slot) as BuiltPart).record);
    return shown.some((record) => record.fitWidth !== undefined) ? Math.max(...shown.map((record) => record.fitWidth ?? record.diameter)) : null;
  };
  const frameOfShow = (show?: string, lit = false): Bounds => {
    const whole = boundsOfShow(show, lit);
    if (!own.some((part) => part.reach)) return whole;
    const reached = boundsOfPlaces(ownPlaces(show), true);
    return { min: [0, 1, 2].map((c) => Math.min(whole.min[c], reached.min[c])) as Vec3, max: [0, 1, 2].map((c) => Math.max(whole.max[c], reached.max[c])) as Vec3 };
  };
  /** What the drawing is fitted to: the bounds, narrowed to the fit width where a part names one. The 3D view's frame is this box too, widened by `frameOf` to a painted model's reach. */
  const fitOfShow = (show?: string, lit = false): Bounds => {
    const whole = boundsOfShow(show, lit);
    return fitBox(whole.min, whole.max, fitWidthOf(show));
  };
  return {
    report,
    parts: own,
    beside,
    names: naming ? [craftName(naming.own, boundsOfPlaces(ownPlaces("together")).max[1]), ...naming.others] : [],
    shows: showsOf(slots),
    boundsOf: boundsOfShow,
    frameOf: frameOfShow,
    fitWidthOf,
    placesOf,
    flamesOf,
    glb: () => toGlb(parts.map((part) => ({ name: part.slot, mesh: part.mesh, at: placesOf("together").find((place) => place.slot === part.slot)?.at ?? [0, 0, 0] }))),
    svg: ({ look = DEFAULT_LOOK, view = DEFAULT_VIEW, show, engines = false, moves, only, frame, part = "" } = {}) => {
      const angle = typeof view === "string" ? VIEWS[cleanView(view)] : view;
      const placed = only ? stackOf(only, frame) : placesOf(show);
      const places = placed.filter((place) => place.shown);
      // a flame drawn at full thrust is held in the picture; a count of engines is the timeline's, which has its own room
      const cam = perspective(frame ?? fitOfShow(show, engines === true), angle);
      const cameras = new Map<number, Camera>();
      if (stage) for (const [index, pose] of stage.poses.entries()) {
        const craft = places.filter((place) => (parts.find((one) => one.slot === place.slot)?.craft ?? -1) + 1 === index);
        if (!craft.length) continue;
        const { min, max } = boundsOfPlaces(craft);
        const center = min.map((n, axis) => (n + max[axis]) / 2) as Vec3;
        const rocket = parts.find((one) => one.slot === craft[0].slot)?.record.rocket ?? "";
        const camera = placedCamera(cam, center, pose, rocket);
        cameras.set(index, camera);
        const depth = camera.depth(center);
        stage.project[index] = depth > 0 ? screenMove(angle, PICTURE_H / (2 * depth * Math.tan((FOV_DEG * Math.PI) / 360))) : () => [0, 0, 0];
      }
      const ordered = places
        .map((place) => {
          const part = parts.find((p) => p.slot === place.slot) as BuiltPart;
          const middle: Vec3 = [place.at[0], place.at[1] + part.record.height / 2, place.at[2]];
          const index = (part.craft ?? -1) + 1;
          const camera = cameras.get(index) ?? cam;
          return { place, part, index, camera, depth: camera.depth(middle) };
        })
        .sort((a, b) => b.depth - a.depth);
      const together = only !== undefined || !show || show === "together";
      const flames = typeof engines === "object"
        ? parts.flatMap((part) => pickBells(bellsOf(part.pieces), engines[part.slot] ?? 0).map((bell) => ({ ...bell, slot: part.slot })))
        : engines
        ? (only ? flamesAt(placed, true) : flamesOf(show)).filter((bell) => places.some((place) => place.slot === bell.slot))
        : [];
      const body = ordered
        .map(({ place, part: drawn, index, camera }) => {
          const finish = stage?.poses[index]?.look ?? look;
          const pieces = litPieces(drawnPieces(drawn, together), stage?.poses[index], stage?.lights);
          const markup = drawPart(moved(pieces, moves?.[drawn.slot] ?? {}), place.at, place.turn ? turnedCamera(camera, place.at, place.turn) : camera, finish) + plumeMarkup(flames.filter((bell) => bell.slot === place.slot), place.at, camera, finish, drawn.slot, drawn.flame);
          const slot = part ? `<g data-slot="${place.slot}" opacity="${place.slot === part ? "1" : "0.28"}">${markup}</g>` : markup;
          return stage ? `<g data-craft="${index}">${slot}</g>` : slot;
        })
        .join("");
      return wrap(body, look, PICTURE_W, PICTURE_H, report.label);
    },
  };
}

/**
 * What a drawing draws of a part: in a stack, what nests inside the part below is out of sight.
 *
 * @param part A built part: its record and its pieces.
 * @param together True when the part stands in a stack, false when it is shown alone.
 * @returns The pieces to draw. In a stack, what nests inside the part below is left out.
 * @example
 * ```ts
 * import { build, drawnPieces } from "@johnmorrisdotca/uchusen-rockets/build";
 *
 * const [first] = build({ rocket: "falcon-9", variant: "block-5" }).parts;
 * if (first) console.log(drawnPieces(first, true).length, drawnPieces(first, false).length);
 * ```
 */
export function drawnPieces(part: { record: PartRecord; pieces: readonly Piece[] }, together: boolean): readonly Piece[] {
  const joint = part.record.joints.bottom?.y ?? 0;
  if (!together || joint <= 0) return part.pieces;
  return part.pieces.filter((piece) => !(piece.kind === "lathe" && piece.under && Math.max(...piece.profile.map(([, y]) => y)) <= joint + 0.01));
}

/**
 * A rocket from a description. Throws FitError when it does not go together.
 *
 * @param description The rocket, its variant and any other part in a slot.
 * @param options `detail`: `"coarse"` leaves out the small 3D-only detail of a very detailed part, for a fast first view; left out, every piece is made. `dockedDetail`: `"coarse"` builds a whole ship docked to a carrier (Romaryū's four) coarse even in the full pass, as a page does until it is zoomed in on them; left out, it follows `detail`. `beside`: the real Starship stack (Block 3) stands beside it at true scale, on the same ground, and `boundsOf`, `placesOf`, `glb` and `svg` take it in; Starship itself has nothing beside it. `scale`: the size, in per cent from 60 to 100, of a Kaminari concept hull (any other craft ignores it); every part, place and length is that share of the full size.
 * @returns The built rocket. It throws a `FitError` when the description does not go together.
 * @example
 * ```ts
 * import { build } from "@johnmorrisdotca/uchusen-rockets/build";
 *
 * const rocket = build({ rocket: "falcon-heavy" });
 * console.log(rocket.report.label, rocket.glb().bytes.length > 1000);
 * ```
 */
export function build(description: Description, options: { detail?: DetailLevel; dockedDetail?: DetailLevel; beside?: boolean | readonly Description[]; named?: boolean; scale?: number; docked?: string } = {}): Built {
  const report = check(description);
  if (!report.ok) throw new FitError(report);
  const before = detail.level;
  const beforeDocked = detail.docked;
  const beforeDock = dockedNow.spec;
  detail.level = options.detail ?? "full";
  detail.docked = options.dockedDetail ?? detail.level;
  dockedNow.spec = "docked" in options ? (options.docked ?? "") : null;
  try {
    const asked = options.beside === true ? (canBeside(description.rocket) ? [BESIDE_ROCKET] : []) : (options.beside || []);
    const stage = arrangements.get(asked);
    const others = asked.map((one, index) => {
      const docked = stage?.poses[index + 1]?.docked;
      return build(one, { detail: "full", ...(docked === undefined ? {} : { docked }) });
    });
    const naming = options.named ? { own: description, others: asked.map((one, index) => (options.beside === true ? besideLabel() : craftName(one, others[index].boundsOf("together").max[1]))) } : undefined;
    const k = scaleFactor(description.rocket, description.variant ?? report.variant?.id ?? "", options.scale ?? 100);
    const scaled = scaleReport(report, k);
    const only = description.form === "space" ? spaceSlots(description.rocket, scaled.variant?.slots ?? []) : null;
    const built = assembled(scaled, others, naming, k, only, stage);
    // a part's pieces are made when it is assembled, at this level: the lazy parts of a heavy part keep the level they were made at
    return built;
  } finally {
    detail.level = before;
    detail.docked = beforeDocked;
    dockedNow.spec = beforeDock;
  }
}

/**
 * One part on its own, by its id.
 *
 * @param id A part's id, as `PART_ENTRIES` lists it.
 * @returns The part's record and bounds, a function for its `.glb` and one for its drawing. It throws for an id that is not a part.
 * @example
 * ```ts
 * import { buildPart } from "@johnmorrisdotca/uchusen-rockets/build";
 *
 * const raptor = buildPart("raptor-vacuum");
 * console.log(raptor.record.name, raptor.bounds.max);
 * ```
 */
export function buildPart(id: string): { record: PartRecord; bounds: Bounds; glb: () => Glb; svg: (options?: SvgOptions) => string } {
  const entry = partEntry(id);
  if (!entry) throw new Error(`There is no part "${id}".`);
  const { pieces, bounds } = made(id);
  const one = made(id);
  return {
    record: entry.record,
    bounds,
    glb: () => toGlb([{ name: entry.record.id, mesh: one.mesh, at: [0, 0, 0] }]),
    svg: ({ look = DEFAULT_LOOK, view = DEFAULT_VIEW } = {}) => {
      const angle = typeof view === "string" ? VIEWS[cleanView(view)] : view;
      return wrap(drawPart(pieces, [0, 0, 0], perspective(bounds, angle), look, 1), look, PICTURE_W, PICTURE_H, entry.record.name);
    },
  };
}

export { toGlb };
export type { Glb };
export { COMPARES, lineupSvg, REAL_CRAFT } from "./lineup.ts";
export type { CompareId, LineupItem, LineupOptions } from "./lineup.ts";
