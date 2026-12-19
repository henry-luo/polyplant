// Port of home_flora/pineapple.ls. Both Ananas forms carry a spiral of
// persistent bracts. Each eye has its own bevel, recessed flower scar and a
// pointed scale below it.
import * as g from './geometry.js';
import * as p from './petals.js';
import * as b from './florist_bloom.js';
import * as life from '../botany/reproduction.js';
import { add, sub, mul, max, min } from '../lambda/core.js';

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const radius = (t, r) => r * max(0.0001, 1 - (2 * t - 1) ** 2) ** 0.36 * (1.07 - 0.14 * t);
// Rows open successively from the base of the inflorescence.
export function bloom(t) {
  const base = [0.32, 0.41, 0.1], tip = [0.75, 0.27, 0.21];
  const buds = [];
  for (let i = 0; i <= 90; i++) {
    const a = i * 2.39996, u = (i + 0.5) / 91;
    const at = g.radial(a, radius(u, 34), 102 * u), active = Math.abs(u - 0.84 * t) < 0.21 * t;
    const end = add(at, g.radial(a, active ? 24 : 7, active ? 12 : 4));
    buds.push(b.blade(at, a, 20, 12, 1.04, -0.46, base, tip, 0.74, 0.24, 7),
      g.stalk([at, end], [4.6, 3.5], 6, base, active ? [0.57, 0.32, 0.76] : tip),
      ...(active ? [-1, 0, 1].map((j) =>
        b.blade(end, a + 0.72 * j, 9, 6, 0.48 - 0.62 * j * j, -0.26, [0.41, 0.22, 0.66], [0.74, 0.59, 0.91], 0.69, 0.36, 5)) : []));
  }
  const crown = [];
  for (let i = 0; i <= 19; i++)
    crown.push(b.blade([0, 95, 0], i * 2.4, 42 + i * 1.81, 17 - 0.39 * i, 0.67 + 0.044 * i, -0.23, mul(base, 0.7), mul(base, 1.23), 0.67, 0.2, 9));
  const mesh = g.merge([b.oval([0, 51, 0], 35, 51, base, 20), ...buds, ...crown]);
  return { ...mesh, positions: mul(mesh.positions, 0.54 + 0.46 * t) };
}
function eye(i, n, r, h, red, col) {
  const t = 0.035 + 0.93 * (i + 0.5) / n;
  const a = i * 2.399963, d = radius(t, r);
  const w = 0.216 * r * (0.87 + 0.21 * g.random(i + 34));
  const k = 0.88 + 0.17 * g.random(i + 18);
  const face = mul(p.mix(col, red ? [0.99, 0.57, 0.46] : [0.44, 0.48, 0.11], 0.34 * t), k);
  const pigments = [mul(face, 0.55), face, mul(face, 1.09), p.mix(face, p.CREAM, 0.39), mul(face, 0.76), mul(face, 0.53)];
  const plates = [];
  for (let j = 0; j <= 5; j++)
    for (let l = 0; l <= 11; l++) {
      const z = l * PI / 6, q = [1.16, 1.04, 0.83, 0.59, 0.24, 0.016][j] * w * (l % 2 === 0 ? 1.0 : 0.88);
      const u = min(0.998, max(0.002, t + (q * sin(z) * 0.86 + 0.1 * q * cos(z)) / h));
      const bump = w * [-0.38, 0.083, 0.33, 0.36, 0.29, 0.18][j];
      plates.push(g.vertex(g.radial(a + q * cos(z) / d, radius(u, r) + bump, h * u), mul(pigments[j], 0.92 + 0.12 * sin(z))));
    }
  const plate = g.grid(5, 12, true, plates);
  const points = [];
  for (let j = 0; j <= 5; j++)
    for (let l = -2; l <= 2; l++) {
      const v = j / 5, x = l / 2;
      const y = t + (v * (red ? 1.55 : 0.86) - 0.94) * w / h, u = max(0.004, y);
      const length = (red ? 1.1 : 0.72) * v + 0.21 * sin(v * PI) - 0.13;
      points.push(g.vertex(g.radial(a + 0.74 * w * x * (1.01 - v) / d, radius(u, r) + w * (length - 0.18 * x * x), y * h),
        p.mix(mul(face, 0.64), red ? [1, 0.67, 0.55] : [0.77, 0.6, 0.22], v ** 1.8)));
    }
  const point = g.grid(5, 4, false, points);
  return [plate, point];
}
export function mesh(s, red) {
  const r = red ? 33 : 62;
  const h = red ? 93 : 174;
  const n = red ? 104 : 137;
  const dry = life.dry(s);
  const col = life.color(s, red ? [0.68, 0.19, 0.24] : [0.24, 0.41, 0.11],
    red ? [0.88, 0.17, 0.22] : [0.93, 0.64, 0.12], [0.38, 0.2, 0.057]);
  const points = [];
  for (let j = 0; j <= 22; j++)
    for (let i = 0; i <= 31; i++) {
      const t = j / 22;
      points.push(g.vertex(g.radial(-i * g.TAU / 32, radius(t, r), h * t), mul(col, 0.61)));
    }
  const base = g.grid(22, 32, true, points);
  const green = p.mix([0.23, 0.4, 0.19], [0.54, 0.34, 0.13], dry);
  const crown = [];
  for (let j = 0; j <= 32; j++) {
    const t = j / 33, a = j * 2.39996;
    const length = r * (1.29 + 1.88 * t) * (0.9 + 0.23 * g.random(71 + j));
    crown.push(b.blade([0, h * (0.89 + 0.14 * t), 0], a, length, r * (0.64 - 0.39 * t), 0.61 + 0.91 * t,
      -0.58 + 0.54 * t - 0.27 * dry, mul(green, 0.55), mul(green, 1.24 + 0.38 * g.random(j)), 0.83, 0.33, 14));
  }
  const collar = [];
  for (let i = 0; i <= 12; i++) {
    const a = i * 2.4;
    collar.push(b.blade(p.ZERO, a, r * (1.43 + 0.54 * g.random(i)), 0.67 * r, 0.26 + 0.42 * g.random(i + 7), -0.32,
      mul(col, 0.6), red ? [0.9, 0.31, 0.27] : green, 0.82, 0.29, 10));
  }
  const eyes = [];
  for (let i = 0; i <= n - 1; i++) eyes.push(...eye(i, n, r, h, red, col));
  const body = g.merge([base, ...eyes, ...collar, ...crown]);
  return { ...body, positions: mul(body.positions, life.scale(s)), colors: body.colors.map((x) => min(1.0, max(0.0, x))) };
}
