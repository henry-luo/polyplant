// Port of home_flora/rind.ls. A continuous rind of interlocking polygons.
// Neighbours project the same corner onto the fruit, but own their normals
// on either side of a furrow. +Y runs from stalk to blossom scar. All
// lengths are in fruit diameters.
import * as m from '../botany/mesh.js';
import * as g from './geometry.js';
import { add, sub, mul } from '../lambda/core.js';

// rows, columns, half-length, radius, axial taper, bend, relief, linear
// pigments at the crease, shoulder and tip, then the shoulder and tip radii.
const FORMS = {
  879: [26, 42, 0.604, 0.426, 0.067, 0.021, 0.079, [0.081, 0.073, 0.009], [0.343, 0.365, 0.052], [0.47, 0.309, 0.071], 0.74, 0.073],
  877: [48, 62, 0.79, 0.49, 0.116, 0.038, 0.021, [0.113, 0.119, 0.012], [0.397, 0.438, 0.069], [0.089, 0.041, 0.006], 0.675, 0.34],
  878: [34, 38, 0.99, 0.478, 0.018, 0.085, 0.012, [0.187, 0.128, 0.015], [0.53, 0.45, 0.097], [0.37, 0.29, 0.046], 0.81, 0.34],
  658: [23, 35, 0.569, 0.492, 0.014, 0.008, 0.007, [0.115, 0.177, 0.02], [0.301, 0.419, 0.047], [0.143, 0.133, 0.009], 0.87, 0.14],
  881: [14, 21, 0.554, 0.464, -0.148, 0.023, 0.037, [0.32, 0.012, 0.012], [0.81, 0.079, 0.055], [0.59, 0.032, 0.026], 0.69, 0.28],
  893: [13, 20, 0.743, 0.434, -0.28, 0.143, 0.052, [0.025, 0.088, 0.023], [0.046, 0.136, 0.038], [0.31, 0.39, 0.117], 0.37, 0.066],
  894: [8, 12, 0.525, 0.411, -0.244, 0.019, 0.084, [0.069, 0.119, 0.009], [0.273, 0.407, 0.081], [0.397, 0.536, 0.17], 0.91, 0.51],
  895: [9, 14, 0.579, 0.461, -0.262, 0.043, 0.018, [0.233, 0.286, 0.087], [0.231, 0.312, 0.095], [0.116, 0.103, 0.043], 0.81, 0.104],
};
export const profile = (id) => FORMS[String(id)] ?? null;
function point(id, f, u, v) {
  // Warp the lattice continuously around the fruit to break up parallel
  // rows while keeping each pair of adjoining cell edges coincident.
  const phase = g.TAU * v;
  const offset = [877, 879].includes(id) ? Math.sin(Math.PI * u) * (0.039 * Math.sin(4 * phase + 13 * u) + 0.053 * Math.cos(2 * phase - 7 * u)) : 0.0;
  const lat = Math.PI * (u - 0.5) + offset, z = Math.sin(lat), d = Math.cos(lat);
  const a = phase + 0.13 * Math.sin(4 * u) + 0.17 * z + offset * 0.63;
  const flutes = id === 879 ? 0.054 * Math.cos(5 * a + 0.45 * z) : 0.017 * Math.sin(3 * a + z);
  const width = id === 878 ? d ** 0.55 : id === 877 ? d ** 0.84 : d;
  const r = f[3] * width * (1 + f[4] * z + flutes + 0.023 * Math.sin(4 * z + 2 * a));
  const normal = m.unit(g.radial(a, d, ((z - f[4] * d * d) * f[3]) / f[2]));
  return { p: add(g.radial(a, r, f[2] * (1 + z)), [f[5] * d * d, 0.0, 0.0]), n: normal };
}
// Jitter depends only on integer corner coordinates. Wrap before hashing
// so the two ends of the strip meet exactly.
function edge(id, f, i, j, h, w) {
  const x = (j + 2 * w) % (2 * w);
  const seed = i * 713 + x;
  const u = (i + 1 + 0.49 * (g.random(seed) - 0.5)) / (3 * h + 3);
  const v = (x + 0.39 * (g.random(seed + 0.17) - 0.5)) / (2 * w);
  return point(id, f, u, v).p;
}
const colour = (rgb, green, dry, tone) =>
  mul(add(add(mul(rgb, 1 - green - dry), mul([0.116, 0.29, 0.022], green)), mul([0.129, 0.058, 0.016], dry)), tone);
const RIM = [[0, -2], [1, -1], [1, 1], [0, 2], [-1, 1], [-1, -1]];
function cell(id, f, i, j, h, w, green, dry, full) {
  const k = i * w + j, seed = g.random(k + 0.6);
  const x = 2 * j + (i % 2), y = 3 * i + 2;
  const u = (y + 1 + 0.62 * (seed - 0.5)) / (3 * h + 3);
  const center = point(id, f, u, (x + 0.75 * (g.random(k + 0.4) - 0.5)) / (2 * w));
  const n = center.n, c = center.p;
  const rim = RIM.map((d) => edge(id, f, y + d[1], x + d[0], h, w));
  const tip = id === 893 ? [0.008, 0.036, 0.0] : id === 894 ? [0.0, 0.022, 0.0] : m.ZERO;
  // Five shorter rows of points follow the seams between durian lobes.
  const seam = id === 879 ? (0.5 - 0.5 * Math.cos(5 * Math.atan2(n[0], n[2]) + 0.45 * Math.sin(Math.PI * (u - 0.5)))) ** 9 : 0.0;
  const rise = mul(add(mul(n, f[6]), tip), (0.74 + 0.52 * seed) * (0.28 + 0.72 * Math.sin(Math.PI * u) ** 0.41) * (1 - 0.53 * seam));
  const band = [877, 879].includes(id) ? 0.074 * Math.sin((3 * g.TAU * x) / (2 * w) + u * 17) + 0.093 * Math.cos(32 * u + (2 * g.TAU * x) / (2 * w))
    : 0.13 * Math.sin(x * 0.32 + u * 6) + 0.052 * Math.cos(y * 0.38);
  const tone = (0.74 + 0.48 * g.random(k + 0.87)) * (0.93 + band - 0.18 * seam);
  const base = colour(f[7], green, dry, tone * 0.86), mid = colour(f[8], green, dry, tone);
  const end = colour(f[9], green, dry, tone);
  const rough = id === 879 ? 1.85 : [658, 878, 895].includes(id) ? 0.22 : id === 893 ? 1.29 : 0.93;
  // A six-face pyramid keeps the durian point sharp on the game mesh.
  const rows = !full && id === 879 ? [[1, 0, add(mul(base, 0.51), mul(mid, 0.49)), 0.85]]
    : !full ? [[1, 0, base, 1.0], [f[11], 0.91, mid, 0.42]]
    : [[1, 0, base, 0.61], [f[10], [879, 893].includes(id) ? 0.18 : 0.48, mid, 1.0],
      [f[11], id === 894 ? 0.93 : 0.90, [877, 658].includes(id) ? mul(mid, 1.13) : end, id === 879 ? 0.83 : 0.33]];
  const vertices = [];
  for (const row of rows) for (const b of rim) {
    const dir = m.unit(sub(b, c));
    vertices.push({ p: add(add(c, mul(sub(b, c), row[0])), mul(rise, row[1])), n: m.unit(add(n, mul(dir, rough * row[3]))), c: row[2] });
  }
  vertices.push({ p: add(c, mul(rise, id === 877 ? 0.66 : id === 658 ? 0.84 : 1.0)), n, c: !full && id === 879 ? mul(mid, 1.24) : end });
  return vertices;
}
export function build(id, f, green, dry, full, mobile = false) {
  const h = full ? f[0] : id === 879 ? (mobile ? 8 : 12) : Math.max(5, Math.floor(f[0] / 3));
  const w = full ? f[1] : id === 879 ? (mobile ? 12 : 20) : Math.max(8, Math.floor(f[1] / 3));
  const rings = full ? 3 : id === 879 ? 1 : 2;
  const size = 6 * rings + 1;
  const pts = [];
  for (let i = 0; i <= h - 1; i++) for (let j = 0; j <= w - 1; j++) pts.push(...cell(id, f, i, j, h, w, green, dry, full));
  const ends = [0, 1].map((i) => ({ p: [0.0, i * 2 * f[2], 0.0], n: [0.0, i * 2.0 - 1.0, 0.0], c: colour(f[7], green, dry, 1.0) }));
  const all = [...pts, ...ends];
  const faces = [];
  for (let k = 0; k <= w * h - 1; k++) for (let j = 0; j <= 5; j++) {
    const a = k * size, b = (j + 1) % 6, t = a + 6 * rings;
    for (let i = 0; i <= rings - 2; i++) { const e = a + 6 * i; faces.push(e + j, e + b, e + j + 6, e + b, e + b + 6, e + j + 6); }
    faces.push(t - 6 + j, t - 6 + b, t);
  }
  const caps = [];
  for (let i = 0; i <= 1; i++) for (let j = 0; j <= w - 1; j++) {
    const a = (i * (h - 1) * w + j) * size, k = pts.length + i;
    if (i === 0) caps.push(a + 1, a, k, a, a + 5, k); else caps.push(a + 4, a + 3, k, a + 3, a + 2, k);
  }
  return {
    positions: all.flatMap((v) => v.p), normals: all.flatMap((v) => v.n),
    colors: all.flatMap((v) => v.c), indices: [...faces, ...caps],
  };
}
// At mobile scale the coloured envelope keeps the diameter and axial bend.
export function envelope(id, f, green, dry) {
  if (id === 879) return build(id, f, green, dry, false, true);
  const h = [877, 878].includes(id) ? 14 : 9;
  const w = 12;
  const tint = colour(f[8], green, dry, 0.78);
  const pts = [];
  for (let i = 0; i <= h; i++) for (let j = 0; j <= w - 1; j++) {
    const u = (i + 0.02) / (h + 0.04);
    const q = point(id, f, u, -j / w), tip = (i + j) % 2, tone = 0.78 + 0.29 * tip + 0.19 * g.random(i * w + j);
    pts.push(g.vertex(add(q.p, mul(q.n, f[6] * (0.21 + 0.62 * tip) * Math.sin(Math.PI * u))), mul(tint, tone)));
  }
  return g.grid(h, w, true, pts);
}
