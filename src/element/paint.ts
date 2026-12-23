// Pictures painted on canvases at run time for the painted look. Canvases only, so a page's content security policy needs nothing for them, and made from a seed, so they are the same every time.

export function canvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A soft round glow: the pool of light under a rocket. */
export function paintGlow(inner: string, outer: string): HTMLCanvasElement {
  const n = 128;
  const c = canvas(n, n);
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  const g = ctx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, n, n);
  return c;
}

/** A day's sky for reflections, wrapped round a sphere: bright to the horizon, a pale ground, and tall dark and bright streaks, which is what gives a steel hull its long vertical sheen. */
export function paintSky(): HTMLCanvasElement {
  const w = 1024;
  const h = 512;
  const c = canvas(w, h);
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#7fa6d6");
  g.addColorStop(0.42, "#dfe9f2");
  g.addColorStop(0.5, "#fbfbf8");
  g.addColorStop(0.53, "#b9b3a6");
  g.addColorStop(1, "#6d6a63");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const streaks: [number, number, string][] = [
    [0.04, 0.05, "rgba(40,48,60,0.62)"],
    [0.22, 0.03, "rgba(255,255,255,0.95)"],
    [0.36, 0.09, "rgba(38,46,58,0.5)"],
    [0.55, 0.04, "rgba(255,255,255,0.8)"],
    [0.7, 0.07, "rgba(40,48,60,0.58)"],
    [0.86, 0.03, "rgba(255,255,255,0.9)"],
  ];
  for (const [at, width, colour] of streaks) {
    const x = at * w;
    const half = (width * w) / 2;
    const s = ctx.createLinearGradient(x - half, 0, x + half, 0);
    s.addColorStop(0, colour.replace(/[\d.]+\)$/, "0)"));
    s.addColorStop(0.5, colour);
    s.addColorStop(1, colour.replace(/[\d.]+\)$/, "0)"));
    ctx.fillStyle = s;
    ctx.fillRect(x - half, h * 0.12, half * 2, h * 0.68);
  }
  return c;
}
