// Ellipses on a 240 by 72 tile, from the flat underside to the sunlit tops.
export const PUFFS = [
  [120, 52, 118, 19], [55, 42, 46, 22], [91, 36, 38, 28],
  [130, 31, 43, 30], [168, 40, 36, 23], [197, 48, 36, 16],
] as const;

const layers = [
  [0.21, 600, 1], [0.78, 650, 0.81], [0.48, 785, 0.68],
  [0.87, 1040, 1], [0.31, 1320, 0.9], [0.65, 1710, 0.75], [0.16, 1990, 1],
] as const;

export function cloudPlaces(width: number, sky: number, perMetre: number) {
  if (sky <= 0) return [];
  const top = sky / perMetre;
  const distant = top < 600;
  const span = Math.min(width * 0.36, sky * 0.64, 280) * (distant ? 0.57 : 1);
  return layers.slice(0, distant ? 3 : layers.length).flatMap(([x, metres, size], i) => {
    if (!distant && metres > top) return [];
    const y = distant ? sky * [0.22, 0.34, 0.12][i] : sky - metres * perMetre;
    return [{ x: width * x, y, width: span * size, distant }];
  });
}

export const CLOUD_CSS = `
g[data-clouds] { opacity: var(--uchusen-cloud-opacity, .32); }
@keyframes uchusen-drift { to { transform: translateX(5%); } }
@media (prefers-reduced-motion: no-preference) {
  g[data-clouds] { animation: uchusen-drift 26s ease-in-out infinite alternate; }
}
`;

export function cloudSvg(width: number, sky: number, unit: number) {
  const puffs = PUFFS.map(([cx, cy, rx, ry]) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`).join("");
  const shapes = cloudPlaces(width, sky, unit).map((place) => {
    const scale = place.width / 240;
    return `<g transform="translate(${place.x - 120 * scale} ${place.y - 36 * scale}) scale(${scale})">${puffs}</g>`;
  });
  return `<style>${CLOUD_CSS}</style><defs><radialGradient id="uchusen-mist"><stop stop-color="white"/><stop offset=".55" stop-color="#e8eef7" stop-opacity=".8"/><stop offset="1" stop-color="#9eb3cc" stop-opacity="0"/></radialGradient></defs><g data-clouds="" aria-hidden="true" pointer-events="none" fill="url(#uchusen-mist)" opacity=".32">${shapes.join("")}</g>`;
}
