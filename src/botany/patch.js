// Port of botany/patch.ls: TreeGen plants/surfaces.js and the curved
// internodes in crop-geometry.js. Plant2 and Flora use the same
// tessellation and growth frame on a crop.
import * as m from './mesh.js';
import * as rng from './random.js';
import * as v from '../lambda/scene/camera.js';
import { add, sub, mul, max, sum } from '../lambda/core.js';

export const TURN = 2.39996323;
const q = Math.fround;
export const radial = (a) => [-Math.sin(a), 0.0, -Math.cos(a)];
export const vary = (p, k, amount = 0.24) => 1 + rng.signed(p.seed, k) * p.variation * amount;
export const mix = (a, b, t) => add(a, mul(sub(b, a), t));
export const at = (a, d, r, h = 0.0) => add(add(a, mul(d, r)), mul(m.UP, h));
export function vertex(p, point, c, panel, u, t) {
  const pos = mul(point, p.height);
  const y = q(pos[1]) * (p.young ? 0.69 : 1.0);
  return {
    projection: p.projection,
    p: p.projection ? point : [q(q(pos[0]) * p.ratio + p.lean * y), q(y), q(q(pos[2]) * p.ratio)],
    c,
    uv: [0.51375 + (panel % 2) * 0.25 + 0.2225 * u, 0.51375 + Math.trunc(panel / 2) * 0.25 + 0.2225 * t],
  };
}
export function tube(p, base, tip, r, r1, col, sides = 6) {
  const basis = m.around(m.unit(sub(tip, base)));
  const points = [];
  for (let j = 0; j <= 1; j++)
    for (let i = 0; i <= sides; i++) {
      const dir = m.direction(basis, (i * 2 * Math.PI) / sides);
      points.push(vertex(p, j === 0 ? add(base, mul(dir, r)) : add(tip, mul(dir, r1)), mul(col, j === 0 ? 0.91 : 1.08), 0, i / sides, j));
    }
  return m.surface(points, 1, sides);
}
export const curve = (base, tip, bow = 0.03, side = m.UP) => ({ base, delta: sub(tip, base), bow, side });
export const point = (path, t) => add(add(path.base, mul(path.delta, t)), mul(path.side, 4 * path.bow * t * (1 - t)));
export function stem(p, path, r, r1, col, n = 5) {
  const out = [];
  for (let i = 1; i <= n; i++)
    out.push(tube(p, point(path, (i - 1) / n), point(path, i / n), r + ((r1 - r) * (i - 1)) / n, r + ((r1 - r) * i) / n, col));
  return out;
}
export function bead(p, center, axis, width, height, col, cols = 7, rows = 4) {
  const basis = m.around(axis);
  const points = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const a = Math.PI * ((j + 0.016) / (rows + 0.032) - 0.5);
      const base = add(center, mul(axis, Math.sin(a) * height));
      const pos = add(base, mul(m.direction(basis, (2 * Math.PI * i) / cols), width * Math.cos(a)));
      points.push(vertex(p, pos, mul(col, 0.74 + (0.4 * j) / rows), 3, i / cols, j / rows));
    }
  return m.surface(points, rows, cols);
}
export function blade(p, base, axis, d, size, width, rise, arch, col, opts = {}) {
  const side = m.unit(v.cross(d, axis));
  const o = { panel: 0, shape: 0.72, fold: 0.18, flare: 0.0, ripple: 0.0, rows: 8, cols: 4, phase: 0.0, torsion: 0.0, ...opts };
  const points = [];
  for (let j = 0; j <= o.rows; j++) {
    const t = j / o.rows, twist = o.torsion * t * t;
    const edge = o.teeth > 0 ? 1 - 0.16 * (1 - (o.teeth * t - Math.floor(o.teeth * t))) : 1.0;
    const half = width * (0.022 + max(0.0, Math.sin(Math.PI * t)) ** o.shape * (1 + o.flare * (t - 0.5))) * edge;
    const mid = add(add(base, mul(d, size * t)), mul(axis, rise * t + arch * 4 * t * (1 - t)));
    for (let i = 0; i <= o.cols; i++) {
      const x = (i / o.cols) * 2 - 1;
      const lift = o.fold * x * x + o.ripple * (Math.sin(12 * t + o.phase + 6 * x) + 0.41 * Math.sin(27 * t + 13 * x)) * t;
      const pos = add(add(mid, mul(side, x * half * Math.cos(twist))), mul(axis, half * (lift + x * Math.sin(twist))));
      const light = (0.65 + 0.48 * Math.sqrt(t)) * (1 - 0.11 * Math.abs(x) + 0.045 * Math.sin(x * 12 + o.phase + t * 6));
      const tint =
        o.fleck != null
          ? mul(mix(mul(col, light), o.fleck, max(0.0, 1 - 1.76 * t)),
              t < 0.45 && Math.sin(57 * x + Math.cos(19 * t)) > 0.75 && Math.cos(48 * t + o.phase) > 0.35 ? 0.29 : 1.0)
          : mul(col, light);
      points.push(vertex(p, o.notch > 0 ? sub(pos, mul(d, size * o.notch * t ** 6 * (1 - x * x))) : pos,
        mul(tint, o.panel === 1 && o.notch > 0 && t > 0.86 && Math.abs(x) < 0.45 ? 0.46 : 1.0), o.panel, i / o.cols, t));
    }
  }
  return m.surface(points, o.rows, o.cols);
}
export const leaf = (p, k, base, d, size, width, rise, arch, opts = {}, col = null) =>
  blade(p, base, m.UP, d, size, width, rise, arch, mul(col ?? p.green, vary(p, k, 0.36)), { fold: 0.24, ripple: 0.08, ...opts });

// Ranges refer to the original draw buffer, including all subparts of one
// organ. Mark only the first mesh of a contiguous set of parts.
export const tagged = (parts, role, origin, style, sex = null) => [
  { ...parts[0], organ: { role, origin, style, ...(sex == null ? {} : { sex }), indices: sum(parts.map((b) => b.indices.length)) } },
  ...parts.slice(1),
];
