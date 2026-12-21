// Port of plant/tropical.ls.
// TreeGen nature/canopy.js. Split leaves keep their midribs and each
// margin lobe as independent grids through mesh reduction.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as flower from '../flora/tropical.js';

export const FORMS = [
  'banana',
  'ear',
  'bromeliad',
  'vase',
  'caladium',
  'croton',
  'taro',
  'split',
  'prayer',
  'ti',
  'pandanus',
  'peace',
  'waterLettuce',
  'ivy',
  'grape',
  'wisteria',
  'climbingRose',
  'pothos',
  'liana',
];

const HEIGHT = {
  pandanus: 0.56,
  ti: 0.64,
  croton: 0.83,
};

function trunk(p) {
  if (p?.h === 0) {
    return [];
  } else {
    const size = L.truthy(p?.screw) ? 0.068 : 0.021;
    const main = b.sweep(
      p,
      (t) => [0.046 * t * t, p?.h * t, 0.0],
      (t) => size * (1.28 - 0.49 * t),
      L.truthy(p?.screw) ? m.linear('#795e42') : p?.base,
      {
        rows: 32,
        paint: (t, a, c, pt) => L.mul(c, 0.89 + 0.138 * Math.sin(73 * t + 3 * a) + 0.16 * Math.sin(11 * a + t)),
      }
    );
    const roots = !L.truthy(p?.screw)
      ? []
      : (() => {
          const items = [];
          for (let i = 0, iEnd = 10; i <= iEnd; i++) {
            const k = 1 + 2 * i;
            items.push(
              b.stem(
                p,
                L.mul(m.UP, 0.11 + b.draw(p, k) * 0.18),
                m.radial(i * m.TURN, 0.21 + b.draw(p, k + 1) * 0.19),
                0.029,
                0.013,
                m.linear('#83674d')
              )
            );
          }
          return items;
        })();
    return [main, ...roots];
  }
}

function paint(p, t, x, col) {
  const u = Math.abs(x);
  if (p?.f === 'vase') {
    return L.mul(col, 1 + 0.25 * L.max(0.0, Math.cos(L.add(L.mul(59, t), Math.sin(L.mul(x, 6))))) ** 3);
  } else if (p?.f === 'prayer') {
    return b.mix(col, p?.accent, 0.57 * L.max(0.0, Math.cos(44 * t - 3 * u)) ** 2 * u ** 0.4);
  } else if (L.inn(p?.f, ['croton', 'caladium'])) {
    return b.mix(
      col,
      p?.f === 'croton' ? p?.accent : p?.base,
      L.min(1.0, 0.71 * u ** 4 + 0.49 * L.max(0.0, Math.cos(46 * t - 5 * u)) ** 8)
    );
  } else {
    return col;
  }
}

function split_leaf(p, k, at, a, d, size, rise, c, opts) {
  const cuts = 12;
  const path = (t) => L.add(L.add(at, L.mul(d, size * t)), L.mul(m.UP, rise * t + opts?.arch * 4 * t * (1 - t)));
  const mid = b.blade(p, k, at, d, size, rise, p?.w * 0.34, c, {
    ...opts,
    curve: 0.0,
    twist: 0.0,
    flare: 0.0,
    mid: path,
  });
  const parts = (() => {
    const items = [];
    for (const [i, sign] of ([-1, 1] ?? []).entries()) {
      for (let j = 0, jEnd = cuts - 1; j <= jEnd; j++) {
        const z = k + 1 + 3 * (i * cuts + j);
        const t = (j + 0.55 + 0.15 * b.signed(p, z)) / (cuts + 0.35);
        const side = m.radial(a + (sign * Math.PI) / 2);
        const lobe = p?.w * Math.sin(Math.PI * t) ** 0.54 * (1.12 - 0.28 * t);
        const pt = path(t);
        const forward = size * (0.1 + 0.14 * t);
        const start = L.add(pt, L.mul(side, lobe * 0.12));
        for (const partValue of [
          b.blade(p, z + 2, start, side, lobe * 0.84, -lobe * 0.25, (size / (2 * cuts)) * 1.23, c, {
            mid: (q) =>
              L.add(
                L.add(L.add(start, L.mul(side, lobe * 0.81 * q)), L.mul(d, forward * q)),
                L.mul(m.UP, (0.22 * q - 0.45 * q * q) * lobe)
              ),
            power: 0.54,
            fold: 0.15,
            cols: 4,
            rows: L.truthy(p?.close) ? 9 : 5,
            twist: 0.16 * b.signed(p, z + 1),
            ripple: 0.08,
            tile: 2,
          }),
        ])
          items.push(partValue);
      }
    }
    return items;
  })();
  return {
    k: k + 1 + 6 * cuts,
    parts: [mid, ...parts],
  };
}

function leaf(p, acc, i) {
  const k = acc?.k;
  const a = i * m.TURN + p?.phase;
  const t = (i + 0.37) / p?.n;
  const d = m.radial(a);
  const l = (0.89 + b.draw(p, k) * 0.21) * (1 - 0.3 * t ** 5);
  const start = [0.046 * p?.h * 1.5, p?.h * (L.truthy(p?.croton) ? 0.12 + 0.88 * t : 0.77 + 0.23 * t), 0.0];
  const stalk = L.truthy(p?.rosette) || p?.f === 'ti' || L.truthy(p?.screw) ? 0.0 : L.truthy(p?.croton) ? 0.09 : 0.42;
  const at = L.add(L.add(start, L.mul(d, stalk * (0.75 - 0.59 * t) * l)), L.mul(m.UP, stalk * (0.62 + 0.75 * t) * l));
  const stem = stalk === 0 ? [] : [b.stem(p, start, at, p?.w * 0.064, p?.w * 0.046, b.varied(p, k + 1, p?.base))];
  const size = l * (L.truthy(p?.screw) ? 0.59 : L.truthy(p?.rosette) ? 0.84 : L.truthy(p?.croton) ? 0.31 : 0.47);
  const rise = size * (1.52 * t - (L.truthy(p?.rosette) ? 0.28 : L.truthy(p?.screw) ? 0.64 : 0.48));
  const z = k + 1 + L.len(stem) + (L.truthy(p?.croton) || p?.f === 'ti' ? 1 : 0);
  const color = L.truthy(p?.croton) || p?.f === 'ti' ? 0.6 * b.draw(p, z - 1) : p?.f === 'caladium' ? 0.63 : 0.0;
  const c = b.varied(p, z, b.mix(p?.base, p?.accent, color));
  const opts = {
    flutter: L.truthy(p?.mount) && L.truthy(p?.rosette),
    arch: size * (L.truthy(p?.screw) ? 0.46 : L.truthy(p?.rosette) ? 0.31 : 0.235),
    twist: b.signed(p, z + 1) * 0.39,
    fold: L.truthy(p?.heart) ? 0.21 : 0.33,
    curve: b.signed(p, z + 2) * 0.082,
    flare: L.truthy(p?.heart) ? -0.84 : 0.035,
    ripple: 0.074,
    power: L.truthy(p?.heart) ? 0.58 : 0.75,
    rows: L.truthy(p?.close) ? 24 : 14,
    cols: L.truthy(p?.close) ? 10 : 6,
    paint: (u, x, col) => paint(p, u, x, col),
  };
  const leaves =
    p?.f === 'split'
      ? split_leaf(p, z + 3, at, a, d, size, rise, c, opts)
      : {
          k: z + 4,
          parts: [b.blade(p, z + 3, at, d, size * (1 - 0.64 * t), rise, p?.w * l, c, opts)],
        };
  return {
    k: leaves?.k,
    parts: [...acc?.parts, ...stem, ...leaves?.parts],
  };
}

function bloom(p, acc, i) {
  const a = p?.phase + i * m.TURN;
  const tip = m.radial(
    a,
    L.truthy(p?.rosette) ? 0.0 : 0.14 + i * 0.042,
    L.truthy(p?.rosette) ? 0.58 : 0.65 + b.draw(p, acc?.k) * 0.27
  );
  const stem = b.stem(p, m.ZERO, tip, L.truthy(p?.rosette) ? 0.028 : 0.009, 0.009, p?.base);
  const head = flower.head(p, acc?.k + (L.truthy(p?.rosette) ? 0 : 1), a, tip);
  return {
    k: head?.k,
    parts: [...acc?.parts, stem, ...head?.parts],
  };
}

function node(p, path, a, acc, i) {
  const t = L.div(i, 24);
  const pt = path(t);
  const dir = L.add(a, L.mul(i, 2.93));
  const k = acc?.k;
  const size = L.mul(p?.w, 1.27 + b.draw(p, k));
  const tip = L.add(L.add(pt, L.mul(m.radial(dir), L.mul(size, 0.43))), L.mul(m.UP, L.mul(size, 0.19)));
  const stem = b.stem(p, pt, tip, 0.0018, 0.001, p?.base, {
    cols: 4,
  });
  const pair = L.inn(p?.f, ['wisteria', 'liana']);
  const pothos = p?.f === 'pothos';
  const z = L.add(k, L.truthy(pair) ? 8 : L.truthy(pothos) ? 3 : 2);
  const leaves = L.truthy(pair)
    ? (() => {
        const end = L.sub(L.add(tip, L.mul(m.radial(dir), L.mul(size, 1.72))), L.mul(m.UP, L.mul(size, 0.37)));
        return [
          b.stem(p, tip, end, 0.002, 0.001, p?.base),
          ...L.range(0, 6).map((q) =>
            b.blade(
              p,
              L.add(L.add(k, 1), q),
              b.mix(tip, end, L.div(q, 7)),
              L.add(dir, q % 2 === 1 ? -1 : 1),
              L.mul(size, 0.66),
              L.mul(L.neg(size), 0.23),
              L.mul(p?.w, 0.29),
              p?.base,
              {
                cols: 2,
                rows: 5,
                fine: q % 3 === 0,
              }
            )
          ),
        ];
      })()
    : [
        b.blade(
          p,
          L.sub(z, 1),
          tip,
          dir,
          size,
          L.mul(L.neg(size), 0.84),
          p?.w,
          L.truthy(pothos) ? b.mix(p?.base, p?.accent, b.draw(p, L.add(k, 1)) * 0.63) : p?.base,
          {
            flare: -0.54,
            power: 0.54,
            ripple: 0.12,
            rows: 16,
            edge: (u, x) => (L.inn(p?.f, ['ivy', 'grape']) ? 0.82 + 0.21 * Math.cos(L.add(L.mul(14, u), L.mul(0.38, x))) : 1.0),
          }
        ),
      ];
  const head =
    t > 0.42 && i % 6 === 0
      ? flower.raceme(p, z, tip)
      : {
          k: z,
          parts: [],
        };
  return {
    k: head?.k,
    parts: [...acc?.parts, stem, ...leaves, ...head?.parts],
  };
}

function vine(p, acc, i) {
  const a = L.add(p?.phase, L.mul(i, m.TURN));
  const h = i === 0 ? 1.0 : 0.68 + 0.32 * b.draw(p, acc?.k);
  const path = (t) => [
    L.add(
      L.add(L.mul(L.sub(i, L.mul(L.sub(p?.n, 1), 0.5)), 0.068), 0.077 * Math.sin(L.add(L.mul(9, t), a))),
      0.035 * Math.cos(L.add(L.mul(16, t), L.mul(3, a)))
    ),
    L.mul(t, h),
    0.077 * Math.cos(L.add(L.mul(7, t), a)) + 0.021 * Math.sin(L.sub(L.mul(23, t), a)),
  ];
  const main = b.sweep(p, path, (t) => L.mul(p?.f === 'liana' ? 0.014 : 0.006, L.sub(1, L.mul(0.73, t))), m.linear('#735037'), {
    rows: 38,
    minRows: 12,
  });
  const start = {
    k: L.add(acc?.k, i === 0 ? 0 : 1),
    parts: [main],
  };
  const axis = [start, ...L.range(1, 23)].reduce((prev, j) => node(p, path, a, prev, j));
  return {
    k: axis?.k,
    parts: [...acc?.parts, ...axis?.parts],
  };
}

export function grow(settings) {
  const f = settings?.m?.form;
  const p = {
    ...settings,
    f,
    n: settings?.m?.count,
    w: settings?.m?.width,
    h: L.or(HEIGHT?.[f], 0.0),
    screw: f === 'pandanus',
    croton: f === 'croton',
    rosette: L.inn(f, ['vase', 'bromeliad', 'waterLettuce']),
    heart: L.inn(f, ['ear', 'taro', 'caladium']),
  };
  if (L.inn(f, ['ivy', 'grape', 'wisteria', 'climbingRose', 'pothos', 'liana'])) {
    return [
      {
        k: 1,
        parts: [],
      },
      ...L.range(0, L.sub(p?.n, 1)),
    ].reduce((acc, i) => vine(p, acc, i))?.parts;
  } else {
    const start = {
      k: L.truthy(p?.screw) ? 23 : 1,
      parts: trunk(p),
    };
    const leaves = [start, ...L.range(0, p?.n - 1)].reduce((acc, i) => leaf(p, acc, i));
    if (L.inn(f, ['bromeliad', 'vase', 'peace'])) {
      return [leaves, ...L.range(0, L.truthy(p?.rosette) ? 0 : 3)].reduce((acc, i) => bloom(p, acc, i))?.parts;
    } else {
      return leaves?.parts;
    }
  }
}
