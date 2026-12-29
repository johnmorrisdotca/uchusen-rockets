import type { Piece, Vec3 } from "../pieces.ts";
import type { CrewSpace } from "./company.ts";
import { annulus, box, place, rng, room, ROOMS, type RoomKind } from "./detail.ts";
import { contextOf, drum } from "./hull.ts";

export function space(crew: number, deck: string, kind: RoomKind, at: CrewSpace["at"], name = kind === "engineering" ? "Reactor and drive control" : ROOMS[kind].name): CrewSpace {
  return { kind, deck, name, at, serves: crew };
}

/** One section through a stack of decks, from the tail forward. */
export function decks(crew: number, deck: string, start: Vec3, kinds: readonly RoomKind[]): CrewSpace[] {
  return kinds.map((kind, i) => space(crew, deck, kind, [start[0], start[1] + 3.2 * i, start[2]]));
}

/** The lock and suit room share a landing behind the collar. */
export function portRooms(port: { name: string; at: CrewSpace["at"] }, inward: Vec3 = [0, -1, 0]) {
  const [x, y, z] = port.at;
  const [dx, dy, dz] = inward;
  const at = (distance: number): Vec3 => [x + dx * distance, y + dy * distance - 1.3, z + dz * distance];
  return [
    { deck: port.name, kind: "airlock", at: at(2.2) },
    { deck: port.name, kind: "suit", at: at(6.4) },
  ] as const;
}

export function landing(crew: number, port: { name: string; at: CrewSpace["at"] }, inward?: Vec3): CrewSpace[] {
  return portRooms(port, inward).map(({ deck, kind, at }) => space(crew, deck, kind, at));
}

type RoomPosition = Pick<CrewSpace, "deck" | "kind" | "at"> & { serves?: number | string };

export function furnishings(spaces: readonly RoomPosition[], origin: Vec3, seed: string, yaw = 0, plain = false): Piece[] {
  return spaces.flatMap((s) => {
    const key = `${seed}/${s.deck}/${s.kind}`;
    const pieces = room(s.kind, key);
    const [w, d, h] = ROOMS[s.kind].size;
    const random = rng(key);
    const panes = typeof s.serves === "number" && s.serves > 0 ? Math.min(12, Math.ceil(s.serves / 100)) : 4;
    for (let i = 0; i < panes; i++) {
      const roll = random();
      const light = roll < 0.35 ? "window" : roll < 0.6 ? "lamp-blue" : "lamp-amber";
      pieces.push(box(light, [w * ((i + 0.5) / panes - 0.5), h - 0.45, d / 2], w * 0.8 / panes, 0.08, 0.32));
    }
    const at: Vec3 = [s.at[0] - origin[0], s.at[1] - origin[1], s.at[2] - origin[2]];
    return place(pieces, { at, yaw }).map((p): Piece => {
      if (plain && p.kind !== "lines" && p.material === "wood") return { ...p, material: "hull-white", only: "mesh" };
      return { ...p, only: "mesh" };
    });
  });
}

/** The kit's open hull with the ship's own decks in place of the kit's sample bunks. */
export function crewDrum(spaces: readonly CrewSpace[], origin: Vec3, R: number, L: number, seed: string): Piece[] {
  const ctx = contextOf(seed, "science", { cutaway: true, detail: 0.6 });
  const out = drum(ctx, { R, L, top: "L", bottom: "L", panels: { wide: 2.6, tall: 1.8 }, hatches: 5, roundHatches: true, conduits: 4, trays: 3, vents: 4, ladders: 2, digits: "15", rings: [0.25, 0.5, 0.75] });
  for (const s of spaces) {
    const y = s.at[1] - origin[1];
    out.push(annulus("deck", 0.01, R - ctx.depth, y - 0.1, y, 32, { only: "mesh" }));
  }
  // Show more of the bunk rows in wide drums, leaving the centre aisle clear.
  const beds = spaces.filter((s) => s.kind === "cabin" || s.kind === "quarters");
  const rows = Math.min(Math.floor((R - ctx.depth - 3) / 5), Math.ceil((beds[0]?.serves ?? 0) / 600));
  for (let i = 1; i <= rows; i++) {
    for (const side of [-1, 1]) {
      out.push(...furnishings(beds, [origin[0] + side * i * 5, origin[1], origin[2]], `${seed}/${side}/${i}`));
    }
  }
  return [...out, ...furnishings(spaces, origin, seed)];
}
