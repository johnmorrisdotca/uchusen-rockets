// Turning a group of pieces about a pivot: for the drawing, which draws the pieces again where a flight has turned them (the 3D view turns a node instead). Pure: no three.js and no DOM.
import { type Frame, type Move, moveGroups, type Piece, type Vec3 } from "./pieces.ts";

const unit = (v: Vec3): Vec3 => {
  const length = Math.hypot(...v) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
};

/** A direction turned by `degrees` right-handed about `axis` (Rodrigues' rotation). */
export function turnedVector(v: Vec3, axis: Vec3, degrees: number): Vec3 {
  const k = unit(axis);
  const a = (degrees * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const dot = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
  const cross: Vec3 = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
  return [v[0] * cos + cross[0] * sin + k[0] * dot * (1 - cos), v[1] * cos + cross[1] * sin + k[1] * dot * (1 - cos), v[2] * cos + cross[2] * sin + k[2] * dot * (1 - cos)];
}

/** A point turned about a pivot. */
export function turnedPoint(p: Vec3, pivot: Vec3, axis: Vec3, degrees: number): Vec3 {
  const d = turnedVector([p[0] - pivot[0], p[1] - pivot[1], p[2] - pivot[2]], axis, degrees);
  return [pivot[0] + d[0], pivot[1] + d[1], pivot[2] + d[2]];
}

const turnedFrame = (f: Frame, move: Move, degrees: number): Frame => ({
  o: turnedPoint(f.o, move.pivot, move.axis, degrees),
  u: turnedVector(f.u, move.axis, degrees),
  v: turnedVector(f.v, move.axis, degrees),
  w: turnedVector(f.w, move.axis, degrees),
});

function turnedPiece(piece: Piece, move: Move | undefined, degrees: number): Piece {
  if (!move || degrees === 0 || piece.kind === "lathe") return piece;
  if (piece.kind === "plate") return { ...piece, move: undefined, frame: turnedFrame(piece.frame, move, degrees) };
  return { ...piece, move: undefined, paths: piece.paths.map((path) => path.map((p) => turnedPoint(p, move.pivot, move.axis, degrees))) };
}

/** How far one group turns: about its axis, and round its shaft. What is asked for that group alone (`legs~1`) goes before what is asked for all of its name. Undefined where nothing is asked. */
export function turnOf(group: Pick<Move, "name" | "range" | "shaft"> & { id: string }, angles: Readonly<Record<string, number>>): { angle?: number; round?: number } {
  const angle = angles[group.id] ?? angles[group.name];
  const round = group.shaft ? (angles[`${group.id}/turn`] ?? angles[`${group.name}/turn`]) : undefined;
  return { angle: angle === undefined || !group.range ? angle : Math.min(group.range[1], Math.max(group.range[0], angle)), round };
}

/**
 * The pieces with each moving group turned by the angle its name has in `angles` (degrees, 0 where it has none, and no further than the group's `range`). `legs~1` names one group alone, and `grid-fins/turn` turns fins that also fold round their own shafts.
 * A turned piece no longer carries its `move`: it is drawn where it stands. A body of revolution cannot turn, and is left as it is.
 *
 * @param pieces The pieces of a part.
 * @param angles Degrees by the name of a moving group, such as `grid-fins`.
 * @returns The pieces, with the moving groups turned.
 * @example
 * ```ts
 * import { build } from "@johnmorrisdotca/uchusen-rockets/build";
 * import { movingGroupsOf } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const booster = build({ rocket: "starship", variant: "v3" }).parts[0];
 * console.log(booster ? movingGroupsOf(booster.pieces) : []);
 * ```
 */
export function moved(pieces: readonly Piece[], angles: Readonly<Record<string, number>>): readonly Piece[] {
  const turns = new Map<Piece, { angle?: number; round?: number }>();
  const groups = moveGroups(pieces);
  const parents = new Map<string, (typeof groups)[number]>();
  for (const group of groups) {
    if (!parents.has(group.name) || !group.parent) parents.set(group.name, group);
    const turn = turnOf(group, angles);
    if (turn.angle || turn.round) for (const piece of group.pieces) turns.set(piece, turn);
  }
  if (turns.size === 0) return pieces;
  return pieces.map((piece) => {
    const move = piece.move;
    if (!move) return piece;
    const { angle = 0, round = 0 } = turns.get(piece) ?? {};
    const steered = round && move.shaft ? turnedPiece(piece, { ...move, axis: move.shaft }, round) : piece;
    let turned = turnedPiece(steered, move, angle);
    // Pivots are in the part's rest frame, so the nearest hinge turns first.
    let name = move.parent;
    for (let depth = 0; name && depth < parents.size; depth++) {
      const parent = parents.get(name);
      if (!parent) break;
      const turn = turns.get(parent.pieces[0]);
      if (turn?.round && parent.shaft) turned = turnedPiece(turned, { ...parent, axis: parent.shaft }, turn.round);
      turned = turnedPiece(turned, parent, turn?.angle ?? 0);
      name = parent.parent;
    }
    return turned;
  });
}

/**
 * The names of the groups a part has that a flight can turn.
 *
 * @param pieces The pieces of a part.
 * @returns The distinct names, in the order they come.
 * @example
 * ```ts
 * import { build } from "@johnmorrisdotca/uchusen-rockets/build";
 * import { movingGroupsOf } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const stage = build({ rocket: "falcon-9", variant: "block-5" }).parts[0];
 * console.log(stage ? movingGroupsOf(stage.pieces) : []);
 * ```
 */
export function movingGroupsOf(pieces: readonly Piece[]): string[] {
  return [...new Set(pieces.flatMap((piece) => (piece.move ? [piece.move.name] : [])))];
}
