// Port of flora/garden_heads.ls.
// Flower heads and seed structures in TreeGen nature/garden.js.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as flower from './brush_bloom.js';

// radius, petals, whorls, cup depth, point, spread
const HEADS = {
  rose: [0.098, 9, 4, 0.58, 0.47, 1],
  dahlia: [0.151, 16, 5, 0.27, 0.82, 1],
  avens: [0.174, 8, 1, 0.19, 0.48, 1],
  saxifrage: [0.128, 5, 1, 0.31, 0.55, 1],
  dandelion: [0.13, 27, 3, 0.16, 0.46, 1],
  bindweed: [0.146, 5, 1, 0.92, 0.39, 1],
};

function head(k, parts, style) {
  return {
    k,
    parts: b.tagged(parts, 'flower', null, style),
  };
}

export function treeSpike(p) {
  return b.tagged(
    [
      b.stem(p, m.UP, L.mul(m.UP, 1.53), 0.017, 0.014, p?.accent, {
        cols: 12,
      }),
    ],
    'flower',
    null,
    'grasstree'
  );
}

export function axil(p, k, pt, a, j) {
  return p?.f === 'crowberry' && j % 5 === 0
    ? b.tagged(
        [
          b.bead(
            p,
            pt,
            0.046,
            0.041,
            p?.accent,
            p?.bloomStage > 100
              ? {
                  cols: 20,
                  rows: 12,
                }
              : {}
          ),
        ],
        'fruit',
        'flower',
        p?.f,
        {
          at: pt,
          r: 0.036,
        }
      )
    : p?.f === 'emu' && j % 5 === 1
      ? (() => {
          const d = m.radial(a);
          const tip = L.add(pt, L.mul(d, 0.11));
          return [
            b.stem(p, pt, tip, 0.012, 0.024, p?.accent),
            ...flower.bloom(p, k, tip, 0.038, p?.accent, 5, 1, 0.51, {
              axis: d,
              small: true,
            })?.parts,
          ];
        })()
      : [];
}

function clover(p, k, top) {
  const tip = L.add(top, L.mul(m.UP, 0.185));
  const pink = m.linear('#ca8195');
  const parts = (() => {
    const items = [];
    for (let j = 0, jEnd = 30; j <= jEnd; j++) {
      const y = j / 16 - 1;
      const d = m.radial(j * m.TURN, Math.sqrt(1 - y * y), y);
      items.push(
        b.bead(p, L.add(tip, L.mul(d, 0.07)), 0.023, 0.044, b.mix(p?.accent, pink, b.draw(p, k + j) * 0.45), {
          axis: d,
          cols: 5,
          rows: 3,
        })
      );
    }
    return items;
  })();
  return head(k + 31, [b.stem(p, top, tip, 0.006, 0.003, p?.base), ...parts], p?.f);
}

function seedHead(p, k, top) {
  const ball = p?.f === 'dandelion';
  const n = L.truthy(p?.close) ? 90 : 47;
  const straw = m.linear('#ddcca3');
  const fluff = m.linear('#fcf5e0');
  const seeds = (() => {
    const items = [];
    for (let j = 0, jEnd = n - 1; j <= jEnd; j++) {
      const y = L.truthy(ball) ? (2 * (j + 0.5)) / n - 1 : b.draw(p, k + 2 * j);
      const d = m.radial(j * m.TURN, Math.sqrt(1 - y * y), y);
      const tip = L.truthy(ball)
        ? L.add(top, L.mul(d, 0.141))
        : L.add(L.add(top, L.mul(d, 0.061)), L.mul(m.UP, 0.077 * b.draw(p, k + 2 * j + 1)));
      for (const partValue of [
        b.stem(p, top, tip, 0.0013, 0.0009, straw, {
          cols: 3,
          fine: j % 3 !== 0,
        }),
        b.bead(p, tip, L.truthy(ball) ? 0.011 : 0.016, L.truthy(ball) ? 0.012 : 0.044, fluff, {
          axis: L.truthy(ball) ? d : m.UP,
          rows: 3,
          cols: 4,
          fine: j % 3 !== 0,
        }),
      ])
        items.push(partValue);
    }
    return items;
  })();
  return {
    k: L.truthy(ball) ? k : k + 2 * n,
    parts: b.tagged([b.bead(p, top, 0.032, 0.041, m.linear('#cebd84')), ...seeds], 'fruit', 'flower', p?.f, {
      at: top,
      r: 0.13,
    }),
  };
}

export function terminal(p, k, i, path, h, a) {
  const top = path(1.0);
  const q = HEADS?.[p?.f];
  if (p?.f === 'clover' && i % 3 === 0) {
    return clover(p, k, top);
  } else if (
    (p?.f === 'dandelion' && L.truthy(p?.bloomStage == null ? i % 3 === 1 : p?.bloomStage > 100)) ||
    p?.f === 'cottonGrass'
  ) {
    return seedHead(p, k, top);
  } else if (q != null) {
    return flower.bloom(p, k + 1, top, q?.[0] * L.max(0.77, h), b.varied(p, k, p?.accent), q?.[1], q?.[2], q?.[3], {
      point: q?.[4],
      spread: q?.[5],
      axis: m.unit(m.radial(a, 0.22, 0.975)),
    });
  } else if (L.inn(p?.f, ['dock', 'nettle', 'arctic'])) {
    const n = p?.f === 'dock' ? 39 : p?.f === 'arctic' ? 13 : 22;
    return head(
      k + n,
      (() => {
        const items = [];
        for (let j = 0, jEnd = n - 1; j <= jEnd; j++) {
          const w = (p?.f === 'dock' ? 0.037 : 0.021) * (1 - (0.58 * j) / n);
          items.push(
            b.bead(
              p,
              L.add(path(0.72 + (0.28 * j) / n), L.mul(m.radial(j * m.TURN), w)),
              w * 0.73,
              w * 1.28,
              b.varied(p, k + j, p?.accent),
              {
                rows: 3,
                cols: 5,
                fine: j % 2 === 0,
              }
            )
          );
        }
        return items;
      })(),
      p?.f
    );
  } else if (p?.f === 'thistle') {
    const core = b.bead(p, top, 0.073, 0.092, p?.base, {
      shape: (z, x) => 1 + 0.12 * Math.cos(12 * x + z * 8),
    });
    return head(
      k + 136,
      [
        core,
        ...(() => {
          const items = [];
          for (let j = 0, jEnd = 67; j <= jEnd; j++) {
            const tip = L.add(L.add(top, L.mul(m.radial(j * m.TURN), 0.066 * Math.sqrt(j / 68))), L.mul(m.UP, 0.067));
            items.push(
              b.stem(
                p,
                tip,
                L.add(tip, L.mul(m.UP, 0.074 + 0.023 * b.draw(p, k + 2 * j))),
                0.005,
                0.002,
                b.varied(p, k + 2 * j + 1, p?.accent),
                {
                  cols: 3,
                  fine: j % 2 === 0,
                }
              )
            );
          }
          return items;
        })(),
      ],
      p?.f
    );
  } else if (p?.f === 'desertPea') {
    return head(
      k + 4,
      (() => {
        const items = [];
        for (let j = 0, jEnd = 3; j <= jEnd; j++) {
          const angle = (j * Math.PI) / 2;
          const tip = L.add(top, L.mul(m.radial(angle), 0.077));
          for (const partValue of [
            b.blade(p, k + j, tip, angle, 0.082, 0.219, 0.061, p?.accent, {
              fold: 0.78,
              arch: -0.029,
            }),
            b.bead(p, tip, 0.042, 0.055, m.linear('#281321')),
          ])
            items.push(partValue);
        }
        return items;
      })(),
      p?.f
    );
  } else {
    return {
      k,
      parts: [],
    };
  }
}

export function coffee(p, k, pt, a) {
  return (() => {
    const items = [];
    for (let j = 0, jEnd = 2; j <= jEnd; j++) {
      const berry = L.add(L.add(pt, L.mul(m.radial(a + j), 0.021)), L.mul(m.UP, 0.011 * b.signed(p, k + 2 * j)));
      for (const partValue of [
        ...(p?.bloomStage == null ? [] : [b.stem(p, pt, berry, 0.0013, 0.001, p?.base)]),
        ...b.tagged(
          [
            b.bead(
              p,
              berry,
              0.014,
              0.016,
              p?.bloomStage != null || b.draw(p, k + 2 * j + 1) < 0.74 ? p?.accent : p?.base,
              p?.bloomStage > 100
                ? {
                    cols: 14,
                    rows: 9,
                  }
                : {
                    cols: 6,
                    rows: 4,
                  }
            ),
          ],
          'fruit',
          'flower',
          p?.f,
          {
            at: berry,
            r: 0.022,
          }
        ),
      ])
        items.push(partValue);
    }
    return items;
  })();
}

export function cocoa(p, k, i, a, bark) {
  const pod = m.radial(a, 0.074, 0.23 + i * 0.056);
  const fruit = b.bead(p, pod, 0.037, 0.082, b.varied(p, k, p?.accent), {
    axis: m.unit(m.radial(a, 0.34, -0.94)),
    cols: p?.bloomStage > 100 ? 60 : 24,
    rows: p?.bloomStage > 100 ? 20 : 11,
    shape: (z, x) => (1 + 0.119 * Math.cos(10 * x)) * (1 + 0.19 * z),
  });
  return [
    b.stem(p, L.mul(m.UP, pod?.[1] + 0.043), pod, 0.006, 0.005, bark),
    ...b.tagged([fruit], 'fruit', 'flower', p?.f, {
      at: pod,
      r: 0.018,
    }),
  ];
}

export function cotton(p, k, tip) {
  const bracts = flower.bloom(p, k, tip, 0.084, p?.base, 4, 1, 0.41, {
    small: true,
  });
  const bolls = L.range(0, 3).map((j) =>
    b.bead(
      p,
      L.add(L.add(tip, L.mul(m.radial(j * m.TURN), 0.039)), L.mul(m.UP, 0.038)),
      0.044,
      0.055,
      b.varied(p, bracts?.k + j, p?.accent),
      {
        shape: (z, x) => 1 + 0.081 * Math.cos(7 * x + 9 * z),
      }
    )
  );
  return [
    ...(p?.bloomStage == null ? bracts?.parts : []),
    ...b.tagged(bolls, 'fruit', 'flower', p?.f, {
      at: tip,
      r: 0.09,
    }),
  ];
}

export function tobacco(p, k, a) {
  const tip = m.radial(a, 0.058, 1 + 0.085 * b.draw(p, k));
  return [
    b.stem(p, m.UP, tip, 0.004, 0.009, p?.base),
    ...flower.bloom(p, k + 1, tip, 0.036, p?.accent, 5, 1, 0.57, {
      small: true,
    })?.parts,
  ];
}
