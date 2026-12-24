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

`FLIGHT_PATHS` に飛行の一覧があります。スターシップの1回目から16回目までと、ドローン船に着陸するファルコン9、ブースター3本がすべて着陸するファルコンヘビーです。

```ts
import { FLIGHT_PATHS } from "@johnmorrisdotca/uchusen-rockets/flightpath";

console.log(FLIGHT_PATHS.map((flight) => flight.id));
```

| 属性 | 値 | 省略したとき |
| --- | --- | --- |
| `flight` | `FLIGHT_PATHS` のid | `starship-flight-16` |
| `follow` | `ship` や `booster` など、機体のid | その飛行の最初の機体 |
| `camera` | `chase`、`ground`、`tower`、`board`、`map`、または `board:grid-fin` のように `board:` と機体のカメラのid | `chase` |
| `second` | 小さい画面に出す機体のid | `follow` とは別の機体 |
| `second-camera` | `camera` と同じ | `chase` |
| `inset` | `off` で小さい画面を隠す | 小さい画面を出す |
| `inset-size` | `small`、`medium`、`large` | `small` |
| `inset-side` | `right`、`left` | `right` |
| `at` | 打ち上げからの秒数：`390`、`T+390`、`T-5` | `0` |
| `speed` | `0.5` や `10` などの数 | `1` |
| `coast` | `fast`、`flown` | `fast` |
| `playing` | 付けるか付けないか | 付けない |
| `lang` | `en`、`ja` | ページの言語 |
| `assets` | フォルダーのURL | パッケージの `assets` フォルダー |
| `earth-texture` | フォルダーのURL | 陸と海を1色ずつで表示 |

`coast="fast"` では、エンジンを止めて飛ぶ長い時間を速く再生します。`coast="flown"` では、実際の時間どおりに再生します。

ファルコン9の着陸では、`tower` のカメラはドローン船の上にあります。

ファルコンヘビーの飛行 `falcon-heavy-arabsat-6a` には、機体が4つあります。横のブースター `side-left` と `side-right`、中央のブースター `booster`、上段 `ship` です。横のブースターは、2つの着陸地点に同時に降ります。大小の画面に1本ずつ映ります。このとき `tower` のカメラは、着陸地点の横にあります。

## 機体のカメラから見る

`board` では、追いかけている機体に固定したカメラから見ます。機体が回っても、向きを変えても、着陸するときも、カメラは取り付けた場所から動きません。カメラは機体ごとにいくつかあり、大きい画面と小さい画面で別のカメラを選べます。`hullCameras(rocket, variant)` で、このパッケージのどのロケットのカメラも一覧にできます。`replay.hullCameras` は、追いかけている機体で今使えるカメラの一覧です。フェアリングのカメラは、フェアリングが切りはなされたあと、まもなく使えなくなります。

●は、実物の同じ場所に、同じ向きのカメラがあると出典でわかるものです。○は、このパッケージが選んだ位置です。カメラの位置をメートルで書いた出典はありません。そのため、高さ、角度、写る範囲の数値は、どれもこのパッケージがモデルに合わせて決めたものです。

```ts no-run
import type { UchusenReplay } from "@johnmorrisdotca/uchusen-rockets/replay";

const replay = document.querySelector("uchusen-replay") as UchusenReplay;
for (const { id, name, basis } of replay.hullCameras) console.log(id, name.ja, basis);
replay.setAttribute("camera", "board:grid-fin");
replay.setAttribute("second-camera", "board:ship-engines");
```

`<uchusen-rocket>` 要素でも、すべてのロケットで同じカメラを使えます。`aboard="grid-fin"` のように指定します。

## それぞれの機体を追いかける

機体が切りはなされると、大きい画面の右下に小さい画面が開きます。別の機体の今の様子を、高さと速さと一緒に表示します。小さい画面のすみにある矢印2本のボタンを押すと、飛行の同じ瞬間のまま、大小の画面が入れかわります。機体が3つ以上ある飛行では、小さい画面の下に名前が並び、どの機体を出すかを選べます。×のボタンで小さい画面を隠せます。もう一度出すのも、同じ場所のボタンです。

機体には、それぞれ名前の札が付きます。札か機体そのものを押すと、その機体を追いかけます。画面の外にいる機体の札は、その機体がいる側の端に、機体までの距離と一緒に出ます。

エンジンを止めて飛ぶ長い時間を速く再生するのは、どちらの画面の機体も、エンジンを動かしておらず、空気のある高さにもいないときだけです。小さい画面は、機体の飛行が終わると、その様子を何秒か見せてから閉じます。追いかけている機体の飛行が先に終わったときは、その瞬間から別の機体の続きを見るためのボタンが出ます。

`crafts` は、追いかけられる機体の一覧です。`swap()` は大小の画面を入れかえます。

```ts no-run
import type { UchusenReplay } from "@johnmorrisdotca/uchusen-rockets/replay";

const replay = document.querySelector("uchusen-replay") as UchusenReplay;
for (const { id, name, parted, ending } of replay.crafts) console.log(id, name, parted, ending);
replay.setAttribute("follow", "booster");
replay.setAttribute("second", "ship");
```

## 画面ごとに向き、位置、大きさを変える

2つの画面は、別々に動かせます。片方を動かしても、もう片方の画面とページは変わりません。

| 画面の中での操作 | すること |
| --- | --- |
| ドラッグ、または矢印キー | カメラが機体のまわりを回る |
| 2本の指でドラッグ、または右ボタンでドラッグ | 見える位置をずらす |
| 2本の指を広げる・せばめる、ホイール、または `+` と `-` | 拡大・縮小する |
| Shiftを押しながらドラッグ、またはShiftと左右の矢印キー | 画面を傾ける |
| `0` | 機体に戻る |

小さい画面には、専用のボタンがあります。ポインターを重ねたとき、キーボードで選んだとき、タップしたときに、小さい画面の上に出ます。拡大と縮小、カメラ、大きさ、左右の位置、機体に戻るボタンです。大小の画面を入れかえると、カメラと見え方も、それぞれの機体と一緒に移ります。

`<kazoku-view-controls>` のバーを要素につなぐと、大きい画面はそのバーで操作します。

大きい画面の向き、位置、大きさを変えている間は、「宇宙船に戻る」のようなボタンが画面に出ます。

スクリプトでは、`look()` で大きい画面のカメラを動かします。`yaw` と `tilt` では、カメラが機体のまわりを回ります。`pan` と `nod` では、カメラが今いる場所で向きだけを変えます。追いかけている機体と一緒に飛びながら、別の方向を見られます。`roll` は画面を傾け、`zoom` は全体を大きく見せます。角度の単位は度です。`centre()` で、追いかけている機体に戻ります。小さい画面を動かすときは、`"small"` を付けます。

```ts no-run
import type { UchusenReplay } from "@johnmorrisdotca/uchusen-rockets/replay";

const replay = document.querySelector("uchusen-replay") as UchusenReplay;
replay.look({ pan: -90, nod: 10, zoom: 3 });
replay.look({ yaw: 45, zoom: 2 }, "small");
replay.centre();
replay.centre({}, "small");
```

## スクリプトから操作する

`play()`、`pause()`、`seek(秒)`、`jump(できごとのid)` で時間を操作します。`events` は、すべての機体のできごとの一覧です。`jump()` は、そのできごとの機体を追いかけます。

```ts no-run
import type { ReplayState, UchusenReplay } from "@johnmorrisdotca/uchusen-rockets/replay";

const replay = document.querySelector("uchusen-replay") as UchusenReplay;
replay.addEventListener("uchusen-replay", (event) => {
  const { ready, playing, ended } = (event as CustomEvent<ReplayState>).detail;
  console.log(ready, playing, ended);
});
replay.jump("booster-caught");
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

ファルコン9の第2段については、高さや速さの記録が公開されていません。第2段の道すじは、打ち上げの予定表の時刻と、衛星を放した軌道から計算したものです。その軌道は、高さが298〜303 km、赤道に対する傾きが53.0度です。道すじは、第2段が最初の軌道に乗ったすぐあとで終わります。左右に分かれて落ちるフェアリングは絵として足したもので、衛星は表示していません。

失われた機体の飛行は、通信がとだえたところで終わり、そのことを文で伝えます。

## 描画の速さ

1秒に最大60回描き、画面が追いつかないときは30回にします。止めているとき、画面の外にあるとき、タブが隠れているとき、飛行が終わったときは、何も描きません。動きを減らす設定の人には、`playing` があっても、再生を押すまで止まった絵を表示します。
