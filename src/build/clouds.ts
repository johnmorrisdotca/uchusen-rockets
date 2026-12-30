type Puff = [x: number, y: number, rx: number, ry: number, shade: number];

export const CLOUD_LIGHT = [
  ["#ffffff", "#f8fbff", "#c3d1e3"],
  ["#f7faff", "#dce6f2", "#a5b7ce"],
  ["#d9e5f4", "#b0c3dc", "#879fbf"],
] as const;

function bank(seed: number, crowns: number[][]): Puff[] {
  const puffs: Puff[] = [[117, 70, 107, 18, 2], [150, 67, 80, 15, 1]];
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 32; i++) {
    const x = 16 + Math.round(next() * 208);
    const y = 64 + Math.round(next() * 17);
    puffs.push([x, y, 4 + Math.round(next() * 12), 2 + Math.round(next() * 5), y > 71 ? 2 : 1]);
  }
  for (const [x, y, r] of crowns) {
    puffs.push([x, y, r + 5, r, 0]);
    for (let i = 0; i < 10; i++) {
      const angle = (i + next()) * 0.2 * Math.PI;
      const size = Math.round(r * (0.17 + next() * 0.38));
      const cx = x + Math.round((r + 3 - size / 2) * Math.cos(angle));
      const cy = y + Math.round((r - size / 2) * Math.sin(angle));
      puffs.push([cx, cy, size + 2, size, cy < y ? 0 : cy < 63 ? 1 : 2]);
    }
  }
  return puffs;
}

// Tiles are 240 by 96, with the chart altitude at their centre.
export const PUFFS = [
  bank(11, [[38, 63, 12], [67, 54, 21], [102, 41, 30], [136, 54, 20], [165, 51, 22], [198, 63, 13]]),
  bank(23, [[34, 64, 10], [63, 58, 15], [96, 57, 18], [138, 44, 29], [174, 39, 30], [203, 60, 16]]),
  bank(37, [[46, 58, 15], [79, 50, 23], [105, 56, 16], [142, 62, 12], [169, 55, 18], [198, 58, 16]]),
];

const layers = [
  [0.25, 600, 1, true], [0.77, 650, 0.8, false], [0.49, 785, 0.64, false],
  [0.85, 1040, 0.92, false], [0.32, 1320, 0.76, false], [0.62, 1710, 1, true], [0.16, 1990, 0.6, false],
] as const;

export function cloudPlaces(width: number, sky: number, perMetre: number, towerX: number | null = width * 0.25) {
  if (sky <= 0) return [];
  const top = sky / perMetre;
  const distant = top < 600;
  const span = Math.min(width * 0.36, sky * 0.64, 280) * (distant ? 0.57 : 1);
  return layers.slice(0, distant ? 3 : layers.length).flatMap(([x, metres, size, near], i) => {
    if (!distant && metres > top) return [];
    const y = distant ? sky * [0.22, 0.34, 0.12][i] : sky - metres * perMetre;
    const front = near && !distant && towerX !== null;
    const centre = front && i === 0 ? towerX - span * 0.06 : width * x;
    return [{ x: centre, y, width: span * size, distant, front, shape: i % PUFFS.length, strength: front ? 0.48 : distant ? 0.7 : 1 }];
  });
}

export const CLOUD_CSS = `
:is(g, svg)[data-clouds] { opacity: var(--uchusen-cloud-opacity, .32); }
@keyframes uchusen-drift { to { transform: translateX(5%); } }
@media (prefers-reduced-motion: no-preference) {
  :is(g, svg)[data-clouds] { animation: uchusen-drift 26s ease-in-out infinite alternate; }
}
`;

// One cloud is a sheet of light (white above, blue-grey underneath) seen through many soft rounds, so that no round shows its own rim.
const gradients = `<linearGradient id="uchusen-lit" gradientUnits="userSpaceOnUse" x1="0" y1="18" x2="0" y2="88"><stop stop-color="#ffffff"/><stop offset=".5" stop-color="#f4f8fd"/><stop offset=".76" stop-color="#cddaec"/><stop offset="1" stop-color="#93a9ca"/></linearGradient><radialGradient id="uchusen-soft"><stop stop-color="#fff"/><stop offset=".5" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><radialGradient id="uchusen-glow"><stop stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`;

const tiles = PUFFS.map((puffs, i) => {
  const soft = puffs.map(([cx, cy, rx, ry]) => `<ellipse cx="${cx}" cy="${cy}" rx="${Math.round(rx * 1.2)}" ry="${Math.round(ry * 1.2)}"/>`).join("");
  const crowns = puffs.filter(([, , rx, , shade]) => !shade && rx > 9).map(([cx, cy, rx, ry]) => `<ellipse cx="${cx - Math.round(rx * 0.15)}" cy="${cy - Math.round(ry * 0.3)}" rx="${Math.round(rx * 0.7)}" ry="${Math.round(ry * 0.6)}" fill="url(#uchusen-glow)"/>`).join("");
  return `<mask id="uchusen-shape${i}" maskUnits="userSpaceOnUse" x="0" y="0" width="240" height="96"><g fill="url(#uchusen-soft)">${soft}</g></mask><g id="uchusen-bank${i}"><rect width="240" height="96" fill="url(#uchusen-lit)" mask="url(#uchusen-shape${i})"/>${crowns}</g>`;
});

export function cloudSvg(width: number, sky: number, unit: number, towerX?: number | null, clip?: { left: number; right: number }) {
  const places = cloudPlaces(width, sky, unit, towerX);
  const shapes = places.filter((place) => place.front === !!clip).map((place) => {
    const scale = place.width / 240;
    // a cloud in front stays whole: clear of the ruler rather than cut off at it
    const x = clip ? Math.max(place.x, clip.left + place.width / 2) : place.x;
    return `<use href="#uchusen-bank${place.shape}" opacity="${place.strength}" transform="translate(${x - 120 * scale} ${place.y - 48 * scale}) scale(${scale})"/>`;
  }).join("");
  const attrs = 'aria-hidden="true" pointer-events="none" opacity=".32"';
  if (clip) return shapes ? `<svg data-clouds="front" ${attrs} x="${clip.left}" width="${clip.right - clip.left}" height="${sky}" overflow="hidden"><g transform="translate(${-clip.left} 0)">${shapes}</g></svg>` : "";
  const defs = tiles.slice(0, places.length).join("");
  return `<style>${CLOUD_CSS}</style><defs>${gradients}${defs}</defs><g data-clouds="back" ${attrs}>${shapes}</g>`;
}
