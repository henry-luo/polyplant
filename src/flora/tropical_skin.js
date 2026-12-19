// Port of home_flora/tropical_skin.ls. Relief on tropical fruits. Use
// staggered rows so the ridges of adjacent scales interlock. Keep the
// surface continuous, including the back seam.
import * as g from './geometry.js';
import * as m from '../botany/mesh.js';
import * as p from './petals.js';
import * as life from '../botany/reproduction.js';
import { mul } from '../lambda/core.js';

export const textured = (id) => [323, 1144].includes(id);

// Strawberry tree bears small red tubercles. Annona crassiflora has
// broader facets, with the distal half tapering towards the blossom end.
export function skin(id, q, s, coarse) {
  const annona = id === 1144;
  const step = coarse ? 1 : annona ? 5 : 3;
  const h = step * (annona ? 7 : 12), w = step * (annona ? 10 : 16);
  const color = life.color(s, [0.38, 0.6, 0.135], q.color, [0.39, 0.22, 0.09]);
  const depth = annona ? 0.078 : 0.058;
  const pts = [];
  for (let i = 0; i <= h; i++) for (let j = 0; j <= w - 1; j++) {
    const u = (i + 0.018) / (h + 0.036), v = j / w, a = -g.TAU * v;
    const z = Math.sin(Math.PI * (u - 0.5)), span = Math.cos(Math.PI * (u - 0.5));
    const stagger = 0.5 * (Math.floor(i / step) % 2), dx = Math.abs(((j / step + stagger) % 1) - 0.5) * 2;
    const dy = Math.abs(((i / step) % 1) - 0.5) * 2, r = Math.max(0.0, 1.0 - 0.77 * dx * dx - 0.78 * dy * dy);
    const cell = annona ? r : r ** 2;
    const noise = g.random(73 * i + j), bump = depth * cell + 0.012 * (noise - 0.5);
    const width = q.r * span * (annona ? 1.0 - 0.24 * z : 1.0) * (1 + bump);
    const pt = g.radial(a, width, q.h * (1 + z) + q.r * bump * span * z);
    const hue = 0.74 + 0.145 * noise + 0.105 * z + 0.24 * cell;
    pts.push(g.vertex(pt, mul(color, hue)));
  }
  const body = g.grid(h, w, true, pts);
  const stem = g.tube([p.ZERO, mul(m.UP, q.h * 0.23)], [q.r * 0.062, q.r * 0.088], 6, p.GREEN);
  const mesh = m.merge([body, stem]);
  return { ...mesh, positions: mul(mesh.positions, life.scale(s)) };
}
