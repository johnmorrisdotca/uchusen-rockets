// Every country that took part in a craft, not only the one it comes from, each with what it contributed (in English, Japanese and French) and its source, read 2026-11-16 from the pages named in `sources.ts`.
// `countryOf` stays as it was: one country of origin, or a blank. A craft with no line here has the one country its own article names, as "its country of origin"; a ship of the SPX fleet is this package's own design and has none.
// Where an agency is the contributor (ESA), the countries are the ones its pages list, marked `via` so a picture can show them as one group.
import { ROCKET_COUNTRIES, type CountryCode } from "./countries.ts";
import type { SourceId } from "./sources.ts";
import type { Figure } from "./types.ts";

/**
 * The former countries that `@johnmorrisdotca/hata` draws a flag for, each by the code hata keeps it under (ISO 3166-3 where it has one, the IOC's where it does not): the Soviet Union is "SUHH".
 *
 * @example
 * ```ts
 * import { FORMER_COUNTRY_CODES } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(FORMER_COUNTRY_CODES.includes("SUHH"));
 * ```
 */
export const FORMER_COUNTRY_CODES = ["ANHH", "BOH", "BUMM", "CSHH", "CSXX", "DDDE", "FRG", "RHZW", "SUHH", "WIF", "YUCS", "ZRCD"] as const;

/**
 * A country code a partner may carry: an ISO 3166-1 alpha-2 code, or one of the former countries' codes that hata draws (the Soviet Union is "SUHH").
 *
 * @example
 * ```ts
 * import type { PartnerCode } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const soviet: PartnerCode = "SUHH";
 * console.log(soviet);
 * ```
 */
export type PartnerCode = CountryCode | (typeof FORMER_COUNTRY_CODES)[number];

/**
 * A short line in English, Japanese and French.
 *
 * @example
 * ```ts
 * import { partnersOf, type PartnerWords } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const contribution: PartnerWords | undefined = partnersOf("space-shuttle")[1]?.contribution;
 * console.log(contribution?.en, contribution?.ja);
 * ```
 */
export interface PartnerWords {
  en: string;
  ja: string;
  fr: string;
}

/**
 * The group a country is shown under when the group, not the country, made the contribution: `source` is the page that lists the country as one of the group's, and `named` is true when that page is about this craft and names the country, false when it is the group's own list of its members today and says nothing of this craft.
 *
 * @example
 * ```ts
 * import { partnersOf, type PartnerGroup } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const via: PartnerGroup | undefined = partnersOf("ariane-6")[0]?.via;
 * console.log(via?.group, via?.named);
 * ```
 */
export interface PartnerGroup {
  group: "esa";
  source: SourceId;
  named: boolean;
}

/**
 * A country that took part in a craft: its code, what it contributed in English, Japanese and French, and the source for that. A country shown through a group carries `via`.
 *
 * @example
 * ```ts
 * import { partnersOf, type Partner } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const canada: Partner | undefined = partnersOf("space-shuttle").find((partner) => partner.country === "CA");
 * console.log(canada?.contribution.en, canada?.source);
 * ```
 */
export interface Partner {
  /** An ISO 3166-1 alpha-2 code, or a former country's code ("SUHH"). Every one has a flag in hata. */
  country: PartnerCode;
  contribution: PartnerWords;
  /** The page that says what the country contributed. */
  source: SourceId;
  via?: PartnerGroup;
  note?: string;
}

const ESA_MEMBERS = ["AT", "BE", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LU", "NL", "NO", "PL", "PT", "RO", "SI", "ES", "SE", "CH", "GB"] as const satisfies readonly CountryCode[];

/**
 * The 23 Member States of the European Space Agency, as ESA's own page lists them (read 2026-11-16). Canada sits on ESA's council as a Cooperating State and is not in the list. The list is ESA today: where a craft's own page names the states that took part, `partnersOf` uses that list instead.
 *
 * @example
 * ```ts
 * import { ESA_MEMBER_STATES } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(ESA_MEMBER_STATES.value?.length, ESA_MEMBER_STATES.source);
 * ```
 */
export const ESA_MEMBER_STATES: Figure<readonly CountryCode[]> = { value: ESA_MEMBERS, source: "esa-member-states", date: "2026-11-16", note: "ESA's page: 23 Member States. Canada is a Cooperating State." };

const ORIGIN: PartnerWords = { en: "Its country of origin", ja: "開発国", fr: "Son pays d’origine" };
const TODAY = "ESA's Member States today, from ESA's own page. The pages read for this craft do not say which states paid for it.";

const one = (country: PartnerCode, contribution: PartnerWords, source: SourceId, note?: string): Partner => ({ country, contribution, source, ...(note ? { note } : {}) });
const through = (countries: readonly CountryCode[], contribution: PartnerWords, source: SourceId, via: SourceId, named: boolean, note?: string): Partner[] =>
  countries.map((country) => ({ country, contribution, source, via: { group: "esa", source: via, named }, ...(note ? { note } : {}) }));

const SPACELAB: PartnerWords = { en: "Spacelab, the European laboratory carried in the payload bay", ja: "ペイロードベイに搭載された欧州の実験室スペースラブ", fr: "Spacelab, le laboratoire européen transporté dans la soute de la navette" };
const COLUMBUS: PartnerWords = { en: "The Columbus laboratory, through ESA", ja: "ESA を通じたコロンバス実験棟", fr: "Le laboratoire Columbus, par l’intermédiaire de l’ESA" };
const ARIANE: PartnerWords = { en: "Pays into ESA's Ariane 6 programme, and its industry builds parts of the rocket", ja: "ESA のアリアン6計画に出資し、自国の企業が機体の部品を製造", fr: "Finance le programme Ariane 6 de l’ESA, et son industrie fabrique des pièces de la fusée" };

/** By rocket id, only where a craft has a partner beyond its country of origin, or has no country of origin at all. `ROCKET_PARTNERS` adds the rest. */
const SPECIFIC: Readonly<Record<string, readonly Partner[]>> = {
  "space-shuttle": [
    one("US", { en: "The orbiters and the programme, operated by NASA", ja: "NASA が運用したオービターとスペースシャトル計画", fr: "Les orbiteurs et le programme, exploités par la NASA" }, "wikipedia-space-shuttle"),
    one("CA", { en: "Canadarm, the Shuttle Remote Manipulator System, built by Canadian firms including Spar Aerospace", ja: "カナダアーム（スペースシャトルのリモート・マニピュレータ・システム）。スパー・エアロスペース社を含むカナダの企業が製造", fr: "Canadarm, le bras télémanipulateur de la navette (Shuttle Remote Manipulator System), construit par des entreprises canadiennes, dont Spar Aerospace" }, "csa-canadarm"),
    ...through(["AT", "BE", "DK", "FR", "DE", "IT", "NL", "ES", "CH", "GB"], SPACELAB, "collectspace-spacelab", "collectspace-spacelab", true, "Ten countries funded, designed and built Spacelab, which flew in the payload bay on many missions and is not drawn. Germany was West Germany then."),
  ],
  iss: [
    one("US", { en: "The US Orbital Segment: Destiny, Unity, the truss and the solar arrays", ja: "米国の軌道セグメント（デスティニー、ユニティ、トラス、太陽電池パドル）", fr: "Le segment orbital américain\u00a0: Destiny, Unity, la structure en treillis et les panneaux solaires" }, "wikipedia-iss-participants"),
    one("RU", { en: "The Russian Orbital Segment, including Zarya and Zvezda", ja: "ロシアの軌道セグメント（ザーリャ、ズヴェズダなど）", fr: "Le segment orbital russe, dont Zarya et Zvezda" }, "wikipedia-iss-participants"),
    one("JP", { en: "The Kibō laboratory", ja: "日本実験棟「きぼう」", fr: "Le laboratoire Kibō" }, "wikipedia-iss-participants"),
    one("CA", { en: "Canadarm2, Dextre and the Mobile Base System", ja: "カナダアーム2、デクスター、モバイル・ベース・システム", fr: "Canadarm2, Dextre et la base mobile (Mobile Base System)" }, "csa-canadarm2"),
    ...through(["BE", "DK", "FR", "DE", "IT", "NL", "NO", "ES", "SE", "CH", "GB"], COLUMBUS, "wikipedia-iss-participants", "nasa-iss-cooperation", true, "The eleven ESA countries NASA lists as taking part. ESA's own page names ten that signed the 1998 agreement and the United Kingdom, which joined in 2012; it adds Hungary, Luxembourg and Slovenia, which committed in 2019, and they are left out here."),
  ],
  hubble: [
    one("US", { en: "The telescope, deployed from a Space Shuttle in 1990", ja: "1990年にスペースシャトルから放出された望遠鏡本体", fr: "Le télescope, déployé depuis une navette spatiale en 1990" }, "esa-hubble-overview"),
    ...through(ESA_MEMBERS, { en: "Through ESA: the Faint Object Camera, the first two solar wings and a team at the Space Telescope Science Institute", ja: "ESA を通じて、微光天体カメラ、最初の2枚の太陽電池翼、宇宙望遠鏡科学研究所の要員を提供", fr: "Par l’intermédiaire de l’ESA\u00a0: la caméra pour objets faibles (Faint Object Camera), les deux premiers panneaux solaires et une équipe à l’Institut des sciences du télescope spatial" }, "esa-hubble-overview", "esa-member-states", false, TODAY),
  ],
  jwst: [
    one("US", { en: "Led its design and development", ja: "設計と開発を主導", fr: "A dirigé sa conception et son développement" }, "nasa-webb-international"),
    one("CA", { en: "The Fine Guidance Sensor and the Near-Infrared Imager and Slitless Spectrograph (NIRISS)", ja: "精密ガイドセンサーと近赤外線撮像装置・スリットレス分光器（NIRISS）", fr: "Le capteur de guidage de précision (FGS) et l’imageur et spectrographe sans fente dans le proche infrarouge (NIRISS)" }, "csa-webb-role"),
    ...through(ESA_MEMBERS, { en: "Through ESA: the NIRSpec instrument, the optical system of MIRI, the Ariane 5 launch and staff for operations", ja: "ESA を通じて、NIRSpec、MIRI の光学系、アリアン5による打ち上げ、運用要員を提供", fr: "Par l’intermédiaire de l’ESA\u00a0: l’instrument NIRSpec, le système optique de MIRI, le lancement par Ariane 5 et du personnel pour les opérations" }, "esa-webb-europe-role", "esa-member-states", false, `${TODAY} NASA counts 12 European nations among the contributors and does not name them.`),
  ],
  "apollo-soyuz": [
    one("US", { en: "The Apollo spacecraft, built by North American Rockwell and launched on a Saturn IB from Kennedy", ja: "ノースアメリカン・ロックウェル社製のアポロ宇宙船。ケネディ宇宙センターからサターンIBで打ち上げ", fr: "Le vaisseau Apollo, construit par North American Rockwell et lancé par une fusée Saturn IB depuis le centre spatial Kennedy" }, "wikipedia-apollo-soyuz"),
    one("SUHH", { en: "The Soyuz spacecraft, built by NPO Energia and launched from Baikonur", ja: "NPO エネルギア社製のソユーズ宇宙船。バイコヌールから打ち上げ", fr: "Le vaisseau Soyouz, construit par NPO Energia et lancé depuis Baïkonour" }, "wikipedia-apollo-soyuz", "The Soviet Union is not an ISO 3166-1 code; hata keeps its flag as SUHH."),
  ],
  n1: [one("SUHH", { en: "Made by OKB-1 and launched from Baikonur", ja: "OKB-1 が製造し、バイコヌールから打ち上げ", fr: "Fabriquée par l’OKB-1 et lancée depuis Baïkonour" }, "wikipedia-n1", "The infobox names the USSR. The Soviet Union is not an ISO 3166-1 code; hata keeps its flag as SUHH.")],
  "vostok-k": [one("SUHH", { en: "Made by OKB-1 and launched from Baikonur", ja: "OKB-1 が製造し、バイコヌールから打ち上げ", fr: "Fabriquée par l’OKB-1 et lancée depuis Baïkonour" }, "wikipedia-vostok-k", "The infobox names the Soviet Union, which is not an ISO 3166-1 code; hata keeps its flag as SUHH.")],
  energia: [one("SUHH", { en: "Made by NPO Energia and launched from Baikonur", ja: "NPO エネルギアが製造し、バイコヌールから打ち上げ", fr: "Fabriquée par NPO Energia et lancée depuis Baïkonour" }, "wikipedia-energia", "The infobox names the Soviet Union, which is not an ISO 3166-1 code; hata keeps its flag as SUHH.")],
  buran: [one("SUHH", { en: "The orbiter's body was developed by NPO Molniya. Launched once, from Baikonur", ja: "NPO モルニヤが機体を開発し、打ち上げはバイコヌールからの一度だけ", fr: "Cellule de l’orbiteur développée par NPO Molnia. Navette lancée une seule fois, depuis Baïkonour" }, "russianspaceweb-buran", "The page names the USSR. The Soviet Union is not an ISO 3166-1 code; hata keeps its flag as SUHH.")],
  "luna-9": [one("SUHH", { en: "Developed by OKB-1 and the Lavochkin plant, and launched from Baikonur", ja: "OKB-1 とラボーチキン工場が開発し、バイコヌールから打ち上げ", fr: "Développée par l’OKB-1 et l’usine Lavotchkine, et lancée depuis Baïkonour" }, "rostec-luna-9", "The page names the Soviet station. The Soviet Union is not an ISO 3166-1 code; hata keeps its flag as SUHH.")],
  "lunokhod-1": [one("SUHH", { en: "Built by the Lavochkin plant, with a chassis by VNIItransmash, and launched from Baikonur", ja: "ラボーチキン工場が製造し、車台は VNII トランスマシュが担当。バイコヌールから打ち上げ", fr: "Construit par l’usine Lavotchkine, avec un châssis du VNIITransmach, et lancé depuis Baïkonour" }, "rg-lunokhod-1", "The page names the Soviet rover. The Soviet Union is not an ISO 3166-1 code; hata keeps its flag as SUHH.")],
  "vega-c": [one("IT", { en: "The lead manufacturer is from Italy", ja: "主な製造会社はイタリアの会社", fr: "Le principal fabricant est établi en Italie" }, "wikipedia-vega-c", "The footnote to the infobox's country of origin, European multi-national."), one("BE", { en: "Companies based here made significant contributions to the rocket", ja: "自国の会社が機体づくりに大きく貢献", fr: "Des entreprises du pays ont contribué de façon importante à la fusée" }, "wikipedia-vega-c", "The same footnote."), one("FR", { en: "Companies based here made significant contributions to the rocket", ja: "自国の会社が機体づくりに大きく貢献", fr: "Des entreprises du pays ont contribué de façon importante à la fusée" }, "wikipedia-vega-c", "The same footnote."), one("NL", { en: "Companies based here made significant contributions to the rocket", ja: "自国の会社が機体づくりに大きく貢献", fr: "Des entreprises du pays ont contribué de façon importante à la fusée" }, "wikipedia-vega-c", "The same footnote."), one("ES", { en: "Companies based here made significant contributions to the rocket", ja: "自国の会社が機体づくりに大きく貢献", fr: "Des entreprises du pays ont contribué de façon importante à la fusée" }, "wikipedia-vega-c", "The same footnote."), one("CH", { en: "Companies based here made significant contributions to the rocket", ja: "自国の会社が機体づくりに大きく貢献", fr: "Des entreprises du pays ont contribué de façon importante à la fusée" }, "wikipedia-vega-c", "The same footnote."), one("UA", { en: "Companies based here made significant contributions to the rocket", ja: "自国の会社が機体づくりに大きく貢献", fr: "Des entreprises du pays ont contribué de façon importante à la fusée" }, "wikipedia-vega-c", "The same footnote.")],
  antares: [one("US", { en: "Designed the rocket and launched it from Virginia", ja: "ロケットを設計し、バージニア州から打ち上げ", fr: "A conçu la fusée et l’a lancée depuis la Virginie" }, "northrop-grumman-antares-guide"), one("UA", { en: "Yuzhmash made the tanks and structure of the first stage", ja: "ユージュマシュ社が第1段のタンクと構造を製造", fr: "Ioujmach a fabriqué les réservoirs et la structure du premier étage" }, "northrop-grumman-antares-guide", "\"Yuzhmash State Enterprise manufactures the Stage 1 core structures\", under the design authority of the State Design Office Yuzhnoye."), one("RU", { en: "The two RD-181 engines, made by Energomash", ja: "エネルゴマッシュ社製の RD-181 エンジン2基", fr: "Les deux moteurs RD-181, fabriqués par Energomach" }, "northrop-grumman-antares-guide", "\"Two Energomash RD-181 engines\".")],
  "sputnik-1": [one("SUHH", { en: "Built and launched by the Soviet Union", ja: "ソ連が製造・打ち上げ", fr: "Construit et lancé par l’Union soviétique" }, "nasa-history-sputnik-chronology", "NASA's chronology names the USSR. The Soviet Union is not an ISO 3166-1 code; hata keeps its flag as SUHH.")],
  mir: [one("SUHH", { en: "Launched on 19 February 1986. The 1995 book calls the station the centre of the Russian manned space program.", ja: "1986年2月19日に打ち上げ。1995年の本では、ロシアの有人宇宙計画の中心とされている。", fr: "Lancée le 19 février 1986. Le livre de 1995 qualifie la station de centre du programme spatial habité russe." }, "nasa-sp-4225", "The Soviet Union is not an ISO 3166-1 code; hata keeps its flag as SUHH.")],
  electron: [
    one("NZ", { en: "Launches from Launch Complex 1 on the Māhia Peninsula", ja: "マヒア半島の第1発射施設から打ち上げ", fr: "Lancements depuis le complexe de lancement 1, sur la péninsule de Māhia" }, "wikipedia-electron", "Its source names New Zealand and the United States as its countries of origin."),
    one("US", { en: "A second launch site: Launch Complex 2 at Wallops, Virginia", ja: "第2の発射場：バージニア州ワロップスの第2発射施設", fr: "Un deuxième site de lancement\u00a0: le complexe de lancement 2 à Wallops, en Virginie" }, "wikipedia-electron", "Its source names New Zealand and the United States as its countries of origin."),
  ],
  "ariane-5": [
    one("FR", { en: "The lead manufacturer is from France", ja: "主な製造会社はフランスの会社", fr: "Le principal fabricant est établi en France" }, "wikipedia-ariane-5", "The footnote to the infobox's country of origin, European multi-national."),
    ...(["DE", "IT", "ES", "BE", "CH", "SE"] as const).map((country) => one(country, { en: "Companies based here made significant contributions to the rocket", ja: "自国の会社が機体づくりに大きく貢献", fr: "Des entreprises du pays ont contribué de façon importante à la fusée" }, "wikipedia-ariane-5", "The same footnote.")),
  ],
  "ariane-6": [
    one("FR", { en: "CNES, France's space agency, built and runs the launch site in French Guiana", ja: "フランス国立宇宙研究センター（CNES）が仏領ギアナの発射施設を建設・運用", fr: "Le CNES, l’agence spatiale de la France, a construit et exploite le site de lancement en Guyane française" }, "esa-ariane-6-cooperation", "France is also one of the participating states, and is listed once, here."),
    ...through(["AT", "BE", "CZ", "DE", "IT", "IE", "NL", "NO", "RO", "ES", "SE", "CH"], ARIANE, "esa-ariane-6-cooperation", "esa-ariane-6-cooperation", true),
  ],
  sls: [
    one("US", { en: "The rocket and the Orion capsule, used by NASA", ja: "NASA が使うロケットとオリオン宇宙船", fr: "La fusée et la capsule Orion, utilisées par la NASA" }, "wikipedia-sls"),
    ...through(ESA_MEMBERS, { en: "Through ESA: the European Service Module of Orion, built by Airbus Defence and Space", ja: "ESA を通じて、エアバス・ディフェンス・アンド・スペース社が製造したオリオンの欧州サービスモジュール", fr: "Par l’intermédiaire de l’ESA\u00a0: le module de service européen d’Orion, construit par Airbus Defence and Space" }, "wikipedia-esm", "esa-member-states", false, TODAY),
  ],
  orion: [
    one("US", { en: "The crew module, used by NASA", ja: "NASA が使うクルーモジュール", fr: "Le module d’équipage, utilisé par la NASA" }, "nasa-orion-guide"),
    ...through(ESA_MEMBERS, { en: "Through ESA: the European Service Module, built by Airbus Defence and Space", ja: "ESA を通じて、エアバス・ディフェンス・アンド・スペース社が製造した欧州サービスモジュール", fr: "Par l’intermédiaire de l’ESA\u00a0: le module de service européen, construit par Airbus Defence and Space" }, "esa-orion-service-module", "esa-member-states", false, TODAY),
  ],
  atv: through(ESA_MEMBERS, { en: "Through ESA: the craft, built in Europe", ja: "ESA を通じて、ヨーロッパで機体を製造", fr: "Par l’intermédiaire de l’ESA\u00a0: le vaisseau, construit en Europe" }, "esa-atv-jules-verne", "esa-member-states", false, TODAY),
  cygnus: [
    one("US", { en: "The craft and its service module, built by Northrop Grumman", ja: "ノースロップ・グラマン社が製造した機体とサービスモジュール", fr: "Le vaisseau et son module de service, construits par Northrop Grumman" }, "northrop-cygnus-fact-sheet"),
    one("IT", { en: "The cargo module, built by Thales Alenia Space", ja: "タレス・アレーニア・スペース社が製造した貨物モジュール", fr: "Le module de fret, construit par Thales Alenia Space" }, "northrop-cygnus-fact-sheet"),
  ],
  cassini: [
    one("US", { en: "The orbiter, built and run by NASA's Jet Propulsion Laboratory", ja: "NASA ジェット推進研究所が製造・運用した周回機", fr: "L’orbiteur, construit et exploité par le Jet Propulsion Laboratory de la NASA" }, "wikipedia-cassini-huygens"),
    one("IT", { en: "The Italian Space Agency (ASI) provided the high-gain antenna, the radar and the radio science subsystem", ja: "イタリア宇宙機関（ASI）が高利得アンテナ、レーダー、電波科学サブシステムを提供", fr: "L’Agence spatiale italienne (ASI) a fourni l’antenne à grand gain, le radar et le sous-système de radioscience" }, "wikipedia-cassini-huygens", "Italy is also an ESA Member State, and is listed once, here."),
    ...through(ESA_MEMBERS.filter((country) => country !== "IT"), { en: "Through ESA: the Huygens probe, which the orbiter carried to Titan", ja: "ESA を通じて、周回機が土星の衛星タイタンまで運んだ探査機ホイヘンスを提供", fr: "Par l’intermédiaire de l’ESA\u00a0: la sonde Huygens, que l’orbiteur a transportée jusqu’à Titan" }, "wikipedia-cassini-huygens", "esa-member-states", false, `${TODAY} The probe is not in the model.`),
  ],
  galileo: [
    one("US", { en: "The spacecraft, built by NASA's Jet Propulsion Laboratory", ja: "NASA ジェット推進研究所が製造した探査機", fr: "La sonde, construite par le Jet Propulsion Laboratory de la NASA" }, "nasa-galileo"),
    one("DE", { en: "The propulsion system, built by Messerschmitt-Bölkow-Blohm", ja: "メッサーシュミット・ベルコウ・ブローム社が製造した推進系", fr: "Le système de propulsion, construit par Messerschmitt-Bölkow-Blohm" }, "nasa-galileo", "Provided by the Federal Republic of Germany, which NASA calls its major international partner on Galileo. West Germany then; Germany's code is DE."),
  ],
  juno: [
    one("US", { en: "The spacecraft, operated by NASA with the Jet Propulsion Laboratory", ja: "NASA がジェット推進研究所とともに運用する探査機", fr: "La sonde, exploitée par la NASA avec le Jet Propulsion Laboratory" }, "nasa-juno"),
    one("IT", { en: "The Jovian Infrared Auroral Mapper (JIRAM)", ja: "木星赤外オーロラマッパー（JIRAM）", fr: "Le cartographe infrarouge des aurores joviennes (JIRAM)" }, "nasa-juno"),
  ],
  "atlas-v": [
    one("US", { en: "The rocket, built by United Launch Alliance", ja: "ユナイテッド・ローンチ・アライアンス社製のロケット", fr: "La fusée, construite par United Launch Alliance" }, "wikipedia-atlas-v"),
    one("RU", { en: "The RD-180 first-stage engine, made by NPO Energomash", ja: "NPO エネルゴマッシュ社製の第1段エンジン RD-180", fr: "Le moteur de premier étage RD-180, fabriqué par NPO Energomach" }, "wikipedia-atlas-v"),
  ],
};

function withOrigin(): Record<string, readonly Partner[]> {
  const all: Record<string, readonly Partner[]> = { ...SPECIFIC };
  for (const [id, figure] of Object.entries(ROCKET_COUNTRIES)) {
    if (Object.hasOwn(all, id) || figure.value === null || figure.source === null) continue;
    all[id] = [one(figure.value, ORIGIN, figure.source, figure.note)];
  }
  return all;
}

/**
 * Every country that took part in each rocket, by id: the rocket's country of origin, and the others that built a part, supplied it or flew with it. A rocket with one country has one partner whose line is "Its country of origin". The Space Shuttle has the United States, Canada and the ten countries of Spacelab; the ISS the five partners and the ESA countries; Ariane 6 the thirteen states ESA lists. A ship of the SPX fleet has none.
 *
 * @example
 * ```ts
 * import { ROCKET_PARTNERS } from "@johnmorrisdotca/uchusen-rockets";
 *
 * console.log(ROCKET_PARTNERS["jwst"]?.map((partner) => partner.country).slice(0, 3), Object.keys(ROCKET_PARTNERS).length);
 * ```
 */
export const ROCKET_PARTNERS: Readonly<Record<string, readonly Partner[]>> = withOrigin();

/**
 * The countries that took part in a rocket, each with what it contributed in English, Japanese and French and its source. A country shown through ESA carries `via`. A ship of the SPX fleet, which is this package's own design, and an id that is not read give an empty list. `countryOf` still gives the one country of origin, or a blank.
 *
 * @param rocket A rocket's id, built or planned.
 * @returns The partners, the country of origin first where it has one. Empty when there are none.
 * @example
 * ```ts
 * import { partnersOf } from "@johnmorrisdotca/uchusen-rockets";
 *
 * const shuttle = partnersOf("space-shuttle");
 * console.log(shuttle.map((partner) => partner.country).join(" "), shuttle[1]?.contribution.en);
 * ```
 */
export function partnersOf(rocket: string): readonly Partner[] {
  return Object.hasOwn(ROCKET_PARTNERS, rocket) ? (ROCKET_PARTNERS[rocket] as readonly Partner[]) : [];
}
