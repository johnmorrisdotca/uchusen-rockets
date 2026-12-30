// The quarter's H mounting ring stays with the station. The adapter ends at the chosen craft's mating plane.
import type { Vec3 } from "../../pieces.ts";
import { berthArm, dockingPort } from "../dockJoints.ts";
import { dockedCraft, dockPlan, visitorChoices } from "../docked.ts";
import { dockedNow } from "../dockedState.ts";
import { place, rod, type Piece } from "./adapter.ts";
import { PORTS } from "./docking.ts";

/** Lay the arm along the stub, with its wrist facing aft. */
function quarterArm(at: Vec3): Piece[] {
  const turn = ([x, y, z]: Vec3): Vec3 => [y, -x, z];
  const arm = berthArm().map((piece): Piece => {
    if (piece.kind !== "plate" || !piece.move) return piece;
    const { o, u, v, w } = piece.frame;
    const move = { ...piece.move, pivot: turn(piece.move.pivot), axis: turn(piece.move.axis) };
    return { ...piece, move, frame: { o: turn(o), u: turn(u), v: turn(v), w: turn(w) } };
  });
  return place(arm, { at });
}

export function quarterVisitors(): Piece[] {
  const rocket = "fleet-kyotori";
  const spec = dockedNow.spec ?? dockPlan(rocket);
  const chosen = visitorChoices(rocket, spec);
  const out = dockedCraft(rocket, spec);
  for (const port of PORTS) {
    if (!port.id.startsWith("quarter-")) continue;
    const [x, y, z] = port.at;
    const stage = chosen.get(port.id) === "starship";
    out.push({ kind: "lathe", material: "hull-white", segs: 32, at: [x, z], body: true, outline: true, profile: [[stage ? 2.5 : 1.25, y + 1], [4.4, y + 2]] });
    out.push(...place(dockingPort(stage ? "M" : "S", 1, -1), { at: [x, y, z] }));
    if (port.id === "quarter-control" && !stage) {
      out.push(...quarterArm([x + 2.6, y + 1.75, z]));
      out.push(rod("hull-grey", [x + 2.6, y + 1.75, z], [x + 2.6, y + 2.5, z], 0.35, 16));
    }
  }
  return out;
}
