// The look of the flight view: the picture, the numbers over it and the time bar under it.
export const CSS = `
:host { display: block; position: relative; color: #f2f5fa; background: #05070d; font: 500 14px/1.35 system-ui, -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif; overflow: hidden; min-height: 260px; aspect-ratio: 16 / 9; container-type: size; }
:host([hidden]) { display: none; }
.stage { position: absolute; inset: 0 0 var(--bar, 64px) 0; overflow: hidden; }
.stage canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
[hidden] { display: none !important; }
.over { position: absolute; pointer-events: none; text-shadow: 0 1px 3px rgb(0 0 0 / .75), 0 0 12px rgb(0 0 0 / .45); }
.read { left: 16px; top: 14px; margin: 0; display: grid; grid-template-columns: auto auto; gap: 2px 14px; font-variant-numeric: tabular-nums; }
.read .clock { grid-column: 1 / -1; font-size: 30px; font-weight: 650; letter-spacing: .01em; line-height: 1.1; margin: 0 0 6px; }
.read dt { opacity: .82; }
.read dd { margin: 0; font-weight: 650; text-align: right; }
.how { right: 16px; top: 14px; text-align: right; max-width: 46%; }
.how p { margin: 0; }
.how .kind { display: inline-flex; align-items: center; gap: 8px; font-weight: 650; font-size: 15px; }
.how .why { opacity: .85; font-size: 13px; }
.swatch { width: 26px; height: 10px; border-radius: 2px; display: inline-block; }
.said { left: 50%; bottom: 12px; transform: translateX(-50%); padding: 5px 12px; border-radius: 999px; background: rgb(6 10 18 / .72); font-weight: 600; width: max-content; max-width: calc(100% - 32px); box-sizing: border-box; text-align: center; text-shadow: none; }
.said:empty { display: none; }
.mark { left: 0; top: 0; display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; will-change: transform; }
.mark i { width: 9px; height: 9px; border-radius: 50%; margin-left: -4.5px; box-shadow: 0 0 0 2px rgb(5 7 13 / .7), 0 0 10px currentColor; background: currentColor; }
.mark.ship i { background: #ffc46b; }
.mark.lost i { width: auto; height: auto; margin-left: -7px; border-radius: 0; background: none !important; box-shadow: none; font: 700 24px/0 system-ui, sans-serif; text-shadow: 0 0 4px rgb(5 7 13 / .9); }
.mark.lost i::before { content: "\\00d7"; }
.mark.booster i { background: #7fd0ff; border-radius: 2px; }
.foot { position: absolute; left: 0; right: 0; bottom: 0; height: var(--bar, 64px); padding: 0 18px; background: #0a0f1a; }
.line { position: absolute; left: 18px; right: 18px; top: 22px; height: 12px; border-radius: 3px; overflow: hidden; background: #1a2333; }
.line b { position: absolute; top: 0; bottom: 0; }
.recorded { background: #6fd08c; }
.planned { background: repeating-linear-gradient(115deg, #ffd166 0 4px, #5a4a1f 4px 8px); }
.calculated { background: radial-gradient(circle at 3px 3px, #8fb4ff 1.6px, transparent 1.9px) 0 0 / 6px 6px, #24304a; }
.line .done { left: 0; background: rgb(255 255 255 / .0); border-right: 2px solid #fff; }
.ticks { position: absolute; left: 18px; right: 18px; top: 12px; height: 32px; pointer-events: none; }
.ticks i { position: absolute; top: 6px; width: 2px; height: 20px; margin-left: -1px; background: #fff; opacity: .85; }
.ticks i.other { opacity: .35; }
.ticks span { position: absolute; top: 27px; transform: translateX(-50%); font-size: 11px; white-space: nowrap; opacity: .85; }
.line, .ticks { transition: none; }
input[type=range] { position: absolute; left: 10px; right: 10px; top: 10px; width: calc(100% - 20px); height: 36px; margin: 0; background: none; -webkit-appearance: none; appearance: none; cursor: pointer; }
input[type=range]::-webkit-slider-runnable-track { height: 36px; background: none; }
input[type=range]::-moz-range-track { height: 36px; background: none; }
input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 16px; height: 26px; margin-top: 5px; border-radius: 5px; background: #fff; border: 2px solid #0a0f1a; box-shadow: 0 0 0 1px #fff; }
input[type=range]::-moz-range-thumb { width: 14px; height: 24px; border-radius: 5px; background: #fff; border: 2px solid #0a0f1a; }
input[type=range]:focus-visible { outline: 2px solid #9cc4ff; outline-offset: 0; border-radius: 6px; }
.flat { position: absolute; inset: 0; width: 100%; height: 100%; background: #17334d; }
.flat .land { fill: #55705a; stroke: #8fa891; stroke-width: 1px; }
.flat path { vector-effect: non-scaling-stroke; }
.flat .way { fill: none; stroke-width: 2px; stroke-dasharray: 3 5; opacity: .75; }
.flat .way.flown { stroke-width: 3px; stroke-dasharray: none; opacity: 1; }
.flat .ship { stroke: #ffc46b; }
.flat .booster { stroke: #7fd0ff; }
@container (max-width: 560px) {
  .read { left: 10px; top: 8px; font-size: 12px; gap: 0 10px; }
  .read .clock { font-size: 22px; margin-bottom: 3px; }
  .how { right: 10px; top: 8px; }
  .how .why { display: none; }
  .said { font-size: 12px; }
  .ticks span { display: none; }
}
@container (max-height: 340px) { .how .why { display: none; } }
@media (forced-colors: active) { .line b, .ticks i { forced-color-adjust: none; } }
`;
