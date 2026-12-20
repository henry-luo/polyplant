// Port of plant/harvest.ls. Cultivated roots, corms and legumes.
// Coordinates are in millimetres. Y=0 is the crown. The studio frames the
// complete lifted specimen.
import * as g from '../flora/geometry.js';
import * as p from '../flora/petals.js';
import * as b from '../flora/florist_bloom.js';
import * as flowers from '../flora/kitchen_flowers.js';
import * as organs from '../flora/harvest_organs.js';
import * as foliage from './kitchen_leaves.js';
import { add, mul, max } from '../lambda/core.js';

const TURN = 2.39996323;

function underground(s) {
  const taro = s.form === 'dasheen';
  const height = taro ? 175 : 225;
  const radius = taro ? 65 : 26;
  const base = taro ? [0.49, 0.31, 0.19] : s.color;
  const points = [];
  for (let i = 0; i <= 80; i++)
    for (let j = 0; j <= 39; j++) {
      const t = i / 80, a = (g.TAU * j) / 40;
      const ring = Math.cos(93 * t + 0.6 * Math.cos(2 * a + t * 9) + 0.32 * Math.sin(7 * a)), groove = max(0.0, ring) ** 3;
      const noise = g.random(i * 40 + j), arc = Math.sin(3.14159 * t);
      const shape = taro ? (0.019 + arc ** 0.52) * (1.09 - 0.39 * t) * (1.0 - 0.061 * groove + 0.017 * Math.sin(16 * a + 5 * t))
        : 0.011 + (1 - t) ** 0.67 * (1 - 0.82 * Math.exp(-t * 63)) * (1 - 0.023 * groove + 0.016 * Math.sin(7 * a + 4 * t));
      const center = [height * t * t * 0.045, taro ? 12 - height * t : 4 - height * t, 2.3 * Math.sin(8 * t)];
      const skin = taro ? p.mix(base, [0.85, 0.67, 0.49], 0.33 * groove + 0.26 * noise)
        : p.mix(base, [0.54, 0.38, 0.13], 0.63 * Math.exp(-30 * t) + 0.24 * groove * max(0.0, Math.cos(4 * a + 17 * t)));
      const pt = add(center, g.radial(a, radius * shape, 0));
      points.push(g.vertex(pt, b.paint(mul(skin, 0.88 + 0.15 * noise + 0.042 * Math.sin(26 * a + t)))));
    }
  const main = g.grid(80, 40, true, points);
  const n = taro ? 62 : 14;
  const beard = [];
  for (let i = 0; i <= n - 1; i++) {
    const a = i * TURN, t = 0.12 + 0.76 * g.random(i + 21);
    const r = radius * (taro ? 0.58 + 0.5 * Math.sin(3.14 * t) : (1 - t) ** 0.56);
    const end = r + (taro ? 17 + 41 * g.random(i) : 6 + 9 * g.random(i));
    const h = taro ? 32 + 56 * g.random(i + 16) : 16 + 11 * g.random(i);
    const path = [], radii = [];
    for (let j = 0; j <= 8; j++) {
      const u = j / 8;
      path.push(add(g.radial(a + 0.041 * Math.sin(13 * u), r * 0.42 + (end - 0.42 * r) * Math.sqrt(u), -height * t - h * u * u + 2 * Math.sin(i + 11 * u)),
        [height * t * t * 0.045, 0, 0]));
      radii.push((taro ? 1.21 : 0.43) * (1.04 - j / 8));
    }
    beard.push(g.stalk(path, radii, 4, base, [0.81, 0.64, 0.38]));
  }
  const tail = taro ? [] : [g.stalk([[9, -213, 2], [10, -221, 2], [12, -238, 2], [10, -246, 6], [11, -255, 10]],
    [1.67, 0.89, 0.49, 0.21, 0.052], 6, base, [0.88, 0.58, 0.27])];
  return {
    ...p.single(taro ? 'storage-corm' : 'storage-taproot', g.merge([main, ...beard, ...tail])),
    storageSite: taro ? { role: 'corm', origin: 'stem' } : { role: 'storage_root', origin: 'root' },
  };
}
export const carrot = (s) => underground(s);

export function taro(s) {
  const n = s.branches;
  const shoots = [];
  for (let i = 0; i <= n - 1; i++) {
    const k = s.seed + 91 * i, a = i * TURN + 0.25 * g.random(k);
    const t = (i + 0.5) / n, h = s.petiole * (0.68 + 0.45 * t), radius = 87 + 376 * (1 - t);
    const pts = [], radii = [];
    for (let j = 0; j <= 14; j++) {
      const u = j / 14;
      pts.push(g.radial(a + 0.093 * Math.sin(3 * u + k), 14 + radius * (0.49 * u + 0.51 * u * u), h * u));
      radii.push(24 - 16 * Math.sqrt(u) + 4 * u ** 9);
    }
    const color = p.mix([0.44, 0.24, 0.27], s.rib, 0.52 + 0.32 * g.random(k + 6));
    const size = (0.83 + 0.22 * Math.sin(t * 2.71)) * (0.96 + 0.09 * g.random(k + 4));
    shoots.push({
      stem: g.stalk(pts, radii, 14, color, mul(s.green, 1.23)),
      pose: g.pose(pts[14], a, -0.81 + 0.57 * t + 0.19 * Math.sin(k + 6), size, size, size),
    });
  }
  const a = 1.48, at = g.radial(a, 314, 329);
  const spike = s.bloomStage === 0 ? [] : [g.stalk([p.ZERO, g.radial(a, 127, 156), at], [15, 11, 8], 12, s.rib, s.green)];
  return {
    nodes: shoots, stems: spike, sites: [],
    extra: [underground(s), ...(s.bloomStage === 0 ? [] : [organs.arum(s, at, a)])],
  };
}

function branch(s, i) {
  const soy = s.form === 'soy';
  const key = s.seed + 101 * i, angle = i * TURN + 0.17 * Math.sin(key);
  const n = soy ? (i === 0 ? 11 : 7) : 8;
  const h = soy ? (i === 0 ? 742 : 619 + 46 * Math.sin(key)) : 202 + 46 * Math.cos(key);
  const reach = soy ? (i === 0 ? 12 : 104) : 234 + 62 * Math.sin(key + 17);
  const path = [];
  for (let j = 0; j <= n; j++) {
    const u = j / n;
    path.push(g.radial(angle + 0.19 * Math.sin(u * 5),
      reach * (soy ? u * (1.7 - 0.7 * u) : u * (1.24 - 0.24 * u)), h * (soy ? u : 0.26 * u + 0.74 * u * u)));
  }
  const nodes = [];
  for (let j = 1; j <= n; j++) {
    const k = key + 17 * j, u = j / n;
    const a = angle + (soy ? TURN * j : j % 2 === 0 ? 1.08 : -1.08) + 0.21 * Math.sin(k);
    const rise = soy ? 0.24 + 0.21 * Math.cos(k) : 0.43 + 0.21 * Math.cos(k);
    const scale = (0.89 + 0.2 * g.random(k)) * (1 - 0.31 * u ** 6);
    nodes.push(foliage.node(s, path[j], a, rise - 0.39 * s.dry, scale, k));
  }
  const sites = [];
  for (let j = soy ? 2 : 1; j <= (soy ? n - 1 : 3); j++)
    for (let m = 0; m <= (soy ? 2 : 0); m++) {
      const k = key + 17 * j + 7 * m;
      const a = angle + (soy ? TURN * j + 0.98 * (m - 1) : j % 2 === 0 ? 0.64 : -0.64);
      const node = path[j], size = 0.86 + 0.24 * g.random(k + 97);
      const set = !soy && s.bloomStage > 100;
      const ground = add(node, g.radial(a, 18 + 24 * g.random(k + 6), -node[1] - 17 - 39 * g.random(k)));
      const flower = add(node, g.radial(a, soy ? 16 + m * 6 : 27, soy ? 6 * m + 3 : 31));
      const end = set ? ground : flower;
      const points = set
        ? [node, add(node, g.radial(a, 15, 4)), add(node, g.radial(a, 19, -6)), add(p.mix(node, ground, 0.69), g.radial(a + 0.57, 6, 0)), ground]
        : [node, add(p.mix(node, end, 0.63), [0, 4, 0]), end];
      sites.push({
        key: k, at: end, a, pitch: soy ? 1.21 : 0.84, axis: soy ? 2.57 + 0.16 * m : 1.58 + 0.74 * g.random(k + 9),
        size, seeds: k % 3 === (soy ? 0 : 1) ? (soy ? 2 : 3) : soy ? 3 : 2, sex: 'bisexual',
        stalk: g.stalk(points, set ? [1.03, 0.91, 0.92, 0.82, 1.1] : [0.91, 0.71, 0.57], 6, s.green,
          set ? [0.62, 0.39, 0.21] : s.rib),
      });
    }
  const radii = [];
  for (let j = 0; j <= n; j++) radii.push((soy ? 4.1 : 2.9) * (1 - (0.78 * j) / n));
  return { nodes, sites, axis: g.stalk(path, radii, 8, mul(s.green, 0.83), s.green) };
}
// Rootlets branch from the taproot. Each pod remains attached to
// its own descending gynophore, independent of the roots.
function peanut_roots(s) {
  const col = [0.64, 0.46, 0.26];
  const path = [], radii = [];
  for (let i = 0; i <= 10; i++) {
    path.push(g.radial(s.seed + i * 0.38, i * 0.64, -i * 10));
    radii.push(4.4 - 0.41 * i);
  }
  const parts = [g.stalk(path, radii, 8, col, p.CREAM)];
  for (let i = 0; i <= 31; i++) {
    const a = i * TURN, j = 1 + (i % 8), w = (0.9 + 0.38 * g.random(i)) * (111 - 11 * j);
    const route = [];
    for (let k = 0; k <= 7; k++) {
      const t = k / 7;
      route.push(add(path[j], g.radial(a + 0.076 * Math.sin(k * 8 + i), t * w, -t * (21 + 16 * Math.sin(a)) + 3 * Math.sin(t * 12))));
    }
    parts.push(g.stalk(route, [0, 1, 2, 3, 4, 5, 6, 7].map((k) => 1.25 - 0.16 * k), 4, col, [0.85, 0.68, 0.49]));
    for (const m of [2, 4, 6]) parts.push(g.tube([route[m], add(route[m], g.radial(a + 1.13, 13, -17))], [0.51, 0.064], 4, col));
  }
  return g.merge(parts);
}
export function legumes(s) {
  const shoots = [];
  for (let i = 0; i <= s.branches - 1; i++) shoots.push(branch(s, i));
  const sites = s.bloomStage > 0 ? shoots.flatMap((q) => q.sites) : [];
  const heads = s.bloomStage > 100 ? organs.pods(s, sites) : flowers.groups(s, sites);
  return {
    nodes: shoots.flatMap((q) => q.nodes), sites: [], extra: heads,
    stems: [...(s.form === 'peanut' ? [peanut_roots(s)] : []), ...shoots.map((q) => q.axis), ...sites.map((u) => u.stalk)],
  };
}
