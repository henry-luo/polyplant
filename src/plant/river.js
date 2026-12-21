// Port of plant/river.ls.
// TreeGen nature/brazil.js. Wetland plants, papyrus and winged broom.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as flower from '../flora/wetland.js';

export const FORMS = ['sagittaria', 'pontederia', 'thalia', 'hydrocleys', 'giganteus', 'trimera'];

function bank(p, i, d) {
  const arrow = p?.f === 'sagittaria';
  const spike = p?.f === 'pontederia';
  const draws = L.truthy(arrow) ? 9 * (L.truthy(p?.close) ? 47 : 15) : L.truthy(spike) ? 49 * 25 : 0;
  const k = 1 + i * (L.truthy(arrow) || L.truthy(spike) ? 7 : 5) + L.idiv(i + 3, 4) * (1 + draws);
  const start = m.radial(d, 0.107 * Math.sqrt(i / p?.n));
  const node = L.add(start, m.radial(d, 0.196 * b.draw(p, k), 0.247 + 0.251 * b.draw(p, k + 1)));
  const size = L.truthy(spike) ? 0.291 : L.truthy(arrow) ? 0.238 : 0.382;
  const leaf = b.blade(p, k + 4, node, d, size, 0.149 + 0.135 * b.signed(p, k + 2), p?.w, p?.base, {
    power: L.truthy(arrow) ? 0.87 : L.truthy(spike) ? 0.78 : 0.611,
    flare: L.truthy(arrow) ? -1.18 : L.truthy(spike) ? -0.56 : 0.12,
    arch: 0.066,
    twist: 0.29 * b.signed(p, k + 3),
    flutter: true,
  });
  const sides =
    !L.truthy(arrow) && !L.truthy(spike)
      ? []
      : (() => {
          const items = [];
          for (const [j, sign] of ([-1, 1] ?? []).entries()) {
            items.push(
              b.blade(
                p,
                k + 5 + j,
                node,
                d + sign * (L.truthy(arrow) ? 2.41 : 2.03),
                L.truthy(arrow) ? 0.11 : 0.069,
                L.truthy(arrow) ? -0.068 : -0.011,
                p?.w * 0.56,
                p?.base,
                {
                  power: L.truthy(arrow) ? 0.91 : 0.52,
                  flutter: true,
                }
              )
            );
          }
          return items;
        })();
  const z = k + 5 + L.len(sides);
  const flowers =
    i % 4 !== 0
      ? []
      : (() => {
          const tip = L.add(node, L.mul(m.UP, 0.924 + 0.156 * b.signed(p, z) - node?.[1]));
          return [b.stem(p, node, tip, 0.006, 0.004, p?.base), ...flower.bank(p, z + 1, tip, d)];
        })();
  return [b.stem(p, start, node, L.truthy(spike) ? 0.011 : 0.007, 0.005, p?.base), leaf, ...sides, ...flowers];
}

function poppy(p, i, d) {
  const k = 1 + 3 * i + L.idiv(i + 2, 3) * (L.truthy(p?.close) ? 47 : 15);
  const at = m.radial(d, 0.116 + 0.335 * b.draw(p, k), 0.023 * b.draw(p, k + 1));
  const top = L.add(at, L.mul(m.UP, 0.166));
  return [
    b.stem(p, m.ZERO, at, 0.008, 0.007, p?.base),
    b.blade(p, k + 2, at, d, p?.w, 0.018, 0.173, p?.base, {
      power: 0.459,
      fold: 0.078,
      arch: 0.021,
      minRows: 6,
      minCols: 4,
    }),
    ...(i % 3 === 0 ? [b.stem(p, at, top, 0.008, 0.006, p?.base), ...flower.poppy(p, k + 3, top)] : []),
  ];
}

function sedge(p, i, d) {
  const k = 1 + 113 * i;
  const foot = m.radial(d, 0.168 * Math.sqrt(i / p?.n));
  const top = m.radial(d, 0.319, 0.88 + 0.19 * b.signed(p, k));
  return [
    b.stem(p, foot, top, 0.009, 0.006, p?.base),
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = 27; j <= jEnd; j++) {
        const z = k + 1 + 4 * j;
        const broad = j < 9;
        const size = p?.w * (0.587 + 0.468 * b.draw(p, z));
        items.push(
          b.blade(
            p,
            z + 3,
            top,
            d + j * m.TURN,
            size,
            size * (L.truthy(broad) ? -0.572 : 0.372) + 0.124 * b.signed(p, z + 1),
            L.truthy(broad) ? 0.013 : 0.003,
            L.truthy(broad) ? p?.base : p?.accent,
            {
              fold: 0.43,
              arch: 0.121,
              curve: 0.068 * b.signed(p, z + 2),
              flutter: true,
            }
          )
        );
      }
      return items;
    })(),
  ];
}

function broom(p, acc, i) {
  const k = acc?.k;
  const d = p?.phase + i * m.TURN;
  const foot = m.radial(d, 0.114 * b.draw(p, k));
  const tip = m.radial(d, 0.364 * b.draw(p, k + 1), 0.57 + 0.42 * b.draw(p, k + 2));
  const stem = b.stem(p, foot, tip, 0.007, 0.004, p?.base);
  return [
    {
      k: k + 3,
      parts: [...acc?.parts, stem],
    },
    ...L.range(0, 5),
  ].reduce((prev, j) => {
    const a = d + j * 0.15;
    const start = b.mix(foot, tip, j / 6);
    const end = b.mix(foot, tip, (j + 1) / 6);
    const leaves = (() => {
      const items = [];
      for (let u = 0, uEnd = 2; u <= uEnd; u++) {
        const z = prev?.k + 2 * u;
        const dir = a + (u * b.TAU) / 3;
        const w = p?.w * (0.92 + 0.09 * b.signed(p, z));
        items.push(
          b.blade(p, z + 1, start, dir, 0.0, end?.[1] - start?.[1], w, p?.base, {
            mid: (t) => L.add(b.mix(start, end, t), m.radial(dir - Math.PI / 2, w * Math.sin(t * Math.PI) ** 0.37)),
            power: 0.37,
            fold: 0.108,
            flutter: true,
          })
        );
      }
      return items;
    })();
    const z = prev?.k + 6;
    const extra =
      j > 3 && b.draw(p, z) < 0.4
        ? [
            b.blade(p, z + 1, end, a, 0.027, 0.058, 0.013, p?.accent, {
              arch: 0.0,
            }),
          ]
        : [];
    return {
      k: z + (j > 3 ? 1 : 0) + L.len(extra),
      parts: [...prev?.parts, ...leaves, ...extra],
    };
  });
}

export function grow(settings) {
  const p = {
    ...settings,
    f: settings?.m?.form,
    n: settings?.m?.count,
    w: settings?.m?.width,
  };
  if (p?.f === 'trimera') {
    return [
      {
        k: 1,
        parts: [],
      },
      ...L.range(0, p?.n - 1),
    ].reduce((acc, i) => broom(p, acc, i))?.parts;
  } else {
    return (() => {
      const items = [];
      for (let i = 0, iEnd = p?.n - 1; i <= iEnd; i++) {
        const d = p?.phase + i * m.TURN;
        for (const partValue of p?.f === 'hydrocleys' ? poppy(p, i, d) : p?.f === 'giganteus' ? sedge(p, i, d) : bank(p, i, d))
          items.push(partValue);
      }
      return items;
    })();
  }
}
