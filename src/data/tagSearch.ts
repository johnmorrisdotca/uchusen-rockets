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

const LATIN = /^[\p{Script=Latin}\p{N}' ]+$/u;

// Latin text matches from the start of a word. Japanese has no spaces, so it matches anywhere.
function startsWord(text: string, query: string): boolean {
  return LATIN.test(query) ? ` ${text}`.includes(` ${query}`) : text.includes(query);
}

// One short word, or one kanji, has to be a whole tag term: inside a term it is another word.
function findsTerm(term: string, query: string): boolean {
  return term === query || (query.length > (LATIN.test(query) ? 3 : 1) && startsWord(term, query));
}

// The words of a longer query must split into words of the record's names and whole tag terms, not one word from each of two terms.
function covers(words: readonly string[], text: string, terms: readonly string[]): boolean {
  if (words.length === 0) return true;
  for (let end = words.length; end > 0; end--) {
    if (terms.includes(words.slice(0, end).join(" ")) && covers(words.slice(end), text, terms)) return true;
  }
  return startsWord(text, words[0]!) && covers(words.slice(1), text, terms);
}

function matchRank(query: string, words: readonly string[], tags: readonly RocketTagId[]): number {
  const names = words.map(normalize);
  if (names.includes(query)) return 0;
  const text = names.join(" ");
  if (startsWord(text, query)) return 1;
  const terms = tags.flatMap((tag) => tagTerms.get(tag) ?? []);
  if (terms.includes(query)) return 2;
  return terms.some((term) => findsTerm(term, query)) || covers(query.split(" "), text, terms) ? 3 : Infinity;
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
