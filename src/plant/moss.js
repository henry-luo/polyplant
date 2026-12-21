// Port of plant/moss.ls.
// Terrestrial bryophytes from nature/forest-floor.js and carpets.js.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';

export const FORMS = ['cushion', 'haircap', 'bryum', 'sphagnum', 'feather', 'marchantia'];

function cushion(p, i, a) {
  const hair = p?.f === 'haircap';
  const k = 1 + i * (p?.f === 'haircap' ? 403 : 387);
  const r = 0.55 + 0.44 * b.draw(p, k);
  const pt = m.radial(a, p?.w * Math.sqrt(i / p?.n), 0.086 * b.draw(p, k + 1));
  const base = b.bead(p, pt, r, r * 0.57, b.varied(p, k + 2, p?.base), {
    rows: 10,
    cols: 14,
    shape: (z, u) => 1 + 0.079 * Math.cos(u * 9 + z * 8),
  });
  const leaves = (() => {
    const items = [];
    for (let j = 0, jEnd = 95; j <= jEnd; j++) {
      const q = Math.sqrt(j / 97);
      const at = L.add(L.add(pt, L.mul(m.radial(j * m.TURN), r * q)), L.mul(m.UP, r * 0.56 * Math.sqrt(1 - q * q)));
      const z = k + 3 + 4 * j + (L.truthy(hair) ? 2 * L.idiv(j + 12, 13) : 0);
      const c = b.varied(p, z + 2, b.mix(p?.base, p?.accent, b.draw(p, z + 1)));
      for (const partValue of [
        b.blade(p, z + 3, at, j * m.TURN, 0.088, 0.084 + b.draw(p, z) * 0.108, 0.047, c, {
          cols: 2,
          rows: 4,
          fine: j % 5 !== 0,
        }),
        ...(L.truthy(hair) && j % 13 === 0
          ? (() => {
              const tip = L.add(
                L.add(at, L.mul(m.radial(j), 0.18 * b.signed(p, z + 4))),
                L.mul(m.UP, 0.51 + b.draw(p, z + 5) * 0.42)
              );
              return [
                b.stem(p, at, tip, 0.008, 0.004, m.linear('#974731')),
                b.bead(p, tip, 0.032, 0.061, m.linear('#c58b45'), {
                  cols: 5,
                  rows: 4,
                }),
              ];
            })()
          : []),
      ])
        items.push(partValue);
    }
    return items;
  })();
  return [base, ...leaves];
}

function liverwort(p, i, a, r, h, foot, c, k) {
  const lobes = L.range(-1, 1).map((j) =>
    b.blade(p, k + j + 1, foot, a + j * 1.17, r * 2.7, 0.056, r * 0.86, c, {
      power: 0.42,
      ripple: 0.13,
      flare: 0.69,
      arch: 0.07,
      fold: 0.26,
      rows: L.truthy(p?.close) ? 18 : 11,
      edge: (t, x) => 1 + 0.21 * Math.sin(6 * Math.PI * t),
      paint: (t, x, cLocal) => b.mix(cLocal, p?.accent, 0.49 * L.max(0.0, 1 - 4 * Math.abs(x))),
    })
  );
  const top = L.add(L.add(foot, L.mul(m.radial(a), 0.18)), L.mul(m.UP, h));
  if (i % 3 !== 0) {
    return lobes;
  } else {
    return [
      ...lobes,
      b.stem(p, foot, top, 0.021, 0.014, p?.accent),
      b.patch(
        7,
        L.truthy(p?.close) ? 64 : 40,
        1,
        (u, t, j, iLocal) => {
          const d = u * b.TAU;
          const l = (0.012 + t) * (0.56 + 0.44 * Math.cos(4 * d) ** 4);
          return [L.sub(L.add(top, L.mul(m.radial(d), 0.249 * l)), L.mul(m.UP, 0.126 * l ** 2)), b.mix(p?.accent, c, t * 0.78)];
        },
        {
          wrap: true,
          minRows: 3,
          minCols: 16,
        }
      ),
    ];
  }
}

function frond(p, i, a, h, foot, c, k) {
  const path = (t) =>
    L.add(
      L.add(foot, L.mul(m.radial(a + 0.33 * Math.sin(3 * t + i)), 1.65 * t)),
      L.mul(m.UP, h * (t + 0.25 * Math.sin(t * Math.PI)))
    );
  return [
    ...L.range(0, 8).map((j) =>
      b.blade(p, k + j, foot, a + j * m.TURN, 0.55, 0.267, 0.118, c, {
        rows: 5,
        cols: 2,
        edge: (t, x) => 0.74 + 0.26 * Math.sin(t * 7 * Math.PI),
      })
    ),
    b.sweep(p, path, (t) => 0.024 * (1 - 0.9 * t), c, {
      rows: 11,
      cols: 5,
    }),
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = 28; j <= jEnd; j++) {
        const t = (j + 0.8) / 30;
        const size = 0.36 * (1 - t * t);
        items.push(
          b.blade(
            p,
            k + 9 + j,
            path(t),
            a + (j % 2 === 1 ? 1 : -1) * 1.06,
            size,
            0.071,
            0.064 * (1 - 0.62 * t),
            b.mix(c, p?.accent, 0.23 + 0.59 * t),
            {
              rows: L.truthy(p?.close) ? 15 : 9,
              cols: 2,
              minRows: 3,
              edge: (u, x) => 0.64 + 0.37 * Math.sin(9 * Math.PI * u),
              fold: 0.51,
              arch: size * 0.29,
            }
          )
        );
      }
      return items;
    })(),
  ];
}

function tuft(p, i, a, r, h, foot, c, k) {
  const silver = p?.f === 'bryum';
  const height = h * (L.truthy(silver) ? 0.475 : 0.71);
  const top = L.add(foot, L.mul(m.UP, height));
  const body = b.bead(p, L.add(foot, L.mul(m.UP, height * 0.48)), r * (L.truthy(silver) ? 1.49 : 1.27), height * 0.56, c, {
    rows: 7,
    cols: 9,
    shape: (z, x) => 1 + 0.12 * z,
  });
  const tips = L.truthy(silver)
    ? []
    : (() => {
        const items = [];
        for (let j = 0, jEnd = 6; j <= jEnd; j++) {
          const end = L.sub(L.add(top, L.mul(m.radial(a + j * m.TURN), r * 1.43)), L.mul(m.UP, r * 0.86));
          for (const partValue of [
            b.stem(p, top, end, 0.041, 0.031, c),
            ...L.range(0, 4).map((s) =>
              b.bead(p, b.mix(top, end, (s + 1) / 5), 0.061, 0.089, b.varied(p, k + j * 5 + s, b.mix(c, p?.accent, 0.57)), {
                rows: 3,
                cols: 5,
                fine: s % 2 === 0,
              })
            ),
          ])
            items.push(partValue);
        }
        return items;
      })();
  const blades = (() => {
    const items = [];
    for (let j = 0, jEnd = L.truthy(silver) ? 17 : 12; j <= jEnd; j++) {
      const t = j / 18;
      items.push(
        b.blade(
          p,
          k + j + (L.truthy(silver) ? 0 : 35),
          L.add(top, L.mul(m.UP, (t - 0.76) * r)),
          j * m.TURN + a,
          r * (1.58 - t),
          r * (0.34 + t),
          r * 0.39,
          b.mix(c, p?.accent, 0.26 + t * 0.71),
          {
            fold: 0.56,
            rows: 5,
            cols: 2,
            minRows: 2,
            arch: 0.051,
          }
        )
      );
    }
    return items;
  })();
  const capsule =
    L.truthy(silver) && i % 5 === 0
      ? (() => {
          const end = L.add(L.add(top, L.mul(m.radial(a), 0.143)), L.mul(m.UP, h * 0.79));
          return [
            b.stem(p, top, end, 0.012, 0.006, c),
            b.bead(p, end, 0.043, 0.091, p?.accent, {
              axis: m.unit(m.radial(a, 0.41, 0.912)),
            }),
          ];
        })()
      : [];
  return [body, ...tips, ...blades, ...capsule];
}

function carpet(p, i, a) {
  const feather = p?.f === 'feather';
  const liver = p?.f === 'marchantia';
  const k = 1 + i * (L.truthy(feather) ? 41 : L.truthy(liver) ? 6 : p?.f === 'bryum' ? 21 : 51);
  const q = Math.sqrt(i / p?.n);
  const r = p?.w * (1 + 0.24 * b.signed(p, k));
  const foot = m.radial(a, q * (L.truthy(feather) ? 0.579 : 1.01));
  const h = (1 - 0.25 * q) * (0.68 + 0.32 * b.draw(p, k + 1));
  const c = b.varied(p, k + 2, p?.base, 0.59);
  if (L.truthy(liver)) {
    return liverwort(p, i, a, r, h, foot, c, k + 3);
  } else if (L.truthy(feather)) {
    return frond(p, i, a, h, foot, c, k + 3);
  } else {
    return tuft(p, i, a, r, h, foot, c, k + 3);
  }
}

export function grow(settings) {
  const p = {
    ...settings,
    f: settings?.m?.form,
    w: settings?.m?.width,
    n: settings?.m?.count,
  };
  return (() => {
    const items = [];
    for (let i = 0, iEnd = p?.n - 1; i <= iEnd; i++) {
      const a = p?.phase + i * m.TURN;
      for (const partValue of L.inn(p?.f, ['cushion', 'haircap']) ? cushion(p, i, a) : carpet(p, i, a)) items.push(partValue);
    }
    return items;
  })();
}
