// What the way back says, in English and Japanese. Pure.
import { type Language, metresText } from "../land/words.ts";
import type { Loss } from "./fly.ts";
import type { Advice, Reason } from "./judge.ts";

export const WORDS = {
  en: {
    turn: "Turn round",
    lands: "Comes down here",
    ship: "Drone ship",
    strain: "Air and heat",
    "say-turn": "Turn it round now: engines first",
    "say-turns": "Turning round. Next: the entry burn",
    "say-wait": "Falling engines first. Next: the entry burn",
    "say-ready": "Get ready: engines on soon",
    "say-light": "Engines on now",
    "say-burn": "Keep burning until the mark is on the ship",
    "say-stop": "Engines off now",
    "say-dry": "No propellant left",
    "say-hot": "Very hot: it is too fast for this air",
    "say-push": "The air pushes very hard",
    "say-bend": "Leaning too far: let go of the steering",
    "say-good": "On course. Next: the landing",
    "say-far-left": "{m} too far left: steer right",
    "say-far-right": "{m} too far right: steer left",
    "say-far-long": "{m} too far: steer back",
    "say-far-short": "{m} too short: steer forward",
    "end-hot": "Lost: it burned up in the air",
    "end-broke": "Lost: the air crushed it",
    "end-bent": "Lost: it broke up in the air",
    "why-unturned": "It met the air without its engines in front. Try turning it round soon after the stages part.",
    "why-unburned": "There was no entry burn, so it met the thick air too fast. Try lighting the engines when the line says so, about 60 km up.",
    "why-short-burn": "The entry burn was too short or too late, so it was still too fast in the thick air. Try burning until the mark is on the ship.",
    "why-leaned": "It leaned too far while the air was thick, and that broke it. Try steering a little at a time.",
    "why-steep": "It was too fast in the thick air, and there was no propellant left to slow it down. Try less power, and stop when the mark is on the ship.",
  },
  ja: {
    turn: "向きを変える",
    lands: "ここに降ります",
    ship: "ドローン船",
    strain: "空気の力と熱",
    "say-turn": "今、向きを変えて：エンジンを前に",
    "say-turns": "向きを変えています。次は減速の噴射です",
    "say-wait": "エンジンを前にして落ちています。次は減速の噴射です",
    "say-ready": "準備して：まもなくエンジンをつけます",
    "say-light": "今、エンジンをつけて",
    "say-burn": "印が船に重なるまで噴射を続けて",
    "say-stop": "今、エンジンを止めて",
    "say-dry": "推進剤がありません",
    "say-hot": "とても熱くなっています：この高さでは速すぎます",
    "say-push": "空気の力がとても強くなっています",
    "say-bend": "傾きすぎです：操縦から手を離して",
    "say-good": "順調です。次は着陸です",
    "say-far-left": "左に{m}ずれています：右へ",
    "say-far-right": "右に{m}ずれています：左へ",
    "say-far-long": "{m}行きすぎます：手前へ",
    "say-far-short": "{m}足りません：先へ",
    "end-hot": "失敗：空中で燃えました",
    "end-broke": "失敗：空気の力でつぶれました",
    "end-bent": "失敗：空中で壊れました",
    "why-unturned": "エンジンを前に向けないまま、濃い空気に入りました。切りはなしのあと、早めに向きを変えてみてください。",
    "why-unburned": "減速の噴射をしなかったため、速すぎるまま濃い空気に入りました。高さ60 kmくらいで、合図が出たらエンジンをつけてみてください。",
    "why-short-burn": "減速の噴射が短すぎたか遅すぎたため、濃い空気の中でもまだ速すぎました。印が船に重なるまで噴射してみてください。",
    "why-leaned": "空気が濃い所で傾きすぎて、機体が壊れました。少しずつ動かしてみてください。",
    "why-steep": "濃い空気の中で速すぎましたが、減速する推進剤が残っていませんでした。出力を下げ、印が船に重なったら止めてみてください。",
  },
} as const;

export type WordKey = keyof (typeof WORDS)["en"];

export const adviceText = (advice: Advice, language: Language): string => WORDS[language][`say-${advice.say}`].replace("{m}", metresText(advice.metres ?? 0, language));
export const endText = (loss: Loss, language: Language): string => WORDS[language][`end-${loss}`];
export const reasonText = (reason: Reason, language: Language): string => WORDS[language][`why-${reason}`];
