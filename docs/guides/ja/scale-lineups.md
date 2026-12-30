---
title: 同じ縮尺で並べる
section: how-to
order: 6
description: ロケットを同じ基準線の上に同じ縮尺で、定規・人・建物とともに並べます。要素としても SVG のテキストとしても使えます。
---

`<uchusen-lineup>` は、ロケットを同じ縮尺で横に並べます。ブロック4がブロック3より高いことや、ファルコン9がスターシップのブースターの中に2本入ることが、一目でわかります。

![ブロック1、2、3、4を同じ縮尺で並べた図。定規、エッフェル塔、自由の女神像、747-400、10階建てのビル、人が添えられている。](../../images/compare.jpg)

## 要素

```html
<uchusen-lineup items="starship:v1,starship:v2,starship:v3,starship:v4,building,person" unit="3" ruler labels></uchusen-lineup>
```

| 属性 | 内容 |
| --- | --- |
| `items` | `rocket:variant` のキーと、比較用の `person`（人）、`building`（建物）、`liberty`（自由の女神像）、`jet`（747-400）、`tower`（エッフェル塔）を並べます。このほか、Tatemono Towers の `LANDMARKS` にあるものは `landmark:<id>` で指定します。未知の項目は省かれます。 |
| `unit` | 1メートルあたりのピクセル数。 |
| `fill` | `幅,高さ`（ピクセル）。いちばん高いものが高さいっぱいになり、地面が下の近くに来るように描きます。幅は指定より狭くなりません。`unit` と `fit` より優先します。3つ目の数字を指定すると、上にそのぶんの余白を空けます。 |
| `look`、`view`、`show` | `<uchusen-rocket>` と同じです。 |
| `ruler`、`labels` | スイッチ。縮尺の定規と、各項目の下の名前。 |
| `lang` | `ja` にすると、比較対象と、日本語の名前がある機体を日本語で表示します。指定しない場合は、ページの `lang` に従います。 |
| `clouds` | 高さ600〜2,000 mにやわらかい雲を描きます。いちばん高いタワーの手前を通る雲もあります。図の上端が600 mより低いときは、遠くに小さな雲を描きます。雲は画面に表示されている間だけゆっくり動きます。端末で動きを減らす設定にすると動きません。初めはオフです。`lineupSvg` では `clouds: true` を指定します。 |
| `real` | `on` にすると、艦隊の機体と同じ縮尺で実在する4機を横向きに並べます。艦隊の機体を表示する場合に使えます。 |

各項目の名前は、何の機体かがわかる形にします。型の名前だけではわからないときは、機体の名前を付けます（例：「スターシップ V2」）。図の下では、長い名前を短い2行に分けます（例：「スターシップ V1」と「初飛行」）。

`view` で指定しない限り正面を表示します。ただし、打ち上げ形態のスペースシャトルはオービターが見えるように向きを変えます。彩色の見た目では、黒い部分に細い明るいふちが付き、暗い背景でも見えます。

## デモページで

デモの[「比べる」タブ](https://johnmorrisdotca.github.io/uchusen-rockets/#compare)では、最初に図を表示します。図は枠の高さいっぱいに描き、枠より横に長いときは横にスクロールします。図の横（スマートフォンでは下）には、検索欄、「すべて外す」、種類（すべて、ロケット、SPX 艦隊、スターベース、タワーと建物）、すべての名前の一覧があります。選んだ名前は、チェックを付けて先頭に並べます。名前を押すと、図に追加したり外したりできます。最初の表示は、枠に収まる組み合わせです（スターシップ、サターンV、ファルコンヘビー、自由の女神像、エッフェル塔、人）。ラベルが原因で横スクロールになるほど枠が狭いときは、ラベルを上下2段に互い違いに並べます。タワーと建物の一覧は、Tatemono Towers のものです。SPX の船が図にあるときは、「実在の機体と比べる」のチェックボックスで、実在の機体の表示を切り替えられます。下には数値の表があります。パソコンでは「全画面表示」で、図と選択肢を画面いっぱいに広げられます。

## SVG のテキストとして

`build` エントリーの `lineupSvg` は、DOM なしで同じ図を作ります。サーバーやビルド処理に向いています。

```ts
import { lineupSvg } from "@johnmorrisdotca/uchusen-rockets/build";

const picture = lineupSvg({ items: ["starship:v3", "falcon-9:block-5", "person"], unit: 4, ruler: true, labels: true });
console.log(picture.width, picture.height, picture.svg.startsWith("<svg"));
console.log(picture.items.map((item) => `${item.label}: ${item.height} m`));
```

## 実在する機体との比較

艦隊の機体を並べるときに `real="on"`（`lineupSvg` では `real: true`）を指定すると、スターシップとスーパーヘビーの全段、サターンV、SLS ブロック1、国際宇宙ステーションを同じ縮尺で表示します。ロケットの先端は右を向き、ステーションは長軸を横にします。それぞれに名前と出典つきの長さが表示されます。図にすでに並んでいるロケットは、もう一度描きません。`REAL_CRAFT` に比較する機体の一覧があり、`lineupSvg` の戻り値の `real` にも表示した機体が入ります。

```ts
import { lineupSvg } from "@johnmorrisdotca/uchusen-rockets/build";

const picture = lineupSvg({ items: ["fleet-02:fleet-02"], unit: 3, filter: "fleet", labels: true, real: true });
console.log(picture.real.map((craft) => `${craft.label}: ${craft.height} m`));
```

## 比較用の形

人（1.8 m）と10階建てのビル（30 m）は、縮尺の目安として切りのよい高さを使います。ほかの三つの図には、公表された高さを使います。

- `liberty` は自由の女神像で、地面からたいまつの先までの 92.99 m を 93 m に丸めています。[米国国立公園局の寸法表](https://www.nps.gov/stli/learn/historyculture/statue-statistics.htm)
- `jet` は 747-400 で、尾翼の先までの高さは 19.4 m です。[ボーイングの空港計画用の資料](https://www.boeing.com/content/dam/boeing/v2/airports/acaps/747-400_Rev_F.pdf)
- `tower` はエッフェル塔で、2022年に設置されたアンテナの先まで 330 m です。[エッフェル塔の公式解説](https://www.toureiffel.paris/en/news/history-and-culture/300-330-meters-story-towers-height)

### 図の出どころ

747 は、このパッケージで描いた 747-400 です。白い機体に帯が1本入っているだけで、航空会社名はありません。4基のエンジンが見えるように、少し斜めから描いています。寸法は[ボーイングの空港計画用の資料](https://www.boeing.com/content/dam/boeing/v2/airports/acaps/747-400_Rev_F.pdf)によります。

人、ビル、自由の女神像、エッフェル塔は、任意の peer 依存の `@johnmorrisdotca/tatemono-towers` が描きます。

```sh
npm install @johnmorrisdotca/tatemono-towers
```

要素は、そのどれかが画面に表示されるときに tatemono-towers を読み込みます。`lineupSvg` には `landmarks` としてパッケージを渡します。パッケージがないときは、高さを示す印だけになります。

```ts
import { COMPARES, lineupSvg } from "@johnmorrisdotca/uchusen-rockets/build";

const picture = lineupSvg({ items: ["saturn-v:saturn-v", "tower", "liberty"], unit: 2, landmarks: await import("@johnmorrisdotca/tatemono-towers") });
console.log(picture.width, COMPARES.liberty.width);
```

## すべてのロケットを同じ縮尺で

![すべてのロケットを同じ縮尺の線画で、定規・建物・人と並べた図。](../../images/family.jpg)

ほかのメーカーのロケットも同じ縮尺を共有し、それぞれが自分の出典を示します。高さはすべて出典つきの `Figure` なので、並べた図にデータにない大きさが出ることはありません。出典つきの高さがない型式は、推測で描かずに省かれます。
