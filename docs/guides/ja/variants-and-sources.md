---
title: 型式と出典つきの寸法
section: explanation
order: 2
description: ロケットがなぜ型式ごとに分かれているのか、数値がどう出典を示すのか、空欄や食い違いが何を意味するのかを説明します。
---

ロケットは変わります。スターシップのブロック1とブロック3は別物ですし、2012年のファルコン9とブロック5も別物です。そのためこのパッケージには、単一の「ファルコン9」はなく、出典が記録している型式ごとに、それぞれ固有の寸法があります。

![すべてのロケットを同じ縮尺で並べた図：スターシップ、ファルコン9、ドラゴン2つきファルコン9、ファルコンヘビー、グラスホッパー、ドラゴン2。](../../images/family.jpg)

## 数値は出典を示すか、空欄にする

データのすべての寸法・数・日付は `Figure` です。値、その出典の id、出典に日付があればその日付を持ちます。出典のない数値は空欄（`value` が `null`）で、隙間を埋めるために推定されることはありません。例外は、出典のある数値から計算できる残りの部分（出典のある全体から、出典のある部品を引いた分など）です。これには `estimate: true` と、計算のしかたを書いた `derivation` が付き、カードでは「約」と表示されます。

```ts
import { SOURCES, variantOf } from "@johnmorrisdotca/uchusen-rockets";

const v3 = variantOf("starship", "v3");
const height = v3?.facts.height;
console.log(height?.value, height?.source, height?.source ? SOURCES[height.source].url : "");
```

`SOURCES` はすべての id が指す表で、題名、発行元、URL、ページの日付、直接読んだのか、検索で見つけたのか、他のページに引用されていたのかを持ちます。

## 出典が食い違うとき

出典どうしが一致しないこともあります。その数値は選んだ値を保持し、ほかの値は `others` に、誰がそう言ったか、なぜ選ばなかったかとともに並べます。

```ts
import { variantOf } from "@johnmorrisdotca/uchusen-rockets";

const booster = variantOf("starship", "v3")?.facts.parts.booster;
for (const other of booster?.others ?? []) console.log(other.value, other.source, other.note);
```

## 数値の横に必ず添える言葉

発表されただけで造られていない数値や、全体を語らない形で述べられた数値があります。そうした数値には `brief` があり、どこに表示されても値の横に残さなければならない短い言葉です。`figureWords` は、表に載せるのにふさわしい形で数値を文字にします。

```ts
import { figureWords, variantOf } from "@johnmorrisdotca/uchusen-rockets";

const v4 = variantOf("starship", "v4");
console.log(v4?.status, figureWords(v4?.facts.height, " m"));
```

ブロック4は発表されただけで造られていないため、高さは推定値として表示されます。実測した寸法と取り違えられることはありません。

SpaceX の2025年5月の発表資料では、ブロック3の全高は 124.4 m、ブースターは 72.3 m、上段は 52.1 m です。機体紹介ページでは、それぞれ 124 m、72 m、52 m に丸められています。[SpaceX の発表スライド](https://universemagazine.com/wp-content/uploads/2025/05/gsjsrunwsaa7z71-1536x848.jpg)

## 国と、必要なら国旗

作られたロケットにも計画中のロケットにも `country` があります。これは数値で、値は ISO 3166-1 alpha-2 のコード（`US`、`RU`、`CN`）です。コードはそれぞれのロケットの記事から取りました。複数の国や国際機関のもの（アポロ・ソユーズ、ISS、ハッブル、Ariane 5 と 6）、出典に開発国が2つ書かれているもの（Electron）、それに SPX の船団の船には、コードがありません。値は `null` で、その理由は `note` に書いてあります。`MAKER_COUNTRIES` はメーカーのグループごとのコード、`COUNTRY_CODES` は ISO 3166-1 で決められているすべてのコードの一覧です。

```ts
import { countryOf, ROCKETS } from "@johnmorrisdotca/uchusen-rockets";

console.log(ROCKETS["falcon-9"]?.country.value, countryOf("iss").value, countryOf("iss").note);
```

`country` は1つの国、またはなしです。参加したすべての国は `partnersOf(id)` で得られます。各パートナーには、`country` のコード（ISO 3166-1 のコード、またはソ連の `SUHH` のように hata が国旗を描ける旧国のコード）、`contribution.en`、`contribution.ja`、`contribution.fr` に書かれた貢献の内容、そして `source` があります。スペースシャトルのパートナーは、米国、カナダ（カナダアーム）、それにスペースラブを担った10か国です。ISS には5つのパートナーと、NASA が挙げる ESA の国々があります。アポロ・ソユーズには `US` と `SUHH` があります。国が1つのロケットでは、パートナーも1つで、貢献の内容は「開発国」です。ESA を通じた貢献では、各国に `via` が付きます。`via.named` が false のときは、読んだページに、その機体へどの国が出資したかが書かれていないため、国は今日の ESA 加盟国（`ESA_MEMBER_STATES`）になっています。正確に示したいときは、ESA という1つのグループとして表示してください。

```ts
import { partnersOf } from "@johnmorrisdotca/uchusen-rockets";

for (const partner of partnersOf("space-shuttle").slice(0, 2)) console.log(partner.country, partner.contribution.ja, partner.source);
```

要素に `flags` 属性を付けると、絵の隅、ロケットの横にロケットの国旗を出します。国旗をロケットに重ねて描くことはありません。国旗は `@johnmorrisdotca/hata` のもので、入れなくてもよい peer 依存です。入れておくと、国旗が初めて必要になったときに、要素が動的インポートで読み込みます。入れていなければ、要素はこれまでどおり描かれ、国旗もエラーも出ません。`setFlagLoader` を使うと、ページに出す国旗だけを読み込むモジュールなど、自分で用意したモジュールを渡せます。

## 種類でモデルを探す

デモの機体選択や `findRockets` では、「有人カプセル」や「宇宙望遠鏡」などの種類で検索できます。タグの名前と検索語は英語、日本語、フランス語に対応しています。

```ts
import { findRockets, findRocketVariants, rocketFacets } from "@johnmorrisdotca/uchusen-rockets";

console.log(findRockets("宇宙望遠鏡").map((rocket) => rocket.id));
console.log(findRocketVariants("回収船").map(({ variant }) => variant.name));
console.log(rocketFacets("", { tag: "space-telescope" }).tags["space-telescope"]);
```

機体のグループ、型式、部品には `tags` があり、より広い種類も含まれます。たとえば、宇宙望遠鏡には宇宙船のタグも付きます。グループのタグは全型式のタグをまとめたものです。型式ごとに探すには `findRocketVariants`、部品を探すには `findParts` を使います。

## ステータス

型式の `status` は `flown`、`announced`、`artist-model`、`test-vehicle`、`support` のいずれかです。実在の型式として表示されるロケットは、その型式に当てはまる部品だけを使います。部品を混ぜたものはカスタム構成であり、そう明記されます。

## 一つの種類に三台の車：ロードスター

`roadster` は「モデルには、描いているものの名前を付ける」という決まりの例です。三台は横一列に並んでいて、クリックで選びます。`first-generation` は実際に宇宙へ行った車で、運転席にはスターマンが座っています。`status: "flown"` です。`second-generation` の二つのモデルは `status: "announced"` です。2017年に試作車として発表されましたが、宇宙へは行っていません。そのことはメモにも書いてあります。どの車も出典のある数値に合わせて大きさを決めています。一台目は全長に、ほかの二台はホイールベースに合わせています。出典のない寸法は空欄のままです。Falcon Heavy は、ペイロードの枠に三台のどれでも載せられます。`test-flight` は実際に飛んだ一台目を載せ、`test-flight-second-generation` と `test-flight-second-generation-2` はほかの二台を載せます。この二つは `status: "announced"` で、名前にも「飛んでいない」と書いてあり、再生できるフライトはありません。

```ts
import { ROCKETS } from "@johnmorrisdotca/uchusen-rockets";

for (const variant of ROCKETS.roadster.variants) console.log(variant.id, variant.status, variant.facts.sizes?.Wheelbase?.value);
```

## 何があるかを調べる

`ROCKETS` は id をキーとするレコードです。各項目は型式を順に並べ、既定の型式を示します。

```ts
import { ROCKETS } from "@johnmorrisdotca/uchusen-rockets";

for (const rocket of Object.values(ROCKETS).slice(0, 5)) console.log(rocket.id, rocket.variants.map((variant) => variant.id).join(" "));
```

`PLANNED_ROCKETS` は、出典つきの事実はあるがまだ形のないロケットを並べています。

## 深宇宙の機体

ボイジャーとジュノーは宇宙を飛ぶので、視点は90度まで傾けられます。ボイジャーの模型は1つで1号と2号の両方を表します。塗装した見た目はNASAの模型で、高利得アンテナが3.7メートルになるよう縮尺しています。線画はこのパッケージ自身の形で、公表されているアンテナ、筐体、高さ、磁力計のブームから描きます。ジュノーの塗装した見た目はNASAの模型で、太陽電池の幅が20メートルになるよう縮尺しています。線画は公表されている本体、20メートルの幅、電池板の幅を使います。ジェイムズ・ウェッブの塗装した見た目はNASAの模型で、サンシールドの長い辺が21.197メートルになるよう縮尺しています。線画はそのサンシールド（幅14.162メートル）と6.5メートルの主鏡を使います。パーカー・ソーラー・プローブの塗装した見た目はNASAの模型で、熱シールドが2.4メートルになるよう縮尺しています。線画は公表されている高さ3メートル、本体の直径1メートル、その熱シールドを使います。カッシーニの塗装した見た目はNASAの模型で、ハイゲインアンテナが4メートルになるよう縮尺しています。ガリレオの塗装した見た目はNASAの模型で、最も長い辺が11メートルの磁力計ブームになるよう縮尺しています。パイオニアの塗装した見た目はNASAの模型で、ハイゲインアンテナはすでに2.74メートルです。一つの模型がパイオニア10号と11号の両方を表します。ニュー・ホライズンズの塗装した見た目はNASAの模型で、写真は使わず、高利得アンテナが2.1メートルになるよう縮尺しています。線画は公表されている本体（高さ0.7メートル、長さ2.1メートル、幅2.7メートル）とそのアンテナを使い、高さは2.2メートルです。RTGは描きません。プレスキットはそれを挙げていますが、長さは書いてありません。エウロパ・クリッパーの塗装した見た目はNASA VTADの模型で、絵を外して無地にし、太陽電池の幅が約30メートルになるよう縮尺しています。線画は公表されている約30メートルの幅と3メートルの高利得アンテナを使います。スターリンクは平面の衛星です。F9-1はバスが2.8メートル×1.3メートルで太陽電池が1枚、8.1メートル×2.8メートルです。F9-2はバスが4.1メートル×2.7メートルで太陽電池が2枚、それぞれ12.8メートル×4.1メートルです。厚さは出典がないので空欄で、展開した形だけを描きます。塗装した見た目も線画も、このパッケージ自身の板です。名前や印は描きません。スプートニク1号の打ち上げ発表によると、機体は直径0.58メートルの球で、質量は83.6キログラムです。打ち上げ日は1957-10-04です。NASA の歴史資料には、直径を22インチ、23インチとした記述もあります。シディキの記録には、2.4メートルと2.9メートルのアンテナがそれぞれ2本とあります。ガガーリン宇宙飛行士訓練センターの資料によると、展開後のアンテナは機体の長手軸に対して35度です。取り付け位置とアンテナ棒の直径は出典がないため、図には球だけを描いています。エクスプローラー1号は長さ2.03メートル、直径15.9センチメートルの筒で、質量は14キログラム、打上げは1958-01-31です。出典はNASAのファクトシートで、記事のインフォボックスは15.2センチメートルと13.97キログラムです。4本のむちアンテナはどちらの出典にも長さが書かれていないので描きません。NASA の技術資料 TN D-495 によると、ヴァンガード1号の球体は直径6.44インチ（約163.6ミリメートル）、衛星の質量は3.25ポンド（約1.47キログラム）です。6本のアンテナは、球の中心で直交する3本の軸に沿って伸びています。各アンテナは球の表面から12インチ（304.8ミリメートル）伸び、外径は16分の5インチ（約7.94ミリメートル）です。線画と3Dモデルには球体と展開後のアンテナを描いています。NASA の画像ページでは、打ち上げ日は1958-03-17です。スカイラブは、軌道ワークショップ（長さ14.66メートル、直径6.70メートル）、エアロック・モジュール（長さ5.36メートル）、ドッキング・アダプター（長さ5.27メートル）を端から端までつないだ3本の筒で、質量は90607キログラム、打上げは1973-05-14です。出典はNASAのカタログページとNASA SP-400の表です。望遠鏡マウント（長さ4.05メートル、直径3.35メートル）は場所が、太陽電池翼は大きさが、出典に書かれていないので、どちらも描きません。国際レーザー測距事業（ILRS）によると、LAGEOS-1 は直径0.60メートル、質量406.965キログラムで、再帰反射鏡が426個あります。打ち上げ日は1976-05-04です。図には球だけを描いています。塗装した見た目も線画も、このパッケージ自身の球です。名前や印は描きません。

## 共通の模型を使う機体のミッション日付

ボイジャー、パイオニア、バイキングでは、同じ計画の2機に共通の形状を使います。先に打ち上げられた機体の日付は `firstFlight` に、もう1機の打ち上げ日は `facts.more` にあります。バイキングの2機の着陸日も `facts.more` にあります。各日付には出典がついています。パイオニア10号の打ち上げ日は UTC で3月3日、現地時間で3月2日です。

```ts
import { variantOf } from "@johnmorrisdotca/uchusen-rockets";

variantOf("voyager")?.facts.more.voyager1Launch?.value; // "1977-09-05"
variantOf("pioneer")?.facts.more.pioneer11Launch?.value; // "1973-04-06"
variantOf("viking-lander")?.facts.more.viking2Landing?.value; // "1976-09-03"
```

## こういう作りにしている理由

見た目はそれらしくても10メートルずれている図は、ない方がましです。メッシュと図面は同じ出典つきの数値から作られるので、お互いにも、横にある表とも食い違いません。[設計](architecture.md)を見てください。
