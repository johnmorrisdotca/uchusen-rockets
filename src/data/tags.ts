interface TagWords {
  readonly en: string;
  readonly ja: string;
  readonly fr: string;
  readonly reading: string;
  readonly search: Readonly<Record<"en" | "ja" | "fr", readonly string[]>>;
}

const vocabulary = [
  {
    id: "launch-vehicle", en: "Launch vehicle", ja: "打ち上げロケット", fr: "Lanceur", reading: "うちあげろけっと",
    search: { en: ["launch vehicles", "carrier rocket", "rocket", "rockets"], ja: ["打上げロケット", "うちあげロケット", "ロケット"], fr: ["lanceurs", "fusée de lancement", "fusée", "fusées"] },
  },
  {
    id: "booster", en: "Booster", ja: "ブースター", fr: "Propulseur d'appoint", reading: "ぶーすたー", parent: "part",
    search: { en: ["boosters", "first stage"], ja: ["第1段", "だいいちだん"], fr: ["propulseurs d'appoint", "premier étage"] },
  },
  {
    id: "upper-stage", en: "Upper stage", ja: "上段ロケット", fr: "Étage supérieur", reading: "じょうだんろけっと", parent: "part",
    search: { en: ["upper stages", "second stage"], ja: ["上段", "じょうだん", "第2段"], fr: ["étages supérieurs", "deuxième étage"] },
  },
  {
    id: "spacecraft", en: "Spacecraft", ja: "宇宙船", fr: "Vaisseau spatial", reading: "うちゅうせん",
    search: { en: ["space craft", "space vehicle"], ja: ["宇宙機", "うちゅうき", "uchuusen"], fr: ["vaisseaux spatiaux", "engin spatial"] },
  },
  {
    id: "crew-capsule", en: "Crew capsule", ja: "有人カプセル", fr: "Capsule habitée", reading: "ゆうじんかぷせる", parent: "spacecraft",
    search: { en: ["crew capsules", "crewed capsule", "manned capsule"], ja: ["乗員カプセル", "じょういんかぷせる"], fr: ["capsules habitées", "capsule avec équipage"] },
  },
  {
    id: "lander", en: "Lander", ja: "着陸船", fr: "Atterrisseur", reading: "ちゃくりくせん", parent: "spacecraft",
    search: { en: ["landers", "landing craft"], ja: ["着陸機", "ちゃくりくき"], fr: ["atterrisseurs", "engin d'atterrissage"] },
  },
  {
    id: "probe", en: "Probe", ja: "宇宙探査機", fr: "Sonde spatiale", reading: "うちゅうたんさき", parent: "spacecraft",
    search: { en: ["probes", "space probe", "space probes"], ja: ["探査機", "たんさき"], fr: ["sondes spatiales", "sonde"] },
  },
  {
    id: "satellite", en: "Satellite", ja: "人工衛星", fr: "Satellite", reading: "じんこうえいせい", parent: "spacecraft",
    search: { en: ["satellites", "artificial satellite"], ja: ["衛星", "えいせい"], fr: ["satellites", "satellite artificiel"] },
  },
  {
    id: "space-telescope", en: "Space telescope", ja: "宇宙望遠鏡", fr: "Télescope spatial", reading: "うちゅうぼうえんきょう", parent: "spacecraft",
    search: { en: ["space telescopes", "space observatory"], ja: ["宇宙観測望遠鏡", "うちゅうかんそくぼうえんきょう"], fr: ["télescopes spatiaux", "observatoire spatial"] },
  },
  {
    id: "space-station", en: "Space station", ja: "宇宙ステーション", fr: "Station spatiale", reading: "うちゅうすてーしょん", parent: "spacecraft",
    search: { en: ["space stations", "orbital station"], ja: ["軌道ステーション", "きどうすてーしょん"], fr: ["stations spatiales", "station orbitale"] },
  },
  {
    id: "ground-equipment", en: "Ground equipment", ja: "地上設備", fr: "Équipement au sol", reading: "ちじょうせつび",
    search: { en: ["ground support", "ground support equipment"], ja: ["地上支援設備", "ちじょうしえんせつび"], fr: ["équipements au sol", "installations au sol"] },
  },
  {
    id: "launch-tower", en: "Launch tower", ja: "発射塔", fr: "Tour de lancement", reading: "はっしゃとう", parent: "ground-equipment",
    search: { en: ["launch towers", "launch gantry"], ja: ["発射タワー", "はっしゃたわー"], fr: ["tours de lancement", "portique de lancement"] },
  },
  {
    id: "recovery-ship", en: "Recovery ship", ja: "回収船", fr: "Navire de récupération", reading: "かいしゅうせん",
    search: { en: ["recovery ships", "drone ship", "droneship", "landing barge"], ja: ["ロケット回収船", "どろーんせん", "ドローン船"], fr: ["navires de récupération", "barge de récupération"] },
  },
  {
    id: "fictional-ship", en: "Fictional ship", ja: "架空の宇宙船", fr: "Vaisseau spatial fictif", reading: "かくうのうちゅうせん", parent: "spacecraft",
    search: { en: ["fictional ships", "fictional spacecraft", "science fiction spacecraft"], ja: ["SFの宇宙船", "えすえふのうちゅうせん"], fr: ["vaisseaux spatiaux fictifs", "vaisseau de science-fiction"] },
  },
  {
    id: "shuttle", en: "Shuttle", ja: "スペースシャトル", fr: "Navette spatiale", reading: "すぺーすしゃとる", parent: "spacecraft",
    search: { en: ["shuttles", "space shuttle", "orbiter"], ja: ["シャトル", "しゃとる"], fr: ["navettes spatiales", "orbiteur"] },
  },
  {
    id: "engine", en: "Engine", ja: "エンジン", fr: "Moteur", reading: "えんじん", parent: "part",
    search: { en: ["engines", "rocket engine", "thruster"], ja: ["ロケットエンジン", "ろけっとえんじん", "推進器", "すいしんき"], fr: ["moteurs", "moteur-fusée", "propulseur"] },
  },
  {
    id: "habitat", en: "Habitat", ja: "居住区", fr: "Module d'habitation", reading: "きょじゅうく", parent: "part",
    search: { en: ["habitats", "habitation module", "living quarters"], ja: ["居住モジュール", "きょじゅうもじゅーる"], fr: ["modules d'habitation", "habitat spatial"] },
  },
  {
    id: "cargo-module", en: "Cargo module", ja: "貨物モジュール", fr: "Module de fret", reading: "かもつもじゅーる", parent: "part",
    search: { en: ["cargo modules", "cargo pod", "cargo container"], ja: ["貨物室", "かもつしつ"], fr: ["modules de fret", "conteneur de fret"] },
  },
  {
    id: "part", en: "Part", ja: "部品", fr: "Pièce", reading: "ぶひん",
    search: { en: ["parts", "component", "components"], ja: ["構成部品", "こうせいぶひん"], fr: ["pièces", "composant", "composants"] },
  },
  {
    id: "payload", en: "Payload", ja: "積み荷", fr: "Charge utile", reading: "つみに",
    search: { en: ["payloads", "launch payload"], ja: ["ペイロード", "ぺいろーど", "搭載物", "とうさいぶつ"], fr: ["charges utiles", "charge embarquée"] },
  },
] as const satisfies readonly (TagWords & { readonly id: string; readonly parent?: string })[];

/**
 * A stable ID used in the model catalogue's tags.
 *
 * @example
 * ```ts
 * import { findRockets, type RocketTagId } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const id: RocketTagId = "space-telescope";
 * console.log(findRockets("", { tag: id }).length);
 * ```
 */
export type RocketTagId = (typeof vocabulary)[number]["id"];

/**
 * One kind in the rocket catalogue, with its labels, reading and search words.
 *
 * @example
 * ```ts
 * import { TAGS, type RocketTag } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const tag: RocketTag | undefined = TAGS.find(({ id }) => id === "recovery-ship");
 * console.log(tag?.en, tag?.ja, tag?.fr);
 * ```
 */
export interface RocketTag extends TagWords {
  readonly id: RocketTagId;
  readonly parent?: RocketTagId;
}

/**
 * The catalogue's vocabulary in English, Japanese and French.
 *
 * @example
 * ```ts
 * import { TAGS } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(TAGS.map(({ id, en }) => [id, en]));
 * ```
 */
export const TAGS: readonly RocketTag[] = vocabulary;

const byId = new Map(TAGS.map((tag) => [tag.id, tag]));

/** Return the supplied IDs and all of their parents, once each, in ID order. */
export function expandTags(ids: Iterable<RocketTagId>): readonly RocketTagId[] {
  const tags = new Set<RocketTagId>();
  for (const tag of ids) {
    let id: RocketTagId | undefined = tag;
    while (id !== undefined && !tags.has(id)) {
      tags.add(id);
      id = byId.get(id)?.parent;
    }
  }
  return [...tags].sort();
}
