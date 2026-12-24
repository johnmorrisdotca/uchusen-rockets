import { MAKERS, type MakerId } from "./data/makers.ts";
import { catalogueMatches, hasTag } from "./data/tagSearch.ts";
import { TAGS, type RocketTagId } from "./data/tags.ts";
import { PART_ENTRIES } from "./model/registry.ts";
import { ROCKETS, type RocketEntry, type TaggedVariant } from "./rockets.ts";

/**
 * Select a maker and any of the given model tags.
 *
 * @example
 * ```ts
 * import { findRockets, type RocketFilters } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const filters: RocketFilters = { maker: "nasa", tag: ["probe", "space-telescope"] };
 * console.log(findRockets("", filters).map(({ name }) => name));
 * ```
 */
export interface RocketFilters {
  readonly maker?: MakerId;
  readonly tag?: RocketTagId | readonly RocketTagId[];
}

// read at each call, so a craft added later is found too
const rockets = () => Object.values(ROCKETS);

/**
 * Find model families by name, ID, maker or kind, in English, Japanese or French.
 *
 * @param query Search text. Omit it to list all matching families.
 * @param filters Optional maker and tag selectors. A list of tags matches any member.
 * @returns Matching families. Exact names and IDs come first.
 * @example
 * ```ts
 * import { findRockets } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(findRockets("recovery ships").map((rocket) => rocket.id));
 * ```
 */
export function findRockets(query = "", filters: RocketFilters = {}): RocketEntry[] {
  return catalogueMatches(rockets().filter((rocket) =>
    (filters.maker === undefined || rocket.maker === filters.maker) && hasTag(rocket.tags, filters.tag)
  ), query, (rocket) => ({
    words: [rocket.name, rocket.id, MAKERS[rocket.maker], ...rocket.variants.flatMap((variant) => [variant.name, variant.id])],
    tags: rocket.tags,
  }));
}

/** Every variant, each family's default first. */
function representativeVariants(): { rocket: RocketEntry; variant: TaggedVariant }[] {
  const variants = rockets().flatMap((rocket) => rocket.variants.map((variant) => ({ rocket, variant })));
  return [
    ...variants.filter(({ rocket, variant }) => variant.id === rocket.defaultVariant),
    ...variants.filter(({ rocket, variant }) => variant.id !== rocket.defaultVariant),
  ];
}

/**
 * Find individual model variants, with equally ranked default variants first.
 *
 * @param query Search text. Omit it to list all matching variants.
 * @param filters Optional maker and tag selectors.
 * @returns Matching variants and the family each belongs to.
 * @example
 * ```ts
 * import { findRocketVariants } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(findRocketVariants("recovery ships").map(({ variant }) => variant.name));
 * ```
 */
export function findRocketVariants(query = "", filters: RocketFilters = {}): { rocket: RocketEntry; variant: TaggedVariant }[] {
  return catalogueMatches(representativeVariants().filter(({ rocket, variant }) =>
    (filters.maker === undefined || rocket.maker === filters.maker) && hasTag(variant.tags, filters.tag)
  ), query, ({ rocket, variant }) => ({
    words: [variant.name, variant.id, rocket.name, rocket.id, MAKERS[rocket.maker]],
    tags: variant.tags,
  }));
}

/**
 * Find parts by name, ID or kind.
 *
 * @param query Search text. Omit it to list all matching parts.
 * @param filters Optional owning rocket ID and tags. A list of tags matches any member.
 * @returns Matching part entries. Exact names and IDs come first.
 * @example
 * ```ts
 * import { findParts } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(findParts("engine", { rocket: "starship" }).map(({ record }) => record.name));
 * ```
 */
export function findParts(
  query = "",
  filters: { rocket?: string; tag?: RocketTagId | readonly RocketTagId[] } = {},
): (typeof PART_ENTRIES)[number][] {
  return catalogueMatches(PART_ENTRIES.filter(({ record }) =>
    (filters.rocket === undefined || record.rocket === filters.rocket) && hasTag(record.tags, filters.tag)
  ), query, ({ record }) => ({
    words: [record.name, record.id, record.rocket],
    tags: record.tags,
  }));
}

/**
 * Count the tags on families returned by the same query and filters as `findRockets`.
 *
 * @param query Search text.
 * @param filters Optional maker and tag selectors.
 * @returns A count for every tag, including zeros. Each family contributes once to each of its tags.
 * @example
 * ```ts
 * import { rocketFacets } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(rocketFacets("recovery ships").tags["recovery-ship"]);
 * ```
 */
export function rocketFacets(query = "", filters: RocketFilters = {}): { tags: Readonly<Record<RocketTagId, number>> } {
  const tags = Object.fromEntries(TAGS.map((tag) => [tag.id, 0])) as Record<RocketTagId, number>;
  for (const rocket of findRockets(query, filters)) {
    for (const tag of rocket.tags) tags[tag]++;
  }
  return { tags };
}
