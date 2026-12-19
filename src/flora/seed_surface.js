// Port of home_flora/seed_surface.ls. Lengths in millimetres, linear RGB.
// Local +Y runs from branch to tip. A shared swatch on the woody atlas keeps
// tissue opaque at every level.
import * as g from './geometry.js';
import * as m from '../botany/mesh.js';
import { add, sub, mul } from '../lambda/core.js';

export const UP = [0.0, 1.0, 0.0];
export const ZERO = [0.0, 0.0, 0.0];
export const WOOD = [0.143, 0.062, 0.017];
export const STEM = [0.101, 0.151, 0.029];
export const mix = (a, b, t) => add(a, mul(sub(b, a), t));
export function ramp(t, a, b) {
  const u = Math.min(1.0, Math.max(0.0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
}
export const stalk = (h, w, c, l) =>
  g.stalk([ZERO, mul(UP, h * 0.09), mul(UP, h * 0.81), mul(UP, h)], [w * 0.65, w, w * 0.76, w * 1.21], [10, 6, 4][l], mul(c, 0.7), c);
// The axes of an ellipsoid need not have equal length. The contour
// can also form the three corners of a beech nut or a ridged endocarp.
export function oval(base, r, h, d, c, l, ribs = 0, relief = 0.0, point = 0.0, bend = 0.0) {
  const n = [12, 7, 4][l], k = [20, 12, 7][l];
  const pts = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= k - 1; j++) {
    const b = 3.137 * (i / n - 0.5), z = Math.sin(b);
    const a = (-g.TAU * j) / k, rib = Math.cos(ribs * a + 0.13 * Math.sin(6 * z));
    const w = Math.cos(b) * (1 - point * z + relief * rib), grain = Math.sin(13 * a + 5 * z) * Math.sin(9 * z - 5 * a);
    const p = [r * w * Math.sin(a) + bend * (1 - z * z), h * (1 + z), d * w * Math.cos(a)];
    pts.push(g.vertex(add(base, p), mul(c, 0.89 + 0.13 * z + 0.06 * grain + relief * 1.3 * rib + 0.04 * Math.cos(8 * a))));
  }
  return g.grid(n, k, true, pts);
}
// Tapered appendage with its base embedded in its supporting scale.
export const thorn = (root, tip, w, c, l) => g.tube([root, tip], [w, w * 0.035], [5, 4, 3][l], c);
export function finish(parts, scale, stalk, length) {
  const mesh = m.merge(parts);
  const n = Math.floor(mesh.positions.length / 3);
  const uvs = [];
  for (let i = 1; i <= n; i++) uvs.push(0.5, 0.9375);
  return { ...mesh, positions: mul(mesh.positions, scale), uvs, reach: stalk * scale, extent: length * scale };
}
