// Port of plant/water.ls.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as flora from '../flora/brush_bloom.js';
import * as flower from '../flora/wetland.js';

// TreeGen nature/brazil.js. The pinned form registry also dispatches the
// Queen Victoria Agave to this floating-leaf generator.

function pad(p, i, wall) {
  const a = p?.phase + (i * b.TAU) / p?.m?.count;
  const k = i * 4 + 1;
  const r = p?.m?.width * (0.76 + 0.23 * b.draw(p, k));
  const center = m.radial(a, p?.m?.width * (1.73 + 0.25 * b.draw(p, k + 1)), 0.012 * b.draw(p, k + 2));
  const c = b.varied(p, k + 3, p?.base);
  return b.patch(
    L.truthy(p?.close) ? 24 : 12,
    L.truthy(p?.close) ? 60 : 36,
    1,
    (u, t, j, iLocal) => {
      const theta = b.TAU * u + a;
      const edge = L.max(0.0, L.min(1.0, (t - 5 / 6) * 6));
      const radius = r * (0.004 + 0.996 * L.min(1.0, (t * 6) / 5) - 0.018 * edge ** 3);
      const pt = L.add(
        L.add(center, L.mul(m.radial(theta), radius)),
        L.mul(m.UP, r * (0.038 * t ** 2 + 0.153 * edge + 0.01 * Math.sin(theta * 9) * t))
      );
      const ribs = Math.cos(18 * (theta - a));
      return [pt, L.mul(b.mix(c, wall, edge * 0.76), 0.86 + 0.22 * t + 0.083 * ribs)];
    },
    {
      wrap: true,
      minRows: 6,
      minCols: 18,
    }
  );
}

export function victoria(p) {
  const wall = m.linear('#854334');
  const tip = L.mul(m.UP, 0.077);
  return [
    ...L.range(0, p?.m?.count - 1).map((i) => pad(p, i, wall)),
    b.stem(p, m.ZERO, tip, 0.016, 0.011, p?.base),
    ...flora.victoria(p, 1 + 4 * p?.m?.count, tip),
  ];
}
// TreeGen nature/water.js
export const FORMS = [
  'nouchali',
  'whiteLotus',
  'lily',
  'duckweed',
  'hyacinth',
  'cattail',
  'bulrush',
  'kelp',
  'lettuce',
  'eelgrass',
  'wrack',
  'hornwort',
  'pitcher',
  'sundew',
  'flytrap',
];

function disc(p, i) {
  const a = i * m.TURN + p?.phase;
  const k = i * 3 + 1;
  const r = p?.w * (0.78 + 0.29 * b.draw(p, k));
  const center = m.radial(
    a,
    Math.sqrt(i) * p?.w * (L.truthy(p?.tiny) ? 1.21 : L.truthy(p?.star) || L.truthy(p?.white) ? 1.17 : 1.44),
    0.024 * b.draw(p, k + 1)
  );
  const c = b.varied(p, k + 2, p?.base);
  const closed = p?.tiny;
  const leaf = b.patch(
    L.truthy(p?.tiny) ? 4 : L.truthy(p?.close) ? 19 : 10,
    L.truthy(p?.tiny) ? 12 : L.truthy(p?.white) ? 72 : L.truthy(p?.close) ? 48 : 24,
    1,
    (u, t, j, iLocal) => {
      const theta = (L.truthy(closed) ? b.TAU : b.TAU - 0.365) * u + a;
      const span =
        r * (0.006 + 0.994 * t) * (1 + 0.033 * Math.sin(8 * theta) + (L.truthy(p?.white) ? 0.033 * Math.sin(19 * theta) : 0.0));
      const pt = L.add(
        L.add(center, L.mul(m.radial(theta), span)),
        L.mul(m.UP, r * (0.073 * t ** 2 + (0.03 * Math.sin(7 * theta) + 0.023 * Math.sin(theta * 3)) * t))
      );
      return [pt, L.mul(c, 0.87 + 0.23 * t + 0.09 * Math.cos(18 * (theta - a)))];
    },
    {
      wrap: closed,
      minCols: L.truthy(p?.tiny) ? 5 : L.truthy(p?.white) || L.truthy(p?.star) ? 24 : 12,
      minRows: 3,
    }
  );
  const bud = L.truthy(p?.tiny)
    ? [
        b.bead(p, L.add(center, L.mul(m.radial(a), r * 0.78)), r * 0.62, r * 0.12, p?.accent, {
          rows: 3,
          cols: 6,
        }),
      ]
    : [];
  return [leaf, ...bud];
}

function lily(p) {
  const at = L.mul(m.UP, L.truthy(p?.star) ? 0.316 : L.truthy(p?.white) ? 0.114 : 0.18);
  const flowerLocal = L.truthy(p?.tiny)
    ? []
    : [b.stem(p, m.ZERO, at, p?.w * 0.049, p?.w * 0.026, p?.base), ...flower.lily(p, 1 + 3 * p?.n, at)];
  return [
    ...(() => {
      const items = [];
      for (let i = 0, iEnd = p?.n - 1; i <= iEnd; i++) {
        for (const partValue of disc(p, i)) items.push(partValue);
      }
      return items;
    })(),
    ...flowerLocal,
  ];
}

function frond(p, k, path, a, j) {
  const kelp = p?.f === 'kelp';
  const tip = path(j / 22);
  const floats = L.truthy(kelp)
    ? [
        b.bead(p, tip, 0.011, 0.023, p?.accent, {
          cols: 6,
          rows: 4,
        }),
      ]
    : [];
  return [
    ...floats,
    ...(() => {
      const items = [];
      for (let i = 0, iEnd = L.truthy(kelp) ? 0 : 5; i <= iEnd; i++) {
        const z = k + (L.truthy(kelp) ? 1 : 3 * i);
        items.push(
          b.blade(
            p,
            z + 2,
            tip,
            a + j * m.TURN + (i * b.TAU) / 6,
            L.truthy(kelp) ? 0.16 : 0.081,
            L.truthy(kelp) ? 0.1 * b.signed(p, k) : 0.043,
            L.truthy(kelp) ? p?.w : 0.006,
            b.varied(p, z, p?.base),
            {
              cols: L.truthy(kelp) ? 4 : 2,
              rows: L.truthy(kelp) ? 11 : 4,
              ripple: 0.341,
              twist: b.signed(p, z + 1),
              arch: L.truthy(kelp) ? 0.068 : 0.021,
              fine: !L.truthy(kelp) && i % 2 === 0,
            }
          )
        );
      }
      return items;
    })(),
  ];
}

function branch(p, k, pt, a, h, depth) {
  const leaf = b.blade(p, k + 1, pt, a, h * 0.51, h, p?.w, p?.base, {
    power: 0.27,
    twist: b.signed(p, k) * 0.62,
    ripple: 0.19,
  });
  const tip = L.add(L.add(pt, L.mul(m.radial(a), h * 0.51)), L.mul(m.UP, h));
  const next =
    depth === 0
      ? []
      : (() => {
          const items = [];
          for (const [i, sign] of ([-1, 1] ?? []).entries()) {
            for (const partValue of branch(p, k + 2 + i * 2 * (2 ** depth - 1), tip, a + sign * 0.88, h * 0.81, depth - 1))
              items.push(partValue);
          }
          return items;
        })();
  const bladders =
    depth !== 1
      ? []
      : [-1, 1].map((sign) =>
          b.bead(p, L.add(tip, L.mul(m.radial(a + (sign * Math.PI) / 2), 0.025)), 0.029, 0.043, p?.accent, {
            cols: 6,
          })
        );
  return [leaf, ...next, ...bladders];
}

function water(p, i) {
  const f = p?.f;
  const a = p?.phase + i * m.TURN;
  const k =
    1 +
    i * (f === 'kelp' ? 89 : f === 'hornwort' ? 397 : f === 'wrack' ? 31 : f === 'cattail' ? 13 : f === 'bulrush' ? 1 : 3) +
    (f === 'hyacinth' ? L.min(i, 2) * 390 : 0);
  const h = 0.66 + 0.34 * b.draw(p, k);
  const foot = m.radial(a, Math.sqrt(i / p?.n) * (f === 'kelp' ? 0.092 : 0.31));
  const path = (t) =>
    L.add(
      L.add(L.add(foot, L.mul(m.UP, h * t)), L.mul(m.radial(a), 0.21 * t * t)),
      L.mul(m.radial(p?.phase), 0.063 * Math.sin(t * 7 + i) * t)
    );
  if (L.inn(f, ['lettuce', 'eelgrass'])) {
    return [
      b.blade(p, k + 2, foot, a, 0.28, h, p?.w, p?.base, {
        mid: path,
        twist: b.signed(p, k + 1) * 2.74,
        fold: 0.26,
        ripple: f === 'lettuce' ? 0.51 : 0.1,
        rows: L.truthy(p?.close) ? 24 : 16,
        cols: f === 'lettuce' ? 10 : 2,
        power: 0.32,
        flare: f === 'lettuce' ? 1.06 : 0.0,
        minRows: 5,
      }),
    ];
  } else if (L.inn(f, ['kelp', 'hornwort'])) {
    return [
      b.sweep(p, path, 0.004, p?.base, {
        rows: 19,
        minRows: 5,
      }),
      ...(() => {
        const items = [];
        for (let j = 1, jEnd = 22; j <= jEnd; j++) {
          for (const partValue of frond(p, k + 1 + (j - 1) * (f === 'kelp' ? 4 : 18), path, a, j)) items.push(partValue);
        }
        return items;
      })(),
    ];
  } else if (f === 'wrack') {
    return branch(p, k + 1, foot, a, h * 0.38, 3);
  } else if (f === 'hyacinth') {
    const tip = m.radial(a, 0.48, 0.38 + 0.19 * b.draw(p, k + 1));
    const top = m.radial(a, 0.13, 0.98);
    const spike = i >= 2 ? [] : [b.stem(p, m.ZERO, top, 0.017, 0.009, p?.base), ...flower.hyacinth(p, k + 3, top)];
    return [
      b.stem(p, m.ZERO, tip, 0.049, 0.025, p?.base),
      b.bead(p, L.mul(tip, 0.49), 0.079, 0.137, p?.base, {
        axis: m.unit(tip),
      }),
      b.blade(p, k + 2, tip, a, 0.166, 0.172, 0.147, p?.base, {
        fold: 0.44,
        power: 0.44,
      }),
      ...spike,
    ];
  } else {
    const leaves =
      f === 'cattail'
        ? (() => {
            const items = [];
            for (let j = 0, jEnd = 3; j <= jEnd; j++) {
              const z = k + 1 + 3 * j;
              items.push(
                b.blade(p, z + 2, foot, a + j * m.TURN, 0.33, 0.51 + 0.37 * b.draw(p, z), 0.021, p?.base, {
                  power: 0.49,
                  arch: 0.14,
                  twist: b.signed(p, z + 1),
                })
              );
            }
            return items;
          })()
        : [];
    return [
      b.sweep(p, path, (t) => p?.w * (0.83 - 0.4 * t), p?.base, {
        rows: 9,
        cols: 6,
      }),
      ...flower.spike(p, path),
      ...leaves,
    ];
  }
}

function pitcher(p, k, a, d, h, i) {
  const w = p?.w;
  const path = (t) => m.radial(a, (0.05 + (0.33 * i) / p?.n) * t, h * t);
  const radius = (t) => w * (0.22 + 0.62 * t + 0.22 * t ** 14);
  const tip = path(1.0);
  return [
    b.sweep(p, path, radius, p?.base, {
      rows: 18,
      cols: L.truthy(p?.close) ? 24 : 12,
      minRows: 6,
      minCols: 7,
      paint: (t, x, c, pt) =>
        b.mix(c, p?.accent, 0.51 * L.max(0.0, Math.sin(x * 13 + Math.sin(33 * t))) ** 8 * t + 0.31 * t ** 9),
    }),
    b.sweep(
      p,
      (t) => path(0.79 + 0.21 * t),
      (t) => 0.89 * radius(0.79 + 0.21 * t),
      L.mul(p?.accent, 0.28),
      {
        rows: 6,
        cols: 12,
      }
    ),
    b.patch(
      7,
      18,
      2,
      (u, t, j, iLocal) => [
        L.add(
          L.add(tip, L.mul(m.radial(u * b.TAU), w * (1 + 0.13 * Math.cos(t * b.TAU)))),
          L.mul(m.UP, w * 0.13 * Math.sin(t * b.TAU))
        ),
        p?.accent,
      ],
      {
        wrap: true,
        minRows: 4,
        minCols: 7,
      }
    ),
    b.blade(p, k, L.sub(tip, L.mul(d, w)), d, w * 1.91, w * 0.66, w * 1.19, p?.base, {
      arch: w * 0.65,
      fold: -0.26,
      ripple: 0.12,
    }),
  ];
}

function trap(p, tip, dir, side, sign, angle) {
  const w = p?.w;
  const edge = (u, t) =>
    L.add(
      L.add(
        L.add(tip, L.mul(dir, w * (1.89 - 1.87 * Math.cos(Math.PI * u)))),
        L.mul(side, sign * 1.55 * w * Math.sin(Math.PI * u) * t * Math.cos(angle))
      ),
      L.mul(m.UP, 1.55 * w * t * Math.sin(Math.PI * u) * Math.sin(angle))
    );
  const panel = b.patch(6, L.truthy(p?.close) ? 20 : 12, 2, (u, t, j, i) => [edge(u, t), b.mix(p?.accent, p?.base, t ** 4)], {
    minRows: 2,
    minCols: 6,
  });
  return [
    panel,
    ...(() => {
      const items = [];
      for (let j = 1, jEnd = 13; j <= jEnd; j++) {
        const pt = edge(j / 14, 1.0);
        const to_tip = L.add(L.add(pt, L.mul(m.UP, w * 0.55)), L.mul(side, -sign * w * 0.21 * Math.sin(angle)));
        items.push(
          b.stem(p, pt, to_tip, w * 0.048, w * 0.001, p?.base, {
            cols: 3,
            fine: j % 2 === 0,
          })
        );
      }
      return items;
    })(),
  ];
}

function carnivore(p, i) {
  const w = p?.w;
  const k = 1 + i * (p?.f === 'pitcher' ? 2 : p?.f === 'sundew' ? 38 : 4);
  const a = p?.phase + i * m.TURN;
  const d = m.radial(a);
  const side = m.radial(a + Math.PI / 2);
  const h = 0.65 + 0.35 * b.draw(p, k);
  if (p?.f === 'pitcher') {
    return pitcher(p, k + 1, a, d, h, i);
  } else {
    const rise = h * (0.39 + 0.63 * b.signed(p, k + 1));
    const tip = L.add(L.mul(d, h), L.mul(m.UP, rise));
    const leaf = b.blade(p, k + 2, m.ZERO, d, h, rise, w * 0.87, p?.base, {
      arch: 0.14,
      fold: 0.24,
    });
    const head =
      p?.f === 'sundew'
        ? (() => {
            const red = m.linear('#f07357');
            return [
              b.bead(p, tip, w * 1.28, w * 0.36, p?.base),
              ...(() => {
                const items = [];
                for (let j = 0, jEnd = 34; j <= jEnd; j++) {
                  const dir = m.radial(m.TURN * j);
                  const at = L.add(tip, L.mul(dir, w * Math.sqrt(j / 35)));
                  const end = L.add(L.add(at, L.mul(dir, w * 0.49)), L.mul(m.UP, w * (0.73 + 0.29 * b.draw(p, k + 3 + j))));
                  for (const partValue of [
                    b.stem(p, at, end, w * 0.047, w * 0.029, p?.accent, {
                      cols: 3,
                      fine: j % 3 !== 0,
                    }),
                    b.bead(p, end, w * 0.105, w * 0.128, red, {
                      cols: 5,
                      rows: 3,
                      fine: j % 3 !== 0,
                    }),
                  ])
                    items.push(partValue);
                }
                return items;
              })(),
            ];
          })()
        : (() => {
            const items = [];
            for (const sign of [-1, 1] ?? []) {
              for (const partValue of trap(p, tip, d, side, sign, 0.29 + b.draw(p, k + 3) * 0.94)) items.push(partValue);
            }
            return items;
          })();
    return [leaf, ...head];
  }
}

export function grow(settings) {
  const f = settings?.m?.form;
  const p = {
    ...settings,
    f,
    n: settings?.m?.count,
    w: settings?.m?.width,
    tiny: f === 'duckweed',
    star: f === 'nouchali',
    white: f === 'whiteLotus',
  };
  if (L.inn(f, ['lily', 'nouchali', 'whiteLotus', 'duckweed'])) {
    return lily(p);
  } else if (L.inn(f, ['pitcher', 'sundew', 'flytrap'])) {
    return (() => {
      const items = [];
      for (let i = 0, iEnd = p?.n - 1; i <= iEnd; i++) {
        for (const partValue of carnivore(p, i)) items.push(partValue);
      }
      return items;
    })();
  } else {
    return (() => {
      const items = [];
      for (let i = 0, iEnd = p?.n - 1; i <= iEnd; i++) {
        for (const partValue of water(p, i)) items.push(partValue);
      }
      return items;
    })();
  }
}
