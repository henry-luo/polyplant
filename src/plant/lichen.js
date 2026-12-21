// Port of plant/lichen.ls.
// Adapted from TreeGen nature/carpets.js. The discs sit on the thallus.
// Leaf-like lobes, open cups and branched podetia share the ground frame.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as forks from '../botany/forks.js';

function rosette(p, k, foot, a, r) {
  const shield = p?.f === 'shield';
  const hood = p?.f === 'hood';
  const lung = p?.f === 'lungwort';
  const n = L.truthy(shield) ? 20 : L.truthy(lung) ? 4 : L.truthy(hood) ? 11 : p?.f === 'hammer' ? 5 : 10;
  const blades = (() => {
    const items = [];
    for (let j = 0, jEnd = n - 1; j <= jEnd; j++) {
      const d = a + (L.truthy(lung) || p?.f === 'hammer' ? (j - 1.5) * 0.74 : j * m.TURN);
      const size = r * (1 + 0.18 * b.signed(p, k + j)) * (L.truthy(lung) ? 1.52 : 1 - (0.64 * j) / n);
      const w = L.truthy(shield) ? 0.259 : L.truthy(hood) ? 0.213 : L.truthy(lung) ? 0.227 : 0.44;
      items.push(
        b.blade(
          p,
          k + j + 32,
          foot,
          d,
          size,
          size * (L.truthy(shield) ? 0.072 + j * 0.004 : L.truthy(hood) ? 0.27 : 0.16),
          size * w,
          p?.f === 'hammer' ? L.mul(p?.base, 1.44) : p?.base,
          {
            power: p?.f === 'hammer' ? 0.19 : L.truthy(lung) ? 0.27 : L.truthy(hood) ? 0.31 : 0.55,
            fold: L.truthy(hood) ? -0.84 : 0.13,
            ripple: 0.148,
            flare: 0.63,
            twist: (L.truthy(hood) ? 1.36 : 0.31) * b.signed(p, k + j + 60),
            arch: size * 0.091,
            tile: 3,
            mid: !L.truthy(hood) ? null : (t) => L.add(foot, m.radial(d, size * t, size * (0.14 * t + 0.28 * t ** 5))),
            rows: L.truthy(lung) ? 34 : L.truthy(p?.close) ? 21 : 14,
            cols: L.truthy(p?.close) ? 10 : 6,
            minRows: 4,
            edge: (t, x) =>
              p?.f === 'hammer'
                ? 0.66 + 0.33 * Math.cos(5 * Math.PI * t + 2 * x)
                : L.truthy(lung)
                  ? 0.79 + 0.41 * Math.sin(7 * Math.PI * t + 2 * x)
                  : 1 + 0.185 * Math.sin(7 * Math.PI * t + 2 * x) + 0.093 * Math.cos(14 * Math.PI * t),
            paint: (t, x, c) => {
              const veins = Math.abs(Math.sin(13 * x + 3 * Math.sin(9 * t)) * Math.cos(19 * t - 3 * x));
              const relief = L.truthy(lung) || p?.f === 'hammer' ? 0.43 * (1 - veins) ** 7 : 0.0;
              if (L.truthy(hood)) {
                return b.mix(L.mul(c, 1.56), [0.019, 0.017, 0.02], Math.abs(x) ** 8 * t ** 3);
              } else {
                return b.mix(c, p?.accent, 0.123 + 0.72 * Math.abs(x) ** 3 + 0.08 * Math.cos(14 * x + t * 13) + relief);
              }
            },
          }
        )
      );
    }
    return items;
  })();
  if (!L.truthy(shield)) {
    return blades;
  } else {
    return [
      ...blades,
      ...(() => {
        const items = [];
        for (let j = 0, jEnd = 12; j <= jEnd; j++) {
          const pt = L.add(foot, m.radial(a + j * m.TURN, Math.sqrt(j / 13) * 0.47 * r, r * 0.14));
          const radius = r * (0.033 + 0.052 * b.draw(p, k + j + 81));
          items.push(
            b.bead(p, pt, radius, radius * 0.55, p?.f === 'shield' ? [0.74, 0.32, 0.02] : p?.base, {
              shape: (z, u) => 1 + 0.61 * z,
              paint: (t, u, c, x) => b.mix(c, p?.accent, L.max(0.0, 1 - Math.abs(t - 0.636) * 5)),
            })
          );
        }
        return items;
      })(),
    ];
  }
}

function cup(p, k, foot, a, r, h, c) {
  const red = p?.f === 'redcup';
  const path = (t) => L.add(foot, m.radial(a, 0.133 * t, h * t));
  const top = path(1);
  const bowl = b.patch(
    16,
    29,
    3,
    (u, t, j, i) => {
      const d = u * b.TAU;
      const q = 1 - Math.abs(2 * t - 1);
      const rim = 0.028 * Math.cos(7 * d + a);
      const w = t < 0.5 ? 0.25 + 0.75 * q ** 2 : q ** 0.67;
      return [
        L.add(path(0.46 + 0.54 * q), m.radial(d, r * w * (1 + rim), q * rim * h + 0.19 * h * (t < 0.5 ? 0 : 1 - q))),
        b.mix(c, p?.accent, L.truthy(red) ? q ** 18 : 0.25 * q),
      ];
    },
    {
      wrap: true,
      minRows: 6,
      minCols: 8,
    }
  );
  return [
    b.sweep(
      p,
      (t) => path(t * 0.53),
      (t) => r * (0.26 + 0.065 * t),
      c,
      {
        rows: 6,
        cols: 8,
      }
    ),
    bowl,
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = L.truthy(red) ? 9 : 2; j <= jEnd; j++) {
        const d = a + j * m.TURN;
        items.push(
          b.bead(
            p,
            L.add(top, m.radial(d, r * (1 + 0.028 * Math.cos(7 * d + a)), h * 0.028 * Math.cos(7 * d + a))),
            (L.truthy(red) ? 0.23 + 0.17 * b.draw(p, k + j) : 0.143) * r,
            (L.truthy(red) ? 0.31 : 0.128) * r,
            L.truthy(red) ? p?.accent : [0.22, 0.076, 0.062],
            {
              rows: 4,
              cols: 6,
            }
          )
        );
      }
      return items;
    })(),
  ];
}

function strap(p, k, foot, a, h, w, c, depth) {
  const d = a + 0.74 * b.signed(p, k);
  const path = (t) => L.add(foot, m.radial(d + 0.31 * Math.sin(5 * t), h * t * 0.86, h * t));
  const blade = b.blade(p, k, foot, d, h, h, w, c, {
    mid: path,
    rows: 9,
    cols: 4,
    power: 0.21,
    ripple: 0.21,
    twist: 0.71,
    tile: 3,
    paint: (t, x, v) => b.mix(v, p?.accent, 0.24 + 0.54 * t),
  });
  if (depth === 0) {
    return [blade];
  } else {
    return [
      blade,
      ...(() => {
        const items = [];
        for (let i = 0, iEnd = 1; i <= iEnd; i++) {
          for (const partValue of strap(
            p,
            k * 2 + i,
            path(0.87),
            d + (i === 0 ? -1.06 : 1.06),
            h * 0.79,
            w * 0.73,
            b.mix(c, p?.accent, 0.36),
            depth - 1
          ))
            items.push(partValue);
        }
        return items;
      })(),
    ];
  }
}

function lobes(p, k, foot, a, h, c) {
  return (() => {
    const items = [];
    for (let j = 0, jEnd = 5; j <= jEnd; j++) {
      const d = a + j * m.TURN;
      const size = h * (0.56 + 0.54 * b.draw(p, k + j));
      for (const partValue of (() => {
        const items = [];
        for (const s of [-1, 1] ?? []) {
          const mid = (t) =>
            L.add(
              L.add(foot, m.radial(d, 0.31 * t + 0.052 * Math.sin(5 * t), size * t)),
              L.mul(m.radial(d + s * 1.5), L.max(0.0, t - 0.54) * 0.41)
            );
          items.push(
            b.blade(p, k + j, foot, d, 0.4, size, 0.109, c, {
              mid,
              rows: 15,
              cols: 5,
              fold: 0.52,
              twist: s * 0.83,
              ripple: 0.32,
              tile: 3,
              edge: (t, x) => 1 + 0.31 * Math.sin(28 * t + x),
              paint: (t, x, tint) => b.mix(tint, p?.accent, 0.33 * t + 0.4 * Math.abs(x) ** 5),
            })
          );
        }
        return items;
      })())
        items.push(partValue);
    }
    return items;
  })();
}

function dog(p, k, foot, a, r) {
  return (() => {
    const items = [];
    for (let i = 0, iEnd = 4; i <= iEnd; i++) {
      const d = a + i * m.TURN;
      const loc = (u, t) => {
        const x = u * 2 - 1;
        const y = t * t * (0.13 + 0.12 * x * x + 0.081 * Math.sin(d + 6 * x));
        const w = 0.4 * (0.034 + Math.sin(Math.PI * t) ** 0.29) * (1 + 0.154 * Math.sin(19 * t + 4 * x));
        return L.add(L.add(foot, m.radial(d, r * t, r * y)), m.radial(d + Math.PI / 2, r * x * w));
      };
      for (const partValue of [
        b.patch(
          24,
          16,
          3,
          (u, t, j, z) => {
            const edge = L.max(Math.abs(2 * u - 1), t) ** 17;
            return [loc(u, t), b.mix(p?.base, p?.accent, edge)];
          },
          {
            minRows: 4,
            minCols: 5,
          }
        ),
        ...(() => {
          const items = [];
          for (let j = 0, jEnd = 17; j <= jEnd; j++) {
            const t = 0.47 + 0.03 * j;
            const pt = loc(j % 2, t);
            items.push(
              b.stem(
                p,
                pt,
                L.sub(pt, L.mul(L.mul(m.UP, r), 0.042 + 0.063 * b.draw(p, k + 18 * i + j))),
                0.009,
                0.002,
                p?.accent,
                {
                  cols: 4,
                  fine: true,
                }
              )
            );
          }
          return items;
        })(),
      ])
        items.push(partValue);
    }
    return items;
  })();
}
// Contiguous concentric growth fronts on exposed rock.

function crust(p, k, i) {
  const n = 9 + 9 * i;
  const r = 0.122 * i;
  return (() => {
    const items = [];
    for (let j = 0, jEnd = n - 1; j <= jEnd; j++) {
      const d = p?.phase + i * m.TURN + (j * b.TAU) / n;
      const at = m.radial(d, r);
      const c = b.varied(p, k + j, p?.base, 0.58);
      for (const partValue of [
        b.blade(p, k + j, at, d, 0.235 + 0.029 * b.signed(p, k + j), 0.024, 0.063, c, {
          tile: 3,
          rows: 10,
          cols: 4,
          power: 0.33,
          fold: 0.19,
          ripple: 0.29,
          flare: 0.32,
          paint: (t, x, v) => b.mix(v, p?.accent, 0.29 * Math.abs(x) ** 3),
        }),
        ...(i < 7 && j % 2 === 0
          ? [
              b.bead(p, L.add(at, L.mul(m.UP, 0.055)), 0.045, 0.027, L.mul(c, 0.54), {
                rows: 5,
                cols: 7,
                paint: (t, u, v, x) => b.mix(v, p?.accent, 0.79 * (1 - Math.abs(t - 0.6)) ** 8),
              }),
            ]
          : []),
      ])
        items.push(partValue);
    }
    return items;
  })();
}

function colony(p, i) {
  const k = i * 151 + 1;
  const a = i * m.TURN + p?.phase;
  const q = Math.sqrt(i / p?.m?.count);
  const r = p?.m?.width * (1 + 0.24 * b.signed(p, k));
  const foot = m.radial(
    a,
    q *
      (p?.f === 'fork'
        ? 0.66
        : p?.f === 'star'
          ? 0.52
          : p?.f === 'shield'
            ? 1.1
            : p?.f === 'lungwort'
              ? 0.937
              : p?.f === 'reindeer'
                ? 0.53
                : 1.01)
  );
  const h = (1 - 0.25 * q) * (0.68 + 0.32 * b.draw(p, k + 1));
  const c = b.varied(p, k + 2, p?.base, 0.59);
  const path = (t) => L.add(foot, m.radial(a, t * (0.087 + 0.07 * Math.sin(t * 4 + i)), t * h));
  if (p?.f === 'dog') {
    return dog(p, k, foot, a, r);
  } else if (p?.f === 'sunburst') {
    return crust(p, k, i);
  } else if (L.inn(p?.f, ['reindeer', 'star', 'fork'])) {
    const fork = p?.f === 'fork';
    const w = p?.f === 'star' ? 0.042 : L.truthy(fork) ? 0.03 : 0.029;
    return [
      ...forks.tuft(p, 1000 + k, foot, a, h * (L.truthy(fork) ? 0.29 : 0.328), w, 5, q * 0.66, c),
      ...(L.truthy(fork)
        ? forks.tuft(p, 2800 + k, foot, a - 1, h * 0.183, 0.023, 4, 0.64, c)
        : forks.tuft(p, 2000 + k, foot, a + 2, h * 0.239, w * 0.82, 4, p?.f === 'reindeer' ? 0.49 : 0.94, c)),
    ];
  } else if (p?.f === 'oakmoss') {
    return (() => {
      const items = [];
      for (let j = 0, jEnd = 3; j <= jEnd; j++) {
        for (const partValue of strap(p, k + j, L.mul(foot, 0.37), a + j * m.TURN, h * 0.34, 0.058, c, 3)) items.push(partValue);
      }
      return items;
    })();
  } else if (p?.f === 'iceland') {
    return lobes(p, k, foot, a, h, c);
  } else if (L.inn(p?.f, ['pixie', 'redcup'])) {
    return cup(p, k, foot, a, r, h, p?.f === 'redcup' ? b.mix(c, [0.78, 0.72, 0.59], 0.53) : c);
  } else if (p?.f === 'soldiers') {
    return [
      b.sweep(p, path, (t) => r * (0.61 - 0.27 * Math.sin(t * Math.PI) + 0.29 * t ** 6), c, {
        rows: 9,
        cols: 8,
      }),
      ...L.range(0, 4).map((j) =>
        b.bead(
          p,
          L.add(path(1), L.mul(m.radial(a + j * m.TURN), r * 0.56)),
          r * (0.24 + 0.29 * b.draw(p, k + 21 + j)),
          r * (0.28 + 0.28 * b.draw(p, k + 3 + j)),
          p?.accent,
          {
            rows: 4,
            cols: 7,
          }
        )
      ),
      ...L.range(0, 8).map((j) =>
        b.blade(
          p,
          k + 9 + 2 * j,
          path(0.15 * b.draw(p, k + 8 + 2 * j)),
          a + j * m.TURN,
          0.211,
          0.094,
          0.051,
          b.mix(c, [0.65, 0.74, 0.53], 0.41),
          {
            fold: 0.52,
            rows: 5,
            cols: 2,
          }
        )
      ),
    ];
  } else {
    return rosette(p, k, foot, a, r * (p?.f === 'lungwort' ? 1.87 : 1));
  }
}

export function grow(settings) {
  const p = {
    ...settings,
    f: settings?.m?.form,
    base: settings?.m?.form === 'shield' && settings?.leaf === '#c47616' ? [0.69, 0.59, 0.096] : settings?.base,
    accent: settings?.m?.form === 'shield' && settings?.tips === '#ffd750' ? [0.91, 0.85, 0.39] : settings?.accent,
  };
  return (() => {
    const items = [];
    for (let i = 0, iEnd = p?.m?.count - 1; i <= iEnd; i++) {
      for (const partValue of colony(p, i)) items.push(partValue);
    }
    return items;
  })();
}
