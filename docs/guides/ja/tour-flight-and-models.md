---
title: 飛行と塗装モデル
section: explanation
order: 21
description: エンジンの点火と飛行、NASA のモデル、パブリックドメインの塗装モデルの一覧を説明します。
---

[English](../tour-flight-and-models.md)

## エンジンの点火と飛行

```html
<uchusen-rocket id="rocket" rocket="falcon-9" variant="block-5" look="painted" engines="on"></uchusen-rocket>
<uchusen-flight for="rocket"></uchusen-flight>
```

<p align="center"><img alt="Falcon 9 painted, seen from below with its engines lit." src="https://raw.githubusercontent.com/johnmorrisdotca/uchusen-rockets/main/docs/images/engines.jpg" width="360"></p>

<p align="center"><img alt="The flight bar: play, back, a slider and next, what happens at hot staging and a chart of the engines that burn." src="https://raw.githubusercontent.com/johnmorrisdotca/uchusen-rockets/main/docs/images/flight.jpg" width="720"></p>

`engines="on"` は、見えているエンジンを、燃やすものの色で点火します（色はそれぞれ出典のページから）。飛行では、公表された時系列に沿って、各段階で燃えるエンジンだけを点け、ページに高度と速度があれば示します。グリッドフィン、着陸脚、フラップは、ページがそうしていると述べる箇所で動きます。段階の間の画面の動き、部品がどこまで回るか、炎の長さはイメージです。時刻、個数、高度、速度には出典があります。詳しくは[ガイド](engines-and-flights.md)をご覧ください。

## NASA のモデル

アポロ月着陸船、ソユーズとドッキングしたアポロ、ジェミニ、マーキュリー、Jupiter-C、スペースシャトル、国際宇宙ステーション、ボイジャー、ジュノーは、NASA 自身のパブリックドメインのモデルで塗装しています。どれもマークを取り除き、寸法は出典に合わせています。ハッブル宇宙望遠鏡と天宮は、CC BY 4.0 の Sketchfab のモデルで塗装し、クレジットは [README](../../../README.md) にあります。

<p align="center">
  <img alt="The Apollo lunar module painted from NASA's model." src="https://raw.githubusercontent.com/johnmorrisdotca/uchusen-rockets/main/docs/images/lunar-module.jpg" width="300">
  <img alt="The Space Shuttle stacked for launch, painted from NASA's models." src="https://raw.githubusercontent.com/johnmorrisdotca/uchusen-rockets/main/docs/images/shuttle.jpg" width="300">
</p>

## パブリックドメインの塗装モデル

次のモデルは CC0 かパブリックドメインです。CC BY 4.0 のモデルの表は [README](../../../README.md) にあります。

| 塗装 | タイトル | 作者 | 出典 | 変更点（英語） |
| --- | --- | --- | --- | --- |
| Discovery | Orbiter, Space Shuttle, OV-103, Discovery | [Smithsonian Institution, National Air and Space Museum](https://3d.si.edu/) | [Smithsonian 3D](https://3d.si.edu/object/3d/orbiter-space-shuttle-ov-103-discovery:d8c636ce-4ebc-11ea-b77f-2e728ce88125) | Marks painted out, reduced, stood upright, rescaled to the sourced length. Under CC0 |
| Space Shuttle, stacked | Shuttle (Hi-Res) and Shuttle Parts (Hi-Res) | [NASA](https://science.nasa.gov/3d-resources/) | [Orbiter](https://data.nasa.gov/dataset/nasa-3d-models-shuttle-hi-res), [tank and boosters](https://data.nasa.gov/dataset/nasa-3d-models-shuttle-parts-hi-res) | Marks painted out, bay shut, reduced, stood upright, rescaled to the sourced lengths. Public domain |
| Apollo lunar module | Apollo Lunar Module | [NASA](https://science.nasa.gov/3d-resources/) | [data.nasa.gov](https://data.nasa.gov/dataset/nasa-3d-models-apollo-lunar-module) | Flag and name removed, reduced, rescaled to the sourced height, its stages separated. Public domain |
| Apollo and Soyuz, docked | Apollo Soyuz | [NASA](https://science.nasa.gov/3d-resources/) | [data.nasa.gov](https://data.nasa.gov/dataset/nasa-3d-models-apollo-soyuz) | Flags and names painted out, reduced, rescaled to the sourced sizes, stood on end, its craft separated. Public domain |
| Gemini | Gemini | [NASA](https://science.nasa.gov/3d-resources/) | [data.nasa.gov](https://data.nasa.gov/dataset/nasa-3d-models-gemini) | Flag and name painted out, reduced, rescaled to the sourced length, its parts separated. Public domain |
| Mercury, Friendship 7 | Friendship 7 | [NASA](https://science.nasa.gov/3d-resources/) | [data.nasa.gov](https://data.nasa.gov/dataset/nasa-3d-models-friendship-7) | Reduced, rescaled to the sourced sizes, its colours judged from photographs. Public domain |
| Jupiter-C | Jupiter-C | [NASA](https://science.nasa.gov/3d-resources/) | [data.nasa.gov](https://data.nasa.gov/dataset/nasa-3d-models-jupiter-c) | Lettering removed, rescaled to the sourced height, its four stages separated. Public domain |
| International Space Station | ISS | [NASA](https://science.nasa.gov/3d-resources/) | [data.nasa.gov](https://data.nasa.gov/dataset/nasa-3d-models-iss) | Reduced, stray pieces left out, rescaled to the sourced length, its colours judged from photographs, its 27 parts separated. Public domain |
| Voyager | Voyager Probe (A) | [NASA](https://science.nasa.gov/3d-resources/) | [3D Resources](https://science.nasa.gov/3d-resources/voyager-probe-a/) | The record's marked face removed, reduced, rescaled so the antenna is 3.7 m. One model for both spacecraft. Public domain |
| Juno | Juno (B) | [NASA](https://science.nasa.gov/3d-resources/) | [3D Resources](https://science.nasa.gov/3d-resources/juno-b/) | Reduced, rescaled so the arrays span 20 m. It carried no mark. Public domain |
| James Webb Space Telescope | James Webb Space Telescope (B) | [NASA](https://science.nasa.gov/3d-resources/) | [3D Resources](https://science.nasa.gov/3d-resources/james-webb-space-telescope-b/) | Reduced, rescaled so the sunshield's long side is 21.197 m. Public domain |
| Parker Solar Probe | Parker Solar Probe | [NASA](https://science.nasa.gov/3d-resources/) | [3D Resources](https://science.nasa.gov/3d-resources/parker-solar-probe/) | Pictures left out, reduced, rescaled so the heat shield is 2.4 m, loose pieces under 7 cm left out. Public domain |
| Cassini | Cassini-Huygens (A) | [NASA](https://science.nasa.gov/3d-resources/) | [3D Resources](https://science.nasa.gov/3d-resources/cassini/) | Pictures left out, reduced, rescaled so the antenna is 4 m. Public domain |
| Galileo | Galileo | [NASA](https://science.nasa.gov/3d-resources/) | [3D Resources](https://science.nasa.gov/3d-resources/galileo/) | Reduced, rescaled so its longest side is the 11 m boom. Public domain |
| Pioneer | Pioneer 10 | [NASA](https://science.nasa.gov/3d-resources/) | [3D Resources](https://science.nasa.gov/3d-resources/pioneer/) | Pictures left out, the antenna already 2.74 m. One model for Pioneer 10 and 11. Public domain |
| New Horizons | New Horizons 3D Model | [NASA](https://science.nasa.gov/3d-resources/) | [Resource](https://science.nasa.gov/resource/new-horizons-3d-model/) | Pictures left out (one carried a flag), reduced, rescaled so the antenna is 2.1 m. Public domain |
| Europa Clipper | Europa Clipper | [NASA VTAD](https://science.nasa.gov/resource/europa-clipper-3d-model/) | [3D model](https://science.nasa.gov/resource/europa-clipper-3d-model/) | Pictures left out, reduced, rescaled so the arrays span about 30 m, loose pieces under 7 cm left out. Public domain |
| Viking Lander | Viking Lander | [NASA](https://science.nasa.gov/3d-resources/) | [3D Resources](https://science.nasa.gov/3d-resources/viking-lander/) | Reduced, rescaled so the footpad triangle is 2.21 m. One model for both landers. It carried no mark. Public domain |
| Skylab | Skylab | [NASA](https://science.nasa.gov/3d-resources/) | [NASA Open Data](https://data.nasa.gov/dataset/nasa-3d-models-skylab) | Reduced, rescaled so the round body is 6.70 m. It carried no mark. Public domain |
| Crawler | Crawler | [NASA](https://science.nasa.gov/3d-resources/) | [3D Resources](https://science.nasa.gov/3d-resources/crawler/) | Reduced, rescaled so the length is 131 feet. It carried no mark. Public domain |
| Agena Target Vehicle | Agena Target Vehicle | [NASA](https://science.nasa.gov/3d-resources/) | [3D Resources](https://science.nasa.gov/3d-resources/agena-target-vehicle/) | The flag painted out. Reduced, rescaled so the length is 9.75 m and the round body is 1.5 m. Public domain |
| Freedom 7 | Freedom 7 | [NASA](https://science.nasa.gov/3d-resources/) | [3D Resources](https://science.nasa.gov/3d-resources/redstone-3-freedom-7/) | Reduced, rescaled to the early-years table, 2.9 m by 1.9 m. It carried no mark. Public domain |
<!-- more NASA models -->
