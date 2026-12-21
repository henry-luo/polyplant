// Port of flora/crop_organs.ls.
// Flowers and flower-derived fruit in TreeGen crop-geometry.js and
// crop-surfaces.js. The host selects the sites and owns the stalks.
import * as L from '../lambda/core.js';
import * as life from '../botany/reproduction.js';
import * as s from '../botany/patch.js';
import * as m from '../botany/mesh.js';

const PALE = m.linear('#dbed92');

const STRIPE = m.linear('#153d27');

const FIELD = m.linear('#edd083');

const SCAR = m.linear('#694327');

const SEED = m.linear('#f2d890');

const LOBES = {
  pumpkin: [12, 0.095],
  tomato: [7, 0.043],
  pepper: [4, 0.13],
  squash: [9, 0.037],
  berry: [6, 0.016],
};

const COLS = {
  melon: 96,
  pumpkin: 48,
  berry: 32,
  pepper: 28,
};

const INSET = {
  pepper: 0.135,
  pumpkin: 0.19,
  tomato: 0.16,
};

function width_at(style, z) {
  const r = Math.sqrt(L.max(0.0, 1 - z * z));
  if (style === 'berry') {
    return r ** 1.18 * (1 + 0.39 * z);
  } else if (style === 'melon') {
    return r ** 0.88 * (1 - 0.026 * z);
  } else if (style === 'eggplant') {
    return r * (0.91 - 0.34 * z + 0.13 * Math.cos(Math.PI * (z + 0.45)));
  } else if (style === 'pepper') {
    return r ** 0.55 * (1 + 0.13 * z);
  } else if (style === 'cucumber') {
    return r ** 0.57;
  } else if (style === 'tomato') {
    return r ** 0.85;
  } else if (style === 'squash') {
    return r ** 0.76 * (1 - 0.25 * z);
  } else {
    return r;
  }
}
// Follow the long axis from peduncle to blossom scar. The field spot is
// tied to the underside of the fruit regardless of its bearing on the vine.

function rind(c, a, z, down, phase) {
  const ripple = 0.56 * Math.sin(19 * z + 3 * a + phase) + 0.23 * Math.sin(39 * z + 7 * a) + 0.14 * Math.cos(57 * z - 5 * a);
  const band = Math.cos(10 * a + phase + ripple + 0.58 * Math.sin(3 * a + 4 * z));
  const ink = L.max(0.0, L.min(1.0, 0.32 + 1.16 * band));
  const fleck = Math.sin(53 * a + 12 * z) * Math.cos(27 * z - 3 * a);
  const skin = L.mul(
    s.mix(L.mul(c, [1.44, 1.28, 1.01]), STRIPE, ink * 0.94),
    0.97 + 0.12 * fleck + 0.07 * Math.sin(24 * a + 4 * z)
  );
  const spot = L.max(0.0, L.min(1.0, (down - 0.82 + 0.024 * fleck - 0.15 * z * z) * 7));
  return s.mix(skin, FIELD, spot * 0.84);
}

function tint(style, c, z) {
  if (L.inn(style, ['tomato', 'pepper'])) {
    return s.mix(c, PALE, 0.055 * L.max(0.0, z) ** 6);
  } else {
    return c;
  }
}

export function fruit(p, center, axis, r, h, col, style) {
  const basis = m.around(axis);
  const lobes = L.truthy(LOBES?.[style]) ? LOBES?.[style] : [0, 0.0];
  const inset = L.or(INSET?.[style], 0.0);
  const melon = style === 'melon';
  const close = p?.detail === 'closeup';
  const cols = L.truthy(melon) && L.truthy(close) ? 144 : L.or(COLS?.[style], 20);
  const rows = L.truthy(melon) ? (L.truthy(close) ? 56 : 36) : 16;
  const phase = center?.[0] * 3.2 + center?.[2] * 2.1;
  const points = (() => {
    const items = [];
    for (let j = 0, jEnd = rows; j <= jEnd; j++) {
      const t = (j + 0.002) / (rows + 0.004);
      const z = Math.sin(-Math.PI * 0.5 + Math.PI * t);
      const radius = width_at(style, z);
      for (const partValue of (() => {
        const items = [];
        for (let i = 0, iEnd = cols; i <= iEnd; i++) {
          const u = i / cols;
          const a = u * 2 * Math.PI;
          const wave = Math.cos(a * lobes?.[0] + 0.13 * Math.sin(4 * z));
          const x = r * radius * (1 + lobes?.[1] * wave);
          const y = h * z * (1 - inset * z ** 10 + inset * 0.42 * wave * z ** 4);
          const pos = L.add(
            L.add(center, L.mul(axis, L.truthy(melon) ? y * (1 - 0.022 * z ** 18) : y)),
            L.mul(m.direction(basis, a), x)
          );
          const c = L.mul(col, (0.84 + 0.19 * z) * (1 + wave * lobes?.[1] * 1.58));
          items.push(
            s.vertex(p, pos, L.truthy(melon) ? rind(c, a, z, (center?.[1] - pos?.[1]) / r, phase) : tint(style, c, z), 3, u, t)
          );
        }
        return items;
      })())
        items.push(partValue);
    }
    return items;
  })();
  const seeds =
    style !== 'berry'
      ? []
      : (() => {
          const items = [];
          for (let i = 0, iEnd = 77; i <= iEnd; i++) {
            const z = ((i + 0.5) / 78) * 1.76 - 0.88;
            const pt = L.add(
              L.add(center, L.mul(axis, h * z)),
              L.mul(m.direction(basis, i * 2.39996), width_at(style, z) * r * 0.996)
            );
            items.push(s.bead(p, pt, axis, 0.031 * r, 0.056 * r, SEED, 4, 3));
          }
          return items;
        })();
  const scar = L.truthy(melon) ? [s.bead(p, L.add(center, L.mul(axis, h * 0.978)), axis, r * 0.046, r * 0.013, SCAR, 12, 5)] : [];
  return s.tagged(
    [m.surface(points, rows, cols), ...scar, ...seeds],
    'fruit',
    'flower',
    style,
    L.truthy(melon) || (L.truthy(p?.staged) && L.inn(style, ['squash', 'pumpkin', 'cucumber'])) ? 'female' : null
  );
}

export function bud(p, base, axis, size, col, n = 5) {
  const basis = m.around(axis);
  const petals = L.range(0, n - 1).map((i) =>
    s.blade(p, base, axis, m.direction(basis, (i * 2 * Math.PI) / n), size, size * 0.36, size * 0.16, size * 0.09, col, {
      panel: 1,
      rows: 4,
      cols: 2,
      shape: 0.49,
    })
  );
  return s.tagged([...petals, s.bead(p, base, axis, size * 0.26, size * 0.22, m.linear('#efb537'))], 'flower', null, 'bud');
}

export function sunflower(p, top, k) {
  const bearing = L.truthy(p?.staged) && !L.truthy(p?.flowering);
  const aperture = L.truthy(p?.staged) ? L.min(1, L.div(p?.bloomStage, 100)) : 1.0;
  const axis = m.unit([
    0.65 * Math.sin(p?.phase),
    L.truthy(p?.staged) ? L.sub(0.31, L.mul(0.93, life.progress(p))) : L.truthy(p?.ripe) ? -0.62 : 0.31,
    1.0,
  ]);
  const basis = m.around(axis);
  const face = L.add(top, L.mul(axis, 0.018));
  const rays = L.truthy(bearing)
    ? []
    : (() => {
        const items = [];
        for (let j = 0, jEnd = 36; j <= jEnd; j++) {
          const d = m.direction(basis, L.mul(j, s.TURN));
          const q = L.add(k, L.mul(3, j));
          items.push(
            s.blade(
              p,
              L.add(face, L.mul(d, 0.069)),
              axis,
              d,
              L.mul(L.mul(0.082, s.vary(p, q)), aperture),
              L.add(0.015, L.mul(0.055, L.sub(1, aperture))),
              L.mul(s.vary(p, L.add(q, 1)), 0.009),
              0.017,
              L.mul(L.truthy(p?.staged) ? m.linear('#ffce17') : p?.produce, s.vary(p, L.add(q, 2))),
              {
                panel: 1,
                fold: 0.45,
              }
            )
          );
        }
        return items;
      })();
  const seeds = (() => {
    const items = [];
    for (let j = 0, jEnd = 159; j <= jEnd; j++) {
      const t = Math.sqrt(L.div(j, 160));
      const pos = L.add(
        L.add(face, L.mul(m.direction(basis, L.mul(j, s.TURN)), L.mul(0.077, t))),
        L.mul(axis, 0.019 * Math.sqrt(L.sub(1, L.mul(t, t))))
      );
      items.push(
        s.bead(
          p,
          pos,
          axis,
          0.005,
          L.truthy(bearing) ? L.mul(0.011, p?.gain) : 0.005,
          L.truthy(bearing)
            ? life.color(p, [0.27, 0.36, 0.07], [0.052, 0.031, 0.015], [0.103, 0.052, 0.019])
            : m.linear(t > 0.81 ? '#ab590b' : '#62370f'),
          4,
          3
        )
      );
    }
    return items;
  })();
  return s.tagged(
    [
      s.bead(p, top, axis, 0.093, 0.024, p?.green, 18, 6),
      ...rays,
      s.bead(p, face, axis, 0.081, 0.019, m.linear('#532908'), 22, 8),
      ...seeds,
    ],
    L.truthy(bearing) ? 'fruit' : 'flower',
    L.truthy(bearing) ? 'flower' : null,
    'sunflower'
  );
}

function pod_radius(r, t) {
  return r * (0.17 + 0.88 * Math.sin(Math.PI * t) ** 0.35) * (1 + 0.125 * Math.cos(t * Math.PI * 6));
}
const LENGTH = {
  bean: 0.277,
  soy: 0.103,
  pea: 0.116,
  lentil: 0.052,
  chickpea: 0.082,
};

// Two sutures follow the seed chambers to a persistent, curved beak.

function legume(p, arc, side, r) {
  const flat = p?.form === 'lentil';
  const long = L.inn(p?.form, ['pea', 'bean', 'soy']);
  const count = L.truthy(flat) || p?.form === 'chickpea' ? 2 : p?.form === 'bean' ? 7 : 5;
  const rows = count * 6 + 4;
  const cols = 16;
  const basis = m.around(m.unit(arc?.delta));
  const points = (() => {
    const items = [];
    for (let j = 0, jEnd = rows; j <= jEnd; j++) {
      for (let i = 0, iEnd = cols; i <= iEnd; i++) {
        const t = (j + 0.003) / (rows + 0.006);
        const a = (2 * Math.PI * i) / cols;
        const chamber = 1 - 0.13 * Math.cos(count * 2 * Math.PI * t);
        const width = r * Math.sin(Math.PI * t) ** (L.truthy(long) ? 0.31 : 0.57);
        const seam = Math.cos(a) ** 16;
        const axial = L.add(s.point(arc, t), L.mul(side, r * (0.37 * t ** 10 - 0.21 * Math.sin(6 * t))));
        const pos = L.add(
          L.add(axial, L.mul(basis?.u, width * Math.cos(a) * (1 + 0.074 * seam))),
          L.mul(basis?.v, width * Math.sin(a) * chamber * (L.truthy(flat) ? 0.39 : L.truthy(long) ? 0.67 : 0.88))
        );
        const c = L.mul(s.mix(p?.produce, p?.green, 0.17 + 0.31 * seam), 0.73 + 0.24 * chamber + 0.08 * Math.sin(a));
        items.push(s.vertex(p, pos, c, 3, i / cols, t));
      }
    }
    return items;
  })();
  const tip = L.add(s.point(arc, 1.0), L.mul(side, 0.43 * r));
  return [
    m.surface(points, rows, cols),
    s.tube(p, tip, L.sub(L.add(tip, L.mul(side, r * 0.39)), L.mul(m.UP, r * 0.42)), r * 0.15, r * 0.021, p?.green, 6),
  ];
}

export function pod(p, k, top, side) {
  const f = p?.form;
  const size = LENGTH?.[f] * s.vary(p, k) * p?.gain;
  const bottom = s.at(top, side, size * 0.28, -L.min(size, top?.[1] - 0.018));
  const r = (f === 'bean' ? 0.012 : f === 'chickpea' ? 0.023 : 0.014) * p?.gain;
  const arc = s.curve(top, bottom, size * 0.094, side);
  const pieces =
    L.truthy(p?.staged) && !L.truthy(p?.flowering)
      ? legume(p, arc, side, r)
      : L.inn(f, ['bean', 'soy', 'pea'])
        ? [
            ...s.stem(p, arc, r * 0.42, r * 0.31, p?.produce),
            ...L.range(0, 7).map((i) =>
              s.tube(
                p,
                s.point(arc, i / 8),
                s.point(arc, (i + 1) / 8),
                pod_radius(r, i / 8),
                pod_radius(r, (i + 1) / 8),
                L.mul(p?.produce, 1.12),
                7
              )
            ),
            s.tube(p, bottom, s.at(bottom, side, 0.018, -0.014), r * 0.33, 0.001, p?.green, 4),
          ]
        : [s.bead(p, s.mix(top, bottom, 0.5), m.UP, r, size * 0.48, s.mix(p?.produce, p?.green, 0.41), 8, 6)];
  if (L.truthy(p?.flowering)) {
    return blossom(p, top, m.unit(L.add(side, L.mul(m.UP, 0.26))), 0.023, m.linear('#ffedea'));
  } else {
    return s.tagged(pieces, 'fruit', 'flower', 'pod');
  }
}

export function truss_fruit(p, k, side, tip, i, j) {
  const tomato = p?.form === 'tomato';
  const pepper = p?.form === 'pepper';
  const r = (L.truthy(tomato) ? 0.036 : L.truthy(pepper) ? 0.066 : 0.061) * s.vary(p, k, 0.186) * (1 - 0.075 * j) * p?.gain;
  const h = r * (L.truthy(tomato) ? 0.89 : L.truthy(pepper) ? 1.13 : 1.94);
  const axis = m.unit(L.add(m.UP, L.mul(side, 0.14 * s.vary(p, k + 1))));
  const unripe =
    L.truthy(p?.staged) || L.truthy(p?.ripe)
      ? 0.0
      : L.truthy(tomato)
        ? ((i % 3 === 1 ? 0.78 : 0.013) * j) / 3
        : L.truthy(pepper) && i % 3 === 0
          ? 0.98
          : 0.008;
  const col = s.mix(p?.produce, L.mul(p?.green, 1.26), unripe);
  const center = L.sub(tip, L.mul(axis, h * (L.truthy(tomato) ? 0.84 : L.truthy(pepper) ? 0.88 : 0.97)));
  const basis = m.around(axis);
  if (L.truthy(p?.flowering)) {
    return blossom(
      p,
      tip,
      L.neg(axis),
      L.truthy(tomato) ? 0.024 : 0.032,
      m.linear(L.truthy(tomato) ? '#ffd427' : L.truthy(pepper) ? '#fffbea' : '#be87e5')
    );
  } else {
    const parts = [
      ...fruit(p, center, axis, r, h, col, p?.form),
      ...(L.truthy(p?.staged)
        ? [
            s.tube(
              p,
              L.sub(tip, L.mul(L.mul(axis, h), 0.21)),
              L.add(tip, L.mul(L.mul(axis, h), 0.24)),
              r * 0.099,
              r * 0.067,
              p?.green,
              9
            ),
          ]
        : []),
      ...L.range(0, 5).map((b) =>
        s.blade(
          p,
          tip,
          axis,
          m.direction(basis, (b * Math.PI) / 3),
          r * (L.truthy(pepper) ? 0.48 : 0.76),
          r * (L.truthy(tomato) ? 0.103 : 0.263),
          -h * (L.truthy(pepper) ? 0.12 : 0.24),
          r * 0.105,
          L.mul(p?.green, 0.86),
          {
            rows: 5,
            cols: 2,
          }
        )
      ),
    ];
    if (L.truthy(p?.staged)) {
      return s.tagged(parts, 'fruit', 'flower', p?.form);
    } else {
      return parts;
    }
  }
}

function melon_petals(p, base, axis, basis, size, aperture, col) {
  const rows = p?.detail === 'closeup' ? 12 : 7;
  const cols = p?.detail === 'closeup' ? 10 : 6;
  const gold = m.linear('#ff950e');
  const lemon = m.linear('#ffed69');
  return (() => {
    const items = [];
    for (let j = 0, jEnd = 4; j <= jEnd; j++) {
      const a = j * Math.PI * 0.4;
      const d = m.direction(basis, a);
      const side = m.direction(basis, a + Math.PI / 2);
      const points = (() => {
        const items = [];
        for (let i = 0, iEnd = rows; i <= iEnd; i++) {
          for (let x = 0, xEnd = cols; x <= xEnd; x++) {
            const t = i / rows;
            const w = (2 * x) / cols - 1;
            const edge = (0.08 + 0.92 * Math.sin(t * Math.PI) ** 0.65) * (0.7 + 0.51 * t);
            const length = t * (0.16 + 0.84 * aperture) * (1 + 0.044 * Math.sin(3 * j) - 0.031 * w * w);
            const width = w * edge * (0.14 + 0.28 * aperture);
            const height =
              t * (0.98 - 0.71 * aperture) +
              aperture * (0.12 * Math.sin(t * Math.PI) + 0.068 * w * w * edge + 0.024 * Math.sin(w * 9 + j) * t);
            const pos = L.add(base, L.mul(L.add(L.add(L.mul(d, length), L.mul(side, width)), L.mul(axis, height)), size));
            const yellow = s.mix(s.mix(gold, col, L.min(1.0, t * 2.7)), lemon, 0.75 * t * t);
            items.push(s.vertex(p, pos, s.mix(p?.green, yellow, 0.36 + 0.64 * aperture), 1, x / cols, t));
          }
        }
        return items;
      })();
      for (const partValue of [
        s.blade(
          p,
          L.sub(base, L.mul(axis, size * 0.14)),
          axis,
          m.direction(basis, a + 0.628),
          size * 0.46,
          size * 0.087,
          size * 0.28,
          size * 0.035,
          p?.green,
          {
            rows: 5,
            cols: 2,
          }
        ),
        m.surface(points, rows, cols),
      ])
        items.push(partValue);
    }
    return items;
  })();
}
// A pistillate cucurbit flower has an inferior ovary and three stigma
// lobes. The staminate flower instead carries a column on a slim stalk.

export function blossom(p, base, axis, size, col, sex = 'bisexual', style = 'blossom') {
  const basis = m.around(axis);
  const aperture = p?.bloomStage == null ? 1.0 : L.min(1.0, p?.bloomStage * 0.01);
  const female = sex === 'female';
  const golden = m.linear('#ff9818');
  const petals =
    p?.form === 'watermelon'
      ? melon_petals(p, base, axis, basis, size, aperture, col)
      : (() => {
          const items = [];
          for (let j = 0, jEnd = 4; j <= jEnd; j++) {
            const side = m.direction(basis, j * Math.PI * 0.4);
            items.push(
              s.blade(
                p,
                base,
                axis,
                side,
                size * (0.18 + 0.82 * aperture),
                size * (0.16 + 0.35 * aperture),
                size * (1 - 0.68 * aperture),
                0.16 * size,
                s.mix(p?.green, col, 0.36 + 0.64 * aperture),
                {
                  panel: 1,
                  rows: 6,
                  cols: 4,
                  fold: 0.31,
                  flare: 0.51,
                }
              )
            );
          }
          return items;
        })();
  const center = L.add(base, L.mul(axis, 0.19 * size));
  const pistil = L.truthy(female)
    ? (() => {
        const items = [];
        for (let j = 0, jEnd = 2; j <= jEnd; j++) {
          const d = m.direction(basis, (j * Math.PI * 2) / 3);
          items.push(s.bead(p, L.add(center, L.mul(d, 0.085 * size)), axis, 0.112 * size, 0.16 * size, golden, 6, 4));
        }
        return items;
      })()
    : [s.bead(p, center, axis, 0.13 * size, 0.235 * size, golden, 7, 5)];
  return s.tagged([...petals, ...pistil], 'flower', null, style, sex);
}

export function pistillate(p, base, dir, r, h, style) {
  const half = h * (style === 'melon' ? 0.145 : 0.18);
  const ovary =
    style === 'melon'
      ? s.bead(p, L.add(base, L.mul(dir, half)), dir, r * 0.14, half, L.mul(p?.green, 1.27), 32, 18)
      : s.bead(p, L.add(base, L.mul(dir, half)), dir, r * 0.25, half, L.mul(p?.green, 1.72), 10, 7);
  const at = L.add(base, L.mul(dir, 2 * half));
  const head = blossom(
    p,
    at,
    dir,
    style === 'melon' ? 0.071 : style === 'cucumber' ? 0.065 : 0.13,
    m.linear('#ffc021'),
    'female',
    style
  );
  return s.tagged(
    [
      ovary,
      {
        ...head?.[0],
        organ: null,
      },
      ...L.slice(head, 1, L.len(head)),
    ],
    'flower',
    null,
    style,
    'female'
  );
}
