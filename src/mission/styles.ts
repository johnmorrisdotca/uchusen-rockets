// The look of a mission: the launch's stage, numbers and lever, the landing's stick with a mark for where the stage comes down, and the small picture of the other craft.
import { CSS as SHARED } from "../launch/styles.ts";

export const CSS = `${SHARED}
.flip { width: 104px; bottom: 226px; }
.hint { top: calc(54% + 30px); padding: 4px 14px; border-radius: 999px; background: rgb(6 10 18 / .78); text-shadow: none; }
.stick .goal, .stick .mark-at { position: absolute; left: 50%; top: 50%; pointer-events: none; }
.stick .goal { width: 20px; height: 20px; margin: -10px; box-sizing: border-box; border: 2px solid #fff; border-radius: 3px; }
.stick .mark-at { width: 14px; height: 14px; margin: -7px; border-radius: 50%; background: #ffd166; border: 2px solid #1a1300; box-sizing: border-box; z-index: 1; }
.stick .mark-at.good { background: #6fd08c; }
.stick .knob { opacity: .55; }
.stage > .other { inset: 10px 10px auto auto; width: 216px; height: 136px; box-sizing: border-box; border: 2px solid rgb(255 255 255 / .75); }
.other p { margin: 0; position: absolute; left: 6px; bottom: 3px; font-size: 12px; font-weight: 650; }
.other p { text-shadow: 0 1px 3px rgb(0 0 0 / .9); }
@container (max-width: 640px) or (max-height: 400px) {
  .flip { left: 152px; right: 84px; bottom: 10px; width: auto; max-width: 116px; height: 52px; margin: 0 auto; }
  .flip p { white-space: normal; line-height: 1.2; }
  .stage > .other { inset: 84px 6px auto auto; width: 96px; height: 82px; }
  .other p { left: 4px; bottom: 2px; font-size: 11px; }
  .centre { bottom: 168px; }
}
/* the lever ends under the small picture */
@container (max-height: 400px) {
  .lever { height: 148px; }
}
@container (max-height: 340px) {
  .flip { left: 118px; }
  .lever { height: 116px; }
  .stage > .other { width: 84px; height: 54px; }
  .centre { bottom: 136px; }
}
`;
