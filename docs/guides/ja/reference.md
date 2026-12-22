---
title: API、制限、開発
section: how-to
order: 21
description: API リファレンス、制限、アクセシビリティ、対応環境、言語、アーキテクチャ、開発、ロードマップをまとめています。
---

[English](../reference.md)

## API

リファレンスは、ソースのドキュメントコメントから作るサイトです。すべてのエクスポートに、概要、引数、戻り値と、サイトのビルド時に実行する例があります。[リファレンスを開く](https://johnmorrisdotca.github.io/uchusen-rockets/docs/)。

```ts
import { ROCKETS, PART_ENTRIES, SOURCES, MODEL_CREDITS } from "@johnmorrisdotca/uchusen-rockets";

Object.keys(ROCKETS).length > 20; // true
PART_ENTRIES.length > 100; // true
Object.keys(SOURCES).length > 20; // true
Object.keys(MODEL_CREDITS).length > 10; // true
```

<p align="center"><img alt="The documentation site: a search box, the entry points, the guides in sections, and every export with its example." src="https://raw.githubusercontent.com/johnmorrisdotca/uchusen-rockets/main/docs/images/docs-site.jpg" width="720"></p>

## 制限

Uchusen Rockets は、学ぶ、教える、比べる、描くためのものです。工学設計、ミッションの計画、出典より高い精度が必要なことのためのものではありません。各数値の限界は次のとおりです。

- **寸法**。数値の正確さは出典と同じで、出典の桁数で示します。出典が食い違う場合はページに並べて示し（Block 3 の高さにはいくつかあります）、発表のみで未製造の Starship Block 4 などは推定として示します。
- **旅**。惑星の位置は本物で、NASA JPL の近似軌道要素によるもの（約1分角。火星で約20,000 km）です。旅は単純なモデル（パッチドコニックのホーマン遷移と、船団の船の加速と反転による減速）で、NASA が示す数値（火星まで約259日）と照合しています。旅にかかるものを示すもので、実際のミッションの飛び方ではありません。出典にない噴射時間と回転時間には "est." を付けます。
- **飛行の物理**。質点と天体の J2〜J4、スラスターによる剛体の回転、単純な層状の大気（Orbiter の2006年のモデルと、86 km までの1976年標準大気）で、太陽光の圧力はありません。JPL Horizons と比べると、28日後の月は1 km 以内、100分後の ISS は0.2 km 以内です。機体の飛び方を見せるためのもので、航法には使えません。
- ロケットの正確さは出典しだいです。出典にない数値は推定せず空欄にし、空欄は空欄として示します。
- 炎の長さとショックダイヤモンド、飛行の段階の間の部品の動き、煙、遠ざかる地面は絵であり、測定ではありません。
- 使えるライセンスのモデルがない部品は、写真と寸法をもとに、このパッケージのコードで塗ります。似せたもので、スキャンではありません。
- 飛行があるのは、公表された時系列がある型式だけです。自分で組み合わせた機体にはありません。
- 塗装モデルは最大8 MiB で、塗装の見た目が求めたときに読み込みます。同梱する実在ロケットのメッシュは最大600 KiB、図は最大80 KiB です。船団の上限は[ファイルのガイド](assets-and-3d-files.md)にあります。
- どれにもロゴ、ワードマーク、旗はないので、「本物の塗装」ではありません。

```ts
import { variantOf } from "@johnmorrisdotca/uchusen-rockets";

variantOf("starship", "2019")?.facts.diameter.value; // null
```

## アクセシビリティ

- 要素の読み上げ名は `label` 属性か、なければ組み合わせ確認の表示名（"Block 3 (V3)" など）です。3D 表示の canvas は、回し方を伝えます。
- 動きを減らす設定の人には、回転、炎、飛行の再生がなく、アニメーションの代わりに切り替わります。スライダーとグラフは使えます。
- 回転はドラッグ、タッチ、キーボードでできます。矢印キーで回し、表示の上のホイール、ピンチ、`+` と `-` でズームし、Home で元に戻ります。ポインターがほかの場所にあるとき、またはズームが端に達しているときは、ホイールでページがスクロールします。
- デモの操作部品は高さ44ピクセル以上で、キーボードで使えます。表示バーはズーム（1×、2.4×）を示し、落ち着いたら読み上げます。Wide ボタンか T キー（`?wide=on`）で、表示をページの幅いっぱいにし、パネルを下に移します。

```html
<uchusen-rocket rocket="starship" variant="v3" label="Starship Block 3, taken apart" show="apart"></uchusen-rocket>
```

## 対応するブラウザーと実行環境

- パッケージを使うには Node 22 以降が必要です。開発には 22.18 以降が必要です。
- ブラウザーは今のものならどれでも使えます。3D 表示には WebGL が必要で、なければ図のままです。
- テストでは、スマートフォンの幅とパソコンの幅の Chromium と WebKit でデモを動かし、梱包したパッケージを Linux、macOS、Windows の Node 22 と 24 で確かめます。
- `three` `>=0.170.0` と `react` `>=18` は任意の peer 依存です。

## 言語

ドキュメントは英語と日本語です。[docs/guides](..) の各ガイドには [docs/guides/ja](.) に日本語版があり、ドキュメントサイトで切り替えられます。ロケットの名前はふつうの説明の言葉で、どちらの言語でも同じです。

## アーキテクチャ

データは一度だけ書きます。部品は数値の表で、実際のメートルの寸法と、接続する継ぎ目です。メッシュと図は同じ部品片から作るので、互いにも、データとも食い違いません。ルートと `build` のエントリーは、three.js も DOM も読み込みません。要素は 3D 表示のときだけ three.js を読み込みます。

```ts
import { build } from "@johnmorrisdotca/uchusen-rockets/build";

const a = build({ rocket: "falcon-9", variant: "block-5" }).glb().bytes;
const b = build({ rocket: "falcon-9", variant: "block-5" }).glb().bytes;
a.length === b.length; // true
```

メッシュは説明だけで決まる純粋な関数です。同じ説明からは同じバイト列ができます。層の説明は[アーキテクチャ](architecture.md)にあります。

新しい操作部品は、すでにあるものを使うか、広げて作ります。ページの外枠は `scripts/page.ts`（ファミリー共通のヘッダーとページのバー）です。表示バーは `demo/viewBinder.ts`、塗装した地球は `demo/earth.ts`（`mountStillEarth`）です。引き継ぎでは、使った共通部品を書きます。これらの部品は、ページごとの重複301行を置き換えました。バーで133行、チップと見た目の行で85行、表示のリスナーで39行、ヤードの地球で26行、表示・部品・エンジンの言葉で11行、ビルダーのテーマで7行です。

## 開発

Biome でリントを実行し、Vitest と V8 でカバレッジの4項目が下限を満たすことを確認します。Playwright では axe によるデモの検査と Linux Chromium での画像比較を行います。カバレッジの下限は引き上げのみです。

```sh
pnpm install
pnpm check          # lint, types, duplicate detection, coverage, build and package checks
pnpm test:coverage  # Vitest with coverage, followed by the serial timing checks
pnpm verify         # the full gate, including the docs examples and the browser suite
pnpm test:readme    # run every example of the README, the docs and the guides
pnpm test:usage     # every way to use it (CDN, Vite, webpack, React, Vue, Svelte, Angular, iframe, TypeScript, Node), built and opened from the package as npm packs it
pnpm docs:check     # the reference site's checks: every export documented, every example run
pnpm test:demo      # Playwright, including axe and screenshots
pnpm test:e2e:image # the same tests in CI's Playwright image, at 4 CPUs. Playwright arguments go after --
pnpm dev            # the demo on http://127.0.0.1:8275/uchusen-rockets/
pnpm screenshots    # the pictures in docs/images
```

## ロードマップ

`PLANNED_ROCKETS` は、出典のある情報はあるものの、形がまだないロケットの一覧です。今は空です。Ariane 6 にも形ができました。

```ts
import { PLANNED_ROCKETS } from "@johnmorrisdotca/uchusen-rockets";

PLANNED_ROCKETS.map((rocket) => rocket.id).length === 0; // true
```

出典で裏づけられたロケットだけを追加します。
