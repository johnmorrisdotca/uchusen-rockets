// Japanese names for what stands in a lineup. Only names this package already uses elsewhere (the launch page's, the kids' sheets', the ships' own with their readings); anything without one keeps its English name. Pure.
// A zero-width space marks where a long name may break onto the next line.

const ROCKETS_JA: Readonly<Record<string, string>> = {
  "starship:v1-flight1": "スター\u200bシップ V1\u200b（初飛行）",
  "starship:v1": "スター\u200bシップ V1",
  "starship:v2": "スター\u200bシップ V2",
  "starship:v3": "スター\u200bシップ V3",
  "starship:v4": "スター\u200bシップ V4\u200b（計画中）",
  "falcon-9:v1.0": "ファルコン9 v1.0",
  "falcon-9:v1.0-dragon": "ファルコン9 v1.0\u200b（ドラゴン1搭載）",
  "falcon-9:v1.1": "ファルコン9 v1.1",
  "falcon-9:ft": "ファルコン9 \u200bフルスラスト",
  "falcon-9:block-5": "ファルコン9 ブロック5",
  "falcon-9:block-5-dragon-2": "ファルコン9 ブロック5\u200b（ドラゴン2搭載）",
  "falcon-heavy:falcon-heavy": "ファルコン\u200bヘビー",
  "falcon-1:falcon-1": "ファルコン1",
  "falcon-1:falcon-1e": "ファルコン1e\u200b（未飛行）",
  "saturn-v:saturn-v": "サターンV",
  "saturn-ib:skylab": "サターンIB",
  "space-shuttle:stack": "スペース\u200bシャトル",
  "sls:block-1": "SLS",
  "new-glenn:7x2": "ニュー\u200bグレン",
  "electron:electron": "エレクトロン",
  "ariane-5:eca": "アリアン5 ECA",
  "ariane-5:es": "アリアン5 ES",
  "ariane-6:a62": "アリアン6 A62",
  "ariane-6:a64": "アリアン6 A64",
  "atlas-v:401": "アトラスV 401",
  "delta-iv-heavy:heavy": "デルタIV\u200bヘビー",
  "delta-ii:7925-95": "デルタII",
  "long-march-5:cz-5": "長征5号",
  "long-march-2f:cz-2f": "長征2号F",
  "proton:breeze-m": "プロトンM",
  "vega-c:vega-c": "ベガC",
  "antares:230": "アンタレス",
  "pegasus:pegasus-xl": "ペガサス",
  "soyuz:soyuz-2": "ソユーズ2",
  "soyuz:soyuz-fg": "ソユーズFG\u200b（有人）",
  "dragon:dragon-1": "ドラゴン1",
  "dragon:dragon-2": "ドラゴン2\u200b（クルードラゴン）",
  "dragon:cargo-dragon-2": "カーゴ\u200bドラゴン2",
  "grasshopper:grasshopper": "グラス\u200bホッパー\u200b（試験機）",
  "vulcan-centaur:vc2s": "ヴァルカン VC2S",
  "new-shepard:new-shepard": "ニュー\u200bシェパード",
  "new-shepard:landed": "ニュー\u200bシェパードの\u200bブースター\u200b（着陸後）",
  "titan-ii-glv:glv": "タイタンII GLV",
  "atlas-lv-3b:mercury": "アトラス LV-3B\u200b（マーキュリー搭載）",
  "jupiter-c:jupiter-c": "ジュピターC",
  "mercury-redstone:redstone": "マーキュリー・\u200bレッドストーン",
  "vostok-k:vostok-k": "ボストークK",
  "energia:energia": "エネルギア",
  "energia:buran": "エネルギア\u200b（ブラン搭載）",
  "long-march-3b:3b-e": "長征3号B/E",
  "firefly-alpha:alpha": "ファイアフライ・\u200bアルファ",
  "neutron:neutron": "ニュートロン",
  "tiangong:tiangong": "天宮",
  "shenzhou:shenzhou": "神舟",
  "tianzhou:tianzhou": "天舟",
  "change-5:change-5": "嫦娥5号",
  "iss:iss": "国際宇宙\u200bステーション",
};

/** A ship's kanji with the reading recorded for it; Kyotori has no kana, so it keeps the Latin letters. */
const SHIPS_JA: Readonly<Record<string, string>> = { 花房: "はなぶさ", 鏡鳥: "Kyotori", 宮本: "みやもと", 有明: "ありあけ", 加美鳴: "かみなり", 笑明: "えみあけ", 羅馬龍: "ローマりゅう" };

/** The real craft lying beside the fleet, which the lineup names itself. */
export const REAL_JA: Readonly<Record<string, string>> = { "starship:v3": "スターシップとスーパーヘビー", "saturn-v:saturn-v": "サターンV", "sls:block-1": "SLS ブロック1", "iss:iss": "国際宇宙ステーション" };

/** The Japanese for a craft's `rocket:variant` key and English name, or the English name where the package has no Japanese one. */
export function japaneseName(key: string, name: string): string {
  if (Object.hasOwn(ROCKETS_JA, key)) return ROCKETS_JA[key];
  const ship = /^ISV (\S+) \S+?( class)?(?=,|$)/.exec(name);
  if (!ship || !Object.hasOwn(SHIPS_JA, ship[1])) return name;
  const rest = name.slice(ship[0].length).replace(/cutaway \/ 断面図|section view|cutaway/, "断面図").replace("first design", "初期設計").replace(/ship ([A-D])$/, "$1船").replace(/, /g, "、\u200b");
  return `ISV ${ship[1]}\u200b（${SHIPS_JA[ship[1]]}）${ship[2] ? "級" : ""}${rest}`;
}
