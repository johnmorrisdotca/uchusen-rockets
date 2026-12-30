// The demo's page, made from demo/index.html and the family's shared head, header, footer and language chooser (family-template.mjs). The Pages build (site.ts) writes it
// into site/, and the dev server serves the same files, so the tests play the page that is published. The header's words, in both languages, are demo/words.ts.
import { readdirSync, readFileSync } from "node:fs";

import { pageCreditsHtml, pageHeaderHtml, type PageTexts } from "@johnmorrisdotca/kazoku-ui/page-frame";

import { WORDS } from "../demo/words.ts";
import { FAMILY_SCRIPT, familyFooter, familyHead, familyHeader, familyUnreviewed, withFamilyTabs } from "@johnmorrisdotca/kazoku-ui/family-template";

const id = "uchusen-rockets";
/** Where every credit is written in full. */
const NOTICE = "https://github.com/johnmorrisdotca/uchusen-rockets/blob/main/NOTICE.md";

const said = WORDS as { en: Record<string, string>; ja: Record<string, string> };
// held by the page itself, ahead of its modules: asks again for a part that did not arrive
const LOAD_AGAIN = readFileSync(new URL("../demo/load-again.js", import.meta.url), "utf8").replace(
  "WORDS_HERE",
  JSON.stringify({ en: [said.en.loadFailed, said.en.tryAgain], ja: [said.ja.loadFailed, said.ja.tryAgain] }),
);
/** Where the family's picture cards are: with the site, so a page asks nothing of another address. */
const cards = "family/";

/** The family's footer, with the page's credits. */
export const footer = (): string => familyFooter({ id, credits: said.en.creditLine, creditsJa: said.ja.creditLine, creditsHref: NOTICE, cards });
const TITLE = "Uchusen Rockets 宇宙船: rockets drawn from sourced sizes";
const DESCRIPTION = "Line drawings and painted 3D views of rockets made from sourced sizes. Show each variant assembled, separated or one part at a time, on your own page. Available as a web component, an SVG string and a typed model.";

const TITLES = {
  "index.html": [TITLE, DESCRIPTION],
  "compare.html": ["Uchusen Rockets 宇宙船: compare craft", "Rockets, spacecraft and SPX fleet ships side by side in one 3D view, each at its true size, with the Earth behind them."],
  "journey.html": ["Uchusen Rockets 宇宙船: journey mode", "Fly a real rocket or a ship of the SPX fleet from the Earth to the Moon or a planet: launch windows from real positions, the burns, the flip and live figures during the trip."],
  "replay.html": ["Uchusen Rockets 宇宙船: watch a real flight", "Watch Starship return from space to the tower or Falcon 9's first stage land on a drone ship. Choose a camera, change the speed or watch the whole flight from liftoff."],
  "land.html": ["Uchusen Rockets 宇宙船: land it yourself", "Fly Starship from orbit to the tower and score the catch. Land Falcon 9 on a drone ship, catch Super Heavy or fly Apollo 11's lunar module down to the Moon."],
  "launch.html": ["Uchusen Rockets 宇宙船: launch it yourself", "Fly a Falcon 9 from its pad to orbit by hand, in the browser: lean it over, set the power, drop the empty stage, and get a score."],
  "mission.html": ["Uchusen Rockets 宇宙船: fly a whole mission", "Fly a whole Falcon 9 mission by hand, in the browser: land its first stage on a drone ship and take its second stage to orbit. You fly one, the computer flies the other, and you can swap them at any time."],
  "short.html": ["Uchusen Rockets 宇宙船: short missions", "Twelve short parts of real flights to fly by hand in the browser, each with one goal and three levels: land a booster on its ship, stop a slide, fly the last push to orbit, or be caught by the tower."],
  "poster.html": ["Uchusen Rockets 宇宙船: Rockets of the World", "Every built craft at one true scale, with the SPX ships in their own row. Zoom in or print it."],
  "beam.html": ["Uchusen Rockets 宇宙船: tractor beam", "A soft cone from a drone to the part it carries, in the painted look, the line look, and as a dotted line when motion is reduced."],
  "swarm.html": ["Uchusen Rockets 宇宙船: drone swarm", "Boxes represent the drones. They fly outside the hull and move in on the final leg, at the busiest moment of the build."],
  "inspect.html": ["Uchusen Rockets 宇宙船: inspect", "A finished ship stays still while one to a hundred drones fly around it, pausing to look before moving on. Nothing is built."],
  "fleet-db.html": ["Uchusen Rockets 宇宙船: fleet record", "The SPX ships, then one ship's sections. Pick them from a row of buttons; the choice is kept in the URL."],
  "fleet-compare.html": ["Uchusen Rockets 宇宙船: three ships at one scale", "The explorer, the command ship and the heavy transport side by side at one scale, drawn from their own models. The view is kept in the URL."],
  "yard.html": ["Uchusen Rockets 宇宙船: yard", "Three bays side by side. The name is temporary. Choose a bay, the lounge, the visitor port or the free spine, and play that bay's ship being built."],
  "kids.html": ["Uchusen Rockets 宇宙船: sheets for children", "Printable sheets for children: a rocket to colour, a rocket to cut out and stand up, and rockets beside a person and a building at one scale, on A4 or US Letter, in English and Japanese. Print them or save a PDF."],
  "embed-page.html": ["Uchusen Rockets 宇宙船: embed", "Choose a rocket and copy the code that puts it on your own page. The same choices open the plain embed frame."],
  "builder.html": ["Uchusen Rockets 宇宙船: code builder", "Choose a rocket, its look and its parts, then copy the code to put it on your own page."],
} as const;
/** What each page is, in both languages, for the page frame's header line (and its title and description in the reader's language). The English is the page's title and description above. */
interface PageName { en: string; ja: string; jaDescription: string }

const WHAT: Record<string, PageName> = {
  "index.html": { en: "rockets drawn from sourced sizes", ja: "出典のある寸法から描いたロケット", jaDescription: "出典のある寸法から描いたロケットです。線の絵、太い線、彩色の 3D で、組み立てた姿、ばらした姿、部品ひとつずつを見られ、自分のページにも置けます。" },
  "compare.html": { en: "compare craft", ja: "機体をくらべる", jaDescription: "ロケット、宇宙船、SPX 艦隊の船を、本当の大きさで横に並べて、地球を背にした 3D で見くらべます。" },
  "journey.html": { en: "journey mode", ja: "旅のモード", jaDescription: "本物のロケットや SPX 艦隊の船で、地球から月や惑星へ飛びます。実際の位置から出発の時期を決め、噴射、向きの反転、飛行中の数値を見られます。" },
  "replay.html": { en: "watch a real flight", ja: "実際の飛行を見る", jaDescription: "宇宙から戻ってタワーにキャッチされるスターシップや、ドローン船に着陸するファルコン9の第1段を見られます。カメラや再生の速さを選べます。打ち上げから見ることもできます。" },
  "land.html": { en: "land it yourself", ja: "自分で着陸させる", jaDescription: "スターシップを軌道からタワーまで飛ばすと、キャッチの点数がつきます。ファルコン9をドローン船に、スーパーヘビーをタワーのアームに、アポロ11号の月着陸船を月に降ろします。" },
  "launch.html": { en: "launch it yourself", ja: "自分で打ち上げる", jaDescription: "ファルコン9を発射台から軌道まで、ブラウザーで自分で操縦します。機体を傾け、出力を調整し、空になった第1段を切りはなして、点数に挑戦できます。" },
  "mission.html": { en: "fly a whole mission", ja: "ミッション全体に挑戦する", jaDescription: "ファルコン9の飛行を、ブラウザーで始めから終わりまで操縦できます。第1段はドローン船に着陸させ、第2段は軌道に乗せます。片方は自分で、もう片方はコンピューターが操縦し、いつでも入れかえられます。" },
  "short.html": { en: "short missions", ja: "短いミッション", jaDescription: "実際の飛行の短い場面を、ブラウザーで自分で操縦します。全部で12あり、目標はひとつずつ、結果は3段階です。ブースターを船に着陸させたり、横すべりを止めたり、軌道への最後のひと押しをしたり、タワーにキャッチされたりします。" },
  "poster.html": { en: "Rockets of the World", ja: "世界のロケット", jaDescription: "作られたすべての機体を同じ縮尺で並べ、SPX の船は別の列に置いたポスターです。印刷も拡大もできます。" },
  "beam.html": { en: "tractor beam", ja: "トラクタービーム", jaDescription: "ドローンから運ぶ部品へのびるやわらかい光の円すいを、彩色、線の絵、動きを減らす設定の点線で見せます。" },
  "swarm.html": { en: "drone swarm", ja: "ドローンの群れ", jaDescription: "箱がドローンの代わりです。船体の外を飛び、組み立てがいちばん忙しいときに最後の区間で近づきます。" },
  "inspect.html": { en: "inspect", ja: "点検", jaDescription: "完成した船が止まっています。1機から100機のドローンが周りを飛び、止まって見て、次へ移ります。何も組み立てません。" },
  "fleet-db.html": { en: "fleet record", ja: "艦隊の記録", jaDescription: "SPX の船と、1隻の区画を、1列のボタンで選びます。選んだものはアドレスに残ります。" },
  "fleet-compare.html": { en: "three ships at one scale", ja: "3隻を同じ縮尺で", jaDescription: "探査船、指揮船、大型輸送船を、それぞれのモデルから同じ縮尺で並べます。表示はアドレスに残ります。" },
  "yard.html": { en: "yard", ja: "造船所", jaDescription: "3つのベイが並んでいます。名前は仮のものです。ベイ、ラウンジ、見学用の港、空いている背骨を選び、そのベイの船ができていく様子を再生します。" },
  "kids.html": { en: "sheets to print", ja: "印刷用シート", jaDescription: "子ども向けの印刷用シートです。色を塗るロケット、切り抜いて立てるロケット、人やビルとロケットの大きさを比べる図を、英語と日本語で用意します。A4 でも US レターでも、印刷するか PDF で保存できます。" },
  "embed-page.html": { en: "embed", ja: "自分のページに置く", jaDescription: "ロケットを選び、そのとおりの絵を自分のページに置くコードをコピーします。同じ選び方で、枠だけのページも開けます。" },
  "builder.html": { en: "code builder", ja: "コードを作る", jaDescription: "ロケット、見た目、見せる部品を選び、そのとおりの絵を自分のページに置くコードをコピーします。" },
};

const CODE_PANEL = `<section data-say-label="code">
        <h2 data-say="code">The code</h2>
        <kazoku-embed-panel id="embed-panel" data-testid="embed-panel" aspect="1.3333" docs-href="docs/"></kazoku-embed-panel>
      </section>`;

/** The family's page frame for a page: what it is, a way home, and its credits, in the place of the source's <!--frame:header--> and <!--frame:credits--> (kazoku-ui's page-frame). */
export function frame(html: string, file: string, description: string, what = WHAT[file]): string {
  if (!what) throw new Error(`no page frame words for ${file}`);
  const texts: PageTexts = {
    en: { name: "Uchusen Rockets 宇宙船", what: what.en, description },
    ja: { name: "宇宙船 Uchusen Rockets", what: what.ja, description: what.jaDescription },
  };
  // The footer has the credits, so a page with the footer does not say them twice.
  const credits = html.includes("<!--family:footer-->") ? "" : pageCreditsHtml({ en: said.en.creditLine!, ja: said.ja.creditLine! }, { href: NOTICE });
  return html.replace("<!--code-panel-->", CODE_PANEL).replace("<!--frame:header-->", pageHeaderHtml(texts, { meta: true, sheets: "kids.html" })).replace("<!--frame:credits-->", credits);
}

/** The front page's links, and those of every other page. */
const LINKS = [{ href: "docs/index.html", say: "pageDocs" }];
const BACK = [{ href: "./", say: "pageRockets" }, { href: "./#explore", say: "pageExplore" }, ...LINKS];

/** The Explore tab: every page of the site by kind, each with a picture of itself (demo/cards, made by scripts/page-cards.ts), its name and a line. The SPX ships' own pages join their kind from demo/showcase. */
type Card = readonly [file: string, en: string, ja: string, line: string, lineJa: string];
const EXPLORE: readonly { en: string; ja: string; ships?: true; pages: readonly Card[] }[] = [
  { en: "Fly", ja: "飛ばす", pages: [
    ["journey", "Journey to a planet", "惑星への旅", "Leave the Earth for the Moon or a planet, in a real rocket or an SPX ship", "本物のロケットや SPX の船で、地球から月や惑星へ飛びます"],
    ["replay", "Watch a real flight", "実際の飛行を見る", "Watch Starship and Falcon 9's first stage come back from space", "スターシップとファルコン9の第1段が宇宙から戻るところを見られます"],
    ["launch", "Launch it yourself", "自分で打ち上げる", "Take a Falcon 9 from its pad to orbit by hand", "ファルコン9を、発射台から軌道まで自分で操縦します"],
    ["land", "Land it yourself", "自分で着陸させる", "A Falcon 9, a Starship or Apollo 11's lunar module", "ファルコン9、スターシップ、アポロ11号の月着陸船を着陸させます"],
    ["mission", "Fly a whole mission", "ミッション全体に挑戦する", "Land the first stage and take the second to orbit", "第1段を着陸させ、第2段を軌道に乗せます"],
    ["short", "Short missions", "短いミッション", "Twelve short parts of real flights, one goal each", "実際の飛行の短い場面が12あり、目標はひとつずつです"],
  ] },
  { en: "Compare and print", ja: "くらべる・印刷する", pages: [
    ["compare", "Compare craft", "機体をくらべる", "Any craft side by side at true size, in 3D", "好きな機体を本当の大きさで横に並べて、3D でくらべます"],
    ["poster", "Rockets of the World", "世界のロケット", "Every craft at one scale, to zoom or print", "すべての機体を同じ縮尺で並べたポスターです。拡大も印刷もできます"],
    ["kids", "Sheets for children", "子ども向けのシート", "Rockets to colour, cut out and compare", "ロケットを塗ったり、切り抜いたり、大きさをくらべたりできます"],
    ["embed-page", "Put one on your page", "自分のページに置く", "Choose a rocket and copy the code", "ロケットを選んで、コードをコピーします"],
  ] },
  { en: "The SPX ships", ja: "SPX の船", ships: true, pages: [
    ["yard", "The yard", "造船所", "Three bays, and the ships being built in them", "3つのベイと、そこで組み立てられる船を見られます"],
    ["fleet-db", "Fleet record", "艦隊の記録", "Each ship, section by section", "船を1隻ずつ、区画ごとに見られます"],
    ["fleet-compare", "Three ships at one scale", "3隻を同じ縮尺で", "The explorer, the command ship and the transport", "探査船、指揮船、大型輸送船を並べます"],
    ["inspect", "Drones on inspection", "ドローンの点検", "Up to a hundred drones look over a finished ship", "最大100機のドローンが、完成した船を見てまわります"],
    ["swarm", "Drone swarm", "ドローンの群れ", "How the drones fly round a ship being built", "組み立て中の船のまわりを、ドローンが飛ぶ様子です"],
    ["beam", "Tractor beam", "トラクタービーム", "The light between a drone and the part it carries", "ドローンと、運んでいる部品をつなぐ光です"],
  ] },
];

const both = (en: string, ja: string): string => ` data-text-en="${escapeMarkup(en)}" data-text-ja="${escapeMarkup(ja)}">${escapeMarkup(en)}`;

const card = ([file, en, ja, line, lineJa]: Card): string =>
  `<li><a href="${file}.html"><img src="cards/${file}.webp" alt="" width="480" height="300" loading="lazy" decoding="async"><b${both(en, ja)}</b><span${both(line, lineJa)}</span></a></li>`;

const SHOWCASES = new URL("../demo/showcase/", import.meta.url);

/** The SPX ships' own pages: the file each is written to, and what is on it. */
export const showcasePages = (): [file: string, page: ShowcasePage][] =>
  readdirSync(SHOWCASES).filter((name) => /^[a-z][a-z0-9-]*\.json$/.test(name)).map((name) => [name === "hanabusa.json" ? "showcase.html" : `showcase-${name.slice(0, -5)}.html`, JSON.parse(readFileSync(new URL(name, SHOWCASES), "utf8")) as ShowcasePage]);

const explore = (): string =>
  EXPLORE.map(({ en, ja, ships, pages }) => {
    const own = ships ? showcasePages().map(([file, { name, japanese, role }]): Card => [file.slice(0, -5), name, japanese, role.en, role.ja]) : [];
    return `<section class="page-cards"><h2${both(en, ja)}</h2><ul>${[...own, ...pages].map(card).join("")}</ul></section>`;
  }).join("\n");

/** The floating button that gives a page's own part the whole window (demo/full-screen.ts). A ship's portrait fills its page already. */
const FULL_SWITCH = `<button type="button" class="full-switch" id="full-switch" data-testid="full-switch" aria-pressed="false">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path class="full-open" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /><path class="full-close" d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /></svg>
      <span class="full-open" data-say="fullOpen">Full screen</span><span class="full-close" data-say="fullClose">Exit full screen</span>
    </button>`;
const hasFull = (file: string): boolean => !file.startsWith("showcase");

/** The page's text with the family's blocks put in where its comments say. */
export function renderIndex(file: keyof typeof TITLES = "index.html"): string {
  const html = readFileSync(new URL(`../demo/${file}`, import.meta.url), "utf8");
  const [title, description] = TITLES[file];
  const page = renderPage(html, file, title, description);
  if (file !== "index.html") return page;
  return withFamilyTabs(page.replace("<!--explore-->", explore), {
    id,
    own: [{ id: "rockets", en: said.en.pageRockets!, ja: said.ja.pageRockets! }, { id: "compare", en: said.en.pageCompare!, ja: said.ja.pageCompare! }, { id: "explore", en: said.en.pageExplore!, ja: said.ja.pageExplore! }],
    cards,
  });
}

export interface ShowcasePage {
  rocket: string;
  variant?: string;
  docked?: string;
  lights?: "running";
  mobileExhaustSide?: "left";
  name: string;
  japanese: string;
  registry: string;
  label: string;
  title: string;
  description: string;
  what: PageName;
  role: { en: string; ja: string };
  credits: { label: string; href: string }[];
}

function escapeMarkup(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

export function renderShowcase(file: string, page: ShowcasePage): string {
  const template = readFileSync(new URL("../demo/showcase.html", import.meta.url), "utf8");
  const model = { rocket: page.rocket, variant: page.variant, docked: page.docked, lights: page.lights, label: page.label };
  const attributes = Object.entries(model).flatMap(([key, value]) => value === undefined ? [] : [`${key}="${escapeMarkup(value)}"`]).join(" ");
  const ship = `<uchusen-rocket id="ship" showcase inspector="off" assets="./assets/" ${attributes}></uchusen-rocket>`;
  const credits = page.credits.map(({ label, href }) => `<p><a href="${escapeMarkup(href)}">${escapeMarkup(label)}</a></p>`).join("\n      ");
  const shell = page.mobileExhaustSide === "left"
    ? template.replace('<main class="showcase">', '<main class="showcase" data-mobile-exhaust-side="left">')
    : template;
  const html = shell.replace("<!--showcase:ship-->", () => ship)
    .replace("<!--showcase:registry-->", () => escapeMarkup(page.registry))
    .replace("<!--showcase:japanese-->", () => escapeMarkup(page.japanese))
    .replace("<!--showcase:name-->", () => escapeMarkup(page.name))
    .replace("<!--showcase:role-->", () => escapeMarkup(page.role.en))
    .replace("<!--showcase:map-credits-->", () => credits);
  const words = {
    en: { ...WORDS.en, showcaseRole: page.role.en },
    ja: { ...WORDS.ja, showcaseRole: page.role.ja },
  };
  return renderPage(html, file, page.title, page.description, page.what, words);
}

function renderPage(html: string, file: string, title: string, description: string, what = WHAT[file], words = WORDS): string {
  const rowed = html.replace("<!--family:header--><!--frame:header-->", `<!--family:header-->
      <div class="page-row"><!--frame:header--></div>`);
  const full = hasFull(file)
    ? rowed.replace("</head>", '  <link rel="stylesheet" href="full-screen.css" />\n  </head>').replace("</main>", `</main>\n    ${FULL_SWITCH}`)
    : rowed;
  return frame(full, file, description, what)
    .replace("<!--family:head-->", `${familyHead({ id, title, description })}\n    <link rel="icon" href="icon.png" />`)
    .replace("<!--family:header-->", familyHeader({ id, links: file === "index.html" ? LINKS : BACK }))
    .replace("<!--family:unreviewed-->", familyUnreviewed({ id }))
    .replace("<!--family:footer-->", footer())
    .replace(
      /<!--family:scripts ([\w./-]+)-->/,
      (_, script: string) =>
        `<script>\n${LOAD_AGAIN}</script>\n<script>${FAMILY_SCRIPT}</script>\n<script>window.uchusenLanguage = familyLanguage({ id: ${JSON.stringify(id)}, words: ${JSON.stringify(words)} });</script>\n<script type="module" src="kazoku-parts.js"></script>\n<script type="module" src="${script}"></script>${hasFull(file) ? '\n<script type="module" src="js/full-screen.js"></script>' : ""}`,
    );
}
