---
title: ページにロケットを置く
section: how-to
order: 20
description: CDN や iframe からの読み込み、ページに入れるコードの方法、コード作成ツール、同じ縮尺の並び、React を説明します。
---

[English](../tour-embed.md)

## どこでも使う

バンドラーを使わないページは、three.js の import map を付けて、CDN から要素を読み込みます。

```html
<script type="importmap">
  { "imports": { "three": "https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.js", "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.186.1/examples/jsm/" } }
</script>
<script type="module" src="https://cdn.jsdelivr.net/npm/@johnmorrisdotca/uchusen-rockets@0/dist/element.js"></script>
<uchusen-rocket rocket="falcon-heavy" look="thick" view="below"></uchusen-rocket>
```

スクリプトを使えないページは、埋め込みページを iframe で表示します。

```html
<iframe src="https://johnmorrisdotca.github.io/uchusen-rockets/embed.html?rocket=starship&variant=v3&look=line" title="Starship Block 3" style="width:100%;max-width:480px;aspect-ratio:3 / 4;border:0"></iframe>
```

## 自分のサイトに載せる

図は使ってもらうためのものです。デモは、画面のロケットのコードを6つの方法でコピーします。CDN のスクリプトと要素、埋め込みページの iframe（スクリプトを使えないサイト向け）、モジュール、SVG、データアドレス、パッケージ内の画像へのリンクです。SVG と PNG の保存もできます。それぞれの説明は [docs/embed.md](../../embed.md) にあります。

塗装モデルのロケットには、表示している部品の CC BY のクレジットが、そのすべてに書き込まれます。線画にはクレジットがなく、このパッケージが自分で塗る型式にもありません。

```ts
import { attributesFromOptions, embedCode, optionsFromAttributes, rocketFromParams, rocketToParams } from "@johnmorrisdotca/uchusen-rockets";

const options = { rocket: "falcon-9", variant: "block-5", look: "thick", view: "below", show: "apart" };
const attributes = attributesFromOptions(options);
function read(name: string) {
  return Object.hasOwn(attributes, name) ? attributes[name] : null;
}
const back = optionsFromAttributes(read);
back.rocket; // "falcon-9"
rocketToParams(options).get("show"); // "apart"
rocketFromParams(rocketToParams(options)).view; // "below"
embedCode(options, "iframe").includes("embed.html"); // true
embedCode({ rocket: "starship", variant: "v3", look: "painted" }, "element").includes("Clarence365"); // true
embedCode({ rocket: "starship", variant: "v3", look: "line" }, "element").includes("Clarence365"); // false
```

| 属性 | 値 |
| --- | --- |
| `rocket` | `starship`、`falcon-9`、`hubble`、`fleet-ship-01` などの `ROCKETS` のキー。 |
| `variant` | `ROCKETS[rocket].variants` の ID。Starship の `v3` や Starlink の `f9-2` など。省略すると、そのロケットの `defaultVariant` を使います。 |
| `show` | `together`、`apart`、または部品：`booster`、`ship`、`first-stage`、`second-stage`、`fairing`、`trunk`、`capsule`、`centre`、`side-left`、`side-right`、それに各ロケット独自の `descent`、`ascent`、`csm`、`docking-module`、`soyuz`、`adapter`、`station`、`telescope` など |
| `look` | `line`、`thick`、`painted` |
| `view` | `three-quarter`、`front`、`back`、`side`、`below` |
| `sun` | 機体の座標系での太陽の方向を3つの数で指定します（`sun="1, 0.2, -0.5"`）。宇宙と同じように、そこからの光1つで、反対側は暗くなります。省略するとショールームの照明です |

今のカタログは、パッケージから一覧にできます。

```ts
import { ROCKETS } from "@johnmorrisdotca/uchusen-rockets";

console.log(Object.keys(ROCKETS));
ROCKETS.starlink.variants.map((variant) => variant.id).join(","); // "f9-1,f9-2"
```

`look` を変えても角度は保ちます。`show` の変更はアニメーションで動き、動きを減らす設定では切り替わります。部品を1つだけ表示すると枠いっぱいになり、その部品の寸法が載ります。どの見た目も、すべての型式とすべての部品の組み合わせで使えます。正面は風を受けるタイルの側、背面は鋼の側です。ミールは基本モジュールとクバントを端どうしでつないだものです。クバント2、クリスタル、スペクトル、プリローダ、太陽電池パドルは描きません。NASA SP-4225 に取り付け位置が書かれていないためです。

<p align="center"><img alt="The code builder: a row of makers, rockets, variants, parts, looks and views beside the rocket, and under it the embed panel: a size, ten tabs from HTML to Image link, the drawing beside the code, and Copy code, Open the embed page and Read the docs." src="https://raw.githubusercontent.com/johnmorrisdotca/uchusen-rockets/main/docs/images/builder.jpg" width="820"></p>

<p align="center"><img alt="The demo on a phone, the rocket on a screen 390 pixels wide." src="https://raw.githubusercontent.com/johnmorrisdotca/uchusen-rockets/main/docs/images/phone.jpg" width="320"></p>

[打ち上げたロードスターのデモ](https://johnmorrisdotca.github.io/uchusen-rockets/?rocket=roadster&variant=first-generation&date=2027-05-13)は、選んだ UTC の日付の太陽の光で車を照らします。デモは今日の日付で始まり、日付を変えるとアドレスに残し、予測の範囲外ではショールームの照明を使います。軌道の予測は車の位置だけで姿勢を測っていないため、表示では車を固定した右手系（モデルの X は黄道の X、上は黄道の Z、先端は黄道の -Y）に置きます。光は、予測した位置から太陽の方向を指します。

## コード作成ツール

[コード作成ツール](https://johnmorrisdotca.github.io/uchusen-rockets/builder.html)は1画面です。メーカー、ロケット、型式、部品、見た目、視点、エンジンを選んでロケットを確かめ、6つの方法のどれか、または React、Vue、Angular、Svelte 向けのコードをコピーします。デモの「Put this rocket on your site」は同じパネル（ファミリー共通の `<kazoku-embed-panel>`）です。大きさ、コードの横の図、Save SVG と Save PNG、Open the embed page、Read the docs があります。塗装モデルのロケットのクレジットはコードの下に出ます。`ROCKETS`、`showsOf`、`embedCode`、`paintedCredit` から作るので、パッケージのロケットが増えれば、そのまま選べます。

## 同じ縮尺で並べる

`<uchusen-lineup>` は、ロケットを1本の基準線に同じ縮尺で並べ、ものさし、人、建物を添えます。

```html
<uchusen-lineup items="starship:v1,starship:v2,starship:v3,starship:v4,building,person" unit="3" ruler labels></uchusen-lineup>
```

## React

```jsx
import { UchusenRocket } from "@johnmorrisdotca/uchusen-rockets/react";

<UchusenRocket rocket="starship" variant="v3" show="apart" look="thick" />;
```
