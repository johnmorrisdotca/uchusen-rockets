---
title: 実際の飛行を見る
section: how-to
order: 6
description: スターシップやファルコン9の実際の飛行を、打ち上げから着陸まで3Dで表示し、ページから操作します。
---

`<uchusen-replay>` は、実際の飛行を3Dで表示します。打ち上げ、切りはなし、エンジンを止めた飛行、大気圏への突入、着陸を見られます。時間のバーがあり、高さ、速さ、発射台からの距離、動いているエンジンの数を表示します。

```html
<uchusen-replay flight="starship-flight-16" camera="chase" playing style="height: 480px"></uchusen-replay>

<script type="module">
  import "@johnmorrisdotca/uchusen-rockets/replay";
</script>
```

3D表示には `three` が必要です。要素が画面に入ったときに読み込みます。WebGLが使えないブラウザーでは、同じ数字とできごととともに、道すじを平らな地図で示します。

## 飛行を選ぶ

`FLIGHT_PATHS` に飛行の一覧があります。スターシップの1回目から16回目までと、ドローン船に着陸するファルコン9です。

```ts
import { FLIGHT_PATHS } from "@johnmorrisdotca/uchusen-rockets/flightpath";

console.log(FLIGHT_PATHS.map((flight) => flight.id));
```

| 属性 | 値 | 省略したとき |
| --- | --- | --- |
| `flight` | `FLIGHT_PATHS` のid | `starship-flight-16` |
| `follow` | `ship`、`booster` | `ship`。宇宙船の道すじがない飛行では `booster` |
| `camera` | `chase`、`ground`、`tower`、`board`、`map` | `chase` |
| `at` | 打ち上げからの秒数：`390`、`T+390`、`T-5` | `0` |
| `speed` | `0.5` や `10` などの数 | `1` |
| `coast` | `fast`、`flown` | `fast` |
| `playing` | 付けるか付けないか | 付けない |
| `lang` | `en`、`ja` | ページの言語 |
| `assets` | フォルダーのURL | パッケージの `assets` フォルダー |
| `earth-texture` | フォルダーのURL | 陸と海を1色ずつで表示 |

`coast="fast"` では、エンジンを止めて飛ぶ長い時間を速く再生します。`coast="flown"` では、実際の時間どおりに再生します。

ファルコン9の着陸では、`tower` のカメラはドローン船の上にあります。

## スクリプトから操作する

`play()`、`pause()`、`seek(秒)`、`jump(できごとのid)` で時間を操作します。`events` はできごとの一覧で、`look()` はカメラの向き、傾き、拡大を変えます。

```ts no-run
import type { ReplayState, UchusenReplay } from "@johnmorrisdotca/uchusen-rockets/replay";

const replay = document.querySelector("uchusen-replay") as UchusenReplay;
replay.addEventListener("uchusen-replay", (event) => {
  const { ready, playing, ended } = (event as CustomEvent<ReplayState>).detail;
  console.log(ready, playing, ended);
});
replay.jump("booster-caught");
replay.look({ yaw: 30, zoom: 2 });
```

`uchusen-replay` イベントは、状態が変わったときに発生します。フレームごとには発生しません。`jump()` は飛行を読み込んだあとに使えるので、`ready` を待ってください。

## 地球の写真を使う

`earth-texture` には、`day-2048.webp`、`night-2048.webp`、`clouds-2048.webp` の3枚が入ったフォルダーを指定します。3枚の写真は `@johnmorrisdotca/chikyu-earth` に入っています。小さい画面やタッチ画面では、`-1024` の写真を読み込みます。

## 記録と計算

画面の表示で、その瞬間の数字が何にもとづくかがわかります。時間のバーでは、飛行全体について同じことがわかります。

| 表示 | 意味 |
| --- | --- |
| 記録 | 中継の画面や、公開された記録による |
| 予定の時刻 | 打ち上げ前に発表された予定の時刻 |
| 計算 | わかっている点の間を計算 |

高さと速さと、公開された値との差は、それぞれの道すじの `within` に書かれた範囲内です。雲、炎、水蒸気と、フラップ・フィン・着陸脚の角度と、姿勢を制御できなくなった機体の回り方は、絵として足したもので、記録ではありません。ファルコン9の発射台は簡単な形で、本物の発射台を再現したものではありません。

失われた機体の飛行は、通信がとだえたところで終わり、そのことを文で伝えます。

## 描画の速さ

1秒に最大60回描き、画面が追いつかないときは30回にします。止めているとき、画面の外にあるとき、タブが隠れているとき、飛行が終わったときは、何も描きません。動きを減らす設定の人には、`playing` があっても、再生を押すまで止まった絵を表示します。
