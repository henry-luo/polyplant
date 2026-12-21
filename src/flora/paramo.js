// Port of flora/paramo.ls.
// TreeGen nature/paramo.js. Terminal panicle and paired spikelet draws.
import * as L from '../lambda/core.js';
import * as flowers from './brush_bloom.js';
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';

export function panicle(p, k, tip, a, edge) {
  const spike = m.linear('#553a28');
  const axis = m.radial(a, 0.028 + 0.061 * edge, 0.155);
  return b.tagged(
    [
      b.stem(p, tip, L.add(tip, axis), 0.0025, 0.0004, spike),
      ...(() => {
        const items = [];
        for (let i = 0, iEnd = 22; i <= iEnd; i++) {
          const t = 0.17 + i * 0.035;
          const j = k + 2 * i;
          items.push(
            b.blade(p, j + 1, L.add(tip, L.mul(axis, t)), a + i * m.TURN, 0.018 * (1 - t), 0.022, 0.0029, b.varied(p, j, spike), {
              rows: 3,
              cols: 2,
              minRows: 2,
              minCols: 1,
              fold: 0.6,
              fine: true,
            })
          );
        }
        return items;
      })(),
    ],
    'flower',
    null,
    'panicle'
  );
}

export function daisy(p, k, at, d) {
  const facing = m.unit(m.radial(d, 0.8, 0.47 + 0.62 * b.draw(p, k)));
  const r = 0.022 + 0.008 * b.draw(p, k + 1);
  const heart = m.linear('#593414');
  const head = flowers.bloom(p, k + 3, at, r, b.varied(p, k + 2, p?.accent), L.truthy(p?.close) ? 15 : 10, 1, 0.21, {
    axis: facing,
    heart,
    small: !L.truthy(p?.close),
  });
  const center = b.bead(p, L.add(at, L.mul(facing, r * 0.13)), r * 0.48, r * 0.22, heart, {
    axis: facing,
    rows: 4,
    cols: 8,
  });
  return b.tagged([...head?.parts, center], 'flower', null, 'frailejon');
}
