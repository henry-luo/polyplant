// Port of home_flora/geometry.ls. Y up, millimetres. Matrices use the same
// column order in Scene and glTF.
import * as batch from './mesh_batch.js';
import * as v from '../lambda/scene/camera.js';
import * as prim from '../lambda/procart/primitive.js';
import { add, sub, mul, div, pow, sum, min, range } from '../lambda/core.js';

export const TAU = 2.0 * Math.PI;
export function random(k) {
  const n = Math.sin(k * 12.9898 + 78.233) * 43758.5453;
  return n - Math.floor(n);
}
export const radial = (a, r, y) => [r * Math.sin(a), y, r * Math.cos(a)];
export function pose(p, a, tilt = 0.0, sx = 1.0, sy = 1.0, sz = 1.0) {
  const c = Math.cos(a), s = Math.sin(a), h = Math.cos(tilt), t = Math.sin(tilt);
  return [c * sx, 0.0, -s * sx, 0.0, -s * t * sy, h * sy, -c * t * sy, 0.0, s * h * sz, t * sz, c * h * sz, 0.0, p[0], p[1], p[2], 1.0];
}
export const vertex = (p, rgb) => ({ p, c: rgb });
// Retain strip boundaries for distance sampling through nested merges.
// Each patch stores its own vertex and index counts in source order.
// PolyPlant always runs as Flora v2, so the patch table is kept.
const KEEP = true;
export function merge(parts) {
  const buffer = prim.merge(parts);
  if (!KEEP) return buffer;
  const patches = [];
  for (const b of parts) {
    if (b.patches != null) for (const q of b.patches) patches.push(q);
    else patches.push([0, 0, 0, Math.trunc(b.positions.length / 3), b.indices.length]);
  }
  return { ...buffer, patches };
}
const strip = (rows, cols, kind) =>
  KEEP ? { patches: [[rows, cols, kind, (rows + 1) * (kind === 1 ? cols : cols + 1), rows * cols * 6]] } : {};
function normal(a, b) {
  const n = v.cross(a, b);
  return mul(n, 1.0 / Math.sqrt(v.dot(n, n) + 1e-24));
}
// A longitudinal row and a transverse column. Wrap tubes without a seam.
export function grid(rows, cols, closed, points) {
  const w = closed ? cols : cols + 1;
  const normals = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= w - 1; j++) {
      const k = i * w + j;
      const left = j > 0 ? k - 1 : closed ? k + w - 1 : k;
      const right = j < w - 1 ? k + 1 : closed ? k - w + 1 : k;
      const a = i === 0 ? k : k - w, b = i === rows ? k : k + w;
      const n = normal(v.subtract(points[b].p, points[a].p), v.subtract(points[right].p, points[left].p));
      normals.push(n[0], n[1], n[2]);
    }
  const positions = [], colors = [], indices = [];
  for (const q of points) {
    positions.push(q.p[0], q.p[1], q.p[2]);
    colors.push(q.c[0], q.c[1], q.c[2]);
  }
  for (let i = 0; i <= rows - 1; i++)
    for (let j = 0; j <= cols - 1; j++) {
      const a = i * w + j, b = i * w + ((j + 1) % w);
      indices.push(a, a + w, b, b, a + w, b + w);
    }
  return { ...strip(rows, cols, closed ? 1 : 0), positions, colors, normals, indices };
}
export function tube(points, radii, n, color) {
  const b = prim.sweep(points, radii, n, false);
  const colors = [];
  for (let i = 1; i <= Math.trunc(b.positions.length / 3); i++) colors.push(color[0], color[1], color[2]);
  return { ...b, ...strip(points.length - 1, n, 2), colors };
}

// Scatter tapered trichomes over the actual triangles, including the silhouette.
function strand(mesh, i, length, width) {
  const tri = Math.trunc(random(i + 0.2) * Math.trunc(mesh.indices.length / 3)) * 3;
  const a = mesh.indices[tri] * 3, b = mesh.indices[tri + 1] * 3, c = mesh.indices[tri + 2] * 3;
  const u = random(i + 0.3), t = (1.0 - u) * random(i + 0.4);
  const p = [0, 1, 2].map((j) => mesh.positions[a + j] * u + mesh.positions[b + j] * t + mesh.positions[c + j] * (1.0 - u - t));
  const n = [0, 1, 2].map((j) => mesh.normals[a + j]);
  const side = radial(random(i + 0.5) * TAU, 1.0, random(i + 0.61) - 0.5);
  const tip = add(p, mul(add(n, mul(side, 0.52)), length * (0.24 + random(i + 0.6))));
  const col = [0, 1, 2].map((j) => 0.44 + mesh.colors[a + j] * 0.55);
  return { p: [...sub(p, mul(side, width)), ...add(p, mul(side, width)), ...tip], n: [...n, ...n, ...n], c: [...col, ...col, ...col] };
}
export function velvet(mesh, amount, length, width) {
  const hairs = range(1, amount).map((i) => strand(mesh, i, length, width));
  const down = {
    positions: hairs.flatMap((h) => h.p),
    normals: hairs.flatMap((h) => h.n),
    colors: hairs.flatMap((h) => h.c),
    indices: range(0, 3 * amount - 1),
  };
  return merge([mesh, down]);
}

// Consecutive stalks share one transfer. Keep sculpted wood and other
// individually modelled parts in their original order on either side.
export const stems = (before, paths, after = []) =>
  paths[0]?.sweep == null ? merge([...before, ...paths, ...after]) : { before, sweeps: paths.map((q) => q.sweep), after };
export function expand(stems) {
  const paths = stems.sweeps;
  const data = batch.query([batch.STALKS, paths.length, paths], true);
  if (data.length !== 6 || data[5].length !== 5 * paths.length) throw new Error('Incomplete stalk query');
  const mesh = {
    positions: data[0], normals: data[1], uvs: data[3], colors: data[2], indices: data[4],
    patches: range(0, paths.length - 1).map((i) => data[5].slice(5 * i, 5 * i + 5)),
  };
  return merge([...stems.before, mesh, ...stems.after]);
}
// Stalk rings follow a transported frame. Keep the pigment continuous at
// the duplicate seam vertex and lighten the ridges towards the growing tip.
export function stalk(points, radii, n, base, tip, defer = false) {
  if (defer) return { sweep: [points.length, n, base, tip, points, radii] };
  const b = prim.sweep(points, radii, n, false);
  const shade = range(0, n).map((j) => {
    const a = (TAU * j) / n;
    return 0.95 + 0.045 * Math.cos(3 * a) + 0.023 * Math.sin(a);
  });
  const colors = [];
  for (let i = 0; i <= points.length - 1; i++) {
    const u = i / (points.length - 1.0);
    const rgb = add(base, mul(sub(tip, base), u));
    for (let j = 0; j <= n; j++) colors.push(rgb[0] * shade[j], rgb[1] * shade[j], rgb[2] * shade[j]);
  }
  return { ...b, ...strip(points.length - 1, n, 2), colors };
}
export function cubic(a, b, c, d, t) {
  const u = 1.0 - t;
  return add(add(add(mul(a, u * u * u), mul(b, 3 * t * u * u)), mul(c, 3 * t * t * u)), mul(d, t * t * t));
}
// A thick spike can be wider than its last bend. Limit the tube to the
// local radius of curvature so the inside rings don't turn back on themselves.
export function bend_radius(points) {
  const legs = [];
  for (let i = 1; i <= points.length - 1; i++) {
    const w = sub(points[i], points[i - 1]), d = Math.sqrt(sum(mul(w, w)));
    legs.push({ dir: div(w, d), length: d });
  }
  const limits = [];
  for (let i = 1; i <= legs.length - 1; i++) {
    const a = legs[i - 1], b = legs[i];
    limits.push(min(a.length, b.length) / Math.sqrt(sum(pow(sub(b.dir, a.dir), 2)) + 1e-12));
  }
  return 0.8 * min(limits);
}
// Handle lengths are fractions of the chord, in either growing units or mm.
export function terminal_curve(base, tangent, pos, axis) {
  const reach = Math.sqrt(sum(pow(sub(pos, base), 2)));
  return { first: add(base, mul(tangent, 0.4 * reach)), last: sub(pos, mul(axis, 0.36 * reach)) };
}
export function branch_curve(root, end, axis, lift) {
  const delta = sub(end, root);
  const span = Math.sqrt(v.dot(delta, delta));
  return { first: add(add(root, mul(delta, 0.32)), [0.0, span * lift, 0.0]), last: sub(end, mul(axis, 0.39 * span)), span };
}
// A flower's local +Y is its growth axis. Match the final tangent and
// carry the flared last ring a little way into the receptacle.
export function pedicel(root, end, axis, r, color, steps, lift = 0.16, closed = false, defer = false) {
  const curve = branch_curve(root, end, axis, lift);
  const over = Math.min(0.065 * curve.span, 0.83 * r);
  // A narrow blade can pass straight through an open terminal ring.
  // Close a petiole across the insertion before the blade can pivot away.
  const pts = [
    ...range(0, steps - 1).map((i) => cubic(root, curve.first, curve.last, end, i / steps)),
    end,
    add(end, mul(axis, over)),
    ...(closed ? [add(end, mul(axis, over + 0.41 * r)), add(end, mul(axis, over + 0.68 * r))] : []),
  ];
  const radii = [
    ...range(0, steps).map((i) => {
      const u = i / steps;
      return r * (0.86 - 0.23 * u + 0.3 * (1 - u) ** 5.0 + 0.51 * u ** 7.0);
    }),
    1.17 * r,
    ...(closed ? [0.79 * r, 0.003 * r] : []),
  ];
  return stalk(pts, radii, steps < 6 ? 5 : 8, mul(color, 0.88), mul(color, 1.09), defer);
}
