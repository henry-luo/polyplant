// Port of botany/forks.ls: TreeGen carpets.js tuft, shared between
// Cladonia and coral fungi. Address each daughter separately so pruning
// fine shoots at distance never changes the azimuth of a neighbouring fork.
import * as b from './brush.js';
import * as m from './mesh.js';
import { add, range } from '../lambda/core.js';

export function tuft(p, k, root, a, size, r, depth, lean, tint, fine = false) {
  const coral = ['violet', 'ramaria'].includes(p.f);
  const pale = p.f === 'reindeer';
  const bend = b.signed(p, k) * 0.78;
  const path = (t) => add(root, m.radial(a + bend * t, lean * size * t * (coral ? 0.59 : pale ? 0.77 : p.f === 'star' ? 0.73 : 1.0),
    size * t * (1 + 0.08 * Math.sin(t * Math.PI))));
  const body = b.sweep(p, path, (t) => r * (1 - (depth > 0 ? 0.38 : pale ? 0.84 * t ** 3 : coral ? 0.91 * t ** 8 : 0.95 * t * t) * t), tint,
    { rows: p.close ? 6 : 4, cols: p.close ? 7 : 5, minRows: 2, tile: 3, fine,
      paint: (t, u, c, x) => b.mix(tint, p.accent, t * (depth > 0 ? 0.28 : 0.93)) });
  if (depth === 0) return [body];
  return [body, ...range(0, depth === 2 || (pale && depth === 1) ? 2 : 1).flatMap((i) => {
    const j = k + 1 + i * 4;
    return tuft(p, k * 4 + i + 1, i === 0 ? path(1) : path(0.74 + 0.15 * b.draw(p, j)),
      a + m.TURN * i + 0.57 * b.signed(p, j + 1), size * (0.51 + 0.34 * b.draw(p, j + 2)),
      r * (coral ? 0.83 : pale ? 0.788 : p.f === 'star' ? 0.78 : 0.68), depth - 1,
      0.49 + 0.68 * b.draw(p, j + 3), b.mix(tint, p.accent, 0.28), depth === 1 && i === 1);
  })];
}
