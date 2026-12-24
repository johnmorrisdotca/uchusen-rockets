// Buran, the Soviet Union's spaceplane: its sizes as two pages give them alike, the Buran-Energia site's table and RussianSpaceWeb's, read 2026-12-24. Neither page names its own source. Here too is Energia with Buran on its back, as it flew once.
import { ENERGIA_VARIANTS } from "./energia.ts";
import type { Figure, Variant } from "./types.ts";

const B = "buran-energia-buran" as const;
const Z = "russianspaceweb-buran" as const;
const m = (value: number, extra: Partial<Figure> = {}): Figure => ({ value, source: B, ...extra });

export const BURAN_LONG = 36.37;
export const BURAN_WIDE = 23.92;
export const BURAN_SPAN = m(BURAN_WIDE, { note: "The wingspan. RussianSpaceWeb's table gives the same." });
const LENGTH = m(BURAN_LONG, { note: "From the nose to the tip of the tail fin. RussianSpaceWeb's table gives the same.", others: [{ value: 35.4, source: "buran-energia-description", note: "The same site's description." }] });
const FLEW: Figure<string> = { value: "1988-11-15", source: Z, note: "Its one flight, from Baikonur, with no crew." };
const ENGINES: Figure<string> = { value: null, source: null, note: "Two bells are seen in the photographs. The pages that were read do not name them. Energia's own engines lifted it." };
const [energia] = ENERGIA_VARIANTS;

export const BURAN: Variant = {
  id: "buran",
  rocket: "buran",
  name: "Buran",
  status: "flown",
  firstFlight: FLEW,
  slots: ["orbiter"],
  lineupView: "back",
  facts: {
    height: { ...LENGTH, note: `${LENGTH.note} It stands on its tail here as on its rocket.` },
    diameter: BURAN_SPAN,
    parts: { orbiter: LENGTH },
    engines: { orbiter: ENGINES },
    more: {
      mass: m(105000, { note: "The most it could weigh at the start, in kilograms. It weighed 79,400 kg on its one flight." }),
      wingArea: m(250, { note: "In square metres." }),
    },
    sizes: {
      "Body length": m(30.85),
      "Body width": m(5.5, { others: [{ value: 5.6, source: "buran-energia-description", note: "The same site's description." }] }),
      "Height on its wheels": m(16.35, { others: [{ value: 16.5, source: "buran-energia-description", note: "The same site's description." }] }),
      "Cargo bay length": m(18.55),
    },
  },
  note: "Buran as it flew, with its cargo bay shut and its wheels up, standing on its tail. The length, the wingspan and the body's length and width are sourced. The outlines of the body, the wings and the tail fin, the windows, the bay's doors, the pods, the flap, and where the dark tiles end are measured on photographs of the roll-out, the launch pad and the landing of 1988. Its back is to the rear, as the Shuttle's orbiter has it. No name, flag or mark is drawn.",
};

export const ENERGIA_BURAN: Variant = {
  ...energia,
  id: "buran",
  name: "Energia with Buran",
  firstFlight: { ...FLEW, note: "Energia's second and last flight, with no crew on Buran." },
  slots: ["first-stage", "orbiter", ...energia.slots.slice(1)],
  partIds: Object.fromEntries(energia.slots.map((slot) => [slot, `energia-energia-${slot}`])),
  lineupView: "back",
  facts: { ...energia.facts, parts: { ...energia.facts.parts, orbiter: LENGTH }, engines: { ...energia.facts.engines, orbiter: ENGINES }, more: { span: BURAN_SPAN as Figure<number | string> } },
  note: "Energia with Buran on its back, as they flew together once. The rocket is the same as the one that stands alone, and Buran is the same as the one that stands alone. No page that was read gives where Buran stands on it, so that is measured on photographs of the roll-out and the launch pad: the tail's tip is about level with the foot of the engines, and the belly is a little clear of the core. Front is Buran's belly side, so it stands behind the core from the front: turn it. No name, flag or mark is drawn.",
};

export const BURAN_VARIANTS: readonly Variant[] = [BURAN];
