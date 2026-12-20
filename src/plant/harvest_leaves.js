// Port of plant/harvest_leaves.ls. Local +Z follows the midrib, distances
// in millimetres.
import * as g from '../flora/geometry.js';
import * as p from '../flora/petals.js';
import * as b from '../flora/florist_bloom.js';
import { add, mul, max, min } from '../lambda/core.js';

// Peanut has two opposite pairs. Soybean has a larger terminal leaflet
// on a short extension beyond the two asymmetrical lateral leaflets.
function legumes(s, k) {
  const soy = s.form === 'soy', l = soy ? 29 : 36;
  const parts = [g.stalk([p.ZERO, [0, 1, 0.52 * l], [0, 0, l]], [1.09, 0.88, 0.41], 6, s.rib, s.green)];
  for (let i = 0; i <= (soy ? 2 : 3); i++) {
    const terminal = soy && i === 2;
    const sign = i % 2 === 0 ? 1 : -1, t = i < 2 ? 0.12 : 1.0;
    const root = [0, min(t / 0.52, (1 - t) / 0.48), l * t];
    const a = terminal ? 0.0 : sign * ((i < 2 ? 1.31 : 0.52) + 0.09 * Math.sin(k + i));
    const side = g.radial(a + 1.570796, 1, 0), forward = g.radial(a, 1, 0);
    const scale = soy && !terminal ? 0.8 : 0.93 + 0.09 * g.random(i + k);
    const rise = 0.15 + 0.18 * Math.sin(i + 3 * k), c = mul(s.green, 0.91 + 0.17 * g.random(k + 13 * i));
    const points = [];
    for (let j = 0; j <= 20; j++)
      for (let m = -6; m <= 6; m++) {
        const u = j / 20, v = m / 6;
        const arc = Math.sin(3.14159 * u), width = soy ? (0.69 + 0.48 * (1 - u)) * arc ** 0.73 : (0.65 + 0.62 * u) * arc ** 0.46;
        const w = s.width * 0.5 * (0.005 + width) * v, z = s.length * u;
        const rib = max(0.0, Math.cos(36 * u - 4.6 * Math.abs(v) - 1.41 * v * v)) ** 9;
        const roll = 0.13 * Math.sin(k + 4 * u + i);
        const y = z * (rise - 0.27 * u) + w * roll + Math.abs(w) * (0.11 + 0.09 * Math.abs(v) + 0.04 * Math.sin(21 * u + k)) - 0.36 * rib;
        const point = add(root, mul(add(add(mul(side, w), mul(forward, z + sign * 0.07 * w * arc)), [0, y, 0]), scale));
        const col = p.mix(c, s.rib, m === 0 ? 0.58 - 0.45 * u : 0.26 * rib * (1 - Math.abs(v)));
        points.push(g.vertex(point, b.paint(mul(col, 0.85 + 0.16 * u + 0.045 * Math.cos(17 * u + v + k)))));
      }
    parts.push(g.grid(20, 12, false, points));
  }
  return g.merge(parts);
}
// A frond subdivides into opposite pinnae. Their teeth share the
// surface of each division, so they survive simplification as one blade.
function carrot(s, k) {
  const l = s.length;
  const path = [];
  for (let j = 0; j <= 10; j++) {
    const t = j / 10;
    path.push([4 * Math.sin(t * 4), -28 * t * t, l * t]);
  }
  const parts = [g.stalk(path, path.map((_, j) => 1.63 - 0.14 * j), 6, s.rib, s.green)];
  for (let i = 1; i <= 10; i++)
    for (const side of [-1, 1]) {
      const a = side * (1.01 - 0.049 * i + 0.17 * Math.sin(k + i));
      const size = 79 * (1 - 0.063 * i) * (0.76 + 0.44 * g.random(k + i * side)), start = path[i];
      const pts = [];
      for (let j = 0; j <= 5; j++) {
        const t = j / 5;
        pts.push(add(start, g.radial(a, size * t, size * t * (0.15 - 0.26 * t))));
      }
      parts.push(g.stalk(pts, [0.68, 0.52, 0.48, 0.37, 0.26, 0.13], 4, p.mix(s.rib, s.green, 0.5), s.green));
      for (let j = 1; j <= 5; j++)
        for (const d of [-1, 1]) {
          const angle = a + d * (1.23 - 0.19 * j);
          const axis = g.radial(angle, 1, 0), cross = g.radial(angle + 1.571, 1, 0);
          const h = size * (0.51 - 0.049 * j), col = mul(s.green, 0.91 + 0.22 * g.random(k + i * 13 + j * 23 + d));
          const points = [];
          for (let m = 0; m <= 14; m++)
            for (let x = -1; x <= 1; x++) {
              const u = m / 14;
              const tooth = m % 3 === 1 ? 1.0 : m % 3 === 2 ? 0.54 : 0.16;
              const w = h * (0.012 + 0.24 * tooth * Math.sin(3.14159 * u) ** 0.56) * Math.abs(x);
              const point = add(add(add(pts[j], mul(axis, u * h + w * 0.32)), mul(cross, w * x)),
                [0, 0.16 * w + h * u * (0.23 * Math.sin(i + k) - 0.14 * u), 0]);
              points.push(g.vertex(point, b.paint(x === 0 ? p.mix(col, s.rib, 0.18) : col)));
            }
          parts.push(g.grid(14, 2, false, points));
        }
    }
  return g.merge(parts);
}
// The petiole ends inside the blade at row 12. Two rear lobes flank
// a narrow sinus. The midrib, basal veins and lateral veins meet there.
function taro(s, k) {
  const l = s.length, w = s.width;
  const drop = 0.21 + 0.16 * g.random(k);
  const points = [];
  for (let i = 0; i <= 48; i++)
    for (let j = -20; j <= 20; j++) {
      const t = i / 48, z = t - 0.25;
      const x = j / 20, u = Math.abs(x), arc = Math.sin(3.14159 * t);
      const span = (0.006 + arc ** 0.56) * (1.27 - 0.71 * t);
      const d = u * span, lobe = (1 - t) ** 5 * (1 - Math.exp(-42 * u * u));
      const lateral = 0.5 * x * span * (1 + 0.047 * Math.sin(t * 16 + k) * x + 0.021 * Math.sin(t * 49 + k) * u);
      const along = z - 0.177 * lobe + 0.066 * d * d * t;
      const back = Math.exp(-310 * (d + 3.2 * z) ** 2);
      const veins = max(0.0, Math.cos(44 * z - 4.31 * d - 2.9 * d * d)) ** 11;
      const rib = j === 0 ? 0.84 * (1 - 0.89 * t) : z < 0 ? 0.56 * back : 0.42 * veins * (1 - 0.59 * d);
      const curl = 0.12 * d + 0.071 * d * d + 0.065 * x * span * Math.sin(k + 4 * t) + 0.026 * d ** 3 * Math.sin(k + 43 * t + 6 * x);
      const height = w * (curl + 0.013 * d * (1 - veins) - 0.013 * rib) - l * drop * z * z;
      const c = p.mix(s.green, s.rib, min(0.97, rib + 0.31 * Math.exp(-41 * (z * z + d * d))));
      const point = [lateral * w, height + 0.008 * w, along * l];
      points.push(g.vertex(point, b.paint(mul(c, 0.83 + 0.16 * t + 0.064 * Math.cos(17 * t + k + 4 * x) + 0.046 * Math.sin(24 * x + 7 * t)))));
    }
  return g.grid(48, 40, false, points);
}
export function groups(s, nodes) {
  const out = [];
  for (let j = 0; j <= 2; j++) {
    const poses = nodes.filter((_, i) => i % 3 === j).map((node) => node.pose), key = s.seed + 73 * j;
    if (poses.length > 0)
      out.push(p.group('leaf-' + s.blade + String(j), s.form === 'dasheen' ? taro(s, key) : s.form === 'carrot' ? carrot(s, key) : legumes(s, key), poses));
  }
  return out;
}
