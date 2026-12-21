// Port of plant/branchlet.ls.
// TreeGen branchlet.js. Walk each lateral in attachment order. The cursor
// advances for skipped basal sockets too. Each atlas tile starts afresh.
import * as L from '../lambda/core.js';
import * as m from './shoot_math.js';
import * as rng from '../botany/random.js';

const TURN = 2.399963;

function draw(p, k) {
  return rng.draw(p?.seed, k);
}

function jitter(p, k) {
  return rng.signed(p?.seed, k);
}

function rounded_count(n) {
  return Math.trunc(Math.floor(n + 0.5));
}

function mix(a, b, t) {
  return L.add(a, L.mul(L.sub(b, a), t));
}

function basis(axis) {
  const side = m.unit(m.cross(axis, [0.0, 0.0, 1.0]));
  return {
    axis,
    side,
    face: m.cross(side, axis),
  };
}

function radial(b, angle) {
  return L.add(L.mul(b?.side, Math.cos(angle)), L.mul(b?.face, Math.sin(angle)));
}

function blade(p, b, root, angle, tilt, size, age, k) {
  const dir = L.add(L.mul(radial(b, angle), Math.cos(tilt)), L.mul(b?.axis, Math.sin(tilt)));
  const tip = L.add(root, L.mul(dir, size));
  const mid = L.truthy(p?.spur) ? null : L.add(mix(root, tip, 0.51), L.mul(b?.axis, size * (L.truthy(p?.awl) ? -0.13 : 0.035)));
  return {
    a: root,
    b: tip,
    mid,
    flat: !L.truthy(p?.spur),
    light: 0.23 + 0.49 * age + 0.18 * dir?.[2] + jitter(p, k) * 0.18,
    r: p?.width * (0.92 + 0.13 * draw(p, k + 1)),
  };
}

function singles(p, b, n, acc, i) {
  const k = acc?.k;
  const t = (i + 0.55 + 0.23 * jitter(p, k)) / n;
  const age = mix(b?.lo, b?.hi, t);
  if (age < (L.truthy(p?.ranks) ? 0.03 : L.truthy(p?.spur) ? 0.68 : 0.065)) {
    return {
      ...acc,
      k: k + 1,
    };
  } else {
    const root = mix(b?.a, b?.b, t);
    const reach = p?.size * (0.75 + 0.32 * draw(p, k + 1)) * (1 - 0.18 * age ** 8);
    const bank = jitter(p, k + 2);
    if (L.truthy(p?.ranks)) {
      const a = (!L.truthy(p?.young) && i % 2 === 1 ? 0.83 : 0.09) + 0.13 * bank;
      const pair = (() => {
        const items = [];
        for (let j = 0, jEnd = 1; j <= jEnd; j++) {
          const q = k + 3 + 4 * j;
          items.push(
            blade(
              p,
              b,
              root,
              j === 0 ? a : Math.PI - a,
              0.045 + p?.rise + 0.25 * age + 0.057 * jitter(p, q),
              reach * (0.81 + 0.15 * Math.sin(3.14 * age) + 0.055 * jitter(p, q + 1)),
              age,
              q + 2
            )
          );
        }
        return items;
      })();
      return {
        ...acc,
        k: k + 11,
        leaves: [...acc?.leaves, ...pair],
      };
    } else {
      const lean = 0.15 + 0.52 * bank + 0.3 * age;
      const a = L.truthy(p?.fir) ? (i % 2 === 1 ? Math.PI - lean : lean) : b?.angle + i * TURN + 0.12 * bank;
      const tilt = p?.rise + (L.truthy(p?.fir) ? 0.28 * age : p?.sweep + 0.22 * age) + 0.13 * jitter(p, k + 3);
      return {
        ...acc,
        k: k + 6,
        leaves: [...acc?.leaves, blade(p, b, root, a, tilt, reach, age, k + 4)],
      };
    }
  }
}

function feather(p, b, n, acc, i) {
  const k = acc?.k;
  const t = (i + 0.46 + 0.1 * jitter(p, k)) / n;
  const age = mix(b?.lo, b?.hi, t);
  if (age < 0.054) {
    return {
      ...acc,
      k: k + 1,
    };
  } else {
    const root = mix(b?.a, b?.b, t);
    const size = p?.size * (0.59 + 0.42 * Math.sin(Math.PI * age) ** 0.72) * (1 + 0.09 * jitter(p, k + 1));
    const tilt = p?.rise + 0.51 * age ** 6 + 0.07 * jitter(p, k + 2);
    const roll = (L.truthy(p?.coastal) ? 0.29 : L.truthy(p?.yew) ? 0.185 : 0.13) * jitter(p, k + 3);
    const a = i % 2 === 1 ? Math.PI + roll : roll;
    const leaf = blade(p, b, root, a, tilt, size, age, k + 4);
    if (!L.truthy(p?.opposite)) {
      return {
        k: k + 6,
        leaves: [...acc?.leaves, leaf],
      };
    } else {
      return {
        k: k + 9,
        leaves: [
          ...acc?.leaves,
          leaf,
          blade(p, b, root, Math.PI - a, tilt, size * (0.98 + 0.055 * jitter(p, k + 6)), age, k + 7),
        ],
      };
    }
  }
}

function scales(p, b, k) {
  const n = L.max(1, rounded_count((b?.run * L.min(p?.density, 1.6)) / (L.truthy(p?.triple) ? p?.size : 0.0035)));
  const step = L.truthy(p?.triple) ? 3 : 2;
  const leaves = (() => {
    const items = [];
    for (let i = 0, iEnd = n - 1; i <= iEnd; i++) {
      for (let j = 0, jEnd = step - 1; j <= jEnd; j++) {
        const on_face = i % 2 === 1;
        const root = mix(b?.a, b?.b, (i + 0.35) / n);
        const tilt = L.truthy(p?.triple)
          ? 0.64 + 0.59 * p?.rise
          : (L.truthy(p?.cypress) ? 0.98 : L.truthy(on_face) ? 1.07 : 0.8) + 0.65 * p?.rise;
        const size = p?.size * (L.truthy(on_face) && !L.truthy(p?.cypress) ? 0.81 : 1.0);
        const q = k + 3 * (i * step + j);
        const a = L.truthy(p?.triple) ? ((i + j * 2) * Math.PI) / 3 : j * Math.PI + (L.truthy(on_face) ? Math.PI / 2 : 0.0);
        items.push(blade(p, b, root, a, tilt, size * (1 + 0.09 * jitter(p, q)), b?.hi, q + 1));
      }
    }
    return items;
  })();
  return {
    k: k + 3 * n * step,
    leaves,
  };
}
// Persistent larch pegs and cedar spurs carry rosettes. Whorls sit on
// the axis itself, with an elbow on each flattened umbrella blade.

function cluster(p, b, n, acc, i) {
  const k = acc?.k;
  const t = L.truthy(p?.whorl) ? 1 - (n - i - 1) * 0.56 : (i + 0.48 + 0.2 * jitter(p, k)) / n;
  const at = mix(b?.a, b?.b, t);
  const total = L.truthy(p?.whorl) ? L.max(10, L.min(30, rounded_count(p?.pairs * 3.75 + 3 * jitter(p, k)))) : 3 * p?.tuft;
  const roll = b?.angle + i * TURN;
  const axis = L.truthy(p?.whorl) ? b?.axis : m.unit(L.add(radial(b, roll), L.mul(b?.axis, 0.62)));
  const root = L.truthy(p?.larch) ? L.add(at, L.mul(axis, 0.0045 + 0.002 * draw(p, k + 1))) : at;
  const next = k + (L.truthy(p?.larch) ? 2 : 1);
  const frame = basis(axis);
  const leaves = (() => {
    const items = [];
    for (let j = 0, jEnd = total - 1; j <= jEnd; j++) {
      const q = next + j * 4;
      const angle = roll + ((j + 0.19 * jitter(p, q)) * 2 * Math.PI) / total;
      const lean = (L.truthy(p?.whorl) ? 0.23 : 0.46) + p?.rise + 0.14 * jitter(p, q + 1) + 0.25 * (j % 2);
      const dir = L.add(L.mul(radial(frame, angle), Math.cos(lean)), L.mul(axis, Math.sin(lean)));
      const tip = L.add(root, L.mul(dir, p?.size * (0.73 + 0.35 * draw(p, q + 2))));
      items.push({
        a: root,
        b: tip,
        mid: L.truthy(p?.whorl) ? L.add(mix(root, tip, 0.46), L.mul(b?.axis, p?.size * 0.09)) : null,
        flat: p?.whorl,
        r: p?.width,
        light: 0.42 + 0.22 * dir?.[2] + 0.24 * jitter(p, q + 3),
      });
    }
    return items;
  })();
  return {
    k: next + total * 4,
    leaves: [...acc?.leaves, ...leaves],
    pegs: L.truthy(p?.larch)
      ? [
          ...acc?.pegs,
          {
            a: at,
            b: root,
            r: 0.0016,
          },
        ]
      : acc?.pegs,
  };
}

function foliage(p, b, k) {
  const initial = {
    k,
    leaves: [],
    pegs: [],
  };
  if (L.truthy(p?.feather)) {
    const spacing = p?.width * (L.truthy(p?.opposite) ? 3.26 : L.truthy(p?.coastal) ? 1.68 : 2.5);
    const n = L.max(1, rounded_count((b?.run * L.min(1.4, p?.density)) / spacing));
    return [initial, ...L.range(0, n - 1)].reduce((acc, i) => feather(p, b, n, acc, i));
  } else if (L.truthy(p?.fan)) {
    return scales(p, b, k);
  } else {
    const n = L.truthy(p?.whorl)
      ? !L.truthy(b?.main)
        ? 2
        : b?.hi === 1
          ? 1
          : 0
      : L.truthy(p?.spur)
        ? L.max(1, rounded_count(b?.run * 56 * L.min(p?.density, 1.65)))
        : 0;
    const rosettes = n > 0 ? [initial, ...L.range(0, n - 1)].reduce((acc, i) => cluster(p, b, n, acc, i)) : initial;
    const sites = L.max(1, rounded_count((b?.run * L.min(1.6, p?.density)) / p?.step));
    if (L.truthy(p?.whorl)) {
      return rosettes;
    } else {
      return [rosettes, ...L.range(0, sites - 1)].reduce((acc, i) => singles(p, b, sites, acc, i));
    }
  }
}

function twig(p, acc, k, a, b, main, lo, hi) {
  const f = basis(m.unit(L.sub(b, a)));
  const r = (L.truthy(main) ? 0.0037 : 0.0024) * (1 - 0.46 * hi) * (L.truthy(p?.fan) ? 0.48 : 1.0);
  const skin = foliage(
    p,
    {
      ...f,
      lo,
      hi,
      a,
      b,
      main,
      run: m.norm(L.sub(b, a)),
      angle: p?.phase + lo * 19,
    },
    k
  );
  const green = (L.truthy(p?.fan) || L.truthy(p?.sequoia)) && (!L.truthy(main) || hi > 0.46);
  const stem = {
    a,
    b,
    r,
    green,
    leaves: skin?.leaves,
  };
  return {
    k: skin?.k,
    stems: [...acc?.stems, stem, ...(L.truthy(skin?.pegs) ? skin?.pegs : [])],
    buds:
      hi === 1 && (L.truthy(p?.whorl) || L.truthy(p?.spur) || L.truthy(p?.fir) || L.truthy(p?.yew))
        ? [
            ...acc?.buds,
            {
              b,
              dir: f?.axis,
              r: r * 1.6,
            },
          ]
        : acc?.buds,
  };
}
// Both tips start at a real split on the supporting twig.

function finger(p, acc, a, b, i) {
  const k = acc?.k;
  const t = L.truthy(p?.sequoia) ? 0.21 + 0.24 * i : 0.2 + 0.21 * i + 0.04 * jitter(p, k);
  const root = mix(a, b, t);
  const tip = L.truthy(p?.sequoia)
    ? L.add(mix(root, b, 0.62), [
        (i % 2 === 1 ? 1 : -1) * (0.024 + 0.035 * draw(p, k)),
        0.016 + 0.037 * draw(p, k + 1),
        0.031 * jitter(p, k + 2),
      ])
    : (() => {
        const spread = (i % 2 === 1 ? -1 : 1) * (0.15 + 0.075 * draw(p, k + 2));
        return L.add(mix(root, b, 0.49 + 0.31 * draw(p, k + 1)), [
          (b?.[1] - a?.[1]) * spread,
          -(b?.[0] - a?.[0]) * spread,
          p?.span * 0.036 * jitter(p, k + 3),
        ]);
      })();
  const line = twig(p, acc, k + (L.truthy(p?.sequoia) ? 3 : 4), acc?.prev, root, false, 0.0, 0.5);
  return {
    ...twig(p, line, line?.k, root, tip, false, 0.0, 1.0),
    prev: root,
  };
}

function lateral(p, acc, j, node, tip, hand) {
  const k = acc?.k;
  const terminal = j === p?.twigs;
  const t = L.truthy(terminal) ? 1.0 : 0.22 + (0.59 * (j + 0.35 + 0.14 * jitter(p, k))) / p?.twigs;
  const fork = L.truthy(terminal) ? tip : mix(node, tip, t);
  const line = twig(p, acc, L.truthy(terminal) ? k : k + 1, acc?.prev, fork, false, acc?.t, t);
  if (L.truthy(terminal)) {
    return line;
  } else {
    const side = hand * (j % 2 === 1 ? 1 : -1);
    const q = line?.k;
    const reach = L.truthy(p?.fan) ? 0.32 + 0.32 * draw(p, q) : 0.48 + 0.22 * draw(p, q);
    const end = L.add(mix(fork, tip, reach), [
      side * (tip?.[1] - node?.[1]) * (0.135 + 0.08 * draw(p, q + 1)),
      -side * (tip?.[0] - node?.[0]) * 0.16,
      (L.truthy(p?.cypress) ? 0.24 : L.truthy(p?.fan) ? 0.048 : 0.31) * p?.span * jitter(p, q + 2),
    ]);
    const branch =
      L.truthy(p?.fan) || L.truthy(p?.sequoia)
        ? (() => {
            const n = L.truthy(p?.sequoia) || j < 4 ? 3 : 2;
            const forks = [
              {
                ...line,
                prev: fork,
                k: q + 3,
              },
              ...L.range(0, n - 1),
            ].reduce((stage, i) => finger(p, stage, fork, end, i));
            return twig(p, forks, forks?.k, forks?.prev, end, false, 0.5, 1.0);
          })()
        : twig(p, line, q + 3, fork, end, false, 0.0, 1.0);
    return {
      ...branch,
      prev: fork,
      t,
    };
  }
}

function leader(p, t) {
  return [
    p?.span * (p?.bend * t + (L.truthy(p?.ranks) ? 0.24 : 0.085) * Math.sin(Math.PI * t)),
    p?.peak * t,
    p?.span * (L.truthy(p?.fan) ? -0.34 * t * t : t * t * 0.21 - 0.07 * t),
  ];
}

function layer(p, acc, i) {
  const k = acc?.k;
  const terminal = i === p?.count;
  const t = L.truthy(terminal) ? 1.0 : 0.1 + (0.72 * (i + 0.42 + 0.17 * jitter(p, k))) / p?.count;
  const node = leader(p, t);
  const main = twig(p, acc, L.truthy(terminal) ? k : k + 1, acc?.prev, node, true, acc?.t, t);
  if (L.truthy(terminal)) {
    return main;
  } else {
    const q = main?.k;
    const hand = (i + p?.tile) % 2 === 1 ? -1 : 1;
    const w = L.max(p?.span * 0.12, p?.span * 0.93 - p?.size * (L.truthy(p?.whorl) ? 0.88 : 0.75));
    const z = L.truthy(p?.fan) ? 0.09 * jitter(p, q + 2) - 0.14 : 0.36 * jitter(p, q + 2) + 0.08;
    const tip = [
      node?.[0] * 0.62 + hand * w * (0.74 + 0.24 * draw(p, q)) * (1 - 0.31 * t * t),
      node?.[1] + (p?.peak - node?.[1]) * (0.25 + 0.32 * draw(p, q + 1)),
      node?.[2] + p?.span * z + (L.truthy(p?.cypress) ? ((i % 3) - 1) * 0.56 * p?.span : 0.0),
    ];
    const twin = !L.truthy(p?.opposite)
      ? {
          ...main,
          k: q + 3,
        }
      : (() => {
          const end = [
            2 * node?.[0] - tip?.[0],
            tip?.[1] + (tip?.[1] - node?.[1]) * 0.11 * jitter(p, q + 3),
            2 * node?.[2] - tip?.[2],
          ];
          return twig(p, main, q + 4, node, end, false, 0.0, 1.0);
        })();
    const fork = [
      {
        ...twin,
        prev: node,
        t: 0.0,
      },
      ...L.range(0, p?.twigs),
    ].reduce((stage, j) => lateral(p, stage, j, node, tip, hand));
    return {
      ...fork,
      prev: node,
      t,
    };
  }
}
// Three neighbours in one Wollemi tile share their origin.

function row(p, acc, id) {
  const k = acc?.k + (id === 0 ? 0 : 1);
  const extent = id === 0 ? 1.0 : 0.67 + 0.19 * draw(p, acc?.k);
  const spread = 0.64 + 0.08 * jitter(p, k);
  const pitch = 0.19 * jitter(p, k + 1);
  const line = [
    m.ZERO,
    ...(() => {
      const items = [];
      for (let i = 1, iEnd = 4; i <= iEnd; i++) {
        const t = i / 4;
        items.push(
          L.add(L.mul(leader(p, t), [1.0, extent, 1.0]), [
            id * p?.span * spread * t * (1.5 - 0.5 * t),
            0.0,
            p?.span * t * (pitch - 0.37 * t),
          ])
        );
      }
      return items;
    })(),
  ];
  return [
    {
      ...acc,
      k: k + 2,
    },
    0,
    1,
    2,
    3,
  ].reduce((stage, i) => twig(p, stage, stage?.k, line?.[i], line?.[i + 1], id === 0, i / 4, (i + 1) / 4));
}

function fit(a, sx, sy, h) {
  return [a?.[0] * sx, L.max(0.002 * h, a?.[1] * sy), a?.[2]];
}

export function plan(params, tile) {
  const s = params?.conifer;
  const profile = params?.profile;
  const layout = s?.layout;
  const seed = params?.seed + 9901 + 7297 * tile;
  const fan = L.inn(layout, ['trimerous', 'cypress', 'fan']);
  const cypress = L.inn(layout, ['trimerous', 'cypress']);
  const fir = layout === 'fir';
  const ranks = layout === 'ranks';
  const whorl = layout === 'whorl';
  const spur = L.inn(layout, ['spur', 'larch']);
  const awl = L.inn(layout, ['awl', 'sequoia']);
  const featherLocal = L.inn(layout, ['opposite', 'alternate', 'coastal', 'yew']);
  const pairs = L.or(profile?.pairs, 10);
  const laterals = L.truthy(cypress) && params?.scaleRows != null ? params?.scaleRows : s?.forks;
  const n =
    layout === 'opposite' ? L.idiv(s?.forks, 2) : laterals > 0 ? laterals + Math.trunc(Math.floor(rng.draw(seed, 2) * 2)) : 0;
  const twigs =
    L.truthy(whorl) || layout === 'opposite'
      ? 0
      : L.truthy(featherLocal)
        ? layout === 'coastal'
          ? 2
          : 1
        : L.truthy(fan)
          ? 6
          : L.truthy(awl)
            ? 4
            : L.truthy(fir) || (L.truthy(spur) && s?.size >= 0.03)
              ? 2
              : 3;
  const p = {
    ...s,
    span: profile?.width * s?.aspect * s?.length,
    rise: L.or(profile?.rise, 0.34),
    pairs,
    seed,
    density: pairs / (L.truthy(whorl) || L.truthy(spur) ? 6 : 14),
    phase: rng.draw(seed, 1) * Math.PI * 2,
    tile,
    peak: 0.96 * s?.length - s?.size * (L.truthy(whorl) ? 1.05 : L.truthy(ranks) ? 0.4 : 1.0),
    bend: L.or(profile?.bend, 0.0) + rng.signed(seed, 0) * (L.truthy(ranks) ? 0.085 : 0.16),
    count: n,
    twigs,
    fan,
    cypress,
    triple: layout === 'trimerous',
    ranks,
    whorl,
    spur,
    tuft: L.or(profile?.tuft, 6),
    larch: layout === 'larch',
    awl,
    fir,
    sequoia: layout === 'sequoia',
    feather: featherLocal,
    opposite: layout === 'opposite',
    coastal: layout === 'coastal',
    yew: layout === 'yew',
    young: params?.development != null ? params?.development < 0.4 : params?.habit === 'sapling',
    sweep: layout === 'sequoia' ? 0.17 : L.truthy(awl) ? 0.48 : L.truthy(spur) ? 0.04 : 0.075,
    step: L.truthy(ranks) ? 0.006 : L.truthy(awl) ? 0.0033 : L.truthy(spur) ? 0.008 : L.truthy(fir) ? 0.00265 : s?.width * 1.07,
  };
  const initial = {
    k: L.truthy(ranks) || L.truthy(p?.opposite) || laterals === 0 ? 2 : 3,
    prev: m.ZERO,
    t: 0.0,
    stems: [],
    buds: [],
  };
  const result = L.truthy(ranks)
    ? [initial, -1, 0, 1].reduce((acc, i) => row(p, acc, i))
    : [initial, ...L.range(0, n)].reduce((acc, i) => layer(p, acc, i));
  const leaves = (() => {
    const items = [];
    for (const b of result?.stems ?? []) {
      if (b?.leaves == null) continue;
      for (const partValue of b?.leaves) items.push(partValue);
    }
    return items;
  })();
  const points = [
    ...(result?.stems).map((b) => b?.b),
    ...(() => {
      const items = [];
      for (const q of leaves ?? []) {
        for (const partValue of [q?.a, L.truthy(q?.mid) ? q?.mid : q?.b, q?.b]) items.push(partValue);
      }
      return items;
    })(),
  ];
  const sx = L.min(1.0, (p?.span * 0.953) / L.max(points.map((pt) => Math.abs(pt?.[0]))));
  const sy = L.min(1.0, (s?.length * 0.98) / L.max(points.map((pt) => pt?.[1])));
  const stems = (result?.stems).map((b) => ({
    a: b?.a?.[1] === 0 && b?.a?.[0] === 0 && b?.a?.[2] === 0 ? m.ZERO : fit(b?.a, sx, sy, s?.length),
    b: fit(b?.b, sx, sy, s?.length),
    r: b?.r,
    green: b?.green,
  }));
  const buds = (result?.buds).map((b) => ({
    ...b,
    b: fit(b?.b, sx, sy, s?.length),
  }));
  const limit = L.truthy(spur) ? 12000 : L.truthy(p?.triple) ? 4299 : 4300;
  const step = L.truthy(p?.triple) ? 3 : L.truthy(fan) || L.truthy(p?.opposite) ? 2 : 1;
  const total = L.len(leaves);
  const retained =
    total <= limit
      ? leaves
      : (() => {
          const items = [];
          for (let i = 0, iEnd = L.idiv(limit, step) - 1; i <= iEnd; i++) {
            for (let j = 0, jEnd = step - 1; j <= jEnd; j++) {
              items.push(leaves?.[L.idiv(i * total, limit) * step + j]);
            }
          }
          return items;
        })();
  const needles = retained.map((q) => ({
    ...q,
    a: fit(q?.a, sx, sy, s?.length),
    mid: q?.mid != null ? fit(q?.mid, sx, sy, s?.length) : null,
    b: fit(q?.b, sx, sy, s?.length),
  }));
  return {
    stems,
    buds,
    needles,
    triangles: L.len(stems) * 8 + L.len(buds) * 24 + L.len(needles) * (L.truthy(spur) ? 4 : 12),
  };
}
