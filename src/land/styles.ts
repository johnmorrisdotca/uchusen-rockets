// The look of the hand landing: the picture, the numbers and marks over it, the two controls for thumbs or a mouse, and the score.
export const CSS = `
:host { display: block; position: relative; color: #f2f5fa; background: #05070d; font: 500 14px/1.35 system-ui, -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif; overflow: hidden; min-height: 300px; aspect-ratio: 16 / 9; container-type: size; }
:host([hidden]) { display: none; }
[hidden] { display: none !important; }
.stage { position: absolute; inset: 0; overflow: hidden; outline: none; touch-action: none; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
/* once it is over, a swipe up or down moves the page */
.stage.ended { touch-action: pan-y; }
.stage:focus-visible::after { content: ""; position: absolute; inset: 0; border: 3px solid #9cc4ff; border-radius: inherit; pointer-events: none; }
.stage > canvas, .stage > svg.plain { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.over { position: absolute; pointer-events: none; text-shadow: 0 1px 3px rgb(0 0 0 / .8), 0 0 12px rgb(0 0 0 / .5); }
.read { left: 8px; top: 8px; margin: 0; padding: 4px 8px 6px; border-radius: 10px; background: rgb(6 10 18 / .5); display: grid; grid-template-columns: auto auto; gap: 1px 12px; font-variant-numeric: tabular-nums; }
.read dd { margin: 0; font-weight: 650; text-align: right; min-width: 5.4em; }
.read .big { font-size: 22px; line-height: 1.2; }
.read .low { color: #ffb4a8; }
.advice { left: 50%; top: 12px; transform: translateX(-50%); margin: 0; padding: 6px 16px; border-radius: 999px; background: rgb(6 10 18 / .78); font-size: 19px; font-weight: 700; text-shadow: none; white-space: nowrap; border: 2px solid #ffd166; }
.advice:empty { display: none; }
.advice.good { border-color: #6fd08c; }
.advice.urgent { background: #7a1f14; border-color: #fff; }
.mark { left: 0; top: 0; width: 0; height: 0; z-index: 1; will-change: transform; }
.mark svg { position: absolute; left: -22px; top: -22px; width: 44px; height: 44px; overflow: visible; filter: drop-shadow(0 0 2px rgb(0 0 0 / .9)); }
.mark span { position: absolute; left: 0; top: 22px; transform: translateX(-50%); white-space: nowrap; font-size: 13px; font-weight: 650; }
.mark.deck span, .mark.low span { top: -40px; }
.mark.lands.right span, .mark.lands.left span { left: 26px; top: -9px; transform: none; }
.mark.lands.left span { left: auto; right: 26px; }
.deck path { fill: none; stroke: #fff; stroke-width: 2.5; }
.lands path { fill: none; stroke: #ffd166; stroke-width: 4; stroke-linecap: round; }
.lands.good path { stroke: #6fd08c; }
.lands .ok { display: none; }
.lands.good .ok { display: inline; }
.lands.good .no { display: none; }
.pad { position: absolute; bottom: 14px; touch-action: none; cursor: pointer; }
.pad p { margin: 0; position: absolute; left: 0; right: 0; bottom: 100%; padding-bottom: 4px; text-align: center; font-size: 13px; font-weight: 650; text-shadow: 0 1px 3px rgb(0 0 0 / .9); pointer-events: none; white-space: nowrap; }
.stick { left: 14px; width: 116px; height: 116px; }
.stick .ring { position: absolute; inset: 0; border-radius: 50%; background: rgb(8 13 24 / .5); border: 2px solid rgb(255 255 255 / .75); }
.stick .ring::before, .stick .ring::after { content: ""; position: absolute; background: rgb(255 255 255 / .4); }
.stick .ring::before { left: 50%; top: 10px; bottom: 10px; width: 1px; }
.stick .ring::after { top: 50%; left: 10px; right: 10px; height: 1px; }
.stick .knob { position: absolute; left: 50%; top: 50%; width: 48px; height: 48px; margin: -24px; border-radius: 50%; background: #f2f5fa; box-shadow: 0 1px 6px rgb(0 0 0 / .6); }
.lever { right: 14px; width: 56px; height: 176px; }
.lever p { left: auto; }
.lever .slot { position: absolute; inset: 0; border-radius: 12px; background: rgb(8 13 24 / .6); border: 2px solid rgb(255 255 255 / .75); overflow: hidden; }
.lever .fire { position: absolute; left: 0; right: 0; bottom: 0; background: linear-gradient(#ffb347, #ff7a2f); }
.lever .hold { position: absolute; left: -6px; right: -6px; height: 14px; margin-bottom: -7px; border-radius: 5px; background: #f2f5fa; box-shadow: 0 1px 6px rgb(0 0 0 / .7); }
.lever .need { position: absolute; right: 100%; margin: 0 8px -8px 0; height: 16px; font-size: 12px; line-height: 16px; font-weight: 650; white-space: nowrap; text-shadow: 0 1px 3px rgb(0 0 0 / .9); pointer-events: none; }
.lever .need::after { content: ""; display: inline-block; margin-left: 5px; border-left: 9px solid #ffd166; border-top: 6px solid transparent; border-bottom: 6px solid transparent; vertical-align: -1px; }
.lever .zero { position: absolute; left: 0; right: 0; bottom: 14%; height: 1px; background: rgb(255 255 255 / .6); }
.flip { right: 14px; bottom: 214px; width: 56px; height: 48px; border-radius: 12px; background: rgb(8 13 24 / .6); border: 2px solid rgb(255 255 255 / .75); box-sizing: border-box; }
.flip p { inset: 0; padding: 0; display: grid; place-items: center; }
.flip.now { background: #7a1f14; border-color: #fff; }
.flip.done { opacity: .45; cursor: default; }
.hint { left: 50%; top: calc(54% + 28px); transform: translateX(-50%); margin: 0; font-size: 13px; white-space: nowrap; }
.said { left: 50%; top: 54%; z-index: 2; transform: translate(-50%, -50%); margin: 0; padding: 8px 20px; border-radius: 999px; background: rgb(6 10 18 / .92); font-weight: 700; font-size: 18px; text-shadow: none; text-align: center; width: max-content; max-width: calc(100% - 32px); box-sizing: border-box; }
.said:empty { display: none; }
.score { position: absolute; right: 14px; top: 50%; transform: translateY(-50%); box-sizing: border-box; width: min(410px, calc(100% - 20px)); max-height: calc(100% - 16px); overflow: auto; padding: 16px 20px; border-radius: 14px; background: rgb(6 10 18 / .92); border: 1px solid rgb(255 255 255 / .35); }
.score h2 { margin: 0; padding-right: 36px; font-size: 17px; }
.score .shut { position: absolute; top: 2px; right: 2px; width: 44px; height: 44px; border: 0; border-radius: 12px; background: none; color: inherit; font: 400 26px/1 system-ui, sans-serif; cursor: pointer; }
.score .shut:hover { background: rgb(255 255 255 / .15); }
.score .shut:focus-visible { outline: 3px solid #9cc4ff; outline-offset: -4px; }
.score .total { margin: 2px 0 0; font-size: 34px; font-weight: 750; line-height: 1.15; font-variant-numeric: tabular-nums; }
.score .how { margin: 2px 0 8px; opacity: .92; }
.score table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
.score th, .score td { padding: 4px 0 4px 10px; border-top: 1px solid rgb(255 255 255 / .2); text-align: right; font-weight: 500; }
.score thead th { border-top: 0; font-size: 12px; opacity: .85; }
.score th:first-child { text-align: left; padding-left: 0; }
.score td { white-space: nowrap; }
.score td:last-child { font-weight: 700; }
.score .note { margin: 8px 0 0; font-size: 12px; opacity: .88; }
.score .back { margin: 8px 0 10px; padding: 8px 12px 10px; border-radius: 10px; background: rgb(255 209 102 / .12); border: 1px solid rgb(255 209 102 / .5); }
.score .back h3 { margin: 0 0 2px; font-size: 14px; }
.score .back p { margin: 0 0 2px; }
.score .back button { font: inherit; font-weight: 700; min-height: 44px; margin: 6px 0 0; padding: 0 16px; border: 0; border-radius: 9px; background: #ffd166; color: #1a1300; cursor: pointer; }
.score .back button:focus-visible { outline: 3px solid #9cc4ff; outline-offset: 2px; }
.score .back .note { margin: 4px 0 0; }
.stage:has(> svg.plain) { background: #17334d; }
.stage > svg.plain { left: 150px; width: calc(100% - 240px); top: 100px; height: calc(100% - 140px); }
.plain text { fill: #f2f5fa; font: 600 5px system-ui, sans-serif; }
@container (max-width: 640px) or (max-height: 400px) {
  .read { left: 0; right: 0; top: 0; border-radius: 0; grid-template: auto auto / none; grid-auto-flow: column; justify-content: space-between; font-size: 11px; gap: 0; }
  .read dd { min-width: 0; text-align: left; font-size: 14px; }
  .read .big { font-size: 14px; }
  .said { font-size: 15px; padding: 6px 16px; }
  .advice { top: 46px; font-size: 16px; padding: 4px 12px; box-sizing: border-box; width: max-content; max-width: calc(100% - 16px); white-space: normal; text-align: center; text-wrap: balance; word-break: auto-phrase; border-radius: 18px; }
  .stick { width: 132px; height: 132px; left: 10px; bottom: 10px; }
  .stick .knob { width: 54px; height: 54px; margin: -27px; }
  .lever { width: 64px; height: 168px; right: 10px; bottom: 10px; }
  .flip { width: 64px; height: 56px; right: 10px; bottom: 206px; }
  .mark.lands span { transform: translateX(-85%); }
  .stage:has(> .hint[hidden]) .mark.lands span { display: none; }
  .lever .need { display: flex; align-items: center; width: 5.6em; height: 28px; margin-bottom: -14px; font-size: 11px; line-height: 14px; white-space: normal; text-align: right; background: rgb(6 10 18 / .6); border-radius: 5px; }
  .hint { display: none; }
  .score { width: min(340px, 58%); top: auto; bottom: 10px; right: 10px; transform: none; padding: 10px 14px; font-size: 12.5px; }
  .score .total { font-size: 26px; }
  .score .how { margin-bottom: 4px; }
  .score .note { font-size: 11px; }
  .stage > svg.plain { left: 0; width: 100%; top: 84px; height: calc(100% - 244px); }
}
@container (max-width: 480px) and (min-height: 380px) {
  /* over the word of the place to land */
  .said { top: 45%; }
}
@container (max-width: 480px) {
  .score { width: auto; left: 10px; font-size: 13px; }
  .stage:has(.score:not([hidden])) .read { display: none; }
}
@container (max-height: 340px) {
  .stick { width: 100px; height: 100px; }
  .lever { height: 130px; }
  .flip { height: 44px; bottom: 166px; }
  .stage > svg.plain { height: calc(100% - 208px); }
  .stage:has(.score:not([hidden])) .read { display: none; }
}
@media (forced-colors: active) { .lever .fire, .stick .knob, .lever .hold { forced-color-adjust: none; } }
`;
