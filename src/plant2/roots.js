// Port of plant2/roots.ls: TreeGen surface-roots.js. Follow the sampled
// flare and sink the bottom half of each cross section into the ground
// plane. Root randomness stays independent of branch generation,
// including when exposed roots bifurcate.
import * as m from '../botany/mesh.js';
import * as rng from '../botany/random.js';
import * as v from '../lambda/scene/camera.js';
import * as join from './junction.js';
import { add, sub, mul, cumsum, bxor } from '../lambda/core.js';

function blend(p, trunk, q, start) {
  const path = trunk.path;
  let i = 0;
  for (let row = 1; row <= trunk.rows - 1; row++) if (path[row][1] < q.p[1]) i++;
  const t = Math.min(0.999, Math.max(0.0, (q.p[1] - path[i][1]) / Math.max(0.0001, path[i + 1][1] - path[i][1])));
  const delta = sub(q.p, add(path[i], mul(sub(path[i + 1], path[i]), t)));
  const a = Math.atan2(-delta[2], delta[0]) - start;
  const col = ((start + Math.atan2(Math.sin(a), Math.cos(a))) * trunk.sides) / (2 * Math.PI);
  const base = join.surface(trunk, i + t, col);
  const mix = 1 - join.smooth(m.norm(sub(q.p, base.p)) / p.radius, 0.08, 0.94);
  return mix === 0 ? q : { ...q, c: add(q.c, mul(sub(base.c, q.c), mix)), n: m.unit(add(q.n, mul(sub(base.n, q.n), mix))), joint: [...base.uv, mix] };
}
function trace(p, trunk, seed, k, base, dir, length, width, low, foot, fork) {
  const side = v.cross(dir, m.UP), phase = rng.draw(seed, k) * 2 * Math.PI;
  const angle = Math.atan2(-dir[2], dir[0]);
  const curve = rng.signed(seed, k + 1) * 0.12, drift = rng.signed(seed, k + 2) * 0.215;
  const rows = fork || p.surfaceRoots === 0 ? 8 : p.close ? 24 : 16;
  const sides = fork ? 8 : p.surfaceRoots === 0 ? 10 : p.close ? 16 : 12;
  const sections = Array.from({ length: rows + 1 }, (_, i) => {
    const t = i / rows, d = length * t;
    const bend = t * (curve * Math.sin(7 * t + phase) + drift * t + 0.018 * Math.sin(14 * t - phase));
    const taper = 0.008 + 0.992 * (1 - 0.49 * t) * Math.sqrt(1 - t ** 5);
    const swell = 1 + 0.136 * Math.sin(11 * t + phase) + 0.064 * Math.sin(19 * t - phase);
    const shoulder = fork ? 0.0 : 1 - join.smooth(d, 0.0, foot + p.radius * 1.2);
    const w = width * taper * swell * (1 + 0.59 * shoulder) * (i > 0 ? 1 : fork ? 0.38 : 0.51);
    const crest = low ? 0.25 + 0.065 * Math.sin(13 * t + phase) : 0.94 + 0.16 * Math.sin(8 * t + phase);
    return { pt: add(add(base, mul(dir, d)), mul(side, length * bend)), w,
      h: w * (crest + shoulder * (low ? 0.13 : 1.38)) * (1 - 0.99 * join.smooth(t, 0.54, 1.0)) };
  });
  const distances = cumsum([0.0, ...sections.slice(1).map((s, i) => m.norm(sub(s.pt, sections[i].pt)))]);
  const paper = ['paper', 'scroll'].includes(p.barkType);
  const rings = sections.map((s, i) => {
    const prev = sections[Math.max(0, i - 1)], next = sections[Math.min(rows, i + 1)];
    const delta = sub(next.pt, prev.pt), slope = (prev.h - next.h) / m.norm(delta), tangent = m.unit(delta);
    const earth = (fork ? 1.0 : join.smooth((distances[i] - foot) / p.radius, -0.3, 1.9)) * (paper ? 0.82 : 0.23);
    return { tangent, across: v.cross(tangent, m.UP), slope, c: [1 - 0.88 * earth, 1 - earth, 1 - 1.065 * earth] };
  });
  const pts = [];
  sections.forEach((s, i) => {
    for (let j = 0; j <= sides; j++) {
      const u = rings[i], t = i / rows, a = (2 * Math.PI * j) / sides;
      const rise = Math.max(0.0, -Math.cos(a)), ridge = 1 + 0.046 * Math.sin(5 * a + t * 5 + phase) + 0.034 * Math.cos(3 * a - t * 8);
      const pos = add(add(s.pt, mul(u.across, -Math.sin(a) * s.w * ridge)), mul(m.UP, s.h * rise * ridge));
      const normal = m.unit(add(mul(u.across, -Math.sin(a) * s.h), mul(add(m.UP, mul(u.tangent, u.slope * rise)), -Math.cos(a) * s.w)));
      const q = m.vertex(pos, normal, mul(u.c, (0.24 + 0.65 * rise) * (1 - 0.36 * t)), j / sides + phase, distances[i] / p.barkScale + phase);
      pts.push(!fork && distances[i] < foot + p.radius ? blend(p, trunk, q, angle) : q);
    }
  });
  return { sections, extent: Math.max(...sections.map((q) => m.norm(q.pt) + q.w)), rows, sides, level: fork ? 2 : 1, extra: 0, pts,
    radius: width, path: sections.map((s) => s.pt), parent: -1, fraction: 0.0 };
}
export function grow(p, trunk, b) {
  const i = b.root, r = p.radius;
  const diff = sub(b.axis[b.axis.length - 1], b.axis[0]);
  const d = [diff[0], 0.0, diff[2]];
  const dir = m.unit(d);
  const rays = [];
  for (let s = 0; s <= trunk.sides - 1; s++) {
    const pt = trunk.pts[s].p, radius = m.norm(pt), alignment = v.dot(dir, pt) / radius;
    if (alignment >= 0.97) rays.push({ score: radius + r * 5 * (alignment - 1), radius, dir: mul(pt, 1 / radius) });
  }
  const rim = rays.reduce((a, c) => (c.score > a.score ? c : a), { score: -1.0, radius: r, dir });
  const start = Math.min(r * 0.38, rim.radius * 0.35), foot = rim.radius - start;
  const low = i % 3 === Math.trunc(Math.floor(rng.draw(bxor(p.seed, 0x221b1097), Math.trunc(i / 3)) * 3));
  const seed = bxor(p.seed, 0x4f1bbcdd), k = i * 6;
  const major = i % 2 === 0;
  const reach = major ? 0.86 + 1.09 * rng.draw(seed, k) : 0.07 + 0.71 * rng.draw(seed, k);
  const load = Math.min(4.8, Math.max(1.0, m.norm(d) / r));
  const length = foot + r * load * ((0.05 + rng.draw(seed, k + 1) * 0.17) * Math.min(1.0, p.flare) + p.surfaceRoots * reach);
  const width = r * (major ? 0.51 : 0.37) * (0.86 + rng.draw(seed, k + 2) * 0.28) * (0.89 + 0.17 * p.flare);
  const root = trace(p, trunk, seed, k + 3, mul(rim.dir, start), rim.dir, length, width, low, foot, false);
  if (!(major && p.surfaceRoots > 0)) return [root];
  const s = bxor(p.seed, 0x2c359b1), j = Math.trunc(i / 2) * 6, mid = Math.trunc(root.rows / 2);
  const angle = (rng.draw(s, j) < 0.5 ? 1 : -1) * (0.43 + rng.draw(s, j + 1) * 0.58);
  const branch = m.rotate(m.unit(sub(root.path[mid + 1], root.path[mid - 1])), m.UP, angle);
  const span = length * (0.23 + 0.245 * rng.draw(s, j + 2)) * (0.15 + 0.85 * p.surfaceRoots);
  return [root, trace(p, trunk, s, j + 3, root.path[mid], branch, span, root.sections[mid].w * 0.73 * Math.sqrt(p.surfaceRoots), low, 0, true)];
}
