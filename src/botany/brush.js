// Port of botany/brush.ls: TreeGen nature/brush.js. Build regular patches
// before scaling the whole plant. Normal generation happens after lean and
// spread have been applied.
import * as m from './mesh.js';
import * as v from '../lambda/scene/camera.js';
import * as rng from './random.js';
import * as organs from './organs.js';
import { add, sub, mul, or, cumsum, min, max } from '../lambda/core.js';

// Bits 15–20 encode a rib count. The two high bits select distance behaviour.
export const KEEP_WIDTH = 2097152;
export const CLOSE_ONLY = 4194304;
export const TAU = 2 * Math.PI;
const f = Math.fround;

export const settings = (recipe, sp) => ({
  ...recipe,
  m: sp.specimen,
  close: recipe.detail === 'closeup',
  phase: rng.draw(recipe.seed, 0) * TAU,
  base: m.linear(recipe.leaf),
  accent: m.linear(recipe.tips),
});
export const draw = (p, k) => rng.draw(p.seed, k);
export const signed = (p, k) => rng.signed(p.seed, k);
export const varied = (p, k, c, amount = 0.28) => mul(c, 1 + signed(p, k) * p.variation * amount);
export const mix = (a, b, t) => add(a, mul(sub(b, a), t));

export function grid(rows, cols, tile, samples, opts) {
  const flags =
    or(opts.minRows, 1) * 64 + or(opts.minCols, 1) + (opts.fine ? 4096 : 0) + (opts.wrap ? 8192 : 0) +
    (opts.flutter ? 16384 : 0) + (opts.keepWidth ? KEEP_WIDTH : 0) + (opts.closeOnly ? CLOSE_ONLY : 0);
  return {
    rows, cols, flags, wrap: opts.wrap, organ: opts.organ, blade: opts.blade, support: opts.support,
    points: samples.map((q, i) => ({
      p: q[0].map(f),
      c: q[1],
      uv: [
        ((tile % 2) + 0.024 + 0.952 * ((i % (cols + 1)) / cols)) / 2,
        (Math.trunc(tile / 2) + 0.024 + 0.952 * (Math.trunc(i / (cols + 1)) / rows)) / 2,
      ],
    })),
  };
}
export function patch(rows, cols, tile, sample, opts = {}) {
  const samples = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) samples.push(sample(opts.wrap && i === cols ? 0.0 : i / cols, j / rows, j, i));
  return grid(rows, cols, tile, samples, opts);
}

// Parallel transport keeps consecutive rings aligned through elbows.
const transported = (prev, axis) =>
  prev == null || Math.abs(v.dot(axis, prev)) > 0.998 ? m.around(axis).u : m.unit(sub(prev, mul(axis, v.dot(axis, prev))));
function tangent(path, t) {
  const d = m.unit(sub(path(Math.min(1.0, t + 0.001)), path(Math.max(0.0, t - 0.001))));
  return v.dot(d, d) < 0.1 ? m.UP : d;
}
export function sweep(p, path, radius, c, opts = {}) {
  const rows = or(opts.rows, 6), cols = or(opts.cols, p.close ? 10 : 7);
  const axes = [];
  for (let j = 0; j <= rows; j++) axes.push(tangent(path, j / rows));
  const sides = [];
  for (const d of axes) sides.push(transported(sides.length === 0 ? null : sides[sides.length - 1], d));
  const points = [];
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const center = path(t);
    const axis = axes[j], side = sides[j];
    const other = v.cross(axis, side);
    const r = typeof radius === 'number' ? radius : radius(t);
    for (let i = 0; i <= cols; i++) {
      const a = ((i % cols) / cols) * TAU;
      const pt = add(add(center, mul(side, Math.cos(a) * r)), mul(other, Math.sin(a) * r));
      const point = opts.sculpt == null ? pt : opts.sculpt(pt, center, t, a, axis, side, other);
      points.push([point, opts.paint == null ? mul(c, 0.78 + 0.26 * t) : opts.paint(t, a, c, point)]);
    }
  }
  return grid(rows, cols, or(opts.tile, 0), points, { minRows: 2, minCols: 3, ...opts, wrap: true });
}
export const stem = (p, a, b, r, s, c, opts = {}) =>
  sweep(p, (t) => mix(a, b, t), (t) => r + (s - r) * t, c, { rows: 1, cols: p.close ? 7 : 5, minRows: 1, ...opts });

export function blade(p, k, at, direction, size, rise, width, c, opts = {}) {
  const rows = or(opts.rows, p.close ? 12 : 7), cols = or(opts.cols, p.close ? 6 : 4);
  const d = typeof direction === 'number' ? m.radial(direction) : direction;
  const axis = or(opts.axis, m.UP), side = m.unit(v.cross(d, axis));
  const n = m.unit(v.cross(side, d));
  const tint = varied(p, k, c, 0.2);
  const arch = opts.arch == null ? 0.1 * size : opts.arch;
  const fold = opts.fold == null ? 0.18 : opts.fold;
  const power = opts.power == null ? 0.72 : opts.power;
  const twist = or(opts.twist, 0.0), curve = or(opts.curve, 0.0), flare = or(opts.flare, 0.0), ripple = or(opts.ripple, 0.0);
  const points = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const t = j / rows, angle = t * twist;
      const mid = opts.mid != null ? opts.mid(t) : add(add(add(at, mul(d, size * t)), mul(axis, rise * t + arch * 4 * t * (1 - t))), mul(side, curve * t * t));
      const span = width * (0.012 + max(0.0, Math.sin(Math.PI * t)) ** power * (1 + flare * (t - 0.5)));
      const x = (i / cols) * 2 - 1, b = Math.abs(x);
      const w = opts.edge == null ? span : span * opts.edge(t, x);
      const pt = add(add(mid, mul(side, x * w * Math.cos(angle))), mul(n, w * (fold * x * x + x * Math.sin(angle) + ripple * Math.sin(17 * t + 5 * x) * b)));
      const col = mul(tint, (0.59 + 0.54 * Math.sqrt(t)) * (1 - 0.095 * b + 0.05 * Math.cos(7 * x + 6 * t)));
      points.push([pt, opts.paint == null ? col : opts.paint(t, x, col)]);
    }
  return grid(rows, cols, opts.tile == null ? 1 : opts.tile, points, { minRows: 3, minCols: 2, blade: true, ...opts });
}

function weld(g, b) {
  const a = b.normals;
  const width = g.cols + 1;
  const seam = [];
  for (let j = 0; j <= g.rows; j++) {
    const k = j * width * 3, z = k + 3 * g.cols;
    seam.push(m.unit([0, 1, 2].map((i) => f(a[k + i]) + f(a[z + i]))));
  }
  const normals = [];
  for (let j = 0; j <= g.rows; j++) {
    const k = j * width * 3;
    normals.push(...seam[j]);
    for (let i = k + 3; i < k + 3 * g.cols; i++) normals.push(a[i]);
    normals.push(...seam[j]);
  }
  return { ...b, normals };
}
function transformed(g, origin, scale, height, lean) {
  const points = g.points.map((q) => {
    const d = sub(q.p, origin);
    const y = d[1] * height;
    return { p: [f(d[0] * scale + y * lean), f(y), f(d[2] * scale)], uv: q.uv, c: q.c };
  });
  const b = m.surface(points, g.rows, g.cols);
  return g.wrap ? weld(g, b) : b;
}
// A flower or fruit can span multiple grids. A reduced mesh retains its
// source grid numbers so the ranges can be recomputed after thinning.
export const tagged = (parts, role, origin, style, traits = {}) =>
  parts.map((g, i) => ({ ...g, organ: { role, origin, style, part: i, grids: parts.length, ...traits } }));
export function ranges(grids) {
  const starts = cumsum([0, ...grids.map((g) => 6 * g.rows * g.cols)]);
  const out = [];
  grids.forEach((g, i) => {
    if (g.organ == null || g.organ.part !== 0) return;
    const a = g.organ;
    const end = i + a.grids;
    out.push({
      role: a.role, origin: a.origin, style: a.style,
      ...(a.sex == null ? {} : { sex: a.sex, maturity: a.maturity, site: a.site, flowers: or(a.flowers, 1) }),
      owner: organs.owner(a), firstGrid: i, grids: end - i,
      firstIndex: starts[i], indices: starts[end] - starts[i],
    });
  });
  return out;
}
export function frame(p, grids) {
  const coords = [0, 1, 2].map((k) => grids.flatMap((g) => g.points.map((q) => q.p[k])));
  const center = coords.map((a) => (min(a) + max(a)) / 2);
  const bottom = min(coords[1]);
  const origin = p.mount ? m.ZERO : [center[0], bottom, center[2]];
  const height = p.height / (max(coords[1]) - bottom);
  const scale = height * p.spread * (p.variant === 'compact' ? 0.67 : p.variant === 'spreading' ? 1.42 : 1.0);
  return { origin, scale, height };
}
export function finish(p, grids, bounds = null) {
  const fr = bounds == null ? frame(p, grids) : bounds;
  const meshes = grids.map((g) => transformed(g, fr.origin, fr.scale, fr.height, p.lean));
  return {
    wood: m.EMPTY, foliage: m.merge(meshes), method: 'nature', leaves: grids.length,
    structure: { patchGrids: grids.flatMap((g) => [g.rows, g.cols, g.flags]), produce: ranges(grids) },
  };
}

export function bead(p, at, width, height, c, opts = {}) {
  const axis = or(opts.axis, m.UP);
  const angle = or(opts.angle, 0.0), depth = or(opts.depth, 1.0);
  const basis = m.around(axis);
  const east = m.direction(basis, angle), north = m.direction(basis, angle + Math.PI / 2);
  const rows = or(opts.rows, p.close ? 7 : 5), cols = or(opts.cols, p.close ? 11 : 8);
  const points = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const t = j / rows, a = ((i % cols) / cols) * TAU;
      const lat = Math.PI * (t - 0.5), z = Math.sin(lat);
      const r = width * max(0.004, Math.cos(lat)) * (opts.shape == null ? 1 : opts.shape(z, a));
      const pt = add(add(add(at, mul(axis, height * z)), mul(east, Math.cos(a) * r)), mul(north, Math.sin(a) * r * depth));
      points.push([pt, opts.paint == null ? mul(c, 0.79 + 0.31 * t) : opts.paint(t, a, c, pt)]);
    }
  return grid(rows, cols, opts.tile != null ? opts.tile : 3, points, { minRows: 2, minCols: 4, ...opts, wrap: true });
}
