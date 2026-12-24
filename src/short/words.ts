// What the short missions say, in English and Japanese: their names and goals, what really happened, how each begins, and the limits of a level. Pure.
import { partText, pointText } from "../launch/words.ts";
import { degreesText, kiloText, type Language, metresText, paceText } from "../land/words.ts";
import { type Bars, LEVEL_NAMES, type Level, type Measure } from "./levels.ts";
import type { ShortMission, ShortMissionId } from "./missions.ts";

/** Of one mission. `real` is what happened on the real flight, and `start` where the start comes from, or that it is estimated. */
export interface MissionWords {
  name: string;
  goal: string;
  real: string;
  start: string;
}

const PATH = { en: "It starts on the calculated path of the real flight.", ja: "実際の飛行の、計算で求めた道すじから始まります。" } as const;
const PAD = { en: "It starts on the pad, with the published masses.", ja: "発射台から、公表されている重さで始まります。" } as const;

export const MISSION_WORDS: Readonly<Record<Language, Readonly<Record<ShortMissionId, MissionWords>>>> = {
  en: {
    jacklyn: { name: "New Glenn on Jacklyn", goal: "Land the first stage near the centre of the barge.", real: "The first stage of the second New Glenn landed on Jacklyn, about 600 km off the coast. It was the first landing of a New Glenn.", start: "Estimated start: we found no record of the path, so the height, speed and mass are our own estimates." },
    sixty: { name: "Sixty satellites, one booster", goal: "Land the first stage near the centre of the drone ship.", real: "This booster was on its fourth flight. It launched 60 satellites, then landed on the drone ship Of Course I Still Love You.", start: PATH.en },
    "last-push": { name: "The last push", goal: "Fly the second stage to orbit, and make the orbit as round as you can.", real: "The plan was for the second stage to burn from 2:44 to 8:49 after launch. After one more burn of 2 seconds, it released its 60 satellites at a height of 298 to 300 km.", start: PATH.en },
    "to-spare": { name: "Propellant to spare", goal: "Fly from the pad to orbit, and save as much propellant as you can.", real: "The real rocket took 60 satellites, 15,600 kg, to orbit. None of our sources says how much propellant was left.", start: PAD.en },
    "first-ship": { name: "The first one on a ship", goal: "Set the first stage down gently and upright on the drone ship.", real: "The first stage landed on Of Course I Still Love You, 300 km off Florida. No rocket stage had landed on a ship before.", start: "Estimated start: the descent of a Falcon 9 from 2019, moved to this flight's ship." },
    "two-at-once": { name: "Two at once", goal: "Land both side boosters, one after the other, near the centre of their pads.", real: "Both side boosters came back and landed on their pads at Cape Canaveral. The centre core landed on a drone ship.", start: PATH.en },
    bullseye: { name: "The bullseye", goal: "Land as close to the centre of the drone ship as you can.", real: "The real first stage came down 1.3 m from the centre. One leg did not lock, and the stage tipped over.", start: "Estimated start: the descent of a Falcon 9 from 2019, moved to this flight's ship." },
    slide: { name: "Stop the slide", goal: "Stop the sideways slide before the legs touch the deck.", real: "The real first stage was lost. A valve stuck, so it reached the ship moving sideways too fast and tipped over.", start: "Estimated start: the descent of a Falcon 9 from 2019, moved to this flight's ship. We chose how fast it slides." },
    eight: { name: "Eight engines", goal: "Reach orbit even though one of the nine engines stops after 79 seconds.", real: "One of the nine engines stopped after 79 seconds. The other eight burned longer, and the Dragon spacecraft reached orbit. A small satellite that shared the flight was left in too low an orbit and was lost.", start: "It starts on the pad. You fly the 2019 Falcon 9 with its 60 satellites, not the smaller 2012 version." },
    arms: { name: "Into the arms", goal: "Bring Super Heavy down between the arms of the launch tower.", real: "On the fifth Starship flight, a launch tower caught a returning booster for the first time.", start: PATH.en },
    "nearly-empty": { name: "Nearly empty", goal: "Land before the propellant runs out, and save what you can.", real: "The real first stage was lost. Its liquid oxygen ran out just above the deck, the engines stopped, and it hit the ship too fast.", start: "Estimated start: the descent of a Falcon 9 from 2019, moved to this flight's ship. We chose how much propellant is left." },
    flip: { name: "Flip and catch", goal: "Turn the ship upright in time and bring it down between the arms.", real: "On the sixteenth Starship flight, the tower caught both the booster and the ship. No flight had done both before.", start: PATH.en },
  },
  ja: {
    jacklyn: { name: "ニューグレンを Jacklyn へ", goal: "第1段を、台船の中心の近くに着陸させます。", real: "2機目のニューグレンの第1段が、沖合およそ600 kmの台船 Jacklyn に着陸しました。ニューグレンの初めての着陸でした。", start: "始まりは推定です。道すじの記録が見つからなかったため、高さ、速さ、重さも推定です。" },
    sixty: { name: "衛星60機とブースター1本", goal: "第1段を、ドローン船の中心の近くに着陸させます。", real: "このブースターは4回目の飛行でした。衛星60機を打ち上げたあと、ドローン船「Of Course I Still Love You」に着陸しました。", start: PATH.ja },
    "last-push": { name: "最後のひと押し", goal: "第2段を操縦して軌道に乗せ、軌道をできるだけ丸くします。", real: "第2段は、2分44秒から8分49秒まで噴射する計画でした。そのあともう一度2秒間噴射し、高さ298～300 kmで衛星60機を放しました。", start: PATH.ja },
    "to-spare": { name: "推進剤を残して", goal: "発射台から軌道まで飛び、推進剤をできるだけ多く残します。", real: "実際のロケットは、衛星60機、15,600 kgを軌道まで運びました。推進剤がどれだけ残ったかは、調べた資料には書かれていません。", start: PAD.ja },
    "first-ship": { name: "初めての船への着陸", goal: "第1段を、ドローン船にまっすぐ、そっと降ろします。", real: "第1段が、フロリダの沖合300 kmのドローン船「Of Course I Still Love You」に着陸しました。ロケットの段が船に着陸したのは、これが初めてでした。", start: "始まりは推定です。2019年のファルコン9が落ちてくる動きを、この飛行の船に当てはめています。" },
    "two-at-once": { name: "2本つづけて", goal: "左右のブースターを1本ずつ、着陸地点の中心の近くに降ろします。", real: "左右のブースターは2本とも戻り、ケープカナベラルの着陸地点に降りました。中央コアはドローン船に着陸しました。", start: PATH.ja },
    bullseye: { name: "ど真ん中", goal: "ドローン船の中心のできるだけ近くに着陸させます。", real: "実際の第1段は、中心から1.3 mの所に降りました。そのあと脚の1本が固定されず、倒れました。", start: "始まりは推定です。2019年のファルコン9が落ちてくる動きを、この飛行の船に当てはめています。" },
    slide: { name: "横すべりを止める", goal: "脚が甲板につく前に、横に流れる動きを止めます。", real: "実際の第1段は失われました。弁が引っかかり、横に速く動きすぎたまま船に着いて、倒れました。", start: "始まりは推定です。2019年のファルコン9が落ちてくる動きを、この飛行の船に当てはめています。横に流れる速さは、こちらで決めました。" },
    eight: { name: "8基のエンジン", goal: "79秒後に9基のエンジンのうち1基が止まっても、軌道まで飛びます。", real: "79秒後に、9基のエンジンのうち1基が止まりました。残りの8基が長く燃え、宇宙船ドラゴンは軌道に届きました。いっしょに運んだ小さな衛星は低すぎる軌道に残され、失われました。", start: "発射台から始まります。2012年の小さい機体ではなく、衛星60機をのせた2019年のファルコン9で飛びます。" },
    arms: { name: "アームの間へ", goal: "スーパーヘビーを、発射タワーのアームの間に降ろします。", real: "スターシップの5回目の飛行で、戻ってきたブースターを発射タワーが初めて受け止めました。", start: PATH.ja },
    "nearly-empty": { name: "残りわずか", goal: "推進剤がなくなる前に着陸させ、できるだけ多く残します。", real: "実際の第1段は失われました。甲板のすぐ上で液体酸素がなくなってエンジンが止まり、速すぎるまま船にぶつかりました。", start: "始まりは推定です。2019年のファルコン9が落ちてくる動きを、この飛行の船に当てはめています。推進剤の少なさは、こちらで決めました。" },
    flip: { name: "起き上がってキャッチ", goal: "宇宙船を間に合うように起こし、アームの間に降ろします。", real: "スターシップの16回目の飛行で、発射タワーがブースターと宇宙船の両方を受け止めました。1回の飛行で両方を受け止めたのは初めてでした。", start: PATH.ja },
  },
};

export const WORDS = {
  en: {
    passed: "Passed",
    good: "Good",
    excellent: "Excellent",
    none: "Not passed",
    "ends-ship": "landed on the ship",
    "ends-pad": "landed on the pad",
    "ends-arms": "caught by the arms",
    "ends-orbit": "in orbit",
    speed: "touchdown at {v} or less",
    "speed-arms": "caught at {v} or less",
    side: "sideways speed of {v} or less",
    distance: "within {v} of the centre",
    tilt: "leaning {v} or less",
    left: "at least {v} of propellant left",
    low: "lowest point {v} up or more",
    round: "highest and lowest points no more than {v} apart",
    strain: "air load {v} or less",
    "real-bar": "as close as the real one",
    "is-speed": "Speed at touchdown",
    "is-speed-arms": "Speed at the catch",
    "is-side": "Sideways",
    "is-distance": "From the centre",
    "is-tilt": "Lean",
    "is-left": "Propellant left",
    "is-low": "Lowest point",
    "is-round": "Highest less lowest",
    "is-strain": "Greatest air load",
    "about-s": "about {v} s",
    "about-min": "about {v} min",
    and: ", ",
  },
  ja: {
    passed: "達成",
    good: "良い",
    excellent: "すばらしい",
    none: "未達成",
    "ends-ship": "船に着陸",
    "ends-pad": "陸に着陸",
    "ends-arms": "アームでキャッチ",
    "ends-orbit": "軌道に乗る",
    speed: "着いたときの速さ{v}以下",
    "speed-arms": "キャッチのときの速さ{v}以下",
    side: "横の速さ{v}以下",
    distance: "中心から{v}以内",
    tilt: "傾き{v}以下",
    left: "推進剤を{v}以上残す",
    low: "いちばん低い所が{v}以上",
    round: "高い所と低い所の差が{v}以内",
    strain: "空気の力{v}以下",
    "real-bar": "実際の着陸と同じ近さ",
    "is-speed": "着いたときの速さ",
    "is-speed-arms": "キャッチのときの速さ",
    "is-side": "横の速さ",
    "is-distance": "中心からの距離",
    "is-tilt": "傾き",
    "is-left": "残った推進剤",
    "is-low": "いちばん低い所",
    "is-round": "高い所と低い所の差",
    "is-strain": "空気の力の最大",
    "about-s": "約{v}秒",
    "about-min": "約{v}分",
    and: "、",
  },
} as const;

export type WordKey = keyof (typeof WORDS)["en"];
export const say = (language: Language, key: WordKey, v = ""): string => WORDS[language][key].replace("{v}", v);
export const levelText = (level: Level, language: Language): string => say(language, level ? LEVEL_NAMES[level - 1]! : "none");

const VALUES: Readonly<Record<Measure, (value: number, language: Language) => string>> = { speed: paceText, side: paceText, distance: metresText, tilt: degreesText, left: kiloText, low: pointText, round: pointText, strain: partText };
export const valueText = (key: Measure, value: number, language: Language): string => VALUES[key](value, language);

/** The words for a measure at the place where a mission ends. */
const at = (key: Measure, ends: ShortMission["ends"]): Measure | "speed-arms" => (key === "speed" && ends === "arms" ? "speed-arms" : key);

/** Roughly how long a mission takes: whole minutes, or tens of seconds when it is under one. */
export const lengthText = ({ seconds }: Pick<ShortMission, "seconds">, language: Language): string => (seconds < 50 ? say(language, "about-s", String(Math.round(seconds / 10) * 10)) : say(language, "about-min", String(Math.round(seconds / 60))));

/** What was measured, with its name. */
export const measureText = (key: Measure, values: readonly number[], { ends }: ShortMission, language: Language): string => `${say(language, `is-${at(key, ends)}`)} ${values.map((value) => valueText(key, value, language)).join(" / ")}`;

/** What a level asks for, in one line. */
export function barsText({ id, ends, levels }: ShortMission, level: 1 | 2 | 3, language: Language): string {
  const asks = (Object.entries(levels[level - 1]!) as [Measure, number][]).map(([key, bar]) => say(language, at(key, ends), valueText(key, bar, language)));
  // the one figure of a real landing that a source gives
  if (id === "bullseye" && level === 3) asks.push(say(language, "real-bar"));
  return (level === 1 ? [say(language, `ends-${ends}`)] : asks).join(say(language, "and"));
}

/** What a mission looks at, in the order of its levels. */
export const measuresOf = ({ levels }: ShortMission): Measure[] => [...new Set(levels.flatMap((bars: Bars) => Object.keys(bars) as Measure[]))];
