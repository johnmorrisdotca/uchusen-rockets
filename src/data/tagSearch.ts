import { TAGS, type RocketTagId } from "./tags.ts";

function normalize(text: string): string {
  return text.normalize("NFKC").toLowerCase()
    .normalize("NFD").replace(/(\p{Script=Latin})\p{M}+/gu, "$1").normalize("NFC")
    .replace(/[’‘]/g, "'").replace(/[\p{Dash_Punctuation}\s]+/gu, " ").trim();
}

const tagTerms = new Map(TAGS.map((tag) => [
  tag.id,
  [tag.id, tag.en, tag.ja, tag.fr, tag.reading, ...Object.values(tag.search).flat()].map(normalize),
]));

function matchRank(query: string, words: readonly string[], tags: readonly RocketTagId[]): number {
  const names = words.map(normalize);
  if (names.includes(query)) return 0;
  const text = names.join(" ");
  if (text.includes(query)) return 1;
  const terms = tags.flatMap((tag) => tagTerms.get(tag) ?? []);
  if (terms.includes(query)) return 2;
  if (query.split(" ").every((word) => text.includes(word) || terms.some((term) => term.includes(word)))) return 3;
  return Infinity;
}

/** Shared text matching for the public catalogue and the ship picker. */
export function catalogueMatches<T>(
  rows: readonly T[],
  query: string,
  describe: (row: T) => { words: readonly string[]; tags: readonly RocketTagId[] },
): T[] {
  const normalized = normalize(query);
  if (normalized === "") return [...rows];
  return rows.map((row) => {
    const { words, tags } = describe(row);
    return { row, rank: matchRank(normalized, words, tags) };
  }).filter(({ rank }) => rank !== Infinity).sort((a, b) => a.rank - b.rank).map(({ row }) => row);
}

export function hasTag(tags: readonly RocketTagId[], filter?: RocketTagId | readonly RocketTagId[]): boolean {
  return filter === undefined || (typeof filter === "string" ? tags.includes(filter) : filter.some((id) => tags.includes(id)));
}
