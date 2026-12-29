// Which part stands in which slot of each variant of Hanabusa. Stacked slots come first, tail to bow; the placed parts (booms, hubs, rings, the wheel) follow. Pure: no three.js and no DOM.
import { hanabusaDecks, hanabusaLandings } from "../company.ts";
import { crewDrum, furnishings } from "../crew.ts";
import { parts, type HanabusaPart } from "./index.ts";
import { SPINE } from "./hull.ts";

const plain = parts();
const openSlots = new Set([...Object.keys(hanabusaDecks), "nav-deck", "node", "docks"]);
const sections = plain.filter((part) => openSlots.has(part.id)).map((part): HanabusaPart => ({
  ...part,
  id: `${part.id}-section`,
  name: `${part.name}, cut open`,
  pieces: (o) => {
    const id = part.id;
    const origin: [number, number, number] = [0, part.y0, 0];
    if (id === "docks" || id === "node") {
      const ports = hanabusaLandings.filter((s) => s.deck.startsWith("Hub node") === (id === "node"));
      return [...part.pieces(o), ...furnishings(ports, origin, id)];
    }
    if (id === "nav-deck") return SPINE.find((one) => one.id === id)!.module.pieces({ cutaway: true, seed: id });
    return crewDrum(hanabusaDecks[id as keyof typeof hanabusaDecks], origin, 12, part.height, id);
  },
}));

export const HANABUSA_PARTS: readonly HanabusaPart[] = [...plain, ...sections];

const STACKED = SPINE.map((one) => one.id);

/** For each variant, slot by slot, the id of its part (after `fleet-ship-01-`). `hanabusa-aft` swaps the order of the rings; `hanabusa-section` opens the living ring for a flat section view. */
export const HANABUSA_VARIANT_SLOTS: Readonly<Record<string, Readonly<Record<string, string>>>> = (() => {
  const make = (o: { aft?: boolean; section?: boolean }): Record<string, string> => {
    const sfx = o.aft ? "-aft" : "";
    return {
      ...Object.fromEntries(STACKED.map((slot) => [slot, o.section && openSlots.has(slot) ? `${slot}-section` : slot])),
      "boom-port": "boom-port",
      "boom-starboard": "boom-starboard",
      hubs: "hubs",
      docks: o.section ? "docks-section" : "docks",
      "ring-garden": `ring-garden${sfx}`,
      "ring-research": `ring-research${sfx}`,
      "ring-living": o.section ? "ring-living-section" : `ring-living${sfx}`,
      "wheel-industrial": "wheel-industrial",
    };
  };
  return { hanabusa: make({}), "hanabusa-aft": make({ aft: true }), "hanabusa-section": make({ section: true }) };
})();
