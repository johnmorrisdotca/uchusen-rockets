---
title: ロケット、型式、部品
section: explanation
order: 20
description: ロケットと宇宙船の一覧、型式と出典、部品からの組み立て、各エントリーポイントの中身を説明します。
---

[English](../tour-catalogue.md)

## ロケット

Starship。Falcon 9 の v1.0（フェアリングつき、または実際に飛んだ Dragon 1 つき）、v1.1、Full Thrust、Block 5（フェアリングつきか Dragon 2 つき）。Falcon Heavy。Dragon 1、Dragon 2、Cargo Dragon 2、中が見えるように切り開いた Crew Dragon。試験機の Grasshopper。発表されたものの飛ばなかった Falcon 1e を含む Falcon 1。同じ縮尺で比べるために、他社の機体も、公表された寸法からこのパッケージのコードで描いています。サターンV、タンクとブースターを付けたスペースシャトル（部品を1つずつも表示できます）と実物をスキャンしたディスカバリー、オリオンを載せた Space Launch System Block 1、New Glenn 7×2、Electron、最初の形 VC2S の Vulcan Centaur、ECA と ES の Ariane 5、62 と 64 の Ariane 6、Atlas V 401、Delta IV Heavy、22S と 24L の H3、長征5号、マーキュリー宇宙船を載せたマーキュリー・レッドストーンと Atlas LV-3B、スカイラブへ飛行士を運んだサターンIB、飛行中と着陸後の New Shepard、ボストークK、プロトンM、エネルギア、脱出タワーを載せた長征2号F、H-IIA 202 と H-IIB、9本の補助ロケットを付けた Delta II、インドの LVM3 と PSLV-XL、Vega-C、Antares 230、Firefly Alpha、翼のある Pegasus XL、まだ飛んでいない Neutron、長征3号B、N1、ジェミニ宇宙船を載せた Titan II GLV、Soyuz-2 と、飛行士を運んだ Soyuz-FG です。ブースターが着陸する場所のドローン船と着陸場もあります。マウントとアームのある Starbase の組み立て塔（Block 3 を載せた形や、ブースターを受け止める形）、地図から作った Starbase の場面（`launch-site`、`build-site`、`city`）もあります。NASA のモデルで塗装したものは、アポロ月着陸船、ソユーズとドッキングして立てたアポロ、ジェミニ宇宙船、フレンドシップ7号としてのマーキュリー宇宙船、4段の Jupiter-C、モデルを作った当時の姿の国際宇宙ステーション（モジュール、トラス、太陽電池、放熱板、訪問機を、それぞれ枠の中の部品にしています）です。中国の宇宙ステーション天宮は、公表された寸法で描き、w29572227 のモデルで塗装しています。天和とドッキングノード、問天と夢天、その太陽電池、訪問機の枠に神舟と天舟があります。ハッブル宇宙望遠鏡は Cybertron B-127 のモデルで塗装し、後部カバー、機器部、前部の筒、遮光筒、開口部の扉、太陽電池、アンテナに分かれます。Falcon Heavy の試験飛行で、スターマンを運転席に乗せて運んだロードスターは、単独の機体と、Falcon Heavy の `test-flight` の積み荷の枠にあります。まだ飛んでいない第2世代のモデルも、比べられるように2つあります。ボイジャー（2機で1つのモデル）とジュノーは NASA のモデルで塗装し、ニュー・ホライズンズも NASA のモデルで塗装しています。人や荷物を運ぶ宇宙船もあり、どれもこのパッケージで作ったモデルです。欧州サービスモジュールを付けたオリオン、スターライナー、ソユーズMS、プログレスMS、こうのとり（HTV）、HTV-X、ATV、改良型のシグナス、神舟、天舟、X-37B、ブラン（単独の姿と、エネルギアに載せた姿）、それに貨物モジュールの上に立つ、まだ飛んでいないドリームチェイサーです。月に着陸する探査機や宇宙船もあり、どれもこのパッケージで作ったモデルです。サーベイヤー、ルナ9号（月面で開いた姿と、飛行中の姿）、ルノホート1号（単独の姿と、ルナ17号の降下段に載った姿）、嫦娥5号、ヴィクラム、SLIM、それに、まだ飛んでいない Blue Moon Mark 1 と Starship HLS です。<!-- more rockets -->

```html
<uchusen-rocket rocket="falcon-9" variant="block-5" show="apart" look="painted"></uchusen-rocket>
<uchusen-rocket rocket="falcon-9" variant="block-5-dragon-2"></uchusen-rocket>
<uchusen-rocket rocket="falcon-heavy" look="thick" view="below"></uchusen-rocket>
<uchusen-rocket rocket="dragon" variant="dragon-1" show="capsule"></uchusen-rocket>
<uchusen-rocket rocket="grasshopper" look="painted"></uchusen-rocket>
```

SPX の船団の宇宙船は、独自のデザインです。

ISV Hanabusa（SPX-013）は、船団の車輪型の船です。589 m のキールと 22 m の船首の盾で全長は611 m、回転する推進剤のブーム2本と、ガラス張りの輪3つがあります。輪の半径は48、62、76 m で、船首から段になって大きくなります（庭園、研究、居住。毎分3.43回転で0.63、0.82、1.00 g）。半径112 m の閉じた工業用の輪は離して置いています。推進は19基の磁気ノズルのスラスターで、ベル型ノズルはありません。型式は3つ（船首から輪が大きくなる形、逆の順、居住の輪の断面の平面図）で、SPX の選択肢にあります。設定資料は `docs/fleet/ship-01.md` です。

[Hanabusa の展示ページを開く](https://johnmorrisdotca.github.io/uchusen-rockets/showcase.html)と、深宇宙で推進中の船を低い角度から見られます。この船の既定の型式には、要素に `showcase` を付けます。塗装の見た目で、展示の角度にカメラを固定して始まります。`showcase-paused` は噴射を今のコマで止めます。動きを減らす設定の人には、同じ構図の静止画が見えます。

```html
<uchusen-rocket rocket="fleet-ship-01" showcase></uchusen-rocket>
```

ISV パラソル（仮称、仮登録番号：SPX-???）は、宇宙で組み立てる全長900 mの探査船です。直径164 mの防塵シールドが乗員と観測機器を守ります。3列の放熱板は格子状の骨組みに沿って折りたためます。放熱板を折りたたんだ姿は `parasol-stowed`、各モジュールを切り離した姿は `parasol-separated`、乗員区画の断面は `parasol-cutaway` で見られます。設定資料は `docs/fleet/ship-parasol.md` にあります。

<!-- kyotori-class -->
その中に、4隻の鏡鳥（Kyotori）級があります。ISV 鏡鳥（Kyotori、SPX-045）で、A、B、C、D の船があります（名前はこれから決めます）。同じ設計を共有し、次の点が違います。

| | A 船 | B 船 | C 船 | D 船 |
|---|---|---|---|---|
| 役割 | 調査と地図作り | 実験室 | 天文 | 乗員と医療 |
| 船体 | 貨物室とガラスのエレベーターがある長い船体 | 乗員区画がある短い船体 | 貨物室とガラスのエレベーターがある長い船体 | 乗員区画がある短い船体 |
| 独自の区画 | レーダー、ライダー、カメラを付けたセンサーブーム2本 | 試料の実験室、クリーンルーム、冷蔵庫 | 専用のマストに載せた2台目の望遠鏡 | 追加の居室と医務室 |
| 観測機器 | 34 m のブーム上のレーダー、ライダー、カメラ、恒星追跡装置 | 実験モジュール2つと冷蔵の試料庫 | 日よけのある7枚組の鏡 | 処置室と隔離室のある医療ポッド |
| 乗員 | 標準の乗員 | 標準の乗員と実験室の要員 | 標準の乗員と観測の要員 | 標準の乗員と約100人 |
| 共通 | 12個のコイルリングの推進器、タンクの束、ラッチ枠、船首とドッキングアーム | 同じ | 同じ | 同じ |
| 名前 | これから決定（A） | これから決定（B） | これから決定（C） | これから決定（D） |
<!-- kyotori-class -->

2隻のロムルス級もあります。ISV Miyamoto（SPX-452）と姉妹船の ISV Ariake（SPX-186）です。同じ船体を共有し、次の点が違います。

| | ISV Miyamoto、SPX-452 | ISV Ariake、SPX-186 |
|---|---|---|
| 役割 | 旗艦と指揮 | 調査と指揮 |
| 差し色 | オレンジ | 夜明けの金色の帯と細い縞 |
| 特徴 | 右舷に沿う長い金色の太陽電池（全長380 m のうち120 m に10区画） | エンジン側のほぼ黒い六角形のパネル |
| 船首 | より丸く、太陽電池で覆う | 標準 |
| 側面の箱形モジュール | 互い違いの1組（右舷後方と左舷前方） | 4つすべて（左舷と右舷の前後）。容量は2倍 |
| 既定のポッド | 中継（要望があれば救援ポッド） | 調査 |
| 改装 | 追加なし | 追加のセンサーマストと2つ目のサンルーム |
| 内装 | 独自の青と白 | 温かい木と夜明けの金色 |
| 共通 | 船体、遮蔽の襟が付いた推進器、甲板、全長380 m | 同じ |
| 格納庫 | 各箱に Starship の機体2つを、架台に並べて搭載 | 同じ。4つの箱すべて |
| 整備 | 腹側に、Starship 用のカラー L と Dragon 用のカラー M | 整備を担う船：組み立てた全段が入る開いた係留場所（2つの配置で描く）と、メタンと酸素の補給所 |

## 種類でモデルを探す

`findRockets`、`findRocketVariants`、`findParts` とデモの船の選択欄は、「crew capsules」や「recovery ships」のような種類を、英語、日本語、フランス語で検索できます。呼び出し方は[ガイド](variants-and-sources.md)にあります。

## 型式と出典

寸法は時期によって変わるので、型式ごとに、型つきのデータとして持っています。出典で裏づけられる型式だけを載せます。出典にない寸法は空欄にし、推定しません。出典が食い違う場合は、選んだ値を持ち、ほかに何と言われているかも記録します。

```ts
import { SOURCES, variantOf } from "@johnmorrisdotca/uchusen-rockets";

const v3 = variantOf("starship", "v3")!;
v3.facts.height.value; // 124.4
v3.facts.parts.booster.value; // 72.3
SOURCES[v3.facts.parts.booster.source!].publisher; // the name of whoever published that figure
v3.facts.parts.booster.others!.some((other) => other.value === 81); // true
```

| 型式 | 全体 | Super Heavy | Ship | 初飛行 |
| --- | --- | --- | --- | --- |
| `v1-flight1` 初飛行時の Block 1：Ship 24、Booster 7、リングなし | 公表値は121 m。部品の合計は119.3 m で、部品に合わせて描きます | 69 m | 50.3 m | 2023-04-20、Starship の初飛行 |
| `v1` ベント付きリングのある Block 1 | 121.3 m | 71 m | 50.3 m | 2023-11-18、リングのある最初の飛行 |
| `v2` Block 2 | 123.1 m | 71 m | 52.1 m | 2025-01-16 |
| `v3` Block 3 | 124.4 m | 72.3 m | 52.1 m | 2026-05-22 |
| `v4` Block 4、**発表のみで未製造** | 142 m（推定） | 81 m（発表値） | 61 m（発表値） | 未飛行 |
| `2019` 2019年の設計案（作家のモデル、Ship のみ） | 50 m | | 50 m | 飛行せず |

2019年の設計案を除き、直径はすべて9 m です。2019年の案は、ここで読んだ出典に直径がありません。出典と、その食い違いは [docs/variants.md](../../variants.md) にあります。

## 部品からロケットを組み立てる

どの出典のどの部品も、同じ形の記録を持ちます。実際の寸法、出どころ、接続する継ぎ目です。three.js なしで、組み合わせが合うかを確かめられます。合う組み合わせは組み立てて、実際に飛んだ機体ではなく、そのとおりのもの（組み合わせ）として表示します。

```ts
import { check } from "@johnmorrisdotca/uchusen-rockets";

check({ rocket: "starship", variant: "v3" }).label; // "Block 3 (V3)"

const mix = check({ rocket: "starship", variant: "v3", parts: { ship: "starship-v2-ship" } });
mix.ok; // true
mix.custom; // true

const wrong = check({ rocket: "starship", variant: "v3", parts: { booster: "starship-v3-ship" } });
wrong.ok; // false
wrong.issues[0].message; // "Ship, Block 3 (V3) is a ship; this slot takes a booster."
```

```ts
import { build } from "@johnmorrisdotca/uchusen-rockets/build";

const rocket = build({ rocket: "starship", variant: "v3" });
rocket.report.credits[0].creator; // "Clarence365"
rocket.glb().bytes.length > 1000; // true
rocket.svg({ look: "thick", view: "below", show: "booster" }).startsWith("<svg"); // true
```

すべての部品と、それぞれの出典は [docs/parts.md](../../parts.md) にあります。

## 中身

| エントリー | 内容 | 必要なもの |
| --- | --- | --- |
| `@johnmorrisdotca/uchusen-rockets` | ロケットと型式（`ROCKETS`、`variantOf`、`SOURCES`、`MAKERS`）、部品（`PART_ENTRIES`）、組み合わせの確認（`check`）、ビルダーの行（`builderState`）、飛行（`flightOf`、`FLIGHTS`）と点火するエンジン（`pickBells`）、カメラのルール、見た目、クレジット（`MODEL_CREDITS`）、`embedCode` | なし |
| `.../build` | `build(description)`、`buildPart(id)`、`lineupSvg`：メッシュと図を1つずつ、Node かブラウザーで | なし |
| `.../element` | `<uchusen-rocket>`、`<uchusen-lineup>`、`<uchusen-flight>`：`three` は 3D 表示が必要なときだけ、塗装モデルは塗装の見た目のときだけ読み込みます | 3D には `three` |
| `.../react` | 薄い `<UchusenRocket>` ラッパー | `react` |
| `.../assets/*` | すぐ使えるファイル：`starship-v3.glb`、`starship-v3.svg`、`starship-v3-booster.thick.svg`、`parts/raptor-vacuum.glb`、`models/starship-v3-ship.glb` | なし |
| `.../journey` | ジャーニーモード。行き先、打ち上げ可能な期間、旅のモデル。[ジャーニーのガイド](journey.md)をご覧ください。 | なし |
| `.../physics` | 飛行の物理：位置と速度からの軌道（`elementsOf`、`stateOf`）、場面の天体の重力（`gravityAt`）、時間を進めた機体の運動（`propagate`、`path`）、ロケット方程式（`deltaV`、`burnSeconds`、`massFlow`）、噴射を飛ばすか一度に行う（`flyBurn`、`flyPlan`、`impulse`）、遷移（`biElliptic`、`planeChange`、`nodes`、`crossings`）、スラスターと自動操縦のモードによる姿勢（`stepCraft`、`fireFor`、`killRotation`、`holdDirection`）、地球、火星、金星の大気と抗力（`atmosphereAt`、`standardAtmosphere`、`dragAcceleration`）。一部は Orbiter（MIT）から移植し、JPL Horizons と比べて測っています | なし |
| `.../flightpath` | Starship の16回の試験飛行と、ドローン船に着陸した Falcon 9 の道すじ：どの秒でも、位置、高さ、速さ、姿勢、動いているエンジンの数と、数字が何にもとづくかがわかります（`FLIGHT_PATHS`、`loadFlightPath`、`craftAt`、`emptyState`）。飛行は1つずつ読み込みます。[実際の飛行の道すじのガイド](flight-paths.md)をご覧ください | なし |
| `.../replay` | `<uchusen-replay>` 要素：実際の飛行を、打ち上げから着陸まで3Dで表示します。時間のバー、カメラ、数字の表示があります。3Dの表示には `three` が必要で、WebGL がなければ平らな地図を表示します。[実際の飛行を見る](watch-a-real-flight.md)をご覧ください | 3D には `three` |
| `.../land` | `<uchusen-land>` 要素：実際の着陸の最後の部分を、キー、マウス、指で自分で操縦し、100点満点の点数がつきます。3Dの表示には `three` が必要で、WebGL がなければ2枚の平らな図の上で操縦します。[ロケットを自分で着陸させる](land-by-hand.md)をご覧ください | 3D には `three` |
| `.../launch` | `<uchusen-launch>` 要素：ファルコン9を発射台から軌道まで、キー、マウス、指で自分で操縦し、100点満点の点数がつきます。3Dの表示には `three` が必要で、WebGL がなければ地球を回る道すじの図を見ながら操縦します。[ロケットを自分で打ち上げる](launch-by-hand.md)をご覧ください | 3D には `three` |
| `.../mission` | `<uchusen-mission>` 要素：ファルコン9の飛行を、発射台からドローン船と軌道まで操縦します。片方の段は自分で、もう片方はコンピューターが操縦し、合わせて100点満点の点数がつきます。3Dの表示には `three` が必要です。[ミッション全体に挑戦する](fly-a-mission.md)をご覧ください | 3D には `three` |
| `.../short` | `<uchusen-short>` 要素：実際の飛行の短い場面を12、自分で操縦します。目標は1つずつで、結果は「達成」「良い」「すばらしい」の3段階です。3Dの表示には `three` が必要です。[短いミッションに挑戦する](short-missions.md)をご覧ください | 3D には `three` |
| `.../launches` | 打ち上げ記録：1957年からの軌道打ち上げの試み7,425件（`launches`、`launchByTag`、`findLaunches`、`countLaunches`、`launchTotals`）。該当する場合はこのパッケージのロケットにつなぎます（`LAUNCH_VEHICLE_LINKS`）。約1.1 MB のデータファイル1つで、このエントリーだけが読み込みます。[NOTICE.md](../../../NOTICE.md) のとおり GCAT を明記してください | なし |
| `.../sites` | 55の宇宙港と射場（`sites`、`siteById`、`findSites`）と、70の宇宙機関の拠点と追跡局（`centres`、`centreById`）。どちらも英語と日本語の名前、座標、出典があります。GCAT の部分を表示する場合は、[NOTICE.md](../../../NOTICE.md) のとおり GCAT を明記してください | なし |
| `.../launches/source` | `LAUNCH_LOG_SOURCE`：打ち上げ記録のクレジットと出典の情報 | なし |
| `.../sites/source` | `SITES_SOURCE`：射場のクレジットと出典の情報 | なし |
| `.../sheets` | こども向けの印刷用シートを、ミリメートル単位の SVG 文字列で：色を塗るロケット、切り抜いて立てるロケット、人と建物を添えた同じ縮尺の並び。A4、US レター、A3、タブロイド、英語、日本語、フランス語（`kidsSvg`、`kidsRoom`、`kidsFacts`）。[印刷用シートのガイド](printable-sheets.md)をご覧ください | なし |
