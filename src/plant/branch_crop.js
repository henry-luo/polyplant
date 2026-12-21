// Port of plant/branch_crop.ls.
// Branching crops from TreeGen plants/crop-geometry.js. Work out the
// random offsets from the nodes that actually carry fruit at this stage.
import * as L from '../lambda/core.js';
import * as m from '../botany/mesh.js';
import * as s from '../botany/patch.js';
import * as rng from '../botany/random.js';
import * as leaf from './crop_leaves.js';
import * as flora from '../flora/crop_organs.js';

const PINNAE = {
  peanut: [2, 0.071, false],
  bean: [1, 0.123, true],
  soy: [1, 0.141, true],
  pea: [2, 0.084, false],
  lentil: [6, 0.035, false],
  chickpea: [5, 0.046, true],
  tomato: [3, 0.094, true],
  potato: [3, 0.094, true],
};

function fruiting(p, i, j) {
  return L.truthy(p?.fruiting) && (j === 2 || (j === 4 && i % 2 === 0));
}

function pods(p, j) {
  return p?.pods > 0 && (j % 2 === 1 || (L.truthy(p?.pea) && j === 4));
}

function draws(p, i, j) {
  const t = (j + 1) / p?.nodes;
  if (L.truthy(p?.canola)) {
    return 1 + (t < 0.5 ? 2 : t >= 0.76 && !L.truthy(p?.young) ? 7 : 0);
  } else {
    return (
      1 +
      p?.foliage +
      (L.truthy(p?.young) ? 0 : L.truthy(fruiting(p, i, j)) ? (p?.form === 'tomato' ? 8 : 2) : L.truthy(pods(p, j)) ? p?.pods : 0)
    );
  }
}

function plan(p, i) {
  return L.cumsum([1, ...L.range(0, p?.nodes - 1).map((j) => draws(p, i, j))]);
}

function pea_tip(p, k, node, end, a, d, dir) {
  const points = [
    end,
    ...L.range(1, 19).map((b) =>
      s.at(L.add(end, L.mul(d, 0.004 * b)), dir, 0.023 * Math.sin(0.66 * b), b * 0.004 + 0.022 * (1 - Math.cos(b * 0.66)))
    ),
  ];
  return [
    leaf.broad(p, k, node, s.radial(a - 0.75), 0.081, 0.048, 0.054, 0.023, 'pea'),
    ...L.range(1, 19).map((b) => s.tube(p, points?.[b - 1], points?.[b], 0.0018, 0.0013, p?.green, 4)),
  ];
}

function pinnate(p, k, node, a, d, dir) {
  const pairs = p?.plan?.[0];
  const r = p?.w * p?.plan?.[1];
  const size = p?.w * (L.inn(p?.form, ['tomato', 'potato']) ? 0.374 : 0.279);
  const end = s.at(node, d, size, 0.029 * s.vary(p, k));
  const path = s.curve(node, end, 0.038);
  return [
    ...s.stem(p, path, 0.004, 0.0018, p?.green),
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = pairs - 1; j <= jEnd; j++) {
        for (const [idx, flank] of ([-1.0, 1.0] ?? []).entries()) {
          const root = s.point(path, 0.29 + (0.62 * j) / pairs);
          const side = s.radial(a + flank * (1.46 - (0.41 * j) / pairs));
          const q = k + 1 + 8 * j + 4 * idx;
          items.push(
            leaf.broad(
              p,
              q + 2,
              root,
              side,
              r * 2.15 * s.vary(p, q),
              r,
              0.028 - 0.059 * rng.draw(p?.seed, q + 1),
              r * 0.56,
              p?.form
            )
          );
        }
      }
      return items;
    })(),
    ...(L.truthy(p?.plan?.[2])
      ? [leaf.broad(p, k + 1 + 8 * pairs, end, d, r * 2.59, r * 1.26, -r * 0.54, r * 0.67, p?.form)]
      : []),
    ...(L.truthy(p?.pea) ? pea_tip(p, k + 1 + 8 * pairs, node, end, a, d, dir) : []),
  ];
}

function truss(p, k, node, a, i) {
  const tomato = p?.form === 'tomato';
  const n = L.truthy(tomato) ? 4 : 1;
  const end = s.at(node, s.radial(a), L.truthy(tomato) ? 0.18 : 0.167, -0.022);
  const path = s.curve(node, end, 0.061);
  return [
    ...s.stem(p, path, 0.008, 0.004, p?.green),
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = n - 1; j <= jEnd; j++) {
        const b = s.point(path, (j + 1) / n);
        const side = s.radial(a + (j % 2 === 1 ? -1.12 : 1.12));
        const tip = s.at(b, side, L.truthy(tomato) ? 0.049 : 0.023, -0.038 - 0.018 * j);
        for (const partValue of [
          ...s.stem(p, s.curve(b, tip, 0.013), 0.005, 0.004, p?.green),
          ...flora.truss_fruit(p, k + j * 2, side, tip, i, j),
        ])
          items.push(partValue);
      }
      return items;
    })(),
  ];
}

function canola(p, k, node, d, t) {
  const tip = s.at(node, d, 0.091, 0.067);
  if (t < 0.5) {
    return [leaf.broad(p, k, node, d, 0.187, 0.046, 0.061, 0.032, 'tomato')];
  } else {
    return [
      s.tube(p, node, tip, 0.0028, 0.0017, p?.green),
      ...(t < 0.76
        ? [s.tube(p, tip, s.at(tip, d, 0.031, 0.067), 0.003, 0.0019, p?.green)]
        : L.truthy(p?.young)
          ? []
          : (() => {
              const items = [];
              for (let b = 0, bEnd = 6; b <= bEnd; b++) {
                const pt = s.at(tip, s.radial(b * s.TURN), 0.026, 0.008 * b);
                for (const partValue of [
                  s.tube(p, tip, pt, 0.0017, 0.001, p?.green, 4),
                  ...(L.truthy(p?.staged) && !L.truthy(p?.flowering)
                    ? s.tagged(
                        [
                          s.tube(
                            p,
                            pt,
                            L.add(pt, L.mul(L.add(m.UP, L.mul(d, 0.55)), 0.064 * p?.gain)),
                            0.003 * p?.gain,
                            0.001,
                            p?.produce
                          ),
                        ],
                        'fruit',
                        'flower',
                        'silique'
                      )
                    : flora.bud(
                        p,
                        pt,
                        m.unit(L.add(m.UP, L.mul(d, 0.42))),
                        0.022 * s.vary(p, k + b),
                        L.truthy(p?.staged) ? m.linear('#ffdd33') : p?.produce,
                        4
                      )),
                ])
                  items.push(partValue);
              }
              return items;
            })()),
    ];
  }
}

function organs(p, i, j, k, node, angle, a, d, end) {
  if (L.truthy(p?.young)) {
    return [];
  } else if (L.truthy(p?.fruiting)) {
    return [
      ...(L.truthy(fruiting(p, i, j)) ? truss(p, k, node, angle + 1.24, i + j) : []),
      ...(!L.truthy(p?.staged) && j === p?.nodes - 1 && i % 2 === 0
        ? flora.bud(p, end, d, 0.017, m.linear(p?.form === 'tomato' ? '#ffcd21' : '#fff6ef'))
        : []),
    ];
  } else if (L.inn(p?.form, ['peanut', 'potato'])) {
    const tip = s.at(node, d, 0.07, 0.055);
    if (j !== p?.nodes - 1 && j !== 2) {
      return [];
    } else {
      return [
        s.tube(p, node, tip, 0.004, 0.002, p?.green),
        ...(() => {
          const items = [];
          for (let b = 0, bEnd = p?.form === 'peanut' ? 0 : 3; b <= bEnd; b++) {
            const side = s.radial(b * s.TURN);
            const pt = s.at(tip, side, 0.04, 0.018 * b);
            for (const partValue of [
              s.tube(p, tip, pt, 0.002, 0.001, p?.green),
              ...(!L.truthy(p?.staged)
                ? flora.bud(p, pt, m.unit(L.add(m.UP, L.mul(side, 0.93))), 0.035, p?.produce)
                : L.truthy(p?.flowering)
                  ? flora.blossom(
                      p,
                      pt,
                      m.unit(L.add(m.UP, L.mul(side, 0.93))),
                      0.035,
                      m.linear(p?.form === 'peanut' ? '#ffcb1e' : '#eecbfa')
                    )
                  : p?.form === 'potato'
                    ? s.tagged(
                        [
                          s.bead(
                            p,
                            L.sub(pt, L.mul(m.UP, 0.025 * p?.gain)),
                            m.UP,
                            0.025 * p?.gain,
                            0.026 * p?.gain,
                            L.mul(p?.green, 1.7),
                            20,
                            13
                          ),
                        ],
                        'fruit',
                        'flower',
                        'berry'
                      )
                    : [s.tube(p, pt, L.sub(pt, L.mul(m.UP, L.mul(L.min(pt?.[1], 0.24), p?.gain))), 0.002, 0.0017, p?.green)]),
            ])
              items.push(partValue);
          }
          return items;
        })(),
      ];
    }
  } else if (L.truthy(pods(p, j))) {
    return (() => {
      const items = [];
      for (let b = 0, bEnd = p?.pods - 1; b <= bEnd; b++) {
        const side = s.radial(a + b * 0.8 - 0.92 + j * 0.752);
        const top = s.at(node, side, p?.w * (0.15 + 0.071 * b), 0.018);
        for (const partValue of [
          ...s.stem(p, s.curve(node, top, 0.025), 0.004, 0.002, p?.green),
          ...flora.pod(p, k + b, top, side),
        ])
          items.push(partValue);
      }
      return items;
    })();
  } else {
    return [];
  }
}

function shoot(p, i, j, k, a, dir, path, end) {
  const t = (j + 1) / p?.nodes;
  const angle = a + j * s.TURN + rng.draw(p?.seed, k) * 0.97;
  const d = s.radial(angle);
  const node = s.point(path, t);
  if (L.truthy(p?.canola)) {
    return canola(p, k + 1, node, d, t);
  } else {
    const tips =
      p?.plan != null
        ? pinnate(p, k + 1, node, angle, d, dir)
        : (() => {
            const tip = s.at(node, d, p?.w * 0.136, 0.045);
            return [
              s.tube(p, node, tip, 0.006, 0.003, p?.green),
              leaf.broad(
                p,
                k + 3,
                tip,
                d,
                p?.w * 0.431 * s.vary(p, k + 1),
                p?.w * (p?.form === 'eggplant' ? 0.186 : 0.114),
                0.069 - 0.128 * rng.draw(p?.seed, k + 2),
                0.075,
                p?.form
              ),
            ];
          })();
    return [...tips, ...organs(p, i, j, k + 1 + p?.foliage, node, angle, a, d, end)];
  }
}

export function grow(recipe, i) {
  const f = recipe?.form;
  const bearing = L.inn(f, ['tomato', 'eggplant', 'pepper']);
  const canolaLocal = f === 'canola';
  const bush = L.inn(f, ['soy', 'bean', 'potato', 'peanut']);
  const pea = f === 'pea';
  const common = L.truthy(bearing) ? bearing : canolaLocal;
  const profile = PINNAE?.[f];
  const p = {
    ...recipe,
    fruiting: bearing,
    canola: canolaLocal,
    pea,
    plan: profile,
    nodes: L.truthy(canolaLocal) ? 11 : L.truthy(bearing) || L.truthy(pea) ? 7 : 6,
    foliage: profile == null ? 4 : 1 + 8 * profile?.[0] + (L.truthy(profile?.[2]) || L.truthy(pea) ? 2 : 0),
    pods: L.inn(f, ['bean', 'soy']) ? 3 : L.truthy(pea) ? 2 : L.inn(f, ['lentil', 'chickpea']) ? 1 : 0,
  };
  const even = plan(p, 0);
  const odd = plan(p, 1);
  const offsets = i % 2 === 0 ? even : odd;
  const k = 1 + L.idiv(i + 1, 2) * even?.[p?.nodes] + L.idiv(i, 2) * odd?.[p?.nodes];
  const a = i * s.TURN + p?.phase;
  const dir = s.radial(a);
  const t = (i + 0.41) / p?.count;
  const root = L.mul(dir, L.truthy(common) ? 0.0 : 0.014);
  const fork = s.at(
    root,
    dir,
    L.truthy(common) ? 0.0 : p?.w * 0.079 * t,
    L.truthy(bearing) ? 0.114 : L.truthy(canolaLocal) ? 0.21 : 0.038
  );
  const end = s.at(
    fork,
    dir,
    p?.w * (L.truthy(bush) ? 0.524 : 0.451) * Math.sqrt(t),
    (0.87 - fork?.[1] - (L.truthy(bush) ? 0.315 : 0.226) * t) * s.vary(p, k, 0.136)
  );
  const path = s.curve(fork, end, p?.w * (L.truthy(bush) ? 0.104 : 0.054), dir);
  return [
    ...(i === 0 || !L.truthy(common) ? s.stem(p, s.curve(root, fork, 0.0, dir), 0.014, 0.011, p?.green) : []),
    ...s.stem(p, path, L.truthy(bearing) ? 0.012 : 0.007, 0.0036, p?.green, 11),
    ...(() => {
      const items = [];
      for (let j = 0, jEnd = p?.nodes - 1; j <= jEnd; j++) {
        for (const partValue of shoot(p, i, j, k + offsets?.[j], a, dir, path, end)) items.push(partValue);
      }
      return items;
    })(),
  ];
}
