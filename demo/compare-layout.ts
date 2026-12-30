export interface Footprint {
  width: number;
  depth: number;
  height: number;
  back: boolean;
}

/** The circle swept out by each footprint stays clear of its neighbours at any turn. */
export function layout(items: readonly Footprint[]) {
  const height = Math.max(1, ...items.map((item) => item.height));
  const cells = items.map((item) => Math.hypot(item.width, item.depth));
  const gap = Math.max(height * 0.15, Math.max(0, ...cells) * 0.04);
  const spots = items.map(() => ({ x: 0, z: 0 }));
  const radii = [0, 1].map((row) => Math.max(0, ...cells.filter((_, i) => Number(items[i].back) === row)) / 2);
  const apart = radii[0] && radii[1] ? radii[0] + radii[1] + gap : 0;
  let radius = 0;
  for (const back of [false, true]) {
    const row = cells.filter((_, i) => items[i].back === back);
    let edge = -(row.reduce((sum, width) => sum + width, 0) + (row.length - 1) * gap) / 2;
    items.forEach((item, i) => {
      if (item.back !== back) return;
      const x = edge + cells[i] / 2;
      const z = apart && back ? -apart / 2 : apart / 2;
      spots[i] = { x, z };
      radius = Math.max(radius, Math.hypot(x, z) + cells[i] / 2);
      edge += cells[i] + gap;
    });
  }
  return { spots, height, radius };
}

export function fitScale(width: number, height: number, radius: number, tall: number, elevation: number) {
  const vertical = tall * Math.cos(elevation) + 2 * radius * Math.abs(Math.sin(elevation));
  return Math.min(width / Math.max(0.01, 2 * radius), height / Math.max(0.01, vertical));
}

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function placeLabel(used: Rect[], width: number, height: number, x: number, base: number, top: number, w: number, h: number) {
  if (x < 0 || x > width || top > height || base < 0 || w > width) return;
  const left = Math.max(0, Math.min(width - w, x - w / 2));
  for (const y of [base + 4, top - h - 4, base + h + 9, Math.min(height - h, base - h)]) {
    if (y < 0 || y + h > height) continue;
    if (used.some((box) => left < box.x + box.width + 4 && left + w + 4 > box.x && y < box.y + box.height + 4 && y + h + 4 > box.y)) continue;
    const rect = { x: left, y, width: w, height: h };
    used.push(rect);
    return rect;
  }
}
