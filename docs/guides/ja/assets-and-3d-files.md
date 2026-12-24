---
title: すぐ使えるファイルと3Dモデル
section: how-to
order: 9
description: 同梱の .glb と .svg をそのまま使い、build で自分用を作り、その中身も確認します。
---

`@johnmorrisdotca/uchusen-rockets/assets/` に同梱の SVG 図面と GLB メッシュがあります。ページやほかのソフトでそのまま使えます。艦隊の宇宙船全体のメッシュは実行時に生成します。

## 何があるか

| ファイル | 内容 |
| --- | --- |
| `starship-v3.glb` | コードで作ったロケットのメッシュ。部品はスロット名（`booster`、`ship`）のノードになり、線画の見た目の線は線プリミティブとして入っています。 |
| `starship-v3-booster.glb`、`starship-v3-ship.glb` | 部品ひとつずつ。 |
| `starship-v3.svg`、`starship-v3.thick.svg`、`starship-v3.painted.svg` | 組み上げた全体を、見た目ごとに。 |
| `starship-v3-apart.svg`、`starship-v3-booster.svg` | 分解した姿と、部品ひとつ。 |
| `parts/raptor-vacuum.glb` | 小さな部品。 |
| `models/starship-v3-booster.glb` | 彩色モデル。CC BY 4.0。 |

すべてメートル単位で、Y が上、部品の底が軸上にあり、風上側が +Z です。位置と法線はビット数の少ない数値（`KHR_mesh_quantization`）で入っていて、three.js などのビューアーはデコーダーなしで読めます。`models/` の彩色モデルはさらに圧縮してあり、デコーダーが必要です。下の説明を見てください。

## そのまま使う

```html
<img src="https://cdn.jsdelivr.net/npm/@johnmorrisdotca/uchusen-rockets@0/dist/assets/starship-v3.svg" alt="スターシップ ブロック3">
```

`assetPathOf(options)` は、オプションに対応するファイルのパスを返します。対応するファイルが同梱されていなければ `null` です。

```ts
import { assetPathOf } from "@johnmorrisdotca/uchusen-rockets";

console.log(assetPathOf({ rocket: "falcon-9", variant: "block-5", show: "apart", look: "thick" }));
console.log(assetPathOf({ rocket: "falcon-9", variant: "block-5", view: "side" }));
```

## 彩色モデルを自分で読み込む

`models/` のファイルは `EXT_meshopt_compression` で圧縮してあり、大きさは半分以下です。`<uchusen-rocket>` 要素は、これを自動で展開します。自分の `GLTFLoader` で読み込むときは、three.js に付いているデコーダーを渡してください。渡さないと読み込めません。

```ts no-run
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const { scene } = await loader.loadAsync("/static/uchusen-assets/models/starship-v3-ship.glb");
```

中の画像は WebP（`EXT_texture_webp`）です。three.js は、追加の設定なしで読み込めます。WebP を読めないソフトでは、画像のあるモデルは開けません。

デコーダーは WebAssembly を使います。コンテンツセキュリティポリシーのあるページでは、`script-src 'wasm-unsafe-eval'` で許可してください。圧縮したファイルを読めないソフトで使うときは、`npx @gltf-transform/cli copy starship-v3-ship.glb plain.glb` で圧縮していないファイルを作れます。ここにあるほかの `.glb` と、`build` で作る `.glb` は圧縮していません。

配布している `.glb` と `.svg` は、`build` の結果と同じ絵になり、ファイルは小さくしてあります。同じ頂点は一つにまとめ、使わないグラデーションは省き、パスは短く書いています。そのため、`build` のバイト列とは一致しません。

## 自分で作る

`build` は、Node でもブラウザーでも、依存なしで同じバイト列を作ります。同じ記述からは必ず同じバイト列ができます。現在時刻も乱数も使いません。

```ts
import { build } from "@johnmorrisdotca/uchusen-rockets/build";

const rocket = build({ rocket: "saturn-v" });
const glb = rocket.glb();
console.log(glb.bytes.length, "bytes,", glb.triangles, "triangles");
console.log(rocket.svg({ look: "painted", view: "side" }).length, "characters of SVG");
```

Node でファイルに書くには `writeFileSync("saturn-v.glb", glb.bytes)` とします。

## サイズの上限

実在のロケットでは、同梱メッシュの上限は600 KiB、図面は80 KiBです。艦隊の図面の上限は512 KiB、単体の部品は1 MiBです。彩色モデルは上限8 MiBで、彩色表示を選ぶと読み込みます。ブラウザーのテストで各シーンの負荷を測ります。

```ts
import { build } from "@johnmorrisdotca/uchusen-rockets/build";

const size = build({ rocket: "starship", variant: "v4" }).glb().bytes.length;
console.log(size < 600_000);
```

## 彩色モデルとクレジット

`models/` のファイルは、他の人がライセンスを付けて公開した作品に由来します。彩色したロケットは、表示している部品のクレジットを添えなければなりません。どれがそのロケットのものかは `check(description).credits` が教えます。規則は[ライセンスとクレジット](licences-and-credits.md)にあります。
