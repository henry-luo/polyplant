// Port of plant/wetland.ls.
// TreeGen nature/madagascar-water.js.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as flower from '../flora/wetland.js';
import * as v from '../lambda/scene/camera.js';

export const FORMS = ['lacePlant', 'mauritianus', 'typhonodorum', 'umbrellaSedge', 'islandSundew', 'yellowPitcher', 'redPitcher'];

// Build the ribs and cross veins separately so the windows stay open at
// every detail level. All ribbons share a single curved leaf surface.

function lace(p, i) {
  const a = p?.phase + m.TURN * i;
  const q = i / p?.n;
  const foot = m.radial(a, 0.19 * q, 0.161 + 0.127 * b.signed(p, 1 + 2 * i));
  const side = m.radial(a + Math.PI / 2);
  const reach = 0.19 + 0.55 * q;
  const rise = 0.815 - 0.71 * q + 0.124 * b.signed(p, 2 + 2 * i);
  const surface = (x, t) => {
    const width = p?.w * (0.015 + Math.sin(Math.PI * t) ** 0.762);
    return L.add(
      L.add(L.add(foot, m.radial(a, reach * t, rise * t + 0.201 * Math.sin(Math.PI * t))), L.mul(side, x * width)),
      L.mul(m.UP, width * (x * x * 0.29 + 0.18 * x * Math.sin(7 * t)))
    );
  };
  return [
    b.stem(p, m.ZERO, foot, 0.011, 0.006, p?.base),
    ...(() => {
      const items = [];
      for (let k = -5, kEnd = 5; k <= kEnd; k++) {
        const half = k === 0 ? 0.039 : 0.014;
        items.push(
          b.patch(26, 1, 1, (u, t, j, iLocal) => [surface(0.2 * k + half * (2 * u - 1), t), k === 0 ? p?.accent : p?.base], {
            flutter: true,
            minRows: 18,
          })
        );
      }
      return items;
    })(),
    ...L.range(1, 21).map((k) =>
      b.patch(1, 10, 1, (u, t, j, iLocal) => [surface(2 * u - 1, k / 22 + 0.0047 * (t - 0.5)), p?.base], {
        minCols: 9,
        flutter: true,
      })
    ),
  ];
}

function sedge(p, k, at, a, j) {
  const angle = a + m.TURN * j;
  const z = k + j * 3 + L.idiv(j + 1, 2);
  const leaf = b.blade(
    p,
    z + 2,
    at,
    angle,
    p?.w * (0.841 + 0.2 * b.signed(p, z)),
    0.038 + 0.097 * b.signed(p, z + 1),
    0.012,
    p?.base,
    {
      power: 0.664,
      flare: -0.876,
      arch: 0.04,
      flutter: true,
    }
  );
  if (j % 2 === 1) {
    return [leaf];
  } else {
    const tip = L.add(at, m.radial(angle, 0.059, 0.053 + 0.021 * b.signed(p, z + 3)));
    return [leaf, b.stem(p, at, tip, 0.002, 0.002, p?.base), ...flower.sedge(p, tip)];
  }
}

function banks(p, i, top) {
  const reed = p?.f === 'mauritianus';
  const sedge_mode = p?.f === 'umbrellaSedge';
  const q = i / p?.n;
  const a = p?.phase + m.TURN * i;
  const k = 1 + i * (L.truthy(reed) ? 96 : L.truthy(sedge_mode) ? 61 : 4);
  const root = L.truthy(reed) || L.truthy(sedge_mode) ? m.radial(a, q * (L.truthy(reed) ? 0.521 : 0.196)) : top;
  const h = (L.truthy(reed) || L.truthy(sedge_mode) ? 0.942 - 0.41 * q : 0.296 - 0.192 * q) + 0.071 * b.signed(p, k);
  const tip = L.add(root, m.radial(a, q * (L.truthy(reed) ? 0.152 : 0.298), h));
  const stem = b.stem(
    p,
    root,
    tip,
    L.truthy(reed) ? 0.009 : L.truthy(sedge_mode) ? 0.006 : 0.037,
    L.truthy(reed) ? 0.005 : L.truthy(sedge_mode) ? 0.004 : 0.014,
    p?.base
  );
  const parts = L.truthy(sedge_mode)
    ? (() => {
        const items = [];
        for (let j = 0, jEnd = 16; j <= jEnd; j++) {
          for (const partValue of sedge(p, k + 1, tip, a, j)) items.push(partValue);
        }
        return items;
      })()
    : L.truthy(reed)
      ? [
          ...(() => {
            const items = [];
            for (let j = 0, jEnd = 8; j <= jEnd; j++) {
              const z = k + 1 + 3 * j;
              const foot = b.mix(root, tip, 0.152 + j * 0.084);
              items.push(
                b.blade(
                  p,
                  z + 2,
                  foot,
                  a + j * Math.PI + 0.366 * b.signed(p, z),
                  p?.w * (1 - 0.041 * j),
                  0.018 + j * 0.014,
                  0.021,
                  p?.base,
                  {
                    arch: 0.072,
                    flutter: true,
                    twist: 0.48 * b.signed(p, z + 1),
                    flare: -0.628,
                  }
                )
              );
            }
            return items;
          })(),
          ...flower.reed(p, k + 28, tip, a),
        ]
      : [
          b.blade(p, k + 1, tip, a, 0.15 + 0.24 * q, 0.363 - 0.412 * q, p?.w * (1 - 0.205 * q), p?.base, {
            rows: 18,
            cols: 16,
            minRows: 8,
            minCols: 10,
            arch: 0.096,
            power: 0.629,
            flare: -0.713,
            flutter: true,
            edge: (t, x) => 1 - 0.181 * Math.sin(3 * Math.PI * t),
            paint: (t, x, c) => (Math.abs(x) < 0.051 ? p?.accent : c),
          }),
          ...(() => {
            const items = [];
            for (const [j, sign] of ([-1, 1] ?? []).entries()) {
              items.push(
                b.blade(p, k + 2 + j, tip, a + sign * 2.18, 0.176, -0.119, 0.087, p?.base, {
                  fold: 0.316,
                  flutter: true,
                })
              );
            }
            return items;
          })(),
        ];
  return [stem, ...parts];
}

function sundew(p, i, top) {
  const a = p?.phase + i * m.TURN;
  const q = i / p?.n;
  const start = L.mul(top, 0.105 + 0.895 * q);
  const center = L.add(start, m.radial(a, 0.291, 0.48 * q - 0.178));
  const tip = L.add(L.add(center, L.mul(m.radial(a), 0.173)), L.mul(m.UP, 0.146 * q));
  const side = m.radial(a + Math.PI / 2);
  return [
    b.stem(p, start, center, 0.006, 0.009, p?.base),
    b.blade(p, i + 1, center, a, 0.173, 0.146 * q, p?.w, p?.base, {
      flare: 0.776,
      flutter: true,
      arch: 0.01,
    }),
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = 20; j <= jEnd; j++) {
        const t = (j * b.TAU) / 21;
        const pt = L.add(b.mix(center, tip, 0.57 + 0.38 * Math.cos(t)), L.mul(side, 0.85 * p?.w * Math.sin(t)));
        const end = L.add(pt, m.radial(a + t, 0.039, 0.064));
        const fine = j % 3 !== 0;
        for (const partValue of [
          b.stem(p, pt, end, 0.0026, 0.0013, p?.accent, {
            cols: 3,
            fine,
          }),
          b.bead(p, end, 0.0067, 0.0078, p?.accent, {
            cols: 5,
            rows: 3,
            fine,
          }),
        ])
          items.push(partValue);
      }
      return items;
    })(),
  ];
}

function pitcher(p, i, top) {
  const red = p?.f === 'redPitcher';
  const k = 1 + i * 3;
  const rim = m.linear(L.truthy(red) ? '#e89a55' : '#b38c28');
  const a = p?.phase + i * m.TURN;
  const q = i / p?.n;
  const d = m.radial(a);
  const start = L.mul(top, 0.168 + 0.832 * q);
  const size = 0.286 + 0.102 * b.signed(p, k);
  const tip = L.add(L.add(start, L.mul(d, size)), L.mul(m.UP, q * 0.253));
  const leaf = b.blade(p, k + 1, start, a, size, q * 0.253, 0.069, p?.base, {
    flare: 0.122,
    fold: 0.31,
    power: 0.646,
    arch: 0.103,
    flutter: true,
  });
  const pt = L.add(tip, m.radial(a, 0.158, -0.094));
  const foot = [pt?.[0], L.max(0.017, tip?.[1] - 0.229), pt?.[2]];
  const stalk = b.sweep(p, (t) => L.sub(b.mix(tip, foot, t), L.mul(m.UP, 0.077 * Math.sin(Math.PI * t))), 0.004, p?.base, {
    rows: 10,
    cols: 5,
    minRows: 6,
  });
  const h = L.truthy(red) ? 0.243 : 0.303;
  const mid = (t) => L.add(foot, m.radial(a, (L.truthy(red) ? 0.055 : 0.041) * Math.sin(t * Math.PI * 0.5), h * t));
  const radius = (t) =>
    p?.w * (L.truthy(red) ? 0.496 + 0.63 * Math.sin(Math.PI * t) ** 0.71 + 0.27 * t ** 11 : 0.276 + 0.594 * t + 0.22 * t ** 11);
  const tilt = (ptLocal, c, t, x, axis, u, vv) => L.add(ptLocal, L.mul(m.UP, -0.29 * v.dot(L.sub(ptLocal, c), d) * t ** 4));
  const cup = b.sweep(p, mid, radius, p?.accent, {
    rows: 18,
    cols: 16,
    minRows: 9,
    minCols: 12,
    sculpt: tilt,
    paint: (t, x, c, ptLocal) => b.mix(c, rim, 0.29 * Math.sin(x * 11 + 21 * t) ** 8 + 0.44 * t ** 8),
  });
  const mouth = mid(1.0);
  const w = radius(1.0);
  const lip = b.patch(
    8,
    20,
    2,
    (u, t, j, iLocal) => {
      const edge = L.add(
        L.add(mouth, L.mul(m.radial(b.TAU * u), w * (1 + 0.109 * Math.sin(t * b.TAU)))),
        L.mul(m.UP, w * 0.126 * Math.cos(t * b.TAU))
      );
      return [tilt(edge, mouth, 1.0, null, null, null, null), L.mul(rim, 0.923 + 0.12 * Math.sin(17 * b.TAU * u))];
    },
    {
      minRows: 5,
      minCols: 12,
      wrap: true,
    }
  );
  const back = L.add(mouth, m.radial(a, -w, w * 0.29));
  return [
    leaf,
    stalk,
    cup,
    lip,
    b.blade(p, k + 2, back, a, 1.48 * w, 1.24 * w, 0.921 * w, p?.accent, {
      arch: w * 0.345,
      fold: -0.262,
      flutter: true,
    }),
  ];
}

export function grow(settings) {
  const f = settings?.m?.form;
  const p = {
    ...settings,
    f,
    w: settings?.m?.width,
    n: settings?.m?.count,
  };
  const top = L.mul(m.UP, f === 'islandSundew' ? 0.724 : f === 'redPitcher' ? 0.236 : f === 'yellowPitcher' ? 0.468 : 0.375);
  const base =
    f === 'typhonodorum'
      ? [
          b.sweep(
            p,
            (t) => L.mul(top, t),
            (t) => 0.101 - 0.047 * t + 0.006 * Math.cos(76 * t),
            m.linear('#695138'),
            {
              rows: 36,
              minRows: 9,
              minCols: 9,
            }
          ),
        ]
      : L.inn(f, ['islandSundew', 'redPitcher', 'yellowPitcher'])
        ? [b.stem(p, m.ZERO, top, f === 'islandSundew' ? 0.019 : 0.024, 0.012, p?.base)]
        : [];
  return [
    ...base,
    ...(() => {
      const items = [];
      for (let i = 0, iEnd = p?.n - 1; i <= iEnd; i++) {
        for (const partValue of f === 'lacePlant'
          ? lace(p, i)
          : f === 'islandSundew'
            ? sundew(p, i, top)
            : L.inn(f, ['redPitcher', 'yellowPitcher'])
              ? pitcher(p, i, top)
              : banks(p, i, top))
          items.push(partValue);
      }
      return items;
    })(),
  ];
}
