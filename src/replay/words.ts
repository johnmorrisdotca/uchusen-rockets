// What the flight view says, in English and Japanese: the names of the events, what the numbers rest on, and the read-outs. Pure.
import type { Basis, FlightCraft, FlightEvent } from "../flightpath/types.ts";

export type Language = "en" | "ja";

export const WORDS = {
  en: {
    time: "Time from liftoff",
    height: "Height",
    speed: "Speed",
    away: "Distance from pad",
    engines: "Engines burning",
    bar: "Flight time",
    recorded: "Recorded",
    planned: "Planned time",
    calculated: "Calculated",
    recordedWhy: "From the webcast or a published record",
    plannedWhy: "From the timeline published before launch",
    calculatedWhy: "Calculated between known points",
    hurry: "Coasting: shown {n} times faster",
    stack: "Rocket",
    tags: "Craft in the picture",
    follow: "Follow: {craft}",
    large: "Large picture",
    small: "Small picture",
    smallOf: "Small picture: {craft}",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    camera: "Camera",
    camera_chase: "Chase",
    camera_ground: "Ground",
    camera_tower: "Tower",
    camera_deck: "Drone ship",
    camera_pad: "Landing pad",
    camera_board: "On board",
    camera_map: "Map",
    lens_known: "Real camera",
    lens_chosen: "A place we chose",
    lensOurs: "This package chose the place. It is not from a source.",
    size_small: "Size of the small picture: small",
    size_medium: "Size of the small picture: medium",
    size_large: "Size of the small picture: large",
    toLeft: "Move the small picture to the left",
    toRight: "Move the small picture to the right",
    swap: "Swap the two pictures: {craft} goes to the large one",
    hideSmall: "Hide the small picture",
    showSmall: "Show the small picture",
    back: "Back to the {craft}",
    goOn: "Go on with: {craft}",
    end_caught: "Caught",
    end_landed: "Landed",
    end_splashdown: "Splashdown",
    end_lost: "Lost",
    end_orbit: "In orbit",
    end_parted: "End",
    lostShip: "The ship was lost here.",
    lostBooster: "The booster was lost here.",
    lostStack: "The rocket was lost here.",
    lostCraft: "Lost here: {craft}",
    loading: "Loading the flight",
    failed: "The flight could not be loaded.",
    flat: "This browser cannot draw in 3D. The path is shown on a flat map.",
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
    hurry: "エンジンを止めて飛行中：{n}倍の速さで表示",
    stack: "ロケット",
    tags: "画面の中の機体",
    follow: "{craft}を追いかける",
    large: "大きい画面",
    small: "小さい画面",
    smallOf: "小さい画面：{craft}",
    zoomIn: "拡大",
    zoomOut: "縮小",
    camera: "カメラ",
    camera_chase: "追いかける",
    camera_ground: "地上から",
    camera_tower: "タワーから",
    camera_deck: "ドローン船から",
    camera_pad: "着陸地点から",
    camera_board: "機体から",
    camera_map: "地図",
    lens_known: "実物にもあるカメラ",
    lens_chosen: "こちらで選んだ位置",
    lensOurs: "このパッケージが選んだ位置で、出典はありません。",
    size_small: "小さい画面の大きさ：小",
    size_medium: "小さい画面の大きさ：中",
    size_large: "小さい画面の大きさ：大",
    toLeft: "小さい画面を左へ動かす",
    toRight: "小さい画面を右へ動かす",
    swap: "大小の画面を入れかえる：{craft}を大きい画面へ",
    hideSmall: "小さい画面を隠す",
    showSmall: "小さい画面を出す",
    back: "{craft}に戻る",
    goOn: "続きを見る：{craft}",
    end_caught: "キャッチ",
    end_landed: "着陸",
    end_splashdown: "着水",
    end_lost: "失われた",
    end_orbit: "軌道に乗った",
    end_parted: "終わり",
    lostShip: "ここで宇宙船が失われました。",
    lostBooster: "ここでブースターが失われました。",
    lostStack: "ここでロケットが失われました。",
    lostCraft: "ここで{craft}が失われました。",
    loading: "飛行のデータを読み込んでいます",
    failed: "この飛行を読み込めませんでした。",
    flat: "このブラウザーでは3Dを表示できないため、平らな地図で道すじを示します。",
  },
} as const;

export type WordKey = keyof (typeof WORDS)["en"];
export const say = (language: Language, key: WordKey): string => WORDS[language][key];
/** The mark before a camera on the hull: filled where the real craft has one there, open where this package chose the place. */
export const LENS_MARKS = { known: "●", chosen: "○" } as const;
/** What a camera's place rests on, after its mark. */
export const lensText = (basis: keyof typeof LENS_MARKS, language: Language): string => `${LENS_MARKS[basis]} ${say(language, `lens_${basis}`)}`;

/** What a craft is called in the reader's language. */
export const nameOf = (craft: Pick<FlightCraft, "name" | "nameJa">, language: Language): string => (language === "ja" ? craft.nameJa : craft.name);

const EVENTS_JA: Readonly<Record<string, string>> = {
  liftoff: "打ち上げ",
  "max-q": "空気の力が最大",
  meco: "ほとんどのエンジンを停止",
  "hot-staging": "ホットステージング",
  boostback: "ブーストバック噴射",
  "boostback-end": "ブーストバック噴射が終わる",
  "booster-landing": "ブースターの着陸噴射",
  "booster-caught": "ブースターをキャッチ",
  "booster-lost": "ブースターを失う",
  "booster-splashdown": "ブースターが着水",
  relight: "エンジンを再点火",
  splashdown: "着水",
  "engines-fail": "エンジンが止まりはじめる",
  "signal-lost": "通信がとだえる",
  "ship-lost": "宇宙船を失う",
  "steering-lost": "姿勢を制御できなくなる",
  "not-parted": "切りはなしに失敗",
  terminated: "飛行中断の装置が作動",
  "stack-lost": "ロケットを失う",
  cutoff: "第1段のエンジンを停止",
  separation: "第1段と第2段を切りはなす",
  "entry-burn": "再突入の噴射",
  "entry-burn-end": "再突入の噴射が終わる",
  "landing-burn": "着陸噴射",
  landing: "着陸",
  "second-ignition": "第2段のエンジンに点火",
  fairing: "フェアリングを切りはなす",
  "in-orbit": "エンジンを停止し、軌道に乗る",
  "side-cutoff": "サイドブースターのエンジンを停止",
  "side-separation": "サイドブースターを切りはなす",
  "side-turn": "ブーストバック噴射",
  "side-turn-end": "ブーストバック噴射が終わる",
  "side-entry": "再突入の噴射",
  "side-entry-end": "再突入の噴射が終わる",
  "side-burn": "着陸噴射",
  "side-landing": "陸に着陸",
  "upper-ignition": "上段のエンジンに点火",
  "core-cutoff": "中央コアのエンジンを停止",
  "core-separation": "上段を切りはなす",
  seco: "宇宙船のエンジンを停止",
  insertion: "軌道に乗る噴射",
  "insertion-end": "軌道に乗る噴射が終わる",
  payload: "衛星を放しはじめる",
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

/** A time as an attribute has it: `390`, `T+390` or `T-5`. Null when it is not one. */
export function readTime(text: string | null): number | null {
  const found = /^\s*(?:T\s*)?([+\-−]?)\s*(\d+(?:\.\d+)?)\s*$/i.exec(text ?? "");
  return found ? Number(found[2]) * (found[1] === "" || found[1] === "+" ? 1 : -1) : null;
}
