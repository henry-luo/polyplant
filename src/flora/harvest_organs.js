// Port of home_flora/harvest_organs.ls. Fruiting organs in the same local
// +Y frame as the garden flowers.
import * as g from './geometry.js';
import * as p from './petals.js';
import * as b from './florist_bloom.js';
import * as life from '../botany/reproduction.js';
import { add, sub, mul, max, min } from '../lambda/core.js';

const TURN = 2.39996323;

function section(s, t, a, seeds) {
  const soy = s.form === 'soy';
  const waist = 0.5 + 0.5 * Math.cos(g.TAU * t * seeds);
  const x = Math.sin(a), z = Math.cos(a), arc = Math.sin(3.14159 * t);
  const seam = x ** 22;
  const w = s.r * (0.014 + arc ** 0.34) * (1.04 - (soy ? 0.23 : 0.26) * waist);
  const broad = soy ? 1.12 : 1.0;
  const thick = soy ? 0.87 - 0.37 * waist : 0.97;
  const bend = s.h * (soy ? 0.092 : 0.043) * arc;
  const relief = soy ? 0.16 * seam : 0.044 * Math.cos(9 * a + 0.35 * Math.cos(29 * t)) * Math.sin(42 * t);
  return [bend + w * x * (broad + relief), s.h * t, w * z * (thick + relief) + 0.047 * s.r * Math.sin(7 * t)];
}
function pod(s, seeds) {
  const soy = s.form === 'soy', dry = s.dry;
  const t = life.progress(s);
  const base = soy ? p.mix([0.28, 0.54, 0.11], s.color, t * t) : p.mix([0.88, 0.78, 0.54], s.color, t);
  const shell = p.mix(base, [0.61, 0.41, 0.17], dry * 0.9);
  const n = soy ? 36 : 48;
  const points = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= 27; j++) {
      const u = i / n, a = (-j * g.TAU) / 28;
      const point = section(s, u, a, seeds), seam = Math.sin(a) ** 16;
      const stripe = Math.sin(9 * a + 0.27 * Math.sin(i)) * Math.cos(49 * u + 0.54 * Math.cos(5 * a));
      const c = p.mix(shell, p.CREAM, (soy ? 0.38 : 0.163) * seam + 0.051 * u);
      points.push(g.vertex(point, b.paint(mul(c, 0.86 + 0.129 * g.random(i * 43 + j) + 0.083 * stripe))));
    }
  const skin = g.grid(n, 28, true, points);
  const tip = section(s, 1.0, 0.0, seeds);
  const fuzz = [];
  if (soy && s.detail === 'closeup')
    for (let i = 0; i <= 185; i++) {
      const u = 0.038 + 0.918 * g.random(i * 23 + 97), a = TURN * i;
      const point = section(s, u, a, seeds), r = g.radial(a, 1.0, 0);
      const h = 0.51 + 0.92 * g.random(i * 17);
      fuzz.push(g.tube([sub(point, mul(r, 0.39)), add(add(point, mul(r, h)), [0, h * 0.78, 0])], [0.12, 0.016], 3, p.mix(shell, p.CREAM, 0.52)));
    }
  const mesh = g.merge([skin, ...fuzz,
    g.stalk([sub(tip, [0, 0.91, 0]), add(tip, [-0.52, 0.68, 0]), add(tip, [-2.3, soy ? 4.1 : 1.8, 0.36])],
      [0.96, 0.59, 0.094], 6, shell, mul(shell, 0.67)),
    ...(soy ? [0, 1, 2, 3, 4].map((i) => b.blade(p.ZERO, (i * g.TAU) / 5, 7, 3.1, 1.09, -0.26, s.green, mul(shell, 0.8), 0.86, 0.09, 6)) : [])]);
  // Keep the skin, style and calyx at every distance. The intermediate
  // strips are individual hairs, too small to see outside a close-up.
  return fuzz.length === 0 ? mesh : { ...mesh, closeGrids: [1, fuzz.length] };
}
export function pods(s, sites) {
  const out = [];
  for (const n of [2, 3]) {
    const poses = sites.filter((q) => q.seeds === n)
      .map((q) => p.scaled(q.at, q.a, -q.axis, q.size * life.scale(s) * (n === 2 && s.form === 'soy' ? 0.91 : 1.0)));
    if (poses.length > 0) out.push({ ...p.group('fruit-' + s.fruit, pod(s, n), poses), sex: 'bisexual' });
  }
  return out;
}

// The female zone at the base of the spadix sets tightly packed berries.
// Its upper portion and the pale blade of the spathe then wither.
export function arum(s, at, a) {
  const fruit = s.bloomStage > 100;
  const aperture = s.opening;
  const h = fruit ? 61 : 156;
  const rows = fruit ? 9 : 21;
  const col = fruit ? p.mix([0.39, 0.58, 0.11], s.color, life.progress(s)) : [0.97, 0.86, 0.47];
  const seed = p.mix(col, [0.51, 0.31, 0.09], s.dry);
  const core = g.stalk([p.ZERO, [0, 39, 0], [0, h * 0.82, 0], [0, h, 0]], [8, 10, 7.4, 1.4], 16, s.green, seed);
  const points = [];
  for (let i = 0; i <= 32; i++)
    for (let j = -12; j <= 12; j++) {
      const t = i / 32, x = j / 12;
      const u = max(0.0, (t - 0.29) / 0.71), arc = Math.sin(3.14159 * u);
      const y = fruit ? -4 + 18 * t + 3.3 * Math.sin(7 * x) * t * t : 213 * t;
      const split = fruit ? 0.69 : 1.58 * aperture * max(0.0, Math.sin(4.25 * u)) ** 2;
      const angle = 3.14159 - x * (3.08 - split) + (fruit ? 0.0 : 0.51 * Math.sin(6.28 * u));
      const r = fruit ? 7.1 + 12 * Math.sqrt(t) : (19 + 3 * Math.sin(t * 18) + 12 * arc) * (1 - 0.96 * u ** 2.8);
      const point = add(g.radial(angle, r, y), [0, 0, fruit ? 0.0 : aperture * (-25 * u * u + 4 * arc) + r * 0.09]);
      const c = fruit ? p.mix(s.green, [0.49, 0.32, 0.11], 0.21 + 0.49 * t) : p.mix(s.green, s.petal, min(1.0, max(0.0, 6 * t - 1.12)));
      points.push(g.vertex(point, b.paint(mul(c, 0.88 + 0.065 * Math.cos(32 * x) + 0.05 * t))));
    }
  const spathe = g.grid(32, 24, false, points);
  const berries = [];
  for (let j = 0; j <= rows - 1; j++)
    for (let m = 0; m <= 10; m++) {
      if (!(fruit || j < 7 || j > 9)) continue;
      const y = 6.4 + j * 6.6, r = fruit ? 12.8 : j < 7 ? 10.9 : 8.6;
      const pt = g.radial(((m + 0.44 * j) * g.TAU) / 11, r, y + 0.53 * Math.sin(j + 2 * m));
      const shade = fruit ? seed : j < 7 ? s.rib : seed;
      const size = fruit ? 3.69 : 2.61;
      berries.push(b.oval(pt, size, 3.52, b.paint(mul(shade, 0.79 + 0.21 * g.random(j * 17 + m))), 6));
    }
  const mesh = g.merge([core, spathe, ...berries]);
  return {
    ...p.group(fruit ? 'fruit-berry' : 'flower-spathe', mesh,
      [p.scaled(at, a + 3.14159, 0.18, fruit ? 0.76 + 0.24 * life.scale(s) : 0.58 + 0.42 * aperture)]), sex: 'bisexual',
  };
}
