// What the mission says that its parts do not say already, in English and Japanese. Pure.
export const WORDS = {
  en: {
    game: "Bringing the first stage home by hand. T turns it round. W gives more power, S gives less. The arrow keys steer. P pauses, R starts again.",
    keys: "T: turn round　W / S: power　Arrows: steer　P: pause　R: start again",
    loading: "Loading the flight",
    failed: "The flight could not be loaded.",
    other: "Second stage",
    centre: "Centre the view",
  },
  ja: {
    game: "第1段を自分で操縦して連れて帰ります。Tで反転します。Wで出力を上げ、Sで下げます。矢印キーで動かします。Pで一時停止、Rで最初から。",
    keys: "T：反転　W / S：出力　矢印：操縦　P：一時停止　R：最初から",
    loading: "飛行のデータを読み込んでいます",
    failed: "この飛行を読み込めませんでした。",
    other: "第2段",
    centre: "視点を戻す",
  },
} as const;
