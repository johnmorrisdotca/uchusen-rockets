// Makes a shipped drawing smaller without moving a mark: the gradients and patterns it does not use are left out, paint shared by paths in a row is said once, and each path is written with relative commands,
// without a point written twice. The sums are done in whole tenths, the precision the drawing is made in, so every point lands exactly where it was.

type Point = [number, number];

/** One number, in tenths, at its shortest: -0.5 is "-.5". */
const num = (tenths: number): string => String(tenths / 10).replace(/^(-?)0\./, "$1.");

/** Numbers after a command, with a space only where the next one does not already say it starts. */
const join = (values: number[]): string =>
  values.reduce((text, value, i) => {
    const next = num(value);
    return i === 0 || next.startsWith("-") ? text + next : `${text} ${next}`;
  }, "");

/** Without a point written twice. A point in the middle of a straight run stays: without it, a few pixels along the line are smoothed another way. */
const thin = (points: Point[]): Point[] => points.filter(([x, y], i) => i === 0 || x !== points[i - 1][0] || y !== points[i - 1][1]);

/** The same outline, written shorter. A path with anything but M, L and Z is left as it is. */
export function slimPath(d: string): string {
  if (!/^(?:M-?[\d.]+ -?[\d.]+(?:L-?[\d.]+ -?[\d.]+)*Z?)+$/.test(d)) return d;
  let text = "";
  // where the pen is, in tenths
  let pen: Point = [0, 0];
  for (const [, run, close] of d.matchAll(/M([^MZ]+)(Z?)/g)) {
    const points = thin(run.split("L").map((pair) => pair.split(" ").map((v) => Math.round(Number(v) * 10)) as Point));
    const [first, ...rest] = points;
    text += `${text ? "m" : "M"}${join([first[0] - pen[0], first[1] - pen[1]])}`;
    let at = first;
    let command = "";
    for (const [x, y] of rest) {
      const [dx, dy] = [x - at[0], y - at[1]];
      const next = dy === 0 ? "h" : dx === 0 ? "v" : "l";
      const values = next === "h" ? [dx] : next === "v" ? [dy] : [dx, dy];
      const written = join(values);
      text += next === command ? `${written.startsWith("-") ? "" : " "}${written}` : `${next}${written}`;
      command = next;
      at = [x, y];
    }
    text += close;
    pen = close ? first : at;
  }
  return text;
}

/** Paths in a row with the same paint, under one group that says it once. Never for `opacity`, which a group would apply to them as one picture. */
const grouped = (svg: string): string => svg.replace(/(?:<path d="[^"]*"( fill="(?:(?!opacity=)[^>])*)\/>)(?:<path d="[^"]*"\1\/>)+/g, (run, paint: string) => `<g${paint}>${run.split(paint).join("")}</g>`);

/** A drawing with only the definitions it uses, and its paths written shorter. */
export function slimSvg(svg: string): string {
  const body = svg.replace(/<defs>.*?<\/defs>/s, "");
  const used = (id: string) => body.includes(`url(#${id})`);
  return grouped(svg)
    .replace(/<defs>(.*?)<\/defs>/s, (_, inside: string) => {
      const kept = [...inside.matchAll(/<(linearGradient|radialGradient|pattern) id="([^"]+)".*?<\/\1>/gs)].filter(([, , id]) => used(id)).map(([all]) => all);
      return kept.length ? `<defs>${kept.join("")}</defs>` : "";
    })
    .replace(/ d="([^"]*)"/g, (_, d: string) => ` d="${slimPath(d)}"`);
}
