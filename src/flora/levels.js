// Port of flora/levels.ls. Decimate along the generating grid. Never
// decimate across a component boundary. Carry the end rings and the organ
// midline at every mesh level.
import * as grid from '../plant/grid_distance.js';
import { sum, max, cumsum, fill, idiv, startsWith } from '../lambda/core.js';

const samples = (n, level, minimum) => grid.samples(n, grid.budget(level, true), minimum);
function coordinates(tile, rows, cols, ys, xs) {
  const out = [];
  for (const i of ys)
    for (const j of xs) out.push(((tile % 2) + 0.03125 + (0.9375 * j) / cols) * 0.5, (idiv(tile, 2) + 0.03125 + (0.9375 * i) / rows) * 0.5);
  return out;
}
const span = (a, b) => {
  const out = [];
  for (let i = a; i <= b; i++) out.push(i);
  return out;
};
// Rank longitudinal changes on both margins and the midrib. At each
// decimation interval move the interior sample towards the largest chord
// error or crease. Fixed boundary samples include the insertion and tip.
function curvature(m, k, w) {
  const i = 3 * k, d = 3 * w;
  let bend = 0, turn = 0;
  for (let j = i; j <= i + 2; j++) {
    const b = m.positions[j - d] + m.positions[j + d] - 2 * m.positions[j];
    const t = m.normals[j - d] - m.normals[j + d];
    bend += b * b;
    turn += t * t;
  }
  return bend * (1 + turn);
}
function adapt(m, start, w, ys) {
  const end = ys.length - 1;
  return ys.map((y, i) => {
    if (i === 0 || i === end) return y;
    const lo = idiv(y + ys[i - 1], 2) + 1, hi = idiv(y + ys[i + 1], 2);
    const scores = [];
    for (let j = lo; j <= hi; j++) {
      const base = start + j * w;
      scores.push(sum([0, idiv(w, 2), w - 1].map((x) => curvature(m, base + x, w))) / (1 + Math.abs(j - y)));
    }
    const best = max(scores);
    if (best <= 1e-20) return y;
    return lo + scores.findIndex((v) => v === best);
  });
}
function strip(m, p, start, first, level, tile, small, blade, spine) {
  const rows = p[0], cols = p[1], closed = p[2] === 1, sweep = p[2] === 2;
  const w = closed ? cols : cols + 1;
  if (rows === 0)
    return {
      rows: 0, ids: span(0, p[3] - 1).map((i) => start + i), indices: m.indices.slice(first, first + p[4]).map((x) => x - start),
      uvs: fill(2 * p[3], 0.001),
    };
  // Tiny repeated leaflets can retain their central fold with just two
  // transverse spans. Keep more samples for fleshy blades and thick tubes.
  const fine = small && level === 2 && !blade;
  // For a shared botanical template, instance count says nothing about
  // projected size. Retain blade margins, rib crests and the crown rings.
  const defaults = level === 0 ? null : m.samples?.[level - 1] ?? null;
  const rule = sweep && defaults?.wire != null ? defaults.wire : closed && cols <= 12 && defaults?.bead != null ? defaults.bead : defaults;
  // A flowering sweep may carry insertion and curvature samples after the
  // five standard patch fields. Use the original rows at L0.
  const lines = level > 0 && sweep && p.length > 5 ? p[5] : rule != null ? (rule.crown ? [...samples(rows - 3, level, rule.y), rows - 2, rows - 1, rows] : samples(rows, level, rule.y))
    : fine && sweep && rows === 2 && spine ? [0, rows] : fine && !closed && rows > 2 ? [0, idiv(rows, 2), rows]
    : samples(rows, level, blade ? (level === 1 ? 9 : 6) : sweep ? 3 : level === 1 ? 6 : 3);
  const ys = level > 0 && blade && rows > 10 ? adapt(m, start, w, lines) : lines;
  // Sample every ridge and valley. Arbitrary steps can skip several
  // consecutive spine insertions along a twisted barrel.
  const xs = rule != null ? (rule.ribs != null ? span(0, 2 * rule.ribs).map((i) => 3 * i) : samples(cols, level, rule.x))
    : m.ribs != null && level > 0 ? span(0, 2 * m.ribs).map((i) => 3 * i)
    : fine && !closed && cols > 3 ? (sweep ? [0, idiv(cols, 3), idiv(2 * cols, 3), cols] : [0, idiv(cols, 2), cols])
    : samples(cols, level, sweep || closed ? (level === 1 ? 6 : 4) : blade ? 4 : 2);
  const h = ys.length - 1, l = xs.length - 1;
  const ids = [];
  for (const i of ys) for (const j of xs) ids.push(start + i * w + (closed ? j % cols : j));
  const uvs = coordinates(tile, rows, cols, ys, xs);
  const indices = [];
  for (let i = 0; i <= h - 1; i++)
    for (let j = 0; j <= l - 1; j++) {
      const k = i * (l + 1) + j, b = k + l + 1;
      if (sweep) indices.push(k, k + 1, b, b, k + 1, b + 1);
      else indices.push(k, b, k + 1, k + 1, b, b + 1);
    }
  return { ids, indices, uvs, rows: h, cols: l, sweep, closed };
}
// Widen the sampled cross section of a rolled ray about its centre. Leave
// the receptacle and disc (closed grids) unmodified.
function profile_positions(m, strips, factor) {
  return strips.flatMap((s) => {
    if (s.closed || s.rows === 0) return triples(m.positions, s.ids);
    const out = [];
    const n = s.cols + 1;
    for (let i = 0; i <= s.rows; i++) {
      const start = i * n;
      const row = triples(m.positions, s.ids.slice(start, start + n));
      const center = [0, 1, 2].map((c) => sum(span(0, s.cols).map((j) => row[j * 3 + c])) / n);
      row.forEach((v, k) => out.push(v * factor + center[k % 3] * (1.0 - factor)));
    }
    return out;
  });
}
function triples(values, ids) {
  const out = new Array(ids.length * 3);
  ids.forEach((i, n) => {
    const k = i * 3;
    out[3 * n] = values[k];
    out[3 * n + 1] = values[k + 1];
    out[3 * n + 2] = values[k + 2];
  });
  return out;
}
export function mesh(m, level, tile, kind = '', instances = 1, native = false) {
  const ps = m.patches;
  if (ps == null || ps.length === 0) return m;
  const vertices = cumsum([0, ...ps.map((p) => p[3])]);
  const faces = cumsum([0, ...ps.map((p) => p[4])]);
  if (vertices[ps.length] * 3 !== m.positions.length || faces[ps.length] !== m.indices.length) return m;
  // Open grids and sweeps already have the level-zero vertex order and
  // winding. Only wrapped grids need extra vertices along their UV seam.
  if (level === 0 && !native && m.bodyFaces == null && ps.every((p) => p[2] !== 1))
    return {
      positions: m.positions, normals: m.normals, colors: m.colors, indices: m.indices,
      uvs: ps.flatMap((p) => (p[0] === 0 ? fill(2 * p[3], 0.001) : coordinates(tile, p[0], p[1], span(0, p[0]), span(0, p[1])))),
    };
  // Thin awns by count. Keep the tips of every radial spine and
  // simplify their tubes instead so the outer silhouette stays intact.
  const tuft = startsWith(kind, 'tuft') || kind === 'tassel';
  const spine = startsWith(kind, 'areole');
  const step = !tuft || level === 0 ? 1 : level === 1 ? 5 : 13;
  const small = instances > 45 || ps.length > 80 || tuft || spine;
  const petal = tile === 1 || (tile === 2 && (startsWith(kind, 'flower') || startsWith(kind, 'bell')));
  const blade = (tile === 0 || petal) && ps.length < 25 && !tuft && (tile === 0 || instances <= 45);
  // A support with only three sides loses as much as half its
  // apparent width edge-on. Its tube also carries insertion rings.
  const detail = m.samples == null && (kind === 'stem' || startsWith(kind, 'receptacle') || (blade && ((tile === 0 && ps[0][1] >= 18) || (petal && instances <= 24)))) && level === 2 ? 1 : level;
  // A mounted fruit has a body followed by a separate stalk. Preserve
  // the insertion rings exactly, and recompute its triangle boundary.
  let boundary = null;
  if (m.bodyFaces != null) {
    const at = faces.findIndex((off) => off === 3 * m.bodyFaces);
    boundary = at < 0 ? null : at;
  }
  const sampled = [];
  ps.forEach((p, i) => {
    if (i === 0 || (i - 1) % step === 0)
      sampled.push(strip(m, p, vertices[i], faces[i], boundary != null && i >= boundary ? 0 : detail, tile, small, blade, spine));
  });
  // Plant expects one winding and a duplicated seam on all grids.
  const strips = !native ? sampled : sampled.filter((s) => s.rows > 0);
  const ids = [];
  for (const s of strips) {
    if (!native || s.sweep) ids.push(...s.ids);
    else for (let i = 0; i <= s.rows; i++) for (let j = 0; j <= s.cols; j++) ids.push(s.ids[i * (s.cols + 1) + s.cols - j]);
  }
  const factor = level > 0 ? m.samples?.[level - 1]?.width ?? null : null;
  const offsets = cumsum([0, ...strips.map((s) => s.ids.length)]);
  const out = {};
  if (native) out.patchGrids = strips.flatMap((s, i) => [s.rows, s.cols, 67 + (s.closed || s.sweep ? 8192 : 0) + (spine && i > 0 ? 4096 : 0)]);
  if (boundary != null) out.bodyFaces = sum(strips.filter((s, i) => i < boundary).map((s) => idiv(s.indices.length, 3)));
  out.positions = factor == null || native ? triples(m.positions, ids) : profile_positions(m, strips, factor);
  out.normals = triples(m.normals, ids);
  out.colors = triples(m.colors, ids);
  out.indices = strips.flatMap((s, i) => s.indices.map((x) => x + offsets[i]));
  out.uvs = strips.flatMap((s) => s.uvs);
  return out;
}
export const triangles = (groups) => sum(groups.map((g) => idiv(g.mesh.indices.length, 3) * g.matrices.length));
// Errors and projected height are measured from the same canonical bounds.
export function select(errors, pixels_per_unit, current, tolerance = 1.0) {
  const choices = [];
  errors.forEach((e, i) => {
    if (e * pixels_per_unit <= tolerance * (i > current ? 0.8 : 1.2)) choices.push(i);
  });
  return max([0, ...choices]);
}
