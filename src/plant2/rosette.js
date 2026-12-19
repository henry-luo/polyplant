// Port of plant2/rosette.ls: TreeGen crop-geometry.js rosettes. Storage
// roots, leaf heads and onion bulbs are vegetative organs. The soil plane
// clips buried rows.
import * as s from '../botany/patch.js';
import * as m from '../botany/mesh.js';
import * as leaf from './crop_leaves.js';
import { add, mul } from '../lambda/core.js';

const PALE = m.linear('#dbed92');
export const FORMS = ['cabbage', 'lettuce', 'leek', 'onion', 'carrot', 'beet', 'radish'];

function globe(p, y, r, h, col, style) {
  const bulb = style === 'onion', buried = style !== 'head';
  const begin = buried ? Math.asin((-y - 0.001) / h) : -Math.PI * 0.5;
  const points = [];
  for (let j = 0; j <= 16; j++) {
    const t = (j + 0.002) / 16.004, z = Math.sin(begin + (Math.PI * 0.5 - begin) * t);
    const span = Math.sqrt(Math.max(0.0, 1 - z * z));
    const radius = bulb ? span * (1 - 0.21 * z) + 0.13 * Math.max(0.0, z) ** 5 : span;
    for (let i = 0; i <= 20; i++) {
      const u = i / 20, a = u * 2 * Math.PI;
      const modulation = bulb ? 0.012 * Math.cos(a * 14 + 0.13 * Math.sin(4 * z)) : 0.0;
      const pos = add(mul(m.UP, y + h * z), mul(s.radial(a), r * radius * (1 + modulation)));
      const c = mul(col, (0.84 + 0.19 * z) * (1 + modulation * 1.58));
      const glow = buried ? mul(c, 0.66 + 0.46 * Math.max(0.0, Math.min(1.0, (pos[1] / h) * 1.53)) + 0.043 * Math.sin(a * 28 + t)) : c;
      const tint = bulb ? s.mix(glow, PALE, Math.max(0.0, z) ** 3 * 0.78) : glow;
      points.push(s.vertex(p, pos, tint, 3, u, t));
    }
  }
  const mesh = m.surface(points, 16, 20);
  return style === 'root' ? s.tagged([mesh], 'storage_root', 'root', p.form) : [mesh];
}
function cabbage(p, i, a, d, t) {
  const outer = i < Math.ceil(p.count * 0.55);
  const u = outer ? t / 0.55 : (t - 0.55) / 0.45;
  const head = i > 0 ? [] : [s.tube(p, m.ZERO, mul(m.UP, 0.19), 0.082, 0.134, mul(p.green, 0.81), 12),
    ...globe(p, 0.485, 0.406, 0.414, mul(p.produce, 0.98), 'head')];
  return [...head, outer
    ? leaf.broad(p, 1 + i * 2, s.at(m.ZERO, d, 0.079, 0.135), d, 0.823 - 0.456 * u, 0.356 + 0.072 * u,
      0.025 + 0.602 * u, -0.055, 'cabbage', s.mix(p.green, p.produce, u * 0.26))
    : leaf.wrap(p, a, 0.416 + 0.014 * u, 0.15 + 0.39 * u, s.mix(p.produce, p.green, 0.34 * u))];
}
function allium(p, i, d, t) {
  const leek = p.form === 'leek', k = 1 + 3 * i;
  const neck = mul(m.UP, leek ? 0.19 : 0.137);
  const stalk = i !== 0 ? [] : [...(leek ? [] : globe(p, 0.019, 0.099, 0.108, p.produce, 'onion')),
    s.tube(p, mul(m.UP, leek ? -0.022 : 0.098), neck, leek ? 0.041 : 0.037, 0.033,
      leek ? s.mix(p.green, p.produce, 0.43) : mul(p.green, 1.34), 12)];
  const side = leek ? s.radial(1.43 + Math.PI * i + Math.sin(i) * 0.23 + Math.cos(p.phase) * 0.19) : d;
  const base = s.at(neck, side, 0.019, (leek ? 0.156 : 0.076) * (1 - t));
  const reach = p.w * t * 0.92 * s.vary(p, k, 0.25), rise = (leek ? 0.628 : 0.742) * s.vary(p, k + 1, 0.28) - 0.571 * t * t;
  return [...stalk, s.tube(p, neck, base, leek ? 0.013 : 0.012, 0.013, mul(p.green, 1.22)),
    ...(leek ? [s.leaf(p, k + 2, base, side, reach, 0.047, rise, 0.246 * t, { shape: 0.286, fold: 0.63, rows: 16, ripple: 0.068 })]
      : s.stem(p, s.curve(base, s.at(base, side, reach, rise), 0.176 * t), 0.018, 0.001, mul(p.green, s.vary(p, k + 2, 0.19)), 13))];
}
function carrot(p, i, a, d, t, base) {
  const k = 1 + i * 241;
  const tip = s.at(base, d, t * p.w * 0.96, (0.91 - 0.39 * t * t) * s.vary(p, k, 0.2));
  const path = s.curve(base, tip, 0.12);
  const out = [...s.stem(p, path, 0.008, 0.001, p.green)];
  for (let j = 0; j <= 7; j++) [-1.0, 1.0].forEach((flank, b) => {
    const root = s.point(path, 0.31 + (0.66 * j) / 8);
    const angle = a + flank * 1.17, q = k + 1 + (j * 2 + b) * 15;
    const end = s.at(root, s.radial(angle), 0.215 * (1 - j / 10) * s.vary(p, q, 0.28), 0.068);
    out.push(s.tube(p, root, end, 0.003, 0.001, p.green, 4));
    for (let idx = 0; idx <= 6; idx++) [-1.0, 1.0].forEach((side, h) => {
      out.push(s.leaf(p, q + 1 + idx * 2 + h, s.mix(root, end, idx / 7), s.radial(angle + side * 0.81),
        0.046 * (1 - (0.48 * idx) / 7), 0.006, 0.038, 0.012, { rows: 3, cols: 2 }));
    });
  });
  return out;
}
function taproot(p, i, a, d, t) {
  const orange = p.form === 'carrot', beet = p.form === 'beet';
  const base = mul(m.UP, orange ? 0.021 : 0.068);
  const root = i > 0 ? [] : orange ? globe(p, -0.044, 0.045, 0.078, p.produce, 'root') : globe(p, -0.05, 0.143, 0.137, p.produce, 'root');
  if (orange) return [...root, ...carrot(p, i, a, d, t, base)];
  const k = 1 + i * (beet ? 3 : 11);
  const node = s.at(base, d, p.w * 0.412 * t, (0.333 - 0.204 * t) * s.vary(p, k));
  const vein = beet ? p.produce : p.green;
  const size = p.w * (0.13 + 0.449 * t), h = 0.53 - 0.564 * t * t;
  const tail = [];
  if (beet) tail.push(...s.stem(p, s.curve(node, s.at(node, d, size * 0.86, h * 0.86 + 0.059), 0.091), 0.008, 0.001, vein));
  else for (let j = 0; j <= 1; j++) [-1.0, 1.0].forEach((flank, b) => {
    const u = 0.19 * j + 0.05;
    const pt = s.at(node, d, size * u, h * u + 0.51 * u * (1 - u));
    tail.push(leaf.broad(p, k + 3 + 4 * j + 2 * b, pt, s.radial(a + flank * 1.26), 0.095, 0.051, 0.022, 0.037, 'eggplant'));
  });
  return [...root, ...s.stem(p, s.curve(base, node, 0.062), 0.016, 0.008, vein),
    leaf.broad(p, k + 1, node, d, size, beet ? 0.145 : 0.139, h, 0.128, beet ? 'beet' : 'eggplant'), ...tail];
}
export function grow(p, i) {
  const a = p.phase + i * s.TURN, d = s.radial(a), t = (i + 0.5) / p.count;
  if (p.form === 'cabbage') return cabbage(p, i, a, d, t);
  if (p.form === 'lettuce') {
    const k = 1 + 4 * i;
    return [...(i !== 0 ? [] : [s.tube(p, m.ZERO, mul(m.UP, 0.049), 0.04, 0.064, p.green, 10)]),
      leaf.broad(p, k + 2, s.at(m.ZERO, d, 0.043, 0.019), d, (0.77 - 0.7 * t) * s.vary(p, k, 0.12), 0.186 + 0.113 * (1 - t),
        (0.24 + 0.63 * Math.sqrt(t)) * s.vary(p, k + 1, 0.115), -0.043, 'lettuce', s.mix(p.green, p.produce, t * 0.74))];
  }
  if (['onion', 'leek'].includes(p.form)) return allium(p, i, d, t);
  return taproot(p, i, a, d, t);
}
