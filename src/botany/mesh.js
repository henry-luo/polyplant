// Port of botany/mesh.ls. Shared local-space vertex operations. RGB stays
// linear until scene submission.
import * as v from '../lambda/scene/camera.js';
import * as prim from '../lambda/procart/primitive.js';
import { add, sub, mul } from '../lambda/core.js';

export const UP = [0.0, 1.0, 0.0];
export const ZERO = [0.0, 0.0, 0.0];
export const TURN = Math.PI * (3.0 - Math.sqrt(5.0));
export const EMPTY = { positions: [], normals: [], colors: [], uvs: [], indices: [] };
export const norm = (a) => Math.sqrt(v.dot(a, a));
const f32 = Math.fround;

// Positions on a growth axis are measured in segment units, before
// tessellating the wood or placing the organs on a flowering shoot.
export function at(points, t) {
  const s = t * (points.length - 1);
  const k = Math.min(points.length - 2, Math.trunc(Math.floor(s)));
  return add(points[k], mul(sub(points[k + 1], points[k]), s - k));
}
export function unit(a) {
  const d = norm(a);
  return d === 0 ? ZERO : mul(a, 1.0 / d);
}
export const radial = (a, r = 1.0, y = 0.0) => [Math.cos(a) * r, y, Math.sin(a) * r];
export function around(axis) {
  const u = unit(v.cross(axis, Math.abs(axis[0]) < 0.9 ? [1.0, 0.0, 0.0] : UP));
  return { u, v: v.cross(axis, u) };
}
export const direction = (basis, a) => add(mul(basis.u, Math.cos(a)), mul(basis.v, Math.sin(a)));
export function rotate(x, n, a) {
  const c = Math.cos(a);
  return add(add(mul(x, c), mul(v.cross(n, x), Math.sin(a))), mul(n, v.dot(n, x) * (1.0 - c)));
}
// "#rrggbb" (or #rgb) to linear RGB.
export function linear(hex) {
  const rgba = parseHex(hex);
  return [0, 1, 2].map((i) => {
    const x = rgba[i];
    return x < 0.04045 ? x * 0.0773993808 : (x * 0.9478672986 + 0.0521327014) ** 2.4;
  });
}
// Lambda color.try_parse for hex strings: channels in [0, 1].
export function parseHex(value) {
  if (Array.isArray(value)) return value;
  const text = String(value).toLowerCase();
  const short = text.length <= 5;
  const step = short ? 1 : 2;
  const byte = (o) => {
    const a = parseInt(text[o], 16);
    return (short ? a * 17 : a * 16 + parseInt(text[o + 1], 16)) / 255.0;
  };
  const alpha = text.length === 5 || text.length === 9 ? byte(1 + 3 * step) : 1.0;
  return [byte(1), byte(1 + step), byte(1 + 2 * step), alpha];
}
export const merge = (parts) => (parts.length === 0 ? EMPTY : prim.merge(parts));
export const vertex = (p, n, c, u, w) => ({ p, n, c, uv: [u, w] });
export function buffer(points, indices) {
  const positions = [], normals = [], colors = [], uvs = [];
  for (const q of points) {
    positions.push(q.p[0], q.p[1], q.p[2]);
    normals.push(...q.n);
    colors.push(...q.c);
    uvs.push(...q.uv);
  }
  return { positions, normals, colors, uvs, indices };
}
export function quads(rows, cols) {
  const out = [];
  for (let i = 0; i <= rows - 1; i++)
    for (let j = 0; j <= cols - 1; j++) {
      const a = i * (cols + 1) + j;
      out.push(a, a + 1, a + cols + 2, a, a + cols + 2, a + cols + 1);
    }
  return out;
}

// Accumulate the same area-weighted face normals as BufferGeometry.
// Adjacent quads meet only inside this grid, including at a tube seam.
function pair(points, k, w) {
  const a = points[k].p, b = points[k + 1].p, c = points[k + w + 1].p, d = points[k + w].p;
  return [v.cross(v.subtract(c, b), v.subtract(a, b)), v.cross(v.subtract(d, c), v.subtract(a, c))];
}
// BufferGeometry writes Float32 after each triangle. Rounding only the
// final sum can change the sign of a component at an octahedral seam.
const add_normal = (a, b) => [f32(a[0] + b[0]), f32(a[1] + b[1]), f32(a[2] + b[2])];
const add_pair = (a, p) => add_normal(add_normal(a, p[0]), p[1]);
export function surface(points, rows, cols) {
  const w = cols + 1;
  const projection = !!points[0].projection;
  const normals = [];
  if (!projection) {
    const faces = [];
    for (let i = 0; i <= rows - 1; i++) for (let j = 0; j <= cols - 1; j++) faces.push(pair(points, i * w + j, w));
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= cols; j++) {
        const k = i * cols + j;
        const a = i > 0 && j > 0 ? add_pair(ZERO, faces[k - cols - 1]) : ZERO;
        const b = i > 0 && j < cols ? add_normal(a, faces[k - cols][1]) : a;
        const c = i < rows && j > 0 ? add_normal(b, faces[k - 1][0]) : b;
        const d = i < rows && j < cols ? add_pair(c, faces[k]) : c;
        const n = unit(d);
        normals.push(n[0], n[1], n[2]);
      }
  }
  const positions = [], colors = [], uvs = [];
  for (const q of points) {
    positions.push(q.p[0], q.p[1], q.p[2]);
    colors.push(q.c[0], q.c[1], q.c[2]);
    uvs.push(q.uv[0], q.uv[1]);
  }
  return { positions, normals, colors, uvs, indices: quads(rows, cols) };
}
