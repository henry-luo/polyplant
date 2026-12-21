// Port of plant/garden.ls.
// TreeGen nature/garden.js herbs. Each shoot continues the source stream
// after the previous head, including detail-dependent anther draws.
import * as L from '../lambda/core.js';
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';
import * as flora from '../flora/garden_heads.js';

export const FORMS = [
  'arctic',
  'cottonGrass',
  'avens',
  'crowberry',
  'saxifrage',
  'dandelion',
  'thistle',
  'nettle',
  'clover',
  'dock',
  'bindweed',
  'saltbush',
  'grasstree',
  'desertPea',
  'emu',
  'rose',
  'dahlia',
];

function grassTree(p) {
  const trunk = b.sweep(
    p,
    (t) => [0.031 * Math.sin(3 * t), 0.518 * t, 0.0],
    (t) => 0.099 + 0.011 * Math.sin(12 * t),
    m.linear('#40332b'),
    {
      rows: 29,
      cols: 24,
    }
  );
  const at = L.mul(m.UP, 0.51);
  const leaves = (() => {
    const items = [];
    for (let i = 0, iEnd = p?.n - 1; i <= iEnd; i++) {
      const t = i / p?.n;
      items.push(
        b.blade(
          p,
          2 + 2 * i,
          at,
          i * m.TURN,
          0.43 * (1 - 0.76 * t),
          0.55 * t - 0.238,
          p?.w,
          t < 0.16 ? m.linear('#a48a58') : p?.base,
          {
            arch: 0.158,
            curve: b.signed(p, 1 + 2 * i) * 0.06,
            cols: 2,
            rows: 8,
            fine: i % 3 !== 0,
          }
        )
      );
    }
    return items;
  })();
  return [trunk, ...leaves, b.stem(p, at, m.UP, 0.009, 0.007, p?.base), ...flora.treeSpike(p)];
}

function leaf(p, k, pt, a, j) {
  const size = p?.w * (L.truthy(p?.rosette) ? 4.9 : L.truthy(p?.shrub) ? 2.47 : 3.19) * (0.78 + 0.45 * b.draw(p, k));
  const edge = L.inn(p?.f, ['thistle', 'nettle', 'dandelion', 'rose'])
    ? (u, x) => 0.83 + (L.inn(p?.f, ['nettle', 'rose']) ? 0.12 : 0.32) * Math.cos((p?.f === 'nettle' ? 46 : 29) * u + x)
    : null;
  const opts = {
    arch: size * 0.28,
    twist: 0.42 * b.signed(p, k + 1),
    fold: 0.23,
    power: 0.66,
    rows: edge != null ? 17 : L.truthy(p?.close) ? 9 : 5,
    cols: L.truthy(p?.shrub) ? 2 : 4,
    flare: p?.f === 'dandelion' ? 0.89 : 0.0,
    edge,
    fine: L.truthy(p?.shrub) && j % 3 === 1,
  };
  if (p?.f === 'cottonGrass') {
    return [
      b.blade(p, k + 4, pt, a, 0.13 + 0.24 * b.draw(p, k + 2), 0.32 + b.draw(p, k + 3) * 0.41, p?.w, p?.base, {
        ...opts,
        arch: 0.13,
      }),
    ];
  } else if (p?.f === 'desertPea') {
    const end = L.add(pt, L.mul(m.radial(a), 0.196));
    return [
      b.stem(p, pt, end, 0.004, 0.002, p?.base),
      ...L.range(0, 6).map((i) =>
        b.blade(p, k + 2 + i, b.mix(pt, end, i / 7), a + (i % 2 === 1 ? -1 : 1), 0.075, 0.029, 0.023, p?.base, {
          cols: 2,
          rows: 4,
        })
      ),
    ];
  } else {
    const rise = size * (0.13 + 0.59 * b.signed(p, k + 2));
    return [b.blade(p, k + 3, pt, a, size, rise, p?.w, p?.base, opts), ...flora.axil(p, k + 4, pt, a, j)];
  }
}

function shoot(p, acc, i) {
  const a = p?.phase + m.TURN * i;
  const r = Math.sqrt(i / p?.n);
  const k = acc?.k + 1;
  const h = (0.58 + 0.42 * b.draw(p, acc?.k)) * (L.truthy(p?.creep) ? 0.39 : 1.0);
  const path = (t) =>
    m.radial(
      a + 0.15 * Math.sin(6 * t + i),
      r * (0.23 + t * (L.truthy(p?.creep) ? 0.82 : L.truthy(p?.shrub) ? 0.59 : 0.25)),
      h * t + 0.037 * Math.sin(t * Math.PI * 2)
    );
  const top = path(1.0);
  const stem =
    p?.f === 'cottonGrass'
      ? b.stem(p, m.radial(a, r * 0.24), top, 0.005, 0.002, p?.base)
      : b.sweep(
          p,
          path,
          (t) => (L.truthy(p?.shrub) ? 0.014 : 0.007) * (1.07 - 0.58 * t),
          L.truthy(p?.shrub) ? m.linear('#765539') : p?.base,
          {
            rows: 8,
            cols: 5,
          }
        );
  const n = p?.f === 'clover' ? 3 : L.truthy(p?.rosette) ? 6 : L.truthy(p?.shrub) ? 22 : 9;
  const stride = p?.f === 'clover' ? 1 : p?.f === 'cottonGrass' ? 5 : p?.f === 'desertPea' ? 9 : 4;
  const offset = (j) => k + stride * j + (p?.f === 'emu' ? 25 * L.idiv(j + 3, 5) : 0);
  const leaves =
    p?.f === 'clover'
      ? L.range(0, 2).map((j) =>
          b.blade(p, k + j, top, a + (j * b.TAU) / 3, 0.119, 0.025, 0.072, p?.base, {
            power: 0.49,
            flare: 0.72,
            paint: (t, x, c) => L.mul(c, 1 + 0.89 * L.max(0.0, Math.cos((t - 0.23 * Math.abs(x) - 0.51) * 12)) ** 6),
          })
        )
      : (() => {
          const items = [];
          for (let j = 0, jEnd = n - 1; j <= jEnd; j++) {
            const pt = path(L.truthy(p?.rosette) ? 0.028 * j : 0.13 + 0.852 * ((j + 0.5) / n));
            for (const partValue of leaf(p, offset(j), pt, j * m.TURN + a, j)) items.push(partValue);
          }
          return items;
        })();
  const head = flora.terminal(p, offset(n), i, path, h, a);
  return {
    k: head?.k,
    parts: [...acc?.parts, [stem, ...leaves, ...head?.parts]],
  };
}

export function grow(settings) {
  const f = settings?.m?.form;
  const p = {
    ...settings,
    n: settings?.m?.count,
    f,
    w: settings?.m?.width,
    shrub: L.inn(f, ['arctic', 'saltbush', 'emu', 'crowberry']),
    rosette: L.inn(f, ['dandelion', 'dock', 'cottonGrass', 'saxifrage', 'avens']),
    creep: L.inn(f, ['arctic', 'crowberry', 'bindweed', 'desertPea', 'clover']),
  };
  if (f === 'grasstree') {
    return grassTree(p);
  } else {
    const batch = [
      {
        k: 1,
        parts: [],
      },
      ...L.range(0, p?.n - 1),
    ].reduce((acc, i) => shoot(p, acc, i));
    return (() => {
      const items = [];
      for (const q of batch?.parts ?? []) {
        for (const partValue of q) items.push(partValue);
      }
      return items;
    })();
  }
}
