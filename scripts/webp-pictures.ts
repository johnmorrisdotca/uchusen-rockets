// Writes the pictures inside a painted model as WebP (EXT_texture_webp): only the pictures and the lines of the file that name them change. Colour and metal-and-roughness pictures that were JPEG, and colour
// pictures that were PNG, are written at a quality the eye does not tell apart; normal, glow and PNG metal-and-roughness pictures lose nothing. Needs cwebp (libwebp: `brew install webp`).
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const WEBP = "EXT_texture_webp";

interface View {
  buffer: number;
  byteOffset?: number;
  byteLength: number;
  extensions?: { EXT_meshopt_compression?: { buffer: number; byteOffset?: number; byteLength: number } };
}

interface Json {
  images?: { mimeType?: string; bufferView: number }[];
  textures?: { source?: number; extensions?: Record<string, { source: number }> }[];
  materials?: { pbrMetallicRoughness?: { baseColorTexture?: { index: number } }; normalTexture?: { index: number } }[];
  bufferViews: View[];
  buffers: { byteLength: number }[];
  extensionsUsed?: string[];
  extensionsRequired?: string[];
}

const parse = (bytes: Uint8Array) => {
  const length = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(12, true);
  return { json: JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + length))) as Json, bin: bytes.subarray(28 + length) };
};

/** True when a model still holds a JPEG or PNG picture. */
export function hasLoosePictures(bytes: Uint8Array): boolean {
  return Boolean(parse(bytes).json.images?.some((image) => image.mimeType !== "image/webp"));
}

function encode(picture: Uint8Array, args: string[], folder: string): Uint8Array {
  const from = join(folder, "from");
  const to = join(folder, "to.webp");
  writeFileSync(from, picture);
  const ran = spawnSync("cwebp", ["-quiet", "-metadata", "none", "-m", "6", ...args, from, "-o", to]);
  if (ran.error || ran.status !== 0) throw new Error(`cwebp did not run (brew install webp): ${ran.error?.message ?? ran.stderr}`);
  return new Uint8Array(readFileSync(to));
}

function write(json: Json, bin: Uint8Array): Uint8Array {
  const text = new TextEncoder().encode(JSON.stringify(json));
  const jsonPad = (4 - (text.length % 4)) % 4;
  const total = 28 + text.length + jsonPad + bin.length;
  const out = new Uint8Array(total);
  const view = new DataView(out.buffer);
  for (const [i, v] of [0x46546c67, 2, total, text.length + jsonPad, 0x4e4f534a].entries()) view.setUint32(i * 4, v, true);
  out.set(text, 20);
  out.fill(0x20, 20 + text.length, 20 + text.length + jsonPad);
  view.setUint32(20 + text.length + jsonPad, bin.length, true);
  view.setUint32(24 + text.length + jsonPad, 0x004e4942, true);
  out.set(bin, 28 + text.length + jsonPad);
  return out;
}

/** The same model with its pictures as WebP. A model with no JPEG or PNG picture is handed back as it is. */
export function webpPictures(bytes: Uint8Array): Uint8Array {
  if (!hasLoosePictures(bytes)) return bytes;
  const { json, bin } = parse(bytes);
  const replaced = new Map<number, Uint8Array>();
  const folder = mkdtempSync(join(tmpdir(), "uchusen-webp-"));
  try {
    for (const [at, image] of (json.images ?? []).entries()) {
      if (image.mimeType === "image/webp") continue;
      const view = json.bufferViews[image.bufferView];
      const start = view.byteOffset ?? 0;
      const picture = bin.subarray(start, start + view.byteLength);
      const holds = (index: number | undefined) => index !== undefined && json.textures?.[index]?.source === at;
      const colour = json.materials?.some((material) => holds(material.pbrMetallicRoughness?.baseColorTexture?.index));
      const normal = json.materials?.some((material) => holds(material.normalTexture?.index));
      const args = image.mimeType === "image/jpeg" && !normal ? ["-q", "90", "-sharp_yuv"] : colour && !normal ? ["-q", "93", "-sharp_yuv", "-exact"] : ["-lossless", "-exact"];
      replaced.set(image.bufferView, encode(picture, args, folder));
      image.mimeType = "image/webp";
    }
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
  for (const texture of json.textures ?? []) {
    if (texture.source === undefined || json.images?.[texture.source]?.mimeType !== "image/webp") continue;
    texture.extensions = { ...texture.extensions, [WEBP]: { source: texture.source } };
    delete texture.source;
  }
  json.extensionsUsed = [...new Set([...(json.extensionsUsed ?? []), WEBP])];
  json.extensionsRequired = [...new Set([...(json.extensionsRequired ?? []), WEBP])];
  // every stretch of the one binary chunk, moved up to close the room the pictures gave back
  const stretches = json.bufferViews.flatMap((view, i) => {
    const packed = view.extensions?.EXT_meshopt_compression;
    return [...(view.buffer === 0 ? [{ holder: view, data: replaced.get(i) }] : []), ...(packed?.buffer === 0 ? [{ holder: packed, data: undefined }] : [])];
  });
  stretches.sort((a, b) => (a.holder.byteOffset ?? 0) - (b.holder.byteOffset ?? 0));
  const chunks: { at: number; data: Uint8Array }[] = [];
  let offset = 0;
  for (const { holder, data } of stretches) {
    const start = holder.byteOffset ?? 0;
    const kept = data ?? bin.subarray(start, start + holder.byteLength);
    offset += (4 - (offset % 4)) % 4;
    chunks.push({ at: offset, data: kept });
    holder.byteOffset = offset;
    holder.byteLength = kept.length;
    offset += kept.length;
  }
  const out = new Uint8Array(offset + ((4 - (offset % 4)) % 4));
  for (const chunk of chunks) out.set(chunk.data, chunk.at);
  json.buffers[0].byteLength = offset;
  return write(json, out);
}
