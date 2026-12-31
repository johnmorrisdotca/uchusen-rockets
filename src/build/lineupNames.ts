// The names of what stands in a lineup, in English and Japanese. A ship's own name keeps its reading, and a name with no entry stays as it is. Pure.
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
  "starship:2019": "スター\u200bシップ\u200b（2019年の設計案の模型）",
  "falcon-heavy:test-flight": "ファルコン\u200bヘビー試験飛行\u200b（ロードスター搭載）",
  "falcon-heavy:test-flight-second-generation": "ファルコン\u200bヘビー試験飛行\u200b（2代目ロードスター搭載、未飛行）",
  "falcon-heavy:test-flight-second-generation-2": "ファルコン\u200bヘビー試験飛行\u200b（2代目ロードスターの別モデル搭載、未飛行）",
  "dragon:crew-dragon-inside": "クルー\u200bドラゴン内部\u200b（断面図）",
  "space-shuttle:discovery": "スペース\u200bシャトル \u200bディスカバリー OV-103\u200b（展示中の機体をスキャン）",
  "lunar-module:lunar-module": "アポロ\u200b月着陸船",
  "apollo-soyuz:apollo-soyuz": "アポロとソユーズ\u200b（ドッキング）",
  "gemini:gemini": "ジェミニ\u200b宇宙船",
  "mercury:friendship-7": "マーキュリー\u200b宇宙船\u200bフレンドシップ7",
  "hubble:hubble": "ハッブル\u200b宇宙望遠鏡",
  "roadster:first-generation": "ロードスター\u200b（初代、宇宙にある車）",
  "roadster:second-generation": "ロードスター\u200b（2代目、未飛行）",
  "roadster:second-generation-2": "ロードスター\u200b（2代目の別モデル）",
  "voyager:voyager": "ボイジャー",
  "juno:juno": "ジュノー",
  "jwst:jwst": "ジェイムズ・\u200bウェッブ\u200b宇宙望遠鏡",
  "roman:roman": "ナンシー・\u200bグレース・\u200bローマン\u200b宇宙望遠鏡",
  "parker-solar-probe:parker-solar-probe": "パーカー・\u200bソーラー・\u200bプローブ",
  "cassini:cassini": "カッシーニ",
  "galileo:galileo": "ガリレオ",
  "pioneer:pioneer": "パイオニア",
  "new-horizons:new-horizons": "ニュー・\u200bホライズンズ",
  "europa-clipper:europa-clipper": "エウロパ・\u200bクリッパー",
  "viking-lander:viking-lander": "バイキング\u200b着陸機",
  "crawler:crawler": "クローラー\u200b（ロケット運搬車）",
  "agena:agena": "アジェナ\u200b標的機",
  "freedom-7:freedom-7": "フリーダム7",
  "starlink:f9-1": "スター\u200bリンク F9-1",
  "starlink:f9-2": "スター\u200bリンク F9-2",
  "starlink:v3": "スター\u200bリンク V3",
  "starlink:v3-stowed": "スター\u200bリンク V3\u200b（翼を畳んだ状態）",
  "explorer-1:explorer-1": "エクスプローラー1号",
  "vanguard-1:vanguard-1": "ヴァンガード1号",
  "skylab:skylab": "スカイラブ",
  "mir:mir": "ミール",
  "tiangong-1:tiangong-1": "天宮1号",
  "orion:orion": "オリオン\u200b（欧州サービスモジュール付き）",
  "starliner:starliner": "スター\u200bライナー",
  "soyuz-ms:soyuz-ms": "ソユーズMS",
  "progress-ms:progress-ms": "プログレスMS",
  "htv:htv": "こうのとり\u200b（HTV）",
  "htv-x:htv-x": "新型補給機\u200bHTV-X",
  "atv:atv": "欧州補給機\u200bATV",
  "cygnus:cygnus": "シグナス\u200b（拡張型）",
  "dream-chaser:dream-chaser": "ドリーム\u200bチェイサー",
  "x-37b:x-37b": "無人宇宙往還機\u200bX-37B",
  "buran:buran": "ブラン",
  "surveyor:surveyor": "サーベイヤー",
  "luna-9:luna-9": "ルナ9号\u200b（月面で開いた状態）",
  "luna-9:flight": "ルナ9号\u200b（飛行中）",
  "lunokhod-1:lunokhod-1": "ルノホート1号",
  "lunokhod-1:luna-17": "ルナ17号に載った\u200bルノホート1号",
  "vikram:vikram": "ヴィクラム\u200b（チャンドラヤーン3号）",
  "slim:slim": "小型月着陸実証機\u200bSLIM",
  "blue-moon-mark-1:blue-moon-mark-1": "ブルー\u200bムーン・\u200bマーク1",
  "starship-hls:starship-hls": "スター\u200bシップ HLS\u200b（月着陸船）",
  "sputnik-1:sputnik-1": "スプートニク1号",
  "droneship:ocisly": "ドローン船 \u200bOf Course I Still Love You",
  "droneship:jrti": "ドローン船 \u200bJust Read the Instructions",
  "droneship:asog": "ドローン船 \u200bA Shortfall of Gravitas",
  "droneship:jrti-2015": "ドローン船 \u200bJust Read the Instructions\u200b（2015年）",
  "droneship:jacklyn": "ドローン船 \u200bJacklyn",
  "droneship:roi": "ドローン船 \u200bReturn On Investment",
  "recovery-ship:bob": "回収船 \u200bBob",
  "recovery-ship:doug": "回収船 \u200bDoug",
  "recovery-ship:shannon": "回収船 \u200bShannon",
  "recovery-ship:megan": "回収船 \u200bMegan",
  "recovery-ship:ms-tree": "回収船 \u200bMs. Tree",
  "recovery-ship:ms-chief": "回収船 \u200bMs. Chief",
  "recovery-ship:youll-thank-me-later": "回収船 \u200bYou'll Thank Me Later",
  "recovery-ship:liberty-star": "回収船 \u200bLiberty Star",
  "recovery-ship:freedom-star": "回収船 \u200bFreedom Star",
  "recovery-ship:harvey-stone": "回収船 \u200bHarvey Stone",
  "cruise-ship:icon-of-the-seas": "クルーズ船 \u200bIcon of the Seas",
  "cruise-ship:star-of-the-seas": "クルーズ船 \u200bStar of the Seas",
  "cruise-ship:legend-of-the-seas": "クルーズ船 \u200bLegend of the Seas",
  "china-recovery-ship:linghangzhe": "中国の回収船 \u200bLinghangzhe",
  "china-recovery-ship:xingji-guihang": "中国の回収船 \u200bXingji Guihang",
  "china-recovery-ship:tianju": "中国の回収船 \u200bTianju",
  "landing-zone:lz-1": "着陸場 LZ-1\u200b（ケープ\u200bカナベラル）",
  "landing-zone:lz-2": "着陸場 LZ-2\u200b（ケープ\u200bカナベラル）",
  "landing-zone:lz-4": "着陸場 LZ-4\u200b（ヴァンデンバーグ）",
  "landing-zone:lz-40": "着陸場 LZ-40\u200b（ケープ\u200bカナベラル）",
  "launch-tower:tower": "発射塔と\u200b発射台",
  "launch-tower:stack": "発射塔\u200b（発射台にブロック3を搭載）",
  "launch-tower:catch": "発射塔\u200b（スーパーヘビーをキャッチ）",
  "starbase:launch-site": "スターベースの\u200b発射場",
  "starbase:build-site": "スターベースの\u200b製造拠点",
  "starbase:city": "スターベース\u200b（発射場から製造拠点まで）",
  "fleet-atc:crew-shuttle": "ATC \u200b乗組員シャトル",
  "fleet-atc:cargo-tug": "ATC \u200b貨物タグボート",
  "fleet-atc:rescue-cutter": "ATC \u200b救難艇",
  "fleet-atc:survey-lander": "ATC \u200b探査着陸機",
  "fleet-atc:survey-drone": "ATC \u200b探査ドローン",
  "fleet-atc:eva-pod": "ATC \u200b船外作業ポッド",
  "fleet-docking:port-s": "ドッキングポート（S）",
  "fleet-docking:port-m": "ドッキングポート（M）",
  "fleet-docking:cradle-stage": "上段を係留する受け台",
  "fleet-docking:cradle-small": "小型機を係留する受け台",
  "fleet-docking:berth-arm": "係留アーム",
  "fleet-docking:transfer-coupling": "移送継手",
  "fleet-docking:docking-aids": "ドッキング支援装置",
  "fleet-drone:repair-drone": "SPX \u200b修理ドローン",
  "fleet-parasol:parasol": "ISV パラソル（仮称）、SPX-???（仮登録番号）",
  "fleet-parasol:parasol-stowed": "ISV パラソル（仮称）、SPX-???（仮登録番号）、放熱板を折りたたんだ状態",
  "fleet-parasol:parasol-separated": "ISV パラソル（仮称）、SPX-???（仮登録番号）、各モジュールを分離",
  "fleet-parasol:parasol-cutaway": "ISV パラソル（仮称）、SPX-???（仮登録番号）、乗員区画の断面",
};

/** A ship's kanji with the reading recorded for it; Kyotori has no kana, so it keeps the Latin letters. */
const SHIPS_JA: Readonly<Record<string, string>> = { 花房: "はなぶさ", 鏡鳥: "Kyotori", 宮本: "みやもと", 有明: "ありあけ", 加美鳴: "かみなり", 笑明: "えみあけ", 羅馬龍: "ローマりゅう" };

/** What an SPX ship's name says after its registry. */
const FORMS_JA: Readonly<Record<string, string>> = { "rings reversed": "リングの\u200b順番が逆", "wings flared": "翼を\u200b半分広げた状態", "wings stowed": "翼を\u200b畳んだ状態", "ships apart": "2隻を\u200b切り離した状態", "four ships": "4隻を\u200b束ねた状態", "quarters cut open": "4区画の\u200b断面図", "radiators out": "放熱板を\u200b展開", "solar array out": "太陽電池を\u200b展開", "relief pod": "救援ポッド\u200b搭載", "no collar": "遮蔽環なし", "bird wing folded": "鳥の翼型の\u200b太陽電池\u200b（畳んだ状態）", "bird wing half open": "鳥の翼型の\u200b太陽電池\u200b（半分開いた状態）", "bird wing open": "鳥の翼型の\u200b太陽電池\u200b（開いた状態）", "umbrella stowed": "傘型\u200bアレイ\u200b（収納）", "umbrella half open": "傘型\u200bアレイ\u200b（半分開いた状態）", "umbrella open": "傘型\u200bアレイ\u200b（開いた状態）", "ring array": "リング型\u200bアレイ", "ring array stowed": "リング型\u200bアレイ\u200b（収納）", "ring array open": "リング型\u200bアレイ\u200b（開いた状態）", "fan array": "扇型\u200bアレイ", "fan array open": "扇型\u200bアレイ\u200b（開いた状態）", "umbrella array open": "傘型\u200bアレイ\u200b（開いた状態）", "blanket mast": "太陽電池シートを\u200b張る\u200bマスト", "roll-out array": "ロール式の\u200b太陽電池", "square sail": "四角い帆", "folding arrays open": "折りたたみ式の\u200b太陽電池を展開", "empty mounts": "受け台が\u200b空の状態", "ventral berth": "船の下側に\u200b係留", "port berth": "左舷側に\u200b係留", "section view": "断面図", "cutaway": "断面図", "cutaway / 断面図": "断面図", "first design": "初期設計", "ship A": "A船", "ship B": "B船", "ship C": "C船", "ship D": "D船" };

/** The real craft lying beside the fleet, which the lineup names itself. */
export const REAL_JA: Readonly<Record<string, string>> = { "starship:v3": "スターシップとスーパーヘビー", "saturn-v:saturn-v": "サターンV", "sls:block-1": "SLS ブロック1", "iss:iss": "国際宇宙ステーション" };

/** The Japanese for a craft's `rocket:variant` key and English name, or the English name where the package has no Japanese one. */
export function japaneseName(key: string, name: string): string {
  if (Object.hasOwn(ROCKETS_JA, key)) return ROCKETS_JA[key];
  const ship = /^ISV (\S+) \S+?( class)?(?=,|$)/.exec(name);
  if (!ship || !Object.hasOwn(SHIPS_JA, ship[1])) return name;
  // the registry, then each thing said of the ship, comma by comma
  const rest = name.slice(ship[0].length).split(", ").map((part) => (Object.hasOwn(FORMS_JA, part) ? FORMS_JA[part] : part)).join("、\u200b");
  return `ISV ${ship[1]}\u200b（${SHIPS_JA[ship[1]]}）${ship[2] ? "級" : ""}${rest}`;
}

/** The English for a craft whose own name does not say what it is. */
const NAMES_EN: Readonly<Record<string, string>> = {
  "fleet-parasol:parasol": "ISV Parasol (placeholder), SPX-??? (placeholder)",
  "fleet-parasol:parasol-stowed": "ISV Parasol (placeholder), SPX-??? (placeholder), fins folded",
  "fleet-parasol:parasol-separated": "ISV Parasol (placeholder), SPX-??? (placeholder), modules separated",
  "fleet-parasol:parasol-cutaway": "ISV Parasol (placeholder), SPX-??? (placeholder), crew cutaway",
  "starship:v1-flight1": "Starship Block 1, first flight (Ship 24, Booster 7)",
  "starship:v1": "Starship Block 1 with the vented ring (V1)",
  "starship:v2": "Starship Block 2 (V2)",
  "starship:v3": "Starship Block 3 (V3)",
  "starship:v4": "Starship Block 4 (V4), announced",
  "starship:2019": "Starship 2019 design (artist's model)",
  "falcon-heavy:test-flight": "Falcon Heavy test flight, with the Roadster",
  "falcon-heavy:test-flight-second-generation": "Falcon Heavy test flight, with the second-generation Roadster, not flown",
  "falcon-heavy:test-flight-second-generation-2": "Falcon Heavy test flight, with the second-generation (another model) Roadster, not flown",
  "space-shuttle:discovery": "Space Shuttle Discovery, OV-103, as displayed (a scan)",
  "roadster:first-generation": "Roadster, first generation, the one in space",
  "roadster:second-generation": "Roadster, second generation, not flown",
  "roadster:second-generation-2": "Roadster, second generation, another model",
  "launch-tower:tower": "Launch tower: integration tower and mount",
  "launch-tower:stack": "Launch tower, with Block 3 stacked on the mount",
  "launch-tower:catch": "Launch tower, catching Super Heavy",
};
/** The craft whose variants are each a ship's own name: what kind of ship goes before it. */
const KINDS_EN: Readonly<Record<string, string>> = { droneship: "Drone ship", "recovery-ship": "Recovery ship", "china-recovery-ship": "Chinese recovery ship", "cruise-ship": "Cruise ship" };

/** The English for a craft's `rocket:variant` key and variant name, with the craft named in it. */
export function englishName(key: string, name: string): string {
  if (Object.hasOwn(NAMES_EN, key)) return NAMES_EN[key];
  const rocket = key.slice(0, key.indexOf(":"));
  return Object.hasOwn(KINDS_EN, rocket) ? `${KINDS_EN[rocket]} ${name}` : name;
}

/** Short names for under the chart, where the list has the whole one: what the craft is, then what sets this one apart. */
const SHORT_EN: Readonly<Record<string, string>> = {
  "starship:v1-flight1": "Starship Block 1\nfirst flight",
  "starship:v1": "Starship Block 1\nvented ring",
  "starship:v2": "Starship Block 2",
  "starship:v3": "Starship Block 3",
  "starship:v4": "Starship Block 4\nannounced",
  "starship:2019": "Starship 2019\ndesign model",
  "falcon-heavy:test-flight": "Falcon Heavy\ntest flight",
  "falcon-heavy:test-flight-second-generation": "Falcon Heavy\ntest, Roadster 2",
  "falcon-heavy:test-flight-second-generation-2": "Falcon Heavy\ntest, Roadster 2b",
  "space-shuttle:discovery": "Space Shuttle\nDiscovery",
  "roadster:first-generation": "Roadster\nfirst generation",
  "roadster:second-generation": "Roadster 2\nnot flown",
  "roadster:second-generation-2": "Roadster 2\nanother model",
  "launch-tower:tower": "Launch tower",
  "launch-tower:stack": "Launch tower\nBlock 3 stacked",
  "launch-tower:catch": "Launch tower\ncatching",
};

/** A craft's whole label as two parts with a line break between them: its name, and what sets this one apart. */
export function shortName(key: string, label: string, ja: boolean): string {
  // what a Japanese label says in brackets goes under the name, and so does a ship's own name after its kind
  if (ja) return label.replace(/^(?!ISV )(.*?)\u200b（(.*)）$/, "$1\n$2").replace(/船 \u200b/, "船\n");
  if (Object.hasOwn(SHORT_EN, key)) return SHORT_EN[key];
  const kind = KINDS_EN[key.slice(0, key.indexOf(":"))];
  if (kind) return label.replace(`${kind} `, `${kind}\n`);
  return / \(.*\)$/.test(label) ? label.replace(/ \((.*)\)$/, "\n$1") : label.replace(/, | (?=with )/, "\n");
}
