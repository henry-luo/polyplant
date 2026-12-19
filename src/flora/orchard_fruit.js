// Port of home_flora/orchard_fruit.ls. Lengths in mm. The stalk meets the
// proximal pole at the origin. Grid longitude runs clockwise, so the seam
// sits on the shaded side.
import * as life from '../botany/reproduction.js';
import * as g from './geometry.js';
import * as p from './petals.js';
import * as b from './florist_bloom.js';
import * as papaya from './papaya.js';
import * as pineapple from './pineapple.js';
import { add, sub, mul, max, min, range } from '../lambda/core.js';

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const BROWN = [0.29, 0.145, 0.044];
function profile(f, z, a) {
  const s = 1.0 - z * z;
  const rib = cos(9 * a);
  const crease = f === 'nectarine' ? max(0.0, cos(a - 1.04 - 0.28 * z)) ** 57 : max(0.0, cos(a - 0.45 * z)) ** 76;
  const citrus = ['mandarin', 'tangerine', 'kumquat', 'grapefruit', 'lime', 'pomelo'].includes(f);
  const gain = f === 'pomelo' ? 1 + 0.177 * z - 0.028 * cos(4 * z) : f === 'fig' ? 1 + 0.39 * z - 0.157 * cos(4 * z)
    : f === 'pomegranate' ? 1 + 0.022 * cos(6 * a) - 0.048 * z
    : f === 'mandarin' ? 1 + 0.022 * rib * (0.18 + z * z)
    : f === 'tangerine' ? 1 + 0.012 * rib * (0.16 + z * z) - 0.039 * z
    : f === 'lime' ? 1 - 0.015 * z * z + 0.005 * rib
    : ['plum', 'nectarine'].includes(f) ? 1 - (f === 'nectarine' ? 0.093 : 0.064) * crease + 0.018 * sin(2 * a) - 0.056 * z
    : f === 'cantaloupe' ? 1 - 0.042 * max(0.0, rib) ** 3
    : f === 'kiwi' ? 1 - 0.05 * z + 0.025 * cos(2 * a)
    : f === 'passion' ? 1 + 0.013 * cos(9 * a + 3 * z) * sin(12 * z + 4 * a)
    : f === 'pitaya' ? 1 + 0.024 * cos(5 * a + 4 * z)
    : 1.0;
  const dip = f === 'mandarin' ? 0.23 : ['tangerine', 'nectarine', 'cantaloupe'].includes(f) ? 0.116
    : f === 'lime' ? -0.037 : f === 'pomelo' ? 0.028 : citrus ? 0.054 : 0.015;
  const power = ['kiwi', 'mulberry'].includes(f) ? 0.34 : ['mandarin', 'pomegranate', 'kumquat'].includes(f) ? 0.44 : 0.50;
  return [gain * s ** power, 1 + z - dip * z ** 13 - dip];
}
function pigment(f, c, a, z) {
  const cloud = 0.5 + 0.25 * sin(4 * a + 2.3 * z) + 0.17 * cos(7 * a - 5 * z) + 0.08 * sin(16 * a + 9 * z);
  const blush = min(1.0, max(0.0, 0.5 + 0.46 * sin(a + 1.2 * z) + 0.36 * (cloud - 0.5) + 0.16 * z));
  const base = f === 'nectarine' ? p.mix([1.0, 0.72, 0.17], c, min(1.0, blush * 1.49))
    : f === 'pomegranate' ? p.mix([0.96, 0.49, 0.21], c, 0.36 + 0.64 * blush)
    : f === 'grapefruit' ? p.mix(c, [1, 0.43, 0.18], 0.66 * blush ** 4)
    : f === 'plum' ? p.mix(c, [0.52, 0.47, 0.65], cloud * 0.69)
    : f === 'fig' ? p.mix(c, [0.51, 0.59, 0.2], ((1 - z) * 0.5) ** 3 * 0.9 + 0.09 * cloud)
    : f === 'lime' ? p.mix([0.34, 0.53, 0.057], c, 0.12 + 0.72 * cloud)
    : f === 'pitaya' ? p.mix(c, [0.98, 0.18, 0.37], cloud)
    : c;
  const streak = ['fig', 'pomegranate'].includes(f) ? 0.072 * sin(18 * a + 1.7 * z + cloud)
    : f === 'nectarine' ? -0.21 * max(0.0, cos(a - 1.04 - 0.28 * z)) ** 92
    : f === 'cantaloupe' ? -0.19 * max(0.0, cos(9 * a)) ** 3 : 0.0;
  return mul(base, 0.835 + 0.18 * cloud + streak + 0.047 * z);
}
function body(f, r, h, s, c) {
  const n = 34, m = 56, w = life.dry(s);
  const green = f === 'blue-passion' ? [0.24, 0.45, 0.1] : [0.27, 0.48, 0.113];
  const points = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m - 1; j++) {
      const z = sin((i / n - 0.5) * 3.138);
      const a = -g.TAU * j / m, l = profile(f, z, a);
      const wave = sin(12 * a + 4 * z) * cos(17 * z - 9 * a);
      const width = l[0] * (1 + (0.004 + 0.087 * w) * wave + 0.009 * sin(3 * a + 3 * z));
      const bend = f === 'fig' ? 0.135 * (1 - z * z) : 0.019 * (1 - z * z);
      const tint = life.color(s, green, pigment(f, c, a, z), BROWN);
      points.push(g.vertex(add(g.radial(a, r * width, h * l[1]), [r * bend, 0, 0]), mul(tint, 0.965 + 0.034 * wave)));
    }
  return g.grid(n, m, true, points);
}
function pitaya(r, h, s, c) {
  return range(0, 27).map((j) => {
    const a = j * 2.399963, t = 0.08 + 0.89 * j / 28, z = 2 * t - 1;
    const d = r * Math.sqrt(1 - z * z), size = r * (0.66 + 0.51 * t + 0.13 * g.random(j));
    const points = [];
    for (let i = 0; i <= 10; i++)
      for (let k = -4; k <= 4; k++) {
        const u = i / 10, v = k / 4;
        const span = 0.51 * (1.06 - u) * (0.64 + 0.45 * sin(u * PI));
        const reach = d + size * (0.53 * sin(1.9 * u) - 0.185 + 0.23 * u * u - 0.21 * v * v * (1 - u));
        const y = 2 * h * t + size * (u ** 1.56 + 0.11 * u);
        const col = p.mix(c, [0.55, 0.77, 0.08], min(1.0, u ** 2 * 1.53));
        points.push(g.vertex(g.radial(a + span * v, reach, y), mul(life.color(s, [0.21, 0.42, 0.059], col, BROWN), 0.73 + 0.23 * u + 0.036 * cos(11 * v))));
      }
    return g.grid(10, 8, false, points);
  });
}
function pom(r, h, c) {
  const y = h * 1.92;
  const points = [];
  for (let i = 0; i <= 8; i++)
    for (let j = 0; j <= 47; j++) {
      const a = -g.TAU * j / 48;
      const tip = 0.5 + 0.5 * cos(6 * a), t = i / 8;
      points.push(g.vertex(g.radial(a, r * (0.306 - 0.131 * sin(t * PI) + 0.041 * cos(6 * a) * t),
        y + r * (0.372 * t + t ** 3 * 0.208 * tip)), p.mix(mul(c, 0.85), [0.38, 0.14, 0.05], 0.71 * t)));
    }
  const rim = g.grid(8, 48, true, points);
  return [rim, ...range(0, 23).map((j) => {
    const a = 2.4 * j;
    return g.tube([[0, y, 0], g.radial(a, r * 0.105, y + 0.39 * r), g.radial(a, 0.14 * r, y + (0.36 + 0.089 * g.random(j)) * r)],
      [0.84, 0.53, 0.32], 4, BROWN);
  })];
}
function drupelets(r, h, s, c) {
  return range(0, 68).flatMap((i) => {
    const t = (i + 0.5) / 69, a = i * 2.399963;
    const d = 0.86 * r * (4 * t * (1 - t)) ** 0.33, pt = g.radial(a, d, h * (0.08 + 1.83 * t));
    const col = life.color(s, [0.51, 0.67, 0.25], p.mix(c, [0.51, 0.044, 0.14], g.random(i) ** 3), BROWN);
    return [b.oval(pt, 0.326 * r, 0.32 * r, col, 7),
      g.tube([pt, add(pt, g.radial(a, 0.39 * r, 0.15 * r)), add(pt, g.radial(a + 0.13, 0.43 * r, 0.21 * r))], [0.19, 0.091, 0.03], 3, [0.59, 0.33, 0.21])];
  });
}
// Short ribbons break up the silhouette. The roughness tile supplies
// the much finer coat between these sparse guard hairs.
function fuzz(r, h, s) {
  return range(0, 1069).map((i) => {
    const z = 1.94 * (i + g.random(i)) / 1070 - 0.97, a = i * 2.399963 + 0.15 * g.random(i + 1);
    const l = profile('kiwi', z, a), d = l[0] * r * (1 + 0.004 * sin(12 * a + 4 * z) * cos(17 * z - 9 * a) + 0.009 * sin(3 * a + 3 * z));
    const pt = add(g.radial(a, d - 0.29, l[1] * h), [0.019 * r * (1 - z * z), 0, 0]);
    const size = 0.84 + 1.4 * g.random(i + 212), tip = add(pt, g.radial(a + 0.54 * sin(i), size, 0.84 + z * size));
    const side = g.radial(a + 1.57, 0.114, 0.067 * cos(i));
    const c = mul(p.mix([0.33, 0.18, 0.054], [0.89, 0.73, 0.48], g.random(i + 54)), 1 - 0.5 * life.dry(s));
    return g.grid(1, 1, false, [g.vertex(sub(pt, side), mul(c, 0.68)), g.vertex(add(pt, side), mul(c, 0.68)),
      g.vertex(sub(tip, mul(side, 0.24)), c), g.vertex(add(tip, mul(side, 0.24)), c)]);
  });
}
function husk(f, r, h, s, c) {
  const end = h * profile(f, 1.0, 0.0)[1];
  const passion = ['blue-passion', 'passion'].includes(f);
  const green = p.mix([0.23, 0.39, 0.088], BROWN, life.dry(s));
  const count = passion ? 3 : ['pomegranate', 'mulberry', 'kiwi', 'nectarine', 'plum', 'fig', 'cantaloupe', 'honeydew'].includes(f) ? 0 : 5;
  const d = r * (passion ? 0.87 : 0.32);
  const scar = r * (f === 'kiwi' ? 0.19 : passion ? 0.053 : ['fig', 'cantaloupe', 'honeydew'].includes(f) ? 0.097 : 0.036);
  return [b.oval(p.ZERO, 0.146 * r, 0.107 * r, green, 10),
    ...range(0, 4).filter((i) => i < count).map((i) =>
      b.blade(p.ZERO, i * g.TAU / count, d, 0.59 * d, 0.051, passion ? -0.37 : -0.11, mul(green, 0.64), mul(green, 1.26), 0.91, 0.27, 8)),
    ...(f === 'kiwi' && s.detail === 'closeup' ? fuzz(r, h, s) : []),
    ...(f === 'pomegranate' ? pom(r, h, c)
      : f === 'pitaya' ? pitaya(r, h, s, c)
      : f === 'mulberry' ? drupelets(r, h, s, c)
      : [b.oval([0, end, 0], scar, 0.42 * scar, BROWN, 10)])];
}
export function mesh(q, s, c) {
  const f = q.form, r = q.r, h = q.h;
  if (f === 'papaya') return papaya.fruit(q, s, c);
  if (f === 'pineapple') return pineapple.mesh(s, false);
  const outer = body(f, r, h, s, c);
  const model = g.merge([outer, ...husk(f, r, h, s, c)]);
  return { ...model, positions: mul(model.positions, life.scale(s)), colors: model.colors.map((x) => max(0.0, min(1.0, x))) };
}
