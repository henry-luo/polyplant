// Port of home_flora/florist_bloom.ls. Flower-local coordinates. The origin
// is the pedicel insertion and +Y is the outward normal. Keep bilateral
// markings in the tepal's own frame.
import * as g from './geometry.js';
import * as p from './petals.js';
import { add, mul, max, min, idiv } from '../lambda/core.js';

// The local origin is the hinge on the parent branch. Keep the triangle
// boundary so only the connector can enter wood or share the same node.
export function mounted(body, reach, radius, color) {
  // A narrow first ring inside the twig avoids two hollow rims just
  // touching at a node. Bow the middle, then flare into the calyx.
  const path = [[0, -0.63 * radius, 0], p.ZERO, [0, 0.67 * radius, 0],
    ...[1, 2, 3, 4, 5, 6, 7].map((i) => {
      const t = i / 7;
      return [0, reach * t, radius * 0.91 * Math.sin(Math.PI * t) ** 2.0];
    }),
    [0, reach + 0.58 * radius, 0], [0, reach + 0.84 * radius, 0]];
  const stalk = g.stalk(path, [0.006, 0.24, 0.97, 0.94, 0.83, 0.77, 0.74, 0.76, 0.87, 1.14, 0.79, 0.005].map((r) => r * radius),
    8, mul(color, 0.81), mul(color, 1.06));
  const raised = { ...body, positions: body.positions.map((z, i) => (i % 3 === 1 ? z + reach : z)) };
  const mesh = g.merge([raised, stalk]);
  return { ...mesh, bodyFaces: idiv(body.indices.length, 3) };
}
export const paint = (rgb) => rgb.map((v) => max(0.0, min(1.0, v)));
export function oval(at, r, h, col, n = 12) {
  const points = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= n - 1; j++) {
      const u = i / n, t = 3.137 * (u - 0.5), a = (-j * g.TAU) / n, rib = Math.cos(5 * a);
      points.push(g.vertex(add(at, g.radial(a, r * Math.cos(t) * (1 + 0.022 * rib), h * Math.sin(t))),
        paint(mul(col, 0.74 + 0.25 * Math.sin(u * 2.18) + 0.025 * rib))));
    }
  return g.grid(n, n, true, points);
}
export function blade(o, a, l, w, lift, bend, base, tip, point = 0.61, fold = 0.12, n = 9) {
  const x = g.radial(a + 1.5708, 1.0, 0.0);
  const y = g.radial(a, -Math.sin(lift), Math.cos(lift));
  const z = g.radial(a, Math.cos(lift), Math.sin(lift));
  const points = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= 8; j++) {
      const u = 0.5 - 0.5 * Math.cos((Math.PI * i) / n), v = j * 0.25 - 1.0, arc = max(0.0, Math.sin(3.14159 * u));
      const span = (0.004 + arc ** point) * (0.75 + 0.43 * u);
      const rib = Math.cos(14 * v + u), ripple = Math.sin(5 * u + 7 * v + a);
      const side = (v * span * 0.5 + 0.042 * arc * Math.sin(a + 4 * u)) * w;
      const depth = l * (bend * u * u + 0.012 * arc * ripple) + w * span * (fold * v * v + 0.025 * v * ripple + 0.008 * rib);
      points.push(g.vertex(add(add(add(o, mul(x, side)), mul(y, depth)), mul(z, l * u * (1 - 0.23 * Math.abs(bend) * u))),
        paint(mul(p.mix(base, tip, u * (1.79 - 0.79 * u)), 0.94 + 0.048 * rib + 0.024 * ripple))));
    }
  return g.grid(n, 8, false, points);
}
// Imbricate sepals around a ribbed corolla. The tip stays closed even on
// half-grown, asymmetric buds. Orchid buds have no separate green calyx.
export function bud(v) {
  const orchid = v.layout === 'orchid';
  const round = ['herbaceous-peony', 'scabiosa', 'china-aster', 'billy-buttons', 'feverfew', 'globe-amaranth', 'king-protea'].includes(v.id);
  const tube = ['tuberose', 'kangaroo-paw', 'anthurium', 'lisianthus'].includes(v.id);
  const n = orchid || v.id === 'alstroemeria' ? 3 : round ? 8 : 5;
  const h = tube ? 78.0 : round ? 37.0 : 48.0;
  const w = round ? 18.2 : tube ? 10.0 : 13.9;
  const col = v.id === 'anthurium' ? v.tip : p.mix(v.tip, [0.62, 0.73, 0.33], orchid ? 0.25 : 0.61);
  const tp = [];
  for (let i = 0; i <= 20; i++)
    for (let j = 0; j <= 23; j++) {
      const u = i / 20.0, a = (-g.TAU * j) / 24, seam = Math.cos(n * a + u * 4.2);
      const r = (0.014 + max(0.0, Math.sin(u * 3.14159)) ** (round ? 0.49 : 0.72)) * w * (1 + 0.067 * seam);
      tp.push(g.vertex(add(g.radial(a, r, u * h), [0.14 * w * u * u, 0.0, 0.0]),
        mul(p.mix(orchid ? v.base : p.GREEN, col, min(1.0, u * 1.7)), 0.87 + 0.093 * seam)));
    }
  const tissue = g.grid(20, 24, true, tp);
  const scales = Array.from({ length: n }, (_, j) => {
    const f = orchid ? 0.98 : round ? 0.62 : 0.74 + 0.16 * g.random(j + v.key);
    const points = [];
    for (let i = 0; i <= 14; i++)
      for (let k = 0; k <= 8; k++) {
        const u = i / 14.0, t = u * f, d = (k - 4) / 4.0;
        const a = (g.TAU * (j + 0.59 * d * (1 - u ** 3.0))) / n - (4.2 * t) / n;
        const r = w * (0.035 + max(0.0, Math.sin(t * 3.14159)) ** (round ? 0.49 : 0.72)) * (1.09 + 0.043 * d) + 1.7 * u ** 6.0;
        points.push(g.vertex(add(g.radial(a, r, t * h), [0.14 * w * t * t, 0.0, 0.0]),
          mul(p.mix(p.GREEN, orchid ? col : [0.58, 0.67, 0.26], u), 0.97 - 0.13 * d * d)));
      }
    return g.grid(14, 8, false, points);
  });
  return g.merge([tissue, ...scales]);
}
function tepal(v, j, a, l, w, rise, spot, lip) {
  const lily = v.id === 'alstroemeria';
  const vanda = v.id === 'vanda';
  const dancing = v.id === 'oncidium';
  const forward = g.radial(a, 1.0, 0.0);
  const right = g.radial(a + 1.5708, 1.0, 0.0);
  const k = j + v.key;
  const pale = lip && v.id === 'cymbidium' ? p.CREAM : lip && !dancing ? v.base : v.tip;
  const angle = rise + 0.91 * (1 - v.opening) + 0.115 * Math.sin(k);
  const cols = spot || vanda ? 32 : 20;
  const points = [];
  for (let i = 0; i <= 35; i++)
    for (let b = 0; b <= cols; b++) {
      const u = i / 35.0, d = (2 * b) / cols - 1, arc = max(0.0, Math.sin(3.14159 * u));
      const lobes = lip ? 1 - 0.48 * Math.exp(-103 * (u - 0.43) ** 2.0) + 0.21 * Math.sin(10 * u) : 1.0;
      const f = dancing && lip ? 0.32 + 1.11 * u : v.id === 'mokara' ? 0.21 + 1.22 * u : 0.63 + 0.61 * u;
      const width = w * (0.016 + arc ** (vanda || lip ? 0.43 : 0.54)) * f * lobes;
      const wave = Math.sin(11 * d + 3 * u + k) + 0.47 * Math.sin(26 * d - 6 * u);
      const x = d * width * 0.5 + 0.043 * w * arc * Math.sin(4 * u + k);
      const edge = lip ? 0.072 * d * d - 0.109 * Math.exp(-13 * d * d) + 0.021 * wave : lily ? 0.043 * wave + 0.042 * d * d : 0.018 * wave;
      const z = l * u * (1 + edge * arc ** 0.72 + 0.07 * arc * u);
      const curl = lip ? 0.28 * arc - 0.15 * u * u + 0.037 * wave * u * u * arc ** 0.42 : 0.127 * arc - (v.old ? 0.39 : 0.085) * u ** 4.0;
      const y = l * (curl + 0.022 * u * wave * arc ** 0.51) + width * d * d * (lip ? 0.42 * (1 - u) + 0.061 : lily ? 0.19 : 0.107);
      const pos = add(add(mul(right, x), mul(forward, z * Math.cos(angle) - y * Math.sin(angle))), [0, z * Math.sin(angle) + y * Math.cos(angle), 0]);
      const vein = Math.cos(21 * d + 4 * u);
      const fleck = lily ? Math.cos(16 * d + 2.8 * u) * Math.sin(21 * u + 1.6 * d) : Math.cos(32 * d + u * 5) * Math.sin(41 * u + d * 6);
      const shade = vanda ? (0.5 + 0.5 * Math.cos(24 * d + 41 * u) * Math.cos(27 * d - 32 * u)) ** 3.0 : 0.0;
      const ink = spot && u > 0.12 && u < 0.84 && Math.abs(d) < 0.94 ? min(1.0, max(0.0, (fleck - 0.44) * 3.9)) : 0.0;
      const throat = (lily && spot) || lip ? [1.0, 0.79, 0.17] : dancing ? [0.41, 0.08, 0.025] : p.mix(v.base, p.CREAM, 0.49);
      const col = p.mix(throat, pale, min(1.0, u * (lily && spot ? 1.29 : 1.84)));
      points.push(g.vertex(add(pos, [0.0, lip ? 3.0 : 0.0, 0.0]),
        paint(mul(p.mix(p.mix(col, v.base, 0.68 * shade), [0.44, 0.033, 0.132], ink), 0.928 + 0.053 * vein + 0.028 * wave))));
    }
  return g.grid(35, cols, false, points);
}
function bilateral(v) {
  const lily = v.id === 'alstroemeria', dance = v.id === 'oncidium';
  const broad = ['vanda', 'dendrobium'].includes(v.id);
  const slim = v.id === 'mokara';
  const shapes = [0, 1, 2, 3, 4].map((j) => {
    const outer = j < 3;
    const a = [3.14159, 1.047, -1.047, 2.13, -2.13][j];
    const l = dance ? 32.0 : outer ? 52.0 : 48.0;
    const w = lily ? (outer ? 37 : 18) : dance ? 17 : slim ? 21 : outer ? (broad ? 30 : 22) : broad ? 42 : 31;
    return tepal(v, j, a, l, w, lily ? 0.49 : outer ? 0.089 : 0.24, (lily && !outer) || dance, false);
  });
  const lip = tepal(v, 5, 0.0, dance ? 57 : lily ? 45 : 34,
    dance ? 61 : lily ? 28 : slim ? 18 : broad ? 24 : 31,
    lily ? 0.52 : 0.54, lily || v.id === 'cymbidium', !lily);
  const column = lily ? [0, 1, 2, 3, 4, 5].flatMap((i) => {
    const a = i * 2.39996, tip = add(g.radial(a, 6.0, 37 + 4 * Math.sin(i)), [0, 0, 9]);
    return [g.stalk([p.ZERO, [tip[0] * 0.43, 14, 9], tip], [0.77, 0.55, 0.34], 6, mul(p.CREAM, 0.96), mul(p.GOLD, 0.96)),
      oval(tip, 1.19, 2.42, [0.32, 0.13, 0.095], 7)];
  }) : [oval([0, 7, 0], 5.1, 10.0, p.mix(v.tip, p.CREAM, 0.62)),
    ...[-1, 1].map((side) => oval([side * 1.83, 16.0, 1.8], 1.4, 1.65, p.GOLD, 7))];
  return g.merge([oval(p.ZERO, 5.0, 4.0, lily ? [0.56, 0.51, 0.21] : v.base), ...shapes, lip, ...column]);
}
// A waxy spathe with two basal lobes and curved secondary veins.
function spathe(v) {
  const sp = [];
  for (let i = 0; i <= 58; i++)
    for (let j = 0; j <= 44; j++) {
      const t = i / 58, d = j / 22 - 1, e = Math.abs(d);
      const w = (0.006 + Math.sin(t * 3.14159) ** 0.49) * (1.31 - 0.86 * t);
      const rib = (0.5 + 0.5 * Math.cos(g.TAU * (7 * t - 1.78 * e + 0.77 * e * e))) ** 6.0;
      const y = 12 * w * d * d - 16 * t * t + 2.3 * w * Math.sin(5 * d + 6 * t) + 1.15 * e * Math.sin(16 * t) - 0.96 * rib * w + 28 * t * (1 - v.opening);
      const z = 91 * t - 36 * e * e * (1 - t) ** 3.0 * (1 - Math.exp(-31 * t));
      const col = p.mix(v.base, v.tip, 0.51 + 0.39 * t + 0.084 * e);
      sp.push(g.vertex([50 * d * w + 4 * t * t, y, z], paint(mul(col, 0.92 + 0.071 * rib + 0.064 * (1 - e) ** 9.0))));
    }
  const sheet = g.grid(58, 44, false, sp);
  const kp = [];
  for (let i = 0; i <= 112; i++)
    for (let j = 0; j <= 47; j++) {
      const t = i / 112, a = (-g.TAU * j) / 48, cell = Math.cos(8 * a - 0.93 * i) * Math.cos(6 * a + 0.91 * i);
      const r = (4.1 - 1.0 * t + 0.54 * cell) * (1 - 0.96 * t ** 26.0);
      kp.push(g.vertex(add(g.radial(a, r, 46 * t), [10 * t * t, 0, -17 * t + 3 * t * t]),
        paint(mul(p.mix([0.61, 0.72, 0.23], p.CREAM, t), 0.88 + 0.18 * cell))));
    }
  const spike = g.grid(112, 48, true, kp);
  return g.merge([sheet, spike, oval(p.ZERO, 4.0, 3.0, v.base)]);
}
export const focal = (v) => (v.id === 'anthurium' ? spathe(v) : bilateral(v));
