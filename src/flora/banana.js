// Port of flora/banana.ls.
// The arch supports a single rachis. Each hand is a double row of
// pistillate flowers. The bell and its staminate flowers are separate.
import * as L from '../lambda/core.js';
import * as life from '../botany/reproduction.js';
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';

const STEM = [0.177, 0.298, 0.031];

const WINE = [0.135, 0.006, 0.053];

const CREAM = [0.99, 0.82, 0.41];

const END = [0.053, 0.019, 0.006];

const TOP = [0.207, 0.507, 0.133];

const TURN = 2.4;

function node(t) {
  return L.sub(L.add(TOP, L.mul([0.003 * t, -0.0172 * t, 0.002 * t], 1 - 0.043 * t)), L.mul(m.UP, 0.00074 * t * t));
}

function crown(a, u) {
  return L.add(m.radial(a, 0.0102 - 0.008 * u * u), m.radial(a + 1.5708, 0.022 * u));
}

function cushion(p, j, a, green) {
  const path = (t) => L.add(node(j), crown(a, t * 2 - 1));
  return b.sweep(p, path, (t) => 0.00013 + 0.0065 * Math.sin(t * Math.PI) ** 0.23, green, {
    rows: 12,
    cols: L.truthy(p?.close) ? 11 : 7,
    minRows: 5,
    paint: (t, theta, c, pos) => L.mul(c, 0.93 + 0.24 * Math.cos(theta)),
  });
}
// Pale fused tepals projecting from the tip of a green inferior ovary.
// The style remains visible until the spent perianth dries to a scar.

function blossom(p, at, d, size) {
  const base = L.sub(at, L.mul(d, 0.0008));
  const angle = m.around(d);
  const tube = b.sweep(
    p,
    (t) => L.add(base, L.mul(d, size * t)),
    (t) => size * (0.16 + 0.095 * t + 0.059 * Math.sin(t * Math.PI)),
    CREAM,
    {
      rows: 4,
      cols: L.truthy(p?.close) ? 10 : 6,
      tile: 2,
      sculpt: (pt, o, t, a, axis, x, y) => L.add(pt, L.mul(d, size * 0.084 * t ** 4 * Math.cos(5 * a))),
    }
  );
  const style = b.stem(p, base, L.add(base, L.mul(d, size * 1.26)), size * 0.081, size * 0.052, [0.98, 0.59, 0.11], {
    tile: 2,
  });
  return [
    tube,
    style,
    ...(() => {
      const items = [];
      for (let i = 0, iEnd = 2; i <= iEnd; i++) {
        if (!L.truthy(p?.close)) continue;
        const dir = m.direction(angle, L.div(L.mul(i, b.TAU), 3));
        const root = L.add(L.add(base, L.mul(d, L.mul(size, 0.82))), L.mul(dir, L.mul(size, 0.21)));
        items.push(
          b.stem(p, root, L.add(root, L.mul(L.add(dir, d), L.mul(size, 0.21))), L.mul(size, 0.071), L.mul(size, 0.019), CREAM, {
            tile: 2,
          })
        );
      }
      return items;
    })(),
  ];
}

function finger(p, j, i, a) {
  const id = j * 12 + i;
  const k = 481 + id * 9;
  const lane = L.idiv(i, 6);
  const u = ((i % 6) - 2.5 + (lane - 0.5) * 0.44) / 3.09;
  const base = L.add(L.add(node(j), crown(a, u)), L.mul(m.UP, 0.0036 - 0.0072 * lane));
  const d = m.radial(a + u * 0.66 + 0.04 * b.signed(p, k));
  const growth = life.progress(p);
  const w = life.dry(p);
  const opening = L.min(1.0, p?.bloomStage * 0.01);
  const set = growth > 0;
  const vigor = 1.06 - 0.028 * j + 0.061 * b.signed(p, k + 1);
  const length = vigor * (0.019 + 0.011 * opening + 0.031 * Math.sqrt(growth)) * (1 - 0.27 * w);
  const up = 0.768 + 0.088 * b.signed(p, k + 3) - 0.138 * lane;
  const path = (t) =>
    L.add(
      base,
      L.mul(
        length,
        L.add(
          L.mul(d, t + 0.103 * lane * t - (0.06 + 0.27 * growth) * t ** 3),
          L.mul(m.UP, t * (0.14 * opening - 0.49) * (1 - growth) + t * t * (0.24 + growth * (up - 0.24)) - 0.093 * t * growth)
        )
      )
    );
  const r = (0.00172 + 0.00053 * opening + 0.00345 * Math.sqrt(growth)) * (1 - 0.32 * w) * vigor;
  const thickness = (t) =>
    r * (0.29 + 0.77 * L.min(1.0, 4.4 * t) ** 1.53) * (0.94 + 0.076 * Math.sin(Math.PI * t) - 0.12 * t ** 3 - 0.69 * t ** 15);
  const ripeness = L.min(1.0, L.max(0.0, (growth - 0.48) * 1.93));
  const yellow = [1.0, 0.576 + 0.078 * b.signed(p, k + 4), 0.023];
  const fresh = b.mix([0.14, 0.36, 0.026], yellow, ripeness ** 2 * (3 - 2 * ripeness));
  const col = b.mix(fresh, [0.139, 0.043, 0.008], w ** 0.81);
  const body = b.sweep(p, path, thickness, col, {
    rows: L.truthy(p?.close) ? 22 : 13,
    cols: L.truthy(p?.close) ? 16 : 10,
    tile: 3,
    minRows: 5,
    minCols: 5,
    sculpt: (pt, o, t, theta, axis, x, y) =>
      L.add(o, L.mul(L.sub(pt, o), 1 + 0.046 * Math.cos(5 * theta + t) + w * 0.068 * Math.sin(13 * theta + 15 * t))),
    paint: (t, theta, c, pt) => {
      const stem = L.max(0.0, 1 - 3.7 * t);
      const hue = b.mix(c, STEM, stem * (1 - w) * 0.89);
      const ridge = Math.cos(5 * theta + 0.89 * t);
      const shade =
        (0.53 + 0.47 * L.min(1.0, 1.76 * t)) * (0.82 + 0.17 * Math.sin(theta + 0.36) + 0.058 * ridge - 0.28 * t ** 13);
      return L.mul(L.mul(hue, L.min(1.0, shade)), [1.0, 0.83 + 0.17 * t, 0.84 + 0.16 * t]);
    },
  });
  const tip = path(1.0);
  const axis = m.unit(L.sub(tip, path(0.98)));
  const remains = L.truthy(set)
    ? [
        b.sweep(
          p,
          (t) => L.add(tip, L.mul(axis, r * (0.49 * t - 0.16))),
          (t) => r * (0.32 - 0.21 * t + 0.064 * t * t),
          END,
          {
            rows: 3,
            cols: 7,
            tile: 0,
            sculpt: (pt, o, t, aLocal, z, x, y) => L.add(pt, L.mul(axis, 0.21 * r * Math.sin(3 * aLocal) * t)),
          }
        ),
        b.bead(p, L.add(tip, L.mul(axis, r * 0.33)), 0.18 * r, 0.116 * r, [0.113, 0.054, 0.013], {
          axis,
          cols: 6,
          rows: 3,
        }),
      ]
    : blossom(p, tip, axis, 0.0044 + 0.0055 * opening);
  return b.tagged([body, ...remains], L.truthy(set) ? 'fruit' : 'flower', L.truthy(set) ? 'flower' : null, 'banana', {
    site: id,
    sex: 'female',
    maturity: growth,
  });
}
// Closed bracts overlap around the tapered heart. An outer bract rolls
// back away from the two ranks of exposed flowers under its lip.

function bract(p, at, a, spread, size, idx) {
  const color = b.mix(WINE, [0.38, 0.022, 0.066], 0.08 + 0.092 * idx);
  const length = size * (0.071 - 0.0017 * idx);
  const outer = spread > 0;
  return b.patch(
    L.truthy(p?.close) ? 21 : 13,
    L.truthy(p?.close) ? 16 : 10,
    2,
    (u, t, j, i) => {
      const x = 2 * u - 1;
      const width = L.truthy(outer) ? (0.71 + 0.53 * Math.sin(t * Math.PI)) * (1 - t ** 3) ** 0.72 : 1.28 - 0.36 * t ** 4;
      const r = (1 - t) * (0.013 + 0.068 * t * (1.32 - t) + 0.0012 * idx) + 0.00007;
      const collar = 1 - (1 - t) ** 13;
      const radial = size * (0.0025 * (1 - collar) + r * collar + spread * (0.061 * t + 0.006 * Math.sin(t * 5)));
      const y = L.truthy(outer)
        ? size * (0.007 * x * x * width * t - 0.016 * t + spread * (0.061 * t * t - 0.024 * t ** 4))
        : -length * t +
          size * (0.007 * (1 - collar) + 0.007 * x * x * collar * (1 - t) - 0.002 * Math.cos(3 * x) * Math.sin(t * 3.14));
      const tint = b.mix(color, [0.77, 0.124, 0.114], L.truthy(outer) ? 0.071 + 0.48 * t : 0.096 * t * t);
      const shade = 0.43 + 0.37 * Math.sin(Math.PI * t) + 0.038 * Math.cos(31 * x + 2 * t) + 0.42 * x ** 10;
      return [L.add(at, m.radial(a + x * width * (L.truthy(outer) ? 0.53 : 1.18), radial, y)), L.mul(tint, shade)];
    },
    {
      minRows: 6,
      minCols: 4,
    }
  );
}

function bell(p, at, scale) {
  const opened = L.min(1.0, L.max(0.0, (p?.bloomStage - 64) * 0.028));
  const size = scale * (1.07 - 0.21 * opened);
  const core = b.bead(p, L.sub(at, L.mul(m.UP, 0.029 * size)), 0.017 * size, 0.036 * size, L.mul(WINE, 0.62), {
    rows: 14,
    cols: 16,
    tile: 2,
    shape: (z, a) => 1 + 0.45 * z,
  });
  const covers = (() => {
    const items = [];
    for (let i = 0, iEnd = 6; i <= iEnd; i++) {
      const angle = i * m.TURN;
      items.push(bract(p, at, angle, 0.0, size, i));
    }
    return items;
  })();
  const petals = (() => {
    const items = [];
    for (let i = 0, iEnd = 1; i <= iEnd; i++) {
      if (!(opened > 0)) continue;
      items.push(bract(p, L.add(at, L.mul(m.UP, 0.006 * size)), 0.24 + 2.32 * i, (0.78 + 0.22 * i) * opened, size, 7 + i));
    }
    return items;
  })();
  const florets = (() => {
    const items = [];
    for (let i = 0, iEnd = 11; i <= iEnd; i++) {
      if (!(opened > 0)) continue;
      const a = 0.17 + (i % 6) * 0.419 + 0.21 * L.idiv(i, 6);
      const root = L.add(at, m.radial(a, (0.011 + 0.0018 * L.idiv(i, 6)) * size, 0.002 * size));
      const dir = m.unit(m.radial(a, 0.32 + 0.58 * opened, -0.44 - 0.23 * L.idiv(i, 6)));
      const tip = L.add(root, L.mul(dir, size * (0.013 + 0.014 * opened + 0.0016 * Math.cos(i))));
      for (const partValue of [
        b.stem(p, root, tip, 0.00185 * size, 0.00248 * size, [0.82, 0.57, 0.15], {
          cols: 7,
          tile: 2,
        }),
        ...blossom(p, tip, dir, 0.0081 * size),
      ])
        items.push(partValue);
    }
    return items;
  })();
  return b.tagged([core, ...covers, ...petals, ...florets], 'flower', null, 'male-bud', {
    site: 60,
    sex: 'male',
    maturity: 0.0,
    flowers: 12,
  });
}

export function bunch(p, base) {
  const growth = life.progress(p);
  const green = b.mix(STEM, [0.128, 0.066, 0.017], life.dry(p));
  const neck = (t) => L.add(b.mix(base, TOP, t * t * (3 - 2 * t)), L.mul(m.UP, 0.204 * t * (1 - t) * (1 + 0.28 * t)));
  const bend = b.sweep(p, neck, (t) => 0.012 - 0.004 * t, green, {
    rows: 24,
    cols: 12,
    minRows: 8,
  });
  const spent = growth >= 0.91;
  const hands = L.min(5, Math.trunc(Math.ceil(p?.bloomStage / 16)));
  const count = L.truthy(spent) ? 3 : 6 + Math.trunc(8 * growth);
  const lastHand = hands === 0 ? 0.0 : hands - 0.47;
  const end = lastHand + 0.205 * count;
  const spine = b.sweep(
    p,
    (t) => node(t * end),
    (t) => 0.008 - 0.004 * t,
    green,
    {
      rows: 20,
      cols: 9,
      minRows: 6,
    }
  );
  const scars = (() => {
    const items = [];
    for (let i = 0, iEnd = count - 1; i <= iEnd; i++) {
      const pt = node(lastHand + 0.205 * i);
      items.push(
        b.bead(p, pt, 0.0061, 0.0019, [0.25, 0.21, 0.054], {
          cols: 9,
          rows: 4,
          tile: 0,
        })
      );
    }
    return items;
  })();
  const groups = (() => {
    const items = [];
    for (let j = 0, jEnd = 4; j <= jEnd; j++) {
      if (!(j < hands)) continue;
      const a = 0.58 + TURN * j;
      for (const partValue of [
        cushion(p, j, a, green),
        ...(() => {
          const items = [];
          for (let i = 0, iEnd = 11; i <= iEnd; i++) {
            for (const partValue of finger(p, j, i, a)) items.push(partValue);
          }
          return items;
        })(),
      ])
        items.push(partValue);
    }
    return items;
  })();
  const male = L.truthy(spent)
    ? [
        b.bead(p, node(end), 0.0043, 0.0026, END, {
          rows: 4,
          cols: 8,
          tile: 0,
        }),
      ]
    : bell(p, node(end), 1.14 - 0.53 * growth ** 2);
  return [bend, spine, ...scars, ...groups, ...male];
}
