// What the kids' sheets say: the rockets they offer with their names, the three facts worked out from each rocket's sourced height and first flight, and the words of the sheets, in English, Japanese and French.
import { COMPARES } from "../build/lineup.ts";
import { variantOf } from "../rockets.ts";

export type Lang = "en" | "ja" | "fr";

/**
 * The rockets that have a sheet, each as `rocket:variant`: eleven that flew, from the smallest to the biggest, every one with a sourced height and first flight.
 *
 * @example
 * ```ts
 * import { KIDS_ROCKETS } from "@johnmorrisdotca/uchusen-rockets/sheets";
 *
 * console.log(KIDS_ROCKETS.length, KIDS_ROCKETS[0]);
 * ```
 */
export const KIDS_ROCKETS = ["electron:electron", "h3:22s", "soyuz:soyuz-2", "long-march-5:cz-5", "falcon-9:block-5", "ariane-6:a62", "space-shuttle:stack", "falcon-heavy:falcon-heavy", "sls:block-1", "saturn-v:saturn-v", "starship:v3"] as const;
/**
 * The name of a rocket that has a sheet: one of `KIDS_ROCKETS`.
 *
 * @example
 * ```ts
 * import { KIDS_ROCKETS, type KidsRocket } from "@johnmorrisdotca/uchusen-rockets/sheets";
 *
 * const rocket: KidsRocket = KIDS_ROCKETS[4];
 * console.log(rocket);
 * ```
 */
export type KidsRocket = (typeof KIDS_ROCKETS)[number];

/**
 * The kinds of sheet: `colouring` (the rocket to colour, lying across the page), `cutout` (the rocket to cut out and stand up) and `lineup` (rockets beside a person and a building, to one scale).
 *
 * @example
 * ```ts
 * import { KIDS_KINDS } from "@johnmorrisdotca/uchusen-rockets/sheets";
 *
 * console.log(KIDS_KINDS.join(", "));
 * ```
 */
export const KIDS_KINDS = ["colouring", "cutout", "lineup"] as const;
/**
 * The name of a kind of sheet: one of `KIDS_KINDS`.
 *
 * @example
 * ```ts
 * import { type KidsKind } from "@johnmorrisdotca/uchusen-rockets/sheets";
 *
 * const kind: KidsKind = "cutout";
 * console.log(kind);
 * ```
 */
export type KidsKind = (typeof KIDS_KINDS)[number];

/**
 * A value from outside as a rocket of the sheets: the first for anything else.
 *
 * @param value Anything.
 * @returns A name from `KIDS_ROCKETS`.
 * @example
 * ```ts
 * import { cleanKidsRocket } from "@johnmorrisdotca/uchusen-rockets/sheets";
 *
 * console.log(cleanKidsRocket("saturn-v:saturn-v"), cleanKidsRocket("<script>"));
 * ```
 */
export const cleanKidsRocket = (value: unknown): KidsRocket => ((KIDS_ROCKETS as readonly unknown[]).includes(value) ? (value as KidsRocket) : KIDS_ROCKETS[0]);

/**
 * A value from outside as a kind of sheet: `colouring` for anything else.
 *
 * @param value Anything.
 * @returns A name from `KIDS_KINDS`.
 * @example
 * ```ts
 * import { cleanKidsKind } from "@johnmorrisdotca/uchusen-rockets/sheets";
 *
 * console.log(cleanKidsKind("lineup"), cleanKidsKind("poster"));
 * ```
 */
export const cleanKidsKind = (value: unknown): KidsKind => ((KIDS_KINDS as readonly unknown[]).includes(value) ? (value as KidsKind) : "colouring");

const NAMES: Readonly<Record<KidsRocket, { en: string; ja: string; fr: string }>> = {
  "electron:electron": { en: "Electron", ja: "エレクトロン", fr: "Electron" },
  "h3:22s": { en: "H3", ja: "H3", fr: "H3" },
  "soyuz:soyuz-2": { en: "Soyuz", ja: "ソユーズ", fr: "Soyouz" },
  "long-march-5:cz-5": { en: "Long March 5", ja: "ちょうせい5ごう（長征5号）", fr: "Longue Marche 5" },
  "falcon-9:block-5": { en: "Falcon 9", ja: "ファルコン9", fr: "Falcon 9" },
  "ariane-6:a62": { en: "Ariane 6", ja: "アリアン6", fr: "Ariane 6" },
  "space-shuttle:stack": { en: "Space Shuttle", ja: "スペースシャトル", fr: "Navette spatiale" },
  "falcon-heavy:falcon-heavy": { en: "Falcon Heavy", ja: "ファルコンヘビー", fr: "Falcon Heavy" },
  "sls:block-1": { en: "SLS", ja: "SLS", fr: "SLS" },
  "saturn-v:saturn-v": { en: "Saturn V", ja: "サターンV", fr: "Saturn V" },
  "starship:v3": { en: "Starship", ja: "スターシップ", fr: "Starship" },
};

/**
 * A rocket's name for a child, in English, Japanese or French.
 *
 * @param key A name from `KIDS_ROCKETS`.
 * @param lang `en`, `ja` or `fr`.
 * @returns The name.
 * @example
 * ```ts
 * import { kidsRocketName } from "@johnmorrisdotca/uchusen-rockets/sheets";
 *
 * console.log(kidsRocketName("long-march-5:cz-5", "ja"));
 * ```
 */
export const kidsRocketName = (key: KidsRocket, lang: Lang = "en"): string => NAMES[cleanKidsRocket(key)][lang === "ja" || lang === "fr" ? lang : "en"];

/** The name alone, as it is said: a Japanese name's reading without its kanji. */
export const kidsRocketSay = (key: KidsRocket, lang: Lang): string => (lang === "ja" ? kidsRocketName(key, lang).replace(/（.*）/, "") : kidsRocketName(key, lang));

/** The sourced height of a rocket's variant in metres; it throws for a rocket whose height has no source, so a sheet never draws a figure it cannot name. */
export function kidsHeight(key: KidsRocket): number {
  const [rocket, variant] = key.split(":");
  const value = variantOf(rocket, variant)?.facts.height.value;
  if (typeof value !== "number") throw new Error(`${key} has no sourced height`);
  return value;
}

/** The year of a rocket's variant's first flight, from its sourced date; null where there is none. */
export function kidsFirstFlight(key: KidsRocket): number | null {
  const [rocket, variant] = key.split(":");
  const when = variantOf(rocket, variant)?.firstFlight.value;
  const year = typeof when === "string" ? Number(/^\d{4}/.exec(when)?.[0]) : Number.NaN;
  return Number.isFinite(year) ? year : null;
}

const round = (n: number, places: number): number => Math.round(n * 10 ** places) / 10 ** places;
/** A number as words for a child: one decimal below 10, whole above. */
const times = (n: number): string => (n >= 10 ? Math.round(n).toString() : round(n, 1).toString());

/** A number as a sheet writes it: French puts a comma where English and Japanese put a point. */
export const kidsNumber = (value: number | string, lang: Lang): string => (lang === "fr" ? String(value).replace(".", ",") : String(value));

/** How many people of the line-up's person (1.8 m) and how many of its building (30 m) a height is. */
export const peopleHigh = (metres: number): number => Math.round(metres / COMPARES.person.height);
export const buildingsHigh = (metres: number): number => metres / COMPARES.building.height;

/**
 * The three facts on a rocket's colouring sheet, in plain words, worked out from the rocket's sourced height and first flight: how tall it is and how many people that is, how it compares with a ten-storey building, and the year it first flew.
 *
 * @param key A name from `KIDS_ROCKETS`.
 * @param lang `en`, `ja` or `fr`.
 * @returns Three short sentences.
 * @example
 * ```ts
 * import { kidsFacts } from "@johnmorrisdotca/uchusen-rockets/sheets";
 *
 * console.log(kidsFacts("saturn-v:saturn-v", "en"));
 * ```
 */
export function kidsFacts(key: KidsRocket, lang: Lang = "en"): string[] {
  const id = cleanKidsRocket(key);
  const h = kidsHeight(id);
  const year = kidsFirstFlight(id);
  const buildings = buildingsHigh(h);
  const ja = lang === "ja";
  const fr = lang === "fr";
  const tall = ja
    ? `たかさは ${h}m。ひと ${peopleHigh(h)}にんぶんの たかさ。`
    : fr
      ? `${kidsNumber(h, lang)}\u00a0m de haut\u00a0: aussi haut que ${peopleHigh(h)} personnes empilées.`
      : `${h} m tall: as tall as ${peopleHigh(h)} people on top of each other.`;
  const building =
    buildings >= 1
      ? ja
        ? `10かいだての ビル（${COMPARES.building.height}m）の ${times(buildings)}ばいの たかさ。`
        : fr
          ? `${kidsNumber(times(buildings), lang)} fois la hauteur d’un immeuble de dix étages (${COMPARES.building.height}\u00a0m).`
          : `${times(buildings)} times as tall as a ten-storey building (${COMPARES.building.height} m).`
      : ja
        ? `10かいだての ビル（${COMPARES.building.height}m）より ひくい。`
        : fr
          ? `Un immeuble de dix étages (${COMPARES.building.height}\u00a0m) est plus haut.`
          : `A ten-storey building (${COMPARES.building.height} m) is taller.`;
  const first = ja ? `この がたの ロケットが はじめて とんだのは ${year}ねん。` : fr ? `Cette version a fait son premier vol en ${year}.` : `This version first flew in ${year}.`;
  const flew = year === null ? [] : [first];
  return [tall, building, ...flew];
}

/** The rockets of the line-up sheet, with the person and the building, by height from the shortest. */
export const LINEUP_ROCKETS = ["electron:electron", "space-shuttle:stack", "falcon-9:block-5", "sls:block-1", "saturn-v:saturn-v", "starship:v3"] as const satisfies readonly KidsRocket[];

/** The words on the sheets that are not a rocket's own. */
export const SAY = {
  en: {
    brand: "Space Program X",
    pack: "Uchusen Rockets",
    credits: "Heights from public sources, named in NOTICE.md. Drawn from numbers, not copied.",
    lineup: "Rockets to scale",
    colouring: "Colouring sheet",
    cutout: "Cut-out",
    person: "Person",
    building: "Building",
    steps: ["Colour it, then cut along the solid line.", "Fold the feet along the dashed line: one forward, one back.", "The real one is {h} m tall. This one is {c} cm."],
    tallest: "Tallest here: {name}, {h} m.",
    same: "{name} is as tall as {b} buildings or {p} people.",
  },
  ja: {
    brand: "Space Program X",
    pack: "宇宙船 Uchusen Rockets",
    credits: "ロケットの たかさは、だれでも みられる しりょうから。すうじを もとに かいた えで、うつして いません。",
    lineup: "おなじ ものさしで ならべた ロケット",
    colouring: "ぬりえ",
    cutout: "きりぬき",
    person: "ひと",
    building: "ビル",
    steps: ["いろを ぬってから、つながった せんで きってね。", "てんせんで あしを おってね。ひとつは まえへ、ひとつは うしろへ。", "ほんものの たかさは {h}m。この ロケットは {c}cm。"],
    tallest: "ここで いちばん たかいのは {name}。{h}m です。",
    same: "{name}は ビルの {b}ばい、ひと {p}にんぶんの たかさ。",
  },
  fr: {
    brand: "Space Program X",
    pack: "Uchusen Rockets",
    credits: "Les hauteurs viennent de sources publiques, citées dans NOTICE.md. Dessin tracé à partir de chiffres, sans rien copier.",
    lineup: "Fusées à la même échelle",
    colouring: "Feuille à colorier",
    cutout: "À découper",
    person: "Personne",
    building: "Immeuble",
    steps: ["Coloriez-la, puis découpez le long du trait plein.", "Pliez les pieds le long du trait pointillé\u00a0: un vers l’avant, un vers l’arrière.", "La vraie fusée mesure {h}\u00a0m de haut. Celle-ci fait {c}\u00a0cm."],
    tallest: "La fusée la plus haute\u00a0: {name}, {h}\u00a0m.",
    same: "{name} fait la hauteur de {b} immeubles ou de {p} personnes.",
  },
} as const;

/** A sheet's title: the rocket's name; for the cut-out the name and the kind; for the line-up its own. */
export function kidsTitle(kind: KidsKind, key: KidsRocket, lang: Lang): string {
  const words = SAY[lang === "ja" || lang === "fr" ? lang : "en"];
  if (kind === "lineup") return words.lineup;
  const name = kidsRocketName(key, lang);
  if (kind === "colouring") return name;
  return lang === "ja" ? `${name}の ${words.cutout}` : lang === "fr" ? `${words.cutout}\u00a0: ${name}` : `${words.cutout}: ${name}`;
}
