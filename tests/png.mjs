// Decode the PNG data URIs that PolyWorld writes for generated materials.
// Returns {size, rgba} with source row zero first: PolyWorld stores row zero
// at the bottom of the image, so the decoded rows are reversed.
import { inflateSync } from 'node:zlib';

const PREFIX = 'data:image/png;base64,';
export const isPng = (x) => typeof x === 'string' && x.startsWith(PREFIX);
export function decode(uri) {
  const buf = Buffer.from(uri.slice(PREFIX.length), 'base64');
  let o = 8, width = 0, height = 0, type = 0, depth = 0;
  const idat = [];
  while (o < buf.length) {
    const n = buf.readUInt32BE(o), tag = buf.toString('latin1', o + 4, o + 8), body = buf.subarray(o + 8, o + 8 + n);
    if (tag === 'IHDR') { width = body.readUInt32BE(0); height = body.readUInt32BE(4); depth = body[8]; type = body[9]; }
    else if (tag === 'IDAT') idat.push(body);
    o += 12 + n;
  }
  if (depth !== 8) throw new Error(`PNG bit depth ${depth}`);
  const channels = { 0: 1, 2: 3, 4: 2, 6: 4 }[type];
  const raw = inflateSync(Buffer.concat(idat)), stride = width * channels;
  const rows = [];
  let prev = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)], src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), row = new Uint8Array(stride);
    for (let i = 0; i < stride; i++) {
      const a = i >= channels ? row[i - channels] : 0, b = prev[i], c = i >= channels ? prev[i - channels] : 0;
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      const pred = f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      row[i] = (src[i] + pred) & 255;
    }
    rows.push(row); prev = row;
  }
  const rgba = [];
  for (let y = height - 1; y >= 0; y--) for (let x = 0; x < width; x++) {
    const p = rows[y].subarray(x * channels, (x + 1) * channels);
    rgba.push(...(channels === 4 ? p : channels === 3 ? [...p, 255] : channels === 2 ? [p[0], p[0], p[0], p[1]] : [p[0], p[0], p[0], 255]));
  }
  if (width !== height) throw new Error('Expected a square map');
  return { size: width, rgba };
}
// Replace every PNG data URI in a JSON document with its decoded bytes.
export function expand(x) {
  if (isPng(x)) return decode(x);
  if (Array.isArray(x)) return x.map(expand);
  if (x != null && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, expand(v)]));
  return x;
}
