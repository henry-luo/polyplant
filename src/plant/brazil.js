// Port of plant/brazil.ls.
// TreeGen nature/brazil.js forest and campo forms. The aquatic species
// from this collection use river.ls and water.ls.
import * as L from '../lambda/core.js';
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';
import * as flora from '../flora/brazil.js';
import * as flower from '../flora/brush_bloom.js';

export const FORMS = [
  'montrichardia',
  'costus',
  'stricta',
  'carolinae',
  'imperialis',
  'carinata',
  'blanchetiana',
  'maculata',
  'sinningia',
  'syngonanthus',
  'paepalanthus',
  'vellozia',
  'variegata',
  'laciniosa',
];

function clamp(x) {
  return L.min(1.0, L.max(0.0, x));
}

function bank(p, i, a) {
  const k = 1 + i * 21;
  const foot = m.radial(a, 0.28 * Math.sqrt(i / p?.n));
  const top = L.add(foot, m.radial(a, 0.14, 0.52 + 0.3 * b.draw(p, k)));
  const leaves = (() => {
    const items = [];
    for (let j = 0, jEnd = 4; j <= jEnd; j++) {
      const d = a + j * m.TURN;
      const z = k + 1 + 4 * j;
      const pt = L.sub(top, L.mul(m.UP, 0.053 * j));
      const petiole = L.add(pt, m.radial(d, 0.127, 0.257 - 0.047 * j));
      const plane = {
        minRows: 5,
        fold: 0.23,
        twist: 0.21 * b.signed(p, z),
        flutter: true,
      };
      for (const partValue of [
        b.stem(p, pt, petiole, 0.007, 0.004, b.mix(p?.base, p?.accent, 0.24)),
        b.blade(p, z + 1, petiole, d, 0.292, 0.116 - 0.056 * j, p?.w, p?.base, {
          ...plane,
          flare: -0.72,
          power: 0.88,
        }),
        ...[-1, 1].map((side) =>
          b.blade(p, z + (side === 1 ? 3 : 2), petiole, d + side * 2.48, 0.128, -0.059, 0.52 * p?.w, p?.base, plane)
        ),
      ])
        items.push(partValue);
    }
    return items;
  })();
  return [b.stem(p, foot, top, 0.017, 0.012, p?.base), ...leaves];
}

function ginger(p, i, a) {
  const k = 1 + 23 * i + 20 * (i - L.idiv(i, 3));
  const foot = m.radial(a, 0.211 * Math.sqrt(i / p?.n));
  const h = 0.61 + 0.32 * b.draw(p, k);
  const node = (t) => L.add(L.add(foot, m.radial(a, 0.19 * t, h * t)), m.radial(a + 7 * t, 0.033));
  const nodes = (() => {
    const items = [];
    for (let j = 0, jEnd = 13; j <= jEnd; j++) {
      const at = node(j / 14);
      const z = k + 1 + 2 * (j - 3);
      for (const partValue of [
        b.stem(p, at, node((j + 1) / 14), 0.011, 0.011, p?.base),
        ...(j < 3
          ? []
          : [
              b.blade(p, z + 1, at, a + j * 0.99, 0.245, 0.072 - j * 0.009, p?.w, p?.base, {
                power: 0.67,
                arch: 0.054,
                twist: 0.26 * b.signed(p, z),
                flutter: true,
              }),
            ]),
      ])
        items.push(partValue);
    }
    return items;
  })();
  if (i % 3 === 2) {
    return nodes;
  } else {
    return [...nodes, ...flora.costus(p, k + 23, node(1.0), a)];
  }
}

function heliconia(p, i, a) {
  const k = 1 + i * 5 + 8 * L.idiv(i + 3, 4);
  const foot = m.radial(a, 0.108 * Math.sqrt(i / p?.n));
  const at = L.add(foot, m.radial(a, 0.16, 0.34 + 0.16 * b.draw(p, k)));
  const leaf = b.blade(p, k + 4, at, a, 0.21 + 0.18 * b.draw(p, k + 1), 0.24 + 0.23 * b.signed(p, k + 2), p?.w, p?.base, {
    power: 0.43,
    minRows: 5,
    twist: 0.42 * b.signed(p, k + 3),
    ripple: 0.086,
    arch: 0.109,
    flutter: true,
  });
  const bracts =
    i % 4 !== 0
      ? []
      : (() => {
          const tip = L.add(at, L.mul(m.UP, 0.87 + 0.136 * b.signed(p, k + 5) - at?.[1]));
          return [b.stem(p, at, tip, 0.009, 0.005, p?.base), ...flora.stricta(p, k + 6, tip, a)];
        })();
  return [b.stem(p, foot, at, 0.011, 0.007, p?.base), leaf, ...bracts];
}

function bromeliad(p) {
  const scale = L.truthy(p?.blush) ? 1.5 : L.truthy(p?.giant) ? 0.78 : 1.0;
  const leaves = (() => {
    const items = [];
    for (let i = 0, iEnd = p?.n - 1; i <= iEnd; i++) {
      const t = i / p?.n;
      const a = i * m.TURN + p?.phase;
      const k = 1 + 4 * i;
      const at = m.radial(a, 0.056 * (1 - t), 0.102 * t);
      const rise = scale * (0.05 + 0.41 * t + 0.051 * b.signed(p, k));
      const size = scale * (0.642 - 0.528 * t + 0.043 * b.signed(p, k + 1));
      const c = b.mix(
        p?.base,
        p?.accent,
        L.truthy(p?.blush) ? clamp(L.mul(4.6, L.sub(t, 0.56))) : L.truthy(p?.giant) ? 0.34 * t : 0.117 * t
      );
      items.push(
        b.blade(p, k + 3, at, a, size, rise, p?.w, c, {
          power: 0.29,
          flare: -0.25,
          arch: 0.32 * size,
          fold: 0.391,
          twist: 0.273 * b.signed(p, k + 2),
          flutter: true,
          paint: (s, x, cLocal) => L.mul(cLocal, 0.97 + 0.062 * Math.cos(13 * x) + 0.17 * (1 - s)),
        })
      );
    }
    return items;
  })();
  const top = L.mul(m.UP, L.truthy(p?.flat) ? 0.76 : 1.0);
  if (L.truthy(p?.blush)) {
    return leaves;
  } else {
    return [
      ...leaves,
      b.stem(p, m.ZERO, top, L.truthy(p?.giant) ? 0.026 : 0.014, 0.006, p?.accent),
      ...flora.bromeliad(p, 1 + 4 * p?.n, top),
    ];
  }
}

function dots(t, x, c, dot) {
  const u = x * 2.1 + 0.34 * Math.sin(t * 19);
  const v = t * 6.21 + 0.266 * Math.cos(x * 9);
  const dist = (u - Math.floor(u + 0.5)) ** 2 + (v - Math.floor(v + 0.5)) ** 2;
  return b.mix(c, dot, clamp(1.3 - 27 * dist));
}

function begonia(p, i, a) {
  const k = 1 + i * 319;
  const foot = m.radial(a, 0.11);
  const top = L.add(foot, m.radial(a, 0.15, 0.52 + 0.48 * b.draw(p, k)));
  const dot = m.linear('#dddccb');
  const leaves = (() => {
    const items = [];
    for (let j = 0, jEnd = 7; j <= jEnd; j++) {
      const pt = b.mix(foot, top, 0.19 + j * 0.111);
      const z = k + 1 + 3 * j + (j > 4 ? 147 : 0);
      const d = a + (j % 2 === 1 ? 1.07 : -1.07) + 0.29 * b.signed(p, z);
      const at = L.add(pt, m.radial(d, 0.083, 0.04));
      for (const partValue of [
        b.stem(p, pt, at, 0.004, 0.003, p?.base),
        b.blade(p, z + 2, at, d, 0.24, -0.114 + 0.061 * b.signed(p, z + 1), p?.w, p?.base, {
          arch: 0.058,
          fold: 0.29,
          twist: 0.21,
          curve: 0.058,
          flutter: true,
          rows: L.truthy(p?.close) ? 34 : 24,
          cols: L.truthy(p?.close) ? 18 : 12,
          flare: -0.739,
          edge: (t, x) => 1 + 0.45 * x,
          paint: (t, x, c) => dots(t, x, c, dot),
        }),
        ...(j === 4 || j === 7 ? flora.begonia(p, z + 3, pt, d) : []),
      ])
        items.push(partValue);
    }
    return items;
  })();
  return [b.stem(p, foot, top, 0.01, 0.005, L.mul(p?.base, 0.68)), ...leaves];
}

function sinningia(p) {
  return [
    ...L.range(0, p?.n - 1).map((i) =>
      b.blade(p, 1 + i, m.ZERO, p?.phase + i * m.TURN, 0.51 - 0.026 * i, 0.086 + 0.032 * i, p?.w, p?.base, {
        arch: 0.128,
        fold: 0.19,
        flutter: true,
        edge: (t, x) => 1 + 0.024 * Math.cos(35 * t),
      })
    ),
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = 4; j <= jEnd; j++) {
        const a = p?.phase + j * m.TURN;
        const foot = m.radial(a, 0.099, 0.311 + 0.128 * b.signed(p, p?.n + 1 + j));
        for (const partValue of [b.stem(p, m.ZERO, foot, 0.012, 0.007, p?.base), ...flora.sinningia(p, foot, a)])
          items.push(partValue);
      }
      return items;
    })(),
  ];
}

function fan(p, i, star, golden) {
  const d = p?.phase + m.TURN * i;
  const k = 1 + i * (L.truthy(p?.close) ? 99 : 67);
  const top = L.truthy(star) ? m.radial(d, 0.25, 0.19 + 0.321 * b.draw(p, k)) : m.ZERO;
  const size = L.truthy(star) ? 0.38 : L.truthy(golden) ? 0.246 : 0.337;
  const leaves = (() => {
    const items = [];
    for (let j = 0, jEnd = L.truthy(star) ? 17 : 34; j <= jEnd; j++) {
      const z = k + 2 * j + (L.truthy(star) ? 1 : 0);
      const t = b.draw(p, z);
      items.push(
        b.blade(p, z + 1, top, d + j * m.TURN, size * (1 - t * 0.67), size * (t + 0.12), p?.w, p?.base, {
          fold: 0.43,
          arch: size * 0.19,
          flutter: true,
          power: 0.53,
        })
      );
    }
    return items;
  })();
  if (!L.truthy(star)) {
    return leaves;
  } else {
    const at = L.add(top, m.radial(d, 0.084, 0.391));
    return [
      b.stem(p, m.radial(d, 0.113), top, 0.038, 0.033, m.linear('#675039')),
      ...leaves,
      b.stem(p, top, at, 0.009, 0.006, p?.base),
      ...flower.bloom(p, k + 37, at, 0.132, p?.accent, 6, 1, 0.2, {
        axis: m.radial(d, 0.6, 0.8),
        point: 0.931,
      })?.parts,
    ];
  }
}

function campo(p, golden) {
  const straw = m.linear(L.truthy(golden) ? '#d39b3e' : '#b6a462');
  const at = L.truthy(golden) ? m.ZERO : L.mul(m.UP, 0.524);
  const sprays = (() => {
    const items = [];
    for (let i = 0, iEnd = p?.n - 1; i <= iEnd; i++) {
      const y = 1 - ((L.truthy(golden) ? 0.169 : 1.47) * (i + 0.23)) / p?.n;
      const d = m.radial(p?.phase + i * m.TURN, Math.sqrt(1 - y * y), y);
      const tip = L.add(
        at,
        L.mul(d, L.truthy(golden) ? 0.839 + 0.148 * b.signed(p, 71 + i) : 0.472 + 0.039 * b.signed(p, 71 + i))
      );
      for (const partValue of [
        b.stem(p, at, tip, L.truthy(golden) ? 0.0041 : 0.0028, 0.002, straw, {
          cols: 4,
        }),
        ...flora.scape(p, tip, d, golden),
      ])
        items.push(partValue);
    }
    return items;
  })();
  return [...fan(p, 0, false, golden), ...(L.truthy(golden) ? [] : [b.stem(p, m.ZERO, at, 0.019, 0.014, p?.base)]), ...sprays];
}

function dry(p, banded) {
  const top = L.mul(m.UP, L.truthy(banded) ? 0.84 : 0.646);
  const leaves = (() => {
    const items = [];
    for (let i = 0, iEnd = p?.n - 1; i <= iEnd; i++) {
      const t = i / p?.n;
      const k = 1 + 3 * i;
      const c = L.truthy(banded) ? p?.base : b.mix(p?.base, p?.accent, clamp((t - 0.57) * 3));
      items.push(
        b.blade(
          p,
          k + 2,
          m.ZERO,
          p?.phase + i * m.TURN,
          (L.truthy(banded) ? 0.94 : 0.783) * (0.97 - 0.79 * t),
          0.045 + 0.46 * t + 0.087 * b.signed(p, k),
          p?.w,
          c,
          {
            fold: 0.461,
            arch: 0.273 - 0.15 * t,
            twist: 0.31 * b.signed(p, k + 1),
            power: 0.457,
            flutter: true,
            edge: (u, x) => 1 + 0.115 * Math.sin(51 * u),
            paint: (u, x, col) => (L.truthy(banded) ? L.mul(col, 1 + 0.438 * Math.sin(47 * u + 1.6 * x)) : col),
          }
        )
      );
    }
    return items;
  })();
  return [...leaves, b.stem(p, m.ZERO, top, 0.018, 0.009, p?.accent), ...flora.rosette(p, 1 + 3 * p?.n, top, banded)];
}

export function grow(settings) {
  const f = settings?.m?.form;
  const p = {
    ...settings,
    f,
    n: settings?.m?.count,
    w: settings?.m?.width,
    giant: f === 'imperialis',
    blush: f === 'carolinae',
    flat: f === 'carinata',
  };
  if (L.inn(f, ['variegata', 'laciniosa'])) {
    return dry(p, f === 'variegata');
  } else if (L.inn(f, ['syngonanthus', 'paepalanthus'])) {
    return campo(p, f === 'syngonanthus');
  } else if (f === 'sinningia') {
    return sinningia(p);
  } else if (L.inn(f, ['carolinae', 'imperialis', 'carinata', 'blanchetiana'])) {
    return bromeliad(p);
  } else {
    return (() => {
      const items = [];
      for (let i = 0, iEnd = p?.n - 1; i <= iEnd; i++) {
        const a = p?.phase + i * m.TURN;
        for (const partValue of f === 'montrichardia'
          ? bank(p, i, a)
          : f === 'costus'
            ? ginger(p, i, a)
            : f === 'stricta'
              ? heliconia(p, i, a)
              : f === 'vellozia'
                ? fan(p, i, true, false)
                : begonia(p, i, a))
          items.push(partValue);
      }
      return items;
    })();
  }
}
