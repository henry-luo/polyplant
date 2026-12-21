// Port of plant/edible.ls.
// TreeGen nature/edible.js. The cane keeps the petiole and peduncle.
// The flower, fruit, calyx and its fine details share one Flora range.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as flora from '../flora/edible.js';

export const FORMS = [
  'raspberry',
  'blackberry',
  'redcurrant',
  'blackcurrant',
  'gooseberry',
  'cranberry',
  'cloudberry',
  'woodberry',
  'basil',
  'mint',
  'sage',
  'thyme',
  'chives',
  'dill',
  'parsley',
  'coriander',
];

function notch(t, n) {
  return 1 - 0.14 * (0.5 + 0.5 * Math.sin(n * b.TAU * t)) ** 2;
}

function leaflet(p, k, pt, d, i) {
  const lobed = L.truthy(p?.currant) ? p?.currant : L.inn(p?.f, ['gooseberry', 'cloudberry']);
  const size =
    p?.w * (L.truthy(p?.cane) ? 0.76 : L.truthy(p?.cran) ? 1.41 : 1.0) * (1 - 0.15 * Math.abs(i)) * (0.81 + 0.33 * b.draw(p, k));
  return b.blade(
    p,
    k + 3,
    pt,
    d + i * 1.11,
    size * (L.truthy(lobed) ? 2.03 : L.truthy(p?.cran) ? 3.3 : 2.45),
    size * (0.42 + 0.96 * b.signed(p, k + 1)),
    size,
    p?.base,
    {
      power: L.truthy(lobed) ? 0.49 : 0.68,
      flare: p?.f === 'woodberry' ? 0.64 : 0.0,
      fold: 0.21,
      twist: b.signed(p, k + 2) * 0.46,
      rows: L.truthy(p?.close) ? 18 : 10,
      cols: L.truthy(p?.close) ? 6 : 4,
      ripple: L.truthy(p?.cran) ? 0.0 : 0.06,
      arch: 0.44 * size,
      edge: (t, x) =>
        L.truthy(p?.cran)
          ? 1.0
          : L.truthy(lobed)
            ? (1 + 0.21 * Math.sin(t * 5 * Math.PI + 0.7)) * (1 + 0.18 * Math.abs(x)) * notch(t, 7)
            : notch(t, 9),
    }
  );
}

function node(p, path, a, i, n, acc, j) {
  const at = path(L.truthy(p?.low) ? 1.0 : 0.085 + (0.89 * (j + 0.4)) / n);
  const d = a + m.TURN * j + i * 0.74;
  const pt = L.add(
    L.add(at, L.mul(m.radial(d), L.truthy(p?.low) ? 0.046 : L.truthy(p?.cran) ? 0.017 : p?.w * 0.83)),
    L.mul(m.UP, 0.033)
  );
  const leaves =
    L.truthy(p?.cane) || p?.f === 'woodberry'
      ? L.range(-1, 1).map((h) => leaflet(p, acc?.k + 4 * (h + 1), pt, d, h))
      : [leaflet(p, acc?.k, pt, d, 0)];
  const thorn =
    j > 0 && L.inn(p?.f, ['blackberry', 'gooseberry'])
      ? [
          b.stem(p, at, L.sub(L.add(at, L.mul(m.radial(d + Math.PI), 0.028)), L.mul(m.UP, 0.019)), 0.007, 0.0004, p?.wood, {
            fine: true,
          }),
        ]
      : [];
  const k = acc?.k + 4 * L.len(leaves);
  const cluster =
    L.truthy(p?.low) || j < 2 || j % (L.truthy(p?.cran) ? 5 : 3) !== 0
      ? {
          k,
          parts: [],
        }
      : (() => {
          const tip = L.add(
            L.add(at, L.mul(m.radial(d + 1.8), L.truthy(p?.cran) ? 0.124 : L.truthy(p?.cane) ? 0.281 : 0.189)),
            L.mul(m.UP, L.truthy(p?.cran) ? 0.115 : -0.047)
          );
          const berry = flora.berry(p, k, tip, i);
          return {
            k: berry?.k,
            parts: [b.stem(p, at, tip, 0.0044, 0.0027, p?.base), ...berry?.parts],
          };
        })();
  return {
    k: cluster?.k,
    parts: [...acc?.parts, b.stem(p, at, pt, 0.0048, 0.0036, p?.base), ...leaves, ...thorn, ...cluster?.parts],
  };
}

function berries(p, k, i, a) {
  const q = Math.sqrt((i + 0.2) / p?.n);
  const h = 0.71 + b.draw(p, k) * 0.36;
  const black = p?.f === 'blackberry';
  const path = (t) =>
    m.radial(
      a + 0.19 * Math.sin(t * 4 + i),
      L.truthy(p?.cran)
        ? 0.14 + 1.66 * t
        : L.truthy(p?.low)
          ? q * (0.49 + 0.68 * t)
          : 0.093 * q + q * t ** 1.37 * (L.truthy(black) ? 1.33 : 0.78),
      L.truthy(p?.cran)
        ? 0.064 + 0.104 * Math.sin(t * Math.PI) + 0.036 * Math.sin(i + t * 12)
        : h * t * (1 - (L.truthy(p?.cane) ? q * q * t * (L.truthy(black) ? 0.88 : 0.53) : 0.22 * q))
    );
  const stem = b.sweep(p, path, (t) => (L.truthy(p?.low) ? 0.021 : L.truthy(p?.cran) ? 0.012 : 0.013) * (1 - 0.58 * t), p?.wood, {
    rows: L.truthy(p?.close) ? 17 : 11,
    cols: 6,
    minRows: 5,
  });
  const n = L.truthy(p?.low) ? 1 : L.truthy(p?.cran) ? 16 : L.truthy(p?.cane) ? 10 : 8;
  const nodes = [
    {
      k: k + 1,
      parts: [stem],
    },
    ...L.range(0, n - 1),
  ].reduce((acc, j) => node(p, path, a, i, n, acc, j));
  if (!L.truthy(p?.low)) {
    return nodes;
  } else {
    const cloud = p?.f === 'cloudberry';
    const leaf = L.truthy(cloud)
      ? [
          b.blade(p, nodes?.k, path(0.43), a - 1.09, 0.39, 0.2, 0.205, p?.base, {
            power: 0.49,
            rows: 14,
            edge: (t, x) => 1 + 0.238 * Math.sin(t * 5 * Math.PI + 0.7),
            fold: 0.28,
          }),
        ]
      : [];
    const at = path(0.57);
    const tip = L.add(L.add(at, L.mul(m.radial(a + 0.87), 0.365)), L.mul(m.UP, L.truthy(cloud) ? 0.398 : 0.056));
    const berry = flora.berry(p, nodes?.k + L.len(leaf), tip, i);
    return {
      k: berry?.k,
      parts: [...nodes?.parts, ...leaf, b.stem(p, at, tip, 0.016, 0.009, p?.base), ...berry?.parts],
    };
  }
}

function frond(p, k, path, a, j) {
  const at = path(0.29 + 0.214 * j * (L.truthy(p?.dill) ? 0.56 : 1.0));
  const d = a + m.TURN * j;
  const size = L.truthy(p?.dill) ? 0.247 : 0.158;
  const end = L.add(L.add(at, L.mul(m.radial(d), size)), L.mul(m.UP, size * 0.61));
  const leaves = L.truthy(p?.dill)
    ? (() => {
        const items = [];
        for (const side of [-1, 1] ?? []) {
          for (let i = 0, iEnd = 8; i <= iEnd; i++) {
            const pt = b.mix(at, end, (i + 1) / 10);
            items.push(
              b.blade(
                p,
                k + i + (side === 1 ? 9 : 0),
                pt,
                d + side * (0.92 - i * 0.04),
                0.133 - 0.006 * i,
                0.065,
                p?.w,
                p?.base,
                {
                  arch: 0.014,
                  rows: 4,
                  cols: 2,
                  minRows: 2,
                  twist: side * 0.63,
                }
              )
            );
          }
        }
        return items;
      })()
    : (() => {
        const items = [];
        for (let i = -1, iEnd = 1; i <= iEnd; i++) {
          const w = p?.w * (1 - 0.181 * Math.abs(i));
          const z = k + 2 * (i + 1);
          items.push(
            b.blade(p, z + 1, end, d + i * 1.31, 2.22 * w, 0.49 * w, w, p?.base, {
              rows: L.truthy(p?.close) ? 21 : 14,
              cols: 4,
              edge: (t, x) => (0.67 + 0.39 * Math.cos(t * 6 * Math.PI - 1.47)) * notch(t, 8),
              power: 0.57,
              fold: 0.36,
              ripple: 0.114,
              twist: b.signed(p, z) * 0.61,
              flare: 0.51,
            })
          );
        }
        return items;
      })();
  return [b.stem(p, at, end, 0.006, 0.0024, p?.base), ...leaves];
}

function opposite(p, k, path, a, i) {
  const spikes = (L.truthy(p?.mint) || L.truthy(p?.sage) || L.truthy(p?.thyme)) && i % 3 !== 2;
  const n = L.truthy(p?.thyme) ? 10 : L.truthy(p?.mint) ? 8 : 6;
  const leaves = (() => {
    const items = [];
    for (let j = 0, jEnd = n - 1; j <= jEnd; j++) {
      for (let side = 0, sideEnd = 1; side <= sideEnd; side++) {
        const t = (j + 0.89) / (n + (L.truthy(spikes) ? 2 : 0));
        const w = p?.w * (0.63 + 0.54 * Math.sin(t * Math.PI));
        const d = a + side * Math.PI + (Math.PI * j) / 2;
        const z = k + 3 * (j * 2 + side);
        items.push(
          b.blade(
            p,
            z + 2,
            path(t),
            d,
            w * (L.truthy(p?.sage) ? 4.12 : L.truthy(p?.thyme) ? 2.53 : 2.92),
            w * (1.13 - t + b.signed(p, z) * 0.59),
            w,
            p?.base,
            {
              power: L.truthy(p?.sage) ? 0.44 : 0.72,
              flare: L.truthy(p?.sage) ? 0.45 : L.truthy(p?.mint) ? -0.69 : 0.0,
              rows: L.truthy(p?.close) ? 18 : 12,
              cols: 6,
              arch: w * (L.truthy(p?.sage) ? 0.49 : 0.95),
              fold: L.truthy(p?.mint) ? 0.29 : -0.19,
              edge: (tLocal, x) => (L.truthy(p?.mint) ? notch(tLocal, 8) : 1.0),
              twist: b.signed(p, z + 1) * 0.37,
              ripple: L.truthy(p?.mint) ? 0.078 : L.truthy(p?.sage) ? 0.049 : 0.033,
              paint: (tLocal, x, c) => b.mix(c, L.mul(p?.base, 1.63), L.max(0.0, 0.21 - 0.54 * Math.abs(x))),
            }
          )
        );
      }
    }
    return items;
  })();
  const head = L.truthy(spikes)
    ? flora.spike(p, k + 6 * n, path, a)
    : {
        k: k + 6 * n,
        parts: [],
      };
  return {
    k: head?.k,
    parts: [...leaves, ...head?.parts],
  };
}

function kitchen(p, k, i, a) {
  const q = Math.sqrt((i + 0.1) / p?.n);
  const h = (1 - q * (L.truthy(p?.thyme) ? 0.57 : 0.38)) * (0.79 + 0.36 * b.draw(p, k));
  const reach =
    q * (L.truthy(p?.thyme) ? 0.98 : L.truthy(p?.chives) ? 0.52 : L.truthy(p?.parsley) ? 0.624 : L.truthy(p?.dill) ? 0.26 : 0.5);
  const path = (t) =>
    m.radial(
      a + 0.16 * Math.sin(t * 5 + i),
      reach * (0.19 + 0.81 * t ** 1.56),
      h * t * (L.truthy(p?.chives) ? 1 - 0.42 * q * t : 1.0)
    );
  const girth = L.truthy(p?.chives) ? p?.w : L.truthy(p?.parsley) ? 0.009 : L.truthy(p?.thyme) ? 0.006 : 0.012;
  const stem = b.sweep(
    p,
    path,
    (t) => girth * (1 - (L.truthy(p?.chives) ? 0.995 * t ** 7 : 0.7 * t)),
    L.truthy(p?.thyme) ? m.linear('#8b663f') : b.varied(p, k + 1, p?.base),
    {
      rows: L.truthy(p?.close) ? 12 : 8,
      cols: L.truthy(p?.chives) ? 6 : 5,
      minRows: 3,
    }
  );
  const tip = path(1.0);
  const leaf =
    L.truthy(p?.parsley) && (p?.f === 'parsley' || i % 2 === 1)
      ? [
          b.blade(p, k + 2, tip, a, 2.14 * p?.w, 0.89 * p?.w, p?.w, p?.base, {
            power: 0.53,
            edge: (t, x) => 0.68 + 0.27 * Math.cos(t * 6 * Math.PI - 1.61),
            fold: 0.38,
            rows: 14,
          }),
        ]
      : [];
  const z = k + (L.truthy(p?.thyme) ? 1 : 2) + L.len(leaf);
  const head =
    (L.truthy(p?.chives) && i % 9 === 0) || L.truthy(p?.dill) || (p?.f === 'coriander' && i % 2 === 0)
      ? flora.umbel(p, z, tip)
      : {
          k: z,
          parts: [],
        };
  const rest = L.truthy(p?.chives)
    ? {
        k: head?.k,
        parts: [],
      }
    : L.truthy(p?.dill) || L.truthy(p?.parsley)
      ? {
          k: head?.k + (L.truthy(p?.dill) ? 108 : 18),
          parts: (() => {
            const items = [];
            for (let j = 0, jEnd = L.truthy(p?.dill) ? 5 : 2; j <= jEnd; j++) {
              for (const partValue of frond(p, head?.k + j * (L.truthy(p?.dill) ? 18 : 6), path, a, j)) items.push(partValue);
            }
            return items;
          })(),
        }
      : opposite(p, head?.k, path, a, i);
  return {
    k: rest?.k,
    parts: [stem, ...leaf, ...head?.parts, ...rest?.parts],
  };
}

export function grow(settings) {
  const f = settings?.m?.form;
  const low = L.inn(f, ['woodberry', 'cloudberry']);
  const p = {
    ...settings,
    f,
    n: settings?.m?.count,
    w: settings?.m?.width,
    low,
    cane: L.inn(f, ['blackberry', 'raspberry']),
    currant: L.inn(f, ['redcurrant', 'blackcurrant']),
    cran: f === 'cranberry',
    wood: b.mix(settings?.base, m.linear('#7c4932'), L.truthy(low) ? 0.18 : 0.8),
    dill: f === 'dill',
    thyme: f === 'thyme',
    chives: f === 'chives',
    parsley: L.inn(f, ['parsley', 'coriander']),
    mint: f === 'mint',
    sage: f === 'sage',
  };
  const batch = [
    {
      k: 1,
      parts: [],
    },
    ...L.range(0, p?.n - 1),
  ].reduce((acc, i) => {
    const a = p?.phase + i * m.TURN;
    const q =
      L.truthy(low) || L.truthy(p?.cane) || L.truthy(p?.currant) || L.truthy(p?.cran) || f === 'gooseberry'
        ? berries(p, acc?.k, i, a)
        : kitchen(p, acc?.k, i, a);
    return {
      k: q?.k,
      parts: [...acc?.parts, q?.parts],
    };
  });
  return (() => {
    const items = [];
    for (const q of batch?.parts ?? []) {
      for (const partValue of q) items.push(partValue);
    }
    return items;
  })();
}
