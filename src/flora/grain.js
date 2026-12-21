// Port of flora/grain.ls.
// Reproductive parts of TreeGen cereal crops, including the silk and husk
// assembly of a maize ear. Keep every grain on its source panicle branch.
import * as L from '../lambda/core.js';
import * as s from '../botany/patch.js';
import * as m from '../botany/mesh.js';
import * as organs from './crop_organs.js';

export const SIZE = {
  millet: 0.193,
  rye: 0.139,
  wheat: 0.126,
  barley: 0.139,
  maize: 0.123,
  rice: 0.196,
  oats: 0.158,
  sorghum: 0.161,
};

const NODES = {
  oats: 9,
  rice: 11,
  millet: 96,
  maize: 12,
  sorghum: 16,
};

const SEEDS = {
  rice: 8,
  oats: 3,
  maize: 7,
  sorghum: 10,
};

const SPREAD = {
  rice: 0.072,
  oats: 0.133,
  sorghum: 0.034,
  maize: 0.097,
};

function step(f) {
  return SEEDS?.[f] != null ? 3 + SEEDS?.[f] : f === 'millet' ? 1 : 2;
}

export function draws(f) {
  return 1 + L.or(NODES?.[f], 21) * step(f) + (f === 'maize' ? 46 : 0);
}

function panicle(p, node, side, d, c, k) {
  const f = p?.form;
  const rice = f === 'rice';
  const oats = f === 'oats';
  const spread = SPREAD?.[f] * (1 - 0.78 * node?.t) * s.vary(p, k);
  const fork = s.at(node?.pos, d, spread, (L.truthy(rice) ? -0.069 : L.truthy(oats) ? 0.019 : spread * 1.21) * s.vary(p, k + 1));
  const path = s.curve(node?.pos, fork, L.truthy(oats) ? 0.032 : L.truthy(rice) ? 0.021 : 0.002);
  const n = SEEDS?.[f];
  const size =
    (L.truthy(oats) ? 0.016 : L.truthy(rice) ? 0.009 : 0.008) *
    (L.truthy(p?.staged) && f !== 'maize' ? 0.52 + 0.48 * p?.gain : 1.0);
  return [
    ...s.stem(p, path, 0.0017, 0.0007, c, 3),
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = n - 1; j <= jEnd; j++) {
        const pt = s.point(path, 0.43 + (0.56 * j) / n);
        const axis = m.unit(
          L.add(m.UP, L.mul(m.direction(side, j * s.TURN), L.truthy(oats) ? 0.37 : L.truthy(rice) ? 0.68 : 0.5))
        );
        const center = L.add(pt, L.mul(axis, (L.truthy(oats) || L.truthy(rice) ? -1 : 1) * size * 0.88));
        items.push(
          s.bead(
            p,
            center,
            axis,
            L.truthy(oats) ? 0.0057 : f === 'sorghum' ? 0.008 : 0.0039,
            size,
            L.mul(c, s.vary(p, k + 2 + j, 0.21)),
            5,
            3
          )
        );
      }
      return items;
    })(),
  ];
}

function spikelet(p, arc, j, n, k) {
  const f = p?.form;
  const t = j / n;
  const node = s.point(arc, t);
  const axis = m.unit(L.sub(s.point(arc, t + 0.015), node));
  const side = m.around(axis);
  const d = m.direction(side, j * s.TURN);
  const c = L.mul(p?.produce, s.vary(p, k, 0.38));
  if (SEEDS?.[f] != null) {
    return panicle(
      p,
      {
        pos: node,
        t,
      },
      side,
      d,
      c,
      k + 1
    );
  } else {
    const millet = f === 'millet';
    const q = L.truthy(millet) ? d : m.direction(side, j * Math.PI + j * 0.134);
    const radius = L.truthy(millet) ? 0.009 : 0.0047;
    const center = L.add(node, L.mul(q, radius * (0.61 + 0.39 * Math.sin(t * Math.PI))));
    const direction = m.unit(L.add(axis, L.mul(q, 0.28)));
    const size = L.truthy(millet) ? 0.0 : (f === 'barley' ? 0.106 : f === 'rye' ? 0.051 : 0.016) * s.vary(p, k + 1);
    return [
      s.bead(
        p,
        center,
        direction,
        (L.truthy(millet) ? 0.006 : 0.0057) * (0.49 + 0.51 * p?.gain),
        L.truthy(millet) ? 0.008 : 0.012,
        c,
        6,
        4
      ),
      ...(L.truthy(millet)
        ? []
        : (() => {
            const items = [];
            for (const b of [-1.0, 1.0] ?? []) {
              const hair = L.add(L.add(L.add(center, L.mul(axis, size)), L.mul(q, size * 0.18)), [size * 0.087 * b, 0.0, 0.0]);
              items.push(s.tube(p, center, hair, 0.00084, 0.00012, c, 3));
            }
            return items;
          })()),
    ];
  }
}

export function head(p, base, d, k) {
  const f = p?.form;
  const size = SIZE?.[f] * s.vary(p, k, 0.154);
  const bent = L.inn(f, ['barley', 'rice', 'rye']);
  const tip = s.at(
    base,
    d,
    size * (L.truthy(bent) ? 0.87 : 0.16),
    size * (f === 'barley' ? -0.42 : f === 'rice' ? -0.27 : f === 'rye' ? 0.42 : 0.94)
  );
  const bend = f === 'rice' ? 0.093 : f === 'barley' ? 0.062 : f === 'rye' ? 0.028 : 0.003;
  const arc = s.curve(base, tip, bend);
  const n = L.or(NODES?.[f], 21);
  const parts = [
    ...s.stem(p, arc, f === 'millet' ? 0.009 : 0.003, 0.001, p?.produce, 9),
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = n - 1; j <= jEnd; j++) {
        for (const partValue of spikelet(p, arc, j, n, k + 1 + j * step(f))) items.push(partValue);
      }
      return items;
    })(),
  ];
  if (L.truthy(p?.staged) && f === 'maize' && p?.bloomStage > 130) {
    return [];
  } else if (L.truthy(p?.staged)) {
    return s.tagged(
      parts,
      f === 'maize' || L.truthy(p?.flowering) ? 'flower' : 'fruit',
      f === 'maize' || L.truthy(p?.flowering) ? null : 'flower',
      f === 'maize' ? 'tassel' : 'grain',
      f === 'maize' ? 'male' : 'bisexual'
    );
  } else {
    return s.tagged(parts, f === 'maize' ? 'flower' : 'fruit', 'flower', f === 'maize' ? 'tassel' : 'grain');
  }
}
// One continuous surface with recessed channels between the kernel rows.
// The cob tapers at the silk end and is visible between filling kernels.

function kernels(p, center, axis, basis, size) {
  const n = p?.detail === 'closeup' ? 6 : 4;
  const rows = 21 * n;
  const cols = 14 * n;
  const points = (() => {
    const items = [];
    for (let j = 0, jEnd = rows; j <= jEnd; j++) {
      for (let i = 0, iEnd = cols; i <= iEnd; i++) {
        const t = j / rows;
        const u = i / cols;
        const z = 2 * t - 1;
        const a = 2 * Math.PI * u + 0.079 * Math.sin(5 * t);
        const dx = (2 * (i % n)) / n - 1;
        const dy = (2 * (j % n)) / n - 1;
        const grain = (1 - dx ** 4) * (1 - dy ** 4);
        const taper = (1.001 - z ** 8) ** 0.37 * (1 - 0.095 * z);
        const r = size * taper * (0.02 + 0.006 * grain * p?.gain);
        const at = L.add(L.add(center, L.mul(axis, size * 0.073 * z)), L.mul(m.direction(basis, a), r));
        const tint = 0.89 + 0.083 * Math.cos(17 * L.idiv(i, n) + 4 * L.idiv(j, n)) + 0.071 * z;
        items.push(s.vertex(p, at, L.mul(L.mul(p?.produce, tint), 0.52 + 0.65 * grain), 3, u, t));
      }
    }
    return items;
  })();
  return m.surface(points, rows, cols);
}

export function ear(p, node, k) {
  const axis = m.unit(L.add(m.UP, L.mul(s.radial(p?.phase + 1.56), 0.65)));
  const size = L.truthy(p?.staged) ? 0.58 + 0.42 * p?.gain : 1.0;
  const center = L.add(node, L.mul(axis, 0.064 * size));
  const basis = m.around(axis);
  const silk = L.add(center, L.mul(axis, 0.076 * size));
  const color = m.linear('#ecd285');
  return [
    ...(L.truthy(p?.staged)
      ? s.tagged(
          [
            L.truthy(p?.flowering)
              ? s.bead(p, center, axis, 0.026 * size, 0.073 * size, p?.produce, 14, 9)
              : kernels(p, center, axis, basis, size),
          ],
          L.truthy(p?.flowering) ? 'flower' : 'fruit',
          L.truthy(p?.flowering) ? null : 'flower',
          'ear',
          'female'
        )
      : organs.fruit(p, center, axis, 0.026, 0.073, L.mul(p?.green, 1.9), 'cucumber')),
    ...L.range(0, 5).map((j) =>
      s.blade(
        p,
        node,
        axis,
        m.direction(basis, j * s.TURN),
        0.034 * size,
        0.02 * size,
        0.14 * size,
        0.019 * size,
        L.mul(p?.green, 1.72),
        {
          fold: 0.62,
        }
      )
    ),
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = 22; j <= jEnd; j++) {
        const tip = s.at(silk, s.radial(j * s.TURN), 0.022 * s.vary(p, k + j * 2), -0.028 * s.vary(p, k + j * 2 + 1));
        for (const partValue of s.stem(p, s.curve(silk, tip, 0.018), 0.001, 0.00035, color, 4)) items.push(partValue);
      }
      return items;
    })(),
  ];
}
