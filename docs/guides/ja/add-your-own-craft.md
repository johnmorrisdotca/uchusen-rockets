---
title: 自分の機体を加える
section: how-to
order: 5
description: 自分の機体をコードで書いて、ページやパッケージから加えると、ここにあるロケットと同じように使えます。
---

このパッケージにない機体を加えられます。自分で考えた機体でも、自分で公開する機体のパッケージでもかまいません。関数を1回呼ぶだけで、ほかのロケットと同じ要素、同じ3つの見た目、同じ実寸くらべ、同じ画像の書き出しが使えます。

## 機体をコードで書いて加える

機体は部品の一覧で、部品はメートル単位の形をいくつか並べたものです。形には、輪郭を軸のまわりに回して作る立体（`lathe`）、厚みのある平らな板（`plate`）、線（`lines`）があります。部品の原点は底の中心で、Y が上、正面が +Z です。

```ts
import { addCraft, type Figure, type PartEntry } from "@johnmorrisdotca/uchusen-rockets/craft";
import { build } from "@johnmorrisdotca/uchusen-rockets/build";

const own: Figure = { value: null, source: null, note: "Our own design." };
const record = { kind: "spacecraft", rocket: "lantern", trueTo: ["one"], sourced: { height: own, diameter: own }, joints: {}, painted: null, drawnFrom: "Our own shape." } as const;

const parts: PartEntry[] = [
  {
    record: { ...record, id: "lantern-one-body", name: "Body", height: 12, diameter: 8, stands: { apart: { at: [0, 0, 0] } } },
    pieces: () => [{ kind: "lathe", material: "guest-paper", segs: 48, profile: [[0, 0], [3, 0], [4, 6], [3, 12], [0, 12]], rings: [3, 6, 9], outline: true }],
  },
  {
    record: { ...record, id: "lantern-one-mast", name: "Mast", height: 6, diameter: 0.4, stands: { together: { at: [0, 12, 0] }, apart: { at: [4, 6, 0], turn: [0, 0, -90] } } },
    pieces: () => [{ kind: "lathe", material: "steel", segs: 24, profile: [[0, 0], [0.2, 0], [0.2, 6], [0, 6]], outline: true }],
  },
];

addCraft({
  id: "lantern",
  name: "Lantern",
  madeBy: { value: "Us", source: null },
  variants: [{ id: "one", rocket: "lantern", name: "Lantern", status: "fictional", firstFlight: { value: null, source: null }, slots: ["body", "mast"], facts: { height: own, diameter: own, parts: { body: own, mast: own }, engines: {}, more: {} } }],
  parts,
  materials: { "guest-paper": { color: "#e8d9b0", metal: 0, rough: 0.8, fill: "white" } },
});

const lantern = build({ rocket: "lantern" });
console.log(lantern.svg({ look: "thick" }).startsWith("<svg"), lantern.glb().bytes.length);
```

部品の id は、機体、型式、スロットの名前をハイフンでつないだものです。出典のない寸法は、ここにあるロケットと同じように空欄のままにします。

## ページに出す

要素を読み込む前に、機体を加えてください。そのあと、`rocket` 属性に機体の id を書きます。

```html
<script type="module">
  import "./my-craft.js";
  import "@johnmorrisdotca/uchusen-rockets/element";
</script>
<uchusen-rocket rocket="lantern" look="painted" beside="falcon-9"></uchusen-rocket>
```

`beside` は、ほかのロケットと同じように使えます。名前を書いた機体が、あなたの機体のとなりに実寸で並びます。

## 開いたり回ったりする部品

部品は下から積み重なり、ロケットの段のように1本の軸にそって離れます。別の動きをする部品には、`stands` を書きます。`together`（くっついた姿）と `apart`（離れた姿）のそれぞれで、どこに立ち、x、y、z のまわりに何度回っているかを決めます。要素は、その2つの間を動かして見せます。`null` にすると、その姿では部品が隠れます。

## 好きな場所にロケットを立てる

`beside` は、機体のとなりの地面にロケットを立てます。機体がとても大きいときは、`standRocket` を使うと、機体の上の好きな場所に、本物のロケットを実寸で立てられます。

```ts
import { standRocket } from "@johnmorrisdotca/uchusen-rockets/craft";

const onTop = standRocket("lantern", "with-rocket", "falcon-9", { at: [0, 18, 0] });
console.log(onTop.slots, onTop.parts.length);
```

返ってきたスロットと部品を、あなたの機体の型式に加えてください。

## 材質と出典

部品には、このパッケージの材質を、どれでも名前で使えます。自分の材質と出典の名前は、`guest-` で始めます。材質には、つなぎ目の輪や汚れなどの `skin` と、塗装の見た目で使う自分のシェーダーのコード `paint` を付けられます。

このパッケージにあるロケットの id は使えません。そのため、本物のロケットが置きかわることはありません。

このパッケージのライセンスの対象は、このパッケージのコードだけです。ほかの人のデザインや名前は、その人のものです。公開する前に、使ってよいか確かめてください。
