// Port of flora/edible.ls.
// TreeGen nature/edible.js. Keep the central berry when fine drupelets,
// seeds and spent flowers drop out at low detail.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as flower from './brush_bloom.js';

function fruit(p, k, at, r) {
  const staged = p?.bloomStage != null && p?.bloomStage > 100;
  const c = L.truthy(staged)
    ? L.mul(p?.accent, 0.84 + 0.23 * b.draw(p, k))
    : b.mix(p?.accent, m.linear('#ced475'), b.draw(p, k) ** 6 * 0.75);
  const raised = p?.f === 'cloudberry';
  const straw = p?.f === 'woodberry';
  const stripe = p?.f === 'gooseberry';
  const compound = L.truthy(raised) ? raised : p?.cane;
  const dir = L.truthy(raised) ? 1 : -1;
  const h = r * (L.truthy(straw) ? 1.21 : p?.f === 'blackberry' ? 1.29 : L.truthy(raised) ? 0.81 : 1.04);
  const center = L.add(at, L.mul(m.UP, h * dir));
  const shape = (z, a) => (L.truthy(straw) ? 0.95 + 0.39 * z : L.truthy(compound) ? 0.92 - 0.12 * dir * z : 1.0);
  const core = b.bead(p, center, r * (L.truthy(compound) ? 0.86 : 1.0), h, c, {
    cols: L.truthy(stripe) ? (L.truthy(p?.close) ? 48 : 24) : L.truthy(staged) ? 20 : L.truthy(p?.close) ? 14 : 9,
    rows: L.truthy(staged) ? 12 : L.truthy(p?.close) ? 9 : 6,
    shape,
    paint: (t, a, color, pt) => L.mul(c, (0.58 + 0.6 * t) * (L.truthy(stripe) ? 1 + 0.36 * Math.cos(a * 12) : 1.0)),
  });
  const n = L.truthy(raised) ? 14 : L.truthy(compound) ? 30 : L.truthy(straw) ? 37 : 0;
  const size = r * (L.truthy(raised) ? 0.466 : L.truthy(straw) ? 0.058 : 0.34);
  const details =
    n === 0
      ? []
      : (() => {
          const items = [];
          for (let j = 0, jEnd = n - 1; j <= jEnd; j++) {
            const z = ((j + 0.5) * 2) / n - 1;
            const a = j * m.TURN + p?.phase;
            const pt = L.add(
              L.add(center, L.mul(m.radial(a), r * Math.sqrt(1 - z * z) * shape(z, a) * (L.truthy(compound) ? 0.78 : 1.0))),
              L.mul(m.UP, h * z)
            );
            items.push(
              b.bead(
                p,
                pt,
                size,
                size * (L.truthy(straw) ? 1.38 : 1.08),
                L.truthy(straw) ? m.linear('#efc271') : b.varied(p, k + 1 + j, c, 0.64),
                {
                  cols: L.truthy(staged) ? 10 : L.truthy(p?.close) ? 7 : 5,
                  rows: L.truthy(staged) ? 7 : L.truthy(p?.close) ? 5 : 3,
                  fine: true,
                }
              )
            );
          }
          return items;
        })();
  const z = k + 1 + (L.truthy(compound) ? n : 0);
  const calyx =
    L.truthy(straw) || L.truthy(compound)
      ? L.range(0, 4).map((j) =>
          b.blade(p, z + j, at, (j * b.TAU) / 5 + p?.phase, 0.81 * r, dir * r * 0.32, 0.225 * r, p?.base, {
            rows: 4,
            cols: 2,
            minRows: 2,
            arch: r * 0.19,
          })
        )
      : [
          b.bead(p, L.sub(center, L.mul(m.UP, h)), r * 0.17, r * 0.12, m.linear('#593328'), {
            rows: 3,
            cols: 5,
            fine: true,
          }),
        ];
  return {
    k: L.truthy(straw) || L.truthy(compound) ? z + 5 : z,
    parts: b.tagged([core, ...details, ...calyx], 'fruit', 'flower', p?.f, {
      at,
      r,
    }),
  };
}

export function berry(p, k, tip, i) {
  return L.truthy(p?.low) && i % 4 === 1 && p?.bloomStage == null
    ? flower.bloom(p, k, tip, 0.156, m.linear('#fff7dd'), 5, 1, 0.18)
    : L.truthy(p?.currant)
      ? (() => {
          const n = p?.f === 'redcurrant' ? 9 : 6;
          const end = L.sub(tip, L.mul(m.UP, 0.026 * n));
          return {
            k: k + n,
            parts: [
              b.stem(p, tip, end, 0.003, 0.0015, p?.base),
              ...(() => {
                const items = [];
                for (let j = 0, jEnd = n - 1; j <= jEnd; j++) {
                  const start = b.mix(tip, end, j / n);
                  const at = L.add(start, L.mul(m.radial(j * m.TURN), 0.033));
                  for (const partValue of [
                    b.stem(p, start, at, 0.0022, 0.0015, p?.base),
                    ...fruit(p, k + j, at, 0.03 - 0.00076 * j)?.parts,
                  ])
                    items.push(partValue);
                }
                return items;
              })(),
            ],
          };
        })()
      : fruit(
          p,
          k,
          tip,
          p?.f === 'cloudberry' ? 0.134 : L.truthy(p?.low) ? 0.127 : L.truthy(p?.cran) ? 0.077 : L.truthy(p?.cane) ? 0.058 : 0.042
        );
}

export function umbel(p, k, at) {
  const ball = p?.chives;
  const n = L.truthy(p?.chives) ? 53 : L.truthy(p?.dill) ? 20 : 11;
  const r = L.truthy(ball) ? 0.057 : L.truthy(p?.dill) ? 0.176 : 0.102;
  const parts = (() => {
    const items = [];
    for (let j = 0, jEnd = n - 1; j <= jEnd; j++) {
      const y = L.truthy(ball) ? 1 - (1.82 * j) / n : 0.51 - (0.21 * j) / n;
      const d = m.radial(j * m.TURN, L.truthy(ball) ? Math.sqrt(1 - y * y) : Math.sqrt((j + 1) / n), y);
      const pt = L.add(at, L.mul(d, r));
      for (const partValue of [
        b.stem(p, at, pt, 0.021 * r, 0.009 * r, p?.base, {
          cols: 4,
          fine: L.truthy(ball) && j % 3 === 1,
        }),
        ...(L.truthy(ball)
          ? [
              b.bead(p, pt, r * 0.154, r * 0.305, b.varied(p, k + j, p?.accent), {
                axis: d,
                rows: 4,
                cols: L.truthy(p?.close) ? 7 : 5,
                shape: (z, a) => 1 + 0.28 * z,
                fine: j % 3 === 1,
              }),
            ]
          : (() => {
              const items = [];
              for (let i = 0, iEnd = 5; i <= iEnd; i++) {
                const bud = L.add(L.add(pt, L.mul(m.radial(i * m.TURN), 0.036 * r * Math.sqrt(i))), L.mul(m.UP, r * 0.049));
                items.push(
                  b.bead(p, bud, 0.048 * r, 0.054 * r, b.varied(p, k + 6 * j + i, p?.accent), {
                    rows: 3,
                    cols: 4,
                    fine: i > 2,
                  })
                );
              }
              return items;
            })()),
      ])
        items.push(partValue);
    }
    return items;
  })();
  return {
    k: k + n * (L.truthy(ball) ? 1 : 6),
    parts: b.tagged(parts, 'flower', null, p?.f),
  };
}

export function spike(p, k, path, a) {
  const n = L.truthy(p?.thyme) ? 9 : 29;
  const r = L.truthy(p?.sage) ? 0.016 : L.truthy(p?.thyme) ? 0.014 : 0.01;
  const parts = (() => {
    const items = [];
    for (let j = 0, jEnd = n - 1; j <= jEnd; j++) {
      const t = 1 - (L.truthy(p?.thyme) ? 0.006 : 0.0065) * j;
      const d = m.radial(a + j * m.TURN, 0.86, 0.51);
      items.push(
        b.bead(p, L.add(path(t), L.mul(d, r * 0.79)), r, r * (L.truthy(p?.sage) ? 2.0 : 1.26), b.varied(p, k + j, p?.accent), {
          axis: d,
          rows: 4,
          cols: 5,
          shape: (z, u) => 1 + 0.37 * z,
        })
      );
    }
    return items;
  })();
  return {
    k: k + n,
    parts: b.tagged(parts, 'flower', null, p?.f),
  };
}
