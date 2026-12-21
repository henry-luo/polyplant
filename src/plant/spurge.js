// Port of plant/spurge.ls.
// TreeGen nature/madagascar-flowers.js. Spurge stems and spotted foliage.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';

export const FORMS = ['hypoestes'];

function polka(p, i) {
  const a = p?.phase + i * m.TURN;
  const tip = m.radial(a, (0.423 * i) / p?.n, 0.733 - (0.42 * i) / p?.n);
  const paint = (t, x, c) =>
    Math.abs(x) < 0.065
      ? c
      : b.mix(
          c,
          p?.accent,
          Math.cos(t * 33 + 5 * x + Math.sin(x * 13)) * Math.sin(x * 14 + t * 12) + 0.32 * Math.sin(x * 17 + t * 7) > 0.225
            ? 0.93
            : 0.06
        );
  return [
    b.stem(p, m.ZERO, tip, 0.012, 0.007, p?.base),
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = 5; j <= jEnd; j++) {
        for (let s = 0, sEnd = 1; s <= sEnd; s++) {
          const k = 1 + 30 * i + 5 * j;
          const at = L.mul(tip, 0.143 + 0.17 * j);
          const size = p?.w * (1 + 0.18 * b.signed(p, k));
          const z = k + 1 + 2 * s;
          items.push(
            b.blade(p, z + 1, at, a + s * Math.PI + (j * Math.PI) / 2, size, size * (0.11 + 0.12 * j), size * 0.318, p?.base, {
              flutter: true,
              rows: 19,
              cols: 20,
              minRows: 12,
              minCols: 13,
              arch: 0.048,
              twist: 0.37 * b.signed(p, z),
              paint,
            })
          );
        }
      }
      return items;
    })(),
  ];
}

export function grow(settings) {
  const p = {
    ...settings,
    n: settings?.m?.count,
    w: settings?.m?.width,
  };
  return (() => {
    const items = [];
    for (let i = 0, iEnd = p?.n - 1; i <= iEnd; i++) {
      for (const partValue of polka(p, i)) items.push(partValue);
    }
    return items;
  })();
}
