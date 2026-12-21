// Port of flora/wetland.ls.
// Flowers and compact inflorescences in TreeGen nature/water.js.
import * as L from '../lambda/core.js';
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';
import * as flower from './brush_bloom.js';

export function lily(p, k, at) {
  const bloom = flower.bloom(p, k, at, p?.w * 0.72, p?.accent, 13, 3, 0.64, {
    point: L.truthy(p?.star) ? 1.17 : L.truthy(p?.white) ? 0.64 : 0.84,
    flutter: L.truthy(p?.star) || L.truthy(p?.white) || p?.species === 'Nymphaea amazonum',
  });
  const heart = b.bead(p, L.add(at, L.mul(m.UP, 0.24 * p?.w)), 0.132 * p?.w, 0.159 * p?.w, m.linear('#f9c631'));
  return b.tagged([...bloom?.parts, heart], 'flower', null, 'lily');
}

export function hyacinth(p, k, at) {
  return (() => {
    const items = [];
    for (let i = 0, iEnd = 12; i <= iEnd; i++) {
      for (const partValue of flower.bloom(p, k + i * 30, L.sub(at, L.mul(m.UP, i * 0.026)), 0.086, p?.accent, 6, 1, 0.35, {
        axis: m.radial(i * m.TURN, 0.8, 0.6),
        small: true,
      })?.parts)
        items.push(partValue);
    }
    return items;
  })();
}

export function spike(p, path) {
  return p?.f === 'cattail'
    ? b.tagged(
        [
          b.stem(p, path(0.81), path(0.984), 0.019, 0.017, p?.accent, {
            cols: 10,
          }),
          b.bead(p, path(0.98), 0.017, 0.019, p?.accent),
        ],
        'flower',
        null,
        'cattail'
      )
    : (() => {
        const items = [];
        for (let i = 0, iEnd = 3; i <= iEnd; i++) {
          const pt = L.add(path(0.91), L.mul(m.radial(i * m.TURN), 0.028));
          for (const partValue of b.tagged(
            [
              b.stem(p, path(0.88), pt, 0.002, 0.001, p?.base),
              b.bead(p, pt, 0.011, 0.021, p?.accent, {
                cols: 5,
                rows: 3,
              }),
            ],
            'flower',
            null,
            'bulrush'
          ))
            items.push(partValue);
        }
        return items;
      })();
}

export function sedge(p, tip) {
  return b.tagged(
    (() => {
      const items = [];
      for (let s = 0, sEnd = 3; s <= sEnd; s++) {
        const a = s * m.TURN;
        items.push(
          b.bead(p, L.add(tip, L.mul(m.radial(a), 0.008)), 0.0038, 0.014, p?.accent, {
            axis: m.unit(m.radial(a, 1.0, 0.92)),
            rows: 3,
            cols: 4,
          })
        );
      }
      return items;
    })(),
    'flower',
    null,
    'sedge'
  );
}

export function reed(p, k, tip, a) {
  const path = (t) => L.add(tip, m.radial(a, t * t * 0.123, t * 0.178));
  return b.tagged(
    [
      b.sweep(p, path, (t) => 0.003 * (1 - t), p?.accent, {
        rows: 9,
        cols: 4,
      }),
      ...(() => {
        const items = [];
        for (let j = 0, jEnd = 33; j <= jEnd; j++) {
          const q = j / 34;
          const z = k + 2 * j;
          items.push(
            b.blade(p, z + 1, path(q), a + j * m.TURN, 0.061 * (1 - 0.57 * q), 0.058, 0.009, p?.accent, {
              rows: 5,
              cols: 2,
              arch: 0.018,
              flutter: true,
              flare: 0.35,
              twist: 1.71 * b.signed(p, z),
            })
          );
        }
        return items;
      })(),
    ],
    'flower',
    null,
    'reed'
  );
}
// Brazil wetland inflorescences.

export function bank(p, k, tip, d) {
  const arrow = p?.f === 'sagittaria';
  const spikeLocal = p?.f === 'pontederia';
  const n = L.truthy(arrow) ? 9 : L.truthy(spikeLocal) ? 49 : 6;
  const step = L.truthy(spikeLocal) ? 25 : L.truthy(p?.close) ? 47 : 15;
  return (() => {
    const items = [];
    for (let j = 0, jEnd = n - 1; j <= jEnd; j++) {
      const a = d + j * m.TURN;
      const at = L.sub(tip, L.mul(m.UP, L.truthy(arrow) ? L.idiv(j, 3) * 0.09 : L.truthy(spikeLocal) ? 0.0049 * j : 0.013 * j));
      for (const partValue of L.truthy(arrow)
        ? (() => {
            const end = L.add(at, m.radial(a, 0.081, 0.033));
            return [
              b.stem(p, at, end, 0.003, 0.002, p?.base),
              ...flower.bloom(p, k + step * j, end, 0.061, p?.accent, 3, 1, 0.21, {
                axis: m.radial(a, 0.8, 0.6),
                point: 0.39,
              })?.parts,
            ];
          })()
        : L.truthy(spikeLocal)
          ? (() => {
              const taper = 0.51 + 0.489 * Math.sin((Math.PI * (j + 0.19)) / 54);
              const end = L.add(at, m.radial(a, 0.023 * taper, 0.014));
              return [
                b.stem(p, at, end, 0.006, 0.004, p?.accent, {
                  cols: 4,
                }),
                ...flower.bloom(p, k + step * j, end, 0.019 * taper, p?.accent, 5, 1, 0.32, {
                  axis: m.radial(a, 0.8, 0.6),
                  small: true,
                })?.parts,
              ];
            })()
          : (() => {
              const joint = L.add(at, m.radial(a, 0.037, 0.014));
              const end = L.add(joint, m.radial(a, 0.055, -0.106));
              return [
                b.stem(p, at, joint, 0.003, 0.002, p?.base),
                b.stem(p, joint, end, 0.003, 0.002, p?.base),
                ...b.tagged(
                  L.range(0, 5).map((i) =>
                    b.bead(p, b.mix(joint, end, i / 5), 0.009, 0.016, i % 3 === 0 ? p?.accent : p?.base, {
                      rows: 4,
                      cols: 5,
                    })
                  ),
                  'flower',
                  null,
                  p?.f
                ),
              ];
            })())
        items.push(partValue);
    }
    return items;
  })();
}

export function poppy(p, k, top) {
  return flower.bloom(p, k, top, 0.139, p?.accent, 3, 1, 0.43, {
    heart: m.linear('#60212b'),
    point: 0.39,
    flutter: true,
  })?.parts;
}
