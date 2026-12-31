// The ship picker's data, apart from how it is drawn. layout is the one attribute that switches Card, Browser and Grid.
import { figureWords, MAKERS, ROCKETS, variantOf, type MakerId } from "../src/index.ts";
import { catalogueMatches } from "../src/data/tagSearch.ts";
import { isSpacecraft } from "./craftKind.ts";
import { isListed } from "./listed.ts";

/** Real rockets, real spacecraft, real stations, or the SPX fleet. */
export type PickerKind = "rocket" | "craft" | "station" | "fleet";

/** Card is concept A (the strip inside the Card window). Browser is concept B. Grid is concept C. */
export type PickerLayout = "card" | "browser" | "grid";

export interface PickerCraft {
  rocket: string;
  variant: string;
  name: string;
  variantName: string;
  kind: PickerKind;
  family: MakerId;
  familyName: string;
  fact: string;
}

const KINDS: readonly PickerKind[] = ["rocket", "craft", "station", "fleet"];

/**
 * Reads the layout attribute. `strip` is Card. Browser is the default for unrecognized values.
 * @param raw The attribute or the address value.
 */
export function parseLayout(raw: string | null | undefined): PickerLayout {
  const value = (raw ?? "").trim().toLowerCase();
  if (value === "card" || value === "strip") return "card";
  if (value === "grid") return "grid";
  return "browser";
}

/** Which column a listed craft belongs in. A probe, a telescope or a crewed craft is a spacecraft. Sites and the stations sit with the stations. The fleet is its own column. */
export function pickerKind(id: string): PickerKind {
  const maker = ROCKETS[id]?.maker;
  if (maker === "fleet" || id.startsWith("fleet-")) return "fleet";
  if (isSpacecraft(id)) return "craft";
  if (maker === "sites" || maker === "cruise-ships" || id === "iss" || id === "tiangong" || id === "skylab" || id === "mir" || id === "tiangong-1") return "station";
  return "rocket";
}

/** One row per listed craft, at its default variant, in catalogue order. */
export function pickerCatalogue(choices?: readonly { rocket: string; variant: string }[]): PickerCraft[] {
  if (choices) return choices.map(({ rocket, variant }) => pickerRow(rocket, variant));
  return Object.values(ROCKETS).filter((rocket) => rocket.status === "built" && isListed(rocket.id)).map((rocket) => pickerRow(rocket.id, rocket.defaultVariant));
}

export class PickerModel {
  rows = pickerCatalogue();
  rocket = "starship";
  variant = "v3";
  search = "";
  kind: PickerKind | "all" = "rocket";
  family: MakerId | "all" = "all";

  choose(rocket: string, variant: string): void {
    if (this.rocket !== rocket) {
      const row = this.rows.find((one) => one.rocket === rocket);
      if (row) this.kind = row.kind;
      this.family = "all";
    }
    this.rocket = rocket;
    this.variant = variant;
  }

  get current(): PickerCraft | undefined {
    return this.rows.find((one) => one.rocket === this.rocket);
  }
}

function pickerRow(id: string, model: string): PickerCraft {
  const rocket = ROCKETS[id];
  const variant = variantOf(id, model);
  return {
    rocket: rocket.id,
    variant: model,
    name: rocket.name,
    variantName: variant?.name ?? model,
    kind: pickerKind(rocket.id),
    family: rocket.maker,
    familyName: MAKERS[rocket.maker],
    fact: figureWords(variant?.facts.height, " m"),
  };
}

/**
 * The rows a kind, a family and a search leave.
 * @param rows The catalogue.
 * @param query Kind `all` is every kind. Family `all` is every family. Search matches names and tags.
 */
export function filterCraft(rows: readonly PickerCraft[], query: { kind: PickerKind | "all"; family: MakerId | "all"; search: string }): PickerCraft[] {
  const selected = rows.filter((row) => {
    if (query.kind !== "all" && row.kind !== query.kind) return false;
    if (query.family !== "all" && row.family !== query.family) return false;
    return true;
  });
  return catalogueMatches(selected, query.search, (row) => ({
    words: [row.name, row.variantName, row.familyName, row.rocket],
    tags: ROCKETS[row.rocket]?.tags ?? [],
  }));
}

/** Families that still have a craft under the kind, in catalogue order. */
export function familiesOf(rows: readonly PickerCraft[], kind: PickerKind | "all"): MakerId[] {
  const seen: MakerId[] = [];
  for (const row of rows) {
    if (kind !== "all" && row.kind !== kind) continue;
    if (!seen.includes(row.family)) seen.push(row.family);
  }
  return seen;
}

/** The four kinds, in the order the column lists them. */
export function pickerKinds(): readonly PickerKind[] {
  return KINDS;
}
