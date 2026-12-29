import type { Piece } from "../../pieces.ts";
import { carrierDecks, conceptLandings, cradles, galleryDecks, quiverDecks } from "../company.ts";
import { crewDrum, furnishings } from "../crew.ts";
import { place } from "../detail.ts";
import { KIT } from "../modules.ts";
import { A, bow, carousel } from "./a.ts";
import { B, bridge, plated } from "./b.ts";
import { BOW, C } from "./c.ts";
import { type ConceptSlot, stackOf } from "./common.ts";
import { type ConceptKey, SPECS } from "./specs.ts";

export const sectionId = (key: ConceptKey): string => `${SPECS[key].id}-cutaway`;

export function opens(key: ConceptKey, slot: string): boolean {
  return slot === "visiting" || slot === (key === "b" ? "bridge" : "bow") ||
    (key === "a" && slot === "carousel-a") || (key === "b" && slot === "plated-hull") ||
    (key === "c" && slot.startsWith("cradle-"));
}

function carrierBow(): Piece[] {
  const stack = stackOf(BOW, C.bow.y, 0.7, "bowC", (id, y, i) => {
    const m = KIT[id];
    if (id === "deck-nav-m") return m.pieces({ cutaway: true, seed: "bowC-nav" });
    if (i !== 1 && i !== 2 && i !== 4) return undefined;
    const rooms = carrierDecks.filter((s) => s.at[1] >= y && s.at[1] < y + m.length);
    return crewDrum(rooms, [0, y, 0], 6, m.length, `bowC-${i}`);
  });
  return place(stack.pieces, { at: [0, -C.bow.y, 0] });
}

export function sectionOf(key: ConceptKey, slot: ConceptSlot): Piece[] {
  const origin = [...slot.at] as [number, number, number];
  if (slot.slot === "carousel-a") {
    const { y, drumR, drumL, ringR } = A.carousel;
    const open = crewDrum(quiverDecks, [0, y[0] + 1, ringR], drumR, drumL, "carousel-a");
    return place(carousel(0, open), { at: [0, -y[0], 0] });
  }
  if (slot.slot === "plated-hull") {
    const shell = place(plated(true), { at: [0, -B.plated[0], 0] });
    return [...shell, ...furnishings(galleryDecks, origin, "gallery", 90)];
  }
  const ports = conceptLandings[key].filter((s) => {
    if (slot.slot === "visiting") return !s.deck.startsWith("Bow node") && !cradles.includes(s);
    if (slot.slot.startsWith("cradle-")) return s.deck === `Docking cradle ${slot.slot.slice(7)}`;
    return s.deck.startsWith("Bow node");
  });
  const hull = slot.slot === "bridge" ? bridge(true)
    : slot.slot !== "bow" ? slot.pieces()
    : key === "c" ? carrierBow() : place(bow(true), { at: [0, -A.bow.y, 0] });
  return [...hull, ...furnishings(ports, origin, `${key}/${slot.slot}`)];
}
