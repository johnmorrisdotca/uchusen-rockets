---
title: 短いミッションに挑戦する
section: how-to
order: 7
description: 実際の飛行の短い場面を、ページに置けます。どれも目標は1つ、結果は3段階です。それぞれの始まり方と、結果の決め方も説明します。
---

`<uchusen-short>` では、実際の飛行の短い場面で、自分で操縦して1つの目標に挑戦できます。ミッションは12あり、やさしい順に並んでいます。着陸は30秒から1分ほど、打ち上げは2～3分ほどで終わります。

```html
<uchusen-short mission="bullseye" style="height: 480px"></uchusen-short>

<script type="module">
  import "@johnmorrisdotca/uchusen-rockets/short";
</script>
```

ミッションの飛行には、[`<uchusen-land>`](land-by-hand.md) か [`<uchusen-launch>`](launch-by-hand.md) を使います。キー、画面での操作、壊れ方は、それぞれのガイドと同じです。3D表示には `three` が必要です。WebGLが使えないブラウザーでは、平らな図を見ながら操縦します。

要素が表示するのは、飛行と点数です。目標と結果の段階は、`uchusen-short` イベントを使って、ページの側で表示します。

| 属性 | 値 | 省略したとき |
| --- | --- | --- |
| `mission` | 下の12のうちの1つ | `jacklyn` |
| `assist` | `both`、`lean`、`power`、`none` | `both` |
| `speed` | `1`、`2`、`4`、`8`。打ち上げの時間を実際の何倍の速さで進めるか。着陸はいつも1倍 | `to-spare` と `eight` は `4`、`last-push` は `2` |
| `lang` | `en`、`ja` | ページの言語 |
| `assets` | フォルダーのURL | パッケージの `assets` フォルダー |
| `earth-texture` | フォルダーのURL | 陸と海を1色ずつで表示 |

## 12のミッション

| `mission` | 名前 | 目標 | 達成 | 良い | すばらしい | 時間の目安 |
| --- | --- | --- | --- | --- | --- | --- |
| `jacklyn` | ニューグレンを Jacklyn へ | 第1段を、台船の中心の近くに着陸させます。 | 船に着陸 | 中心から12 m以内 | 中心から4 m以内、着いたときの速さ8 km/h以下 | 1分 |
| `sixty` | 衛星60機とブースター1本 | 第1段を、ドローン船の中心の近くに着陸させます。 | 船に着陸 | 中心から10 m以内 | 中心から3 m以内、着いたときの速さ8 km/h以下 | 30秒 |
| `last-push` | 最後のひと押し | 第2段を操縦して軌道に乗せ、軌道をできるだけ丸くします。 | 軌道に乗る | 高い所と低い所の差が130 km以内 | 高い所と低い所の差が100 km以内 | 3分 |
| `to-spare` | 推進剤を残して | 発射台から軌道まで飛び、推進剤をできるだけ多く残します。 | 軌道に乗る | 推進剤を5,000 kg以上残す | 推進剤を6,500 kg以上残す | 2分 |
| `first-ship` | 初めての船への着陸 | 第1段を、ドローン船にまっすぐ、そっと降ろします。 | 船に着陸 | 着いたときの速さ10 km/h以下、傾き3°以下 | 着いたときの速さ7 km/h以下、傾き1°以下 | 30秒 |
| `two-at-once` | 2本つづけて | 左右のブースターを1本ずつ、着陸地点の中心の近くに降ろします。 | 陸に着陸 | 中心から12 m以内 | 中心から4 m以内 | 1分 |
| `bullseye` | ど真ん中 | ドローン船の中心のできるだけ近くに着陸させます。 | 船に着陸 | 中心から5 m以内 | 中心から1.3 m以内、実際の着陸と同じ近さ | 30秒 |
| `slide` | 横すべりを止める | 脚が甲板につく前に、横に流れる動きを止めます。 | 船に着陸 | 横の速さ6 km/h以下 | 横の速さ3 km/h以下 | 30秒 |
| `eight` | 8基のエンジン | 79秒後に9基のエンジンのうち1基が止まっても、軌道まで飛びます。 | 軌道に乗る | 推進剤を5,000 kg以上残す | 推進剤を6,200 kg以上残す、高い所と低い所の差が100 km以内 | 3分 |
| `arms` | アームの間へ | スーパーヘビーを、発射タワーのアームの間に降ろします。 | アームでキャッチ | 中心から2.5 m以内 | 中心から1 m以内、キャッチのときの速さ6 km/h以下 | 40秒 |
| `nearly-empty` | 残りわずか | 推進剤がなくなる前に着陸させ、できるだけ多く残します。 | 船に着陸 | 推進剤を700 kg以上残す | 推進剤を1,400 kg以上残す | 30秒 |
| `flip` | 起き上がってキャッチ | 宇宙船を間に合うように起こし、アームの間に降ろします。 | アームでキャッチ | 中心から2.5 m以内 | 中心から1 m以内、キャッチのときの速さ6 km/h以下 | 40秒 |

時間の目安は、補助を両方つけ、`speed` を指定せずに一度操縦して測ったものです。

上の段階には、その前の段階の条件もすべて必要です。機体が失われたときは、段階はつきません。

`two-at-once` では2回操縦します。1回目のあとに `play()` を呼ぶと、2回目が始まります。段階は、2回のうち低いほうで決まります。

実際の着陸と比べるのは `bullseye` だけです。中心から1.3 mという、測った値が資料にあるのは、この着陸だけだからです。ほかの条件は、このパッケージが決めた値です。

## 補助を選ぶ

| `assist` | コンピューターがすること | 自分ですること |
| --- | --- | --- |
| `both` | 機体の傾きと出力の調整 | 着陸では動かす向きを決める。打ち上げでは向きを変えることもできる |
| `lean` | 機体の傾きの調整 | 出力の調整。着陸では動かす向きも決める |
| `power` | 出力の調整 | 機体を傾けること |
| `none` | なし | すべて |

いちばん良かった段階は、補助ごとに、閲覧者のブラウザーの中だけに残ります。

## それぞれの始まり方

| ミッション | 始まり |
| --- | --- |
| `sixty`、`last-push`、`two-at-once`、`arms`、`flip` | 実際の飛行の、計算で求めた道すじから。[飛行の道すじ](flight-paths.md)を使っています |
| `to-spare`、`eight` | 発射台から。2019年11月のファルコン9の、公表されている重さを使っています。`eight` の実際のロケットは、2012年の、もっと小さい機体でした。当時と同じように、79秒後にエンジンが1基止まります |
| `jacklyn` | 推定。道すじの記録が見つからなかったため、高さ、速さ、重さも推定です |
| `first-ship`、`bullseye`、`slide`、`nearly-empty` | 推定。2019年11月のファルコン9が落ちてくる動きを、その飛行の船に当てはめています。`slide` の横に流れる速さと、`nearly-empty` の推進剤の少なさは、このパッケージが決めた値です |

`bullseye`、`slide`、`nearly-empty` の実際の第1段は失われました。

## 「実際の飛行では」の出典

| ミッション | 出典 |
| --- | --- |
| `jacklyn` | Wikipediaの「[New Glenn](https://en.wikipedia.org/wiki/New_Glenn)」 |
| `sixty`、`to-spare` | Wikipediaの「[List of Falcon 9 and Falcon Heavy launches (2010–2019)](https://en.wikipedia.org/wiki/List_of_Falcon_9_and_Falcon_Heavy_launches_(2010%E2%80%932019))」 |
| `last-push` | Spaceflight Nowの[打ち上げの予定表](https://spaceflightnow.com/2019/11/11/launch-timeline-for-falcon-9-launch-of-starlink-satellites/)と、GCAT。Data from GCAT (J. McDowell, planet4589.org/space/gcat) |
| `first-ship` | Wikipediaの「[SpaceX CRS-8](https://en.wikipedia.org/wiki/SpaceX_CRS-8)」 |
| `two-at-once` | Wikipediaの「[Arabsat-6A](https://en.wikipedia.org/wiki/Arabsat-6A)」 |
| `bullseye` | Universe Today、[2016年1月18日](https://www.universetoday.com/articles/watch-spacex-falcon-9-rocket-almost-stick-droneship-landing-tip-explode-video) |
| `slide` | Wikipediaの「[SpaceX CRS-6](https://en.wikipedia.org/wiki/SpaceX_CRS-6)」 |
| `eight` | Wikipediaの「[SpaceX CRS-1](https://en.wikipedia.org/wiki/SpaceX_CRS-1)」 |
| `arms` | Wikipediaの「[Starship flight test 5](https://en.wikipedia.org/wiki/Starship_flight_test_5)」 |
| `nearly-empty` | Universe Today、[2016年6月21日](https://www.universetoday.com/articles/pancaked-spacex-falcon-pulls-port-trio-spectacular-landings) |
| `flip` | Wikipediaの「[List of Starship launches](https://en.wikipedia.org/wiki/List_of_Starship_launches)」 |

## スクリプトから操作する

`play()`、`pause()`、`restart()` で飛行を操作します。`level` と `playing` で今の様子がわかります。`uchusen-short` イベントは、ミッションの準備ができたとき、始まったとき、一時停止したとき、終わったとき、そして2回の飛行の間に発生します。フレームごとには発生しません。

```ts no-run
import type { ShortState } from "@johnmorrisdotca/uchusen-rockets/short";

const short = document.querySelector("uchusen-short")!;
short.addEventListener("uchusen-short", (event) => {
  const { mission, phase, level, measures } = (event as CustomEvent<ShortState>).detail;
  if (phase === "over") console.log(mission, level, measures);
});
```

`level` は、0が未達成、1が達成、2が良い、3がすばらしいです。`measures` には、それぞれの飛行で測った値が入ります。単位は、メートル、メートル毎秒、度、キログラムです。
