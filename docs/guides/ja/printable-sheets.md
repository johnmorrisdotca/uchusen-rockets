---
title: 子ども向けの印刷用シート
section: how-to
order: 7
description: 色を塗るロケット、切り抜いて立てるロケット、人やビルとロケットを同じ縮尺で並べた図を、A4 と US レターで、英語、日本語、フランス語で用意します。
---

`/sheets` は、印刷用のシートを SVG の文字列1つで作ります。単位はミリメートルなので、絵の 1 ミリは紙の 1 ミリです。ブラウザにもほかのパッケージにも頼らないので、Node でも、ビルドの途中でも、ページの中でも動きます。シートは3種類あり、実際に飛んだ11種類のロケットで作れます。どのロケットも、出典つきの高さと初飛行がそろっています。

- **ぬりえ** (`colouring`)。ロケットは先を右に向けて、紙いっぱいに横向きに描きます。太い黒線（ふちは1.2ミリ）で描き、細かすぎて色をぬれない線は入れません。下には豆知識が3つあります。高さ（人何人分か）、10階建てのビルの何倍か、この型が初めて飛んだ年です。紙は横向きに使います。
- **きりぬき** (`cutout`)。ロケットが左に立ち、その下に足がついています。実線は切る線、点線は折る線です。太い線に沿って切り、2つの足を点線で折ります。1つは前へ、もう1つは後ろへ折ると、ロケットが立ちます。右側に3つの手順があり、最後の手順には、本物のロケットの高さと紙のロケットの高さが書いてあります。
- **大きさくらべ** (`lineup`)。人、10階建てのビル、6つのロケット（エレクトロン、スペースシャトル、ファルコン9、SLS、サターンV、スターシップ）を、同じ地面の上に同じ縮尺で、低いほうから順に並べます。それぞれの下に番号があります。その下に、番号と名前と高さを並べ、いちばん高いロケットの豆知識を2つ書きます。

絵は、3D ビューや線画と同じ部品から、このパッケージのコードで描きます。高さは出典のある値のままで、なぞったり写したりはしません。スペースシャトルは、オービターのある側から描きます。ロケットの製造会社の名前は印刷せず、ロゴやマークはどのシートにもありません。高さは、その型の出典つきの値（`variantOf(...).facts.height`）です。人（1.8 m）とビル（30 m）は、ほかの大きさ比べの図が使っている `COMPARES` と同じ、比べやすいように丸めた大きさで、特定の人や建物の事実ではありません。

```ts
import { KIDS_ROCKETS, kidsFacts, kidsOrientation, kidsRoom, kidsSvg } from "@johnmorrisdotca/uchusen-rockets/sheets";

console.log(KIDS_ROCKETS.length, "rockets, from", KIDS_ROCKETS[0], "to", KIDS_ROCKETS.at(-1));
console.log(kidsFacts("saturn-v:saturn-v", "ja").join(" "));

const room = kidsRoom("letter", kidsOrientation("cutout"));
const svg = kidsSvg("cutout", "saturn-v:saturn-v", { ...room, lang: "ja" });
console.log(svg.includes("data-fold"), svg.length < 150_000);
```

## 関数

| 関数 | 返すもの |
| --- | --- |
| `KIDS_ROCKETS`, `KIDS_KINDS` | ロケット（`rocket:variant`）と、シートの種類（`colouring`、`cutout`、`lineup`） |
| `kidsSvg(kind, rocket, { widthMm, heightMm, lang })` | シートの SVG 1つ。英語は `en`、日本語は `ja`、フランス語は `fr`。大きさくらべは `rocket` を使いません |
| `kidsRoom(page, orientation)`, `kidsOrientation(kind)` | `a4`、`letter`、`a3`、`tabloid` で絵が使える広さと、紙の向き |
| `kidsFacts(rocket, lang)`, `kidsRocketName(rocket, lang)` | ぬりえの3つの豆知識と、子ども向けのロケット名 |
| `cleanKidsRocket(value)`, `cleanKidsKind(value)` | 外から来た値をロケットや種類として読みます。分からない値は一覧の先頭のものとして扱うので、悪意のある文字列がマークアップに入りません |

## 絵のまわりのページ

ヘッダー（ブランド「Space Program X」、パッケージ名、題名、「なまえ」の線）と、フッター（クレジット、バージョン、日付、デモに戻る QR コード）は、[kazoku-ui の印刷パーツ](https://github.com/johnmorrisdotca/kazoku-ui/blob/main/docs/guides/print.md)の `kid` タイプ（名前 28 pt、本文 18 pt、線 1.2ミリ）です。このパッケージは kazoku-ui に依存しません。ページはデモが組み立て、ページ上のプレビューは印刷するものと同じ要素です。ページの本文の領域が実際に使える広さを測って、`kidsSvg` に渡します。

```ts no-run
import { buildSheet, printCss, printSheet } from "@johnmorrisdotca/kazoku-ui/print";
import { kidsOrientation, kidsSvg } from "@johnmorrisdotca/uchusen-rockets/sheets";

const layout = { page: "a4", orientation: kidsOrientation("colouring"), type: "kid", language: "ja" } as const;
const holder = document.createElement("div");
holder.style.cssText = "position:absolute;inset:0";
const sheet = buildSheet({ ...layout, brand: "Space Program X", packageName: "宇宙船 Uchusen Rockets", title: "サターンV", pages: [holder] });

// 一度、画面の外に置いて、本文の大きさを測る
const style = document.createElement("style");
style.textContent = printCss(layout);
document.head.append(style);
sheet.style.cssText = "position:fixed;left:-10000px;visibility:hidden";
document.body.append(sheet);
const body = sheet.querySelector(".kazoku-body")!.getBoundingClientRect();
sheet.style.cssText = "";
const mm = 25.4 / 96;
holder.innerHTML = kidsSvg("colouring", "saturn-v:saturn-v", { widthMm: body.width * mm, heightMm: body.height * mm, lang: "ja" });
printSheet(sheet);
```

## デモ

[シートのページ](https://johnmorrisdotca.github.io/uchusen-rockets/kids.html)では、シートの種類、ロケット、紙（A4、US レター、A3、タブロイド）を選ぶと、印刷されるとおりのシートが見られます。ブラウザの印刷画面から、印刷も PDF での保存もできるので、PDF のライブラリは使いません。ヘッダーの言語ボタンがシートの言語になり、選んだものはアドレスに残ります。例: `kids.html?sheet=cutout&rocket=saturn-v:saturn-v&paper=letter`。

## 大きさの出どころ

シートのロケットは、その型の高さのとおりに描きます。高さと初飛行に出典のあるロケットだけがシートになり、`test/kids-sheets.test.ts` がそのことと、絵の高さが値と合っていることを確かめます。出典は[型式と出典つきの寸法](variants-and-sources.md)と同じで、`NOTICE.md` に書いてあります。きりぬきの紙のロケットの大きさや、豆知識の「何人分」「何倍」は、出典のある高さから計算した値で、手で書いた数字ではありません。
