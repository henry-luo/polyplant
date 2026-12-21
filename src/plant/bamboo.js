// Port of plant/bamboo.ls.
// TreeGen nature/canopy.js and nature/paramo.js. The cursor belongs
// to the growth plan. Changing tessellation cannot move a node.
import * as L from '../lambda/core.js';
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';
import * as flora from '../flora/paramo.js';

function node(p, culm, k, i) {
  const t = i / culm?.nodes;
  const at = culm?.path(t);
  const radius = culm?.r * (1 - 0.49 * t * t);
  const collar = b.stem(
    p,
    culm?.path(t - 0.004),
    culm?.path(t + 0.003),
    radius * 1.18,
    radius * 1.07,
    b.mix(culm?.tint, p?.straw, 0.43),
    {
      cols: L.truthy(p?.close) ? 12 : 7,
    }
  );
  if (L.truthy(p?.cane) || t < culm?.start) {
    return [collar];
  } else {
    const dir = culm?.a + i * 2.96;
    const reach = (0.116 + 0.124 * b.draw(p, k)) * (1 - 0.58 * t);
    const tip = L.add(L.add(at, L.mul(m.radial(dir), reach)), L.mul(m.UP, 0.061 + b.signed(p, k + 1) * 0.023));
    return [
      collar,
      b.stem(p, at, tip, p?.m?.width * 0.23, p?.m?.width * 0.063, culm?.tint, {
        cols: 4,
      }),
      ...(() => {
        const items = [];
        for (let q = 0, qEnd = 7; q <= qEnd; q++) {
          const z = k + 2 + 4 * q;
          const size = (0.061 + 0.05 * b.draw(p, z)) * (L.truthy(p?.fountain) ? 1.15 : p?.m?.form === 'giant' ? 0.76 : 1.0);
          items.push(
            b.blade(
              p,
              z + 3,
              b.mix(at, tip, 0.16 + q * 0.119),
              dir + (q % 2 === 1 ? -0.76 : 0.76) + 0.36 * b.signed(p, z + 1),
              size,
              size * (0.51 - q * 0.15),
              size * (L.truthy(p?.fountain) ? 0.151 : 0.126),
              p?.accent,
              {
                arch: size * 0.19,
                fold: 0.23,
                curve: b.signed(p, z + 2) * size * 0.17,
                rows: L.truthy(p?.close) ? 6 : 4,
                cols: 2,
                fine: q % 2 === 1,
              }
            )
          );
        }
        return items;
      })(),
    ];
  }
}

function cane(p, acc, i) {
  const a = p?.phase + i * m.TURN;
  const k = acc?.k + (i === 0 ? 0 : 1);
  const h = i === 0 ? 1.0 : 0.72 + 0.31 * b.draw(p, k - 1);
  const r = p?.m?.width * (0.88 + 0.21 * b.draw(p, k));
  const n = Math.trunc(
    Math.floor(h * (L.truthy(p?.cane) ? 12 : p?.m?.form === 'belly' ? 11 : L.truthy(p?.fountain) ? 15 : 24) + 0.5)
  );
  const edge = Math.sqrt(i / p?.m?.count);
  const base = m.radial(a, edge * (L.truthy(p?.fountain) ? 0.11 : L.truthy(p?.cane) ? 0.16 : 0.094));
  const arc = (L.truthy(p?.fountain) ? 0.32 : 0.095) * edge * (0.5 + b.draw(p, k + 1));
  const dir = m.radial(a);
  const side = m.radial(a + Math.PI / 2);
  const path = (t) =>
    L.add(
      L.add(L.add(base, L.mul(m.UP, h * t)), L.mul(dir, arc * t ** 2 + 0.011 * Math.sin(Math.PI * t))),
      L.mul(side, 0.009 * Math.sin(t * 5))
    );
  const tint = b.varied(p, k + 2, p?.base);
  const radius = (t) => r * (1 - 0.49 * t * t) * (p?.m?.form === 'belly' ? 1 + 0.56 * Math.sin(t * n * Math.PI) ** 2 : 1.0);
  const shoot = b.sweep(p, path, radius, tint, {
    rows: n * (L.truthy(p?.close) ? 5 : 3),
    cols: L.truthy(p?.close) ? 12 : 8,
    minRows: n,
    minCols: 4,
    paint: (t, x, c, pt) =>
      L.mul(p?.m?.form === 'striped' && Math.cos(4 * x) > 0.7 ? p?.accent : c, 0.86 + 0.15 * t + 0.09 * Math.cos(3 * x + 2 * t)),
  });
  const start = L.truthy(p?.fountain) ? 0.235 : 0.41 + 0.16 * Math.cos(i * 7);
  const first = L.truthy(p?.cane) ? n : Math.trunc(Math.ceil(start * n));
  const culm = {
    path,
    tint,
    a,
    nodes: n,
    r,
    start,
  };
  const nodes = (() => {
    const items = [];
    for (let j = 1, jEnd = n - 1; j <= jEnd; j++) {
      for (const partValue of node(p, culm, k + 3 + 34 * (j - first), j)) items.push(partValue);
    }
    return items;
  })();
  const count = L.truthy(p?.cane) ? 15 : 7;
  const z = k + 3 + (n - first) * 34;
  const leaves = (() => {
    const items = [];
    for (let j = 0, jEnd = count - 1; j <= jEnd; j++) {
      const t = j / count;
      const cursor = z + 3 * j;
      const size = (0.105 + 0.054 * b.draw(p, cursor)) * (L.truthy(p?.cane) ? 2 : 1);
      items.push(
        b.blade(
          p,
          cursor + 2,
          path(0.86 + t * 0.14),
          j * m.TURN + a,
          size * (1 - 0.81 * t),
          size * (t * 1.47 - 0.46),
          L.truthy(p?.cane) ? 0.015 : 0.011,
          p?.accent,
          {
            arch: size * 0.47,
            twist: 0.74 * b.signed(p, cursor + 1),
            power: 0.57,
            flare: -0.54,
          }
        )
      );
    }
    return items;
  })();
  return {
    k: z + 3 * count,
    parts: [...acc?.parts, [shoot, ...nodes, ...leaves]],
  };
}

function tuft(p, culm, acc, i) {
  const t = i / 10;
  const at = culm?.path(t);
  const collar =
    i === 10
      ? []
      : [
          b.stem(p, at, culm?.path(t + 0.009), culm?.w * (1.37 - 0.6 * t), culm?.w, L.mul(p?.straw, 1.24), {
            cols: 5,
            fine: true,
          }),
        ];
  const skip = i < 2 || (i < 5 && b.draw(p, acc?.k) < 0.18);
  const k = acc?.k + (i >= 2 && i < 5 ? 1 : 0);
  if (L.truthy(skip)) {
    return {
      k,
      parts: [...acc?.parts, ...collar],
    };
  } else {
    const a = culm?.a + i * m.TURN + 0.26 * b.signed(p, k);
    const tip = L.add(L.add(at, L.mul(m.UP, 0.063 + 0.088 * b.draw(p, k + 1))), m.radial(a, 0.038 + 0.08 * b.draw(p, k + 2)));
    const leaf = b.varied(p, k + 4, b.mix(p?.base, p?.accent, 0.13 + 0.66 * b.draw(p, k + 3)));
    const blades = (() => {
      const items = [];
      for (let j = 0, jEnd = 7; j <= jEnd; j++) {
        const z = k + 5 + 8 * j;
        const angle = a + (j % 2 === 1 ? 1 : -1) * (0.36 + b.draw(p, z) * 1.14);
        const reach = 0.028 + 0.052 * b.draw(p, z + 1);
        const old = b.draw(p, z + 2) < (j < 2 ? 0.53 : 0.12);
        items.push(
          b.blade(
            p,
            z + 7,
            b.mix(at, tip, 0.16 + 0.114 * j),
            angle,
            reach,
            (L.truthy(old) ? 0.024 : 0.102) + 0.048 * b.draw(p, z + 3),
            0.0042 + b.draw(p, z + 4) * 0.0048,
            L.truthy(old) ? p?.straw : leaf,
            {
              flutter: !L.truthy(old),
              arch: 0.011,
              fold: 0.34,
              curve: 0.014 * b.signed(p, z + 5),
              rows: L.truthy(p?.close) ? 7 : 4,
              cols: L.truthy(p?.close) ? 4 : 2,
              minRows: 2,
              minCols: 1,
              twist: 0.28 * b.signed(p, z + 6),
              power: 0.8,
            }
          )
        );
      }
      return items;
    })();
    return {
      k: k + 69,
      parts: [
        ...acc?.parts,
        ...collar,
        b.stem(p, at, tip, culm?.w * 0.65, 0.0016, culm?.tint, {
          cols: 4,
        }),
        ...blades,
      ],
    };
  }
}

function paramo(p, acc, i) {
  const k = acc?.k;
  const edge = Math.sqrt(i / p?.m?.count);
  const a = p?.phase + i * m.TURN;
  const foot = m.radial(a, 0.191 * edge);
  const h = 0.96 + b.signed(p, k) * 0.14 - edge * 0.317;
  const reach = (0.17 + b.draw(p, k + 1) * 0.16) * edge;
  const path = (t) =>
    L.add(L.add(L.add(foot, L.mul(m.UP, h * t)), m.radial(a, reach * t ** 1.32)), m.radial(a + 1.57, 0.024 * Math.sin(6 * t)));
  const tint = b.varied(p, k + 3, b.mix(p?.straw, p?.base, 0.1 + 0.52 * b.draw(p, k + 2)));
  const w = p?.m?.width * (0.88 + 0.34 * b.draw(p, k + 4));
  const shoot = b.sweep(p, path, (t) => w * (1 - 0.52 * t), tint, {
    rows: 20,
    minRows: 10,
    cols: L.truthy(p?.close) ? 8 : 5,
  });
  const culm = {
    a,
    path,
    w,
    tint,
  };
  const nodes = [
    {
      k: k + 5,
      parts: [shoot],
    },
    ...L.range(1, 10),
  ].reduce((prev, j) => tuft(p, culm, prev, j));
  const spike = i % 5 === 2 ? flora.panicle(p, nodes?.k, path(1.0), a, edge) : [];
  return {
    k: nodes?.k + (i % 5 === 2 ? 46 : 0),
    parts: [...acc?.parts, [...nodes?.parts, ...spike]],
  };
}

export function grow(settings) {
  const f = settings?.m?.form;
  const p = {
    ...settings,
    fountain: f === 'fountain',
    cane: f === 'cane',
    straw: m.linear(f === 'chusquea' ? '#9b774c' : '#e9d69a'),
  };
  const batch = [
    {
      k: 1,
      parts: [],
    },
    ...L.range(0, p?.m?.count - 1),
  ].reduce((acc, i) => (f === 'chusquea' ? paramo(p, acc, i) : cane(p, acc, i)));
  return (() => {
    const items = [];
    for (const part of batch?.parts ?? []) {
      for (const partValue of part) items.push(partValue);
    }
    return items;
  })();
}
