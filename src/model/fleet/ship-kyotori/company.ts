import { portRooms } from "../crew.ts";
import { PORTS } from "./docking.ts";
import { PLANS, roomAt } from "./quarters.ts";
import { STATION } from "./station.ts";

export const stationRooms = STATION.kinds.flatMap((quarter, index) => {
  const angle = index * Math.PI / 2;
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  return PLANS[quarter].flatMap((floor, f) => floor.map((kind, i) => {
    const [x, y, z] = roomAt(kind, f, i);
    const r = STATION.base - y;
    return {
      deck: `${quarter} ${f + 1}`,
      kind,
      at: [x * cos + r * sin, STATION.y + z, r * cos - x * sin] as const,
      serves: `${quarter} crew and residents / 乗組員と住民`,
    };
  }));
});

export const stationLandings = PORTS.flatMap((port) => {
  const slot = port.id.startsWith("hub-") ? "s-core"
    : port.id.startsWith("housing-") ? "s-housing"
    : port.id.startsWith("quarter-") ? `s-${port.id}`
    : port.id === "ship-b-crew" ? "b-crew" : "a-bay";
  return portRooms(port, [0, port.dir[1], 0]).map((room) => ({
    ...room, slot, serves: "Crew and visitors / 乗組員と来訪者",
  }));
});
