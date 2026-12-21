// Port of plant/plantation.ls.
// TreeGen nature/garden.js plantation crops.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as bamboo from './bamboo.js';
import * as flora from '../flora/garden_heads.js';

export const FORMS = ['coffee', 'cocoa', 'tea', 'cotton', 'cane', 'tobacco'];

function tobacco(p, i, a, t) {
  const k = 1 + 2 * i + 26 * L.min(i, 9);
  const leaf = b.blade(
    p,
    k + 1,
    L.mul(m.UP, 0.07 + 0.78 * t),
    a,
    0.38 - 0.19 * t,
    0.19 * t - 0.079,
    p?.w * (1 - 0.51 * t),
    p?.base,
    {
      ripple: 0.16,
      arch: 0.15,
      twist: 0.31 * b.signed(p, k),
    }
  );
  return [leaf, ...(i < 9 ? flora.tobacco(p, k + 2, a) : [])];
}

function shoot(p, i, a, t, bark) {
  const tea = p?.f === 'tea';
  const coffee = p?.f === 'coffee';
  const cotton = p?.f === 'cotton';
  const cocoa = p?.f === 'cocoa';
  const stride = L.truthy(tea) ? 19 : L.truthy(coffee) ? 121 : L.truthy(cotton) ? 61 : 38;
  const k = 1 + i * stride;
  const start = L.mul(m.UP, L.truthy(tea) ? 0.031 : L.truthy(cocoa) ? 0.38 + t * 0.54 : 0.126 + t * 0.722);
  const end = m.radial(
    a,
    (L.truthy(tea) ? 0.57 : L.truthy(cotton) ? 0.34 : 0.486) * (1 - 0.58 * t ** 3),
    L.truthy(tea) ? 0.81 + 0.14 * b.draw(p, k) : start?.[1] + 0.106 + 0.131 * b.draw(p, k)
  );
  const stem = b.stem(p, start, end, L.truthy(tea) ? 0.016 : 0.012, 0.003, bark);
  const opts = {
    arch: 0.082,
    ripple: L.truthy(coffee) ? 0.116 : 0.057,
    rows: L.truthy(cotton) ? 13 : 7,
    edge: L.truthy(cotton) ? (u, x) => 0.83 + 0.17 * Math.sin(15 * u) : null,
  };
  const pairs = (() => {
    const items = [];
    for (let j = 1, jEnd = 9; j <= jEnd; j++) {
      for (const sign of [1, -1] ?? []) {
        const pt = b.mix(start, end, j / 9);
        const angle = a + sign * (1.16 - (0.48 * j) / 9);
        const h = (j - 1) * 2 + (sign === 1 ? 0 : 1);
        const z = k + 1 + (L.truthy(tea) ? h : h * 2) + (L.truthy(coffee) ? L.min(h, 14) * 6 : 0);
        for (const partValue of [
          b.blade(
            p,
            L.truthy(tea) ? z : z + 1,
            pt,
            angle,
            p?.w * (L.truthy(cotton) ? 1.62 : 3.4),
            L.truthy(tea) ? 0.12 : -0.083 + 0.05 * b.signed(p, z),
            p?.w,
            L.truthy(tea) ? b.mix(p?.base, p?.accent, (j / 9) ** 4 * 0.67) : p?.base,
            opts
          ),
          ...(L.truthy(coffee) && j < 8 ? flora.coffee(p, z + 2, pt, angle) : []),
        ])
          items.push(partValue);
      }
    }
    return items;
  })();
  const fruit = L.truthy(cotton) ? flora.cotton(p, k + 37, end) : L.truthy(cocoa) ? flora.cocoa(p, k + 37, i, a, bark) : [];
  return [stem, ...pairs, ...fruit];
}

export function grow(settings) {
  const f = settings?.m?.form;
  const p = {
    ...settings,
    f,
    n: settings?.m?.count,
    w: settings?.m?.width,
  };
  const bark = f === 'tobacco' ? p?.base : m.linear('#705342');
  if (f === 'cane') {
    return bamboo.grow(p);
  } else {
    return [
      b.stem(p, m.ZERO, m.UP, f === 'cocoa' ? 0.043 : 0.022, 0.005, bark, {
        cols: 12,
      }),
      ...(() => {
        const items = [];
        for (let i = 0, iEnd = p?.n - 1; i <= iEnd; i++) {
          const a = i * m.TURN + p?.phase;
          const t = (i + 0.5) / p?.n;
          for (const partValue of f === 'tobacco' ? tobacco(p, i, a, t) : shoot(p, i, a, t, bark)) items.push(partValue);
        }
        return items;
      })(),
    ];
  }
}
