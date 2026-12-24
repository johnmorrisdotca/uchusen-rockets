// The ground for the sky's shader: photographs of the coast from the air (public domain, made by scripts/make-ground.ts), and over them a map of the pad itself. Places at Starbase are OpenStreetMap's (ODbL 1.0, see NOTICE.md).
import { CanvasTexture, ClampToEdgeWrapping, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace, type Texture } from "three";
import { RAD } from "./place.ts";

/** The pad, metres from tower 1 (x east, z south): where the map has the second tower. */
export const FROM_TOWER_1 = [-333, -101] as const;
const COAST_X = 430;
const HIGHWAY = [[-3799, 1822], [-3008, 1030], [-2855, 826], [-2546, 516], [-1863, 351], [-1233, 124], [-640, -104], [-333, -236], [-70, -186], [182, -127]] as const;

/** How far the map of the pad reaches, metres each way. */
export const NEAR_REACH = 1_500;
/** How far the closest photograph does. */
export const SITE_REACH = 8_500;
/** The middles of the photographs, as scripts/make-ground.ts has them. */
const SITES = { starbase: [25.9961, -97.1544], cape: [28.547, -80.5772] } as const;

const SHALLOW = "#4a7480";
const SAND = "#c6b78f";

type Line = readonly (readonly [number, number])[];

function sheet(size: number, reach: number, paint: (context: CanvasRenderingContext2D, scale: number) => void): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d");
  if (context) {
    const scale = size / 2 / reach;
    context.setTransform(scale, 0, 0, scale, size / 2, size / 2);
    context.lineJoin = context.lineCap = "round";
    paint(context, scale);
  }
  return wrapGround(new CanvasTexture(canvas));
}

const trace = (context: CanvasRenderingContext2D, points: Line, close = false): void => {
  context.beginPath();
  for (const [i, [x, z]] of points.entries()) {
    if (i) context.lineTo(x, z);
    else context.moveTo(x, z);
  }
  if (close) context.closePath();
};

/** The land and the shore, for as long as the photograph has not come. In metres from tower 1. */
function paintFlats(c: CanvasRenderingContext2D): void {
  c.fillStyle = "#948c69";
  c.fillRect(-4_000, -4_000, 8_000, 8_000);
  // flats that the tide wets, paler and barer: the same every time
  const part = (i: number, k: number) => Math.abs((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1);
  c.globalAlpha = 0.22;
  for (let i = 1; i < 90; i++) {
    c.fillStyle = i % 3 ? "#a59b7b" : "#7c7c58";
    c.beginPath();
    c.ellipse(-2_200 + 2_500 * part(i, 1), -1_800 + 3_600 * part(i, 2), 60 + 260 * part(i, 3), 40 + 120 * part(i, 4), part(i, 5) * 3, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  const strip = (from: number, to: number, colour: string, alpha = 1) => {
    c.globalAlpha = alpha;
    c.fillStyle = colour;
    c.fillRect(COAST_X + from, -4_000, to - from, 8_000);
    c.globalAlpha = 1;
  };
  strip(-150, -60, "#a79b72");
  strip(-62, 0, SAND);
  strip(-14, 0, "#a89a78");
  strip(0, 4_000, SHALLOW);
  // lines of surf
  for (const [off, width, alpha] of [[4, 7, 0.75], [38, 5, 0.4], [80, 4, 0.25]] as const) strip(off, off + width, "#dfe8ea", alpha);
}

/** Starbase's hard ground and roads, in metres from tower 1. */
function paintSite(c: CanvasRenderingContext2D): void {
  c.strokeStyle = "#6d6a64";
  c.lineWidth = 11;
  trace(c, HIGHWAY);
  c.stroke();
  // the hard ground of the site, round both towers and the tanks
  c.fillStyle = "#8f8c84";
  trace(c, [[-460, -215], [-250, -225], [60, -170], [200, -95], [170, 95], [40, 130], [-120, 90], [-250, 40], [-470, 30]], true);
  c.fill();
  c.strokeStyle = "#7f7c74";
  c.lineWidth = 9;
  trace(c, [[-333, -230], [-333, -101], [-180, -60], [0, 0], [60, -120], [70, -160]]);
  c.stroke();
  for (const [x, z] of [[0, 0], FROM_TOWER_1] as const) {
    c.fillStyle = "#77746e";
    c.beginPath();
    c.arc(x, z, 62, 0, 7);
    c.fill();
  }
}

/** Which photographs show the ground round a pad, and where in them the pad is: metres east and south of their middle. */
export function siteOf(latitude: number, longitude: number): { name: keyof typeof SITES; at: [number, number] } {
  const name = longitude < -90 ? "starbase" : "cape";
  const [north, east] = SITES[name];
  return { name, at: [(longitude - east) * 111_320 * Math.cos(north * RAD), (north - latitude) * 110_800] };
}

/** The map of the pad, over the photograph once it has come. Water is told from land by its colour: only water is bluer than it is red. */
export function padMap({ name, at }: ReturnType<typeof siteOf>, size: number, photograph?: CanvasImageSource): Texture {
  return sheet(size, NEAR_REACH, (c) => {
    if (photograph) {
      c.imageSmoothingQuality = "high";
      c.drawImage(photograph, -SITE_REACH - at[0], -SITE_REACH - at[1], 2 * SITE_REACH, 2 * SITE_REACH);
    }
    if (name === "starbase") {
      // the towers' own map has the second pad here
      const [x, z] = at[0] < -150 ? FROM_TOWER_1 : [0, 0];
      c.translate(-x, -z);
      if (!photograph) paintFlats(c);
      paintSite(c);
    } else {
      if (!photograph) {
        c.fillStyle = "#6f7350";
        c.fillRect(-4_000, -4_000, 8_000, 8_000);
      }
      c.fillStyle = "#8f8c84";
      c.beginPath();
      c.arc(0, 0, 58, 0, 7);
      c.fill();
    }
  });
}

/** Sets a photograph of the ground up for the shader. */
export function wrapGround(texture: Texture): Texture {
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = ClampToEdgeWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 8;
  // the shader counts down the sheet as it counts south
  texture.flipY = false;
  texture.needsUpdate = true;
  return texture;
}
