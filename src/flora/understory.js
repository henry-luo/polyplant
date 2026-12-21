// Port of flora/understory.ls.
// TreeGen nature/understory.js. Paired heliconia bracts and spiral ginger.
import * as L from '../lambda/core.js';
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';

export function heliconia(p, k, i) {
  const thin = p?.f === 'hirsuta';
  const pink = p?.f === 'chartacea';
  const n = L.truthy(thin) ? 6 : 8;
  const z = k + (n + 1) * i;
  const a = p?.phase + m.TURN * i;
  const start = m.radial(a, 0.43, 0.79 + b.signed(p, z) * 0.122);
  const stem = b.sweep(p, (t) => m.radial(a, 0.43 * t * t, start?.[1] * t + 0.075 * Math.sin(Math.PI * t)), 0.013, p?.base);
  const rise = L.truthy(thin) ? 0.29 : -0.623;
  const path = (t) => L.add(start, m.radial(a, 0.129 * t, rise * t));
  const tint = m.linear(L.truthy(thin) ? '#ffc52c' : '#e9f0c1');
  const bracts = (() => {
    const items = [];
    for (let j = 0, jEnd = n - 1; j <= jEnd; j++) {
      const d = a + Math.PI / 2 + Math.PI * j + (L.truthy(pink) ? j * 0.21 : 0.0);
      const s = 1 - (0.29 * j) / n;
      items.push(
        b.blade(
          p,
          z + 1 + j,
          path(j / n),
          d,
          (L.truthy(thin) ? 0.128 : 0.18) * s,
          (L.truthy(thin) ? 0.099 : 0.026) * s,
          L.truthy(thin) ? 0.011 : 0.031,
          p?.accent,
          {
            arch: L.truthy(thin) ? -0.024 : 0.012,
            fold: 1.09,
            power: 0.76,
            flare: -1.32,
            twist: 0.53,
            rows: 8,
            paint: (t, x, c) => b.mix(c, tint, L.truthy(pink) ? Math.abs(x) ** 3 : t > 0.68 ? 0.935 : 0.04),
          }
        )
      );
    }
    return items;
  })();
  return [stem, ...b.tagged([b.sweep(p, path, 0.008, p?.accent), ...bracts], 'flower', null, p?.f)];
}

export function ginger(p, k, top, a) {
  const scales = (() => {
    const items = [];
    for (let i = 0, iEnd = 20; i <= iEnd; i++) {
      const t = i / 21;
      const r = 0.047 * (1 - t * t);
      items.push(
        b.bead(p, L.add(L.add(top, L.mul(m.UP, t * 0.134)), m.radial(a + m.TURN * i, r * 0.6)), r * 0.591, 0.041, p?.accent, {
          rows: 4,
          cols: 6,
        })
      );
    }
    return items;
  })();
  const buds = L.range(0, 2).map((i) =>
    b.blade(p, k + i, L.add(top, L.mul(m.UP, 0.097)), a + i * m.TURN, 0.049, 0.11, 0.019, m.linear('#ff751a'), {
      fold: 1.2,
    })
  );
  return b.tagged([...scales, ...buds], 'flower', null, p?.f);
}
