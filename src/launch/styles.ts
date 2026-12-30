// The look of launching by hand: the hand landing's stage, numbers, lever and score, with a dial for the nose, a button for the stage and the small picture of the orbit.
import { CSS as SHARED } from "../land/styles.ts";

export const CSS = `${SHARED}
.view { position: absolute; inset: 0; touch-action: none; cursor: grab; }
.ended .view { touch-action: pan-y; }
.view > canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.read .bar { display: block; height: 4px; margin-top: 1px; border-radius: 2px; background: rgb(255 255 255 / .25); overflow: hidden; }
.read .bar i { display: block; height: 100%; width: 100%; transform-origin: left; background: #6fd08c; }
.read .bar i.warn { background: #ffd166; }
.read .bar i.bad { background: #ff7a5c; }
.dial { left: 14px; width: 164px; height: 96px; }
.dial .face { position: absolute; inset: 0; border-radius: 96px 96px 14px 14px; background: rgb(8 13 24 / .6); border: 2px solid rgb(255 255 255 / .75); box-sizing: border-box; overflow: hidden; }
.dial .needle, .dial .mark-to { position: absolute; left: 50%; bottom: 12px; width: 6px; height: 68px; margin-left: -3px; transform-origin: 50% 100%; }
.dial .needle { background: #f2f5fa; border-radius: 3px 3px 0 0; clip-path: polygon(50% 0, 100% 24%, 100% 100%, 0 100%, 0 24%); }
.dial .mark-to::before { content: ""; position: absolute; left: 50%; top: -6px; margin-left: -7px; border: 7px solid transparent; border-bottom: 0; border-top: 11px solid #ffd166; }
.dial .way { position: absolute; bottom: 6px; font-size: 20px; line-height: 24px; opacity: .85; }
.dial .way.back { left: 12px; }
.dial .way.over-to { right: 12px; }
.dial.back .way.back, .dial.over-to .way.over-to { color: #ffd166; opacity: 1; }
/* clear of the handle at the top of the lever */
.lever p { padding-bottom: 11px; }
.drop { right: 14px; bottom: 222px; width: auto; min-width: 56px; height: 48px; padding: 0 12px; border-radius: 12px; background: rgb(8 13 24 / .6); border: 2px solid rgb(255 255 255 / .75); box-sizing: border-box; display: grid; place-items: center; }
.drop p { position: static; padding: 0; }
.drop.now { background: #7a1f14; border-color: #fff; }
.centre { position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); min-height: 44px; padding: 0 16px; border-radius: 12px; border: 2px solid rgb(255 255 255 / .75); background: rgb(8 13 24 / .75); color: inherit; font: inherit; font-weight: 650; cursor: pointer; }
.centre:focus-visible { outline: 3px solid #9cc4ff; outline-offset: 2px; }
.fuel { right: 100px; width: 26px; height: 176px; cursor: default; pointer-events: none; }
.fuel p { left: -20px; right: -20px; line-height: 1.15; white-space: pre-line; }
/* between the numbers and the small picture */
.advice { left: calc(50% + 52px); max-width: calc(100% - 420px); box-sizing: border-box; width: max-content; white-space: normal; text-align: center; text-wrap: balance; border-radius: 20px; }
.fuel .tank { position: absolute; inset: 0; border-radius: 9px; background: rgb(8 13 24 / .6); border: 2px solid rgb(255 255 255 / .75); overflow: hidden; }
.fuel i { display: block; height: 100%; background: #6fd08c; transform-origin: bottom; }
.fuel i.warn { background: #ffd166; }
.fuel i.bad { background: #ff7a5c; }
.times { position: absolute; left: 194px; right: 142px; bottom: 14px; display: flex; gap: 6px; align-items: center; }
.times button { flex: none; min-width: 44px; height: 44px; padding: 0 10px; border-radius: 10px; border: 2px solid rgb(255 255 255 / .75); background: rgb(8 13 24 / .75); color: inherit; font: inherit; font-weight: 650; white-space: nowrap; cursor: pointer; }
.times input { flex: 1 1 0; min-width: 0; height: 44px; margin: 0; accent-color: #ffd166; cursor: pointer; }
.times :focus-visible { outline: 3px solid #9cc4ff; outline-offset: 2px; }
.timed .centre { bottom: 68px; }
.stage > canvas.round { inset: 10px 10px auto auto; width: 132px; height: 132px; border-radius: 12px; background: rgb(6 10 18 / .5); }
.score h2 + .total { margin-top: 2px; }
.score .why { margin: 6px 0 8px; }
/* a rocket that cannot be flown leaves only the reason */
.stage.refused > :not(.said) { display: none; }
.stage.refused > .said { max-width: 80%; white-space: normal; text-align: center; }
/* without WebGL the way round the Earth is the picture */
.stage.flat { background: #0b1626; }
.stage.flat > canvas.round { inset: 62px auto auto 50%; width: min(100cqw - 380px, 100cqh - 76px); height: auto; aspect-ratio: 1; transform: translateX(-50%); background: none; }
.stage.flat:has(.score:not([hidden])) > canvas.round { left: 14px; transform: none; top: auto; bottom: 14px; width: min(100cqw - 460px, 100cqh - 200px); }
@container (max-width: 640px) or (max-height: 400px) {
  .read { grid-template: auto auto auto auto / none; }
  .dial { left: 10px; bottom: 10px; width: 150px; height: 92px; }
  .drop { left: 170px; right: 84px; bottom: 10px; width: auto; max-width: 110px; min-width: 0; height: 52px; padding: 0 4px; margin: 0 auto; }
  .stage > canvas.round { inset: 84px 6px auto auto; width: 82px; height: 82px; }
  .stage.flat > canvas.round { inset: 146px auto auto 50%; width: min(100cqw - 180px, 100cqh - 268px); }
  .stage:has(.score:not([hidden])) > canvas.round { inset: 10px auto auto 10px; }
  .stage:has(.score:not([hidden])) .read { display: none; }
  .advice { top: 88px; left: 8px; transform: none; max-width: calc(100% - 116px); box-sizing: border-box; white-space: normal; border-radius: 14px; }
  .centre { bottom: 132px; left: 10px; transform: none; }
  .fuel { right: 86px; bottom: 74px; width: 18px; height: 104px; }
  /* only in a pause, and lower down once the dial is gone */
  .stage:not(.rests) .times { display: none; }
  .times { left: 10px; right: 122px; bottom: 126px; gap: 4px; }
  .stage:has(.dial[hidden]) .times { right: 10px; bottom: 10px; }
  .stage:has(.score:not([hidden])) .times { right: calc(min(340px, 58%) + 18px); }
  .times button { padding: 0 6px; font-size: 12px; }
  .timed.rests:has(.dial:not([hidden])) .said { top: 37%; }
  .timed.rests .centre { bottom: 178px; }
  .timed.rests:has(.dial[hidden]) .centre { bottom: 62px; }
}
@container (max-width: 480px) {
  .stage:has(.score:not([hidden])) > canvas.round, .stage.flat:has(.score:not([hidden])) > canvas.round { inset: 6px 10px auto auto; width: 66px; height: 66px; transform: none; }
  .score { max-height: calc(100% - 88px); padding: 8px 12px; }
  .score .total { font-size: 22px; }
  .score .note { margin-top: 5px; }
  .score th, .score td { padding-block: 3px; }
}
@container (max-height: 340px) {
  .stage > canvas.round { width: 46px; height: 46px; }
}
/* too low for a picture over the score: the score has it all */
@container (max-width: 480px) and (max-height: 340px) {
  .stage:has(.score:not([hidden])) > canvas.round, .stage.flat:has(.score:not([hidden])) > canvas.round { display: none; }
  .score { left: 6px; right: 6px; bottom: 6px; max-height: calc(100% - 12px); padding: 6px 10px; font-size: 12px; }
  .score th, .score td { padding-block: 2px; padding-left: 6px; }
  .score .note { margin-top: 3px; }
}
@container (max-width: 340px) {
  .dial { width: 116px; }
  .drop { left: 130px; right: 78px; }
}
`;
