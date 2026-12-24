// What the flight view says, in English and Japanese: the names of the events, what the numbers rest on, and the read-outs. Pure.
import type { Basis, Ending, FlightEvent } from "../flightpath/types.ts";

export type Language = "en" | "ja";

export const WORDS = {
  en: {
    time: "Time from liftoff",
    height: "Height",
    speed: "Speed",
    away: "From the pad",
    engines: "Engines burning",
    bar: "Time of the flight",
    recorded: "Recorded",
    planned: "Planned time",
    calculated: "Calculated",
    recordedWhy: "From the webcast or a published record",
    plannedWhy: "Timed by the plan published before launch",
    calculatedWhy: "Worked out between known points",
    track: "The path over the ground is calculated all the way",
    hurry: "Coasting: shown {n} times faster",
    ship: "Ship",
    booster: "Booster",
    stage: "First stage",
    lostShip: "The ship was lost here.",
    lostBooster: "The booster was lost here.",
    loading: "Getting the flight ready",
    failed: "This flight could not be loaded.",
    flat: "This browser cannot draw in 3D, so here is the path on a flat map.",
  },
  ja: {
    time: "打ち上げからの時間",
    height: "高さ",
    speed: "速さ",
    away: "発射台からの距離",
    engines: "動いているエンジン",
    bar: "飛行の時間",
    recorded: "記録",
    planned: "予定の時刻",
    calculated: "計算",
    recordedWhy: "中継の画面や、公開された記録による",
    plannedWhy: "打ち上げ前に発表された予定の時刻",
    calculatedWhy: "わかっている点の間を計算",
    track: "地図の上の道すじは、すべて計算です",
    hurry: "エンジンを止めて飛行中：{n}倍の速さで表示",
    ship: "宇宙船",
    booster: "ブースター",
    stage: "第1段",
    lostShip: "ここで宇宙船が失われました。",
    lostBooster: "ここでブースターが失われました。",
    loading: "飛行を準備しています",
    failed: "この飛行を読みこめませんでした。",
    flat: "このブラウザーでは3Dを表示できないため、平らな地図で道すじを示します。",
  },
} as const;

export type WordKey = keyof (typeof WORDS)["en"];
export const say = (language: Language, key: WordKey): string => WORDS[language][key];

const EVENTS_JA: Readonly<Record<string, string>> = {
  liftoff: "打ち上げ",
  "max-q": "空気の力が最大",
  meco: "ほとんどのエンジンを停止",
  "hot-staging": "切りはなし",
  boostback: "もどるための噴射",
  "boostback-end": "もどる噴射が終わる",
  "booster-landing": "ブースターの着陸噴射",
  "booster-caught": "ブースターをキャッチ",
  "booster-lost": "ブースターを失う",
  "booster-splashdown": "ブースターが着水",
  relight: "エンジンを再点火",
  splashdown: "着水",
  cutoff: "第1段のエンジンを停止",
  separation: "第1段と第2段を切りはなす",
  "entry-burn": "大気圏に入る前の噴射",
  "entry-burn-end": "大気圏に入る前の噴射が終わる",
  "landing-burn": "着陸噴射",
  landing: "着陸",
  seco: "宇宙船のエンジンを停止",
  insertion: "軌道に乗る噴射",
  "insertion-end": "軌道に乗る噴射が終わる",
  payload: "衛星を放す",
  "payload-end": "衛星を放し終える",
  deorbit: "軌道をはなれる噴射",
  "deorbit-end": "軌道をはなれる噴射が終わる",
  entry: "大気圏に入る",
  "ship-burn": "宇宙船の着陸噴射",
  flip: "機体を起こす",
  "ship-caught": "宇宙船をキャッチ",
};

/** An event's name in the reader's language. One with no Japanese yet keeps its English. */
export const eventName = (event: FlightEvent, language: Language): string => (language === "ja" ? (EVENTS_JA[event.id] ?? event.name) : event.name);

const two = (n: number) => String(n).padStart(2, "0");

/** A time of the flight, as launch crews write it: `T+0:06:32`, `T−0:08`. */
export function timeText(t: number): string {
  const whole = Math.floor(Math.abs(t) + (t < 0 ? 0.999 : 0.001));
  const [h, m, s] = [Math.floor(whole / 3600), Math.floor(whole / 60) % 60, whole % 60];
  return `T${t < 0 && whole > 0 ? "−" : "+"}${h ? `${h}:${two(m)}` : m}:${two(s)}`;
}

const NUMBERS: Record<Language, Intl.NumberFormat> = { en: new Intl.NumberFormat("en"), ja: new Intl.NumberFormat("ja") };
const count = (n: number, language: Language): string => NUMBERS[language].format(n);

/** A height or a distance given in metres: metres when it is small, and kilometres with a place after the point until ten. */
export function lengthText(m: number, language: Language): string {
  // without "|| 0" a hair under nought reads "-0"
  if (m < 1_000) return `${count(Math.round(m) || 0, language)} m`;
  if (m < 9_950) return `${(m / 1000).toFixed(1)} km`;
  return `${count(Math.round(m / 1000), language)} km`;
}

/** A speed given in metres a second, in kilometres an hour. */
export const speedText = (speed: number, language: Language): string => `${count(Math.round(speed * 3.6), language)} km/h`;

export const engineText = (burning: number, all: number, language: Language): string => (language === "ja" ? `${all}基のうち${burning}基` : `${burning} of ${all}`);

export const hurryText = (times: number, language: Language): string => say(language, "hurry").replace("{n}", count(times < 10 ? Math.round(times) : Number(times.toPrecision(2)), language));

export const basisText = (basis: Basis, language: Language): readonly [name: string, why: string] => [say(language, basis), say(language, `${basis}Why`)];

/** The plain sentence for a craft that was lost, or null. */
export const lostText = (craft: "ship" | "booster", ending: Ending | undefined, language: Language): string | null => (ending === "lost" ? say(language, craft === "ship" ? "lostShip" : "lostBooster") : null);

/** A time as an attribute has it: `390`, `T+390` or `T-5`. Null when it is not one. */
export function readTime(text: string | null): number | null {
  const found = /^\s*(?:T\s*)?([+\-−]?)\s*(\d+(?:\.\d+)?)\s*$/i.exec(text ?? "");
  return found ? Number(found[2]) * (found[1] === "" || found[1] === "+" ? 1 : -1) : null;
}
