// Port of plant/materials.ls: TreeGen maps.js. PolyWorld exports each
// generated swatch as a PNG. PolyPlant keeps the raw RGBA bytes instead,
// {size, albedo, normal, orm}, with source row zero first: it is v = 0,
// the bottom of the displayed image. The viewer uploads them as
// DataTextures. Shader-graph swatches are not part of this port.
import * as grid from './surface_grid.js';
import { raise, error } from '../lambda/core.js';

// Without a shader graph a stage uses the recipe's own resolution.
export function size(p, stage) {
  if (p.shader != null) raise(error('Plant shader graphs are not supported in PolyPlant'));
  return stage === 'bark' && p.barkResolution > 0 ? p.barkResolution : p.resolution;
}

export const clamp = (x) => Math.max(0.0, Math.min(1.0, x));
// Uint8ClampedArray breaks half-way ties to the even byte.
export function byte(x) {
  const a = Math.min(255.0, Math.max(0.0, x)), b = Math.floor(a);
  return a - b === 0.5 ? b + (b % 2) : a - b > 0.5 ? b + 1 : b;
}
// The bytes of n rows of 4n channels, row zero first.
export function image(rows, n, key) {
  const out = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) out.set(rows[y][key], y * n * 4);
  return out;
}
// The adjacent projected cards have a one-pixel gutter of zero height.
// Keep the atlas resolution for the derivative even after cropping.
export function normal(h, k, x, y, n, wrap, wood) {
  const l = x > 0 ? h[k - 1] : wrap ? h[k + n - 1] : 0.0;
  const r = x < n - 1 ? h[k + 1] : wrap ? h[k - n + 1] : 0.0;
  const b = y > 0 ? h[k - n] : wrap ? h[k + n * (n - 1)] : 0.0;
  const t = y < n - 1 ? h[k + n] : wrap ? h[k - n * (n - 1)] : 0.0;
  const strength = wood ? 0.008 : wrap ? 0.009 : 0.018;
  const dx = (l - r) * n * strength, dy = (b - t) * n * strength;
  const f = 127 / Math.sqrt(dx * dx + dy * dy + 1);
  return [byte(128 + dx * f), byte(128 + dy * f), byte(128 + f), 255];
}
// Pack the host after calculating normals. Resampling the height field
// first would change the wrapping and the derivatives along every row.
export function reserve(rows, n) {
  const used = Math.trunc((n * 7) / 8);
  const blank = { albedo: new Array(n * 4).fill(255), orm: Array.from({ length: n }, () => [255, 188, 0, 255]).flat() };
  return Array.from({ length: n }, (_, y) => {
    if (y >= used) return blank;
    const source = Math.trunc(Math.floor(((y + 0.5) * n) / used));
    return { ...rows[source], source };
  });
}
export function swatch(rows, n, wrap = false, wood = false, packed = null, shader = null) {
  if (shader != null) raise(error('Plant shader graphs are not supported in PolyPlant'));
  return plain(rows, n, wrap, wood, packed);
}
function plain(rows, n, wrap, wood, packed) {
  const h = rows.flatMap((row) => row.heights);
  const data = packed == null ? rows : packed;
  const bump = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    const source = packed == null ? y : data[y].source;
    for (let x = 0; x < n; x++)
      bump.set(source == null ? [128, 128, 255, 255] : normal(h, source * n + x, x, source, n, wrap, wood), 4 * (y * n + x));
  }
  return { size: n, albedo: image(data, n, 'albedo'), normal: bump, orm: image(data, n, 'orm') };
}
export function row(samples) {
  const heights = samples.map((q) => Math.fround(q.h));
  const albedo = [], orm = [];
  samples.forEach((q, i) => {
    albedo.push(byte(255 * q.r), byte(255 * q.g), byte(255 * q.b), q.cutout ? 0 : 255);
    orm.push(byte(255 * q.ao), byte(255 * q.rough), 0, byte(255 * (q.alpha != null ? q.alpha : heights[i])));
  });
  return { heights, albedo, orm };
}
// Wrapped materials use the same derivatives and channel rounding as the
// banded painters.
export function wrapped(rows, n, wood) {
  const heights = rows.flatMap((row) => row.heights);
  const maps = grid.relief_maps(n, heights, image(rows, n, 'orm'), wood);
  return { size: n, albedo: image(rows, n, 'albedo'), ...maps };
}
// PolyWorld also builds a filtered mip chain for alpha-tested foliage
// (foliage_mips). PolyPlant lets the renderer build standard mipmaps.
export function foliage(rows, n, shader, packed = null) {
  if (packed != null) return { ...swatch(rows, n, true, false, packed, shader), mipmaps: null };
  if (shader != null) raise(error('Plant shader graphs are not supported in PolyPlant'));
  return { ...wrapped(rows, n, false), mipmaps: null };
}
