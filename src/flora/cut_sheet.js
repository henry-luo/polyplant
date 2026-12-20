// Port of home_flora/cut_sheet.ls. A pierced blade can omit entire quads
// from its generating grid. Preserve every cut at every level, sampling the
// same boundaries on adjoining panels.
import * as grid from '../plant/grid_distance.js';
import { idiv, raise, error } from '../lambda/core.js';

function triples(src, ids) {
  const out = [];
  for (const id of ids) {
    const k = 3 * id;
    out.push(src[k], src[k + 1], src[k + 2]);
  }
  return out;
}
function segments(cuts, area) {
  const out = [];
  for (let i = 0; i <= cuts.length - 2; i++) {
    const a = cuts[i];
    out.push(grid.samples(cuts[i + 1] - a, area, 1).map((x) => x + a));
  }
  return out;
}
export function mesh(m, level, tile) {
  const plan = m.patches[0];
  const h = plan[0], w = plan[1], stride = w + 1;
  const faces = m.indices, n = idiv(faces.length, 6);
  if (m.patches.length !== 1 || plan[2] !== 0 || plan[3] !== (h + 1) * stride || n < 1 || faces.length !== 6 * n || m.positions.length !== 3 * plan[3])
    raise(error('Expected a single open sheet'));
  const active = new Set();
  for (let i = 0; i <= n - 1; i++) {
    const j = i * 6, k = faces[j];
    if (k < 0 || k >= h * stride || k % stride === w || (i > 0 && k <= faces[j - 6]) ||
      faces[j + 1] !== k + stride || faces[j + 2] !== k + 1 || faces[j + 3] !== k + 1 ||
      faces[j + 4] !== k + stride || faces[j + 5] !== k + stride + 1)
      raise(error('Invalid sheet quad'));
    active.add(k);
  }
  const mask = [];
  for (let i = 0; i <= h - 1; i++) {
    const row = [];
    for (let j = 0; j <= w - 1; j++) row.push(active.has(i * stride + j));
    mask.push(row);
  }
  const ys = [0];
  for (let i = 1; i <= h - 1; i++) if (mask[i].some((x, j) => x !== mask[i - 1][j])) ys.push(i);
  ys.push(h);
  const xs = [0];
  for (let j = 1; j <= w - 1; j++) if (mask.some((row) => row[j] !== row[j - 1])) xs.push(j);
  xs.push(w);
  const area = grid.budget(level, true);
  const rows = segments(ys, area);
  const cols = segments(xs, area);
  const parts = [];
  rows.forEach((y, r) => cols.forEach((x, c) => {
    if (mask[ys[r]][xs[c]]) parts.push({ ys: y, xs: x.slice().reverse() });
  }));
  // Reverse the transverse axis to match Plant's grid winding.
  const ids = [];
  for (const p of parts) for (const i of p.ys) for (const j of p.xs) ids.push(i * stride + j);
  return {
    positions: triples(m.positions, ids), normals: triples(m.normals, ids), colors: triples(m.colors, ids),
    uvs: ids.flatMap((k) => [((tile % 2) + 0.03125 + (0.9375 * (k % stride)) / w) * 0.5, (idiv(tile, 2) + 0.03125 + (0.9375 * idiv(k, stride)) / h) * 0.5]),
    patchGrids: parts.flatMap((p) => [p.ys.length - 1, p.xs.length - 1, 67]),
  };
}
