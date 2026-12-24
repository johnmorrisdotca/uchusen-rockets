// What the hand landing says, in English and Japanese. Pure.
import type { Advice } from "./judge.ts";
import type { Landing, Measure } from "./landings.ts";

export type Language = "en" | "ja";

export const WORDS = {
  en: {
    height: "Height",
    down: "Falling at",
    up: "Climbing at",
    aside: "Sideways",
    tilt: "Tilt",
    left: "Propellant",
    power: "Power",
    off: "Off",
    steer: "Steer",
    needs: "Needed to stop",
    game: "Landing by hand. Steer with the arrow keys. W gives more power, S gives less. P pauses, R starts again.",
    keys: "Arrows: steer　W / S: power　P: pause　R: start again",
    flip: "Flip",
    "keys-flip": "F: flip",
    "game-flip": "F stands the ship up.",
    ready: "Press Start",
    paused: "Paused",
    loading: "Loading the landing",
    failed: "The landing could not be loaded.",
    flat: "This browser cannot draw in 3D. The landing is shown from the side and from above.",
    middle: "Deck",
    lands: "Lands here",
    side: "From the side",
    above: "From above",
    "say-fast": "Too fast: full power",
    "say-light": "Engine on now",
    "say-more": "More power",
    "say-flip": "Flip now",
    "say-up": "Going up: less power",
    "say-lean": "Leaning too far",
    "say-good": "On course",
    "say-far-left": "Too far left",
    "say-far-right": "Too far right",
    "say-far-away": "Too far away",
    "say-far-near": "Too close to you",
    "say-drift-left": "Sliding left",
    "say-drift-right": "Sliding right",
    "say-drift-away": "Sliding away",
    "say-drift-near": "Sliding towards you",
    landed: "Landed",
    "too-fast": "Lost: it hit the deck too fast",
    tipped: "Lost: it leaned too far and fell over",
    edge: "Lost: a foot was over the edge of the deck",
    missed: "Lost: it missed the deck",
    of: "{n} of 100",
    best: "Best with this assist: {n}",
    first: "Your best with this assist",
    assist: "Assist: {name}",
    both: "Both",
    upright: "Upright",
    helped: "Power",
    none: "None",
    what: "What counts",
    yours: "You",
    real: "Real landing",
    points: "Points",
    "row-speed": "Speed at touchdown",
    "row-distance": "Distance from the centre",
    "row-tilt": "Tilt",
    "row-left": "Propellant left",
    unknown: "This package has no record of the real landing's own speed, place or tilt at touchdown.",
    burn: "Your engine burned for {n} s. The real one burned for about {m} s (calculated).",
    "height-tower": "To the arms",
    "middle-tower": "Arms",
    "lands-tower": "Comes down here",
    "say-light-tower": "Engines on now",
    "landed-tower": "Caught",
    "too-fast-tower": "Lost: it was too fast for the arms",
    "tipped-tower": "Lost: it leaned too far for the arms",
    struck: "Lost: it hit an arm or the tower",
    "missed-tower": "Lost: it came down beside the arms",
    "row-speed-tower": "Speed at the catch",
    "row-distance-tower": "Pins from the arms' middle",
    "unknown-tower": "This package has no record of the real catch's own speed, place or tilt.",
    "burn-tower": "Your engines burned for {n} s. The real ones burned for about {m} s (calculated).",
  },
  ja: {
    height: "高さ",
    down: "落ちる速さ",
    up: "上がる速さ",
    aside: "横の速さ",
    tilt: "傾き",
    left: "推進剤",
    power: "出力",
    off: "停止",
    steer: "向き",
    needs: "止まるのに必要",
    game: "自分で着陸させます。矢印キーでロケットを動かし、Wで出力を上げ、Sで下げます。Pで一時停止、Rで最初から。",
    keys: "矢印：向き　W / S：出力　P：一時停止　R：最初から",
    flip: "起こす",
    "keys-flip": "F：起こす",
    "game-flip": "Fで宇宙船を起こします。",
    ready: "スタートを押してください",
    paused: "一時停止中",
    loading: "着陸のデータを読み込んでいます",
    failed: "この着陸を読み込めませんでした。",
    flat: "このブラウザーでは3Dを表示できないため、横と上から見た図で示します。",
    middle: "甲板",
    lands: "ここに降ります",
    side: "横から",
    above: "上から",
    "say-fast": "速すぎます：出力を最大に",
    "say-light": "今、エンジンをつけて",
    "say-more": "出力を上げて",
    "say-flip": "今、宇宙船を起こして",
    "say-up": "上がっています：出力を下げて",
    "say-lean": "傾きすぎです",
    "say-good": "このままで大丈夫",
    "say-far-left": "左に寄りすぎです",
    "say-far-right": "右に寄りすぎです",
    "say-far-away": "奥に寄りすぎです",
    "say-far-near": "手前に寄りすぎです",
    "say-drift-left": "左へ流れています",
    "say-drift-right": "右へ流れています",
    "say-drift-away": "奥へ流れています",
    "say-drift-near": "手前へ流れています",
    landed: "着陸成功",
    "too-fast": "失敗：速すぎるまま甲板にぶつかりました",
    tipped: "失敗：傾きすぎて倒れました",
    edge: "失敗：足が甲板の端からはみ出しました",
    missed: "失敗：甲板を外れました",
    of: "100点中{n}点",
    best: "この補助での最高点：{n}",
    first: "この補助での最高点です",
    assist: "補助：{name}",
    both: "両方",
    upright: "傾き",
    helped: "出力",
    none: "なし",
    what: "項目",
    yours: "今回",
    real: "実際の着陸",
    points: "点",
    "row-speed": "着いたときの速さ",
    "row-distance": "中心からの距離",
    "row-tilt": "傾き",
    "row-left": "残った推進剤",
    unknown: "実際の着陸の、着いたときの速さ、場所、傾きの記録は、このパッケージにありません。",
    burn: "エンジンを使った時間は{n}秒でした。実際の着陸では約{m}秒です（計算）。",
    "height-tower": "アームまで",
    "middle-tower": "アーム",
    "lands-tower": "ここに降ります",
    "say-light-tower": "今、エンジンをつけて",
    "landed-tower": "キャッチ成功",
    "too-fast-tower": "失敗：速すぎて、アームで受け止められませんでした",
    "tipped-tower": "失敗：傾きすぎて、アームで受け止められませんでした",
    struck: "失敗：アームかタワーにぶつかりました",
    "missed-tower": "失敗：アームを外れました",
    "row-speed-tower": "キャッチのときの速さ",
    "row-distance-tower": "ピンとアームの中心の間",
    "unknown-tower": "実際のキャッチの、速さ、場所、傾きの記録は、このパッケージにありません。",
    "burn-tower": "エンジンを使った時間は{n}秒でした。実際のキャッチでは約{m}秒です（計算）。",
  },
} as const;

export type WordKey = keyof (typeof WORDS)["en"];
export const say = (language: Language, key: WordKey, put: Readonly<Record<string, string | number>> = {}): string =>
  Object.entries(put).reduce((text, [name, value]) => text.replace(`{${name}}`, String(value)), WORDS[language][key] as string);
/** The same, or this kind of place's own words where it has them. */
export const sayAt = (language: Language, place: Landing["stands"]["kind"], key: WordKey, put?: Readonly<Record<string, string | number>>): string => say(language, `${key}-${place}` in WORDS[language] ? (`${key}-${place}` as WordKey) : key, put);

const NUMBERS: Record<Language, Intl.NumberFormat> = { en: new Intl.NumberFormat("en"), ja: new Intl.NumberFormat("ja") };
/** Without "|| 0" a hair under nought reads "-0". */
const count = (n: number, places: number, language: Language): string => {
  const step = 10 ** places;
  return NUMBERS[language].format(Math.round(n * step) / step || 0);
};

export const metresText = (m: number, language: Language): string => (Math.abs(m) < 9_950 ? `${count(m, Math.abs(m) < 10 ? 1 : 0, language)} m` : `${count(m / 1000, 0, language)} km`);
/** A speed given in metres a second, in kilometres an hour. */
export const paceText = (speed: number, language: Language): string => `${count(speed * 3.6, speed * 3.6 < 20 ? 1 : 0, language)} km/h`;
export const degreesText = (degrees: number, language: Language): string => `${count(degrees, degrees < 10 ? 1 : 0, language)}°`;
export const kiloText = (kilos: number, language: Language): string => `${count(Math.round(kilos / 10) * 10, 0, language)} kg`;
export const powerText = (power: number, language: Language): string => (power > 0 ? `${Math.round(power * 100)}%` : say(language, "off"));

export function adviceText(advice: Advice, language: Language, place: Landing["stands"]["kind"] = "deck"): string {
  const text = sayAt(language, place, `say-${advice.say}`);
  return advice.metres === undefined ? text : `${text}${language === "ja" ? "：" : ": "}${metresText(advice.metres, language)}`;
}

/** A measured thing, as the score shows it. */
export const measureText = (key: Measure, value: number, language: Language): string => ({ speed: paceText, distance: metresText, tilt: degreesText, left: kiloText })[key](value, language);
