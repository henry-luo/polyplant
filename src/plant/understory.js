// Port of plant/understory.ls.
// TreeGen nature/understory.js. Veins follow the local blade coordinates
// through the fold and the reverse sweep of the heart lobes.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as flora from '../flora/understory.js';

export const FORMS = [
  'seguine',
  'veitchiana',
  'mamei',
  'pastazanum',
  'verrucosum',
  'albivenis',
  'chartacea',
  'hirsuta',
  'scaber',
];

function tint(p, t, x, c) {
  const u = Math.abs(x);
  const rings = L.truthy(p?.net) ? 6 : L.truthy(p?.heart) ? 9 : 8;
  const rib = Math.cos((t - 0.15 * u) * rings * 2 * Math.PI);
  const amount =
    u < 0.04
      ? 0.91
      : L.truthy(p?.net)
        ? rib > 0.86 || u > 0.92
          ? 0.77
          : 0.005
        : L.truthy(p?.cane)
          ? u < 0.76 && Math.sin(t * 80 + 17 * x) * Math.cos(33 * x + t * 157) > 0.43 * u
            ? 0.885
            : 0.012
          : p?.f === 'veitchiana'
            ? u > 0.83 && u < 0.99
              ? 0.84
              : u < 0.41 + 0.227 * rib
                ? 0.654
                : 0.019
            : p?.f === 'mamei'
              ? 0.68 * ((1 - rib) * 0.5) ** 2
              : rib > 0.901
                ? 0.684 * (1 - u)
                : 0.017;
  return b.mix(c, p?.accent, amount);
}

function patterned(p, start, i) {
  const reach = L.truthy(p?.net)
    ? 0.09
    : L.truthy(p?.velvet)
      ? 0.27
      : L.truthy(p?.heart)
        ? 0.44
        : L.truthy(p?.cane)
          ? 0.32
          : 0.55;
  const size = L.truthy(p?.net) ? 0.393 : L.truthy(p?.heart) ? 0.586 : 0.501;
  const upright = L.truthy(p?.cane) ? p?.cane : p?.velvet;
  const k = 1 + i * (L.truthy(upright) ? 5 : 6);
  const z = L.truthy(upright) ? k + 2 : k + 3;
  const a = i * m.TURN + p?.phase + b.signed(p, k) * 0.16;
  const t = (i + b.draw(p, k + 1)) / p?.n;
  const at = L.truthy(upright)
    ? L.mul(start, 0.18 + 0.8 * t)
    : m.radial(a, (L.truthy(p?.net) ? 0.471 : 0.094) * Math.sqrt(1 - t));
  const root = L.add(
    at,
    m.radial(
      a,
      reach * (1 - 0.71 * t),
      L.truthy(p?.net)
        ? 0.154 + 0.323 * t + b.signed(p, k + 2) * 0.041
        : L.truthy(upright)
          ? 0.124
          : 0.31 + t * 0.47 + b.signed(p, k + 2) * 0.083
    )
  );
  const scale = 0.88 + b.draw(p, z) * 0.22;
  const long = size * scale * (1 - 0.39 * t);
  const down = L.truthy(p?.heart) ? -0.277 + 0.21 * t : L.truthy(p?.net) ? -0.042 + 0.162 * t : -0.103 + 0.432 * t;
  const mid = (u) =>
    L.add(
      root,
      m.radial(
        a,
        long * u - (L.truthy(p?.heart) ? 0.125 * Math.sin(2 * Math.PI * u) * Math.exp(-3 * u) : 0.0),
        down * u + 0.083 * Math.sin(Math.PI * u)
      )
    );
  return [
    b.stem(p, at, root, L.truthy(p?.net) ? 0.015 : 0.011, 0.006, p?.base),
    b.blade(p, z + 2, root, a, long, down, p?.w * scale, p?.base, {
      rows: L.truthy(p?.close) ? 40 : 24,
      cols: L.truthy(p?.close) ? 20 : 12,
      minRows: 14,
      minCols: 10,
      flutter: true,
      twist: b.signed(p, z + 1) * 0.21,
      power: L.truthy(p?.heart) ? 0.47 : 0.719,
      flare: L.truthy(p?.heart) ? -1.02 : -0.18,
      fold: 0.236,
      mid,
      ripple: L.truthy(p?.heart) ? 0.098 : 0.04,
      paint: (u, x, c) => tint(p, u, x, c),
    }),
  ];
}

function fan(p, i) {
  const k = 1 + 12 * i;
  const a = p?.phase + i * m.TURN;
  const side = a + (i % 2 === 1 ? Math.PI / 2 : -Math.PI / 2);
  const at = m.radial(a, b.draw(p, k) * 0.17);
  const tip = m.radial(a, 0.19 + 0.15 * b.draw(p, k + 1), 0.45 + 0.285 * b.draw(p, k + 2));
  return [
    b.stem(p, at, tip, 0.015, 0.009, p?.base),
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = 2; j <= jEnd; j++) {
        const z = k + 3 + 3 * j;
        items.push(
          b.blade(
            p,
            z + 2,
            b.mix(at, tip, 0.51 + j * 0.231),
            side + j * Math.PI,
            0.396 - j * 0.061,
            0.103 + j * 0.11 + b.signed(p, z) * 0.101,
            p?.w,
            p?.base,
            {
              flutter: true,
              arch: 0.105,
              twist: b.signed(p, z + 1) * 0.38,
              ripple: 0.083,
              power: 0.5,
              flare: -0.359,
            }
          )
        );
      }
      return items;
    })(),
  ];
}

function spiral(p, j) {
  const k = 1 + 18 * j;
  const a = j * m.TURN + p?.phase;
  const h = 0.83 + 0.134 * b.signed(p, k);
  const path = (t) => m.radial(a + 3 * t, 0.065 + t * 0.232, t * h);
  return [
    b.sweep(p, path, 0.017, p?.base, {
      rows: 14,
    }),
    ...(() => {
      const items = [];
      for (let i = 0, iEnd = 13; i <= iEnd; i++) {
        const t = 0.23 + 0.053 * i;
        items.push(
          b.blade(p, k + 1 + i, path(t), a + i * 1.136, 0.224, 0.025 + 0.057 * t, p?.w, p?.base, {
            flutter: true,
            arch: 0.041,
            curve: 0.025,
          })
        );
      }
      return items;
    })(),
    ...flora.ginger(p, k + 15, path(1.0), a),
  ];
}

export function grow(settings) {
  const f = settings?.m?.form;
  const p = {
    ...settings,
    n: settings?.m?.count,
    w: settings?.m?.width,
    f,
    cane: f === 'seguine',
    net: f === 'albivenis',
    velvet: f === 'verrucosum',
    heart: L.inn(f, ['verrucosum', 'mamei', 'pastazanum']),
  };
  if (f === 'scaber') {
    return (() => {
      const items = [];
      for (let i = 0, iEnd = p?.n - 1; i <= iEnd; i++) {
        for (const partValue of spiral(p, i)) items.push(partValue);
      }
      return items;
    })();
  } else if (L.inn(f, ['chartacea', 'hirsuta'])) {
    return [
      ...(() => {
        const items = [];
        for (let i = 0, iEnd = p?.n - 1; i <= iEnd; i++) {
          for (const partValue of fan(p, i)) items.push(partValue);
        }
        return items;
      })(),
      ...(() => {
        const items = [];
        for (let i = 0, iEnd = 2; i <= iEnd; i++) {
          for (const partValue of flora.heliconia(p, 1 + 12 * p?.n, i)) items.push(partValue);
        }
        return items;
      })(),
    ];
  } else {
    const start = m.radial(p?.phase, 0.078, L.truthy(p?.cane) ? 0.917 : L.truthy(p?.velvet) ? 0.77 : 0.01);
    const stem =
      L.truthy(p?.cane) || L.truthy(p?.velvet)
        ? [b.stem(p, m.ZERO, start, L.truthy(p?.cane) ? 0.045 : 0.012, L.truthy(p?.cane) ? 0.026 : 0.01, p?.base)]
        : [];
    return [
      ...stem,
      ...(() => {
        const items = [];
        for (let i = 0, iEnd = p?.n - 1; i <= iEnd; i++) {
          for (const partValue of patterned(p, start, i)) items.push(partValue);
        }
        return items;
      })(),
    ];
  }
}
